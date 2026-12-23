import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
function spawnNpm(args, options = {}) {
  const spawnOptions = {
    cwd: rootDir,
    stdio: ['ignore', 'inherit', 'inherit'],
    ...options,
  };
  if (process.platform === 'win32') {
    return spawn('cmd.exe', ['/d', '/s', '/c', 'npm', ...args], spawnOptions);
  }
  return spawn('npm', args, spawnOptions);
}

function runStep(args) {
  return new Promise((resolvePromise, rejectPromise) => {
    const child = spawnNpm(args);
    child.on('exit', (code) => {
      if (code === 0) {
        resolvePromise();
      } else {
        rejectPromise(new Error(`Command failed: npm ${args.join(' ')} (exit ${code})`));
      }
    });
    child.on('error', rejectPromise);
  });
}

function startProcess(label, args) {
  const child = spawnNpm(args);

  child.on('error', (err) => {
    console.error(`[${label}] failed to start:`, err.message);
  });

  return child;
}

function stopChildren(children) {
  for (const child of children) {
    if (!child || child.killed || child.exitCode !== null) continue;
    if (process.platform === 'win32' && child.pid) {
      spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      child.kill('SIGTERM');
    }
  }
}

try {
  console.log('[dev] Building @bgmi/shared...');
  await runStep(['run', 'build', '--workspace=@bgmi/shared']);
} catch (err) {
  console.error('[dev] Failed to build shared package:', err instanceof Error ? err.message : err);
  process.exit(1);
}

console.log('[dev] Starting backend (127.0.0.1:3001) and frontend (127.0.0.1:5173)...');
const backend = startProcess('backend', ['run', 'dev', '--workspace=@bgmi/backend']);
const frontend = startProcess('frontend', ['run', 'dev', '--workspace=@bgmi/frontend']);
const children = [backend, frontend];

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\n[dev] Shutting down dev servers...');
  stopChildren(children);
  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

for (const [label, child] of [
  ['backend', backend],
  ['frontend', frontend],
]) {
  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(`[dev] ${label} exited unexpectedly with code ${code ?? 'unknown'}.`);
      shutdown(code ?? 1);
    }
  });
}

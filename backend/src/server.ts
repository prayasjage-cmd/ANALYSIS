import { createApp } from './app.js';
import { ConfigValidationError, loadConfig } from './config/env.js';
import { createDatabaseProvider } from './database/index.js';

function main(): void {
  let config;
  try {
    config = loadConfig();
  } catch (error) {
    if (error instanceof ConfigValidationError) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }

  const database = createDatabaseProvider();
  const dbStatus = database.getStatus();
  const app = createApp({ config, database });

  const server = app.listen(config.PORT, config.HOST, () => {
    console.log(
      `[${config.APP_NAME}] API listening on http://${config.HOST}:${config.PORT} ` +
        `(env=${config.NODE_ENV}, db=${dbStatus.driver}:${dbStatus.status})`,
    );
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    console.error(`[${config.APP_NAME}] Server failed to bind:`, error.message);
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[${config.APP_NAME}] Received ${signal}, shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error(`[${config.APP_NAME}] Forced exit after shutdown timeout.`);
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    server.close((err) => {
      clearTimeout(forceTimer);
      if (err) {
        console.error(`[${config.APP_NAME}] Error during server close:`, err.message);
        process.exit(1);
      }
      console.log(`[${config.APP_NAME}] Server stopped.`);
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main();

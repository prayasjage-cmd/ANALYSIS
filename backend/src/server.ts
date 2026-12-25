import { createApp } from './app.js';
import { ConfigValidationError, loadConfig } from './config/env.js';
import { createDatabaseProvider, DatabaseManager } from './database/index.js';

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

  const provider = createDatabaseProvider();
  const dbManager = new DatabaseManager(provider, config.DATABASE_PATH);

  let dbInit;
  try {
    dbInit = dbManager.initialize();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[${config.APP_NAME}] Database initialization failed: ${message}`);
    process.exit(1);
  }

  const databaseFacade = {
    driver: provider.driver,
    experimental: provider.experimental,
    open: (dbPath: string) => provider.open(dbPath),
    getStatus: () => dbManager.getStatus(),
  };

  const app = createApp({
    config,
    database: databaseFacade,
    tournaments: dbManager.getRepositories().tournaments,
  });

  const server = app.listen(config.PORT, config.HOST, () => {
    console.log(
      `[${config.APP_NAME}] API listening on http://${config.HOST}:${config.PORT} ` +
        `(env=${config.NODE_ENV}, db=${dbInit.status.driver}:${dbInit.status.status}, ` +
        `migrations=${dbInit.migrations.totalApplied}, maps=${dbInit.seed.totalMaps})`,
    );
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    console.error(`[${config.APP_NAME}] Server failed to bind:`, error.message);
    dbManager.close();
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n[${config.APP_NAME}] Received ${signal}, shutting down gracefully...`);

    const forceTimer = setTimeout(() => {
      console.error(`[${config.APP_NAME}] Forced exit after shutdown timeout.`);
      dbManager.close();
      process.exit(1);
    }, 5000);
    forceTimer.unref();

    server.close((err) => {
      clearTimeout(forceTimer);
      dbManager.close();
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

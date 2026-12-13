import { once } from 'node:events';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createPostgresStore } from './store.js';
import { createLogger } from './logger.js';
import { createShutdown } from './lifecycle.js';

let pool;
let logger = createLogger();
try {
  const config = readConfig();
  logger = createLogger({ level: config.logLevel });
  pool = createPool(config.connectionString, logger);
  const store = createPostgresStore(pool);
  await store.ping();
  const app = createApp({
    store,
    logger,
    enableDebugReset: config.enableDebugReset,
    releaseVersion: config.releaseVersion,
  });
  const server = app.listen(config.port, config.host);
  await once(server, 'listening');
  logger.info('server_started', {
    port: config.port,
    host: config.host,
    version: config.releaseVersion,
  });
  const shutdown = createShutdown({ server, pool, logger });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      shutdown(signal).then(
        () => {
          process.exitCode = 0;
        },
        () => {
          process.exitCode = 1;
          setTimeout(() => process.exit(1), 200).unref();
        },
      );
    });
  }
} catch (error) {
  logger.error('startup_failed', { code: error.code ?? 'CONFIG_OR_DATABASE' });
  await pool?.end();
  process.exitCode = 1;
}

import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { pool } from './database/pool';

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV, url: env.DATABASE_URL }, 'Server started');
});

async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down server');
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

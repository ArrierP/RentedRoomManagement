import pino from 'pino';
import morgan from 'morgan';
import { env } from './env';

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:yyyy-mm-dd HH:MM:ss',
            ignore: 'pid,hostname',
          },
        }
      : undefined,
});

export const httpLogger = morgan(
  env.NODE_ENV === 'development' ? 'dev' : 'combined',
  {
    stream: {
      write: (message: string) => {
        logger.info({ source: 'http' }, message.trim());
      },
    },
  }
);

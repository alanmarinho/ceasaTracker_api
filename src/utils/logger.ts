import pino from 'pino';

const isProd = process.env.NODE_ENV === 'prod';

const logger = pino({
  transport: isProd
    ? undefined
    : {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'HH:MM:ss dd-mm-yyyy',
          ignore: 'pid,hostname',
        },
      },
  level: process.env.LOG_LEVEL || 'info',
});

export default logger;

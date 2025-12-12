import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import { config } from './env';

const logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
  verbose: 4,
};

const logColors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  debug: 'blue',
  verbose: 'cyan',
};

winston.addColors(logColors);

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.metadata({ fillWith: ['timestamp', 'service', 'correlationId'] }),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, correlationId, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    const corrId = correlationId ? `[${correlationId}]` : '';
    return `${timestamp} ${level} ${corrId}: ${message} ${metaStr}`;
  })
);

const transports: winston.transport[] = [];

if (config.NODE_ENV !== 'production') {
  transports.push(
    new winston.transports.Console({
      format: config.LOG_FORMAT === 'json' ? logFormat : consoleFormat,
    })
  );
} else {
  transports.push(
    new winston.transports.Console({
      format: logFormat,
    })
  );
}

transports.push(
  new DailyRotateFile({
    filename: 'logs/error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    level: 'error',
    maxSize: '20m',
    maxFiles: '14d',
    format: logFormat,
  }),
  new DailyRotateFile({
    filename: 'logs/combined-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '14d',
    format: logFormat,
  })
);

export const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  levels: logLevels,
  transports,
  defaultMeta: {
    service: 'wasaa-notification-service',
    environment: config.NODE_ENV,
  },
  exitOnError: false,
});

export interface LogContext {
  correlationId?: string;
  userId?: string;
  notificationId?: string;
  channel?: string;
  provider?: string;
  [key: string]: unknown;
}

export class Logger {
  private context: LogContext;

  constructor(context: LogContext = {}) {
    this.context = context;
  }

  private log(level: string, message: string, meta: LogContext = {}): void {
    logger.log(level, message, { ...this.context, ...meta });
  }

  error(message: string, meta: LogContext = {}): void {
    this.log('error', message, meta);
  }

  warn(message: string, meta: LogContext = {}): void {
    this.log('warn', message, meta);
  }

  info(message: string, meta: LogContext = {}): void {
    this.log('info', message, meta);
  }

  debug(message: string, meta: LogContext = {}): void {
    this.log('debug', message, meta);
  }

  verbose(message: string, meta: LogContext = {}): void {
    this.log('verbose', message, meta);
  }

  child(context: LogContext): Logger {
    return new Logger({ ...this.context, ...context });
  }
}

export default logger;

import pino from 'pino';
import env from './env';

const logger = pino({
  level: env.NODE_ENV === 'development' ? 'debug' : 'info',
});

export default logger;

import { NextFunction, Request, Response } from 'express';
import env from '../config/env';
import logger from '../config/logger';
import { AppError, isAppError } from '../utils/errors';

const errorHandler = (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
  const statusCode = isAppError(err) ? err.statusCode : 500;
  const message = isAppError(err) ? err.message : 'Internal server error';

  logger.error({ err }, `Request failed with status ${statusCode}`);

  const responsePayload: Record<string, unknown> = { message };

  if (isAppError(err) && err.details && env.NODE_ENV !== 'production') {
    responsePayload.details = err.details;
  }

  res.status(statusCode).json(responsePayload);
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({ message: 'Resource not found' });
};

export default errorHandler;

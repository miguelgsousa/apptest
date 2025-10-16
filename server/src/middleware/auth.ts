import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/token';
import { AppError } from '../utils/errors';

const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const { authorization } = req.headers;

  if (!authorization) {
    throw new AppError('Authorization header missing', 401);
  }

  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Invalid authorization header format', 401);
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    throw new AppError('Invalid or expired token', 401, error instanceof Error ? error.message : error);
  }
};

export default authenticate;

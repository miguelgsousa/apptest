import { NextFunction, Request, Response } from 'express';
import { AnyZodObject, ZodError } from 'zod';
import { AppError } from '../utils/errors';

type SchemaShape = {
  body?: AnyZodObject;
  query?: AnyZodObject;
  params?: AnyZodObject;
};

const validateRequest = (schemas: SchemaShape) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }

      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }

      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        throw new AppError('Validation failed', 400, error.flatten());
      }

      next(error);
    }
  };
};

export default validateRequest;

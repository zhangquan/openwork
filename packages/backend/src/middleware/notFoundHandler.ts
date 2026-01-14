import { Request, Response, NextFunction } from 'express';
import { createErrorResponse } from '../lib/response-handler';

export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  res.status(404);
  return res.json(createErrorResponse(`Not Found - ${req.originalUrl}`));
};
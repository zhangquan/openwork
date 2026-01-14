import { Request, Response, NextFunction } from 'express';
import { createErrorResponse } from '../lib/response-handler';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error('Error:', err);
  
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  
  return res.status(statusCode).json(createErrorResponse(err.message));
};
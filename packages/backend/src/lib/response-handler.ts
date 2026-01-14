import { NextResponse } from 'next/server';

export interface ActionResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  code?: string;
}

export class AppError extends Error {
  code: string;
  
  constructor(message: string, code: string = 'UNKNOWN_ERROR') {
    super(message);
    this.code = code;
    this.name = 'AppError';
  }
}

export const ErrorCodes = {
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  RPC_ERROR: 'RPC_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
} as const;

export function createSuccessResponse<T>(data: T): ActionResponse<T> {
  return {
    success: true,
    data
  };
}

export function createErrorResponse(error: AppError | Error | string): ActionResponse {
  if (error instanceof AppError) {
    return {
      success: false,
      error: error.message,
      code: error.code
    };
  }

  if (error instanceof Error) {
    return {
      success: false,
      error: error.message,
      code: ErrorCodes.UNKNOWN_ERROR
    };
  }

  return {
    success: false,
    error: error,
    code: ErrorCodes.UNKNOWN_ERROR
  };
} 
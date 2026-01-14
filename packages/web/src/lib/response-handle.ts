export interface ActionResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export function createSuccessResponse<T>(data: T): ActionResponse<T> {
  return {
    success: true,
    data
  };
}

export function createErrorResponse(error: string): ActionResponse {
  return {
    success: false,
    error
  };
} 
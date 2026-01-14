// Common ID type used throughout the application
export type ID = string;

// Base interface for all models with common fields
export interface BaseModel {
  id: ID;
  createdAt: Date;
  updatedAt: Date;
}

// Type for pagination parameters
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

// Type for API responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// Type for search parameters
export interface SearchParams {
  query?: string;
  filters?: Record<string, any>;
  sort?: Record<string, 'asc' | 'desc'>;
} 
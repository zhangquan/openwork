import { API_HOST } from '@/config/api';
import { requestInterceptor, responseInterceptor } from '@/lib/query-client';

// 定义基础 API 类
export class BaseAPI {
  protected baseURL: string;

  constructor(baseURL: string = API_HOST) {
    this.baseURL = baseURL;
  }

  protected async request<T>(
    endpoint: string,
    config: RequestInit = {}
  ): Promise<T> {
    const url = endpoint.startsWith('http') 
      ? endpoint 
      : `${this.baseURL}${endpoint}`;

    const interceptedConfig = requestInterceptor(config);
    const response = await fetch(url, interceptedConfig);
    return responseInterceptor(response);
  }

  protected get<T>(endpoint: string, config: RequestInit = {}) {
    return this.request<T>(endpoint, {
      ...config,
      method: 'GET',
    });
  }

  protected post<T>(endpoint: string, data?: any, config: RequestInit = {}) {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  protected put<T>(endpoint: string, data?: any, config: RequestInit = {}) {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  protected delete<T>(endpoint: string, config: RequestInit = {}) {
    return this.request<T>(endpoint, {
      ...config,
      method: 'DELETE',
    });
  }
}

// 定义会话 API 服务
export class SessionAPI extends BaseAPI {
  async createSession(data: CreateSessionRequest) {
    return this.post<ApiResponse<CreateSessionResponse>>('/api/agent/sessions', data);
  }

  async getSession(id: string) {
    return this.get<ApiResponse<Session>>(`/api/agent/sessions/${id}`);
  }

  async getSessions() {
    return this.get<ApiResponse<Session[]>>('/api/agent/sessions');
  }
}

// 定义用户 API 服务
export class UserAPI extends BaseAPI {
  async getCurrentUser() {
    return this.get<ApiResponse<User>>('/api/users/current');
  }

  async updateUser(id: number, data: UpdateUserRequest) {
    return this.put<ApiResponse<User>>(`/api/users/${id}`, data);
  }
}

// API 实例
export const api = {
  sessions: new SessionAPI(),
  users: new UserAPI(),
};

// 类型定义
import { ProviderModel } from '@prisma/client';

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface CreateSessionRequest {
  message: string;
  model_id: number;
  user_id: string;
}

export interface CreateSessionResponse {
  session_id: string;
}

export interface Session {
  id: string;
  message: string;
  model: ProviderModel;
  created_at: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
} 
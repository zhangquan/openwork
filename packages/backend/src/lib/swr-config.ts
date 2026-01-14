import { SWRConfig } from 'swr';
import { BareFetcher, PublicConfiguration } from 'swr/_internal';
import { API_HOST } from '@/config/api';

export type FetchError = {
  status: number;
  message: string;
  data?: any;
};

export type ApiResponse<T = any> = {
  success: boolean;
  message?: string;
  data?: T;
};

const fetcher = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const res = await fetch(url.startsWith('http') ? url : `${API_HOST}${url}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const error: FetchError = {
      status: res.status,
      message: 'An error occurred while fetching the data.',
    };

    try {
      const data = await res.json();
      error.message = data.message || error.message;
      error.data = data;
    } catch {}

    throw error;
  }

  const data = await res.json();
  if (!data.success) {
    throw {
      status: res.status,
      message: data.message || 'Operation failed',
      data,
    };
  }

  return data;
};

export const swrConfig: Partial<PublicConfiguration<any, FetchError, BareFetcher<any>>> = {
  fetcher,
  revalidateOnFocus: false,
  shouldRetryOnError: false,
  onError: (error) => {
    console.error('SWR Global Error:', error);
  },
};

// 通用的 mutation 函数
export async function mutationFetcher<T = any>(
  url: string,
  { arg }: { arg: any }
): Promise<T> {
  return fetcher<T>(url, {
    method: 'POST',
    body: JSON.stringify(arg),
  });
}

// 类型安全的请求函数
export function createApiRequest<TData = any, TError = FetchError>() {
  return async (url: string, init?: RequestInit): Promise<ApiResponse<TData>> => {
    try {
      const response = await fetcher<ApiResponse<TData>>(url, init);
      return response;
    } catch (error) {
      throw error as TError;
    }
  };
} 
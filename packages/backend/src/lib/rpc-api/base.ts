interface RPCResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

class RPCClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_RPC_URL || 'http://localhost:8000';
  }

  async call<T = any>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Unknown error occurred');
      }

      return result.data;
    } catch (error) {
      console.error('RPC call failed:', error);
      throw error;
    }
  }
}

export const rpcClient = new RPCClient(); 
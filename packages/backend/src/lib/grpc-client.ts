import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import * as path from 'path';

// Use the proto file from lib directory
const PROTO_PATH = process.env.NODE_ENV === 'production' 
  ? path.join(process.cwd(), 'public/proto/rpc.proto')
  : path.join(process.cwd(), 'src/lib/proto/rpc.proto');

interface RPCClientOptions {
  port: number;
}

class RPCError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RPCError';
  }
}

export class RPCClient {
  private client: any;

  constructor(options: RPCClientOptions) {
    const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
      keepCase: true,
      longs: String,
      enums: String,
      defaults: true,
      oneofs: true,
    });

    const protoDescriptor = grpc.loadPackageDefinition(packageDefinition);
    this.client = new (protoDescriptor.rpc as any).RPCService(
      `localhost:${options.port}`,
      grpc.credentials.createInsecure()
    );
  }

  private handleResponse<T>(response: { data?: Buffer; error?: string }): T {
    if (response.error) {
      throw new RPCError(response.error);
    }
    if (!response.data) {
      return null as T;
    }
    try {
      const result = JSON.parse(response.data.toString());
      return result.result as T;
    } catch (e: any) {
      throw new RPCError(`Failed to parse response: ${e.message}`);
    }
  }

  async call<T>(method: string, params: any[] = []): Promise<T> {
    return new Promise((resolve, reject) => {
      // Ensure params is always an array
      const serializedParams = Array.isArray(params) ? params : [params];
      
      this.client.Call(
        {
          method,
          data: Buffer.from(JSON.stringify(serializedParams)),
        },
        (error: Error | null, response: any) => {
          if (error) {
            reject(new RPCError(error.message));
            return;
          }
          try {
            resolve(this.handleResponse(response));
          } catch (e) {
            reject(e);
          }
        }
      );
    });
  }

  async *stream<T>(method: string, params: any[] = []): AsyncGenerator<T, void, unknown> {
    const call = this.client.Stream({
      method,
      data: Buffer.from(JSON.stringify(params)),
    });

    try {
      for await (const response of call) {
        console.log('response', response);
        if (response.error) {
          throw new RPCError(response.error);
        }
      
        if (response.data) {
          yield JSON.parse(response.data.toString());
        }
      }
    } catch (error) {
      throw new RPCError(error instanceof Error ? error.message : String(error));
    }
  }

  close() {
    grpc.closeClient(this.client);
  }
}

// Example usage
if (require.main === module) {
  const main = async () => {
    const client = new RPCClient({ port: 5555 });

    try {
      // Regular call
      const result = await client.call<string>('/echo', ['Hello, World!']);
      console.log('Regular call result:', result);

      // Streaming call
      console.log('Stream results:');
      for await (const chunk of client.stream<string>('/stream_echo', ['Hello, Stream World!'])) {
        console.log('Received:', chunk);
      }
    } finally {
      client.close();
    }
  };

  main().catch(console.error);
}


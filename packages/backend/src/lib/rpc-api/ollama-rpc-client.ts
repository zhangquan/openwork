import * as zmq from 'zeromq';
import { v4 as uuidv4 } from 'uuid';

export interface OllamaRPCOptions {
    port?: number;
    host?: string;
}

export interface OllamaResponse {
    status: string;
    message?: any;
    error?: string;
    models?: Array<{name: string}>;
    [Symbol.asyncIterator]?: () => AsyncIterator<any>;
}

export class OllamaRPCClient {
    private socket: zmq.Dealer;
    private isConnected: boolean = false;
    private host: string;
    private port: number;

    constructor(options: OllamaRPCOptions = {}) {
        this.host = options.host || 'localhost';
        this.port = options.port || 5555;
        this.socket = new zmq.Dealer();
        this.connect();
    }

    private async connect() {
        try {
            await this.socket.connect(`tcp://${this.host}:${this.port}`);
            this.isConnected = true;
            console.log('Connected to Ollama RPC server');
        } catch (error) {
            console.error('Failed to connect to Ollama RPC server:', error);
            throw error;
        }
    }

    async chat(params: {
        messages: Array<{role: string; content: string}>;
        model?: string;
        temperature?: number;
        top_p?: number;
        stream?: boolean;
    }): Promise<OllamaResponse> {
        const response = await this.call('ollama_chat', [params]);
        if (params.stream) {
            // Add async iterator for streaming responses
            response[Symbol.asyncIterator] = async function* () {
                if (response.message) {
                    for await (const chunk of response.message) {
                        yield chunk;
                    }
                }
            };
        }
        return response;
    }

    async listModels(): Promise<OllamaResponse> {
        return this.call('ollama_list_models', []);
    }

    async stream(params: {
        messages: Array<{role: string; content: string}>;
        model?: string;
        temperature?: number;
        top_p?: number;
    }): Promise<AsyncIterableIterator<any>> {
        const response = await this.call('ollama_stream', [params]);
        return response.message;
    }

    private async call<T = OllamaResponse>(method: string, params: any[]): Promise<T> {
        if (!this.isConnected) {
            throw new Error('Not connected to RPC server');
        }

        const id = uuidv4();
        const request = {
            jsonrpc: '2.0',
            method,
            params,
            id
        };

        return new Promise((resolve, reject) => {
            const handleResponse = async () => {
                try {
                    const [msg] = await this.socket.receive();
                    const response = JSON.parse(msg.toString());
                    
                    if (response.id === id) {
                        if (response.error) {
                            reject(new Error(response.error));
                        } else {
                            resolve(response.result);
                        }
                    }
                } catch (error) {
                    reject(error);
                }
            };

            // Send request
            this.socket.send(JSON.stringify(request))
                .then(handleResponse)
                .catch(reject);
        });
    }

    async close() {
        if (this.isConnected) {
            await this.socket.close();
            this.isConnected = false;
        }
    }
} 
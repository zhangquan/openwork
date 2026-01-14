import * as zmq from 'zeromq'
import { v4 as uuidv4 } from 'uuid'

export interface RPCClientOptions {
  port: number
  connectionTimeout?: number
  maxRetries?: number
  retryDelay?: number
}

interface RPCRequest {
  jsonrpc: '2.0'
  method: string
  params: any[]
  requestId: string
}

interface RPCResponse {
  requestId: string
  result: any
  success: boolean
  done?: boolean
  error?: string
}

// Separate interfaces for different types of pending requests
interface PendingCallRequest {
  resolve: (value: any) => void
  reject: (error: Error) => void
  timer: NodeJS.Timeout
}

interface PendingStreamRequest {
  onData: (data: any) => void
  onError: (error: Error) => void
  onComplete: () => void
  timer: NodeJS.Timeout
}

export class RPCClient {
  private socket: zmq.Dealer
  private isConnected: boolean = false
  private readonly options: Required<RPCClientOptions>
  private pendingCallRequests = new Map<string, PendingCallRequest>()
  private pendingStreamRequests = new Map<string, PendingStreamRequest>()

  constructor(options: RPCClientOptions) {
    this.options = {
      connectionTimeout: 30000,
      maxRetries: 3,
      retryDelay: 1000,
      ...options
    }
    this.socket = new zmq.Dealer()
    this.initialize()
  }

  private async initialize() {
    await this.connect()
    this.startResponseHandler()
  }

  private async connect() {
    for (let i = 0; i < this.options.maxRetries; i++) {
      try {
        console.log(`Connecting to RPC server on port ${this.options.port}...`)
        await this.socket.connect(`tcp://localhost:${this.options.port}`)
        this.isConnected = true
        console.log('Successfully connected to RPC server')
        return
      } catch (error) {
        console.error(`Connection attempt ${i + 1} failed:`, error)
        if (i === this.options.maxRetries - 1) {
          throw new Error(`Failed to connect after ${this.options.maxRetries} attempts`)
        }
        await new Promise(resolve => setTimeout(resolve, this.options.retryDelay))
      }
    }
  }

  private async startResponseHandler() {
    try {
      for await (const [msg] of this.socket) {
        const response = JSON.parse(msg.toString()) as RPCResponse
        
        // Handle regular call responses
        const callRequest = this.pendingCallRequests.get(response.requestId)
        if (callRequest) {
          clearTimeout(callRequest.timer)
          this.pendingCallRequests.delete(response.requestId)
          
          if (!response.success) {
            callRequest.reject(new Error(response.error))
          } else {
            callRequest.resolve(response.result)
          }
          continue
        }

        // Handle stream responses
        const streamRequest = this.pendingStreamRequests.get(response.requestId)
        if (streamRequest) {
          if (!response.success) {
            clearTimeout(streamRequest.timer)
            this.pendingStreamRequests.delete(response.requestId)
            streamRequest.onError(new Error(response.error))
          } else if (response.done) {
            clearTimeout(streamRequest.timer)
            this.pendingStreamRequests.delete(response.requestId)
            streamRequest.onComplete()
          } else {
            streamRequest.onData(response.result)
          }
        }
      }
    } catch (error) {
      console.error('Response handler error:', error)
      await this.reconnect()
    }
  }

  private async reconnect() {
    this.isConnected = false
    await this.socket.close()
    this.socket = new zmq.Dealer()
    await this.initialize()
  }

  // Simple promise-based RPC call
  async call<T>(method: string, params: any[] = []): Promise<T> {
    if (!this.isConnected) {
      await this.reconnect()
    }

    const requestId = uuidv4()
    const request: RPCRequest = { jsonrpc: '2.0', method, params, requestId }

    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingCallRequests.delete(requestId)
        reject(new Error('RPC request timed out'))
      }, this.options.connectionTimeout)

      this.pendingCallRequests.set(requestId, { resolve, reject, timer })
      this.socket.send(JSON.stringify(request))
    })
  }

  // Stream-based RPC call using async generator
  async *stream<T>(method: string, params: any[] = []): AsyncGenerator<T, void, unknown> {
    if (!this.isConnected) {
      await this.reconnect()
    }

    const requestId = uuidv4()
    const request: RPCRequest = { jsonrpc: '2.0', method, params, requestId }

    const streamController = new StreamController<T>()
    
    const timer = setTimeout(() => {
      this.pendingStreamRequests.delete(requestId)
      streamController.error(new Error('Stream request timed out'))
    }, this.options.connectionTimeout)

    this.pendingStreamRequests.set(requestId, {
      onData: (data: T) => streamController.push(data),
      onError: (error: Error) => streamController.error(error),
      onComplete: () => streamController.complete(),
      timer
    })

    try {
      await this.socket.send(JSON.stringify(request))
      yield* streamController.stream()
    } finally {
      clearTimeout(timer)
      this.pendingStreamRequests.delete(requestId)
    }
  }

  async close() {
    // Clean up call requests
    for (const request of this.pendingCallRequests.values()) {
      clearTimeout(request.timer)
      request.reject(new Error('Client closing'))
    }
    this.pendingCallRequests.clear()

    // Clean up stream requests
    for (const request of this.pendingStreamRequests.values()) {
      clearTimeout(request.timer)
      request.onError(new Error('Client closing'))
    }
    this.pendingStreamRequests.clear()

    await this.socket.close()
  }
}

// Helper class to manage stream state
class StreamController<T> {
  private values: T[] = []
  private resolvers: ((result: IteratorResult<T, void>) => void)[] = []
  private isComplete = false
  private errorValue: Error | null = null

  push(value: T) {
    if (this.isComplete || this.errorValue) return

    if (this.resolvers.length > 0) {
      const resolve = this.resolvers.shift()!
      resolve({ done: false, value })
    } else {
      this.values.push(value)
    }
  }

  complete() {
    this.isComplete = true
    for (const resolve of this.resolvers) {
      resolve({ done: true, value: undefined })
    }
    this.resolvers = []
  }

  error(error: Error) {
    this.errorValue = error
    for (const resolve of this.resolvers) {
      resolve({ done: true, value: undefined })
    }
    this.resolvers = []
  }

  async *stream(): AsyncGenerator<T, void, unknown> {
    while (!this.isComplete && !this.errorValue) {
      if (this.values.length > 0) {
        yield this.values.shift()!
      } else {
        const result = await new Promise<IteratorResult<T, void>>(resolve => {
          this.resolvers.push(resolve)
        })
        if (result.done) break
        yield result.value
      }
    }

    if (this.errorValue) {
      throw this.errorValue
    }
  }
}

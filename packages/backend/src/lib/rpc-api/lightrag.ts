import { RPCClient } from '@/lib/grpc-client'

export interface LightRAGOptions {
  port?: number
  connectionTimeout?: number
  maxRetries?: number
  retryDelay?: number
}

export class LightRAGClient {
  private client: RPCClient

  constructor(options: LightRAGOptions = {}) {
    this.client = new RPCClient({ port: options.port || 5555 })
  }

  async addDocument(content: string, metadata: any) {
    return this.client.call<string>('/document/add', [content, metadata])
  }

  async updateDocument(content: string, metadata: any) {
    return this.client.call<string>('/document/update', [content, metadata])
  }

  async deleteDocument(docId: string) {
    return this.client.call<boolean>('/document/delete', [docId])
  }

  async reembedDocument(content: string, metadata: any) {
    return this.client.call<string>('/document/reembed', [content, metadata])
  }

  async getDocStatus(docId: string) {
    return this.client.call<any>('/document/status', [docId])
  }

  async getGraphData() {
    return this.client.call<any>('/graph/data', [])
  }

  async getChunkAndDoc(chunkId: string) {
    return this.client.call<any>('/graph/chunk', [chunkId])
  }

  async setRagType(type: 'naive' | 'graph') {
    return this.client.call<void>('/rag/type', [type])
  }

  close() {
    this.client.close()
  }
}

export const lightragClient = new LightRAGClient() 
'use server'

import { AppError, ErrorCodes, createSuccessResponse, createErrorResponse, ActionResponse } from '@/lib/response-handler'
import { lightragClient } from '@/lib/rpc-client'
import { getDocument } from './documents'

export async function getGraphData(): Promise<ActionResponse> {
  try {
    const data = await lightragClient.getGraphData()

    return createSuccessResponse(data)
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('Unknown error'))
  }
}

export async function getChunkAndDoc(chunkId: string): Promise<ActionResponse> {
  try {
    const result = await lightragClient.getChunkAndDoc(chunkId)
    console.log('result', result)
    if (result.metadata?.id) {
      const doc = await getDocument(result.metadata.id)
      return doc
    }
    return createErrorResponse(new Error('Document not found'))
  } catch (error) {
    return createErrorResponse(error instanceof Error ? error : new Error('Unknown error'))
  }
} 
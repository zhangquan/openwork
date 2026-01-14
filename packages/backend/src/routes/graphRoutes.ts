import express from 'express';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';
import { lightragClient } from '../lib/rpc-client';
import { prisma } from '../lib/prisma';

const router = express.Router();

/**
 * Get graph data
 */
router.get('/data', async (req, res) => {
  try {
    const data = await lightragClient.getGraphData();
    
    return res.json(createSuccessResponse(data));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get graph data: ${error.message}`));
  }
});

/**
 * Get chunk and document
 */
router.get('/chunk/:chunkId', async (req, res) => {
  try {
    const { chunkId } = req.params;
    
    const result = await lightragClient.getChunkAndDoc(chunkId);
    
    if (result.metadata?.id) {
      const document = await prisma.document.findUnique({
        where: { id: result.metadata.id }
      });
      
      if (!document) {
        return res.status(404).json(createErrorResponse('Document not found'));
      }
      
      return res.json(createSuccessResponse(document));
    }
    
    return res.status(404).json(createErrorResponse('Document not found'));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get chunk and document: ${error.message}`));
  }
});

export default router;
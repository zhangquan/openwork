import express from 'express';
import { prisma } from '../lib/prisma';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';

const router = express.Router();

/**
 * Check system initialization status
 */
router.get('/status', async (req, res) => {
  try {
    // Check if any user exists
    const userCount = await prisma.user.count();
    
    return res.json(createSuccessResponse({
      initialized: userCount > 0,
      message: userCount > 0 
        ? 'System is initialized' 
        : 'System not initialized. No users found.'
    }));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to check initialization status: ${error.message}`));
  }
});

/**
 * Create initial user
 */
router.post('/complete', async (req, res) => {
  try {
    const { username, displayName, theme } = req.body;
    
    // Validate required fields
    if (!username) {
      return res.status(400).json(createErrorResponse('Username is required'));
    }
    
    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { username }
    });
    
    if (existingUser) {
      return res.status(400).json(createErrorResponse('User already exists'));
    }
    
    // Create new user
    const user = await prisma.user.create({
      data: {
        username,
        displayName: displayName || username,
        theme: theme || 'light'
      }
    });
    
    return res.json(createSuccessResponse(user));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create user: ${error.message}`));
  }
});

export default router;
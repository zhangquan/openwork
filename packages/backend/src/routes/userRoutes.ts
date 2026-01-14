import express from 'express';
import { prisma } from '../lib/prisma';
import { createErrorResponse, createSuccessResponse } from '../lib/response-handler';
import type { User } from '@prisma/client';

const router = express.Router();

/**
 * Get current user (default user)
 */
router.get('/current', async (req, res) => {
  try {
    const user = await prisma.user.findFirst({
      include: {
        settings: true
      }
    });
    
    if (!user) {
      return res.status(404).json(createErrorResponse('User not found'));
    }
    
    return res.json(createSuccessResponse(user));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to get current user: ${error.message}`));
  }
});

/**
 * Create new user
 */
router.post('/', async (req, res) => {
  try {
    const userData = req.body as User;
    const user = await prisma.user.create({
      data: userData
    });
    
    return res.status(201).json(createSuccessResponse(user));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to create user: ${error.message}`));
  }
});

/**
 * Update user information
 */
router.put('/', async (req, res) => {
  try {
    const { username, displayName, theme } = req.body;
    
    // Get current user
    const currentUser = await prisma.user.findFirst({
      include: {
        settings: true
      }
    });
    
    if (!currentUser) {
      return res.status(404).json(createErrorResponse('User not found'));
    }

    // Only update fields that are provided
    const updateData: {
      username?: string;
      displayName?: string;
      theme?: string;
    } = {};

    if (username) updateData.username = username;
    if (displayName) updateData.displayName = displayName;
    if (theme) updateData.theme = theme;

    const user = await prisma.user.update({
      where: {
        id: currentUser.id
      },
      data: updateData
    });

    return res.json(createSuccessResponse(user));
  } catch (error: any) {
    return res.status(500).json(createErrorResponse(`Failed to update user: ${error.message}`));
  }
});

export default router;
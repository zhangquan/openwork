import express, { Request } from 'express';
import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { Settings } from '../types/settings';
import { defaultSettings } from '../lib/settings';
import { createSuccessResponse, createErrorResponse } from '../lib/response-handler';

// Extend Express Request type to include user
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
  };
}

const router: Router = express.Router();

// Save settings
router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const settings: Partial<Settings> = req.body;
      // Get or create settings and user
      let userData = await prisma.user.findFirst({
     
      });

    if (!userData) {
      return res.status(401).json(createErrorResponse('User not found'));
    }

    // Remove user property, id, and userId from settings to avoid type conflicts
    const { user: _, id: __, userId: ___, ...settingsData } = settings;

    const result = await prisma.settings.upsert({
      where: {
        userId: userData.id
      },
      create: {
        ...settingsData,
        userId: userData.id
      },
      update: {
        ...settingsData
      }
    });

    res.json(createSuccessResponse(result));
  } catch (error) {
    console.error('Failed to save settings:', error);
    res.status(500).json(createErrorResponse(error instanceof Error ? error.message : 'Failed to save settings'));
  }
});

// Load settings
router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
     // Get or create settings and user
     let userData = await prisma.user.findFirst({
     
    });

    if (!userData) {
      return res.json(createErrorResponse('User not found'));
    }

    const settings = await prisma.settings.findFirst({
      where: {
        userId: userData.id
      },
      include: {
        user: true
      }
    });
    
    if (!settings) {
      // Create default settings if none exist
      const { user: _, ...cleanDefaultSettings } = defaultSettings;
      const settingsData = {
        ...cleanDefaultSettings,
        userId: userData.id
      };

      const newSettings = await prisma.settings.create({
        data: settingsData,
        include: {
          user: true
        }
      });

      return res.json(createSuccessResponse(newSettings));
    }

    res.json(createSuccessResponse(settings));
  } catch (error) {
    console.error('Failed to load settings:', error);
    res.status(500).json(createErrorResponse(error instanceof Error ? error.message : 'Failed to load settings'));
  }
});

// Set default configuration
router.post('/default', async (req: AuthenticatedRequest, res) => {
  try {

      // Get or create settings and user
      let userData = await prisma.user.findFirst({
     
      });
   
    

    if (!userData) {
      return res.status(401).json(createErrorResponse('User not found'));
    }

    const { user: _, ...cleanDefaultSettings } = defaultSettings;
    const settingsData = {
      ...cleanDefaultSettings,
      initialized: true,
      userId: userData.id
    };

    const result = await prisma.settings.upsert({
      where: {
        userId: userData.id
      },
      create: settingsData,
      update: settingsData
    });
    
    res.json(createSuccessResponse(result));
  } catch (error) {
    console.error('Failed to set default configuration:', error);
    res.status(500).json(createErrorResponse(error instanceof Error ? error.message : 'Failed to set default configuration'));
  }
});

export default router; 
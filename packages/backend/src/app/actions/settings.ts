'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { defaultSettings } from '@/lib/settings';
import { Settings } from '@/types/settings';

import { getCurrentUser } from './user';
import { createSuccessResponse, createErrorResponse } from '@/lib/error-handler';



// all settings should be there
export async function saveSettings(settings: Partial<Settings>) {
  try {
    const response = await getCurrentUser();
    const user = response.data;
    if (!user?.id) {
      return createErrorResponse('User not found');
    }

    const existingSettings = await prisma.settings.findFirst({
      where: {
        userId: user.id
      }
    });

    // Remove user property from settings to avoid type conflicts
    const { user: _, ...settingsData } = settings;
    
    let result;
    if (existingSettings) {
      result = await prisma.settings.update({
        where: { id: existingSettings.id },
        data: {
          ...settingsData,
          userId: user.id
        }
      });
    } else {
      result = await prisma.settings.create({
        data: {
          ...settingsData,
          userId: user.id
        }
      });
    }

    revalidatePath('/settings');
    return createSuccessResponse(result);
  } catch (error) {
    console.error('Failed to save settings:', error);
    return createErrorResponse(error instanceof Error ? error.message : 'Failed to save settings');
  }
}

export async function loadSettings() {
  try {
    const response = await getCurrentUser();
    const user = response.data;
    if (!user?.id) {
      return createErrorResponse('User not found');
    }

    const settings = await prisma.settings.findFirst({
      where: {
        userId: user.id
      },
      include: {
        user: true,
        embeddingModel: true,
        embeddingProvider: true
      }
    });
    
    if (!settings) {
      // Create default settings if none exist
      const { user: _, ...cleanDefaultSettings } = defaultSettings;
      const settingsData = {
        ...cleanDefaultSettings,
        userId: user.id
      };

      const newSettings = await prisma.settings.create({
        data: settingsData,
        include: {
          user: true,
          embeddingModel: true,
          embeddingProvider: true
        }
      });

      return createSuccessResponse(newSettings);
    }

    return createSuccessResponse(settings);
  } catch (error) {
    console.error('Failed to load settings:', error);
    return createErrorResponse(error instanceof Error ? error.message : 'Failed to load settings');
  }
}

export async function setDefaultConfiguration() {
  try {
    const response = await getCurrentUser();
    const user = response.data;
    if (!user?.id) {
      return createErrorResponse('User not found');
    }

    const { user: _, ...cleanDefaultSettings } = defaultSettings;
    const settingsData = {
      ...cleanDefaultSettings,
      initialized: true,
      userId: user.id
    };

    // Save settings to database
    const result = await prisma.settings.upsert({
      where: { id: 1 },
      create: settingsData,
      update: settingsData
    });

    revalidatePath('/settings');
    revalidatePath('/');
    
    return createSuccessResponse(result);
  } catch (error) {
    console.error('Failed to set default configuration:', error);
    return createErrorResponse(error instanceof Error ? error.message : 'Failed to set default configuration');
  }
}

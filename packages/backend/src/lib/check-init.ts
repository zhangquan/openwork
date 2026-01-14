import { PrismaClient } from '@prisma/client/edge'

const prisma = new PrismaClient()

export async function checkInitialization(): Promise<{ initialized: boolean }> {
  try {
    const settings = await prisma.settings.findFirst({
      select: { initialized: true }
    });
    return { initialized: Boolean(settings?.initialized) };
  } catch (error) {
    console.error('Failed to check initialization status:', error);
    return { initialized: false };
  }
} 
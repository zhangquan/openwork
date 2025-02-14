import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/model-settings?provider=xxx&modelName=xxx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const provider = searchParams.get('provider');
    const modelName = searchParams.get('modelName');

    if (!provider || !modelName) {
      return NextResponse.json({ error: 'Provider and model name are required' }, { status: 400 });
    }

    const settings = await prisma.modelSettings.findUnique({
      where: {
        provider_modelName: {
          provider,
          modelName,
        },
      },
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Failed to get model settings:', error);
    return NextResponse.json({ error: 'Failed to get model settings' }, { status: 500 });
  }
}

// POST /api/model-settings
export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { provider, modelName, ...settings } = data;

    if (!provider || !modelName) {
      return NextResponse.json({ error: 'Provider and model name are required' }, { status: 400 });
    }

    const modelSettings = await prisma.modelSettings.upsert({
      where: {
        provider_modelName: {
          provider,
          modelName,
        },
      },
      update: settings,
      create: {
        provider,
        modelName,
        ...settings,
      },
    });

    return NextResponse.json(modelSettings);
  } catch (error) {
    console.error('Failed to save model settings:', error);
    return NextResponse.json({ error: 'Failed to save model settings' }, { status: 500 });
  }
} 
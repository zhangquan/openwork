import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET /api/settings/llm
export async function GET() {
  try {
    const providers = await prisma.providerSetting.findMany();
    return NextResponse.json(providers);
  } catch (error) {
    console.error('Failed to fetch provider settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch provider settings' },
      { status: 500 }
    );
  }
}

// POST /api/settings/llm
export async function POST(request: Request) {
  try {
    const { provider, config } = await request.json();

    const updatedProvider = await prisma.providerSetting.upsert({
      where: {
        provider: provider,
      },
      update: {
        ...config,
      },
      create: {
        provider: provider,
        ...config,
      },
    });

    return NextResponse.json(updatedProvider);
  } catch (error) {
    console.error('Failed to update provider settings:', error);
    return NextResponse.json(
      { error: 'Failed to update provider settings' },
      { status: 500 }
    );
  }
}

// DELETE /api/settings/llm
export async function DELETE(request: Request) {
  try {
    const { provider } = await request.json();

    await prisma.providerSetting.delete({
      where: {
        provider: provider,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete provider settings:', error);
    return NextResponse.json(
      { error: 'Failed to delete provider settings' },
      { status: 500 }
    );
  }
} 
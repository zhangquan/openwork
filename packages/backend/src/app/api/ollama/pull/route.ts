import { NextRequest, NextResponse } from 'next/server';
import { Ollama } from 'ollama';

const ollamaClient = new Ollama({
  host: 'http://localhost:11434',
});

export async function POST(request: NextRequest) {
  try {
    const { model } = await request.json();
    
    if (!model) {
      return NextResponse.json({ error: 'Model name is required' }, { status: 400 });
    }

    // Pull the model
    await ollamaClient.pull({ model });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error pulling model:', error);
    return NextResponse.json(
      { error: 'Failed to pull model' }, 
      { status: 500 }
    );
  }
} 
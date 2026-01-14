export interface StreamChunk {
  choices?: Array<{
    delta?: {
      content?: string;
    };
  }>;
  error?: string;
}

export async function* processStream(stream: AsyncIterable<any>): AsyncGenerator<StreamChunk> {
  try {
    for await (const chunk of stream) {
      if (chunk.error) {
        throw new Error(chunk.error);
      }
      if (chunk.choices?.[0]?.delta?.content) {
        yield chunk;
      }
    }
  } catch (error) {
    console.error('Stream processing error:', error);
    throw error;
  }
}

export function createStreamFromMessage(message: any): AsyncIterableIterator<any> {
  return (async function* () {
    if (message) {
      for await (const chunk of message) {
        yield chunk;
      }
    }
  })();
} 
import { ChatOllama } from "@langchain/ollama";
import { Tool, tool } from "@langchain/core/tools";
import { HumanMessage, SystemMessage, AIMessage }  from "@langchain/core/messages";
import { lightragClient } from '@/lib/rpc-client';
import { generateRagSystemMessage, defaultSystemMessage } from '@/lib/templates';
import { RagAgent, RagAgentConfig, ChatResponse, Message } from './base-agent';

class KnowledgeRetrievalTool extends Tool {
  name = 'knowledge_retrieval';
  description = 'Retrieves relevant information from the knowledge base for a given query';
  private embeddingModel: string;
  private ragMode: 'naive' | 'graph';
  private topK: number;

  constructor(embeddingModel: string, ragMode: 'naive' | 'graph', topK: number) {
    super();
    this.embeddingModel = embeddingModel;
    this.ragMode = ragMode;
    this.topK = topK;
  }

  async _call(query: string): Promise<string> {
    try {
      const result = await lightragClient.ragQuery(
        query,
        'default', // Using default model since this is just for retrieval
        this.ragMode,
        this.embeddingModel,
        this.topK,
        false
      );
      return result || 'No relevant information found.';
    } catch (error) {
      console.error('Knowledge retrieval failed:', error);
      return 'Failed to retrieve information from knowledge base.';
    }
  }
}

class RagDetectionTool extends Tool {
  name = 'rag_detection';
  description = 'Determines if a query requires retrieving information from a knowledge base';

  async _call(query: string): Promise<string> {
    const keywords = {
      factual: ['what is', 'how to', 'explain', 'who', 'when', 'where', 'why', 'tell me about'],
      conversational: ['hello', 'hi', 'thanks', 'bye', 'how are you']
    };

    if (keywords.conversational.some(k => query.toLowerCase().includes(k))) {
      return 'false';
    }
    if (keywords.factual.some(k => query.toLowerCase().includes(k))) {
      return 'true';
    }

    return 'analyze';
  }
}

export class ToolBasedRagAgent implements RagAgent {
  private model: ChatOllama;
  private embeddingModel: string;
  private ragMode: 'naive' | 'graph';
  private topK: number;
  private messages: Message[] = [];
  private ragDetectionTool: RagDetectionTool;
  private knowledgeRetrievalTool: KnowledgeRetrievalTool;

  constructor(config: RagAgentConfig) {
    this.embeddingModel = config.embeddingModel || 'nomic-embed-text';
    this.ragMode = config.ragMode || 'naive';
    this.topK = config.topK || 3;
    this.ragDetectionTool = new RagDetectionTool();
    this.knowledgeRetrievalTool = new KnowledgeRetrievalTool(
      this.embeddingModel,
      this.ragMode,
      this.topK
    );
    
    this.model = new ChatOllama({
      baseUrl: 'http://localhost:11434',
      model: config.modelName
    });
    
    // Initialize with default system message
    this.messages.push(new SystemMessage(defaultSystemMessage));
  }

  private async shouldUseRag(query: string): Promise<boolean> {
    const toolResult = await this.ragDetectionTool._call(query);
    
    if (toolResult !== 'analyze') {
      return toolResult === 'true';
    }

    const ragDetectionPrompt = `Given the following user query, determine if it requires retrieving information from a knowledge base.
    Consider:
    1. Does it ask for specific facts or knowledge?
    2. Could this be answered with general knowledge?
    3. Is it a request for information vs casual conversation?
    
    Query: "${query}"
    
    Respond with 'true' if external knowledge is needed, or 'false' if not.`;

    const response = await this.model.call([new HumanMessage(ragDetectionPrompt)]);
    const responseContent = typeof response.content === 'string' ? response.content : '';
    return responseContent.toLowerCase().includes('true');
  }

  private async performRagQuery(query: string): Promise<string> {
    try {
      return await this.knowledgeRetrievalTool._call(query);
    } catch (error) {
      console.error('RAG query failed:', error);
      return '';
    }
  }

  public async chat(userMessage: string): Promise<ChatResponse> {
    try {
      this.messages.push(new HumanMessage(userMessage));

      const needsRag = await this.shouldUseRag(userMessage);
      let ragResult = '';
      let thinking = '';

      if (needsRag) {
        thinking = `<think>Searching knowledge base for: ${userMessage}</think>`;
        ragResult = await this.performRagQuery(userMessage);
        
        if (ragResult) {
          this.messages[0] = new SystemMessage(generateRagSystemMessage(ragResult));
        }
      }

      const response = await this.model.call(this.messages);
      this.messages.push(new AIMessage(response.content));

      if (this.messages.length > 10) {
        this.messages = [
          this.messages[0],
          ...this.messages.slice(-8)
        ];
      }

      return {
        content: typeof response.content === 'string' ? response.content : '',
        thinking: thinking || undefined,
        rag: ragResult || undefined
      };
    } catch (error) {
      console.error('Chat error:', error);
      throw error;
    }
  }

  public clearHistory(): void {
    this.messages = [this.messages[0]];
  }

  public setRagMode(mode: 'naive' | 'graph'): void {
    this.ragMode = mode;
  }
} 
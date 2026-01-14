import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage, AIMessage }  from "@langchain/core/messages";
import { lightragClient } from '@/lib/rpc-client';
import { generateRagSystemMessage, defaultSystemMessage } from '@/lib/templates';
import { RagAgentConfig, ChatResponse } from './base-agent';
import { RagAgentFactory, RagAgentType } from './agent-factory';

interface OllamaRagAgentConfig {
  modelName: string;
  embeddingModel?: string;
  ragMode?: 'naive' | 'graph';
  topK?: number;
}

interface AgentState {
  messages: (HumanMessage | AIMessage | SystemMessage)[];
  userInput: string;
  needsRag: boolean;
  ragResult?: string;
  thinking?: string;
  finalResponse?: string;
}

export class OllamaRagAgent {
  private agent: RagAgentFactory;
  private currentType: RagAgentType;
  private config: RagAgentConfig;

  constructor(config: RagAgentConfig, type: RagAgentType = 'tool') {
    this.agent = RagAgentFactory.getInstance();
    this.currentType = type;
    this.config = config;
    this.agent.createAgent(type, config);
  }

  public async chat(userMessage: string): Promise<ChatResponse> {
    const agent = this.agent.getAgent(this.currentType);
    if (!agent) {
      throw new Error('Agent not initialized');
    }
    return agent.chat(userMessage);
  }

  public clearHistory(): void {
    this.agent.clearAgent(this.currentType);
  }

  public setRagMode(mode: 'naive' | 'graph'): void {
    const agent = this.agent.getAgent(this.currentType);
    if (agent) {
      agent.setRagMode(mode);
    }
  }

  public switchImplementation(type: RagAgentType): void {
    this.currentType = type;
    this.agent.createAgent(type, this.config);
  }
} 
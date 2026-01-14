import { ChatOllama } from "@langchain/ollama";
import { HumanMessage, SystemMessage, AIMessage }  from "@langchain/core/messages";
import { StateGraph, END } from 'langgraph';
import { lightragClient } from '@/lib/rpc-client';
import { generateRagSystemMessage, defaultSystemMessage } from '@/lib/templates';
import { RagAgent, RagAgentConfig, ChatResponse, BaseAgentState } from './base-agent';

export class GraphBasedRagAgent implements RagAgent {
  private model: ChatOllama;
  private embeddingModel: string;
  private ragMode: 'naive' | 'graph';
  private topK: number;
  private workflow: StateGraph<BaseAgentState>;

  constructor(config: RagAgentConfig) {
    this.model = new ChatOllama({
      baseUrl: 'http://localhost:11434',
      model: config.modelName,
    });
    this.embeddingModel = config.embeddingModel || 'nomic-embed-text';
    this.ragMode = config.ragMode || 'naive';
    this.topK = config.topK || 3;
    
    this.initializeWorkflow();
  }

  private initializeWorkflow() {
    const workflow = new StateGraph<BaseAgentState>({
      channels: ['messages', 'userInput', 'needsRag', 'ragResult', 'thinking', 'finalResponse']
    });

    workflow.addNode('detect_rag', async (state: BaseAgentState) => {
      const detectionPrompt = `Given the following user query, determine if it requires retrieving information from a knowledge base.
      Consider:
      1. Does it ask for specific facts or knowledge?
      2. Could this be answered with general knowledge?
      3. Is it a request for information vs casual conversation?
      
      Query: "${state.userInput}"
      
      Respond with 'true' if external knowledge is needed, or 'false' if not.`;

      const response = await this.model.call([new HumanMessage(detectionPrompt)]);
      return {
        ...state,
        needsRag: response.content.toLowerCase().includes('true'),
        thinking: '<think>Analyzing if knowledge retrieval is needed...</think>'
      };
    });

    workflow.addNode('perform_rag', async (state: BaseAgentState) => {
      if (!state.needsRag) return state;

      const ragResult = await lightragClient.ragQuery(
        state.userInput,
        this.model.model,
        this.ragMode,
        this.embeddingModel,
        this.topK,
        false
      );

      return {
        ...state,
        ragResult,
        thinking: '<think>Retrieving relevant information from knowledge base...</think>'
      };
    });

    workflow.addNode('generate_response', async (state: BaseAgentState) => {
      const messages = [...state.messages];
      
      if (state.ragResult) {
        messages[0] = new SystemMessage(generateRagSystemMessage(state.ragResult));
      }
      
      messages.push(new HumanMessage(state.userInput));
      const response = await this.model.call(messages);
      
      return {
        ...state,
        messages: [...messages, new AIMessage(response.content)],
        finalResponse: response.content
      };
    });

    workflow.addEdge('detect_rag', 'perform_rag');
    workflow.addEdge('perform_rag', 'generate_response');
    workflow.addEdge('generate_response', END);

    workflow.setEntryPoint('detect_rag');

    this.workflow = workflow;
  }

  public async chat(userMessage: string): Promise<ChatResponse> {
    try {
      const initialState: BaseAgentState = {
        messages: [new SystemMessage(defaultSystemMessage)],
        userInput: userMessage,
        needsRag: false
      };

      const finalState = await this.workflow.invoke(initialState);

      if (finalState.messages.length > 10) {
        finalState.messages = [
          finalState.messages[0],
          ...finalState.messages.slice(-8)
        ];
      }

      return {
        content: finalState.finalResponse!,
        thinking: finalState.thinking,
        rag: finalState.ragResult
      };
    } catch (error) {
      console.error('Chat error:', error);
      throw error;
    }
  }

  public clearHistory(): void {
    this.initializeWorkflow();
  }

  public setRagMode(mode: 'naive' | 'graph'): void {
    this.ragMode = mode;
  }
} 
import { RagAgent, RagAgentConfig } from './base-agent';
import { ToolBasedRagAgent } from './tool-based-agent';
import { GraphBasedRagAgent } from './graph-based-agent';

export type RagAgentType = 'tool' | 'graph';

export class RagAgentFactory {
  private static instance: RagAgentFactory;
  private agents: Map<RagAgentType, RagAgent>;

  private constructor() {
    this.agents = new Map();
  }

  public static getInstance(): RagAgentFactory {
    if (!RagAgentFactory.instance) {
      RagAgentFactory.instance = new RagAgentFactory();
    }
    return RagAgentFactory.instance;
  }

  public createAgent(type: RagAgentType, config: RagAgentConfig): RagAgent {
    let agent = this.agents.get(type);
    
    if (!agent) {
      switch (type) {
        case 'tool':
          agent = new ToolBasedRagAgent(config);
          break;
        case 'graph':
          agent = new GraphBasedRagAgent(config);
          break;
        default:
          throw new Error(`Unknown agent type: ${type}`);
      }
      this.agents.set(type, agent);
    }
    
    return agent;
  }

  public getAgent(type: RagAgentType): RagAgent | undefined {
    return this.agents.get(type);
  }

  public clearAgent(type: RagAgentType): void {
    const agent = this.agents.get(type);
    if (agent) {
      agent.clearHistory();
    }
  }

  public clearAllAgents(): void {
    this.agents.forEach(agent => agent.clearHistory());
  }
} 
"""Agent Factory - Common utilities for creating and configuring agents

This module provides factory functions and utilities for creating and configuring
different types of agents with consistent configuration handling.
"""

from typing import Optional, Dict, Any, List, Union
import logging

from agno.agent import Agent, AgentMemory
from agno.tools.googlesearch import GoogleSearchTools
from agno.tools.baidusearch import BaiduSearchTools
from agno.tools.newspaper4k import Newspaper4kTools
from agent.tools.crawl4ai import Crawl4aiTools
# from agno.tools.crawl4ai import Crawl4aiTools
from agent.tools.enhanced_search import EnhancedSearchTools, get_enhanced_search_tool
from agent.tools import PlanTool

from agent.agentic_rag import get_agentic_rag_agent
from agent.task_planner_agent import get_task_planner_agent
# from agent.task_planner_agent_plan_step import get_task_planner_agent
from agno.agent import Agent, AgentMemory, RunResponse, Message
from agno.knowledge import AgentKnowledge
from agno.memory.manager import MemoryManager
from agno.memory.classifier import MemoryClassifier
from agno.memory.summarizer import MemorySummarizer
from agno.exceptions import AgnoError
from agno.models.base import Model
from config.model_config import get_embedder, get_model
from config.config import config
from db.factory import (
    get_memory_db,
    get_session_db,
    get_vector_db
)



logger = logging.getLogger(__name__)

# Default configuration values
DEFAULT_MODEL_ID = "alibaba:qwen-max"
DEFAULT_EMBEDDER_ID = "alibaba:multimodal-embedding-v1"

def configure_agent_tools(tools_config: Dict[str, Any]) -> List[Any]:
    """Configure agent tools based on the provided configuration.
    
    Args:
        tools_config: Dictionary containing tool configuration
            Example: {'knowledge': True, 'memory': True, 'webSearch': 'googleSearch', 
                     'newspaper': True, 'crawl': 'crawl4Ai', 'enhancedSearch': True,
                     'planTool': True}
    
    Returns:
        List of configured tool instances
    """
    configured_tools = []
    search_engine = tools_config.get('webSearch')
    if search_engine:
        configured_tools.append(get_enhanced_search_tool(search_engine=search_engine))
    
    # Configure newspaper tool
    if tools_config.get('newspaper', False):
        configured_tools.append(Newspaper4kTools())
    
    # Configure crawl tool
    if tools_config.get('crawl') == 'crawl4Ai':
        # Use the original Crawl4aiTools from agno instead of our custom implementation
        configured_tools.append(Crawl4aiTools())
    
    # Note: Knowledge and memory are typically configured separately
    # as they require additional setup with vector databases
    
    return configured_tools

def configure_model_settings(model_config: Dict[str, Any]) -> Dict[str, Any]:
    """Configure model settings based on the provided configuration.
    
    Args:
        model_config: Dictionary containing model configuration
            Example: {'modelId': 'cm7jawver001y47u1oxtoy26y', 'num_ctx': 4096, 
                     'temperature': 0.7, 'top_p': 1, ...}
    
    Returns:
        Dictionary with model settings to be applied to the agent
    """
    model_settings = {}
    
    # Map model configuration to agent settings
    if 'temperature' in model_config:
        model_settings['temperature'] = model_config['temperature']
    
    if 'top_p' in model_config:
        model_settings['top_p'] = model_config['top_p']
        
    if 'presence_penalty' in model_config:
        model_settings['presence_penalty'] = model_config['presence_penalty']
        
    if 'frequency_penalty' in model_config:
        model_settings['frequency_penalty'] = model_config['frequency_penalty']
        
    if 'top_k' in model_config:
        model_settings['top_k'] = model_config['top_k']
        
    if 'max_tokens' in model_config:
        model_settings['max_tokens'] = model_config['max_tokens']
    
    if 'num_ctx' in model_config:
        model_settings['num_ctx'] = model_config['num_ctx']
    
    # Additional settings
    if 'functionCalling' in model_config:
        model_settings['function_calling'] = model_config['functionCalling']
    
    if 'responseStructure' in model_config:
        model_settings['structured_response'] = model_config['responseStructure']
    
    if 'reasoning' in model_config:
        model_settings['reasoning'] = model_config['reasoning']
    
    if 'multimodal' in model_config:
        model_settings['multimodal'] = model_config['multimodal']
    
    return model_settings

def configure_agent_knowledge(tools_config: Dict[str, Any], embedder_id: str, model_id: str, user_id: str, session_id: str) -> Optional[AgentKnowledge]:
    
    """Configure agent knowledge based on the provided configuration.
    
    Args:
        tools_config: Dictionary containing tool configuration
            Example: {'knowledge': True, 'memory': True, 'webSearch': 'googleSearch', 
                     'newspaper': True, 'crawl': 'crawl4Ai'}
        embedder_id: ID of the embedder to use
        model_id: ID of the model to use
        user_id: User ID for the agent
        session_id: Session ID for the agent
    
    Returns:
        Configured AgentKnowledge instance or None if knowledge is disabled
    """
    agent_knowledge = None
    
    # Configure knowledge if enabled
    if tools_config.get('knowledge', False):
        embedder = get_embedder(embedder_id)
        vector_db = get_vector_db(embedder)
        agent_knowledge = AgentKnowledge(
            vector_db=vector_db,
            num_documents=2,
        )
    
    return agent_knowledge

def configure_agent_memory(tools_config: Dict[str, Any], model_id: str, user_id: str) -> Optional[AgentMemory]:
    
    """Configure agent memory based on the provided configuration.
    
    Args:
        tools_config: Dictionary containing tool configuration
            Example: {'knowledge': True, 'memory': True, 'webSearch': 'googleSearch', 
                     'newspaper': True, 'crawl': 'crawl4Ai'}
        model_id: ID of the model to use
        user_id: User ID for the agent
    
    Returns:
        Configured AgentMemory instance or None if memory is disabled
    """
    agent_memory = None
    
    # Configure memory if enabled
    if tools_config.get('memory', False):
        model = get_model(model_id)
        memory_db = get_memory_db()
        
        agent_memory = AgentMemory(
            user_id=user_id,
            db=memory_db,
            create_user_memories=True,
            create_session_summary=False,
            summarizer=MemorySummarizer(model=model),
            classifier=MemoryClassifier(model=model),
            manager=MemoryManager(user_id=user_id, model=model)
        )
    
    return agent_memory

def apply_agent_config(
    config: Optional[Dict[str, Any]],
    model_id: str,
    embedder_id: str,
    user_id: str,
    session_id: str,
    debug_mode: bool
) -> Dict[str, Any]:
    """Apply configuration to an agent based on config.
    
    Args:
        config: Configuration dictionary
        model_id: ID of the model to use
        embedder_id: ID of the embedder to use
        user_id: User ID for the agent
        session_id: Session ID for the agent
        debug_mode: Whether to enable debug mode
        
    Returns:
        Dictionary with agent configuration settings
    """
    agent_config = {}
    agent_type = config.get('agent', 'chat')
    
    # Handle None config case
    if config is None:
        return agent_config
    
    # Apply model settings if available
    if 'modelConfig' in config:
        model_settings = configure_model_settings(config['modelConfig'])
        agent_config['model_config'] = model_settings

    ## configure knowledge
    if agent_type == "rag" or agent_type == "agent":
        # Configure knowledge if available
        if(embedder_id):
            knowledge = configure_agent_knowledge(
                config.get('tools', {}), 
                embedder_id, 
                model_id, 
                user_id, 
                session_id
            )
            if knowledge:
                agent_config['knowledge'] = knowledge


        # Configure memory if available
        memory = configure_agent_memory(
            config.get('tools', {}),
            model_id,
            user_id
        )
        if memory:
            agent_config['memory'] = memory
        
        if agent_type == "agent":
            # Configure tools if available
            if 'tools' in config:
                tools = configure_agent_tools(config.get('tools', {}))
                agent_config['tools'] = tools


    return agent_config

def get_agent_by_config(
    agent_type: str = "agentic_rag",
    model_id: str = "alibaba:qwen-max",
    embedder_id: Optional[str] = "alibaba:multimodal-embedding-v1",
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
    config: Optional[Dict[str, Any]] = None,
    **kwargs
) -> Agent:
    """Factory function to create an agent based on the specified type.
    
    Args:
        agent_type: Type of agent ('agentic_rag', 'task_planner')
        model_id: ID of the model to use (default: "alibaba:qwen-max")
        embedder_id: ID of the embedder to use (default: "alibaba:multimodal-embedding-v1")
        user_id: User ID for the agent (optional)
        session_id: Session ID for the agent (optional)
        debug_mode: Whether to enable debug mode (default: True)
        config: Configuration dictionary (optional)
            Can include:
            - modelConfig: Model configuration settings
            - tools: Tools configuration settings
            - voiceChat: Voice chat settings
            - audioTranscribe: Audio transcribe settings
        **kwargs: Additional keyword arguments for the agent
        
    Returns:
        Agent: Configured Agent instance
    """
    # Validate and normalize config if provided
    if config is not None and not isinstance(config, dict):
        raise ValueError("Config must be a dictionary")
    
    # Apply agent configuration
    agent_config = apply_agent_config(
        config, 
        model_id, 
        embedder_id, 
        user_id, 
        session_id, 
        debug_mode
    )
    

    
    # Create the agent based on the specified type
    if agent_type == "agent":
        agent = get_task_planner_agent(
            model_id=model_id,
            embedder_id=embedder_id,
            user_id=user_id,
            session_id=session_id,
            debug_mode=debug_mode,
            config=agent_config,
            **kwargs
        )

    else:
        # Default to agentic_rag
        agent = get_agentic_rag_agent(
            model_id=model_id,
            embedder_id=embedder_id,
            user_id=user_id,
            session_id=session_id,
            debug_mode=debug_mode,
            config=agent_config,
            **kwargs
        )
    
    
    return agent 
"""🤖 Agentic RAG Agent - Your AI Knowledge Assistant!

This advanced example shows how to build a sophisticated RAG (Retrieval Augmented Generation) system that
leverages vector search and LLMs to provide deep insights from any knowledge base.

The agent can:
- Process and understand documents from multiple sources (PDFs, websites, text files)
- Build a searchable knowledge base using vector embeddings
- Maintain conversation context and memory across sessions
- Provide relevant citations and sources for its responses
- Generate summaries and extract key insights
- Answer follow-up questions and clarifications

Example queries to try:
- "What are the key points from this document?"
- "Can you summarize the main arguments and supporting evidence?"
- "What are the important statistics and findings?"
- "How does this relate to [topic X]?"
- "What are the limitations or gaps in this analysis?"
- "Can you explain [concept X] in more detail?"
- "What other sources support or contradict these claims?"

The agent uses:
- Vector similarity search for relevant document retrieval
- Conversation memory for contextual responses
- Citation tracking for source attribution
- Dynamic knowledge base updates

View the README for instructions on how to run the application.
"""

from typing import Optional, Tuple, Dict, Any, List

from agno.agent import Agent, AgentMemory
from agno.knowledge import AgentKnowledge
from agno.tools.duckduckgo import DuckDuckGoTools
from agno.tools.googlesearch import GoogleSearchTools
from agno.tools.crawl4ai import Crawl4aiTools
from agno.memory.manager import MemoryManager
from agno.memory.classifier import MemoryClassifier
from agno.memory.summarizer import MemorySummarizer
from config.model_config import get_embedder, get_model
from config.config import config
from db.factory import (
    get_memory_db,
    get_session_db,
    get_vector_db
)
from agno.knowledge.combined import CombinedKnowledgeBase
from agno.tools.newspaper4k import Newspaper4kTools
from agent.tools.enhanced_search import EnhancedSearchTools, get_enhanced_search_tool

def get_agentic_rag_agent(
    model_id: str = "alibaba:qwen-max",  # Default to qwen provider
    embedder_id: Optional[str] = "alibaba:multimodal-embedding-v1",
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
    config: Optional[Dict[str, Any]] = None
) -> Agent:
    """Get an Agentic RAG Agent with Memory.
    
    Args:
        model_id: Model provider and name in format "provider:model"
        embedder_id: Optional embedder provider and name. If not provided, knowledge base features will be disabled
        user_id: Optional user identifier
        session_id: Optional session identifier
        debug_mode: Enable debug logging
        config: Optional configuration dictionary
        
    Returns:
        Configured Agent instance
    """
    # Get model and embedder based on provider
    model = get_model(model_id)
    
    # Get shared database instances - they will be initialized on first access
    session_db = get_session_db()

    instructions = [
        "You are a helpful Agent called 'Agentic RAG' and your goal is to assist the user in the best way possible.",
        "You can use the enhanced_search_tool to search the web for information when needed.",
        "Always provide accurate and relevant information based on the user's query.",
        "If you don't know the answer, use the search tools to find information."
    ]
    
    knowledge_base = config.get('knowledge', None)
    memory = config.get('memory', None)
    
    # Get tools from config or initialize empty list
    tools = config.get('tools', [])
    if isinstance(tools, dict):
        tools = [tools]
    elif not isinstance(tools, list):
        tools = []
    
   
    agentic_rag_agent: Agent = Agent(
        name="agentic_rag_agent",
        session_id=session_id,
        user_id=user_id,
        model=model,
        storage=session_db,
        memory=memory,
        knowledge=knowledge_base,
        description="You are a helpful Agent called 'Agentic RAG' and your goal is to assist the user in the best way possible.",
        instructions=instructions,
        # search_knowledge=bool(knowledge_base),
        # read_chat_history=True,
        tools=tools,
        tool_call_limit=5,
        reasoning=False,
        # reasoning_model=model,
        markdown=True,
        show_tool_calls=True,
        add_history_to_messages=True,
        add_datetime_to_instructions=True,
        debug_mode=True,
        # read_tool_call_history=True,
        num_history_responses=3,
        # stream_intermediate_steps=True
    )

    return agentic_rag_agent

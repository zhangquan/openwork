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

from typing import Optional, Tuple

from agno.agent import Agent, AgentMemory
from agno.knowledge import AgentKnowledge
from agno.tools.duckduckgo import DuckDuckGoTools
from agno.memory.manager import MemoryManager
from config.model_config import get_provider_model, get_provider_embedder, get_model_and_embedder
from config.config import config
from db.factory import (
    get_memory_db,
    get_session_db,
    get_vector_db
)

def get_agentic_rag_agent(
    model_id: str = "qwen:qwen-max",  # Default to qwen provider
    embedder_id: Optional[str] = "qwen:multimodal-embedding-v1",
    user_id: Optional[str] = None,
    session_id: Optional[str] = None,
    debug_mode: bool = True,
) -> Agent:
    """Get an Agentic RAG Agent with Memory.
    
    Args:
        model_id: Model provider and name in format "provider:model"
        embedder_id: Optional embedder provider and name. If not provided, knowledge base features will be disabled
        user_id: Optional user identifier
        session_id: Optional session identifier
        debug_mode: Enable debug logging
        
    Returns:
        Configured Agent instance
    """
    # Get model and embedder based on provider
    model, embedder = get_model_and_embedder(model_id, embedder_id)
    print(model, embedder)
    # Get shared database instances - they will be initialized on first access
    memory_db = get_memory_db()
    session_db = get_session_db()
    
    # Define persistent memory for chat history
    memory = AgentMemory(
        db=memory_db,
        create_user_memories=True,
        create_session_summary=False,
        manager=MemoryManager(
            user_id=user_id,
            model=model,
        ),
    )

    # Initialize knowledge base only if embedder is available
    knowledge_base = None
    if embedder:
        vector_db = get_vector_db(embedder)
        knowledge_base = AgentKnowledge(
            vector_db=vector_db,
            num_documents=3,
        )

    # Create the Agent with conditional knowledge base support
    base_instructions = [
        "1. Context Management:",
        "   - Use get_chat_history tool to maintain conversation continuity",
        "   - Reference previous interactions when relevant",
        "   - Keep track of user preferences and prior clarifications",
        "2. External Search:",
        "   - Use duckduckgo_search for information retrieval",
        "   - Focus on reputable sources and recent information",
        "   - Cross-reference information from multiple sources when possible",
        "3. Response Quality:",
        "   - Provide specific citations and sources for claims",
        "   - Structure responses with clear sections and bullet points when appropriate",
        "   - Include relevant quotes from source materials",
    ]

    knowledge_base_instructions = [
        "1. Knowledge Base Search:",
        "   - ALWAYS start by searching the knowledge base using search_knowledge_base tool",
        "   - Analyze ALL returned documents thoroughly before responding",
        "   - If multiple documents are returned, synthesize the information coherently",
    ]

    print(model, embedder)
    agentic_rag_agent: Agent = Agent(
        name="agentic_rag_agent",
        session_id=session_id,
        user_id=user_id,
        model=model,
        storage=session_db,
        memory=memory,
        knowledge=knowledge_base,
        description="You are a helpful Agent called 'Agentic RAG' and your goal is to assist the user in the best way possible.",
        instructions=knowledge_base_instructions + base_instructions if knowledge_base else base_instructions,
        search_knowledge=bool(knowledge_base),
        read_chat_history=True,
        tools=[DuckDuckGoTools()],
        markdown=True,
        show_tool_calls=True,
        add_history_to_messages=True,
        add_datetime_to_instructions=True,
        debug_mode=True,
        read_tool_call_history=True,
        num_history_responses=3,
    )

    return agentic_rag_agent

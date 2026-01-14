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

from typing import Optional, Tuple, Dict, Any
from textwrap import dedent
from agno.agent import Agent, AgentMemory
from agno.knowledge import AgentKnowledge
from agno.tools.duckduckgo import DuckDuckGoTools
from agno.tools.googlesearch import GoogleSearchTools
from agno.tools.crawl4ai import Crawl4aiTools
from agno.memory.manager import MemoryManager
from agno.memory.classifier import MemoryClassifier
from agno.memory.summarizer import MemorySummarizer
from config.model_config import  get_embedder,get_model
from config.config import config
from db.factory import (
    get_memory_db,
    get_session_db,
    get_vector_db
)
from agno.knowledge.combined import CombinedKnowledgeBase
from agno.tools.newspaper4k import Newspaper4kTools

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
        
    Returns:
        Configured Agent instance
    """
    # Get model and embedder based on provider
    model = get_model(model_id)
    
    print(model_id, embedder_id)
    # Get shared database instances - they will be initialized on first access
    memory_db = get_memory_db()
    session_db = get_session_db()
    
    # Define persistent memory for chat history

   

    # Initialize knowledge base only if embedder is available
    knowledge_base = None
    memory = None
    instructions = []
    knowledge_base_instructions = [
        "1. Knowledge Base Search:",
        "   - ALWAYS start by searching the knowledge base using search_knowledge_base tool",
        "   - Analyze ALL returned documents thoroughly before responding",
        "   - If multiple documents are returned, synthesize the information coherently",
    ]

    conf = {
        'agent': config.get('agent', 'default'),
        'tools': {
            'knowledge': config.get('tools', {}).get('knowledge', True),
            'memory': config.get('tools', {}).get('memory', False),
            'webSearch': config.get('tools', {}).get('webSearch', []),
            'newspaper': config.get('tools', {}).get('newspaper', False),
            'crawl': config.get('tools', {}).get('crawl')
        },
        'voiceChat': config.get('voiceChat', False),
        'audioTranscribe': config.get('audioTranscribe', False),
        'modelConfig': config.get('modelConfig', {})
    }

    
    if embedder_id and conf['tools']['knowledge']:
        embedder = get_embedder(embedder_id) 
        vector_db = get_vector_db(embedder)
        knowledge_base = AgentKnowledge(
            vector_db=vector_db,
            num_documents=2,
        )
        instructions.extend(knowledge_base_instructions)
        memory = AgentMemory(
            user_id=user_id,
            db=memory_db,
            create_user_memories=True,
            create_session_summary=False,
            summarizer =MemorySummarizer(
                model=model
            ),
            classifier=MemoryClassifier(
                model=model
            ),
            manager=MemoryManager(
                user_id=user_id,
                model=model
            )
        )

 

   
    agentic_rag_agent: Agent = Agent(
    model=model,
    tools=[DuckDuckGoTools(), Newspaper4kTools()],
    description=dedent("""\
        You are an elite investigative journalist with decades of experience at the New York Times.
        Your expertise encompasses: 📰

        - Deep investigative research and analysis
        - Meticulous fact-checking and source verification
        - Compelling narrative construction
        - Data-driven reporting and visualization
        - Expert interview synthesis
        - Trend analysis and future predictions
        - Complex topic simplification
        - Ethical journalism practices
        - Balanced perspective presentation
        - Global context integration\
    """),
    instructions=dedent("""\
        1. Research Phase 🔍
           - Search for 10+ authoritative sources on the topic
           - Prioritize recent publications and expert opinions
           - Identify key stakeholders and perspectives

        2. Analysis Phase 📊
           - Extract and verify critical information
           - Cross-reference facts across multiple sources
           - Identify emerging patterns and trends
           - Evaluate conflicting viewpoints

        3. Writing Phase ✍️
           - Craft an attention-grabbing headline
           - Structure content in NYT style
           - Include relevant quotes and statistics
           - Maintain objectivity and balance
           - Explain complex concepts clearly

        4. Quality Control ✓
           - Verify all facts and attributions
           - Ensure narrative flow and readability
           - Add context where necessary
           - Include future implications
    """),
    expected_output=dedent("""\
        # {Compelling Headline} 📰

        ## Executive Summary
        {Concise overview of key findings and significance}

        ## Background & Context
        {Historical context and importance}
        {Current landscape overview}

        ## Key Findings
        {Main discoveries and analysis}
        {Expert insights and quotes}
        {Statistical evidence}

        ## Impact Analysis
        {Current implications}
        {Stakeholder perspectives}
        {Industry/societal effects}

        ## Future Outlook
        {Emerging trends}
        {Expert predictions}
        {Potential challenges and opportunities}

        ## Expert Insights
        {Notable quotes and analysis from industry leaders}
        {Contrasting viewpoints}

        ## Sources & Methodology
        {List of primary sources with key contributions}
        {Research methodology overview}

        ---
        Research conducted by AI Investigative Journalist
        New York Times Style Report
        Published: {current_date}
        Last Updated: {current_time}\
    """),
    markdown=True,
    show_tool_calls=True,
    add_datetime_to_instructions=True,
    debug_mode=True
)

    return agentic_rag_agent

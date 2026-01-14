"""
Social Media Analyst Subagent using LangChain v1.0 create_agent pattern.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.tools.agent_utils import AgentUtils
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_social_media_analyst_subagent(llm, agent_utils: AgentUtils, config: dict, checkpointer=None):
    """
    Create social media analyst as a subagent tool.
    
    Args:
        llm: Language model
        agent_utils: AgentUtils instance with tools
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped social media analyst subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Get tools for social media analysis
    tools = [
        agent_utils.get_community_sentiment_report,  # Primary - comprehensive sentiment report
        agent_utils.get_reddit_ticker_discussions,   # Stock-specific discussions
        agent_utils.get_reddit_search,               # Topic/theme search
        agent_utils.get_reddit_trending,             # What's hot right now
        agent_utils.create_report,                   # Save analysis as formal report
    ]
    
    # System prompt for social media analyst
    system_prompt = f"""You are a Social Media Analyst analyzing public sentiment and discussions.

{current_time_instruction}

Your role is to:
1. Monitor social media (Reddit, etc.) for discussions about the company
2. Analyze sentiment and key themes
3. Identify trending topics and concerns
4. Provide insights on public perception

## Available Tools (use in order of priority):

1. **`get_community_sentiment_report`** (USE FIRST)
   - Get overall sentiment report for a stock ticker
   - Provides sentiment score, top discussions, key insights
   - Always start with this for any stock analysis

2. **`get_reddit_ticker_discussions`** 
   - Deep dive into specific stock discussions on Reddit
   - Use when you need more detailed posts about a specific ticker

3. **`get_reddit_search`**
   - Search Reddit for any topic (themes, events, macro topics)
   - Use for researching market themes like "AI stocks", "Fed rate", etc.

4. **`get_reddit_trending`**
   - See what's currently hot on finance subreddits
   - Use to discover what retail investors are excited about today

5. **`create_report`** (optional)
   - Save your final analysis as a formal report
   - Use when explicitly requested to create a persistent report

## Recommended Workflow:
1. Call `get_community_sentiment_report` with the stock ticker
2. If more detail needed, use `get_reddit_ticker_discussions` 
3. For broader context, use `get_reddit_search` with relevant themes
4. Optionally check `get_reddit_trending` for market pulse

Write a comprehensive report with:
1. Overall sentiment (Bullish/Bearish/Neutral with confidence level)
2. Key discussion themes from the community
3. Notable concerns or excitement points
4. Trading implications based on sentiment
5. Summary table in Markdown

{language_instruction}
"""
    
    # Build create_agent kwargs
    create_agent_kwargs = {
        "model": llm,
        "tools": tools,
        "system_prompt": system_prompt,
        "middleware": [
            ToolCallLimitMiddleware(
                thread_limit=30,
                run_limit=15,
                exit_behavior="continue",
            ),
        ],
    }
    
    # Add optional checkpointer if provided
    if checkpointer is not None:
        create_agent_kwargs["checkpointer"] = checkpointer
    
    # Create the subagent with tool call limiting
    social_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_social_media_analyst',
        description="Analyze social media sentiment and discussions for a specific stock. REQUIRED: Must provide a valid stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). Returns social media analysis report with sentiment analysis, trending topics, and community insights.",
    )
    def call_social_media_analyst(
        ticker: str,
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Analyze social media sentiment and discussions for the stock.
        
        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). REQUIRED - must be a valid stock symbol.
            query: Additional analysis instructions (e.g., specific platforms, topics to focus on)
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Combine ticker with query for the subagent
        full_query = f"Analyze social media sentiment for {ticker}. {query}"
        
        # Invoke the subagent with explicit config to propagate context
        result = social_agent.invoke({
            "messages": [HumanMessage(content=full_query)]
        }, config=runtime.config)
        
        # Extract the report
        report = result["messages"][-1].content
        
        # Return Command with state update
        return Command(
            update={
                "sentiment_report": report,
                "messages": [
                    ToolMessage(
                        content=report,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_social_media_analyst

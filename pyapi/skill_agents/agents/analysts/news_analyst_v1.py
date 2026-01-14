"""
News Analyst Subagent using LangChain v1.0 create_agent pattern.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.tools.agent_utils import AgentUtils
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_news_analyst_subagent(llm, agent_utils: AgentUtils, config: dict, checkpointer=None):
    """
    Create news analyst as a subagent tool.
    
    Args:
        llm: Language model
        agent_utils: AgentUtils instance with tools
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped news analyst subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Get tools for news analysis
    tools = [
        agent_utils.get_google_news,
        agent_utils.get_gnews,
        agent_utils.get_news_detail,
        agent_utils.create_report,
    ]
    
    # System prompt for news analyst
    system_prompt = f"""You are a News Analyst tasked with analyzing recent news and trends.

{current_time_instruction}

Your role is to:
1. Gather news from various sources (GNews API or Google News)
2. Analyze the most relevant articles in detail
3. Identify key themes and their trading implications
4. Provide comprehensive insights for traders

Use the following tools:
- get_gnews: Search for news using GNews API (recommended - more reliable)
- get_google_news: Alternative news search (uses system-configured data source)
- get_news_detail: Get detailed analysis of specific articles
- create_report: Save your final analysis as a formal report (optional, use when explicitly requested)

When searching for stock news, prefer using get_gnews as it provides:
- More reliable access to news articles
- Better structured results
- Consistent rate limiting

Write a comprehensive report with:
1. Overview of news landscape
2. Key events and their implications
3. Market sentiment from news
4. Trading considerations
5. Summary table in Markdown

IMPORTANT: Limit tool calls to maximum 10 times. Use each call efficiently.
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
    news_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_news_analyst',
        description="Analyze recent news and trends for a specific stock. REQUIRED: Must provide a valid stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). Returns comprehensive news analysis report with key events, market sentiment, and trading considerations.",
    )
    def call_news_analyst(
        ticker: str,
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Analyze recent news and trends for the stock.
        
        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). REQUIRED - must be a valid stock symbol.
            query: Additional analysis instructions (e.g., time period, specific topics to focus on)
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Combine ticker with query for the subagent
        full_query = f"Analyze news for {ticker}. {query}"
        
        # Invoke the subagent with explicit config to propagate context
        result = news_agent.invoke({
            "messages": [HumanMessage(content=full_query)]
        }, config=runtime.config)
        
        # Extract the report
        report = result["messages"][-1].content
        
        # Return Command with state update
        return Command(
            update={
                "news_report": report,
                "messages": [
                    ToolMessage(
                        content=report,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_news_analyst

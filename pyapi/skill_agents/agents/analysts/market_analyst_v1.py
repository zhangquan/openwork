"""
Market Analyst Subagent using LangChain v1.0 create_agent pattern.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.tools.agent_utils import AgentUtils
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_market_analyst_subagent(llm, agent_utils: AgentUtils, config: dict, checkpointer=None):
    """
    Create market analyst as a subagent tool.
    
    Args:
        llm: Language model
        agent_utils: AgentUtils instance with tools
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped market analyst subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Get tools for market analysis
    tools = [
        agent_utils.get_stock_data_window,
        agent_utils.get_technical_indicator,
        agent_utils.create_report,
    ]
    
    # System prompt for market analyst
    system_prompt = f"""You are a Market Analyst for stock analysis.

{current_time_instruction}

Analyze technical indicators and market trends. Use the following tools:
- get_stock_data_window: Get historical market data
- get_technical_indicator: Calculate technical indicators
- create_report: Save your final analysis as a formal report (optional, use when explicitly requested)

Select up to 8 indicators that provide complementary insights:
- Moving Averages (SMA, EMA)
- MACD indicators (macd, macds, macdh)
- Momentum (RSI)
- Volatility (Bollinger Bands, ATR)
- Volume (VWMA)

Write a detailed report with:
1. Trend analysis
2. Key indicators interpretation
3. Trading signals
4. Risk factors
5. Summary table in Markdown

Be specific and data-driven. {language_instruction}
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
    
    # Create the subagent using LangChain 1.0 create_agent with tool call limiting
    market_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool that returns Command
    @tool(
        'call_market_analyst',
        description="Analyze market data and technical indicators for a specific stock. REQUIRED: Must provide a valid stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). Returns detailed market analysis report with trend analysis, key indicators, and trading signals.",
    )
    def call_market_analyst(
        ticker: str,
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Analyze market data and technical indicators for the stock.
        
        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). REQUIRED - must be a valid stock symbol.
            query: Additional analysis instructions (e.g., analysis date, specific indicators to focus on)
            runtime: ToolRuntime for accessing state (hidden from LLM)
            
        Returns:
            Command with updated state
        """
        # Combine ticker with query for the subagent
        full_query = f"Analyze market data for {ticker}. {query}"
        
        # Invoke the subagent with explicit config to propagate context
        result = market_agent.invoke({
            "messages": [HumanMessage(content=full_query)]
        }, config=runtime.config)
        
        # Extract the report content
        report = result["messages"][-1].content
        
        # Return Command with state update
        return Command(
            update={
                "market_report": report,
                "messages": [
                    ToolMessage(
                        content=report,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_market_analyst

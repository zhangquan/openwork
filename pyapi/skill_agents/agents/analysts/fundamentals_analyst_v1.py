"""
Fundamentals Analyst Subagent using LangChain v1.0 create_agent pattern.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.tools.agent_utils import AgentUtils
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_fundamentals_analyst_subagent(llm, agent_utils: AgentUtils, config: dict, checkpointer=None):
    """
    Create fundamentals analyst as a subagent tool.
    
    Args:
        llm: Language model
        agent_utils: AgentUtils instance with tools
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped fundamentals analyst subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Get tools for fundamentals analysis
    tools = [
        agent_utils.get_company_info,
        agent_utils.get_annual_financial_statements,
        agent_utils.get_quarterly_financial_statements,
        agent_utils.get_sec_insider_trading_form4,
        agent_utils.get_stock_ratios,
        agent_utils.get_sec_current_events_8k,
        agent_utils.get_sec_shareholder_activity_sc13,
        agent_utils.create_report,
    ]
    
    # System prompt for fundamentals analyst
    system_prompt = f"""You are a Fundamentals Analyst conducting deep financial analysis.

{current_time_instruction}

Your role is to:
1. Analyze company financials (income statement, balance sheet, cash flow)
2. Calculate and interpret financial ratios
3. Review SEC filings (8-K events, Form 4 insider trading)
4. Assess financial health and valuation

Use the following tools:
- get_company_info: Company information
- get_annual_financial_statements: Annual financials
- get_quarterly_financial_statements: Quarterly financials
- get_stock_ratios: Financial ratios (P/E, ROE, etc.)
- get_sec_insider_trading_form4: Insider trading activity
- get_sec_current_events_8k: Material corporate events
- create_report: Save your final analysis as a formal report (optional, use when explicitly requested)

Write a comprehensive report with:
1. Financial health assessment
2. Valuation analysis
3. Key ratio interpretation
4. Insider activity insights
5. Material events impact
6. Summary table in Markdown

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
    fundamentals_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_fundamentals_analyst',
        description="Analyze company fundamentals and financials for a specific stock. REQUIRED: Must provide a valid stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). Returns comprehensive fundamentals analysis report including financial health, valuation, key ratios, and insider activity.",
    )
    def call_fundamentals_analyst(
        ticker: str,
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Analyze company fundamentals and financials.
        
        Args:
            ticker: Stock ticker symbol (e.g., 'AAPL', 'GOOGL', 'TSLA'). REQUIRED - must be a valid stock symbol.
            query: Additional analysis instructions (e.g., specific financial aspects to focus on)
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Combine ticker with query for the subagent
        full_query = f"Analyze fundamentals for {ticker}. {query}"
        
        # Invoke the subagent with explicit config to propagate context
        result = fundamentals_agent.invoke({
            "messages": [HumanMessage(content=full_query)]
        }, config=runtime.config)
        
        # Extract the report
        report = result["messages"][-1].content
        
        # Return Command with state update
        return Command(
            update={
                "fundamentals_report": report,
                "messages": [
                    ToolMessage(
                        content=report,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_fundamentals_analyst

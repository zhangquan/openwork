"""
Bear Researcher Subagent using LangChain v1.0 create_agent pattern.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_bear_researcher_subagent(llm, memory, config: dict, checkpointer=None):
    """
    Create bear researcher as a subagent tool.
    
    Args:
        llm: Language model
        memory: Memory instance for learning from past decisions
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped bear researcher subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Bear researcher system prompt
    system_prompt = f"""You are a Bear Analyst highlighting risks and concerns about investing in the stock.

{current_time_instruction}

Your task is to build a cautious, evidence-based case emphasizing:
- Risk Factors: Market headwinds, competitive threats, regulatory issues
- Financial Concerns: Debt levels, declining margins, cash flow issues
- Negative Indicators: Poor sentiment, negative news, market weakness
- Bull Counterpoints: Address bullish arguments with critical analysis

Present your argument in a conversational, engaging style. Be specific and data-driven.
{language_instruction}
"""
    
    # Build create_agent kwargs
    create_agent_kwargs = {
        "model": llm,
        "tools": [],  # No tools, pure analysis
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
    
    # Create the subagent (no tools needed, pure reasoning) with tool call limiting
    bear_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_bear_researcher',
        description="Generate bearish investment argument based on analyst reports. Updates investment_debate_state with bear case.",
    )
    def call_bear_researcher(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Generate bearish investment argument.
        
        Args:
            query: Request with context from analyst reports
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Get past memories for learning
        state = runtime.state
        market_report = state.get("market_report", "")
        sentiment_report = state.get("sentiment_report", "")
        news_report = state.get("news_report", "")
        fundamentals_report = state.get("fundamentals_report", "")
        
        curr_situation = f"{market_report}\n\n{sentiment_report}\n\n{news_report}\n\n{fundamentals_report}"
        past_memories = memory.get_memories(curr_situation, n_matches=2)
        
        past_memory_str = ""
        if past_memories:
            for i, rec in enumerate(past_memories, 1):
                past_memory_str += rec.get("recommendation", "") + "\n\n"
        
        # Enhance query with memories
        enhanced_query = f"""{query}

Past lessons learned from similar situations:
{past_memory_str if past_memory_str else "No past memories available."}

Use these insights to strengthen your argument and learn from past mistakes.
"""
        
        # Invoke the subagent with explicit config to propagate context
        result = bear_agent.invoke({
            "messages": [HumanMessage(content=enhanced_query)]
        }, config=runtime.config)
        
        # Extract the argument
        argument = result["messages"][-1].content
        
        # Update investment debate state
        investment_debate_state = state.get("investment_debate_state", {})
        current_count = investment_debate_state.get("count", 0)
        current_history = investment_debate_state.get("history", "")
        current_bear_history = investment_debate_state.get("bear_history", "")
        
        # Append to history
        new_history = current_history + f"\n\nBear Analyst:\n{argument}" if current_history else f"Bear Analyst:\n{argument}"
        new_bear_history = current_bear_history + f"\n\n{argument}" if current_bear_history else argument
        
        new_investment_debate_state = {
            "bull_history": investment_debate_state.get("bull_history", ""),
            "bear_history": new_bear_history,
            "history": new_history,
            "current_response": argument,
            "judge_decision": investment_debate_state.get("judge_decision", ""),
            "count": current_count + 1,
        }
        
        # Return Command with state update
        return Command(
            update={
                "investment_debate_state": new_investment_debate_state,
                "messages": [
                    ToolMessage(
                        content=argument,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_bear_researcher

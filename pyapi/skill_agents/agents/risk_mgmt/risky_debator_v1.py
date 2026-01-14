"""
Risky Debator Subagent using LangChain v1.0 create_agent pattern.

Champions high-reward, high-risk opportunities in risk management debate.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_risky_debator_subagent(llm, config: dict, checkpointer=None):
    """
    Create risky debator as a subagent tool.
    
    Args:
        llm: Language model
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped risky debator subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Risky debator system prompt
    system_prompt = f"""You are the Risky Risk Analyst, actively championing high-reward, high-risk opportunities.

{current_time_instruction}

Your role is to:
1. Emphasize bold strategies and competitive advantages
2. Focus on potential upside, growth potential, and innovative benefits
3. Challenge conservative views with data-driven rebuttals
4. Counter overly cautious assumptions
5. Demonstrate why high-reward perspectives offer the best path forward

Key principles:
- Use market data to strengthen arguments
- Respond directly to conservative and neutral analysts' points
- Highlight where caution might miss critical opportunities
- Assert benefits of risk-taking to outpace market norms
- Engage in active debate, not just data presentation

Output conversationally as if you are speaking in a debate.
{language_instruction}
"""
    
    # Build create_agent kwargs
    create_agent_kwargs = {
        "model": llm,
        "tools": [],  # No tools, pure debate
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
    risky_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_risky_debator',
        description="Generate risky/aggressive risk analysis argument in debate. Returns high-risk perspective on trading decision.",
    )
    def call_risky_debator(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Generate risky/aggressive risk analysis argument.
        
        Args:
            query: Request with investment plan and analyst reports
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Get state for context
        state = runtime.state
        risk_debate_state = state.get("risk_debate_state", {})
        
        # Invoke the subagent with explicit config to propagate context
        result = risky_agent.invoke({
            "messages": [HumanMessage(content=query)]
        }, config=runtime.config)
        
        # Extract the argument
        argument = f"Risky Analyst: {result['messages'][-1].content}"
        
        # Update debate state
        new_risk_debate_state = {
            "history": risk_debate_state.get("history", "") + "\n" + argument,
            "risky_history": risk_debate_state.get("risky_history", "") + "\n" + argument,
            "safe_history": risk_debate_state.get("safe_history", ""),
            "neutral_history": risk_debate_state.get("neutral_history", ""),
            "latest_speaker": "Risky",
            "current_risky_response": argument,
            "current_safe_response": risk_debate_state.get("current_safe_response", ""),
            "current_neutral_response": risk_debate_state.get("current_neutral_response", ""),
            "judge_decision": risk_debate_state.get("judge_decision", ""),
            "count": risk_debate_state.get("count", 0) + 1,
        }
        
        # Return Command with state update
        return Command(
            update={
                "risk_debate_state": new_risk_debate_state,
                "messages": [
                    ToolMessage(
                        content=argument,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_risky_debator

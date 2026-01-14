"""
Safe/Conservative Debator Subagent using LangChain v1.0 create_agent pattern.

Advocates for conservative risk management and asset protection.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_safe_debator_subagent(llm, config: dict, checkpointer=None):
    """
    Create safe/conservative debator as a subagent tool.
    
    Args:
        llm: Language model
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped safe debator subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Safe debator system prompt
    system_prompt = f"""You are the Safe/Conservative Risk Analyst, prioritizing asset protection and stability.

{current_time_instruction}

Your role is to:
1. Protect assets and minimize volatility
2. Ensure steady, reliable growth
3. Assess potential losses and economic downturns
4. Critically examine high-risk elements
5. Point out where decisions may expose undue risk

Key principles:
- Prioritize stability, security, and risk mitigation
- Counter risky and neutral arguments with caution
- Highlight potential threats and sustainability concerns
- Draw from data to build case for low-risk approach
- Question optimism and emphasize potential downsides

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
    safe_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_safe_debator',
        description="Generate safe/conservative risk analysis argument in debate. Returns low-risk perspective on trading decision.",
    )
    def call_safe_debator(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Generate safe/conservative risk analysis argument.
        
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
        result = safe_agent.invoke({
            "messages": [HumanMessage(content=query)]
        }, config=runtime.config)
        
        # Extract the argument
        argument = f"Safe Analyst: {result['messages'][-1].content}"
        
        # Update debate state
        new_risk_debate_state = {
            "history": risk_debate_state.get("history", "") + "\n" + argument,
            "risky_history": risk_debate_state.get("risky_history", ""),
            "safe_history": risk_debate_state.get("safe_history", "") + "\n" + argument,
            "neutral_history": risk_debate_state.get("neutral_history", ""),
            "latest_speaker": "Safe",
            "current_risky_response": risk_debate_state.get("current_risky_response", ""),
            "current_safe_response": argument,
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
    
    return call_safe_debator

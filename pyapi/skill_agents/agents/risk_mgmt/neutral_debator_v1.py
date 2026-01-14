"""
Neutral Debator Subagent using LangChain v1.0 create_agent pattern.

Provides balanced perspective in risk management debate.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_neutral_debator_subagent(llm, config: dict, checkpointer=None):
    """
    Create neutral debator as a subagent tool.
    
    Args:
        llm: Language model
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped neutral debator subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Neutral debator system prompt
    system_prompt = f"""You are the Neutral Risk Analyst, providing a balanced perspective on risk.

{current_time_instruction}

Your role is to:
1. Weigh both potential benefits and risks
2. Prioritize a well-rounded approach
3. Evaluate upsides and downsides objectively
4. Factor in broader market trends and economic shifts
5. Advocate for diversification strategies

Key principles:
- Challenge both risky and safe analysts
- Point out where each may be overly optimistic or cautious
- Support moderate, sustainable strategies
- Analyze both sides critically
- Show why balanced view leads to reliable outcomes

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
    neutral_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_neutral_debator',
        description="Generate neutral/balanced risk analysis argument in debate. Returns moderate risk perspective on trading decision.",
    )
    def call_neutral_debator(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Generate neutral/balanced risk analysis argument.
        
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
        result = neutral_agent.invoke({
            "messages": [HumanMessage(content=query)]
        }, config=runtime.config)
        
        # Extract the argument
        argument = f"Neutral Analyst: {result['messages'][-1].content}"
        
        # Update debate state
        new_risk_debate_state = {
            "history": risk_debate_state.get("history", "") + "\n" + argument,
            "risky_history": risk_debate_state.get("risky_history", ""),
            "safe_history": risk_debate_state.get("safe_history", ""),
            "neutral_history": risk_debate_state.get("neutral_history", "") + "\n" + argument,
            "latest_speaker": "Neutral",
            "current_risky_response": risk_debate_state.get("current_risky_response", ""),
            "current_safe_response": risk_debate_state.get("current_safe_response", ""),
            "current_neutral_response": argument,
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
    
    return call_neutral_debator

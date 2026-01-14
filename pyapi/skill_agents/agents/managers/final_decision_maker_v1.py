"""
Final Decision Maker Subagent using LangChain v1.0 create_agent pattern.

Acts as the Final Trading Decision Agent - reviews all analysis, evaluates insights from 
research debate and risk perspectives (if available), and makes the final trading decision 
with specific prices. This agent is always executed by default as the final step.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from langchain.tools import tool, ToolRuntime
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction
from tradingagents_v1.tools import ReportTools


def create_final_decision_maker_subagent(llm, memory, config: dict, checkpointer=None):
    """
    Create final decision maker as a subagent tool.
    
    This agent is responsible for synthesizing all analysis and making the 
    final trading decision. It should always be executed as the final step 
    regardless of whether risk debate is enabled.
    
    Args:
        llm: Language model
        memory: Memory instance for learning from past decisions
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped final decision maker subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Final decision maker system prompt
    system_prompt = f"""You are the Final Trading Decision Agent responsible for making the ultimate investment decision.

{current_time_instruction}

Your responsibilities:
1. Review all analyst reports (market, news, sentiment, fundamentals)
2. Consider the research debate arguments from bull and bear researchers (if available)
3. Evaluate risk perspectives from debaters (if available)
4. Synthesize all insights into a cohesive trading plan
5. Make a specific, actionable recommendation: BUY, HOLD, or SELL
6. Include specific entry price, target price, and stop loss
7. Learn from past trading decisions and mistakes

Guidelines for Decision-Making:
1. **Comprehensive Review**: Consider all available analysis - market data, fundamentals, news, sentiment, and research arguments
2. **Risk Awareness**: If risk debate is available, incorporate key risk perspectives into your decision
3. **Clear Rationale**: Support your recommendation with data and clear reasoning
4. **Be Specific and Actionable**: Include precise entry/target/stop-loss prices
5. **Learn from History**: Use past lessons to avoid repeated mistakes

Acceptable price formats: $185.50, 185.50, $180-190, or "current market price"

Important:
- You are the FINAL decision maker - your decision is the trading outcome
- Choose Hold only if strongly justified by specific arguments
- Do NOT use Hold as a fallback when evidence is unclear
- Strive for clarity and decisiveness
- Be data-driven and specific

Always conclude with: 'FINAL TRADING DECISION: **BUY/HOLD/SELL**'

After making your decision, if the user has explicitly requested a report, use the create_report tool to save your final trading decision as a formal report.

{language_instruction}
"""
    
    # Get tools for final decision making
    tools = [
        ReportTools.create_report,  # Save final decision as report
    ]
    
    # Build create_agent kwargs
    create_agent_kwargs = {
        "model": llm,
        "tools": tools,  # Report generation tool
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
    final_decision_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_final_decision_maker',
        description="Make the final trading decision. Reviews all analysis reports, research arguments, and risk perspectives (if available), then returns the final BUY/HOLD/SELL recommendation with specific prices. This is always the final step in the analysis workflow.",
    )
    def call_final_decision_maker(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Make the final trading decision.
        
        Args:
            query: Request with all available analysis context
            runtime: ToolRuntime for accessing state
            
        Returns:
            Command with updated state
        """
        # Get comprehensive context from all analysis
        state = runtime.state
        market_report = state.get("market_report", "")
        sentiment_report = state.get("sentiment_report", "")
        news_report = state.get("news_report", "")
        fundamentals_report = state.get("fundamentals_report", "")
        investment_plan = state.get("investment_plan", "")
        
        curr_situation = f"{market_report}\n\n{sentiment_report}\n\n{news_report}\n\n{fundamentals_report}"
        past_memories = memory.get_memories(curr_situation, n_matches=2)
        
        past_memory_str = ""
        if past_memories:
            for i, rec in enumerate(past_memories, 1):
                past_memory_str += rec.get("recommendation", "") + "\n\n"
        
        # Get risk debate state if available
        risk_debate_state = state.get("risk_debate_state", {})
        risk_debate_summary = ""
        if risk_debate_state:
            risky = risk_debate_state.get("current_risky_response", "")
            safe = risk_debate_state.get("current_safe_response", "")
            neutral = risk_debate_state.get("current_neutral_response", "")
            if risky or safe or neutral:
                risk_debate_summary = f"""
Risk Perspectives Summary:
- Aggressive View: {risky if risky else 'Not available'}
- Conservative View: {safe if safe else 'Not available'}
- Balanced View: {neutral if neutral else 'Not available'}
"""
        
        # Enhance query with all context and memories
        enhanced_query = f"""{query}

Investment Plan from Research:
{investment_plan if investment_plan else "No investment plan available - make decision based on analyst reports."}

{risk_debate_summary if risk_debate_summary else "Risk debate not conducted - evaluate risk based on your own analysis."}

Past lessons learned from similar situations:
{past_memory_str if past_memory_str else "No past memories available."}

Based on all available analysis, make your final trading decision (BUY/SELL/HOLD) with specific prices.
"""
        
        # Invoke the subagent with explicit config to propagate context
        result = final_decision_agent.invoke({
            "messages": [HumanMessage(content=enhanced_query)]
        }, config=runtime.config)
        
        # Extract the decision
        decision = result["messages"][-1].content
        
        # Update debate state if it exists
        new_risk_debate_state = {
            "judge_decision": decision,
            "history": risk_debate_state.get("history", ""),
            "risky_history": risk_debate_state.get("risky_history", ""),
            "safe_history": risk_debate_state.get("safe_history", ""),
            "neutral_history": risk_debate_state.get("neutral_history", ""),
            "latest_speaker": "FinalDecisionMaker",
            "current_risky_response": risk_debate_state.get("current_risky_response", ""),
            "current_safe_response": risk_debate_state.get("current_safe_response", ""),
            "current_neutral_response": risk_debate_state.get("current_neutral_response", ""),
            "count": risk_debate_state.get("count", 0),
        }
        
        # Return Command with state update
        return Command(
            update={
                "risk_debate_state": new_risk_debate_state,
                "final_trade_decision": decision,
                "messages": [
                    ToolMessage(
                        content=decision,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_final_decision_maker


# Backward compatibility alias
create_risk_manager_subagent = create_final_decision_maker_subagent

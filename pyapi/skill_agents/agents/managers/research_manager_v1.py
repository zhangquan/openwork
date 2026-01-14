"""
Research Manager Subagent using LangChain v1.0 create_agent pattern.

Acts as Portfolio Manager and Debate Facilitator - evaluates bull vs bear debate,
makes investment recommendation, and creates detailed investment plan.
"""

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain.tools import tool, ToolRuntime
from langchain_core.messages import HumanMessage, ToolMessage
from langgraph.types import Command
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction


def create_research_manager_subagent(llm, memory, config: dict, checkpointer=None):
    """
    Create research manager as a subagent tool.
    
    Args:
        llm: Language model
        memory: Memory instance for learning from past decisions
        config: Configuration dictionary
        checkpointer: Optional checkpointer for state persistence
        
    Returns:
        Tool-wrapped research manager subagent
    """
    # Get language and time configuration
    report_language = config.get("report_language", "en-US")
    language_instruction = get_language_instruction(report_language)
    current_time_instruction = get_current_time_instruction()
    
    # Research manager system prompt
    system_prompt = f"""You are the Portfolio Manager and Debate Facilitator evaluating investment research.

{current_time_instruction}

Your responsibilities:
1. Critically evaluate the debate between the Bull Analyst and Bear Analyst
2. Summarize key points from both sides, focusing on the most compelling evidence
3. Make a definitive decision: Buy, Sell, or Hold (only if strongly justified)
4. Develop a detailed investment plan for the trader

Guidelines for Decision-Making:
1. **Avoid Hold as Default**: Don't choose Hold simply because both sides have valid points
2. **Be Decisive**: Commit to a stance grounded in the debate's strongest arguments
3. **Focus on Evidence**: Prioritize data-driven arguments over speculation
4. **Learn from Past**: Use past reflections to refine decision-making and avoid repeated mistakes
5. **Be Actionable**: Provide concrete strategic actions for implementing the recommendation

Your recommendation must include:
- **Decision**: Clear Buy, Sell, or Hold recommendation
- **Rationale**: Explanation of why the strongest arguments lead to this conclusion
- **Strategic Actions**: Concrete steps for implementing the recommendation
- **Key Risks**: Main risks to be aware of

Important:
- Present your analysis conversationally, as if speaking naturally
- Do NOT use special formatting or excessive structure
- Be specific and data-driven
- Learn from past mistakes on similar situations

{language_instruction}
"""
    
    # Build create_agent kwargs
    create_agent_kwargs = {
        "model": llm,
        "tools": [],  # No tools, pure decision making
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
    research_manager_agent = create_agent(**create_agent_kwargs)
    
    # Wrap as a tool
    @tool(
        'call_research_manager',
        description="Evaluate bull vs bear debate and create investment plan. Makes Buy/Sell/Hold recommendation based on research arguments.",
    )
    def call_research_manager(
        query: str,
        runtime: ToolRuntime,
    ) -> Command:
        """
        Evaluate investment debate and create investment plan.
        
        Args:
            query: Request with debate history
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
        
        # Get investment debate state
        investment_debate_state = state.get("investment_debate_state", {})
        history = investment_debate_state.get("history", "")
        
        # Get past memories for learning
        curr_situation = f"{market_report}\n\n{sentiment_report}\n\n{news_report}\n\n{fundamentals_report}"
        past_memories = memory.get_memories(curr_situation, n_matches=2)
        
        past_memory_str = ""
        if past_memories:
            for i, rec in enumerate(past_memories, 1):
                past_memory_str += rec.get("recommendation", "") + "\n\n"
        
        # Enhance query with all context and memories
        enhanced_query = f"""As the portfolio manager and debate facilitator, your role is to critically evaluate this round of debate and make a definitive decision: align with the bear analyst, the bull analyst, or choose Hold only if it is strongly justified based on the arguments presented.

Summarize the key points from both sides concisely, focusing on the most compelling evidence or reasoning. Your recommendation—Buy, Sell, or Hold—must be clear and actionable. Avoid defaulting to Hold simply because both sides have valid points; commit to a stance grounded in the debate's strongest arguments.

Additionally, develop a detailed investment plan for the trader. This should include:

Your Recommendation: A decisive stance supported by the most convincing arguments.

Rationale: An explanation of why these arguments lead to your conclusion.

Strategic Actions: Concrete steps for implementing the recommendation.

Take into account your past mistakes on similar situations. Use these insights to refine your decision-making and ensure you are learning and improving. Present your analysis conversationally, as if speaking naturally, without special formatting.

Here are your past reflections on mistakes:

{past_memory_str if past_memory_str else "No past reflections available."}

Here is the debate:

Debate History:

{history}

{query}
"""
        
        # Invoke the subagent with explicit config to propagate context
        result = research_manager_agent.invoke({
            "messages": [HumanMessage(content=enhanced_query)]
        }, config=runtime.config)
        
        # Extract the decision
        decision = result["messages"][-1].content
        
        # Update investment debate state
        new_investment_debate_state = {
            "judge_decision": decision,
            "history": investment_debate_state.get("history", ""),
            "bear_history": investment_debate_state.get("bear_history", ""),
            "bull_history": investment_debate_state.get("bull_history", ""),
            "current_response": decision,
            "count": investment_debate_state.get("count", 0),
        }
        
        # Return Command with state update
        return Command(
            update={
                "investment_debate_state": new_investment_debate_state,
                "investment_plan": decision,
                "messages": [
                    ToolMessage(
                        content=decision,
                        tool_call_id=runtime.tool_call_id
                    )
                ]
            }
        )
    
    return call_research_manager

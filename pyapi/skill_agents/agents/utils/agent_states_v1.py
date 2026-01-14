"""
State definitions for LangChain 1.0 multi-agent architecture.

Compatible with original TradingAgents state structure.
"""

from typing import Annotated, Optional, List, Dict, Any, Sequence
from typing_extensions import TypedDict
from langchain_core.messages import BaseMessage
from langgraph.graph import MessagesState, add_messages


def merge_risk_debate_state(existing: Optional[Dict[str, Any]], new: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Reducer function to merge risk_debate_state updates.
    Handles the case when LLM calls multiple risk debators in same step.
    
    Args:
        existing: Current risk_debate_state (or None)
        new: New risk_debate_state update (or None)
        
    Returns:
        Merged risk_debate_state
    """
    if new is None:
        return existing if existing is not None else {}
    if existing is None:
        return new
    
    # Create merged state
    merged = dict(existing)
    
    # Merge history fields - append new content if different
    for key in ['history', 'risky_history', 'safe_history', 'neutral_history']:
        if key in new and new[key] != existing.get(key, ''):
            merged[key] = new[key]
    
    # Update other fields with new values
    for key in ['latest_speaker', 'current_risky_response', 'current_safe_response', 
                'current_neutral_response', 'judge_decision', 'count']:
        if key in new:
            merged[key] = new[key]
    
    return merged


def merge_invest_debate_state(existing: Optional[Dict[str, Any]], new: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Reducer function to merge investment_debate_state updates.
    Handles the case when LLM calls multiple researchers in same step.
    
    Args:
        existing: Current investment_debate_state (or None)
        new: New investment_debate_state update (or None)
        
    Returns:
        Merged investment_debate_state
    """
    if new is None:
        return existing if existing is not None else {}
    if existing is None:
        return new
    
    # Create merged state
    merged = dict(existing)
    
    # Merge history fields - append new content if different
    for key in ['history', 'bull_history', 'bear_history']:
        if key in new and new[key] != existing.get(key, ''):
            merged[key] = new[key]
    
    # Update other fields with new values
    for key in ['current_response', 'judge_decision', 'count']:
        if key in new:
            merged[key] = new[key]
    
    return merged


# Researcher team state - compatible with original
class InvestDebateState(TypedDict):
    """State for investment debate between bull and bear researchers."""
    bull_history: Annotated[str, "Bullish Conversation history"]
    bear_history: Annotated[str, "Bearish Conversation history"]
    history: Annotated[str, "Conversation history"]
    current_response: Annotated[str, "Latest response"]
    judge_decision: Annotated[str, "Final judge decision"]
    count: Annotated[int, "Length of the current conversation"]


# Risk management team state - compatible with original
class RiskDebateState(TypedDict):
    """State for risk management debate."""
    risky_history: Annotated[str, "Risky Agent's Conversation history"]
    safe_history: Annotated[str, "Safe Agent's Conversation history"]
    neutral_history: Annotated[str, "Neutral Agent's Conversation history"]
    history: Annotated[str, "Conversation history"]
    latest_speaker: Annotated[str, "Analyst that spoke last"]
    current_risky_response: Annotated[str, "Latest response by the risky analyst"]
    current_safe_response: Annotated[str, "Latest response by the safe analyst"]
    current_neutral_response: Annotated[str, "Latest response by the neutral analyst"]
    judge_decision: Annotated[str, "Judge's decision"]
    count: Annotated[int, "Length of the current conversation"]


class SupervisorState(MessagesState):
    """
    State for the supervisor agent.
    
    Compatible with original AgentState structure for easy migration.
    The supervisor orchestrates subagents and maintains the overall analysis state.
    
    Note: All fields except 'messages' (inherited from MessagesState) are optional
    to support simplified initialization with just messages.
    """
    # Trading context - now optional
    company_of_interest: Annotated[Optional[str], "Company that we are interested in trading"]
    trade_date: Annotated[Optional[str], "What date we are trading at"]
    
    sender: Annotated[Optional[str], "Agent that sent this message"]
    
    # Custom message keys for subagents - same as original
    # Each subagent uses its own message key for self-looping
    market_messages: Annotated[Optional[Sequence[BaseMessage]], add_messages]
    news_messages: Annotated[Optional[Sequence[BaseMessage]], add_messages]
    social_messages: Annotated[Optional[Sequence[BaseMessage]], add_messages]
    fundamentals_messages: Annotated[Optional[Sequence[BaseMessage]], add_messages]
    
    # Research step - same as original
    market_report: Annotated[Optional[str], "Report from the Market Analyst"]
    sentiment_report: Annotated[Optional[str], "Report from the Social Media Analyst"]
    news_report: Annotated[Optional[str], "Report from the News Researcher of current world affairs"]
    fundamentals_report: Annotated[Optional[str], "Report from the Fundamentals Researcher"]
    
    # Researcher team discussion step - same as original
    # Using reducer to handle potential concurrent updates from bull/bear researchers
    # All researcher arguments are stored in investment_debate_state
    investment_debate_state: Annotated[Optional[InvestDebateState], merge_invest_debate_state, "Current state of the debate on if to invest or not"]
    investment_plan: Annotated[Optional[str], "Plan generated by the Research Manager"]
    
    # Risk management team discussion step - same as original
    # Using reducer to handle potential concurrent updates from risk debators
    risk_debate_state: Annotated[Optional[RiskDebateState], merge_risk_debate_state, "Current state of the debate on evaluating risk"]
    final_trade_decision: Annotated[Optional[str], "Final decision made by the Risk Analysts"]

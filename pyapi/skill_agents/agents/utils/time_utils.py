"""
Time utilities for TradingAgents V1.

This module provides current time injection functions used across all agents.
LLMs don't inherently know the current date/time, so we inject it into system prompts.
"""

from datetime import datetime
import pytz


def get_current_time_instruction(timezone: str = "America/New_York") -> str:
    """
    Get current time instruction for AI models.
    
    Provides the current date and time in a format suitable for financial analysis,
    including market timezone (default: US Eastern for stock markets).
    
    Args:
        timezone: Timezone for the time display (default: America/New_York for US markets)
        
    Returns:
        str: Current time instruction for AI models
    """
    try:
        tz = pytz.timezone(timezone)
        now = datetime.now(tz)
    except Exception:
        # Fallback to UTC if timezone fails
        now = datetime.now(pytz.UTC)
        timezone = "UTC"
    
    # Format: "Thursday, December 25, 2025 at 10:30 AM EST"
    time_str = now.strftime("%A, %B %d, %Y at %I:%M %p %Z")
    
    # Also provide ISO format for precise reference
    iso_str = now.strftime("%Y-%m-%d %H:%M:%S %Z")
    
    return f"""## Current Time Context:
- **Current Date/Time**: {time_str}
- **ISO Format**: {iso_str}
- **Timezone**: {timezone}

Use this time information when:
- Referencing "today", "this week", "recent" events
- Analyzing time-sensitive market data
- Considering market hours and trading sessions
- Evaluating the recency of news and events
"""


def get_current_time_brief() -> str:
    """
    Get a brief current time string for compact prompts.
    
    Returns:
        str: Brief current time string
    """
    try:
        tz = pytz.timezone("America/New_York")
        now = datetime.now(tz)
    except Exception:
        now = datetime.now(pytz.UTC)
    
    return now.strftime("%Y-%m-%d %H:%M %Z")


def get_current_date() -> str:
    """
    Get just the current date in YYYY-MM-DD format.
    
    Returns:
        str: Current date string
    """
    try:
        tz = pytz.timezone("America/New_York")
        now = datetime.now(tz)
    except Exception:
        now = datetime.now(pytz.UTC)
    
    return now.strftime("%Y-%m-%d")

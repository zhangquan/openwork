"""Agent modules for TradingAgents v1"""

from .analysts.market_analyst_v1 import create_market_analyst_subagent
from .analysts.news_analyst_v1 import create_news_analyst_subagent
from .analysts.social_media_analyst_v1 import create_social_media_analyst_subagent
from .analysts.fundamentals_analyst_v1 import create_fundamentals_analyst_subagent
from .researchers.bull_researcher_v1 import create_bull_researcher_subagent
from .researchers.bear_researcher_v1 import create_bear_researcher_subagent
from .risk_mgmt.risky_debator_v1 import create_risky_debator_subagent
from .risk_mgmt.safe_debator_v1 import create_safe_debator_subagent
from .risk_mgmt.neutral_debator_v1 import create_neutral_debator_subagent
from .managers.research_manager_v1 import create_research_manager_subagent
from .managers.final_decision_maker_v1 import create_final_decision_maker_subagent

# Backward compatibility alias
create_risk_manager_subagent = create_final_decision_maker_subagent

__all__ = [
    "create_market_analyst_subagent",
    "create_news_analyst_subagent",
    "create_social_media_analyst_subagent",
    "create_fundamentals_analyst_subagent",
    "create_bull_researcher_subagent",
    "create_bear_researcher_subagent",
    "create_risky_debator_subagent",
    "create_safe_debator_subagent",
    "create_neutral_debator_subagent",
    "create_research_manager_subagent",
    "create_final_decision_maker_subagent",
    "create_risk_manager_subagent",  # Backward compatibility
]

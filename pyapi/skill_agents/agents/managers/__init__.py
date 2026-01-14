"""Manager subagent modules"""

from .research_manager_v1 import create_research_manager_subagent
from .final_decision_maker_v1 import create_final_decision_maker_subagent

# Backward compatibility alias
create_risk_manager_subagent = create_final_decision_maker_subagent

__all__ = [
    "create_research_manager_subagent",
    "create_final_decision_maker_subagent",
    "create_risk_manager_subagent",  # Backward compatibility
]

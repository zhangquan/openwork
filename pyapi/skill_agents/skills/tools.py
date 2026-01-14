"""
技能工具 - read_skill 工具定义

提供 LangChain 工具，用于在运行时读取技能的完整内容
"""

import logging
from pathlib import Path
from typing import List

from langchain_core.tools import tool

from .registry import get_skills_registry
from .loader import SkillLoader


logger = logging.getLogger(__name__)


@tool
def read_skill(skill_name: str) -> str:
    """
    读取技能的完整 SKILL.md 内容。
    
    当用户任务匹配某个技能的描述时，使用此工具获取详细的执行指令。
    技能文件包含：
    - 详细的操作步骤
    - 最佳实践指南
    - 示例和模板
    - 推荐使用的工具
    
    Args:
        skill_name: 技能名称（如 "stock-analysis", "risk-analysis"）
        
    Returns:
        完整的 SKILL.md 文件内容，包含详细指令
        
    Example:
        >>> read_skill("stock-analysis")
        "---\\nname: stock-analysis\\n..."
    """
    logger.info(f"read_skill called with: {skill_name}")
    
    registry = get_skills_registry()
    
    # 尝试通过名称获取技能
    skill = registry.get_skill(skill_name)
    if skill:
        content = SkillLoader.load_skill_content(skill.path)
        if content:
            logger.info(f"Successfully loaded skill: {skill_name}")
            return content
        return f"Error: Could not load content for skill '{skill_name}'. The skill file may be corrupted or inaccessible."
    
    # 如果名称找不到，提供可用技能列表
    available_skills = registry.get_skill_names()
    if available_skills:
        skills_list = ", ".join(available_skills)
        return (
            f"Error: Skill '{skill_name}' not found.\n"
            f"Available skills: {skills_list}\n"
            f"Please use one of the available skill names."
        )
    
    return f"Error: Skill '{skill_name}' not found and no skills are available."


def get_skill_tools() -> List:
    """
    获取所有技能相关工具
    
    Returns:
        技能工具列表
    """
    return [read_skill]

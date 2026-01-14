"""
技能中间件 - 将技能注入系统提示词

职责：
1. 加载技能元数据
2. 生成技能列表提示词
3. 注入技能到系统提示词
"""

import logging
from typing import List, Optional

from .models import Skill
from .registry import SkillsRegistry, get_skills_registry


logger = logging.getLogger(__name__)


class SkillsMiddleware:
    """
    技能中间件
    
    将技能系统集成到 Agent 的系统提示词中
    
    使用方式：
    ```python
    middleware = SkillsMiddleware()
    
    # 获取技能提示词部分
    skills_section = middleware.get_skills_prompt_section()
    
    # 注入到系统提示词
    full_prompt = middleware.inject_skills_into_prompt(base_prompt)
    ```
    """
    
    def __init__(self, registry: Optional[SkillsRegistry] = None):
        """
        初始化技能中间件
        
        Args:
            registry: 技能注册中心（默认使用全局单例）
        """
        self.registry = registry or get_skills_registry()
    
    def get_skills_prompt_section(self) -> str:
        """
        生成技能列表提示词部分
        
        生成包含所有可用技能的提示词段落，
        用于注入到 Agent 的系统提示词中
        
        Returns:
            技能系统提示词文本，无技能时返回空字符串
        """
        skills = self.registry.list_skills()
        
        if not skills:
            logger.warning("No skills available")
            return ""
        
        skills_list = self._format_skills_list(skills)
        
        return f"""
## Skills System

You have access to specialized skills that provide detailed instructions for complex tasks.
Each skill contains step-by-step guidance, best practices, and examples.

**Available Skills:**

{skills_list}

**How to Use Skills:**

1. When a user request matches a skill's description, call the `read_skill` tool to load the full instructions
2. Follow the skill's instructions step by step
3. Use the recommended tools mentioned in the skill
4. Provide output in the format specified by the skill

**Important:**
- Only read a skill when you actually need its detailed instructions
- Skills provide domain expertise - follow their guidance for best results
- You can combine multiple skills for complex tasks
"""
    
    def _format_skills_list(self, skills: List[Skill]) -> str:
        """
        格式化技能列表
        
        将技能列表格式化为 Markdown 格式
        
        Args:
            skills: 技能列表
            
        Returns:
            格式化的技能列表文本
        """
        lines = []
        for skill in skills:
            # 工具列表
            tools_str = ", ".join(skill.tools) if skill.tools else "general"
            
            # 技能条目
            lines.append(f"- **{skill.name}**: {skill.description}")
            lines.append(f"  - Recommended tools: `{tools_str}`")
        
        return "\n".join(lines)
    
    def inject_skills_into_prompt(self, system_prompt: str) -> str:
        """
        将技能部分注入到系统提示词
        
        Args:
            system_prompt: 基础系统提示词
            
        Returns:
            增强后的系统提示词
        """
        skills_section = self.get_skills_prompt_section()
        
        if not skills_section:
            return system_prompt
        
        # 在系统提示词末尾添加技能部分
        return system_prompt.strip() + "\n\n" + skills_section.strip()
    
    def get_skill_count(self) -> int:
        """
        获取可用技能数量
        
        Returns:
            技能数量
        """
        return len(self.registry.list_skills())
    
    def reload_skills(self):
        """
        重新加载技能
        
        用于热更新技能列表
        """
        self.registry.list_skills(force_reload=True)
        logger.info(f"Skills reloaded, count: {self.get_skill_count()}")

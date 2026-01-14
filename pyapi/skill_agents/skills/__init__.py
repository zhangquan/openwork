"""
Skills System - 技能系统

实现 Anthropic 的 "Agent Skills" 模式，核心理念是渐进式披露 (Progressive Disclosure)：
1. 启动时：只加载技能的元数据（名称 + 描述）到系统提示词
2. 运行时：Agent 通过 read_skill 工具按需读取完整的技能指令

模块结构：
- models.py: 数据模型定义
- loader.py: 技能加载器
- registry.py: 技能注册中心
- middleware.py: 技能中间件（注入系统提示词）
- tools.py: read_skill 工具
- builtin/: 内置技能目录
"""

from .models import Skill, SkillMetadata, SkillSource
from .loader import SkillLoader
from .registry import SkillsRegistry, get_skills_registry
from .middleware import SkillsMiddleware
from .tools import read_skill, get_skill_tools

__all__ = [
    # Models
    "Skill",
    "SkillMetadata",
    "SkillSource",
    # Loader
    "SkillLoader",
    # Registry
    "SkillsRegistry",
    "get_skills_registry",
    # Middleware
    "SkillsMiddleware",
    # Tools
    "read_skill",
    "get_skill_tools",
]

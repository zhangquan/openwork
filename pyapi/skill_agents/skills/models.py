"""
Skills 数据模型定义

定义技能相关的数据结构：
- SkillSource: 技能来源枚举
- SkillMetadata: 技能元数据（TypedDict）
- Skill: 技能完整数据结构（dataclass）
"""

from typing import TypedDict, Optional, List, Dict, Any
from dataclasses import dataclass, field
from enum import Enum


class SkillSource(Enum):
    """技能来源枚举"""
    BUILTIN = "builtin"    # 内置默认技能
    USER = "user"          # 用户自定义技能
    PROJECT = "project"    # 项目特定技能


class SkillMetadata(TypedDict, total=False):
    """
    技能元数据结构
    
    用于系统提示词中的技能列表展示
    """
    # 必需字段
    name: str              # 技能名称（小写+连字符）
    description: str       # 描述（触发条件 + 功能说明）
    path: str             # SKILL.md 绝对路径
    source: str           # 来源：'builtin' | 'user' | 'project'
    
    # 可选字段
    tools: List[str]              # 所需工具列表
    content: Optional[str]        # 完整内容（按需加载）
    license: Optional[str]        # 许可证
    metadata: Optional[Dict[str, Any]]  # 扩展元数据


@dataclass
class Skill:
    """
    技能完整数据结构
    
    包含技能的所有信息，用于 Registry 管理
    """
    name: str
    description: str
    path: str
    source: SkillSource
    tools: List[str] = field(default_factory=list)
    content: Optional[str] = None
    license: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    def to_metadata(self) -> SkillMetadata:
        """
        转换为元数据格式
        
        Returns:
            SkillMetadata 字典
        """
        result: SkillMetadata = {
            "name": self.name,
            "description": self.description,
            "path": self.path,
            "source": self.source.value,
            "tools": self.tools,
        }
        if self.license:
            result["license"] = self.license
        if self.metadata:
            result["metadata"] = self.metadata
        return result
    
    @classmethod
    def from_metadata(cls, metadata: SkillMetadata) -> "Skill":
        """
        从元数据创建 Skill
        
        Args:
            metadata: 技能元数据字典
            
        Returns:
            Skill 实例
        """
        return cls(
            name=metadata["name"],
            description=metadata["description"],
            path=metadata["path"],
            source=SkillSource(metadata["source"]),
            tools=metadata.get("tools", []),
            content=metadata.get("content"),
            license=metadata.get("license"),
            metadata=metadata.get("metadata", {}),
        )
    
    def __repr__(self) -> str:
        return f"Skill(name='{self.name}', source={self.source.value}, tools={self.tools})"

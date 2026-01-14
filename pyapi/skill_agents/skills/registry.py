"""
技能注册中心 - 管理所有技能

职责：
1. 管理多层优先级目录
2. 加载和缓存技能元数据
3. 技能获取操作

优先级（高 -> 低）：
- Project: {workspace}/.skills/
- User: ~/.tradingagents/skills/
- Builtin: package/skills/builtin/
"""

import logging
import threading
from pathlib import Path
from typing import Dict, List, Optional

from .models import Skill, SkillSource
from .loader import SkillLoader


logger = logging.getLogger(__name__)


class SkillsRegistry:
    """
    技能注册中心
    
    管理和缓存所有可用技能，支持多层优先级目录
    
    使用方式：
    ```python
    registry = SkillsRegistry()
    
    # 列出所有技能
    skills = registry.list_skills()
    
    # 获取单个技能
    skill = registry.get_skill("stock-analysis")
    
    # 获取技能内容
    content = registry.get_skill_content("stock-analysis")
    ```
    """
    
    def __init__(
        self,
        builtin_skills_dir: Optional[Path] = None,
        user_skills_dir: Optional[Path] = None,
        project_skills_dir: Optional[Path] = None,
    ):
        """
        初始化技能注册中心
        
        Args:
            builtin_skills_dir: 内置技能目录（默认使用包内 builtin/ 目录）
            user_skills_dir: 用户技能目录（默认 ~/.tradingagents/skills/）
            project_skills_dir: 项目技能目录（可选，如工作区 .skills/）
        """
        # 设置目录路径
        self.builtin_dir = builtin_skills_dir or self._get_default_builtin_dir()
        self.user_dir = user_skills_dir or Path.home() / ".tradingagents" / "skills"
        self.project_dir = project_skills_dir
        
        # 技能缓存（线程安全）
        self._skills_cache: Optional[Dict[str, Skill]] = None
        self._cache_lock = threading.Lock()
        
        logger.info(
            f"SkillsRegistry initialized: "
            f"builtin={self.builtin_dir}, "
            f"user={self.user_dir}, "
            f"project={self.project_dir}"
        )
    
    def _get_default_builtin_dir(self) -> Path:
        """获取默认的内置技能目录"""
        # 相对于当前模块的路径
        return Path(__file__).parent / "builtin"
    
    def list_skills(self, force_reload: bool = False) -> List[Skill]:
        """
        列出所有技能（带优先级合并）
        
        高优先级的技能会覆盖低优先级的同名技能
        
        Args:
            force_reload: 是否强制重新加载（忽略缓存）
            
        Returns:
            技能列表
        """
        with self._cache_lock:
            if self._skills_cache is None or force_reload:
                self._load_all_skills()
            
            return list(self._skills_cache.values())
    
    def get_skill(self, name: str) -> Optional[Skill]:
        """
        获取单个技能
        
        Args:
            name: 技能名称
            
        Returns:
            Skill 对象，不存在返回 None
        """
        with self._cache_lock:
            if self._skills_cache is None:
                self._load_all_skills()
            
            return self._skills_cache.get(name)
    
    def get_skill_content(self, name: str) -> Optional[str]:
        """
        获取技能的完整内容
        
        按需加载技能的完整 SKILL.md 内容
        
        Args:
            name: 技能名称
            
        Returns:
            完整的 SKILL.md 内容，不存在返回 None
        """
        skill = self.get_skill(name)
        if skill is None:
            logger.warning(f"Skill not found: {name}")
            return None
        
        return SkillLoader.load_skill_content(skill.path)
    
    def get_skill_names(self) -> List[str]:
        """
        获取所有技能名称
        
        Returns:
            技能名称列表
        """
        return [s.name for s in self.list_skills()]
    
    def _load_all_skills(self):
        """
        加载所有技能（按优先级合并）
        
        加载顺序：builtin -> user -> project
        后加载的会覆盖先加载的同名技能
        """
        self._skills_cache = {}
        
        # 1. 先加载 builtin（最低优先级）
        if self.builtin_dir.exists():
            self._load_skills_from_dir(self.builtin_dir, SkillSource.BUILTIN)
        else:
            logger.warning(f"Builtin skills directory not found: {self.builtin_dir}")
        
        # 2. 再加载 user（中优先级，会覆盖 builtin）
        if self.user_dir.exists():
            self._load_skills_from_dir(self.user_dir, SkillSource.USER)
        
        # 3. 最后加载 project（最高优先级，会覆盖其他）
        if self.project_dir and self.project_dir.exists():
            self._load_skills_from_dir(self.project_dir, SkillSource.PROJECT)
        
        logger.info(f"Loaded {len(self._skills_cache)} skills: {list(self._skills_cache.keys())}")
    
    def _load_skills_from_dir(self, directory: Path, source: SkillSource):
        """
        从目录加载技能
        
        遍历目录下的所有子目录，查找 SKILL.md 文件
        
        Args:
            directory: 技能目录
            source: 技能来源
        """
        if not directory.exists():
            return
        
        if not directory.is_dir():
            logger.warning(f"Skills path is not a directory: {directory}")
            return
        
        loaded_count = 0
        for skill_dir in directory.iterdir():
            # 只处理目录
            if not skill_dir.is_dir():
                continue
            
            # 跳过隐藏目录
            if skill_dir.name.startswith('.'):
                continue
            
            # 查找 SKILL.md 文件
            skill_md = skill_dir / "SKILL.md"
            if not skill_md.exists():
                # 也支持小写 skill.md
                skill_md = skill_dir / "skill.md"
                if not skill_md.exists():
                    continue
            
            # 解析技能
            skill = SkillLoader.parse_skill(skill_md, source)
            if skill:
                # 后加载的会覆盖先加载的（实现优先级）
                if skill.name in self._skills_cache:
                    logger.debug(
                        f"Skill '{skill.name}' from {source.value} overrides "
                        f"existing from {self._skills_cache[skill.name].source.value}"
                    )
                self._skills_cache[skill.name] = skill
                loaded_count += 1
                logger.debug(f"Loaded skill: {skill.name} from {source.value}")
        
        if loaded_count > 0:
            logger.info(f"Loaded {loaded_count} skills from {source.value}: {directory}")


# 全局单例
_registry: Optional[SkillsRegistry] = None
_registry_lock = threading.Lock()


def get_skills_registry(
    builtin_skills_dir: Optional[Path] = None,
    user_skills_dir: Optional[Path] = None,
    project_skills_dir: Optional[Path] = None,
    reset: bool = False,
) -> SkillsRegistry:
    """
    获取全局技能注册中心（单例模式）
    
    Args:
        builtin_skills_dir: 内置技能目录（首次调用时设置）
        user_skills_dir: 用户技能目录（首次调用时设置）
        project_skills_dir: 项目技能目录（首次调用时设置）
        reset: 是否重置单例（用于测试）
        
    Returns:
        SkillsRegistry 实例
    """
    global _registry
    
    with _registry_lock:
        if _registry is None or reset:
            _registry = SkillsRegistry(
                builtin_skills_dir=builtin_skills_dir,
                user_skills_dir=user_skills_dir,
                project_skills_dir=project_skills_dir,
            )
        return _registry

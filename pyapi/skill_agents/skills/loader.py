"""
技能加载器 - 解析 SKILL.md 文件

职责：
1. 解析 SKILL.md 的 YAML frontmatter
2. 验证必需字段和命名规范
3. 安全检查（文件大小、路径遍历、符号链接）
"""

import logging
import re
from pathlib import Path
from typing import Optional, Tuple, Dict, Any

import yaml

from .models import Skill, SkillSource


logger = logging.getLogger(__name__)

# 安全限制常量
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10MB
VALID_NAME_PATTERN = re.compile(r'^[a-z][a-z0-9-]*$')


class SkillLoader:
    """
    技能加载器
    
    静态方法类，提供技能文件解析功能
    """
    
    @staticmethod
    def parse_skill(skill_md_path: Path, source: SkillSource) -> Optional[Skill]:
        """
        解析 SKILL.md 文件
        
        Args:
            skill_md_path: SKILL.md 文件路径
            source: 技能来源
            
        Returns:
            Skill 对象，解析失败返回 None
        """
        try:
            # 1. 安全检查：文件存在性
            if not skill_md_path.exists():
                logger.warning(f"Skill file not found: {skill_md_path}")
                return None
            
            # 2. 安全检查：确保是文件
            if not skill_md_path.is_file():
                logger.warning(f"Skill path is not a file: {skill_md_path}")
                return None
            
            # 3. 安全检查：符号链接
            if skill_md_path.is_symlink():
                logger.warning(f"Skill file is a symlink (security risk): {skill_md_path}")
                return None
            
            # 4. 安全检查：文件大小限制（防 DoS）
            file_size = skill_md_path.stat().st_size
            if file_size > MAX_FILE_SIZE_BYTES:
                logger.warning(f"Skill file too large ({file_size} bytes, max {MAX_FILE_SIZE_BYTES}): {skill_md_path}")
                return None
            
            # 5. 读取文件内容
            content = skill_md_path.read_text(encoding="utf-8")
            
            # 6. 解析 YAML frontmatter
            frontmatter, body = SkillLoader._parse_frontmatter(content)
            if frontmatter is None:
                logger.warning(f"No valid YAML frontmatter in: {skill_md_path}")
                return None
            
            # 7. 验证必需字段
            if "name" not in frontmatter:
                logger.warning(f"Missing required field 'name' in: {skill_md_path}")
                return None
            if "description" not in frontmatter:
                logger.warning(f"Missing required field 'description' in: {skill_md_path}")
                return None
            
            name = str(frontmatter["name"]).strip()
            description = str(frontmatter["description"]).strip()
            
            # 8. 验证命名规范（小写字母开头，只能包含小写字母、数字、连字符）
            if not VALID_NAME_PATTERN.match(name):
                logger.warning(
                    f"Invalid skill name '{name}' (must start with lowercase letter, "
                    f"contain only lowercase letters, digits, hyphens): {skill_md_path}"
                )
                return None
            
            # 9. 提取可选字段
            tools = frontmatter.get("tools", [])
            if not isinstance(tools, list):
                tools = [tools] if tools else []
            tools = [str(t).strip() for t in tools]
            
            license_info = frontmatter.get("license")
            if license_info:
                license_info = str(license_info).strip()
            
            # 10. 构建 Skill 对象
            return Skill(
                name=name,
                description=description,
                path=str(skill_md_path.absolute()),
                source=source,
                tools=tools,
                content=None,  # 按需加载，初始不加载完整内容
                license=license_info,
                metadata=frontmatter.get("metadata", {}),
            )
            
        except Exception as e:
            logger.error(f"Error parsing skill {skill_md_path}: {e}")
            return None
    
    @staticmethod
    def _parse_frontmatter(content: str) -> Tuple[Optional[Dict[str, Any]], str]:
        """
        解析 YAML frontmatter
        
        YAML frontmatter 格式：
        ---
        name: skill-name
        description: Skill description
        tools:
          - tool1
          - tool2
        ---
        
        # Markdown content...
        
        Args:
            content: 文件完整内容
            
        Returns:
            (frontmatter_dict, body_content) 元组
        """
        # 检查是否以 --- 开头
        if not content.startswith("---"):
            return None, content
        
        # 查找结束标记 ---
        # 从第一个 --- 之后开始查找
        remaining = content[3:]
        
        # 查找下一个 ---（必须在行首）
        match = re.search(r'\n---\s*(\n|$)', remaining)
        if not match:
            return None, content
        
        # 提取 YAML 部分
        yaml_content = remaining[:match.start()]
        
        # 提取 body 部分（跳过结束的 ---）
        body_start = 3 + match.end()
        body = content[body_start:].strip() if body_start < len(content) else ""
        
        try:
            # 使用 safe_load 防止 YAML 注入攻击
            frontmatter = yaml.safe_load(yaml_content)
            
            # 确保解析结果是字典
            if not isinstance(frontmatter, dict):
                logger.warning(f"YAML frontmatter is not a dict: {type(frontmatter)}")
                return None, content
                
            return frontmatter, body
            
        except yaml.YAMLError as e:
            logger.warning(f"YAML parse error: {e}")
            return None, content
    
    @staticmethod
    def load_skill_content(skill_path: str) -> Optional[str]:
        """
        加载技能的完整内容
        
        Args:
            skill_path: SKILL.md 文件路径
            
        Returns:
            完整的 SKILL.md 内容，失败返回 None
        """
        try:
            path = Path(skill_path).expanduser()
            
            # 安全检查
            if not path.exists():
                logger.warning(f"Skill file not found: {skill_path}")
                return None
            
            if not path.is_file():
                logger.warning(f"Skill path is not a file: {skill_path}")
                return None
            
            if path.is_symlink():
                logger.warning(f"Skill file is a symlink: {skill_path}")
                return None
            
            file_size = path.stat().st_size
            if file_size > MAX_FILE_SIZE_BYTES:
                logger.warning(f"Skill file too large: {skill_path}")
                return None
            
            return path.read_text(encoding="utf-8")
            
        except Exception as e:
            logger.error(f"Error loading skill content {skill_path}: {e}")
            return None

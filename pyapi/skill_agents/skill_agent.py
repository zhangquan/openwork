"""
SkillAnalysisAgent - 基于 Skills 理念的分析助理 Agent

设计理念：
1. 独立 Agent - 不修改现有 ChatTradingAgent
2. 共享工具 - 复用 AgentUtils 中的工具
3. Skills 系统 - 实现渐进式披露模式 (Progressive Disclosure)
4. 按需加载 - 只在需要时读取完整技能指令

与 ChatTradingAgent 的区别：
- ChatTradingAgent: 将所有分析框架写入 system prompt（~4000 tokens）
- SkillAnalysisAgent: 使用 Skills 系统按需加载分析框架（启动~1500 tokens）

优势：
- 节省 context window（启动时减少约60%的 prompt tokens）
- 更灵活的技能扩展（添加 SKILL.md 即可）
- 支持用户自定义技能（用户目录、项目目录）
- 技能热更新（无需重启）

参考：
- Anthropic Skills: https://github.com/anthropics/skills
- DeepAgents Skills: https://github.com/langchain-ai/deepagents/tree/master/libs/deepagents-cli/deepagents_cli/skills
"""

from typing import Dict, Any, Optional, List
from pathlib import Path
import logging

from langchain.agents import create_agent
from langchain.agents.middleware import ToolCallLimitMiddleware
from langchain_core.tools import BaseTool

from tradingagents_v1.tools.agent_utils import AgentUtils
from tradingagents_v1.agents.utils.language_utils import get_language_instruction
from tradingagents_v1.agents.utils.time_utils import get_current_time_instruction
from tradingagents_v1.graph.llm_factory import create_llm

from tradingagents_v1.skills.middleware import SkillsMiddleware
from tradingagents_v1.skills.tools import get_skill_tools
from tradingagents_v1.skills.registry import get_skills_registry, SkillsRegistry


logger = logging.getLogger(__name__)


# 基础系统提示词（不包含具体分析框架，这些由 Skills 提供）
BASE_SYSTEM_PROMPT = """You are a professional financial analyst assistant with access to comprehensive market data, analysis tools, and specialized skills.

{current_time_instruction}

## Your Capabilities

### Data Access Tools
You have direct access to powerful financial data tools:

**Market Data:**
- Stock price data (OHLCV historical data)
- Technical indicators (SMA, EMA, MACD, RSI, Bollinger Bands, ATR, VWMA, and more)

**News & Sentiment:**
- Google News search (general news)
- GNews search (alternative news source)
- Finnhub stock-specific news
- Reddit discussions and community sentiment
- AI-powered news article analysis

**Fundamental Data:**
- Company information (industry, sector, market cap)
- Financial statements (annual and quarterly)
- SEC filings (8-K events, Form 4 insider trading)
- Financial ratios (P/E, P/B, ROE, debt ratios, etc.)

**Report Generation:**
- create_report: Save your analysis as a formal Markdown report that users can access later

### Skills System
You have access to specialized **Skills** that provide detailed analysis frameworks and step-by-step instructions for complex tasks.

**How Skills Work:**
- Skills contain expert knowledge for specific analysis types
- Each skill includes detailed steps, best practices, and output templates
- You only load a skill's full content when you need it (saves context)


**How to Use a Skill:**
1. Identify which skill matches the user's request
2. Call `read_skill(skill_name)` to load the full instructions
3. Follow the skill's framework step by step
4. Use the recommended tools as directed
5. Format output according to the skill's template

## Guidelines

1. **Use Skills for Complex Tasks**: For multi-step analysis, read the relevant skill first
2. **Be Efficient**: Only load skills when you need detailed guidance
3. **Follow Skill Instructions**: Once loaded, follow the skill's framework carefully
4. **Use Tools Wisely**: Call data tools as directed by the skill
5. **Present Clearly**: Use markdown tables and structured formats
6. **Be Balanced**: Present both bullish and bearish perspectives
7. **Highlight Risks**: Always include risk considerations
8. **Cite Sources**: Reference where data comes from

## Important Notes

- Skills provide domain expertise - follow their guidance for best results
- You can combine multiple skills for comprehensive analysis
- For simple questions, you may not need a skill - use your judgment
- Always add risk disclaimers for investment-related analysis
- Ask clarifying questions if the user's request is ambiguous

{language_instruction}
"""


class SkillAnalysisAgent:
    """
    基于 Skills 理念的分析助理 Agent
    
    特点：
    1. 独立实现，不修改现有 ChatTradingAgent
    2. 共享 AgentUtils 中的所有工具
    3. 使用 Skills 系统实现渐进式披露
    4. 支持用户自定义技能扩展
    
    使用方式：
    ```python
    agent = SkillAnalysisAgent(config={"report_language": "zh-CN"})
    
    # 流式执行
    for chunk in agent.stream(messages, config):
        print(chunk)
    
    # 同步执行
    result = agent.invoke(messages)
    
    # 查看可用技能
    skills = agent.list_available_skills()
    ```
    """
    
    def __init__(
        self,
        config: Dict[str, Any] = None,
        checkpointer: Any = None,
        project_skills_dir: Optional[Path] = None,
    ):
        """
        初始化 Skill-based 分析助理
        
        Args:
            config: 配置字典，支持以下选项：
                - llm_provider: LLM 提供商 (openai/anthropic/google/aliyun)
                - deep_think_llm: 模型名称
                - backend_url: API 端点 URL
                - model_kwargs: 模型额外参数
                - report_language: 报告语言 (zh-CN/en-US/etc)
            checkpointer: 可选的状态持久化器
            project_skills_dir: 项目技能目录（可选，高优先级）
        """
        self.config = config or {}
        self.checkpointer = checkpointer
        
        # 初始化 Skills 系统
        self._init_skills(project_skills_dir)
        
        # 初始化 LLM
        self._init_llm()
        
        # 初始化工具集
        self.agent_utils = AgentUtils()
        self._init_tools()
        
        # 创建 Agent
        self.agent = self._create_agent()
        
        logger.info(
            f"SkillAnalysisAgent initialized with {len(self.tools)} tools, "
            f"{self.skills_middleware.get_skill_count()} skills"
        )
    
    def _init_skills(self, project_skills_dir: Optional[Path] = None):
        """
        初始化 Skills 系统
        
        Args:
            project_skills_dir: 项目技能目录
        """
        # 获取或创建 Skills Registry（使用 reset=True 确保新实例使用正确配置）
        self.skills_registry = get_skills_registry(
            project_skills_dir=project_skills_dir,
            reset=True,  # 确保使用新配置
        )
        
        # 创建 Skills Middleware
        self.skills_middleware = SkillsMiddleware(registry=self.skills_registry)
        
        # 预加载技能列表
        skills = self.skills_registry.list_skills()
        logger.info(f"Loaded {len(skills)} skills: {[s.name for s in skills]}")
    
    def _init_llm(self):
        """初始化语言模型"""
        # 使用 deep_think_llm，因为分析任务需要更好的推理能力
        self.llm = create_llm(self.config, model_key="deep_think_llm", streaming=True)
    
    def _init_tools(self):
        """
        初始化工具集
        
        组合：
        1. read_skill 工具（读取技能详情）
        2. 共享的数据工具（来自 AgentUtils，与 ChatTradingAgent 相同）
        """
        # 1. Skills 工具（read_skill）
        skill_tools = get_skill_tools()
        
        # 2. 共享数据工具（与 ChatTradingAgent 完全相同）
        shared_tools = [
            # ==================== 市场数据工具 ====================
            self.agent_utils.get_stock_data_window,
            self.agent_utils.get_technical_indicator,
            
            # ==================== 新闻数据工具 ====================
            self.agent_utils.get_google_news,
            self.agent_utils.get_gnews,
            self.agent_utils.get_finnhub_news,
            self.agent_utils.get_news_detail,
            self.agent_utils.get_reddit_news,
            self.agent_utils.get_reddit_news_by_query,
            
            # ==================== 基本面数据工具 ====================
            self.agent_utils.get_company_info,
            self.agent_utils.get_annual_financial_statements,
            self.agent_utils.get_quarterly_financial_statements,
            self.agent_utils.get_sec_current_events_8k,
            self.agent_utils.get_sec_insider_trading_form4,
            self.agent_utils.get_stock_ratios,
            
            # ==================== 报告生成工具 ====================
            self.agent_utils.create_report,
        ]
        
        # 组合所有工具（skill_tools 在前，让 read_skill 更容易被发现）
        self.tools: List[BaseTool] = skill_tools + shared_tools
    
    def _build_system_prompt(self) -> str:
        """
        构建系统提示词（含技能列表）
        
        Returns:
            完整的系统提示词
        """
        report_language = self.config.get("report_language", "en-US")
        language_instruction = get_language_instruction(report_language)
        current_time_instruction = get_current_time_instruction()
        
        # 基础提示词
        base_prompt = BASE_SYSTEM_PROMPT.format(
            current_time_instruction=current_time_instruction,
            language_instruction=language_instruction,
        )
        
        # 注入 Skills 列表（只包含 name + description，不包含完整内容）
        full_prompt = self.skills_middleware.inject_skills_into_prompt(base_prompt)
        
        return full_prompt
    
    def _create_agent(self):
        """
        创建 LangChain Agent
        
        Returns:
            创建的 Agent 实例
        """
        system_prompt = self._build_system_prompt()
        
        create_agent_kwargs = {
            "model": self.llm,
            "tools": self.tools,
            "system_prompt": system_prompt,
            "middleware": [
                ToolCallLimitMiddleware(
                    thread_limit=100,  # 单个对话的工具调用限制
                    run_limit=50,     # 单次运行的工具调用限制
                    exit_behavior="continue",
                ),
            ],
        }
        
        if self.checkpointer is not None:
            create_agent_kwargs["checkpointer"] = self.checkpointer
        
        return create_agent(**create_agent_kwargs)
    
    # =========================================================================
    # 执行接口（与 ChatTradingAgent 兼容）
    # =========================================================================
    
    @property
    def supervisor(self):
        """
        兼容 TradingAgentsGraphV1 接口
        
        BaseAgentExecutionService 中使用 trading_graph.supervisor 来执行
        这里直接返回 agent 以保持接口兼容
        """
        return self.agent
    
    def stream(self, messages, config=None, stream_mode="messages", subgraphs=True):
        """
        流式执行并返回消息流（同步版本）
        
        Args:
            messages: 消息列表，格式为 [{"role": "user", "content": "..."}]
            config: 可选的运行时配置
            stream_mode: 流模式，默认 "messages"
            subgraphs: 是否包含子图，默认 True
            
        Yields:
            LangChain stream 格式的消息块
        """
        for chunk in self.agent.stream(
            {"messages": messages},
            config=config,
            stream_mode=stream_mode,
            subgraphs=subgraphs
        ):
            yield chunk
    
    def invoke(self, messages, config=None):
        """
        同步执行
        
        Args:
            messages: 消息列表
            config: 可选的运行时配置
            
        Returns:
            执行结果
        """
        return self.agent.invoke(
            {"messages": messages},
            config=config
        )
    
    async def ainvoke(self, messages, config=None):
        """
        异步执行
        
        Args:
            messages: 消息列表
            config: 可选的运行时配置
            
        Returns:
            执行结果
        """
        return await self.agent.ainvoke(
            {"messages": messages},
            config=config
        )
    
    # =========================================================================
    # Skills 管理方法
    # =========================================================================
    
    def list_available_skills(self) -> List[Dict[str, Any]]:
        """
        列出所有可用技能
        
        Returns:
            技能信息列表，每个技能包含 name, description, source, tools
        """
        skills = self.skills_registry.list_skills()
        return [
            {
                "name": s.name,
                "description": s.description,
                "source": s.source.value,
                "tools": s.tools,
                "path": s.path,
            }
            for s in skills
        ]
    
    def get_skill_content(self, skill_name: str) -> Optional[str]:
        """
        获取技能的完整内容
        
        Args:
            skill_name: 技能名称
            
        Returns:
            技能的完整 SKILL.md 内容
        """
        return self.skills_registry.get_skill_content(skill_name)
    
    def reload_skills(self):
        """
        重新加载技能（用于热更新）
        
        当添加新技能或修改现有技能后调用此方法
        """
        # 重新加载技能列表
        self.skills_middleware.reload_skills()
        
        # 重建 Agent 以更新系统提示词
        self.agent = self._create_agent()
        
        logger.info(
            f"Skills reloaded, now have {self.skills_middleware.get_skill_count()} skills"
        )
    
    def get_tool_names(self) -> List[str]:
        """
        获取所有可用工具的名称
        
        Returns:
            工具名称列表
        """
        return [tool.name for tool in self.tools]

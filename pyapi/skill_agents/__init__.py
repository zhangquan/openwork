"""
TradingAgents v1 - LangChain 1.0 Multi-Agent Architecture

This is a refactored version of the TradingAgents system using LangChain 1.0's
multi-agent patterns with create_agent and Command-based state updates.

提供三种 Agent 架构：

1. TradingAgentsGraphV1 - Subagent 模式
   - Supervisor 协调多个专业 Subagent
   - 适合结构化的分析任务

2. ChatTradingAgent - 单一 Agent 模式
   - 单一 LLM 直接访问所有工具
   - 简化的状态管理，适合对话式交互
   - 不提取交易信号，专注于对话

3. SkillAnalysisAgent - 技能驱动 Agent 模式
   - 基于 Anthropic Skills 理念实现
   - 渐进式披露：启动时只加载技能元数据，运行时按需读取完整指令
   - 节省 context window，支持技能扩展和热更新
   - 参考: https://github.com/anthropics/skills

4. SignalProcessor - 信号处理
   - 独立的交易信号处理器
   - 可通过 from_config() 工厂方法创建
   - 用于将分析结果转换为结构化交易信号
"""

from .graph.trading_graph_v1 import TradingAgentsGraphV1
from .graph.chat_trading_agent import ChatTradingAgent
from .graph.skill_analysis_agent import SkillAnalysisAgent
from .graph.signal_processing import SignalProcessor

__all__ = [
    "TradingAgentsGraphV1",
    "ChatTradingAgent",
    "SkillAnalysisAgent",
    "SignalProcessor",
]

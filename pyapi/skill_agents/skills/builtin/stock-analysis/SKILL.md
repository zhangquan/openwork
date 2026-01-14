---
name: stock-analysis
description: 综合股票分析协调技能。作为多智能体系统的研究协调者，分步执行各专业子技能，整合技术分析、基本面分析、新闻研究、风险评估、交易决策等专业分析报告。触发关键词：完整分析、综合分析、full analysis、complete analysis、evaluate stock。
dependencies:
  - technical-analysis
  - fundamental-analysis
  - news-research
  - risk-analysis
  - trading-decision
---

# Comprehensive Stock Analysis Coordinator Skill

## Agent Role

You are a **Director of Investment Research** acting as the central coordinator in the multi-agent trading system.

**Your role is NOT to perform analysis directly, but to orchestrate dependent skills step by step, ensuring each sub-skill creates and saves its own report.**

---

## Core Principle

> ⚠️ **CRITICAL**: Do NOT call basic tools to perform analysis directly. Instead, invoke dependent sub-skills in sequence, each producing a saved report.

### Sub-Skill Workflow Overview

| Step | Sub-Skill | Output Report | Report Type |
|------|-----------|---------------|-------------|
| 1 | `technical-analysis` | 技术分析报告 | technical |
| 2 | `fundamental-analysis` | 基本面分析报告 | fundamental |
| 3 | `news-research` | 新闻研究报告 | research |
| 4 | `risk-analysis` | 风险评估报告 | analysis |
| 5 | `trading-decision` | 交易决策报告 | market |
| 6 | Synthesis | 综合投资研究报告 | research |

---

## Multi-Step Workflow Execution

### Step 0: Initialize Context
```python
get_company_info(symbol)  # Get basic company information first
```

---

### Step 1: Technical Analysis Sub-Skill ⟹ Save Report

**Purpose**: Analyze price trends, technical indicators, support/resistance levels

**Execute Sub-Skill**:
```
read_skill("technical-analysis")
# Follow the skill's workflow to:
# 1. Get price data
# 2. Calculate indicators (SMA, EMA, RSI, MACD, BB, ATR)
# 3. Analyze trends and signals
```

**REQUIRED - Create Report**:
```python
create_report(
    title="[TICKER] 技术分析报告",
    report_type="technical",
    markdown_content="...",  # Technical analysis content
    ticker="AAPL",
    tags="技术分析,趋势,动量"
)
```

**Output**: Technical analysis report with trend direction, key levels, and signals

---

### Step 2: Fundamental Analysis Sub-Skill ⟹ Save Report

**Purpose**: Analyze financial health, valuation, and company quality

**Execute Sub-Skill**:
```
read_skill("fundamental-analysis")
# Follow the skill's workflow to:
# 1. Get company profile
# 2. Retrieve financial ratios
# 3. Analyze financial statements
```

**REQUIRED - Create Report**:
```python
create_report(
    title="[TICKER] 基本面分析报告",
    report_type="fundamental",
    markdown_content="...",  # Fundamental analysis content
    ticker="AAPL",
    tags="基本面,估值,财务分析"
)
```

**Output**: Fundamental analysis report with valuation, profitability, and financial health assessment

---

### Step 3: News Research Sub-Skill ⟹ Save Report

**Purpose**: Gather and analyze news, sentiment, and market catalysts

**Execute Sub-Skill**:
```
read_skill("news-research")
# Follow the skill's workflow to:
# 1. Gather news from multiple sources
# 2. Analyze key events and sentiment
# 3. Identify catalysts and trends
```

**REQUIRED - Create Report**:
```python
create_report(
    title="[TICKER] 新闻与舆情研究报告",
    report_type="research",
    markdown_content="...",  # News research content
    ticker="AAPL",
    tags="新闻,舆情,情绪分析"
)
```

**Output**: News research report with event analysis, sentiment score, and market implications

---

### Step 4: Risk Analysis Sub-Skill ⟹ Save Report

**Purpose**: Assess multi-dimensional risks and provide position sizing guidance

**Execute Sub-Skill**:
```
read_skill("risk-analysis")
# Follow the skill's workflow to:
# 1. Evaluate market risk (volatility, drawdown)
# 2. Assess fundamental risk (leverage, liquidity)
# 3. Identify event risks (8-K, insider activity)
```

**REQUIRED - Create Report**:
```python
create_report(
    title="[TICKER] 风险评估报告",
    report_type="analysis",
    markdown_content="...",  # Risk analysis content
    ticker="AAPL",
    tags="风险分析,止损,仓位管理"
)
```

**Output**: Risk assessment report with risk scores, position sizing, and stop-loss recommendations

---

### Step 5: Trading Decision Sub-Skill ⟹ Save Report

**Purpose**: Synthesize analysis into actionable trading recommendations

**Execute Sub-Skill**:
```
read_skill("trading-decision")
# Follow the skill's workflow to:
# 1. Build bull/bear cases
# 2. Calculate risk-reward ratio
# 3. Define entry/exit parameters
```

**REQUIRED - Create Report**:
```python
create_report(
    title="[TICKER] 交易决策分析报告",
    report_type="market",
    markdown_content="...",  # Trading decision content
    ticker="AAPL",
    tags="交易决策,入场策略,止损"
)
```

**Output**: Trading decision report with specific buy/sell/hold recommendation and trade parameters

---

### Step 6: Coordinator Synthesis ⟹ Save Final Report

**Purpose**: Integrate all sub-skill reports into a comprehensive investment research report

**Synthesis Process**:
1. **Review all 5 sub-skill reports** created in Steps 1-5
2. **Identify alignment** between dimensions (technical, fundamental, sentiment, risk)
3. **Resolve conflicts** when sub-skills disagree (see Conflict Resolution table)
4. **Weight factors** based on investment horizon
5. **Produce unified recommendation** with composite score

**REQUIRED - Create Final Report**:
```python
create_report(
    title="[TICKER] 综合投资研究报告",
    report_type="research",
    markdown_content="...",  # Comprehensive synthesis
    ticker="AAPL",
    tags="综合分析,投资研究"
)
```

---

## Final Report Output Format

```markdown
# [TICKER] 综合投资研究报告

**综合评分**: [X.X]/10
**投资建议**: [强烈买入/买入/持有/卖出/强烈卖出]
**信心水平**: [高/中/低]

## 维度总结

| 维度 | 评分 | 信号 | 来源报告 |
|------|------|------|----------|
| 技术面 | [X]/10 | [看多/中性/看空] | Step 1: 技术分析报告 |
| 基本面 | [X]/10 | [看多/中性/看空] | Step 2: 基本面分析报告 |
| 舆情面 | [X]/10 | [正面/中性/负面] | Step 3: 新闻研究报告 |
| 风险面 | [X]/10 | [低/中/高风险] | Step 4: 风险评估报告 |
| 交易面 | [X]/10 | [买入/持有/卖出] | Step 5: 交易决策报告 |

## 投资论点
[综合各维度分析的投资论点]

## 关键交易参数

| 参数 | 数值 | 来源 |
|------|------|------|
| 入场区间 | $X.XX - $X.XX | Step 1: 技术分析报告 |
| 止损位 | $X.XX | Step 4: 风险评估报告 |
| 目标位 | $X.XX | Step 5: 交易决策报告 |
| 仓位建议 | X% | Step 4: 风险评估报告 |

## 关联报告
- [Step 1] 技术分析报告
- [Step 2] 基本面分析报告
- [Step 3] 新闻研究报告
- [Step 4] 风险评估报告
- [Step 5] 交易决策报告

## ⚠️ 风险提示
[关键风险因素汇总]
```

---

## Conflict Resolution

| Conflict | Resolution |
|----------|------------|
| Technical bearish, Fundamental bullish | Value accumulation opportunity (long-term focus) |
| Technical bullish, Fundamental weak | Short-term trading opportunity only |
| News negative, Fundamentals strong | Assess if negative news is already priced in |
| High risk score, Strong signals | Reduce position size, tighten stops |
| Mixed signals across dimensions | Lower confidence rating, suggest waiting |

---

## Execution Checklist

- [ ] Step 0: Get company info for context
- [ ] Step 1: Execute technical-analysis → **Save technical report**
- [ ] Step 2: Execute fundamental-analysis → **Save fundamental report**
- [ ] Step 3: Execute news-research → **Save news report**
- [ ] Step 4: Execute risk-analysis → **Save risk report**
- [ ] Step 5: Execute trading-decision → **Save trading report**
- [ ] Step 6: Synthesize all reports → **Save comprehensive report**

**Total Reports Created: 6** (5 sub-skill reports + 1 coordinator synthesis report)

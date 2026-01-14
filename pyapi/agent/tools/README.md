# Agent Tools

This directory contains various tools that can be used by agents to perform specific tasks.

## EnhancedSearchTools

The `EnhancedSearchTools` is a powerful search tool that combines web search with automatic web crawling. It supports multiple search engines (Google, Baidu) and automatically crawls each result to extract detailed content, returning a comprehensive set of data including title, URL, and content for each search result.

### Features

- Supports multiple search engines (Google, Baidu)
- Automatically crawls search results to extract detailed content
- Configurable search parameters (max results, language, content length)
- Integrated with the agno framework

### Usage

The `EnhancedSearchTools` is now used by default in all agents (TaskPlannerAgent and AgenticRAGAgent). You don't need to explicitly add it to the tools list when creating an agent.

```python
from agent.agent_factory import get_agent_by_config

# Create an agent with default EnhancedSearchTools
agent = get_agent_by_config(
    agent_type="task_planner",
    model_id="alibaba:qwen-max",
    user_id="user123",
    session_id="session456",
    debug_mode=True
)
```

### Configuration

You can configure the `EnhancedSearchTools` by providing a `search` configuration in the agent config:

```python
from agent.agent_factory import get_agent_by_config

# Create an agent with custom EnhancedSearchTools configuration
agent = get_agent_by_config(
    agent_type="task_planner",
    model_id="alibaba:qwen-max",
    user_id="user123",
    session_id="session456",
    debug_mode=True,
    config={
        "search": {
            "engine": "google",  # or "baidu"
            "maxResults": 5,
            "language": "en",
            "contentMaxLength": 8000
        }
    }
)
```

### Factory Function

You can also create an `EnhancedSearchTools` instance directly using the factory function:

```python
from agent.tools.enhanced_search import get_enhanced_search_tool

# Create an EnhancedSearchTools instance
enhanced_search_tool = get_enhanced_search_tool(
    search_engine="google",
    max_results=3,
    language="en",
    content_max_length=6000
)
```

## Other Tools

- **PlanTool**: Used for creating and managing execution plans for complex tasks
- **TaskManagerTool**: Used for tracking task status and progress
- **ValidationAgentTool**: Used for validating task progress and determining next steps

## Available Tools

### PlanTool

The `PlanTool` is a tool for creating and executing plans using a provided agent instance. It leverages the agent's capabilities to generate and execute multi-step plans.

#### Features

- Create a plan for a given task
- Execute individual steps of a plan
- Execute an entire plan sequentially
- Track plan execution status
- Reset plans

#### Usage

```python
from agent.tools import PlanTool
from agent.agent_factory import get_agent_by_config

# Create an agent
agent = get_agent_by_config(
    agent_type="agentic_rag",
    model_id="alibaba:qwen-max",
    debug_mode=True
)

# Create the PlanTool with the agent
plan_tool = PlanTool(
    agent=agent,
    max_steps=5,
    auto_execute=False
)

# Create a plan
plan_result = plan_tool.create_plan("Research and summarize the latest advancements in quantum computing")
print(plan_result)

# Execute a specific step
step_result = plan_tool.execute_step(1)
print(step_result)

# Get plan status
status_result = plan_tool.get_plan_status()
print(status_result)

# Execute the entire plan
plan_execution_result = plan_tool.execute_plan()
print(plan_execution_result)

# Reset the plan
reset_result = plan_tool.reset_plan()
print(reset_result)
```

#### Parameters

- `agent`: The agent instance to use for plan creation and execution
- `max_steps`: Maximum number of steps allowed in a plan (default: 10)
- `auto_execute`: Whether to automatically execute the plan after creation (default: False)

#### Methods

- `create_plan(task: str) -> str`: Create a plan for the given task
- `execute_step(step_index: int) -> str`: Execute a specific step in the current plan
- `execute_plan() -> str`: Execute all steps in the current plan sequentially
- `get_plan_status() -> str`: Get the current status of the plan
- `reset_plan() -> str`: Reset the current plan

#### Return Format

All methods return a JSON string with the operation result. For example:

```json
{
  "success": true,
  "plan": [
    {
      "step": 1,
      "description": "Research current quantum computing technologies",
      "status": "pending"
    },
    {
      "step": 2,
      "description": "Identify key advancements in the last year",
      "status": "pending"
    }
  ]
}
```

### EnhancedSearchTools

The `EnhancedSearchTools` combines Google search with automatic web crawling to provide comprehensive search results with detailed content.

#### Features

- Performs Google search to find relevant results
- Automatically crawls each search result to extract detailed content
- Returns structured data including title, URL, description, and content
- Supports content filtering using BM25 algorithm to extract relevant content
- Configurable parameters for search results, language, and content length

#### Usage

```python
from agent.tools.enhanced_search import EnhancedSearchTools

# Create an instance of EnhancedSearchTools
enhanced_search = EnhancedSearchTools(
    max_results=3,  # Number of search results to return
    language="en",  # Language for search results
    content_max_length=6000  # Maximum length of crawled content
)

# Search and crawl
results = enhanced_search.enhanced_search(
    query="Python programming language",
    auto_crawl=True  # Set to False to get only search results without content
)

# Parse the results
import json
results_dict = json.loads(results)

# Access the results
for result in results_dict.get('results', []):
    print(f"Title: {result.get('title')}")
    print(f"URL: {result.get('url')}")
    print(f"Description: {result.get('description')}")
    print(f"Content: {result.get('content')[:200]}...")  # Preview of content
```

#### Configuration

The `EnhancedSearchTools` can be configured with the following parameters:

- `max_results`: Maximum number of search results to return (default: 3)
- `language`: Language for search results (default: "en")
- `content_max_length`: Maximum length of crawled content (default: 6000)
- `headers`: Custom headers for Google search requests
- `proxy`: Proxy settings for requests
- `timeout`: Timeout for requests (default: 10 seconds)

#### Integration with Agent Factory

To use the `EnhancedSearchTools` in your agent, update the `tools` configuration:

```python
tools_config = {
    'knowledge': True,
    'memory': True,
    'enhancedSearch': True,  # Enable the enhanced search tool
    'newspaper': True
}
```

### Crawl4aiTools

Custom implementation of the Crawl4ai web crawler tool.

#### Features

- Advanced web crawling with content filtering
- Support for BM25 and pruning content filtering strategies
- Configurable browser settings
- Markdown generation for crawled content

#### Usage

```python
from agent.tools.crawl4ai import Crawl4aiTools

# Create an instance of Crawl4aiTools
crawler = Crawl4aiTools(max_length=6000)

# Crawl a website
content = crawler.web_crawler(
    url="https://example.com",
    user_query="Example information"  # Optional query for content filtering
)
```

### SafeCrawl4aiTools

A safe implementation of Crawl4aiTools that avoids the asyncio.run() issue by using multiprocessing to completely isolate the asyncio operations.

#### Problem

The original `Crawl4aiTools` from the agno framework uses `asyncio.run()` internally to execute web crawling operations. This causes the error:

```
asyncio.run() cannot be called from a running event loop
```

This happens because:
1. The agent itself is already running in an asyncio event loop
2. The tool is trying to create a new event loop with `asyncio.run()` inside the existing one

#### Solution

The `SafeCrawl4aiTools` class provides a drop-in replacement for the original `Crawl4aiTools` that:

1. Uses multiprocessing to completely isolate the asyncio operations
2. Runs the crawler in a separate process with its own Python interpreter
3. Safely uses asyncio.run() in the isolated process

#### Usage

```python
from agent.tools.safe_crawl4ai import SafeCrawl4aiTools

# Create an instance of the tool
safe_crawl_tool = SafeCrawl4aiTools()

# Use it in your agent
agent = Agent(
    # ...
    tools=[safe_crawl_tool],
    # ...
)
```

#### Implementation Details

The key difference is in how we handle the asynchronous execution:

1. Original implementation:
   ```python
   # This fails in a running event loop
   return asyncio.run(self._async_web_crawler(url, max_length))
   ```

2. Our safe implementation:
   ```python
   # Use multiprocessing to completely isolate the asyncio operations
   with multiprocessing.Pool(1) as pool:
       # Run the crawler in a separate process
       result = pool.apply(self._process_crawler, (url, max_length))
       return result
   ```

This approach ensures complete isolation of the asyncio operations, preventing any conflicts with the existing event loop. Multiprocessing creates a separate Python interpreter process, which is more robust than threading for asyncio isolation. 
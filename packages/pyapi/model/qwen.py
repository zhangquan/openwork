import os
from typing import List, Optional, Dict, Any
from agno.models.openai import OpenAILike
from openai.types.chat.chat_completion_chunk import (
        ChatCompletionChunk,
        ChoiceDelta,
        ChoiceDeltaToolCall,
    )
import logging

class Qwen(OpenAILike):
    """Qwen model implementation that inherits from OpenAILike."""
    
    def __post_init__(self):
        super().__post_init__()
        self.name = "qwen"
        self.provider = "alibaba"
        self.api_key = os.getenv("QWEN_API_KEY")
        self.base_url = "https://dashscope.aliyuncs.com/compatible-mode/v1"
            
    def _find_previous_valid_call(self, tool_calls_data: List[ChoiceDeltaToolCall], current_index: int) -> Optional[ChoiceDeltaToolCall]:
        """Find the previous valid tool call with non-None index.
        
        Args:
            tool_calls_data: List of tool calls to search through
            current_index: Current index to search backwards from
            
        Returns:
            Previous valid tool call or None if not found
        """
        for i in range(current_index - 1, -1, -1):
            if tool_calls_data[i].index is not None:
                return tool_calls_data[i]
        return None

    def _fix_none_indices(self, tool_calls_data: List[ChoiceDeltaToolCall]) -> List[ChoiceDeltaToolCall]:
        """Fix tool calls with None indices by inheriting from previous valid calls.
        
        Args:
            tool_calls_data: List of tool calls to fix
            
        Returns:
            Fixed tool calls list
        """
        for i, call in enumerate(tool_calls_data):
            if call.index is None and call.id is None:
                prev_call = self._find_previous_valid_call(tool_calls_data, i)
                if prev_call:
                    call.index = prev_call.index
                    if not call.id:
                        call.id = prev_call.id
                else:
                    logging.warning("No previous valid call found to fix None index")
        
        return tool_calls_data

    def build_tool_calls(self, tool_calls_data: List[ChoiceDeltaToolCall]) -> List[Dict[str, Any]]:
        """Build tool calls from tool call data.
        
        Args:
            tool_calls_data: The tool call data to build from.
            
        Returns:
            List of dictionaries containing the built tool calls
        """
        # First fix any None indices
        fixed_calls = self._fix_none_indices(tool_calls_data)
        
        # Build the tool calls
        return self._build_tool_calls(fixed_calls)

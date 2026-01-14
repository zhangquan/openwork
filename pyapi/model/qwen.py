import os
from typing import List, Optional, Dict, Any
from agno.models.openai import OpenAILike
from openai.types.chat.chat_completion_chunk import (
        ChatCompletionChunk,
        ChoiceDelta,
        ChoiceDeltaToolCall,
    )
import logging
from agno.models.message import Message
from agno.models.response import ModelResponse
try:
    from openai.types.chat.chat_completion import ChatCompletion
    from openai.types.chat.chat_completion_chunk import (
        ChatCompletionChunk,
        ChoiceDelta,
        ChoiceDeltaToolCall,
    )
    from openai.types.chat.parsed_chat_completion import ParsedChatCompletion
  
except ModuleNotFoundError:
    raise ImportError("`openai` not installed. Please install using `pip install openai`")
from typing import Any, Dict, Iterator, List, Optional, Union
from agno.utils.log import logger

class Qwen(OpenAILike):
    """Qwen model implementation that inherits from OpenAILike."""
    
    def __post_init__(self):
      
        self.name = "qwen"
        self.provider = "alibaba"
        self.api_key = os.getenv("QWEN_API_KEY")
        self.base_url = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    
    # def _prepare_chat_completion_request(self, *args, **kwargs) -> Dict[str, Any]:
    #     """Override to handle response_format for Qwen.
        
    #     Qwen only supports response_format={"type": "json_object"} and doesn't support
    #     json_schema format.
    #     """
    #     request = super()._prepare_chat_completion_request(*args, **kwargs)
        
    #     # If response_format is specified with json_schema, convert it to json_object
    #     if "response_format" in request:
    #         # Only support json_object type
    #         request["response_format"] = {"type": "json_object"}
        
    #     return request
            
    # def _find_previous_valid_call(self, tool_calls_data: List[ChoiceDeltaToolCall], current_index: int) -> Optional[ChoiceDeltaToolCall]:
    #     """Find the previous valid tool call with non-None index.
        
    #     Args:
    #         tool_calls_data: List of tool calls to search through
    #         current_index: Current index to search backwards from
            
    #     Returns:
    #         Previous valid tool call or None if not found
    #     """
    #     for i in range(current_index - 1, -1, -1):
    #         if tool_calls_data[i].index is not None:
    #             return tool_calls_data[i]
    #     return None

    # def _fix_none_indices(self, tool_calls_data: List[ChoiceDeltaToolCall]) -> List[ChoiceDeltaToolCall]:
    #     """Fix tool calls with None indices by inheriting from previous valid calls.
        
    #     Args:
    #         tool_calls_data: List of tool calls to fix
            
    #     Returns:
    #         Fixed tool calls list
    #     """
    #     for i, call in enumerate(tool_calls_data):
    #         if call.index is None and call.id is None:
    #             prev_call = self._find_previous_valid_call(tool_calls_data, i)
    #             if prev_call:
    #                 call.index = prev_call.index
    #                 if not call.id:
    #                     call.id = prev_call.id
    #             else:
    #                 logging.warning("No previous valid call found to fix None index")
        
    #     return tool_calls_data

    # def build_tool_calls(self, tool_calls_data: List[ChoiceDeltaToolCall]) -> List[Dict[str, Any]]:
    #     """Build tool calls from tool call data.
        
    #     Args:
    #         tool_calls_data: The tool call data to build from.
            
    #     Returns:
    #         List of dictionaries containing the built tool calls
    #     """
    #     # First fix any None indices
    #     fixed_calls = self._fix_none_indices(tool_calls_data)
        
    #     # Build the tool calls
    #     return self._build_tool_calls(fixed_calls)
    ####
    # def invoke(self, messages: List[Message]) -> Union[ChatCompletion, ParsedChatCompletion]:
    #     """
    #     Send a chat completion request to the OpenAI API.

    #     Args:
    #         messages (List[Message]): A list of messages to send to the model.

    #     Returns:
    #         ChatCompletion: The chat completion response from the API.
    #     """
    #     if self.response_format is not None and self.structured_outputs:
    #        self.response_format = {"type": "json_object"}

    #     return self.get_client().chat.completions.create(
    #         model=self.id,
    #         messages=[self._format_message(m) for m in messages],  # type: ignore
    #         **self.request_kwargs,
    #     )

    # async def ainvoke(self, messages: List[Message]) -> Union[ChatCompletion, ParsedChatCompletion]:
    #     """
    #     Sends an asynchronous chat completion request to the OpenAI API.

    #     Args:
    #         messages (List[Message]): A list of messages to send to the model.

    #     Returns:
    #         ChatCompletion: The chat completion response from the API.
    #     """
    #     if self.response_format is not None and self.structured_outputs:
    #        self.response_format = {"type": "json_object"}

    #     return await self.get_async_client().chat.completions.create(
    #         model=self.id,
    #         messages=[self._format_message(m) for m in messages],  # type: ignore
    #         **self.request_kwargs,
    #     )

    # def invoke_stream(self, messages: List[Message]) -> Iterator[ChatCompletionChunk]:
    #     """
    #     Send a streaming chat completion request to the OpenAI API.

    #     Args:
    #         messages (List[Message]): A list of messages to send to the model.

    #     Returns:
    #         Iterator[ChatCompletionChunk]: An iterator of chat completion chunks.
    #     """
    #     yield from self.get_client().chat.completions.create(
    #         model=self.id,
    #         messages=[self._format_message(m) for m in messages],  # type: ignore
    #         stream=True,
    #         stream_options={"include_usage": True},
    #         **self.request_kwargs,
    #     )  # type: ignore

    # async def ainvoke_stream(self, messages: List[Message]) -> Any:
    #     """
    #     Sends an asynchronous streaming chat completion request to the OpenAI API.

    #     Args:
    #         messages (List[Message]): A list of messages to send to the model.

    #     Returns:
    #         Any: An asynchronous iterator of chat completion chunks.
    #     """
    #     async_stream = await self.get_async_client().chat.completions.create(
    #         model=self.id,
    #         messages=[self._format_message(m) for m in messages],  # type: ignore
    #         stream=True,
    #         stream_options={"include_usage": True},
    #         **self.request_kwargs,
    #     )
    #     async for chunk in async_stream:  # type: ignore
    #         yield chunk

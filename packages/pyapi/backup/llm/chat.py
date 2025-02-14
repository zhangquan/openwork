from typing import List, Dict, Any, Optional
from ollama import Client
import json

class OllamaChat:
    def __init__(self, base_url: str = "http://localhost:11434"):
        self.client = Client(host=base_url)
        
    def chat(self, 
             messages: List[Dict[str, str]], 
             model: str = "llama2",
             temperature: float = 0.7,
             top_p: float = 0.9,
             stream: bool = False) -> Dict[str, Any]:
        """
        Send a chat request to Ollama API using the official SDK
        
        Args:
            messages: List of message dictionaries with 'role' and 'content'
            model: Name of the model to use
            temperature: Sampling temperature
            top_p: Top-p sampling parameter
            stream: Whether to stream the response
            
        Returns:
            Response from Ollama API
        """
        try:
            response = self.client.chat(
                model=model,
                messages=messages,
                stream=stream,
                options={
                    "temperature": temperature,
                    "top_p": top_p
                }
            )
            
            if stream:
                # Handle streaming response
                for chunk in response:
                    if "message" in chunk:
                        yield {
                            "choices": [{
                                "delta": {
                                    "content": chunk["message"]["content"]
                                }
                            }]
                        }
            else:
                # Handle normal response
                return {
                    "message": response["message"]["content"],
                    "status": "success"
                }
                
        except Exception as e:
            error_response = {
                "error": str(e),
                "status": "error"
            }
            if stream:
                yield error_response
            else:
                return error_response
            
    def list_models(self) -> Dict[str, Any]:
        """List all available models"""
        try:
            models = self.client.list()
            return {
                "models": models,
                "status": "success"
            }
        except Exception as e:
            return {
                "error": str(e),
                "status": "error"
            }

# RPC Service registration
def register_ollama_chat_service(rpc_server):
    chat_service = OllamaChat()
    
    def ollama_chat(messages: List[Dict[str, str]], 
                   model: str = "llama2",
                   temperature: float = 0.7,
                   top_p: float = 0.9,
                   stream: bool = False) -> Dict[str, Any]:
        return chat_service.chat(messages, model, temperature, top_p, stream)
        
    def ollama_list_models() -> Dict[str, Any]:
        return chat_service.list_models()

    # Register methods with stream flag for streaming methods
    rpc_server.register_method("ollama_chat", ollama_chat, is_stream=True)
    rpc_server.register_method("ollama_list_models", ollama_list_models)

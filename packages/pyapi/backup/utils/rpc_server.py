import zmq
import json
from typing import Any, Dict, AsyncGenerator, Union, Callable
import traceback
import asyncio
import inspect
from concurrent.futures import ThreadPoolExecutor

class RPCServer:
    def __init__(self, port: int = 5555, max_workers: int = 10):
        self.port = port
        self.context = zmq.Context()
        self.socket = self.context.socket(zmq.ROUTER)
        self.methods: Dict[str, callable] = {}
        self.stream_methods: Dict[str, callable] = {}  # 专门用于存储流式方法
        self.executor = ThreadPoolExecutor(max_workers=max_workers)

    def register_method(self, name: str, method: callable, is_stream: bool = False):
        """注册RPC方法
        Args:
            name: 方法名
            method: 方法实现
            is_stream: 是否为流式方法
        """
        if is_stream:
            self.stream_methods[name] = method
        else:
            self.methods[name] = method

    async def handle_request(self, identity: bytes, method_name: str, params: list, request_id: str) -> Union[tuple[bytes, Dict], AsyncGenerator[tuple[bytes, Dict], None]]:
        """处理单个RPC请求"""
        # 检查是否为流式方法
        if method_name in self.stream_methods:
            method = self.stream_methods[method_name]
            try:
                if inspect.isasyncgenfunction(method):
                    # 如果是异步生成器函数
                    async for chunk in method(*params):
                        yield identity, {
                            "requestId": request_id,
                            "result": chunk,
                            "success": True,
                            "done": False
                        }
                    # 发送完成标记
                    yield identity, {
                        "requestId": request_id,
                        "result": None,
                        "success": True,
                        "done": True
                    }
                else:
                    # 如果是同步生成器函数
                    for chunk in method(*params):
                        yield identity, {
                            "requestId": request_id,
                            "result": chunk,
                            "success": True,
                            "done": False
                        }
                    yield identity, {
                        "requestId": request_id,
                        "result": None,
                        "success": True,
                        "done": True
                    }
                return
            except Exception as e:
                yield identity, {
                    "requestId": request_id,
                    "error": str(e),
                    "traceback": traceback.format_exc(),
                    "success": False,
                    "done": True
                }
                return

        # 非流式方法处理
        if method_name not in self.methods:
            return identity, {
                "requestId": request_id,
                "error": f"Method {method_name} not found",
                "success": False,
                "done": True
            }
        
        try:
            method = self.methods[method_name]
            if inspect.iscoroutinefunction(method):
                result = await method(*params)
            else:
                result = await asyncio.get_event_loop().run_in_executor(self.executor, method, *params)
            
            return identity, {
                "requestId": request_id,
                "result": result,
                "success": True,
                "done": True
            }
        except Exception as e:
            print(f"Error: {e}")
            return identity, {
                "requestId": request_id,
                "error": str(e),
                "traceback": traceback.format_exc(),
                "success": False,
                "done": True
            }

    async def process_request(self, identity: bytes, message: str):
        """处理单个客户端请求"""
        try:
            request = json.loads(message)
            method_name = request.get("method")
            params = request.get("params", [])
            request_id = request.get("requestId", "")
            print(f"rpc method_name: {method_name}")
            print(f"rpc params: {params}")
            
            result = self.handle_request(identity, method_name, params, request_id)
            if inspect.isasyncgen(result):
                async for identity, response in result:
                    await self.send_response(identity, response)
            else:
                identity, response = await result
                await self.send_response(identity, response)
        except Exception as e:
            response = {
                "requestId": request_id,
                "error": str(e),
                "traceback": traceback.format_exc(),
                "success": False,
                "done": True
            }
            print(f"Error: {response}")
            await self.send_response(identity, response)

    async def send_response(self, identity: bytes, response: Dict):
        """发送响应给特定客户端"""
        try:
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: self.socket.send_multipart([identity, json.dumps(response).encode()])
            )
        except Exception as e:
            print(f"Error sending response: {e}")

    async def start(self):
        """启动RPC服务器"""
        self.socket.bind(f"tcp://*:{self.port}")
        print(f"RPC Server started on port {self.port}")
        loop = asyncio.get_event_loop()

        while True:
            try:
                multipart_msg = await loop.run_in_executor(None, self.socket.recv_multipart)
                identity, message = multipart_msg[0], multipart_msg[1].decode()
                asyncio.create_task(self.process_request(identity, message))
            except Exception as e:
                print(f"Error in main loop: {e}")

    def stop(self):
        """停止RPC服务器"""
        self.executor.shutdown(wait=True)
        self.socket.close()
        self.context.term()

# 示例用法
if __name__ == "__main__":
    server = RPCServer()
    
    # 注册普通方法示例
    def echo(message: str) -> str:
        return f"Echo: {message}"
    
    # 注册异步方法示例
    async def async_echo(message: str) -> str:
        await asyncio.sleep(1)
        return f"Async Echo: {message}"
    
    # 注册流式方法示例
    async def stream_echo(message: str):
        for i in range(5):
            await asyncio.sleep(0.5)
            yield f"Stream {i}: {message}"
    
    server.register_method("echo", echo)
    server.register_method("async_echo", async_echo)
    server.register_method("stream_echo", stream_echo, is_stream=True)
    
    asyncio.run(server.start()) 
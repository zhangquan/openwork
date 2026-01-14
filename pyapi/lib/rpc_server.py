import zmq
import json
from typing import Any, Dict, AsyncGenerator, Union, Callable, TypeVar, Generic
import traceback
import asyncio
import inspect
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

T = TypeVar('T')

@dataclass
class RPCResponse:
    """RPC响应的标准格式"""
    requestId: str
    result: Any = None
    success: bool = True
    done: bool = True
    error: str = None

class StreamHandler(Generic[T]):
    """处理流式响应的辅助类"""
    def __init__(self, socket: zmq.Socket, identity: bytes, request_id: str):
        self.socket = socket
        self.identity = identity
        self.request_id = request_id
        self.is_complete = False

    def send_response(self, response: RPCResponse):
        """发送响应到客户端"""
        try:
            self.socket.send_multipart([
                self.identity,
                json.dumps(response.__dict__).encode()
            ])
        except Exception as e:
            print(f"Error sending response: {e}")
            print(traceback.format_exc())

    async def handle_stream(self, stream: Union[AsyncGenerator, Callable]):
        """处理流式生成器或异步函数"""
        try:
            if inspect.isasyncgen(stream):
                # 处理异步生成器
                async for chunk in stream:
                    if self.is_complete:
                        break
                    self.send_response(RPCResponse(
                        requestId=self.request_id,
                        result=chunk,
                        done=False
                    ))
            elif inspect.iscoroutine(stream):
                # 处理异步函数
                result = await stream
                self.send_response(RPCResponse(
                    requestId=self.request_id,
                    result=result
                ))
            elif inspect.isgenerator(stream):
                # 处理同步生成器
                for chunk in stream:
                    if self.is_complete:
                        break
                    self.send_response(RPCResponse(
                        requestId=self.request_id,
                        result=chunk,
                        done=False
                    ))
            else:
                # 处理普通返回值
                self.send_response(RPCResponse(
                    requestId=self.request_id,
                    result=stream
                ))

            # 发送完成标记（仅对生成器）
            if inspect.isasyncgen(stream) or inspect.isgenerator(stream):
                self.send_response(RPCResponse(
                    requestId=self.request_id,
                    result=None,
                    done=True
                ))

        except Exception as e:
            print(f"Stream error: {e}")
            print(traceback.format_exc())
            self.send_response(RPCResponse(
                requestId=self.request_id,
                success=False,
                error=str(e),
                done=True
            ))

    def complete(self):
        """标记流已完成"""
        self.is_complete = True

class RPCServer:
    def __init__(self, port: int = 5555, max_workers: int = 10):
        self.port = port
        self.context = zmq.Context()
        self.socket = self.context.socket(zmq.ROUTER)
        self.regular_methods: Dict[str, callable] = {}
        self.stream_methods: Dict[str, callable] = {}
        self.executor = ThreadPoolExecutor(max_workers=max_workers)
        self.active_streams: Dict[str, StreamHandler] = {}

    def rpc(self, path: str):
        """装饰器：注册普通RPC方法"""
        def decorator(func: callable):
            method_name = path.lstrip("/").replace("/", ".")
            self.regular_methods[method_name] = func
            return func
        return decorator

    def rpc_stream(self, path: str):
        """装饰器：注册流式RPC方法"""
        def decorator(func: callable):
            method_name = path.lstrip("/").replace("/", ".")
            self.stream_methods[method_name] = func
            return func
        return decorator

    async def handle_regular_call(self, identity: bytes, method_name: str, params: list, request_id: str):
        """处理普通RPC调用"""
        try:
            if method_name not in self.regular_methods:
                return RPCResponse(
                    requestId=request_id,
                    success=False,
                    error=f"Method {method_name} not found"
                )

            method = self.regular_methods[method_name]
            if inspect.iscoroutinefunction(method):
                result = await method(*params)
            else:
                result = await asyncio.get_event_loop().run_in_executor(
                    self.executor, method, *params
                )

            return RPCResponse(
                requestId=request_id,
                result=result
            )

        except Exception as e:
            print(f"Error in regular call: {e}")
            print(traceback.format_exc())
            return RPCResponse(
                requestId=request_id,
                success=False,
                error=str(e)
            )

    async def handle_stream_call(self, identity: bytes, method_name: str, params: list, request_id: str):
        """处理流式RPC调用"""
        try:
            if method_name not in self.stream_methods:
                return RPCResponse(
                    requestId=request_id,
                    success=False,
                    error=f"Stream method {method_name} not found"
                )

            method = self.stream_methods[method_name]
            stream_handler = StreamHandler(self.socket, identity, request_id)
            self.active_streams[request_id] = stream_handler

            try:
                result = method(*params)
                await stream_handler.handle_stream(result)
            finally:
                if request_id in self.active_streams:
                    del self.active_streams[request_id]

        except Exception as e:
            print(f"Error in stream call: {e}")
            print(traceback.format_exc())
            return RPCResponse(
                requestId=request_id,
                success=False,
                error=str(e)
            )

    async def process_request(self, identity: bytes, message: str):
        """处理RPC请求"""
        try:
            request = json.loads(message)
            method_name = request.get("method")
            params = request.get("params", [])
            request_id = request.get("requestId", "")

            if not method_name:
                response = RPCResponse(
                    requestId=request_id,
                    success=False,
                    error="Method name is required"
                )
            elif method_name in self.stream_methods:
                await self.handle_stream_call(identity, method_name, params, request_id)
                return  # 流式处理会直接发送响应
            else:
                response = await self.handle_regular_call(identity, method_name, params, request_id)

            # 发送响应
            self.socket.send_multipart([
                identity,
                json.dumps(response.__dict__).encode()
            ])

        except json.JSONDecodeError:
            response = RPCResponse(
                requestId="",
                success=False,
                error="Invalid JSON"
            )
            self.socket.send_multipart([
                identity,
                json.dumps(response.__dict__).encode()
            ])
        except Exception as e:
            print(f"Error processing request: {e}")
            print(traceback.format_exc())
            response = RPCResponse(
                requestId=request_id if 'request_id' in locals() else "",
                success=False,
                error=str(e)
            )
            self.socket.send_multipart([
                identity,
                json.dumps(response.__dict__).encode()
            ])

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
        # 停止所有活动的流
        for stream_handler in self.active_streams.values():
            stream_handler.complete()
        self.active_streams.clear()

        self.executor.shutdown(wait=True)
        self.socket.close()
        self.context.term()

# 示例用法
if __name__ == "__main__":
    server = RPCServer()
    
    # 注册普通方法示例
    @server.rpc("/echo")
    def echo(message: str) -> str:
        return f"Echo: {message}"
    
    # 注册异步方法示例
    @server.rpc("/async_echo")
    async def async_echo(message: str) -> str:
        await asyncio.sleep(1)
        return f"Async Echo: {message}"
    
    # 注册流式方法示例
    @server.rpc_stream("/stream_echo")
    async def stream_echo(message: str):
        for i in range(5):
            await asyncio.sleep(0.5)
            yield f"Stream {i}: {message}"
    
    asyncio.run(server.start()) 
import grpc
import json
from concurrent import futures
import asyncio
from typing import Dict, Any, AsyncGenerator, Callable, Union
import traceback
import inspect
from . import rpc_pb2
from . import rpc_pb2_grpc

class RPCError(Exception):
    pass

class RPCServicer(rpc_pb2_grpc.RPCServiceServicer):
    def __init__(self):
        self.methods: Dict[str, Callable] = {}

    def register(self, path: str, method: Callable, is_stream: bool = False):
        """Register a method"""
        self.methods[path] = method

    async def _handle_call(self, method: Callable, params: list) -> Any:
        """Handle method call"""
        if inspect.iscoroutinefunction(method):
            print(f"Calling params: {params}")
            return await method(*params)
        elif inspect.isasyncgenfunction(method):
            return method(*params)
        elif inspect.isgeneratorfunction(method):
            return (x for x in method(*params))
        else:
            return method(*params)

    async def Call(self, request, context):
        """Handle regular RPC call"""
        try:
            method = self.methods.get(request.method)
            if not method:
                print(f"Method not found: {request.method}")
                print(f"Available methods: {list(self.methods.keys())}")
                return rpc_pb2.Response(error=f"Method {request.method} not found")

            params = json.loads(request.data) if request.data else []
            result = await self._handle_call(method, params)
            
            return rpc_pb2.Response(
                data=json.dumps({"result": result}).encode()
            )
        except Exception as e:
            print(f"Error in Call: {str(e)}")
            return rpc_pb2.Response(error=str(e))

    async def Stream(self, request, context):
        """Handle streaming RPC call"""
        try:
            method = self.methods.get(request.method)
            if not method:
                print(f"Stream method not found: {request.method}")
                print(f"Available methods: {list(self.methods.keys())}")
                yield rpc_pb2.Response(error=f"Method {request.method} not found")
                return

            params = json.loads(request.data) if request.data else []
            result = await self._handle_call(method, params)

            async def process_stream():
                if inspect.isasyncgen(result):
                    async for item in result:
                        yield item
                elif inspect.isgenerator(result):
                    for item in result:
                        yield item
                else:
                    yield result

            async for item in process_stream():
                yield rpc_pb2.Response(
                    data=json.dumps(item).encode()
                )

        except Exception as e:
            yield rpc_pb2.Response(error=str(e))

class RPCServer:
    def __init__(self, port: int = 5555):
        self.port = port
        self.server = grpc.aio.server(
            futures.ThreadPoolExecutor(max_workers=10)
        )
        self.servicer = RPCServicer()
        rpc_pb2_grpc.add_RPCServiceServicer_to_server(self.servicer, self.server)

    def method(self, path: str, is_stream: bool = False):
        """Decorator for registering methods"""
        def decorator(func):
            print(f"Registering method: {path}")
            self.servicer.register(path, func, is_stream)
            return func
        return decorator

    async def serve(self):
        """Start the RPC server"""
        addr = f'[::]:{self.port}'
        self.server.add_insecure_port(addr)
        await self.server.start()
        print(f"gRPC Server started on {addr}")
        print(f"Registered methods: {list(self.servicer.methods.keys())}")
        await self.server.wait_for_termination()

    async def stop(self):
        """Stop the RPC server"""
        await self.server.stop(0)

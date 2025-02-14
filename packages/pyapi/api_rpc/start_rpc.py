from lib.rpc_server import RPCServer
from packages.pyapi.service.session_service import AgenticRagAPI
import os
import asyncio

# Initialize storage paths
current_dir = os.getcwd()
STORAGE_DIR = os.path.normpath(os.path.join(current_dir, "./storage"))
os.makedirs(STORAGE_DIR, exist_ok=True)

async def main():
    # Create RPC server and API instance
    server = RPCServer(port=5555)
    api = AgenticRagAPI()
    
    # Register RPC methods
    server.register_method("initialize_agent", api.initialize_agent)
    server.register_method("chat", api.chat, is_stream=True)
    server.register_method("add_document", api.add_document)
    server.register_method("clear_knowledge_base", api.clear_knowledge_base)
    server.register_method("list_sessions", api.list_sessions)
    server.register_method("rename_session", api.rename_session)
    
    # Start server
    print("Starting Agentic RAG RPC server...")
    await server.start()

if __name__ == "__main__":
    asyncio.run(main()) 
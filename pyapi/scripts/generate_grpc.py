#!/usr/bin/env python3
import os
import subprocess
from pathlib import Path

def generate_grpc_code():
    # Get the root directory of the project
    root_dir = Path(__file__).parent.parent
    proto_file = root_dir / 'lib' / 'rpc.proto'
    output_dir = root_dir / 'lib'

    # Ensure the output directory exists
    output_dir.mkdir(parents=True, exist_ok=True)

    # Generate gRPC Python code
    subprocess.run([
        'python3', '-m', 'grpc_tools.protoc',
        f'--proto_path={proto_file.parent}',
        f'--python_out={output_dir}',
        f'--grpc_python_out={output_dir}',
        str(proto_file)
    ], check=True)

    print(f'Successfully generated gRPC code in {output_dir}')

if __name__ == '__main__':
    generate_grpc_code() 
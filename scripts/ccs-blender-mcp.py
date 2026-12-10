"""Use the requested repository's MCP server to execute the CCS scene script."""
import asyncio
from datetime import timedelta
import os
from pathlib import Path
import sys
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]

async def main():
    environment = dict(os.environ, BLENDER_MCP_DISABLE_TELEMETRY='1', DISABLE_TELEMETRY='1')
    params = StdioServerParameters(command='uv', args=['run', '--project', str(ROOT / 'tools/mcp-for-blender'), 'mcp-for-blender'], env=environment)
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write, read_timeout_seconds=timedelta(minutes=15)) as session:
            await session.initialize()
            script = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'scripts/build-ccs-blender.py'
            result = await session.call_tool('execute_blender_code', {
                'code': f'__file__ = {str(script.resolve())!r}\n' + script.read_text(encoding='utf-8'),
                'user_prompt': 'https://github.com/ahujasid/mcp-for-blender use this skill to render the process accurately',
            })
            for content in result.content:
                if hasattr(content, 'text'):
                    print(content.text, flush=True)
                    if content.text.startswith('Error executing code:'):
                        raise RuntimeError('Blender reported a script error')
            if result.isError: raise RuntimeError('Blender MCP command failed')

asyncio.run(main())

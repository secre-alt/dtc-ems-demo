"""Start the requested MCP-for-Blender addon in the portable Blender session."""
import importlib.util
import os
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[1]
os.environ['BLENDER_MCP_DISABLE_TELEMETRY'] = '1'
spec = importlib.util.spec_from_file_location('ccs_blender_mcp', ROOT / 'tools/mcp-for-blender/addon.py')
addon = importlib.util.module_from_spec(spec)
spec.loader.exec_module(addon)
addon.register()
server = addon.BlenderMCPServer(host='127.0.0.1', port=9876)
server.start()
bpy.app.driver_namespace['ccs_mcp_server'] = server
print('CCS Blender MCP ready on localhost:9876', flush=True)

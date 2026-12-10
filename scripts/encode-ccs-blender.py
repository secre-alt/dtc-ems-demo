"""Encode a completed transparent Blender render for Remotion."""
from pathlib import Path
import json
import struct
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'out/blender'
assert json.loads((OUT / 'render-progress.json').read_text())['status'] == 'complete', 'Blender is still rendering'
frames = OUT / 'assembly-frames-smooth'
for index in range(432):
    header = (frames / f'{index:04d}.png').read_bytes()[:26]
    assert header[:8] == b'\x89PNG\r\n\x1a\n'
    assert struct.unpack('>II', header[16:24]) == (540, 960)
    assert header[25] == 6, 'RGBA frames are required'
subprocess.run([str(ROOT / 'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'),
    '-hide_banner', '-loglevel', 'error', '-framerate', '30', '-i', str(frames / '%04d.png'),
    '-frames:v', '432', '-c:v', 'libvpx-vp9', '-crf', '20', '-b:v', '0',
    '-pix_fmt', 'yuva420p', '-auto-alt-ref', '0', '-row-mt', '1', '-y',
    str(ROOT / 'public/assets/ccs/blender-process.webm')], check=True)
print('Verified and encoded 432 RGBA frames.')

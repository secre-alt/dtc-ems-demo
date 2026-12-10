"""Rebuild PromoDemoV2's licensed music and Earshot effects."""
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
cache = ROOT / 'out/promo2-audio'
cache.mkdir(parents=True, exist_ok=True)
source = cache / 'killing-time.mp3'
if not source.exists():
    subprocess.run(['curl.exe', '-L', '--fail', '--max-time', '180',
        'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Killing%20Time.mp3',
        '-o', str(source)], check=True)
destination = ROOT / 'public/assets/audio/promo2-earshot'
subprocess.run(['earshot', 'make', '--spec', str(ROOT / 'scripts/promo-v2-earshot.json'),
    '-o', str(destination), '--format', 'wav'], cwd=ROOT, check=True)
subprocess.run([str(ROOT / 'node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe'),
    '-hide_banner', '-loglevel', 'error', '-i', str(source), '-vn',
    '-af', 'loudnorm=I=-18:TP=-2:LRA=9', '-ar', '48000', '-c:a', 'libmp3lame',
    '-b:a', '192k', '-map_metadata', '-1', '-y', str(destination / 'music.mp3')], check=True)
print('Promo V2 music normalized to -18 LUFS; Earshot effects rebuilt.')

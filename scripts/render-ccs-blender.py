"""Render the actual Blender intro, yielding between frames to keep MCP responsive."""
import json
from pathlib import Path
import time
import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'out/blender'
FRAMES = OUT / 'assembly-frames-smooth'
FRAMES.mkdir(exist_ok=True)
scene = bpy.context.scene
assert scene.name.startswith('CCS Reference Assembly')
old_state = bpy.app.driver_namespace.get('ccs_render_state')
if old_state: old_state['frame'] = old_state['total'] + 1
scene.render.engine = 'BLENDER_EEVEE_NEXT'
scene.render.resolution_x = 540; scene.render.resolution_y = 960; scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'
if hasattr(scene.eevee, 'taa_render_samples'): scene.eevee.taa_render_samples = 16
scene.frame_start = 379
scene.frame_end = 810
scene.frame_set(379)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'ccs-reference-assembly.blend'))
state = {'frame': 379, 'first': 379, 'total': 810, 'started': time.time()}
state['status'] = 'rendering'
(OUT / 'render-progress.json').write_text(json.dumps(state))
def render_next():
    try:
        frame = state['frame']
        if frame > state['total']:
            state['status'] = 'complete'
            (OUT / 'render-progress.json').write_text(json.dumps(state))
            return None
        target = FRAMES / f'{frame - state["first"]:04d}.png'
        if not target.exists():
            scene.frame_set(frame); scene.render.filepath = str(target)
            bpy.ops.render.render(write_still=True)
        state['frame'] += 1; state['status'] = 'rendering'
        (OUT / 'render-progress.json').write_text(json.dumps(state))
        return 0.01
    except Exception as error:
        state['status'] = 'error'; state['error'] = str(error)
        (OUT / 'render-progress.json').write_text(json.dumps(state))
        return None
bpy.app.timers.register(render_next, first_interval=0.2)
bpy.app.driver_namespace['ccs_render_state'] = state
print('Started 432-frame Blender assembly render at 540x960 / 30 fps.')

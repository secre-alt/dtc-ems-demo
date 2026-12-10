"""Keep the original blueprint and render only the aligned gold assembly."""
from pathlib import Path
import math
import bpy

ROOT = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
assert scene.name.startswith('CCS Reference Assembly')
scene.render.film_transparent = True
for obj in scene.objects:
    if obj.name.startswith(('Blueprint plate', 'Drafting grid', 'Construction dimensions')) or obj.type == 'FONT':
        obj.hide_render = True
root = next(o for o in scene.objects if o.name.startswith('CCS assembly control'))
root.animation_data_clear()
root.location = (0, 0.3, 0)
for frame, angles in [(0, (0, 0, 0)), (516, (0, 0, 0)), (720, (5, -14, -1)), (765, (7, -20, -2)), (810, (0, 0, 0))]:
    root.rotation_euler = tuple(math.radians(v) for v in angles)
    root.keyframe_insert('rotation_euler', frame=frame)
for obj in scene.objects:
    if obj.type != 'MESH' or obj.name.startswith('Blueprint plate'):
        continue
    for material in obj.data.materials:
        # Sorted blending avoids the noisy stochastic pixels during casting.
        material.surface_render_method = 'BLENDED'
        material.use_transparency_overlap = False
scene.render.image_settings.color_mode = 'RGBA'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'out/blender/ccs-reference-assembly.blend'))
print('Aligned transparent assembly, smooth material blending and eased camera return configured.')

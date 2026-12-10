"""Build a real beveled, animated CCS casting through MCP-for-Blender."""
import json
import math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'out/blender'
OUT.mkdir(parents=True, exist_ok=True)
# This is a dedicated scene; existing open Blender scenes are preserved.
scene = bpy.data.scenes.new('CCS Reference Assembly')
bpy.context.window.scene = scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.use_denoising = True
scene.render.resolution_x = 540
scene.render.resolution_y = 960
scene.render.resolution_percentage = 100
scene.render.fps = 30
scene.frame_start = 1
scene.frame_end = 840
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.film_transparent = False
scene.view_settings.view_transform = 'AgX'
world = bpy.data.worlds.new('CCS Studio'); scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.11, 0.15, 0.23, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.45
root = bpy.data.objects.new('CCS assembly control', None); scene.collection.objects.link(root)
root.location.y = 0.3

def frame(f):
    authored = [0, 190, 202, 262, 292, 600]
    real = [0, 480, 516, 660, 780, 1242]
    return int(round(np.interp(f, authored, real)))

def simplify(points, tolerance=1.3):
    if len(points) < 3:
        return points
    p = np.asarray(points, dtype=float)
    v = p[-1] - p[0]
    t = np.clip(((p - p[0]) @ v) / max(v @ v, 1), 0, 1)
    distance = np.linalg.norm(p - p[0] - t[:, None] * v, axis=1)
    i = int(distance.argmax())
    return simplify(points[:i + 1], tolerance)[:-1] + simplify(points[i:], tolerance) if distance[i] > tolerance else [points[0], points[-1]]

def contours(path):
    image = bpy.data.images.load(str(path), check_existing=True)
    w, h = image.size
    rgba = np.empty(w * h * 4, dtype=np.float32); image.pixels.foreach_get(rgba)
    alpha = rgba.reshape(h, w, 4)[:, :, 3] > 0.5
    edges = {}
    def edge(a, b):
        edges.setdefault(a, []).append(b)
    for y, x in np.argwhere(alpha):
        x, y = int(x), int(y)
        if y == 0 or not alpha[y - 1, x]: edge((x, y), (x + 1, y))
        if x == w - 1 or not alpha[y, x + 1]: edge((x + 1, y), (x + 1, y + 1))
        if y == h - 1 or not alpha[y + 1, x]: edge((x + 1, y + 1), (x, y + 1))
        if x == 0 or not alpha[y, x - 1]: edge((x, y + 1), (x, y))
    loops = []
    while edges:
        start = next(iter(edges)); at = start; previous = None; points = []
        while at in edges:
            points.append(at)
            choices = edges[at]
            if previous is None:
                target = choices[0]
            else:
                vx, vy = at[0] - previous[0], at[1] - previous[1]
                target = max(choices, key=lambda p: math.atan2(vx * (p[1] - at[1]) - vy * (p[0] - at[0]), vx * (p[0] - at[0]) + vy * (p[1] - at[1])))
            choices.remove(target)
            if not choices: del edges[at]
            previous, at = at, target
            if at == start: break
        if at != start or len(points) < 12: continue
        points.append(start)
        area = abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:]))) / 2
        if area > 12: loops.append(simplify(points))
    return loops

gold_image = bpy.data.images.load(str(ROOT / 'public/assets/ccs/gold.png'), check_existing=True)
parts = [(0, 'Shield rim', 150, 176, 178, 0), (1, 'Shield field', 150, 176, 178, -0.025),
         (2, 'Figure backing', 150, 176, None, -0.04), (5, 'Heading backing', 150, 176, None, -0.04),
         (6, 'Ribbon', 190, 218, 206, 0.035), (5, 'College heading', 178, 202, 190, 0.065),
         (2, 'Figure', 202, 222, 212, 0.075), (3, 'CCS monogram', 222, 248, 236, 0.1),
         (4, 'Technology backing', 222, 248, None, 0.08), (4, 'Technology relief', 244, 262, 250, 0.15)]
for index, name, start, end, detail, elevation in parts:
    curve = bpy.data.curves.new(name, 'CURVE'); curve.dimensions = '2D'; curve.fill_mode = 'BOTH'
    curve.resolution_u = 2; curve.extrude = 0.065; curve.bevel_depth = 0
    for points in contours(ROOT / f'public/assets/ccs/fill_{index}.png'):
        spline = curve.splines.new('POLY'); spline.points.add(len(points) - 2)
        for vertex, (x, y) in zip(spline.points, points[:-1]): vertex.co = ((x - 450) / 100, (y - 415) / 100, 0, 1)
        spline.use_cyclic_u = True
    obj = bpy.data.objects.new(name, curve); scene.collection.objects.link(obj); obj.parent = root; obj.location.z = elevation
    material = bpy.data.materials.new(name + ' polished gold'); material.use_nodes = True
    nodes = material.node_tree.nodes; links = material.node_tree.links; nodes.clear()
    output = nodes.new('ShaderNodeOutputMaterial'); bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Metallic'].default_value = 0.78; bsdf.inputs['Roughness'].default_value = 0.29
    coord = nodes.new('ShaderNodeTexCoord'); coord.object = root
    mapping = nodes.new('ShaderNodeVectorMath'); mapping.operation = 'MULTIPLY_ADD'
    mapping.inputs[1].default_value = (1 / 9, 1 / 8.3, 1); mapping.inputs[2].default_value = (0.5, 0.5, 0)
    links.new(coord.outputs['Object'], mapping.inputs[0])
    texture = nodes.new('ShaderNodeTexImage'); texture.image = gold_image; links.new(mapping.outputs[0], texture.inputs[0])
    mix = nodes.new('ShaderNodeMixRGB'); mix.inputs[1].default_value = (0.62, 0.28, 0.03, 1)
    mix.inputs[0].default_value = 0
    tint = nodes.new('ShaderNodeVectorMath'); tint.operation = 'MULTIPLY'; tint.inputs[1].default_value = (0.95, 0.72, 0.4)
    links.new(texture.outputs['Color'], tint.inputs[0]); links.new(tint.outputs[0], mix.inputs[2]); links.new(mix.outputs[0], bsdf.inputs['Base Color'])
    bump = nodes.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = 0.018
    bump.inputs['Strength'].default_value = 0
    links.new(texture.outputs['Color'], bump.inputs['Height']); links.new(bump.outputs[0], bsdf.inputs['Normal'])
    for f, value in ([(detail, 0), (max(end, detail + 16), 0.8)] if detail is not None else []):
        mix.inputs[0].default_value = value; mix.inputs[0].keyframe_insert('default_value', frame=frame(f))
        bump.inputs['Strength'].default_value = value * 0.35; bump.inputs['Strength'].keyframe_insert('default_value', frame=frame(f))
    transparent = nodes.new('ShaderNodeBsdfTransparent'); fade = nodes.new('ShaderNodeMixShader')
    links.new(transparent.outputs[0], fade.inputs[1]); links.new(bsdf.outputs[0], fade.inputs[2]); links.new(fade.outputs[0], output.inputs[0])
    for f, value in [(start, 0), (end, 1)]:
        fade.inputs[0].default_value = value; fade.inputs[0].keyframe_insert('default_value', frame=frame(f))
        obj.scale.z = max(0.02, value); obj.keyframe_insert('scale', frame=frame(f))
    obj.data.materials.append(material)
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True); bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target='MESH')
    bevel = obj.modifiers.new('Clamped machined edges', 'BEVEL'); bevel.width = 0.008; bevel.segments = 3; bevel.use_clamp_overlap = True
    bevel.limit_method = 'ANGLE'; bevel.angle_limit = 0.35

# Thin glowing curves remain until their corresponding casting is complete.
trace_material = bpy.data.materials.new('Blueprint gold pen'); trace_material.diffuse_color = (1, 0.65, 0.16, 1)
trace_material.use_nodes = True
shader = trace_material.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value = (1, 0.65, 0.16, 1)
shader.inputs['Emission Color'].default_value = (1, 0.5, 0.07, 1); shader.inputs['Emission Strength'].default_value = 1.2
paths = json.loads((ROOT / 'src/config/ccs-trace.json').read_text())
lengths = [sum(math.dist(a, b) for a, b in zip(p, p[1:])) for p in paths]
elapsed = 0
for i, points in enumerate(paths):
    curve = bpy.data.curves.new(f'Laser stroke {i}', 'CURVE'); curve.dimensions = '3D'; curve.bevel_depth = 0.009; curve.bevel_resolution = 2
    spline = curve.splines.new('POLY'); spline.points.add(len(points) - 1)
    for vertex, (x, y) in zip(spline.points, points): vertex.co = ((x - 450) / 100, (415 - y) / 100, 0.01, 1)
    obj = bpy.data.objects.new(curve.name, curve); scene.collection.objects.link(obj); obj.parent = root; curve.materials.append(trace_material)
    for t, value in [(elapsed, 0), (elapsed + lengths[i], 1)]:
        curve.bevel_factor_end = value; curve.keyframe_insert('bevel_factor_end', frame=max(1, round(t / sum(lengths) * 480)))
    end = [176, 222, 248, 248, 248, 218, 218, 218][i]
    obj.hide_render = False; obj.keyframe_insert('hide_render', frame=frame(end) - 1)
    obj.hide_render = True; obj.keyframe_insert('hide_render', frame=frame(end))
    elapsed += lengths[i]

for f, angles in [(0, (0, 0, 0)), (178, (0, 0, 0)), (248, (5, -14, -1)), (292, (7, -24, -2))]:
    root.rotation_euler = tuple(math.radians(v) for v in angles); root.keyframe_insert('rotation_euler', frame=frame(f))

def light(name, location, power, size):
    data = bpy.data.lights.new(name, 'AREA'); data.energy = power; data.shape = 'DISK'; data.size = size
    obj = bpy.data.objects.new(name, data); scene.collection.objects.link(obj); obj.location = location
    obj.rotation_euler = (Vector((0, 0, 0)) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    return obj
light('Softbox key', (-4, 5, 9), 1600, 7).data.color = (1, 0.82, 0.5)
light('Gold edge light', (5, 1, 6), 1100, 5).data.color = (1, 0.9, 0.7)
light('Top strip', (0, 7, 3), 700, 4)
camera_data = bpy.data.cameras.new('Blueprint camera'); camera_data.type = 'ORTHO'; camera_data.ortho_scale = 19.2
camera = bpy.data.objects.new('Blueprint camera', camera_data); scene.collection.objects.link(camera); camera.location = (0, 0, 25); scene.camera = camera

# A fixed blueprint plate makes the depth and moving shadows visible.
bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, -2.5))
plate = bpy.context.object; plate.name = 'Blueprint plate'; plate.scale = (5.4, 9.6, 1)
paper = bpy.data.materials.new('Blueprint blue'); paper.use_nodes = True
paper.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.002, 0.008, 0.025, 1)
paper.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9; plate.data.materials.append(paper)
grid_mat = bpy.data.materials.new('Drafting grid'); grid_mat.diffuse_color = (0.01, 0.035, 0.075, 1)
grid = bpy.data.curves.new('Drafting grid', 'CURVE'); grid.dimensions = '3D'; grid.bevel_depth = 0.003
for vertical in [True, False]:
    for v in np.arange(-10, 10.01, 0.4):
        points = [(v, -10, -2.493), (v, 10, -2.493)] if vertical else [(-6, v, -2.493), (6, v, -2.493)]
        spline = grid.splines.new('POLY'); spline.points.add(1)
        for p, co in zip(spline.points, points): p.co = (*co, 1)
grid_obj = bpy.data.objects.new('Drafting grid', grid); scene.collection.objects.link(grid_obj); grid.materials.append(grid_mat)
scene.frame_set(720)
assert len([o for o in scene.objects if o.type == 'MESH']) == len(parts) + 1
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / 'ccs-reference-assembly.blend'))
scene.render.filepath = str(OUT / 'assembly-preview.png')
bpy.ops.render.render(write_still=True)
print('CCS 3D assembly saved and preview rendered:', OUT)

# CCS logo assembly in Blender

The gold assembly is rendered geometry: extruded logo sections, clamped mesh
bevels, animated relief materials, area lights, and a slow physical tilt. Remotion
keeps the editable laser opening and Christmas ending.

The integration is [MCP for Blender](https://github.com/ahujasid/mcp-for-blender),
checked out locally at commit `7bb410676253997ff174edc08a460f7e49baeeea`.
Its checkout, Python environment, and portable Blender live in ignored folders.

Outputs:

- `out/blender/ccs-reference-assembly.blend`: editable scene.
- `public/assets/ccs/blender-process.webm`: 432 transparent frames at 540 × 960, 30 fps.
- `out/CcsLogoReveal-smooth.mp4`: complete composition with audio and ending.

To rebuild, start portable Blender with `scripts/blender-mcp-start.py`, then run:

```powershell
uv run --offline --project tools/mcp-for-blender python scripts/ccs-blender-mcp.py
uv run --offline --project tools/mcp-for-blender python scripts/ccs-blender-mcp.py scripts/smooth-ccs-blender.py
uv run --offline --project tools/mcp-for-blender python scripts/ccs-blender-mcp.py scripts/render-ccs-blender.py
```

The first command builds the scene and renders a still. The second aligns the
assembly with the original intro, removes its duplicate background, and enables
smooth alpha blending. The third schedules the
assembly render and writes progress to `out/blender/render-progress.json`.
Existing frames in `out/blender/assembly-frames-smooth` are reused; use a new output
folder when changing the scene.
The add-on binds to localhost; telemetry is disabled by the launch scripts.

After all 432 frames exist, run `uv run --offline --project tools/mcp-for-blender python scripts/encode-ccs-blender.py`,
then render the `CcsLogoReveal` Remotion composition. The Blender clip
starts at composition frame 379 and ends beneath the glow at frame 810.
The original blueprint stays visible throughout; only the gold geometry is
composited over it. Framing stays fixed until the final greeting move.

The render uses the supplied CCS artwork; its relief is an adaptation of the
reference's construction sequence, rather than a reconstruction of its CSG mesh.

# Realistic Stage bodies (test)

Built headless with MPFB2 (MakeHuman for Blender, code GPL-3.0, used as a tool only) and the MakeHuman system assets (CC0):
`build_char.py <spec.json>` makes the character, `export_char.py <spec.json> <out.glb>` simplifies materials and exports a rigged GLB
(game_engine skeleton) to `src/cast/real/`. Stage drives the body from its own joint rig (`src/stage/real.js`).
Needs Blender 4.2+ (or the bpy module) with MPFB2 enabled and the system assets unpacked into the MPFB user data folder.

"""Simplify materials to glTF-friendly PBR and export a rigged GLB. usage: python export_char.py spec.json out.glb"""
import sys, json, os, glob, re, bpy, addon_utils
bpy.utils.extension_path_user = lambda *a, **k: '/home/claude/mh/user'
addon_utils.enable('mpfb', default_set=True)
A = '/home/claude/mh/sysassets'
spec = json.load(open(sys.argv[1])); out = sys.argv[2]
bpy.ops.wm.open_mainfile(filepath=sys.argv[1].replace('.json', '.blend'))
def mhmat_of(o):
    n = o.name.split('.', 1)[1] if '.' in o.name else ''
    if o.name == 'Human': return f"{A}/skins/{spec['skin']}/{spec['skin']}.mhmat"
    if n == 'high-poly': return f"{A}/eyes/materials/{spec.get('eyecolor','brown')}.mhmat"
    f = glob.glob(f'{A}/*/{n}/*.mhmat') or glob.glob(f'{A}/*/{n}/materials/*.mhmat')
    return f[0] if f else None
def parse(p):
    d = {}
    for line in open(p, encoding='utf-8', errors='ignore'):
        s = line.split(None, 1)
        if len(s) == 2 and not s[0].startswith('#'): d[s[0]] = s[1].strip()
    d['_dir'] = os.path.dirname(p); return d
def img(d, key, maxpx, colour=True):
    if key not in d: return None
    p = os.path.join(d['_dir'], d[key])
    if not os.path.exists(p): p2 = glob.glob(os.path.join(d['_dir'], '**', os.path.basename(d[key])), recursive=True); p = p2[0] if p2 else None
    if not p: return None
    im = bpy.data.images.load(p, check_existing=False)
    w, h = im.size
    if max(w, h) > maxpx: k = maxpx / max(w, h); im.scale(int(w * k), int(h * k))
    if not colour: im.colorspace_settings.name = 'Non-Color'
    return im
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    p = mhmat_of(o)
    if not p: print('no mhmat', o.name); continue
    d = parse(p); kind = o.name
    is_skin = o.name == 'Human'; is_hairy = any(k in o.name for k in ('eyebrow', 'eyelash')) or 'hair' in p
    m = bpy.data.materials.new(o.name + '_m'); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    tex = img(d, 'diffuseTexture', 2048 if is_skin else 1024)
    if tex and spec.get('hair_rgb') and 'hair' in p:   # recolour hair: luminance x target colour, alpha kept
        import numpy as np
        px = np.array(tex.pixels[:], dtype=np.float32).reshape(-1, 4); lum = px[:, :3] @ np.array([.3, .59, .11], np.float32)
        lum = lum / max(float(np.percentile(lum[px[:, 3] > .5], 90)) if (px[:, 3] > .5).any() else 1, 1e-3)
        px[:, :3] = np.clip(lum[:, None] * np.array(spec['hair_rgb'], np.float32), 0, 1); tex.pixels[:] = px.ravel(); tex.update()
        tex.file_format = 'PNG'; tex.filepath_raw = f'/tmp/{o.name}_hair.png'; tex.save()
    if tex:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = tex; nt.links.new(n.outputs['Color'], bsdf.inputs['Base Color'])
        if is_hairy or d.get('transparent') == 'True' or 'eyelash' in o.name:
            nt.links.new(n.outputs['Alpha'], bsdf.inputs['Alpha']); m.blend_method = 'HASHED' if hasattr(m, 'blend_method') else None
    else:
        c = [float(x) for x in d.get('diffuseColor', '0.5 0.5 0.5').split()]; bsdf.inputs['Base Color'].default_value = (*c, 1)
    nm = img(d, 'normalmapTexture', 1024, False)
    if nm:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = nm; nmap = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(n.outputs['Color'], nmap.inputs['Color']); nt.links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    bsdf.inputs['Roughness'].default_value = .55 if is_skin else (.35 if 'high-poly' in o.name else .8)
    o.data.materials.clear(); o.data.materials.append(m)
    o['lk_part'] = 'skin' if is_skin else 'eyes' if 'high-poly' in o.name else 'hair' if is_hairy else 'cloth'
    if o.data.shape_keys:
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True); o.select_set(False)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_skins=True,
    export_animations=False, export_yup=True, export_image_format='WEBP' if 'webp' in sys.argv else 'JPEG', export_extras=True, export_draco_mesh_compression_enable=False)
print('size', os.path.getsize(out))

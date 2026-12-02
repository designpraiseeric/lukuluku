"""Lukuluku realistic people: wearable items (clothes, hair, headwear, facial hair, eyes) as surface bindings.
Each item is built or fitted on a reference body, then every item vertex is bound to the nearest triangle of a
target surface (the skin, or a MakeHuman helper such as the skirt or eye helper): triangle corners, barycentric
weights, and an offset in the triangle's frame divided by the triangle's size. In the browser the same rule rebuilds
the item on any body from that body's vertex positions, and its skin weights are blended from the three corners.
  python items.py <item-id|all>       writes src/cast/real/item_<id>.json (+ textures in tex/)"""
import sys, os, json, glob, math
import numpy as np
import bpy, bmesh, addon_utils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(__file__))
import parts
from parts import H, T, OUT, b64, Y
from PIL import Image
A = os.environ.get('MH_ASSETS', '/home/claude/mh/sysassets')
TEX = os.path.join(OUT, 'tex'); os.makedirs(TEX, exist_ok=True)
REF = {'m': {'gender': 1.0, 'age': .45, 'race': parts.RACE['af']}, 'f': {'gender': 0.0, 'age': .45, 'race': parts.RACE['af']}}
_cache = {}

def ref_body(sex):
    bm, rig = parts.human(REF[sex])
    return bm, rig

def surfaces(bm):
    """target triangle sets (base vertex indices) and positions (Y-up)"""
    P = parts.positions(bm); me = bm.data; gi = {g.name: g.index for g in bm.vertex_groups}
    member = {}
    for n in ('body', 'helper-skirt', 'helper-l-eye', 'helper-r-eye', 'helper-tights', 'helper-hair'):
        m = np.zeros(len(me.vertices), bool); g = gi[n]
        for v in me.vertices:
            if any(x.group == g and x.weight > 0 for x in v.groups): m[v.index] = True
        member[n] = m
    tris = {k: [] for k in member}
    nip = np.zeros(len(me.vertices), bool)
    for n in ('nipple', 'nippleTip'):
        if n in gi:
            for v in me.vertices:
                if any(x.group == gi[n] and x.weight > 0 for x in v.groups): nip[v.index] = True
    for p in me.polygons:
        vs = list(p.vertices)
        for k, m in member.items():
            if k == 'body' and any(nip[i] for i in vs): continue   # bind to the chest, not to tiny nipple triangles
            if all(m[i] for i in vs):
                for t in range(1, len(vs) - 1): tris[k].append((vs[0], vs[t], vs[t + 1]))
    tris['eyes'] = tris['helper-l-eye'] + tris['helper-r-eye']; tris['skirt'] = tris['helper-skirt']
    return P, {k: np.array(v, np.int64) for k, v in tris.items()}, member

def bind(Q, P, tris):
    """Q: item vertex positions (Y-up). Returns corner indices, barycentrics, offsets (frame units)."""
    tree = BVHTree.FromPolygons([Vector(p) for p in P], [tuple(int(i) for i in t) for t in tris])
    corner = np.zeros((len(Q), 3), np.uint16); bary = np.zeros((len(Q), 2), np.float32); off = np.zeros((len(Q), 3), np.float32)
    for i, q in enumerate(Q):
        loc, nor, idx, dist = tree.find_nearest(Vector(q))
        a, b, c = P[tris[idx]]; l = np.array(loc)
        v0, v1, v2 = b - a, c - a, l - a
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = d00 * d11 - d01 * d01 or 1e-12
        w1 = (d11 * d20 - d01 * d21) / den; w2 = (d00 * d21 - d01 * d20) / den
        Tn = v0 / np.linalg.norm(v0); N = np.cross(v0, v1); N /= np.linalg.norm(N); B = np.cross(N, Tn)
        s = (np.linalg.norm(b - a) + np.linalg.norm(c - b) + np.linalg.norm(a - c)) / 3
        d = (q - l) / s
        corner[i] = tris[idx]; bary[i] = (w1, w2); off[i] = (d @ Tn, d @ B, d @ N)
    return corner, bary, off

def mesh_arrays(obj, zone_group=None):
    """triangulated render geometry of an object (modifiers except armature applied), Y-up, uv-split"""
    for md in obj.modifiers:
        if md.type == 'ARMATURE': md.show_viewport = False
    dg = bpy.context.evaluated_depsgraph_get(); ev = obj.evaluated_get(dg); me = ev.to_mesh()
    W = np.array(obj.matrix_world); co = np.array([W[:3, :3] @ np.array(v.co) + W[:3, 3] for v in me.vertices]) @ Y.T
    uvl = me.uv_layers.active.data if me.uv_layers.active else None
    zone = np.zeros(len(me.vertices), np.uint8)
    if zone_group and zone_group in obj.vertex_groups:
        g = obj.vertex_groups[zone_group].index
        for v in me.vertices:
            if any(x.group == g and x.weight > .5 for x in v.groups): zone[v.index] = 1
    key = {}; rv = []; ruv = []; tris = []
    for p in me.polygons:
        ids = []
        for li, vi in zip(p.loop_indices, p.vertices):
            u = tuple(np.round(uvl[li].uv, 5)) if uvl else (0., 0.); k = (vi, u)
            if k not in key: key[k] = len(rv); rv.append(vi); ruv.append(u)
            ids.append(key[k])
        for t in range(1, len(ids) - 1): tris.append((ids[0], ids[t], ids[t + 1]))
    ev.to_mesh_clear()
    rv = np.array(rv); return co[rv], np.array(ruv, np.float32), np.array(tris, np.uint32), zone[rv]

def save_tex(src, name, size=1024, gray=True):
    if not src or not os.path.exists(src): return None
    im = Image.open(src); has_a = im.mode in ('RGBA', 'LA') or 'transparency' in im.info
    im = im.convert('RGBA'); w, h = im.size; k = min(1, size / max(w, h)); im = im.resize((max(4, int(w * k)), max(4, int(h * k))), Image.LANCZOS)
    if gray:  # keep luminance detail normalised around .5 so the browser can tint it to any colour
        a = np.asarray(im).astype(np.float32); lum = a[..., :3] @ [.3, .59, .11]; msk = a[..., 3] > 128
        m = lum[msk].mean() if msk.any() else 128; lum = np.clip(lum * (128 / max(m, 1)), 0, 255)
        a[..., 0] = a[..., 1] = a[..., 2] = lum; im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    if not has_a: im = im.convert('RGB')
    im.save(f'{TEX}/{name}.webp', quality=80, method=6); return f'tex/{name}.webp'

def mhmat(path):
    d = {}
    for line in open(path, encoding='utf-8', errors='ignore'):
        s = line.split(None, 1)
        if len(s) == 2 and not s[0].startswith('#'): d[s[0]] = s[1].strip()
    d['_dir'] = os.path.dirname(path); return d

def tex_of(d, key):
    if key not in d: return None
    p = os.path.join(d['_dir'], d[key])
    if os.path.exists(p): return p
    g = glob.glob(os.path.join(d['_dir'], '**', os.path.basename(d[key])), recursive=True); return g[0] if g else None

def proj_uv(Q, tri, kind):
    """UVs for procedural items, fixed to the reference body: prints use front/back or side planes (metres x 3.2),
    hair caps and facial hair use a top-down plane"""
    if kind in ('top',): return np.stack([Q[:, 0] * 9, Q[:, 2] * 9], 1).astype(np.float32)
    N = np.zeros_like(Q)
    for a, b, c in tri: n = np.cross(Q[b] - Q[a], Q[c] - Q[a]); N[a] += n; N[b] += n; N[c] += n
    side = np.abs(N[:, 0]) > np.abs(N[:, 2]) * 1.2
    return np.stack([np.where(side, Q[:, 2], Q[:, 0]) * 3.2, Q[:, 1] * 3.2], 1).astype(np.float32)

def write_item(iid, kind, Q, uv, tri, zone, target, mat, hide=None, extra=None, uvmode=None):
    """target: a surface name, or an array of surface names per vertex"""
    P, TR, _ = _cache['surf']
    if isinstance(target, str): target = np.array([target] * len(Q))
    corner = np.zeros((len(Q), 3), np.uint16); bary = np.zeros((len(Q), 2), np.float32); off = np.zeros((len(Q), 3), np.float32)
    for t in set(target):
        sel = np.nonzero(target == t)[0]
        c, b, o = bind(Q[sel], P, TR[t]); corner[sel] = c; bary[sel] = b; off[sel] = o
    if uvmode: uv = proj_uv(Q, tri, uvmode)
    j = {'v': 2, 'id': iid, 'kind': kind, 'n': len(Q), 'corner': b64(corner), 'bary': b64(np.round(bary * 65535).clip(0, 65535).astype(np.uint16)),
         'off': b64(off.astype(np.float16)), 'uv': b64(uv.astype(np.float16)), 'tri': b64(tri.astype(np.uint16 if len(Q) < 65536 else np.uint32)),
         'zone': b64(zone.astype(np.uint8)), 'mat': mat, 'hide': b64(np.array(sorted(hide or []), np.uint16))}
    if extra: j.update(extra)
    json.dump(j, open(f'{OUT}/item_{iid}.json', 'w'), separators=(',', ':'))
    print('item', iid, len(Q), 'verts', len(tri), 'tris', 'hide', len(hide or []), round(os.path.getsize(f'{OUT}/item_{iid}.json') / 1024), 'KB')

# ---------------- MakeHuman assets ----------------
def mh_item(iid, path, kind, sex='m', gray=True, matextra=None, zone_split=None):
    """path: folder under the MakeHuman system assets. zone_split: y (m) above which vertices are zone 1 (top colour)"""
    bm, rig = _ref(sex)
    f = glob.glob(f'{A}/{path}/*.mhclo') or glob.glob(f'{A}/{path}/**/*.mhclo', recursive=True)
    asset_type = {'hair': 'Hair', 'eyes': 'Eyes', 'brows': 'Eyebrows', 'lashes': 'Eyelashes'}.get(kind, 'Clothes')
    obj = H.add_mhclo_asset(f[0], bm, asset_type=asset_type, subdiv_levels=0, material_type='MAKESKIN', set_up_rigging=False)
    Q, uv, tri, zone = mesh_arrays(obj)
    if zone_split is not None: zone = (Q[:, 1] > zone_split).astype(np.uint8)
    if kind == 'shoes':
        ank = (np.array(rig.matrix_world @ rig.data.bones['foot_l'].head_local) @ Y.T)[1] + .035
        keep_t = np.all(Q[tri][:, :, 1] < ank, axis=1); tri = tri[keep_t]
        used = np.unique(tri); remap = np.full(len(Q), -1); remap[used] = np.arange(len(used))
        Q, uv, zone, tri = Q[used], uv[used], zone[used], remap[tri]
    mm = [f'{A}/eyes/materials/darkbrown.mhmat' if os.path.exists(f'{A}/eyes/materials/darkbrown.mhmat') else f'{A}/eyes/materials/brown.mhmat'] if kind == 'eyes' else (glob.glob(os.path.dirname(f[0]) + '/*.mhmat') or glob.glob(os.path.dirname(f[0]) + '/materials/*.mhmat'))
    d = mhmat(mm[0]) if mm else {'_dir': ''}
    gray = gray and kind not in ('shoes', 'hat')
    mat = {'tex': save_tex(tex_of(d, 'diffuseTexture'), iid, 1024 if kind not in ('brows', 'lashes', 'shoes') else 512 if kind == 'shoes' else 256, gray=gray), 'keep': kind in ('shoes', 'hat'),
           'normal': save_tex(tex_of(d, 'normalmapTexture'), iid + '_n', 512, gray=False), 'alpha': kind in ('hair', 'brows', 'lashes')}
    if matextra: mat.update(matextra)
    hide = []
    dg = 'Delete.' + os.path.basename(f[0]).replace('.mhclo', '').replace(' ', '_')
    if dg and dg in bm.vertex_groups:
        g = bm.vertex_groups[dg].index; hide = [v.index for v in bm.data.vertices if any(x.group == g and x.weight > 0 for x in v.groups)]
        if kind == 'shoes':
            P0 = _cache['surf'][0]; hide = [h for h in hide if P0[h][1] < ank - .01]
        bm.vertex_groups.remove(bm.vertex_groups[dg])
        for md in list(bm.modifiers):
            if md.type == 'MASK' and md.vertex_group == dg: bm.modifiers.remove(md)
    write_item(iid, kind, Q, uv, tri, zone, 'eyes' if kind == 'eyes' else 'body', mat, hide)
    bpy.data.objects.remove(obj)

def _ref(sex):
    if _cache.get('sex') != sex:
        _cache['bm'], _cache['rig'] = ref_body(sex); _cache['surf'] = surfaces(_cache['bm']); _cache['sex'] = sex
    return _cache['bm'], _cache['rig']

MH = {
    # id: (folder, kind, sex, options)
    'eyes': ('eyes/high-poly', 'eyes', 'm', {'gray': False}),
    'brows_m': ('eyebrows/eyebrow001', 'brows', 'm', {}), 'brows_f': ('eyebrows/eyebrow010', 'brows', 'f', {}),
    'lashes': ('eyelashes/eyelashes01', 'lashes', 'f', {}),
    'hair_afro': ('hair/afro01', 'hair', 'm', {}), 'hair_bob': ('hair/bob02', 'hair', 'f', {}), 'hair_long': ('hair/long01', 'hair', 'f', {}),
    'hair_ponytail': ('hair/ponytail01', 'hair', 'f', {}), 'hair_short': ('hair/short02', 'hair', 'm', {}),
    'mh_denimshirt_jeans': ('clothes/male_casualsuit01', 'cloth', 'm', {'zone_split': .98}),
    'mh_stripeshirt_jeans': ('clothes/male_casualsuit03', 'cloth', 'm', {'zone_split': .98}),
    'mh_jacket_jeans': ('clothes/male_casualsuit05', 'cloth', 'm', {'zone_split': .98}),
    'mh_suit': ('clothes/male_elegantsuit01', 'cloth', 'm', {'zone_split': .98}),
    'mh_overalls': ('clothes/male_worksuit01', 'cloth', 'm', {'zone_split': 1.25}),
    'mh_blouse_skirt': ('clothes/female_elegantsuit01', 'cloth', 'f', {'zone_split': .95}),
    'shoes_m': ('clothes/shoes01', 'shoes', 'm', {}), 'shoes_dress': ('clothes/shoes04', 'shoes', 'm', {}),
    'shoes_f': ('clothes/shoes04', 'shoes', 'f', {}), 'shoes_flat': ('clothes/shoes04', 'shoes', 'f', {}),
    'shoes_sneaker': ('clothes/shoes05', 'shoes', 'm', {}), 'shoes_sneaker2': ('clothes/shoes06', 'shoes', 'm', {}),
    'shoes_worn': ('clothes/shoes02', 'shoes', 'm', {}), 'shoes_boot': ('clothes/shoes03', 'shoes', 'm', {}),
    'hat_fedora': ('clothes/fedora01', 'hat', 'm', {}),
}

def build_mh(sel):
    for iid, (path, kind, sex, opt) in MH.items():
        if sel not in ('all', 'mh', iid): continue
        mh_item(iid, path, kind, sex, **opt)

if __name__ == '__main__':
    sel = sys.argv[1] if len(sys.argv) > 1 else 'all'
    build_mh(sel)
    if sel != 'mh' and sel not in MH:
        import custom; custom.build(sel)

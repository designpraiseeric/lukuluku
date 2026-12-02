"""Lukuluku realistic people: export the shared base mesh and per-body files.
Run with the bpy module (Blender 4.2+) and MPFB2 enabled:
  BLENDER_USER_SCRIPTS=<dir with addons/mpfb> python parts.py base|bodies [filter]
Output (src/cast/real/):
  base.json          shared topology: render verts (base index + uv), triangles, skin weights per base vertex, bone names/parents
  body_<id>.json     one body: positions of all 19158 base vertices (int16 quantised), bone rest transforms (Y-up)
All MakeHuman assets used are CC0. Coordinates are glTF/three.js: Y up, the person faces +Z, +X is their left."""
import sys, os, json, base64, math
import numpy as np
import bpy, addon_utils
bpy.utils.extension_path_user = lambda *a, **k: os.environ.get('MPFB_USER', '/home/claude/mh/user')
addon_utils.enable('mpfb', default_set=True)
from mpfb.services.humanservice import HumanService as H
from mpfb.services.targetservice import TargetService as T

OUT = os.environ.get('LK_OUT', os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'cast', 'real'))
os.makedirs(OUT, exist_ok=True)
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
Y = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], np.float64)          # Blender (x,y,z) -> (x, z, -y)

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def human(macro):
    clear()
    m = T.get_default_macro_info_dict()
    for k, v in macro.items(): m[k] = v
    bm = H.create_human(macro_detail_dict=m)
    rig = H.add_builtin_rig(bm, 'game_engine')
    return bm, rig

def positions(bm):
    """all base vertex positions with targets applied, no modifiers (helpers kept), in Y-up metres"""
    mods = [(md, md.show_viewport) for md in bm.modifiers]
    for md, _ in mods: md.show_viewport = False
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); ev = bm.evaluated_get(dg); me = ev.to_mesh()
    P = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', P); ev.to_mesh_clear()
    for md, s in mods: md.show_viewport = s
    bpy.context.view_layer.update()
    P = P.reshape(-1, 3); assert len(P) == len(bm.data.vertices), (len(P), len(bm.data.vertices)); W = np.array(bm.matrix_world)
    P = P @ W[:3, :3].T + W[:3, 3]
    return P @ Y.T

def bone_rest(rig):
    """local rest transform of each bone relative to its parent (or to the model root), Y-up"""
    W = np.array(rig.matrix_world); out = []; names = [b.name for b in rig.data.bones]
    def world(b): M = W @ np.array(b.matrix_local); R = np.eye(4); R[:3, :3] = Y; return R @ M
    for b in rig.data.bones:
        Mw = world(b); Ml = np.linalg.inv(world(b.parent)) @ Mw if b.parent else Mw
        # strip scale (bones carry none, but be safe)
        R = Ml[:3, :3]; R = R / np.linalg.norm(R, axis=0)
        q = quat(R); out.append([*Ml[:3, 3].round(6), *q.round(7)])
    return names, [names.index(b.parent.name) if b.parent else -1 for b in rig.data.bones], out

def quat(R):
    t = np.trace(R)
    if t > 0: s = math.sqrt(t + 1) * 2; return np.array([(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, .25 * s])
    i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3
    s = math.sqrt(R[i, i] - R[j, j] - R[k, k] + 1) * 2; q = np.zeros(4)
    q[i] = .25 * s; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return q

def export_base():
    bm, rig = human({'gender': 1.0, 'age': .5, 'race': {'african': 1, 'asian': 0, 'caucasian': 0}})
    me = bm.data; gi = {g.name: g.index for g in bm.vertex_groups}
    body = gi['body']; bones = [b.name for b in rig.data.bones]; bidx = {gi[n]: i for i, n in enumerate(bones) if n in gi}
    nV = len(me.vertices); inbody = np.zeros(nV, bool)
    J = np.zeros((nV, 4), np.uint8); Wt = np.zeros((nV, 4), np.uint8)
    for v in me.vertices:
        ws = []
        for g in v.groups:
            if g.group == body and g.weight > 0: inbody[v.index] = True
            if g.group in bidx and g.weight > 1e-4: ws.append((g.weight, bidx[g.group]))
        ws.sort(reverse=True); ws = ws[:4]; s = sum(w for w, _ in ws) or 1
        q = [int(round(255 * w / s)) for w, _ in ws]
        if q: q[0] += 255 - sum(q)
        for k, (w, j) in enumerate(ws): J[v.index, k] = j; Wt[v.index, k] = q[k]
    uv = me.uv_layers.active.data
    key = {}; rv_base = []; rv_uv = []; tris = []
    for p in me.polygons:
        if not all(inbody[i] for i in p.vertices): continue
        loops = list(p.loop_indices); vs = list(p.vertices); ids = []
        for li, vi in zip(loops, vs):
            u = tuple(np.round(uv[li].uv, 5)); k = (vi, u)
            if k not in key: key[k] = len(rv_base); rv_base.append(vi); rv_uv.append(u)
            ids.append(key[k])
        for t in range(1, len(ids) - 1): tris.append((ids[0], ids[t], ids[t + 1]))
    _, parents, _ = bone_rest(rig)
    groups = {n: [v.index for v in me.vertices if any(g.group == gi[n] and g.weight > 0 for g in v.groups)] for n in ('scalp', 'lips', 'ears', 'helper-skirt', 'helper-tights', 'helper-hair', 'helper-l-eye', 'helper-r-eye')}
    json.dump({'v': 1, 'nV': nV, 'bones': bones, 'parents': parents,
               'rvBase': b64(np.array(rv_base, np.uint16)), 'rvUV': b64(np.array(rv_uv, np.float32)), 'tri': b64(np.array(tris, np.uint16)),
               'joints': b64(J), 'weights': b64(Wt), 'inBody': b64(np.packbits(inbody)),
               'groups': {k: b64(np.array(v, np.uint16)) for k, v in groups.items()}},
              open(f'{OUT}/base.json', 'w'), separators=(',', ':'))
    print('base: render verts', len(rv_base), 'tris', len(tris), 'body verts', int(inbody.sum()))
    np.save('/tmp/lk_base_inbody.npy', inbody)

# --- the body palette -------------------------------------------------------------------------
# MakeHuman age macro: 0 = 1 yr, .1875 = 11 yrs, .5 = 25 yrs, 1 = 90 yrs
AGE = {'child': .145, 'teen': .29, 'young': .45, 'adult': .63, 'elder': .85}
BUILD = {'slim': dict(weight=.28, muscle=.45), 'average': dict(weight=.5, muscle=.5), 'broad': dict(weight=.58, muscle=.8), 'heavy': dict(weight=.88, muscle=.45)}
RACE = {'af': {'african': 1, 'asian': 0, 'caucasian': 0}, 'eu': {'african': 0, 'asian': 0, 'caucasian': 1},
        'ea': {'african': 0, 'asian': 1, 'caucasian': 0}, 'mx': {'african': .4, 'asian': .1, 'caucasian': .5}}
def palette():
    for race in RACE:
        builds = BUILD if race == 'af' else {k: BUILD[k] for k in ('average', 'heavy')}
        for age in AGE:
            for sex in 'mf':
                for b, bm in builds.items():
                    if age == 'child' and b in ('broad',): continue
                    yield f'{race}_{sex}_{age}_{b}', dict(gender=1.0 if sex == 'm' else 0.0, age=AGE[age], race=RACE[race],
                        height=.5, proportions=.5, cupsize=.5 if sex == 'f' else .5, firmness=.5 if age != 'elder' else .3, **bm)

def export_bodies(flt=''):
    for bid, macro in palette():
        if flt and flt not in bid: continue
        bm, rig = human(macro)
        P = positions(bm).astype(np.float32)
        s = float(np.abs(P).max()) / 32000
        names, parents, rest = bone_rest(rig)
        json.dump({'v': 1, 'id': bid, 'scale': s, 'pos': b64(np.round(P / s).astype(np.int16)), 'rest': rest},
                  open(f'{OUT}/body_{bid}.json', 'w'), separators=(',', ':'))
        print('body', bid, round(float(P[:, 1].max()), 3))
        np.save(f'/tmp/lk_pos_{bid}.npy', P)

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'base': export_base()
    elif cmd == 'bodies': export_bodies(sys.argv[2] if len(sys.argv) > 2 else '')

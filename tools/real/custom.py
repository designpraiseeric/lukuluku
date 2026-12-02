"""Procedural wearables for Lukuluku's realistic people: garments cut from the body surface by bone region,
skirts and robes grown from MakeHuman's skirt helper, headwear and hair built around the head.
Everything is built on a reference body in Blender coordinates (Z up, facing -Y), then bound to the skin by items.py.
Fabric colour and prints (ankara, aso-oke, lace) are applied in the browser."""
import math, numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
import items
from items import _ref, mesh_arrays, write_item

def _ctx(sex):
    if _cache_ctx.get('sex') == sex: return _cache_ctx['C']
    bm, rig = _ref(sex)
    for md in bm.modifiers: md.show_viewport = False
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    ev = bm.evaluated_get(dg); me = ev.to_mesh(); assert len(me.vertices) == len(bm.data.vertices)
    co = np.array([tuple(bm.matrix_world @ v.co) for v in me.vertices]); nrm = np.array([tuple((bm.matrix_world.to_3x3() @ v.normal).normalized()) for v in me.vertices])
    faces = [list(p.vertices) for p in me.polygons]; ev.to_mesh_clear()
    gi = {g.name: g.index for g in bm.vertex_groups}; names = {i: n for n, i in gi.items()}; bones = {b.name: b for b in rig.data.bones}; W = rig.matrix_world
    J = lambda n, tail=False: np.array(W @ (bones[n].tail_local if tail else bones[n].head_local))
    nV = len(co); inbody = np.zeros(nV, bool); dom = [''] * nV
    arm = {s: np.zeros(nV) for s in 'lr'}; leg = {s: np.zeros(nV) for s in 'lr'}; headw = np.zeros(nV); neckw = np.zeros(nV)
    for v in bm.data.vertices:
        best = ('', 0)
        for g in v.groups:
            n = names[g.group]; w = g.weight
            if n == 'body' and w > 0: inbody[v.index] = True
            if n not in bones: continue
            if w > best[1]: best = (n, w)
            sd = n[-1] if n[-2:] in ('_l', '_r') else ''
            if sd and n.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'index', 'middle', 'ring', 'pinky', 'thumb'): arm[sd][v.index] += w
            elif sd and n.split('_')[0] in ('thigh', 'calf', 'foot', 'ball'): leg[sd][v.index] += w
            elif n == 'head': headw[v.index] += w
            elif n == 'neck_01': neckw[v.index] += w
        dom[v.index] = best[0]
    def chain_param(P, pts):   # 0..len-1 along a polyline of joints
        best = np.full(len(P), 1e9); par = np.zeros(len(P))
        for k in range(len(pts) - 1):
            a, b = pts[k], pts[k + 1]; ab = b - a; t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1); d = np.linalg.norm(P - (a + t[:, None] * ab), axis=1)
            m = d < best; best[m] = d[m]; par[m] = k + t[m]
        return par
    armp = {s: chain_param(co, [J('upperarm_' + s), J('lowerarm_' + s), J('hand_' + s), J('hand_' + s, True)]) for s in 'lr'}
    legp = {s: chain_param(co, [J('thigh_' + s), J('calf_' + s), J('foot_' + s), J('ball_' + s)]) for s in 'lr'}
    groups = {n: np.array([any(g.group == gi[n] and g.weight > 0 for g in v.groups) for v in bm.data.vertices]) for n in ('scalp', 'lips', 'ears', 'helper-skirt')}
    L = {'hip': J('thigh_l')[2], 'waist': J('spine_01')[2], 'chest': J('spine_03')[2], 'neck': J('neck_01')[2], 'head': J('head')[2], 'knee': J('calf_l')[2], 'ankle': J('foot_l')[2], 'crotch': J('thigh_l')[2] - .07}
    C = dict(bm=bm, rig=rig, co=co, nrm=nrm, inbody=inbody, dom=dom, faces=faces, groups=groups, bones=bones, W=W, L=L,
             arm=arm, leg=leg, armp=armp, legp=legp, headw=headw, neckw=neckw, head=J('head'), headtail=J('head', True), pelvis=J('pelvis'))
    _cache_ctx['sex'] = sex; _cache_ctx['C'] = C; return C
_cache_ctx = {}

TORSO = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r']
def side(n): return [n + '_l', n + '_r']

def make_obj(name, verts, faces, zone=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    if zone is not None:
        g = ob.vertex_groups.new(name='zone1'); g.add([int(i) for i in np.nonzero(zone)[0]], 1.0, 'REPLACE')
    return ob

def classify(C, i):
    """('arm', side, param) | ('leg', side, param) | ('head',) | ('neck',) | ('torso',)"""
    for sd in 'lr':
        if C['arm'][sd][i] > .5: return ('arm', sd, C['armp'][sd][i])
        if C['leg'][sd][i] > .5: return ('leg', sd, C['legp'][sd][i])
    if C['headw'][i] > .5: return ('head',)
    if C['neckw'][i] > .5: return ('neck',)
    return ('torso',)

def region(C, spec, ease):
    """spec: torso=(z0, z1) absolute heights | arms=param end (1 = elbow, 2 = wrist) | legs=(p0, p1) (1 = knee, 2 = ankle) | collar=metres above the neck base
    ease(info, i) -> metres outward along the skin normal"""
    co, nrm = C['co'], C['nrm']; L = C['L']; ok = np.zeros(len(co), bool); info = {}
    for i in range(len(co)):
        if not C['inbody'][i]: continue
        c = classify(C, i); info[i] = c
        if c[0] == 'arm': ok[i] = spec.get('arms') is not None and c[2] <= spec['arms']
        elif c[0] == 'leg': ok[i] = spec.get('legs') is not None and spec['legs'][0] <= c[2] <= spec['legs'][1]
        elif c[0] == 'head': ok[i] = False
        elif c[0] == 'neck': ok[i] = spec.get('collar') is not None and co[i][2] <= L['neck'] + spec['collar']
        else:
            z0, z1 = spec.get('torso', (None, None)); ok[i] = z0 is not None and z0 <= co[i][2] <= z1
    fs = [f for f in C['faces'] if all(ok[i] for i in f)]
    used = sorted({i for f in fs for i in f}); remap = {v: k for k, v in enumerate(used)}
    E0 = np.array([ease(info[i], i) for i in used]); B0 = co[used]; N0 = nrm[used]
    V = B0 + N0 * E0[:, None]
    F = [[remap[i] for i in f] for f in fs]
    us = set(used); border = np.zeros(len(used), bool)
    for f in C['faces']:
        ins = [i in us for i in f]
        if any(ins) and not all(ins) and all(C['inbody'][i] for i in f):
            for i, k in zip(f, ins):
                if k: border[remap[i]] = True
    gi = {g.name: g.index for g in C['bm'].vertex_groups}
    if 'nipsink' not in C:
        C['nipsink'] = {v.index for v in C['bm'].data.vertices if any(g.group in (gi.get('nipple'), gi.get('nippleTip')) for g in v.groups)}
    sink = np.array([.008 if i in C['nipsink'] else 0. for i in used])
    V = drape(V, F, B0, N0, E0, spec.get('drape', 30), border, sink, spec.get('radius', .04))
    return V, F, used

_dbg = {}
def drape(V, F, B0, N0, E0, iters, border=None, sink=None, radius=.04):
    """cloth bridges hollows: Laplacian smoothing, but never closer to the skin than 70% of its ease"""
    if not iters: return V
    nb = [set() for _ in range(len(V))]
    for f in F:
        for k in range(len(f)): a, b = f[k], f[(k + 1) % len(f)]; nb[a].add(b); nb[b].add(a)
    rows = np.repeat(np.arange(len(V)), [len(x) for x in nb]); cols = np.array([j for x in nb for j in x]); deg = np.array([max(len(x), 1) for x in nb])
    boundary = border if border is not None else np.zeros(len(V), bool)
    # the constraint surface is the body with small bumps (nipples, collarbones) smoothed away;
    # near the garment's openings, where skin stays visible, the real body is used
    from mathutils.kdtree import KDTree
    kd = KDTree(len(B0))
    for i, p in enumerate(B0): kd.insert(p, i)
    kd.balance(); Bs = B0.copy(); Ns = N0.copy()
    for i, p in enumerate(B0):   # by distance, not by mesh links (MakeHuman's nipples are separate patches)
        hits = kd.find_range(p, radius)
        if hits:
            w = np.array([1 - d / radius for _, _, d in hits]) + 1e-3; idx = [j for _, j, _ in hits]
            n = (N0[idx] * w[:, None]).sum(0); Ns[i] = n / (np.linalg.norm(n) + 1e-9)
            # keep only the part along the normal: flatten bumps without shrinking the silhouette
            Bs[i] = B0[i] + Ns[i] * float(((B0[idx] * w[:, None]).sum(0) / w.sum() - B0[i]) @ Ns[i])
    N0 = Ns
    ring = boundary.copy()
    for _ in range(3): grow = np.zeros(len(V), bool); grow[cols[ring[rows]]] = True; ring |= grow
    if sink is not None: Bs = Bs - N0 * sink[:, None]
    Bc = np.where(ring[:, None], B0, Bs)
    _dbg['ring'] = ring; _dbg['boundary'] = boundary
    V = Bc + N0 * E0[:, None]
    for _ in range(iters):
        avg = np.zeros_like(V); np.add.at(avg, rows, V[cols]); avg /= deg[:, None]
        V = np.where(boundary[:, None], V, V * .4 + avg * .6)
        d = ((V - Bc) * N0).sum(1); push = np.minimum(0, d - E0 * .7)
        V = V - N0 * push[:, None]
    return V

def finish(ob, thick=.003, subdiv=0, smooth_iter=2):
    if smooth_iter:
        m = ob.modifiers.new('s', 'SMOOTH'); m.iterations = smooth_iter; m.factor = .5
    if subdiv:
        m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = subdiv
    if thick:
        m = ob.modifiers.new('solid', 'SOLIDIFY'); m.thickness = thick; m.offset = -1; m.use_rim = True
    return ob

def hidden_under(C, used, margin=1):
    """skin covered by a garment cut from it, minus a ring at the openings so no gap shows"""
    used = set(used); nb = {}
    for f in C['faces']:
        for i in f: nb.setdefault(i, set()).update(f)
    keep = set(used)
    for _ in range(margin):
        edge = {i for i in keep if any(j not in keep and C['inbody'][j] for j in nb.get(i, ()))}; keep -= edge
    return keep

def skirt_piece(C, hem, flare=1.15, ease=.015, top=None, rows=22, n=56, knee_flare=1.0):
    """a tube that encloses hips and both legs, from `top` (default the waist) to `hem` (absolute height):
    radius per angle = the body's silhouette at that height + ease, then flared below the knee"""
    co = C['co']; L = C['L']; top = L['waist'] + .02 if top is None else top
    idx = np.array([i for i in range(len(co)) if C['inbody'][i] and classify(C, i)[0] in ('leg', 'torso')])
    P = co[idx]; cx, cy = np.mean(P[(P[:, 2] > L['hip'] - .05) & (P[:, 2] < L['hip'] + .1)][:, :2], 0)
    ang = np.arctan2(P[:, 1] - cy, P[:, 0] - cx); rad = np.hypot(P[:, 0] - cx, P[:, 1] - cy)
    zs = np.linspace(top, hem, rows + 1); A = np.linspace(-math.pi, math.pi, n, endpoint=False)
    R = np.zeros((rows + 1, n)); prev = None
    for k, z in enumerate(zs):
        m = np.abs(P[:, 2] - z) < .025
        r = np.zeros(n)
        for j, a in enumerate(A):
            d = np.abs((ang[m] - a + math.pi) % (2 * math.pi) - math.pi) < (2 * math.pi / n) * 1.6
            r[j] = rad[m][d].max() if d.any() else 0
        if not r.any(): r = prev.copy() if prev is not None else np.full(n, .15)
        # convexify a little so the cloth bridges the gap between the legs
        for _ in range(3): r = np.maximum(r, (np.roll(r, 1) + np.roll(r, -1)) / 2)
        r = r + ease
        if prev is not None:
            r = np.maximum(r, prev * (1.0 if z > L['knee'] else 0)) if z > L['knee'] else np.maximum(r, prev)
            if z < L['knee']: r = r * (1 + (flare - 1) * ((L['knee'] - z) / max(L['knee'] - hem, .05)) ** 1.2 / rows * 3)
        R[k] = r; prev = r
    V = []
    for k, z in enumerate(zs):
        for j, a in enumerate(A):
            w = 1 + .02 * math.sin(a * 9 + k * .25) * (k / rows)
            V.append((cx + math.cos(a) * R[k, j] * w, cy + math.sin(a) * R[k, j] * w, z))
    F = [[k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j] for k in range(rows) for j in range(n)]
    hide = [i for i in idx if co[i][2] > hem + .03 and co[i][2] < top - .02 and classify(C, i)[0] in ('leg', 'torso')]
    return np.array(V), F, hide

def garment(iid, sex, spec, ease, mat, skirt=None, thick=.003, smooth=9):
    C = _ctx(sex)
    V, F, used = region(C, spec, ease)
    hide = hidden_under(C, used)
    pieces = [(V, F, 'body')]
    if skirt:
        sv, sf, sh = skirt_piece(C, **skirt); pieces.append((sv, sf, 'skirt')); hide |= set(sh)
    Vs, Fs, tg = [], [], []; off = 0
    for v, f, t in pieces: Vs.append(v); Fs += [[i + off for i in ff] for ff in f]; tg += [t] * len(v); off += len(v)
    ob = finish(make_obj(iid, np.concatenate(Vs), Fs), thick=thick, smooth_iter=smooth)
    g = ob.vertex_groups.new(name='skirtpart'); g.add(list(range(len(Vs[0]), off)), 1.0, 'REPLACE') if skirt else None
    Q, uv, tri, zone = mesh_arrays(ob, 'skirtpart')
    target = np.where(zone == 1, 'skirt', 'body') if skirt else 'body'
    # vertices of the skirt piece above the hips follow the body, below follow the skirt helper
    if skirt: target = np.where((zone == 1) & (Q[:, 1] < C['L']['hip'] + .02), 'skirt', 'body')
    write_item(iid, 'cloth', Q, uv, tri, np.zeros(len(Q), np.uint8), target, mat, sorted(hide), uvmode='print')
    bpy.data.objects.remove(ob)

# ---------------- garments ----------------
def build_garments(sel):
    def E(base, arm=0., leg=0., armfrom=1., legfrom=1., torso=None):
        def f(c, i):
            if c[0] == 'arm': return base + arm * max(0., c[2] - armfrom)
            if c[0] == 'leg': return base + leg * max(0., c[2] - legfrom)
            return torso if torso is not None else base
        return f
    for sex in 'mf':
        C = _ctx(sex); L = C['L']; hip, waist, neck, knee, ankle = L['hip'], L['waist'], L['neck'], L['knee'], L['ankle']
        tee_top = (hip + .03, neck - .005)
        G = {
         'tee': ({'torso': tee_top, 'arms': .45, 'collar': -.012}, E(.008), {'fabric': 'jersey'}, None),
         'singlet': ({'torso': (hip + .03, neck - .06), 'arms': None, 'collar': None}, E(.006), {'fabric': 'jersey'}, None),
         'shirt_long': ({'torso': (hip - .02, neck + .05), 'arms': 1.92, 'collar': .035}, E(.011), {'fabric': 'poplin'}, None),
         'shirt_school': ({'torso': (hip - .02, neck + .05), 'arms': .5, 'collar': .03}, E(.011), {'fabric': 'poplin'}, None),
         'hoodie': ({'torso': (hip - .04, neck + .05), 'arms': 1.95, 'collar': .06}, E(.02, arm=.004), {'fabric': 'fleece'}, None),
         'scrub_top': ({'torso': (hip - .04, neck - .02), 'arms': .5, 'collar': None}, E(.016), {'fabric': 'cotton'}, None),
         'jeans': ({'torso': (hip - .2, waist + .01), 'legs': (0, 1.93)}, E(.009, leg=.006), {'fabric': 'denim'}, None),
         'trousers': ({'torso': (hip - .2, waist + .02), 'legs': (0, 1.95)}, E(.012, leg=.012), {'fabric': 'twill'}, None),
         'shorts': ({'torso': (hip - .2, waist + .01), 'legs': (0, .55)}, E(.016), {'fabric': 'twill'}, None),
         'joggers': ({'torso': (hip - .2, waist + .03), 'legs': (0, 1.93)}, E(.018, leg=.004), {'fabric': 'fleece'}, None),
         'scrub_trousers': ({'torso': (hip - .2, waist + .02), 'legs': (0, 1.95)}, E(.018, leg=.01), {'fabric': 'cotton'}, None),
         'sokoto': ({'torso': (hip - .2, waist + .03), 'legs': (0, 1.95)}, E(.026, leg=.018, legfrom=.3), {'fabric': 'aso'}, None),
         # Nigerian dress
         'senator_top': ({'radius': .07, 'drape': 45, 'torso': (waist - .06, neck + .05), 'arms': 1.92, 'collar': .03}, E(.016, arm=.006), {'fabric': 'senator'}, {'hem': knee + .06, 'flare': 1.08, 'ease': .022, 'top': waist + .035}),
         'buba_m': ({'torso': (waist - .06, neck + .05), 'arms': 1.7, 'collar': .012, 'radius': .08, 'drape': 50}, E(.024, arm=.035), {'fabric': 'aso'}, {'hem': hip - .12, 'flare': 1.05, 'ease': .03, 'top': waist + .035, 'rows': 8}),
         'agbada': ({'torso': (waist - .06, neck + .05), 'arms': 1.95, 'collar': .0, 'radius': .13, 'drape': 80}, E(.05, arm=.10, armfrom=.6), {'fabric': 'aso', 'outer': 1}, {'hem': (knee + ankle) / 2, 'flare': 1.5, 'ease': .075, 'top': waist + .035, 'rows': 18}),
         'jalabiya': ({'radius': .07, 'drape': 45, 'torso': (waist - .06, neck + .05), 'arms': 1.92, 'collar': .02}, E(.02, arm=.012), {'fabric': 'cotton'}, {'hem': ankle + .02, 'flare': 1.25, 'ease': .03, 'top': waist + .035}),
         'cassock': ({'radius': .07, 'drape': 45, 'torso': (waist - .06, neck + .05), 'arms': 1.92, 'collar': .05}, E(.016), {'fabric': 'wool'}, {'hem': ankle + .01, 'flare': 1.25, 'ease': .025, 'top': waist + .035}),
         'buba': ({'torso': (hip - .06, neck - .005), 'arms': 1.45, 'collar': None, 'radius': .08, 'drape': 50}, E(.024, arm=.05, armfrom=.7), {'fabric': 'lace'}, None),
         'kaftan_f': ({'radius': .07, 'drape': 45, 'torso': (waist - .06, neck + .03), 'arms': 1.6, 'collar': .0}, E(.022, arm=.08, armfrom=.6), {'fabric': 'print'}, {'hem': ankle + .01, 'flare': 1.35, 'ease': .03, 'top': waist + .035}),
         'abaya': ({'radius': .07, 'drape': 45, 'torso': (waist - .06, neck + .05), 'arms': 1.95, 'collar': .04}, E(.02, arm=.02), {'fabric': 'crepe'}, {'hem': ankle - .01, 'flare': 1.4, 'ease': .03, 'top': waist + .035}),
         'ankara_dress': ({'torso': (waist - .06, neck - .03), 'arms': .35, 'collar': None}, E(.008), {'fabric': 'print'}, {'hem': knee - .03, 'flare': 1.35, 'ease': .012, 'top': waist + .035}),
         'ankara_gown': ({'torso': (waist - .06, neck - .03), 'arms': .35, 'collar': None}, E(.008), {'fabric': 'print'}, {'hem': ankle - .01, 'flare': 1.3, 'ease': .014, 'top': waist + .035}),
         'blouse_school_f': ({'torso': (hip - .02, neck + .05), 'arms': .5, 'collar': .03}, E(.011), {'fabric': 'poplin'}, None),
         'tee_f': ({'torso': tee_top, 'arms': .45, 'collar': -.015}, E(.008), {'fabric': 'jersey'}, None),
         'iro': ({'torso': (waist - .02, waist + .02)}, E(.016), {'fabric': 'print'}, {'hem': ankle - .015, 'flare': 1.1, 'ease': .02, 'top': waist + .02}),
         'wrapper_m': ({'torso': (waist - .02, waist + .02)}, E(.016), {'fabric': 'print'}, {'hem': ankle + .02, 'flare': 1.08, 'ease': .022, 'top': waist + .02}),
         'school_skirt': ({'torso': (waist - .02, waist + .02)}, E(.012), {'fabric': 'twill'}, {'hem': knee + .02, 'flare': 1.3, 'ease': .014, 'top': waist + .02, 'rows': 10}),
         'pencil_skirt': ({'torso': (waist - .02, waist + .02)}, E(.008), {'fabric': 'twill'}, {'hem': knee - .02, 'flare': 1.0, 'ease': .008, 'top': waist + .02, 'rows': 10}),
        }
        OWN = {'m': {'tee', 'singlet', 'shirt_long', 'shirt_school', 'hoodie', 'scrub_top', 'jeans', 'trousers', 'shorts', 'joggers', 'scrub_trousers', 'sokoto', 'senator_top', 'buba_m', 'agbada', 'jalabiya', 'cassock', 'wrapper_m'},
               'f': {'buba', 'kaftan_f', 'abaya', 'ankara_dress', 'ankara_gown', 'blouse_school_f', 'tee_f', 'iro', 'school_skirt', 'pencil_skirt'}}
        for iid, (spec, ease, mat, sk) in G.items():
            if iid not in OWN[sex] or sel not in ('all', 'custom', 'garments', iid): continue
            garment(iid, sex, spec, ease, mat, skirt=sk, thick=.004 if mat.get('outer') else .003)

# ---------------- head: hair caps, strands, headwear, facial hair ----------------
def head_frame(C):
    co, dom = C['co'], C['dom']
    hv = np.array([i for i in range(len(co)) if dom[i] == 'head' and C['inbody'][i]])
    P = co[hv]; c = P.mean(0); top = P[:, 2].max()
    sc = C['groups']['scalp']; S = co[sc & C['inbody']] if (sc & C['inbody']).any() else co[sc]
    return hv, c, top, S

def shell(C, sel_fn, off, iid, kind, mat, hide=False, thick=0, smooth=2):
    co, nrm = C['co'], C['nrm']
    ok = np.array([C['inbody'][i] and sel_fn(i) for i in range(len(co))])
    fs = [f for f in C['faces'] if all(ok[i] for i in f)]
    used = sorted({i for f in fs for i in f}); remap = {v: k for k, v in enumerate(used)}
    off_f = off if callable(off) else (lambda i: off)
    V = np.array([co[i] + nrm[i] * off_f(i) for i in used]); F = [[remap[i] for i in f] for f in fs]
    ob = finish(make_obj(iid, V, F), thick=thick, smooth_iter=smooth)
    Q, uv, tri, zone = mesh_arrays(ob)
    write_item(iid, kind, Q, uv, tri, zone, 'body', mat, sorted(hidden_under(C, used)) if hide else [], uvmode='top' if kind == 'hair' else 'print')
    bpy.data.objects.remove(ob)

def add_strands(iid, sex, n, length, radius, droop, sides=5, segs=7, mat=None, front_cut=.0):
    """twists, locs, box braids: tubes rooted on the scalp, falling under gravity"""
    C = _ctx(sex); hv, c, top, S = head_frame(C)
    rng = np.random.default_rng(7); co, nrm = C['co'], C['nrm']
    sc = np.nonzero(C['groups']['scalp'])[0]
    roots = sc[rng.choice(len(sc), size=min(n, len(sc)), replace=len(sc) < n)]
    V, F = [], []
    for r in roots:
        p0 = co[r] + rng.normal(0, .004, 3); nv = nrm[r]
        if nv[1] < -.55 and p0[2] < top - .05 and front_cut: continue          # keep the face clear
        pts = []; p = p0.copy(); d = nv * .35 + np.array([0, .25, -1.0]) * (1 if droop > .1 else .2) + nv * (0 if droop > .1 else .8); d /= np.linalg.norm(d)
        L = length * (0.85 + .3 * rng.random())
        for s in range(segs + 1):
            pts.append(p.copy()); step = L / segs
            d = d + np.array([0, 0, -droop * (s + 1)]) + rng.normal(0, .03, 3); d /= np.linalg.norm(d); p = p + d * step
            if droop > .1 and s == 0: p = p + nv * radius * 1.2
        base = len(V)
        for s, q in enumerate(pts):
            tng = pts[min(s + 1, segs)] - pts[max(s - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
            u = np.cross(tng, [0, 0, 1]); u = u / (np.linalg.norm(u) + 1e-9) if np.linalg.norm(u) > 1e-3 else np.array([1., 0, 0]); w = np.cross(tng, u)
            rr = radius * (1 - .25 * s / segs)
            for k in range(sides):
                a = 2 * math.pi * k / sides; V.append(q + (u * math.cos(a) + w * math.sin(a)) * rr)
        for s in range(segs):
            for k in range(sides):
                a = base + s * sides + k; b = base + s * sides + (k + 1) % sides; F.append([a, b, b + sides, a + sides])
    ob = make_obj(iid, np.array(V), F)
    Q, uv, tri, zone = mesh_arrays(ob)
    # strands carry their along-strand position in uv.x for shading
    write_item(iid, 'hair', Q, uv, tri, zone, 'body', mat or {'fabric': 'hair'})
    bpy.data.objects.remove(ob)

def build_head(sel):
    want = lambda k: sel in ('all', 'custom', 'head', k)
    for sex in 'mf':
        C = _ctx(sex); hv, c, top, S = head_frame(C); co, nrm = C['co'], C['nrm']; dom = C['dom']
        scalp = C['groups']['scalp']
        lips = co[C['groups']['lips']].mean(0)
        sfx = '' if sex == 'm' else '_f'
        # hairline cap from the scalp group, grown a little toward the temples
        in_cap = lambda i: dom[i] == 'head' and (scalp[i] or (co[i][2] > c[2] + .025 and nrm[i][1] > -.6 and not C['groups']['ears'][i]))
        if want('cap_lowcut' + sfx): shell(C, in_cap, .0015, 'cap_lowcut' + sfx, 'hair', {'fabric': 'lowcut'}, smooth=1)
        if want('cap_cornrows' + sfx): shell(C, in_cap, .003, 'cap_cornrows' + sfx, 'hair', {'fabric': 'cornrows'}, smooth=1)
        if sex == 'm':
            jaw = lambda i: dom[i] in ('head', 'neck_01') and C['inbody'][i] and not C['groups']['lips'][i] and nrm[i][1] < .2 and co[i][2] < lips[2] + .035 and co[i][2] > lips[2] - .11 and co[i][1] < c[1] + .03 and (co[i][2] > lips[2] - .065 or nrm[i][2] < .2)
            mous = lambda i: dom[i] == 'head' and abs(co[i][0]) < .032 and lips[2] + .004 < co[i][2] < lips[2] + .022 and nrm[i][1] < -.3 and not C['groups']['lips'][i]
            goat = lambda i: dom[i] == 'head' and abs(co[i][0]) < .028 and lips[2] - .065 < co[i][2] < lips[2] - .008 and nrm[i][1] < -.2 and not C['groups']['lips'][i]
            if want('beard_stubble'): shell(C, jaw, .0008, 'beard_stubble', 'hair', {'fabric': 'stubble'}, smooth=0)
            if want('beard_full'): shell(C, jaw, lambda i: .004 + .006 * max(0, (lips[2] - co[i][2]) / .08), 'beard_full', 'hair', {'fabric': 'beard'}, smooth=1)
            if want('beard_moustache'): shell(C, mous, .0035, 'beard_moustache', 'hair', {'fabric': 'beard'}, smooth=0)
            if want('beard_goatee'): shell(C, lambda i: goat(i) or mous(i), .004, 'beard_goatee', 'hair', {'fabric': 'beard'}, smooth=0)
        # head-covering shells
        hood = lambda i: dom[i] in ('head', 'neck_01') and C['inbody'][i] and not (nrm[i][1] < -.25 and co[i][2] < c[2] + .045 and co[i][2] > lips[2] - .05 and abs(co[i][0]) < .065)
        if want('hijab' + sfx): shell(C, lambda i: hood(i) or (dom[i] in ('spine_03', 'clavicle_l', 'clavicle_r') and co[i][2] > (C['W'] @ C['bones']['spine_03'].tail_local).z - .06), lambda i: .012 + (.02 if dom[i] != 'head' else 0), 'hijab' + sfx, 'hat', {'fabric': 'crepe'}, hide=False, thick=.003, smooth=3)
        if want('wrap' + sfx): shell(C, lambda i: in_cap(i) and co[i][2] > c[2] - .01, lambda i: .02 + .02 * max(0, (co[i][1] - c[1]) / .1), 'wrap' + sfx, 'hat', {'fabric': 'print'}, thick=.003, smooth=3)
        if want('gele' + sfx): gele(C, 'gele' + sfx)
        if want('fila' + sfx): fila(C, 'fila' + sfx)
        if want('cap' + sfx): ballcap(C, 'cap' + sfx)
        if want('beret' + sfx): beret(C, 'beret' + sfx)
    if want('hair_twists'): add_strands('hair_twists', 'm', 220, .045, .0045, .05, segs=4, mat={'fabric': 'hair'})
    if want('hair_locs'): add_strands('hair_locs', 'm', 110, .26, .0055, .25, segs=8, mat={'fabric': 'hair'}, front_cut=1)
    if want('hair_braids'): add_strands('hair_braids', 'f', 150, .42, .0035, .25, sides=4, segs=9, mat={'fabric': 'braids'}, front_cut=1)
    if want('hair_twists_f'): add_strands('hair_twists_f', 'f', 220, .065, .0045, .06, segs=5, mat={'fabric': 'hair'})

def _head_geo(C):
    hv, c, top, S = head_frame(C); co = C['co']
    P = co[hv]; rx = (P[:, 0].max() - P[:, 0].min()) / 2; ry = (P[:, 1].max() - P[:, 1].min()) / 2
    brow_z = c[2] + .03
    return c, top, rx, ry, brow_z

def _write_geo(C, iid, V, F, mat, smooth=1, thick=.0):
    ob = finish(make_obj(iid, np.array(V), F), thick=thick, smooth_iter=smooth)
    Q, uv, tri, zone = mesh_arrays(ob); write_item(iid, 'hat', Q, uv, tri, zone, 'body', mat, uvmode='print'); bpy.data.objects.remove(ob)

def _ring_tube(cx, cy, z0, z1, rx0, ry0, rx1, ry1, n=32, rows=6, tilt=0., wob=0.):
    V, F = [], []
    for r in range(rows + 1):
        f = r / rows; z = z0 + (z1 - z0) * f; rx = rx0 + (rx1 - rx0) * f; ry = ry0 + (ry1 - ry0) * f
        for k in range(n):
            a = 2 * math.pi * k / n; w = 1 + wob * math.sin(a * 5 + r)
            x, y = math.cos(a) * rx * w, math.sin(a) * ry * w
            V.append((cx + x, cy + y, z + tilt * y))
    for r in range(rows):
        for k in range(n): a, b = r * n + k, r * n + (k + 1) % n; F.append([a, b, b + n, a + n])
    return V, F

def _cap_top(V, F, n, z, cx, cy):
    base = len(V) - n; V.append((cx, cy, z)); ci = len(V) - 1
    for k in range(n): F.append([base + k, base + (k + 1) % n, ci])

def gele(C, iid):
    c, top, rx, ry, brow = _head_geo(C)
    V, F = _ring_tube(c[0], c[1] + .012, brow - .006, top + .02, rx + .014, ry + .016, rx + .04, ry + .045, rows=8, tilt=.26, wob=.05)
    _cap_top(V, F, 32, top + .028, c[0], c[1] + .03)
    # fan: a pleated half-disc standing behind the crown, tilted back ~25 degrees (Blender: +Y is back, +Z up)
    X = np.array([1., 0, 0]); tb = math.radians(25); U = np.array([0, math.sin(tb), math.cos(tb)]); Np = np.cross(X, U)
    O = np.array([c[0], c[1] + ry * .55, top - .01]); base = len(V); na, nr = 49, 7
    for i in range(na):
        a = math.radians(-95 + 190 * i / (na - 1))
        for j in range(nr):
            r = .045 + .13 * j / (nr - 1) * (1 - .25 * abs(math.sin(a)) ** 3)
            pleat = .016 * math.sin(i * math.pi / 2) * (j / (nr - 1))   # accordion folds
            p = O + X * math.sin(a) * r * 1.15 + U * math.cos(a) * r + Np * pleat
            V.append(tuple(p))
    for i in range(na - 1):
        for j in range(nr - 1): q = base + i * nr + j; F.append([q, q + nr, q + nr + 1, q + 1])
    _write_geo(C, iid, V, F, {'fabric': 'aso', 'gele': 1}, thick=.0025, smooth=0)

def fila(C, iid):
    c, top, rx, ry, brow = _head_geo(C)
    V, F = _ring_tube(c[0], c[1] + .004, brow + .008, top + .04, rx + .011, ry + .011, rx + .015, ry + .013, rows=6, tilt=-.12)
    _cap_top(V, F, 32, top + .042, c[0] + .01, c[1])
    _write_geo(C, iid, V, F, {'fabric': 'aso'}, thick=.002)

def ballcap(C, iid):
    c, top, rx, ry, brow = _head_geo(C)
    V, F = [], []; n = 28; rows = 7
    for r in range(rows + 1):
        e = math.pi / 2 * r / rows
        for k in range(n):
            a = 2 * math.pi * k / n; V.append((c[0] + math.cos(a) * (rx + .012) * math.cos(e), c[1] + math.sin(a) * (ry + .012) * math.cos(e), brow + .01 + (top - brow + .015) * math.sin(e)))
    for r in range(rows):
        for k in range(n): a, b = r * n + k, r * n + (k + 1) % n; F.append([a, b, b + n, a + n])
    base = len(V)  # brim toward -Y (the face)
    for i in range(9):
        a = math.radians(-145 + i * 13.75)
        for j in range(3): rr = 1 + .55 * j / 2; V.append((c[0] + math.cos(a) * (rx + .012) * rr, c[1] + math.sin(a) * (ry + .012) * rr, brow + .01 - .006 * j))
    for i in range(8):
        for j in range(2): q = base + i * 3 + j; F.append([q, q + 3, q + 4, q + 1])
    _write_geo(C, iid, V, F, {'fabric': 'twill'}, thick=.002)

def beret(C, iid):
    c, top, rx, ry, brow = _head_geo(C)
    V, F = _ring_tube(c[0] + .01, c[1] + .01, top - .035, top + .012, rx + .01, ry + .01, rx + .045, ry + .045, rows=3, tilt=.12)
    _cap_top(V, F, 32, top + .02, c[0] + .015, c[1] + .01)
    _write_geo(C, iid, V, F, {'fabric': 'wool'}, thick=.003)

def build(sel):
    build_garments(sel); build_head(sel)

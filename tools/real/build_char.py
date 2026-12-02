"""Build one MakeHuman (MPFB2) character headless and export a rigged GLB for Lukuluku Stage.
usage: python build_char.py <spec.json>"""
import sys, json, os, glob, bpy, addon_utils
bpy.utils.extension_path_user = lambda *a, **k: '/home/claude/mh/user'
addon_utils.enable('mpfb', default_set=True)
from mpfb.services.humanservice import HumanService as H
from mpfb.services.targetservice import TargetService as T
A = '/home/claude/mh/sysassets'
spec = json.load(open(sys.argv[1]))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)

macro = T.get_default_macro_info_dict()
for k, v in spec.get('macro', {}).items():
    if k == 'race': macro['race'] = v
    else: macro[k] = v
bm = H.create_human(macro_detail_dict=macro)
for tname, val in spec.get('targets', {}).items():
    T.set_target_value(bm, tname, val) if hasattr(T, 'set_target_value') else None
rig = H.add_builtin_rig(bm, 'game_engine')
H.set_character_skin(f"{A}/skins/{spec['skin']}/{spec['skin']}.mhmat", bm, skin_type='GAMEENGINE')
def mhclo(path, kind):
    f = glob.glob(f'{A}/{path}/*.mhclo') or glob.glob(f'{A}/{path}')
    return H.add_mhclo_asset(f[0], bm, asset_type=kind, subdiv_levels=0, material_type='MAKESKIN')
mhclo('eyes/high-poly', 'Eyes')
for k, kind in [('eyebrows', 'Eyebrows'), ('eyelashes', 'Eyelashes'), ('hair', 'Hair')]:
    if spec.get(k): mhclo(f'{k}/{spec[k]}', kind)
for c in spec.get('clothes', []): mhclo(f'clothes/{c}', 'Clothes')
open(sys.argv[1] + '.objects.txt', 'w').write('\n'.join(f'{o.name} {o.type} {[m.name for m in getattr(o.data, "materials", [])]}' for o in bpy.data.objects))
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1].replace('.json', '.blend'))

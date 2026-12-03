/* Lukuluku Stage: realistic people, assembled in the browser from parts.
   Data (src/cast/real/, built by tools/real/*.py from MakeHuman CC0 assets):
     base.json        shared topology: render vertices, triangles, skin weights, bones
     body_<id>.json   one body type: positions of every base vertex + bone rest transforms
     item_<id>.json   a garment, hairstyle, headwear, facial hair or the eyes, bound to the body surface:
                      each vertex = point on a skin triangle (corners + barycentrics) + offset in that triangle's frame
   A person's existing Stage settings (age, sex, build, heritage, skin tone, hair, headwear, facial hair, outfit,
   colours) pick the body and items, so the prompt text keeps describing exactly what is on screen.
   The blocking figure's invisible joint rig drives the body: every pose, eyeline and pass keeps working. */
import * as THREE from './three.bundle.js';
import { SKIN, COLORS, COSTUMES } from './characters.js';
import { HAND_CURL } from './poseedit.js';

const ROOT = new URL('../cast/real/', import.meta.url).href;
const files = new Map();
const dec = (s, T) => { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export function getJSON(name) {
  if (!files.has(name)) files.set(name, fetch(ROOT + name).then(r => { if (!r.ok) throw new Error('missing ' + name); return r.json(); }));
  return files.get(name);
}
function half(u16) {   // float16 -> float32
  const out = new Float32Array(u16.length);
  for (let i = 0; i < u16.length; i++) { const h = u16[i], e = (h >> 10) & 31, m = h & 1023, sg = h >> 15 ? -1 : 1;
    out[i] = e === 0 ? sg * 5.960464477539063e-8 * m : e === 31 ? (m ? NaN : sg * Infinity) : sg * Math.pow(2, e - 15) * (1 + m / 1024); }
  return out;
}
const texCache = new Map(); const TL = new THREE.TextureLoader();
/* eyes: the item's UVs miss the iris, so colour each eyeball by direction from its own centre instead:
   pupil, iris with a darker limbal ring, and an off-white sclera that greys toward the back */
function eyeColours(g, r) {
  const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
  let cx = 0; for (let i = 0; i < n; i++) cx += p.getX(i); cx /= n;
  const side = (i) => p.getX(i) < cx ? 0 : 1, cen = [new THREE.Vector3(), new THREE.Vector3()], cnt = [0, 0];
  for (let i = 0; i < n; i++) { const s = side(i); cen[s].x += p.getX(i); cen[s].y += p.getY(i); cen[s].z += p.getZ(i); cnt[s]++; }
  cen.forEach((c, s) => c.multiplyScalar(1 / Math.max(1, cnt[s])));
  const iris = new THREE.Color(r.eyeCol || '#3b2416').convertSRGBToLinear(), ring = iris.clone().multiplyScalar(.35), pupil = new THREE.Color(.012, .01, .01), sclera = new THREE.Color(.42, .39, .36), back = new THREE.Color(.2, .18, .17);
  const v = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(cen[side(i)]).normalize(); const a = Math.acos(Math.max(-1, Math.min(1, v.z))) * 180 / Math.PI;
    if (a < 7) c.copy(pupil); else if (a < 19) c.copy(iris).lerp(pupil, Math.max(0, (11 - a) / 4)).multiplyScalar(.85 + .3 * Math.sin(Math.atan2(v.y, v.x) * 23) ** 2);
    else if (a < 23) c.copy(ring); else c.copy(sclera).lerp(back, Math.min(1, (a - 23) / 80));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}
function tex(path, srgb = true) {
  if (!texCache.has(path)) { const t = TL.load(ROOT + path); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.flipY = true; t.anisotropy = 4; texCache.set(path, t); }
  return texCache.get(path);
}

/* ---------- what to wear: Stage settings → parts ---------- */
const RACE = { european: 'eu', 'east-asian': 'ea', 'north-african': 'mx', arab: 'mx', 'south-asian': 'mx', 'latin-american': 'mx', mixed: 'mx' };
const HAIR_ITEM = (f) => ({ lowcut: f ? 'cap_lowcut_f' : 'cap_lowcut', bald: null, afro: 'hair_afro', twists: f ? 'hair_twists_f' : 'hair_twists', locs: 'hair_locs', braids: 'hair_braids',
  cornrows: f ? 'cap_cornrows_f' : 'cap_cornrows', bun: 'hair_ponytail', bob: 'hair_bob', long: 'hair_long', short: 'hair_short' });
const HEADWEAR_ITEM = { fedora: () => 'hat_fedora' };
export function recipe(p) {
  const race = RACE[p.heritage] || 'af', f = p.sex === 'f';
  let build = p.build || 'average';
  if (race !== 'af') build = build === 'heavy' || build === 'broad' ? 'heavy' : 'average';
  if (p.age === 'child' && build === 'broad') build = 'average';
  const toneI = Math.max(0, SKIN.findIndex(s => s.id === p.skin));
  const skinGroup = toneI <= 5 ? 'af' : race === 'ea' ? 'ea' : 'eu';
  const band = { child: 'y', teen: 'y', young: 'y', adult: 'm', elder: 'o' }[p.age] || 'y';
  const C = COSTUMES[p.costume] || COSTUMES.tee_jeans;
  const items = ['eyes', f ? 'brows_f' : 'brows_m', 'lashes', ...((f ? C.realF : C.realM) || C.real || [])];
  const covered = ['hijab', 'gele', 'wrap'].includes(p.headwear);
  const H = HAIR_ITEM(f)[p.hair];
  if (H && !(covered && !['braids', 'locs'].includes(p.hair))) items.push(H);
  if (p.headwear && p.headwear !== 'none') items.push(HEADWEAR_ITEM[p.headwear] ? HEADWEAR_ITEM[p.headwear](f) : p.headwear + (f ? '_f' : ''));
  if (!f && p.facial && p.facial !== 'none') items.push('beard_' + ({ stubble: 'stubble', beard: 'full', moustache: 'moustache', goatee: 'goatee' }[p.facial]));
  const hairCol = p.age === 'elder' ? '#b9b6b0' : race === 'eu' && toneI >= 8 ? '#3a2616' : '#0e0a08';
  return { body: `${race}_${p.sex}_${p.age}_${build}`, skin: `skin_${skinGroup}_${band}_${p.sex}`, tone: SKIN[toneI]?.hex || '#4e2c1e', items: [...new Set(items)], hairCol, eyeCol: race === 'eu' && toneI >= 8 ? '#5a6a5e' : race === 'ea' ? '#2a1a10' : '#3b2416',
    c1: COLORS[p.c1 || C.d[0]] || '#888888', c2: C.oneColour ? (COLORS[p.c1 || C.d[0]] || '#888888') : (COLORS[p.c2 || C.d[1]] || '#888888') };
}
export const recipeKey = (r) => JSON.stringify(r);

/* ---------- fabrics: procedural, so any colour or print costs nothing to download ---------- */
const fabCache = new Map();
function canvasTex(key, w, h, draw) {
  if (fabCache.has(key)) return fabCache.get(key);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  fabCache.set(key, t); return t;
}
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function ankara(c1, c2) {
  return canvasTex('ank' + c1 + c2, 256, 256, (g, w) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, w); const r = rnd(11);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const cx = x * 64 + (y % 2) * 32 + 32, cy = y * 64 + 32;
      g.fillStyle = c2; g.beginPath(); g.arc(cx, cy, 24, 0, 7); g.fill();
      g.fillStyle = '#f1d27a'; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
      g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, 8, 0, 7); g.fill();
      g.strokeStyle = c2; g.lineWidth = 3; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); g.lineTo(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31); g.stroke(); }
    }
    g.fillStyle = '#1a1410'; g.globalAlpha = .08; for (let i = 0; i < 300; i++) g.fillRect(r() * w, r() * w, 2, 2); g.globalAlpha = 1;
  });
}
function aso(c1, c2) {   // hand-woven strip cloth: narrow bands with a contrasting weft stripe
  return canvasTex('aso' + c1 + c2, 256, 256, (g, w) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, w);
    for (let x = 0; x < w; x += 32) { g.fillStyle = c2; g.globalAlpha = .9; g.fillRect(x + 22, 0, 4, w); g.fillStyle = '#e9d9a8'; g.globalAlpha = .55; g.fillRect(x + 27, 0, 1, w); }
    g.globalAlpha = .12; g.fillStyle = '#000'; for (let y = 0; y < w; y += 2) g.fillRect(0, y, w, 1); g.globalAlpha = 1;
  });
}
function lace(c1) {
  return canvasTex('lace' + c1, 256, 256, (g, w) => {
    g.fillStyle = c1; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 64 + 32, cy = y * 64 + 32; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(cx, cy, 22, 8, k * Math.PI / 6, 0, 7); g.stroke(); } }
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + 16 + (y % 2) * 16, y * 32, 3, 0, 7); g.fill(); }
  });
}
function weave(kind) {   // neutral detail for plain fabrics; tinted by vertex colour
  return canvasTex('wv' + kind, 128, 128, (g, w) => {
    const base = { denim: 150, jersey: 138, twill: 140, poplin: 145, fleece: 132, wool: 128, crepe: 140, cotton: 142, senator: 140 }[kind] || 140;
    g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, w, w); const r = rnd(5);
    if (kind === 'denim' || kind === 'twill') { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let i = -w; i < w * 2; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + w, w); g.stroke(); } }
    if (kind === 'poplin' || kind === 'cotton' || kind === 'senator') { g.fillStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < w; i += 2) { g.fillRect(i, 0, 1, w); g.fillRect(0, i, w, 1); } }
    for (let i = 0; i < 900; i++) { const v = r() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},.05)`; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1); }
  });
}
function hairTex(kind) {
  return canvasTex('hair' + kind, 256, 256, (g, w) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, w); const r = rnd(kind.length * 31 + 3);
    if (kind === 'cornrows') { for (let x = 0; x < w; x += 16) { const grad = g.createLinearGradient(x, 0, x + 16, 0); grad.addColorStop(0, '#222'); grad.addColorStop(.5, '#fff'); grad.addColorStop(1, '#222'); g.fillStyle = grad; g.fillRect(x, 0, 16, w); for (let y = 0; y < w; y += 6) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 4 + (y % 12 ? 0 : 4), y, 4, 2); } } return; }
    const n = { lowcut: 14000, stubble: 4500, beard: 16000 }[kind] || 6000, a = { lowcut: .95, stubble: .9, beard: .95 }[kind] || .9;
    for (let i = 0; i < n; i++) { const v = Math.round(255 * a * (.45 + r() * .55)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(r() * w, r() * w, kind === 'beard' ? 2 : 1.6, kind === 'beard' ? 3 : 1.6); }
  });
}
function fabricMaterial(fab, c1, c2, hairCol) {
  if (fab === 'print') return new THREE.MeshStandardMaterial({ map: ankara(c1, c2), roughness: .78, side: THREE.DoubleSide });
  if (fab === 'aso') return new THREE.MeshStandardMaterial({ map: aso(c1, c2), roughness: .62, side: THREE.DoubleSide });
  if (fab === 'lace') return new THREE.MeshStandardMaterial({ map: lace(c1), roughness: .55, side: THREE.DoubleSide });
  if (['lowcut', 'cornrows', 'stubble', 'beard'].includes(fab)) return new THREE.MeshStandardMaterial({ color: hairCol, alphaMap: hairTex(fab), alphaTest: .4, roughness: .85 });
  if (fab === 'hair' || fab === 'braids') return new THREE.MeshStandardMaterial({ color: hairCol, roughness: .7, map: weave('wool') });
  return new THREE.MeshStandardMaterial({ map: weave(fab || 'cotton'), vertexColors: true, side: THREE.DoubleSide,
    roughness: { denim: .9, jersey: .85, fleece: .95, crepe: .7, senator: .6, poplin: .65, wool: .9 }[fab] || .8 });
}

/* ---------- assembly ---------- */
function skinPatch(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.skinW = { value: 0.32 };
    s.fragmentShader = 'uniform float skinW;\n' + s.fragmentShader.replace('#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        `{ float ndl = dot( geometryNormal, directLight.direction ); vec3 w = skinW * vec3( 1.0, 0.42, 0.26 );
           vec3 wd = clamp( ( vec3( ndl ) + w ) / ( 1.0 + w ), 0.0, 1.0 );
           reflectedLight.directDiffuse += directLight.color * wd * BRDF_Lambert( material.diffuseColor ); }`));
  };
  mat.customProgramCacheKey = () => 'lkskin';
}
const lin = (c) => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);

let BASE = null, SKINMETA = null;
async function base() {
  if (BASE) return BASE;
  const [j, meta] = await Promise.all([getJSON('base.json'), getJSON('tex/skin_meta.json')]); SKINMETA = meta;
  BASE = { ...j, rvBase: dec(j.rvBase, Uint16Array), rvUV: dec(j.rvUV, Float32Array), tri: dec(j.tri, Uint16Array), joints: dec(j.joints, Uint8Array), weights: dec(j.weights, Uint8Array) };
  return BASE;
}
async function body(id) {
  const j = await getJSON(`body_${id}.json`);
  if (!j._P) { const q = dec(j.pos, Int16Array); const P = new Float32Array(q.length); for (let i = 0; i < q.length; i++) P[i] = q[i] * j.scale; j._P = P; }
  return j;
}
async function item(id) {
  const j = await getJSON(`item_${id}.json`);
  if (!j._d) j._d = { corner: dec(j.corner, Uint16Array), bary: dec(j.bary, Uint16Array), off: half(dec(j.off, Uint16Array)), uv: half(dec(j.uv, Uint16Array)),
    tri: j.n < 65536 ? dec(j.tri, Uint16Array) : dec(j.tri, Uint32Array), zone: dec(j.zone, Uint8Array), hide: j.hide ? dec(j.hide, Uint16Array) : new Uint16Array(0) };
  return j;
}
function blendSkin(B, corner, bary, n) {   // an item vertex's weights = barycentric blend of its triangle's corners
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), acc = new Map();
  for (let v = 0; v < n; v++) {
    acc.clear(); const b1 = bary[v * 2] / 65535, b2 = bary[v * 2 + 1] / 65535, bw = [1 - b1 - b2, b1, b2];
    for (let c = 0; c < 3; c++) { const bv = corner[v * 3 + c]; for (let k = 0; k < 4; k++) { const w = B.weights[bv * 4 + k] / 255 * bw[c]; if (w > 0) { const jn = B.joints[bv * 4 + k]; acc.set(jn, (acc.get(jn) || 0) + w); } } }
    const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4); const s = top.reduce((a, x) => a + x[1], 0) || 1;
    top.forEach(([jn, w], k) => { si[v * 4 + k] = jn; sw[v * 4 + k] = w / s; });
  }
  return [si, sw];
}
function fitItem(P, d, n) {   // rebuild an item on this body
  const out = new Float32Array(n * 3), A = new THREE.Vector3(), Bv = new THREE.Vector3(), Cv = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), N = new THREE.Vector3(), Tn = new THREE.Vector3(), Bn = new THREE.Vector3();
  for (let v = 0; v < n; v++) {
    const a = d.corner[v * 3], b = d.corner[v * 3 + 1], c = d.corner[v * 3 + 2];
    A.fromArray(P, a * 3); Bv.fromArray(P, b * 3); Cv.fromArray(P, c * 3);
    const w1 = d.bary[v * 2] / 65535, w2 = d.bary[v * 2 + 1] / 65535, w0 = 1 - w1 - w2;
    e1.subVectors(Bv, A); e2.subVectors(Cv, A); N.crossVectors(e1, e2).normalize(); Tn.copy(e1).normalize(); Bn.crossVectors(N, Tn);
    const s = (e1.length() + Bv.distanceTo(Cv) + Cv.distanceTo(A)) / 3;
    const ox = d.off[v * 3] * s, oy = d.off[v * 3 + 1] * s, oz = d.off[v * 3 + 2] * s;
    out[v * 3] = A.x * w0 + Bv.x * w1 + Cv.x * w2 + Tn.x * ox + Bn.x * oy + N.x * oz;
    out[v * 3 + 1] = A.y * w0 + Bv.y * w1 + Cv.y * w2 + Tn.y * ox + Bn.y * oy + N.y * oz;
    out[v * 3 + 2] = A.z * w0 + Bv.z * w1 + Cv.z * w2 + Tn.z * ox + Bn.z * oy + N.z * oz;
  }
  return out;
}
const BOTTOMS = new Set(['jeans', 'trousers', 'shorts', 'joggers', 'scrub_trousers', 'sokoto', 'school_skirt', 'pencil_skirt', 'iro', 'wrapper_m']);
const INNER = new Set(['senator_top']);   // under an agbada, the inner kaftan takes the second colour

export async function assemble(p) {
  const r = recipe(p);
  const B = await base();
  const [bd, ...its] = await Promise.all([body(r.body), ...r.items.map(id => item(id).catch(e => { console.warn('realistic item', id, e.message); return null; }))]);
  const P = bd._P;
  const bones = B.bones.map((nm, i) => { const b = new THREE.Bone(); b.name = nm; const t = bd.rest[i]; b.position.set(t[0], t[1], t[2]); b.quaternion.set(t[3], t[4], t[5], t[6]); return b; });
  const model = new THREE.Group(); model.name = 'realPerson';
  B.parents.forEach((pi, i) => (pi >= 0 ? bones[pi] : model).add(bones[i]));
  model.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  const hidden = new Uint8Array(B.nV); const parts = [];
  for (const it of its) if (it) for (const h of it._d.hide) hidden[h] = 1;
  { // skin: normals per base vertex so UV seams do not show
    const n = B.rvBase.length, pos = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const bv = B.rvBase[i]; pos[i * 3] = P[bv * 3]; pos[i * 3 + 1] = P[bv * 3 + 1]; pos[i * 3 + 2] = P[bv * 3 + 2];
      for (let k = 0; k < 4; k++) { si[i * 4 + k] = B.joints[bv * 4 + k]; sw[i * 4 + k] = B.weights[bv * 4 + k] / 255; } }
    const idx = []; for (let t = 0; t < B.tri.length; t += 3) { const a = B.tri[t], b = B.tri[t + 1], c = B.tri[t + 2]; if (hidden[B.rvBase[a]] && hidden[B.rvBase[b]] && hidden[B.rvBase[c]]) continue; idx.push(a, b, c); }
    const bn = new Float32Array(B.nV * 3), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), A = new THREE.Vector3(), Bb = new THREE.Vector3(), Cc = new THREE.Vector3();
    for (let t = 0; t < B.tri.length; t += 3) { const a = B.rvBase[B.tri[t]], b = B.rvBase[B.tri[t + 1]], c = B.rvBase[B.tri[t + 2]];
      A.fromArray(P, a * 3); Bb.fromArray(P, b * 3); Cc.fromArray(P, c * 3); e1.subVectors(Bb, A); e2.subVectors(Cc, A); e1.cross(e2);
      for (const v of [a, b, c]) { bn[v * 3] += e1.x; bn[v * 3 + 1] += e1.y; bn[v * 3 + 2] += e1.z; } }
    const nrm = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const bv = B.rvBase[i]; A.fromArray(bn, bv * 3).normalize(); nrm[i * 3] = A.x; nrm[i * 3 + 1] = A.y; nrm[i * 3 + 2] = A.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(B.rvUV, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(idx);
    const m = new THREE.MeshStandardMaterial({ map: tex(`tex/${r.skin}.webp`), roughness: .62 });
    const mean = SKINMETA[r.skin] || [.4, .23, .16], want = new THREE.Color(r.tone);   // tint the texture toward the chosen tone (want is linear already)
    m.color.setRGB(Math.min(2.4, want.r / lin(mean[0])), Math.min(2.4, want.g / lin(mean[1])), Math.min(2.4, want.b / lin(mean[2])));
    skinPatch(m); parts.push(['skin', g, m]);
  }
  its.forEach((it, k) => {
    if (!it) return; const d = it._d, n = it.n, id = r.items[k], M = it.mat || {};
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(fitItem(P, d, n), 3)); g.setIndex(new THREE.BufferAttribute(d.tri, 1)); g.computeVertexNormals();
    const [si, sw] = blendSkin(B, d.corner, d.bary, n); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    const bottom = BOTTOMS.has(id), cA = bottom || INNER.has(id) ? r.c2 : r.c1, cB = bottom ? r.c1 : r.c2;
    let m;
    if (M.tex) {   // MakeHuman texture: detail kept as luminance, tinted by zone colour
      g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
      if (it.kind === 'eyes') { eyeColours(g, r); m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12 }); }
      else if (['hair', 'brows', 'lashes'].includes(it.kind)) m = new THREE.MeshStandardMaterial({ map: tex(M.tex), color: new THREE.Color(r.hairCol).multiplyScalar(2), alphaTest: .4, side: THREE.DoubleSide, roughness: .75 });
      else {
        const col = new Float32Array(n * 3), z1 = new THREE.Color(r.c1).multiplyScalar(1.9), z0 = new THREE.Color(r.c2).multiplyScalar(1.9), sh = new THREE.Color('#2a2622').multiplyScalar(1.9);
        const one = new THREE.Color(1, 1, 1);
        for (let v = 0; v < n; v++) { const c = M.keep ? one : d.zone[v] ? z1 : z0; col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        m = new THREE.MeshStandardMaterial({ map: tex(M.tex), vertexColors: true, roughness: it.kind === 'shoes' ? .45 : .82, side: THREE.DoubleSide });
        if (M.normal) m.normalMap = tex(M.normal, false);
      }
    } else {
      g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
      const col = new Float32Array(n * 3), c = new THREE.Color(cA).multiplyScalar(1.85);
      for (let v = 0; v < n; v++) { col[v * 3] = c.r; col[v * 3 + 1] = c.g; col[v * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m = fabricMaterial(M.fabric, cA, cB, r.hairCol);
    }
    parts.push([id, g, m]);
  });
  for (const [id, g, m] of parts) {
    const sm = new THREE.SkinnedMesh(g, m); sm.name = id; sm.castShadow = sm.receiveShadow = true; sm.frustumCulled = false;
    sm.bind(skeleton, new THREE.Matrix4()); model.add(sm);
  }
  return { model, skeleton, bones, recipe: r };
}

/* ---------- drive the body from the blocking figure's joint rig ----------
   Each Stage joint holds a rotation D relative to rest, in a frame aligned with the character (Y up, facing +Z).
   For each bone with corrected rest orientation R'b and parent R'p:  q = R'p⁻¹ · D · R'b  (D = identity if unmapped). */
const MAP = { hips: 'pelvis', spine: 'spine_01', chest: 'spine_03', neck: 'neck_01', head: 'head',
  uaL: 'upperarm_l', faL: 'lowerarm_l', handL: 'hand_l', uaR: 'upperarm_r', faR: 'lowerarm_r', handR: 'hand_r',
  thL: 'thigh_l', shL: 'calf_l', footL: 'foot_l', thR: 'thigh_r', shR: 'calf_r', footR: 'foot_r' };

export async function attachReal(root) {
  const p = root.userData.p; const want = recipeKey(recipe(p)); root.userData.realWanted = want;
  const A = await assemble(p);
  if (root.userData.realWanted !== want) return false;
  const { model, bones } = A;
  const H = root.userData.H; const bb = new THREE.Box3();
  model.traverse(o => { if (o.isMesh && o.name === 'skin') bb.expandByObject(o); });
  const k = H / Math.max(.3, bb.max.y - bb.min.y); model.scale.setScalar(k); model.updateMatrixWorld(true);
  const inv = new THREE.Quaternion().copy(model.getWorldQuaternion(new THREE.Quaternion())).invert();
  const R = new Map(); for (const b of bones) R.set(b, inv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())));
  const R0 = new Map(R);
  const byName = Object.fromEntries(bones.map(b => [b.name, b]));
  for (const side of ['l', 'r']) for (const [a, b] of [['upperarm', 'lowerarm'], ['lowerarm', 'hand'], ['thigh', 'calf'], ['calf', 'foot']]) {
    const Ab = byName[a + '_' + side], Bb = byName[b + '_' + side]; if (!Ab || !Bb) continue;
    const dir = Bb.getWorldPosition(new THREE.Vector3()).sub(Ab.getWorldPosition(new THREE.Vector3())).applyQuaternion(inv).normalize();
    const acc = R.get(Ab).clone().multiply(inv.clone().multiply(Ab.getWorldQuaternion(new THREE.Quaternion())).invert());
    const C = new THREE.Quaternion().setFromUnitVectors(dir.applyQuaternion(acc), new THREE.Vector3(0, -1, 0));
    Ab.traverse(x => { if (x.isBone) R.set(x, C.clone().multiply(R.get(x))); });
  }
  // finger curl axes in the straightened rest frame: bend each phalanx toward the palm (palms face the thighs at rest)
  const fingers = [];
  for (const b of bones) {
    const m = /^(thumb|index|middle|ring|pinky)_0([123])_([lr])$/.exec(b.name); if (!m) continue;
    const child = b.children.find(c => c.isBone) || null; const from = b.getWorldPosition(new THREE.Vector3());
    const to = child ? child.getWorldPosition(new THREE.Vector3()) : from.clone().add(from.clone().sub(b.parent.getWorldPosition(new THREE.Vector3())));
    const corr = R.get(b).clone().multiply(R0.get(b).clone().invert());
    const dir = to.sub(from).applyQuaternion(inv).applyQuaternion(corr).normalize();
    const palm = new THREE.Vector3(m[3] === 'l' ? -1 : 1, 0, m[1] === 'thumb' ? .6 : 0).normalize();
    const axis = new THREE.Vector3().crossVectors(dir, palm).normalize();
    fingers.push({ b, finger: m[1], k: +m[2] - 1, side: m[3] === 'l' ? 'L' : 'R', axis });
  }
  // a top bone's non-bone parent, in the model's own frame: fixed here, before the model joins the character, so turning the character turns the body
  const P0 = new Map(); for (const b of bones) if (!(b.parent && b.parent.isBone)) P0.set(b, inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion())));
  const parentR = (b) => b.parent && b.parent.isBone ? R.get(b.parent) : P0.get(b);
  const pelvis = byName.pelvis;
  const pelvisRest = pelvis.position.clone(), pelvisH = pelvis.getWorldPosition(new THREE.Vector3()).y - model.getWorldPosition(new THREE.Vector3()).y;
  if (root.userData.real) root.remove(root.userData.real.model);
  root.userData.real = { model, bones, R, parentR, byName, pelvis, pelvisRest, pelvisH, recipe: A.recipe, fingers };
  root.traverse(o => { if (o.isMesh && !o.userData.realPart && !o.userData.prop) o.visible = false; });
  model.traverse(o => { o.userData.owner = root.userData.owner ?? root.userData.id; o.userData.realPart = true; });
  root.add(model); syncReal(root);
  return true;
}
export function detachReal(root) {
  root.userData.realWanted = null; if (!root.userData.real) return;
  root.remove(root.userData.real.model); root.userData.real = null;
  root.traverse(o => { if (o.isMesh && !o.userData.realPart) o.visible = true; });
}

const _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4();
export function syncReal(root) {
  const S = root.userData.real; if (!S) return; const J = root.userData.J, rest = root.userData.rest;
  const D = {}; for (const [j, bn] of Object.entries(MAP)) if (J[j]) D[bn] = rest[j].clone().invert().multiply(J[j].quaternion);
  const hands = { ...(root.userData.layerHands || {}), ...((root.userData.p && root.userData.p.poseEdit && root.userData.p.poseEdit.hands) || {}) };
  for (const f of S.fingers) { const shape = HAND_CURL[hands[f.side] || 'relaxed'] || HAND_CURL.relaxed; D[f.b.name] = new THREE.Quaternion().setFromAxisAngle(f.axis, (shape[f.finger][f.k] || 0) * Math.PI / 180); }
  for (const b of S.bones) { _d.copy(D[b.name] || _q.identity()); b.quaternion.copy(S.parentR(b)).invert().multiply(_d).multiply(S.R.get(b)); }
  const hips = J.hips, ratio = S.pelvisH / root.userData.hipRestY;
  _p.set(hips.position.x, hips.position.y - root.userData.hipRestY, hips.position.z).multiplyScalar(ratio);
  S.model.updateMatrixWorld(true);
  const par = S.pelvis.parent; _m.copy(par.matrixWorld).invert();
  const restW = S.pelvisRest.clone().applyMatrix4(par.matrixWorld);
  const offW = _p.clone().multiplyScalar(root.getWorldScale(new THREE.Vector3()).y).applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
  S.pelvis.position.copy(restW.add(offW).applyMatrix4(_m));
}

/* ---------- library: fetched quietly in the background, then kept for offline use ---------- */
export async function prefetchAll(onProgress) {
  const idx = await getJSON('index.json'); let done = 0;
  for (const f of idx.files) { try { if (f.endsWith('.json')) await getJSON(f); else await fetch(ROOT + f); } catch (e) { } onProgress && onProgress(++done, idx.files.length); }
  return idx.files.length;
}

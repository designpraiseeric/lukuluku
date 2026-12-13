/* Lukuluku Stage — set blocking kit and preset sets. Everything is plain JSON so it saves, undoes and exports. */
import * as THREE from './three.bundle.js';
import { OUTDOOR_KIT, buildOutdoor, outdoorPresets } from './outdoor.js';
import { LOCATION_KIT, buildLocation, locationPresets } from './locations.js';

export const KIT = {
  slab: { label: 'Slab / block', size: [1, 1, 1], color: '#8a8580' },
  wall: { label: 'Wall', size: [4, 2.8, .12], color: '#b9b2a6' },
  doorwall: { label: 'Wall with door', size: [4, 2.8, .12], color: '#b9b2a6' },
  windowwall: { label: 'Wall with window', size: [4, 2.8, .12], color: '#b9b2a6' },
  floor: { label: 'Floor / platform', size: [6, .1, 6], color: '#6d5f52' },
  step: { label: 'Steps', size: [2, .45, .9], color: '#8a8580' },
  column: { label: 'Column / pole', size: [.3, 2.8, .3], color: '#9a958e' },
  table: { label: 'Table', size: [1.4, .75, .8], color: '#6b4a30' },
  chair: { label: 'Chair', size: [.48, .9, .5], color: '#5b4030' },
  stool: { label: 'Stool', size: [.38, .45, .38], color: '#6b4a30' },
  sofa: { label: 'Sofa', size: [2.0, .85, .85], color: '#6b2e30' },
  bed: { label: 'Bed', size: [1.6, .55, 2.0], color: '#d8d2c8' },
  desk: { label: 'Desk + monitor', size: [1.4, .75, .7], color: '#c9c3b8' },
  pew: { label: 'Pew / bench', size: [2.6, .9, .5], color: '#6b4a30' },
  car: { label: 'Car (blocking)', size: [1.8, 1.45, 4.4], color: '#2a3c5a' },
  bus: { label: 'Danfo bus', size: [1.9, 2.1, 4.8], color: '#e3b21b' },
  tree: { label: 'Tree / plant', size: [1.6, 3.2, 1.6], color: '#2f5a2a' },
  stall: { label: 'Market stall', size: [2.4, 2.3, 1.4], color: '#2a5fa8' },
  lamp: { label: 'Table lamp', size: [.35, .6, .35], color: '#e8dcc0', light: { kind: 'point', color: '#ffc98a', I: 1.2, K: 2700 } },
  bedside: { label: 'Bedside lamp', size: [.28, .45, .28], color: '#efe4cc', light: { kind: 'point', color: '#ffc98a', I: .8, K: 2700 } },
  phone: { label: 'Phone screen', size: [.075, .15, .01], color: '#cfe0ff', light: { kind: 'point', color: '#cfe0ff', I: .12, K: 6500 } },
  fire: { label: 'Fire / brazier', size: [.5, .4, .5], color: '#3a2a20', light: { kind: 'point', color: '#ff8a2a', I: 6, K: 1900, flicker: 'fire' } },
  floorlamp: { label: 'Floor lamp', size: [.45, 1.7, .45], color: '#e8dcc0', light: { kind: 'point', color: '#ffc98a', I: 2.5, K: 2700 } },
  bulb: { label: 'Hanging bulb', size: [.12, .5, .12], color: '#fff1d6', light: { kind: 'point', color: '#ffd29a', I: 4 } },
  tube: { label: 'Fluorescent tube', size: [1.2, .06, .12], color: '#eaf4ea', light: { kind: 'rect', color: '#e6f5e4', I: 8 } },
  streetlight: { label: 'Streetlight', size: [.3, 5.5, 1.2], color: '#555', light: { kind: 'spot', color: '#ffb35c', I: 120 } },
  neon: { label: 'Neon sign', size: [1.2, .4, .06], color: '#ff3aa8', light: { kind: 'rect', color: '#ff3aa8', I: 10 } },
  tv: { label: 'TV / screen', size: [1.1, .65, .08], color: '#7fb2ff', light: { kind: 'rect', color: '#8fb6ff', I: 4 } },
  candle: { label: 'Candle', size: [.06, .25, .06], color: '#f2e6c8', light: { kind: 'point', color: '#ff9a3a', I: .5, K: 1850, flicker: 'candle' } },
  windowlight: { label: 'Window light (sun/sky)', size: [1.6, 1.4, .05], color: '#dfe9ff', light: { kind: 'spotsun', color: '#fff2dc', I: 300 } },
  // film lights: off-camera sources, hidden from the shot camera by default
  ledpanel: { label: 'LED panel', size: [.6, .6, .06], color: '#202022', film: 1, light: { kind: 'spot', color: '#ffffff', I: 18, K: 5600, beam: 110, soft: .5 } },
  fresnel: { label: 'Fresnel', size: [.3, .3, .35], color: '#1c1c1e', film: 1, light: { kind: 'spot', color: '#ffffff', I: 40, K: 3200, beam: 30, soft: .25 } },
  softbox: { label: 'Softbox', size: [.9, .9, .5], color: '#f2f2f2', film: 1, light: { kind: 'spot', color: '#ffffff', I: 22, K: 5600, beam: 120, soft: 1 } },
  tubelight: { label: 'Tube light (RGB)', size: [1.2, .05, .05], color: '#ececec', film: 1, light: { kind: 'point', color: '#ffffff', I: 3, K: 5600 } },
  bounce: { label: 'Bounce board', size: [1.0, 1.0, .03], color: '#f4f4f0', film: 1, light: { kind: 'spot', color: '#ffffff', I: 5, K: 5000, beam: 150, soft: 1 } },
  hmi: { label: 'HMI (sun through window)', size: [.5, .5, .6], color: '#2a2a2c', film: 1, light: { kind: 'spot', color: '#ffffff', I: 220, K: 5600, beam: 22, soft: .15 } },
  // grip: on stands, hidden from the shot camera like film lights. A flag blocks light (it casts shadows); a net cuts the
  // lights it sits in front of by its stops; a diffusion frame softens them and cuts a stop.
  flag: { label: 'Flag (floppy, black)', size: [.6, .75, .02], color: '#111111', grip: 'flag' },
  negfill: { label: 'Negative fill (4×4, black)', size: [1.2, 1.2, .02], color: '#0c0c0c', grip: 'flag' },
  net: { label: 'Net, single (−½ stop)', size: [.6, .75, .02], color: '#2a2a2a', grip: 'net', cut: -.5 },
  dnet: { label: 'Net, double (−1 stop)', size: [.6, .75, .02], color: '#1e1e1e', grip: 'net', cut: -1 },
  diff: { label: 'Diffusion frame (½ grid, −1 stop)', size: [1.2, 1.2, .02], color: '#f4f4f2', grip: 'diff', cut: -1, soft: .95 },
};
/* real fixtures, indie first. type = the light it builds on; W = power (sets output against the type's reference), K = fixed
   colour temperature or [min, max] for bi-colour / RGB units; beam and soft as rigged (bare or with its usual modifier). */
export const FIX_REF = { ledpanel: 60, softbox: 150, fresnel: 300, tubelight: 20, hmi: 1200 };
export const FIXTURES = {
  godox_sl60:  { brand: 'Godox', name: 'Godox SL60W (with softbox)', type: 'softbox', W: 60, K: 5600 },
  godox_sl150: { brand: 'Godox', name: 'Godox SL150 II (with softbox)', type: 'softbox', W: 150, K: 5600 },
  godox_ul150: { brand: 'Godox', name: 'Godox UL150 (with softbox)', type: 'softbox', W: 150, K: 5600 },
  godox_led500:{ brand: 'Godox', name: 'Godox LED500 bi-colour panel', type: 'ledpanel', W: 30, K: [3300, 5600], beam: 60 },
  godox_tl60:  { brand: 'Godox', name: 'Godox TL60 RGB tube', type: 'tubelight', W: 20, K: [2700, 6500], rgb: 1 },
  amaran_60x:  { brand: 'Amaran', name: 'Amaran 60x S (with softbox)', type: 'softbox', W: 60, K: [2700, 6500] },
  amaran_100d: { brand: 'Amaran', name: 'Amaran 100d (with softbox)', type: 'softbox', W: 100, K: 5600 },
  amaran_100x: { brand: 'Amaran', name: 'Amaran 100x (with softbox)', type: 'softbox', W: 100, K: [2700, 6500] },
  amaran_200d: { brand: 'Amaran', name: 'Amaran 200d (with softbox)', type: 'softbox', W: 200, K: 5600 },
  amaran_200x: { brand: 'Amaran', name: 'Amaran 200x (with softbox)', type: 'softbox', W: 200, K: [2700, 6500] },
  amaran_p60x: { brand: 'Amaran', name: 'Amaran P60x panel', type: 'ledpanel', W: 60, K: [3200, 6500] },
  nanlite_f60: { brand: 'Nanlite', name: 'Nanlite Forza 60 (with softbox)', type: 'softbox', W: 60, K: 5600 },
  nanlite_f150:{ brand: 'Nanlite', name: 'Nanlite Forza 150 (with softbox)', type: 'softbox', W: 150, K: 5600 },
  nanlite_pt15:{ brand: 'Nanlite', name: 'Nanlite PavoTube II 15C (2 ft)', type: 'tubelight', W: 10, K: [2700, 7500], rgb: 1 },
  nanlite_pt30:{ brand: 'Nanlite', name: 'Nanlite PavoTube II 30C (4 ft)', type: 'tubelight', W: 20, K: [2700, 7500], rgb: 1 },
  ap_300d:     { brand: 'Aputure', name: 'Aputure LS 300d II (with Light Dome)', type: 'softbox', W: 300, K: 5600 },
  ap_600d:     { brand: 'Aputure', name: 'Aputure LS 600d Pro (with Light Dome)', type: 'softbox', W: 600, K: 5600 },
  ap_p300c:    { brand: 'Aputure', name: 'Aputure Nova P300c panel', type: 'ledpanel', W: 300, K: [2300, 10000], rgb: 1 },
  arri_s60:    { brand: 'ARRI', name: 'ARRI SkyPanel S60-C', type: 'ledpanel', W: 450, K: [2800, 10000], rgb: 1 },
  arri_650:    { brand: 'ARRI', name: 'ARRI 650 Plus tungsten fresnel', type: 'fresnel', W: 650, K: 3200, beam: 30 },
  arri_m18:    { brand: 'ARRI', name: 'ARRI M18 HMI', type: 'hmi', W: 1800, K: 5600 },
  gen_1k:      { brand: 'Generic', name: '1K tungsten fresnel (redhead / Mole)', type: 'fresnel', W: 1000, K: 3200, beam: 36 },
  gen_work:    { brand: 'Generic', name: '500 W halogen work light', type: 'fresnel', W: 500, K: 3000, beam: 90, soft: .35 },
};
/* apply a fixture to a light object: type, unit name, output, colour temperature, beam, softness */
export function applyFixture(o, id) { const F = FIXTURES[id]; if (!F) return false; o.type = F.type; o.fixtureId = id; o.unit = F.name;
  o.stops = Math.max(-4, Math.min(4, Math.round(Math.log2(F.W / FIX_REF[F.type]) * 2) / 2));
  const K = Array.isArray(F.K) ? Math.min(F.K[1], Math.max(F.K[0], o.kelvin || 5600)) : F.K; o.kelvin = K;
  if (F.beam) o.beam = F.beam; else delete o.beam; if (F.soft != null) o.soft = F.soft; else delete o.soft; o.size = [...KIT[F.type].size]; o.color = KIT[F.type].color; return true; }
export const fixtureRange = (o) => { const F = FIXTURES[o.fixtureId]; return F ? (Array.isArray(F.K) ? F.K : [F.K, F.K]) : null; };
Object.assign(KIT, OUTDOOR_KIT, LOCATION_KIT);
let BUILD_NIGHT = false; export const setBuildNight = (v) => { BUILD_NIGHT = !!v; };
export const isLight = (t) => !!(KIT[t] && KIT[t].light);
export const GELS = { none: ['No gel', '#ffffff'], cto: ['Full CTO', '#ffb46b'], hcto: ['½ CTO', '#ffd1a1'], ctb: ['Full CTB', '#9fbfff'], hctb: ['½ CTB', '#c6d8ff'],
  green: ['Plus green', '#c8ffb0'], magenta: ['Minus green (magenta)', '#ffb6e6'], red: ['Red', '#ff4a3a'], blue: ['Blue', '#3a6aff'], amber: ['Amber', '#ffb03a'], teal: ['Teal', '#3ae0d0'], purple: ['Purple', '#a050ff'] };
export function kelvinRGB(K) {   // black-body approximation (Tanner Helland), returns a THREE.Color in sRGB
  const t = K / 100; let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -.1332); g = 288.12 * Math.pow(t - 60, -.0755); b = 255; }
  const c = (v) => Math.min(255, Math.max(0, v)) / 255; return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}
export function lightState(o) {   // what a light object is doing, with defaults (old projects used I: 0 to mean 'off')
  const L = KIT[o.type].light; if (!L) return null;
  return { on: o.on ?? (o.I !== 0), stops: (o.stops || 0) + (o.gripStops || 0), gripStops: o.gripStops || 0, K: o.kelvin ?? L.K ?? null, gel: o.gel || 'none', soft: Math.max(o.soft ?? L.soft ?? .5, o.gripSoft || 0), beam: o.beam ?? L.beam ?? 60,
    shadow: o.shadow ?? (L.kind !== 'point' || !!KIT[o.type].film), fixture: o.fixture ?? !KIT[o.type].film, flicker: o.flicker ?? L.flicker ?? 'none', base: (o.I && o.I > 0 ? o.I : L.I), film: !!KIT[o.type].film };
}
export function lightColor(o) {
  const S = lightState(o), L = KIT[o.type].light;
  const c = o.lightColor ? new THREE.Color(o.lightColor) : S.K ? kelvinRGB(S.K) : new THREE.Color(L.color);
  if (S.gel !== 'none' && GELS[S.gel]) c.multiply(new THREE.Color(GELS[S.gel][1]));
  return c;
}

const std = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function B(g, w, h, d, m, x, y, z) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; }
function Cy(g, rt, rb, h, m, x, y, z, seg = 18) { const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); me.position.set(x, y, z); me.castShadow = me.receiveShadow = true; g.add(me); return me; }
const emissive = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: .9 });

let OID = 1;
export const newObj = (type, over = {}) => Object.assign({ id: 'o' + (OID++), type, pos: [0, 0, 0], rotY: 0, size: [...KIT[type].size], color: KIT[type].color, label: KIT[type].label }, over);

/* Build the meshes for one object. Origin: centre of footprint at floor level. */
export function buildObject(o) {
  const g = new THREE.Group(); g.userData.kind = 'set'; const [w, h, d] = o.size; const m = std(o.color);
  const T = o.type;
  if (T === 'slab' || T === 'wall') B(g, w, h, d, m, 0, h / 2, 0);
  else if (T === 'floor') B(g, w, h, d, m, 0, h / 2, 0);
  else if (T === 'doorwall') { const dw = Math.min(1.0, w * .4), dh = Math.min(2.15, h * .8), x0 = o.doorX ?? 0; B(g, (w / 2 + x0 - dw / 2), h, d, m, (-w / 2 + (x0 - dw / 2)) / 2, h / 2, 0); B(g, (w / 2 - x0 - dw / 2), h, d, m, (w / 2 + (x0 + dw / 2)) / 2, h / 2, 0); B(g, dw, h - dh, d, m, x0, (h + dh) / 2, 0); const fr = std('#3a2a20', .6); B(g, .06, dh, d + .04, fr, x0 - dw / 2, dh / 2, 0); B(g, .06, dh, d + .04, fr, x0 + dw / 2, dh / 2, 0); B(g, dw + .12, .06, d + .04, fr, x0, dh, 0); }
  else if (T === 'windowwall') { const ww = Math.min(1.6, w * .5), wh = 1.3, sill = .9, x0 = o.winX ?? 0; B(g, w / 2 + x0 - ww / 2, h, d, m, (-w / 2 + x0 - ww / 2) / 2, h / 2, 0); B(g, w / 2 - x0 - ww / 2, h, d, m, (w / 2 + x0 + ww / 2) / 2, h / 2, 0); B(g, ww, sill, d, m, x0, sill / 2, 0); B(g, ww, h - sill - wh, d, m, x0, (h + sill + wh) / 2, 0); const fr = std('#e8e4dc', .5); B(g, .05, wh, d + .03, fr, x0, sill + wh / 2, 0); B(g, ww, .05, d + .03, fr, x0, sill + wh / 2, 0);
    if (o.blinds) for (let i = 0; i < 12; i++) B(g, ww, .03, .02, std('#d9d4ca'), x0, sill + .06 + i * wh / 12, d / 2 + .03);
    if (o.curtains) { const cm = std(o.curtains, .9); B(g, .35, h * .85, .05, cm, x0 - ww / 2 - .1, h * .45, d / 2 + .08); B(g, .35, h * .85, .05, cm, x0 + ww / 2 + .1, h * .45, d / 2 + .08); }
    g.userData.window = { x: x0, y: sill + wh / 2, w: ww, h: wh }; }
  else if (T === 'step') { const n = 3; for (let i = 0; i < n; i++) B(g, w, h * (i + 1) / n, d / n, m, 0, h * (i + 1) / n / 2, d / 2 - d / n * (i + .5)); }
  else if (T === 'column') Cy(g, w / 2, w / 2, h, m, 0, h / 2, 0);
  else if (T === 'table') { B(g, w, .05, d, m, 0, h - .025, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, .05, h - .05, .05, m, sx * (w / 2 - .06), (h - .05) / 2, sz * (d / 2 - .06)); }
  else if (T === 'chair') { B(g, w, .05, d, m, 0, .45, 0); B(g, w, h - .45, .04, m, 0, .45 + (h - .45) / 2, -d / 2 + .02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, .04, .45, .04, m, sx * (w / 2 - .03), .225, sz * (d / 2 - .03)); }
  else if (T === 'stool') { Cy(g, w / 2, w / 2, .05, m, 0, h - .025, 0); for (let i = 0; i < 3; i++) { const a = i * 2.09; B(g, .04, h - .05, .04, m, Math.cos(a) * w * .35, (h - .05) / 2, Math.sin(a) * w * .35); } }
  else if (T === 'sofa') { const seat = .42; B(g, w, seat, d, m, 0, seat / 2, 0); B(g, w, h - seat, .2, m, 0, seat + (h - seat) / 2, -d / 2 + .1); for (const s of [-1, 1]) B(g, .18, .62, d, m, s * (w / 2 - .09), .31, 0); }
  else if (T === 'bed') { B(g, w, h * .7, d, std('#4a3426'), 0, h * .35, 0); B(g, w - .05, .18, d - .05, m, 0, h * .7 + .09, 0); B(g, w, 1.0, .08, std('#4a3426'), 0, .5, -d / 2); B(g, w * .4, .12, .35, std('#f0ece4'), -w * .25, h * .7 + .24, -d / 2 + .3); B(g, w * .4, .12, .35, std('#f0ece4'), w * .25, h * .7 + .24, -d / 2 + .3); }
  else if (T === 'desk') { B(g, w, .04, d, m, 0, h - .02, 0); B(g, .04, h, d, m, -w / 2 + .02, h / 2, 0); B(g, .04, h, d, m, w / 2 - .02, h / 2, 0); B(g, .55, .34, .03, emissive('#a9c9ff', .22), 0, h + .28, -d / 2 + .15); B(g, .05, .1, .05, std('#222'), 0, h + .06, -d / 2 + .15); B(g, .45, .02, .15, std('#222'), 0, h + .01, .05); }
  else if (T === 'pew') { B(g, w, .05, d * .8, m, 0, .45, .05); B(g, w, h - .45, .05, m, 0, .45 + (h - .45) / 2, -d / 2 + .03); for (const s of [-1, 1]) B(g, .06, h, d, m, s * (w / 2 - .03), h / 2, 0); }
  else if (T === 'car') { const body = std(o.color, .35, .6); B(g, w, .55, d, body, 0, .55, 0); B(g, w * .9, .5, d * .5, std('#121820', .1, .3), 0, 1.08, -d * .05); B(g, w * .9, .05, d * .5, body, 0, h - .03, -d * .05); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = Cy(g, .33, .33, .22, std('#111', .7), sx * (w / 2 - .05), .33, sz * (d / 2 - .8)); t.rotation.z = Math.PI / 2; } B(g, w * .8, .1, .05, emissive('#fff4d6', 2), 0, .62, d / 2); B(g, w * .8, .08, .05, emissive('#ff2a1a', 1.5), 0, .66, -d / 2); }
  else if (T === 'bus') { const body = std(o.color, .45, .3); B(g, w, h - .45, d, body, 0, .45 + (h - .45) / 2, 0); for (const s of [-1, 1]) { B(g, .02, .5, d * .8, std('#141414', .1), s * (w / 2 + .01), 1.5, 0); B(g, .03, .12, d, std('#111'), s * (w / 2 + .01), 1.0, 0); } B(g, w * .9, .6, .02, std('#141414', .1), 0, 1.55, d / 2 + .01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const t = Cy(g, .36, .36, .24, std('#111', .7), sx * (w / 2 - .08), .36, sz * (d / 2 - .9)); t.rotation.z = Math.PI / 2; } B(g, w * .8, .1, .05, emissive('#fff4d6', 2), 0, .7, d / 2 + .01); }
  else if (T === 'tree') { Cy(g, .1, .15, h * .5, std('#4a3424'), 0, h * .25, 0); const lm = std(o.color, .9); for (const [x, y, z, r] of [[0, .7, 0, .5], [.3, .6, .2, .35], [-.3, .62, -.1, .38], [0, .85, -.2, .32]]) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(w * r, 1), lm); s.position.set(x * w, y * h, z * w); s.castShadow = s.receiveShadow = true; g.add(s); } }
  else if (T === 'stall') { const wood = std('#6b4a30'); B(g, w, .05, d, wood, 0, .85, 0); B(g, w, .85, .03, wood, 0, .425, d / 2); for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(g, .06, h, .06, wood, sx * (w / 2 - .05), h / 2, sz * (d / 2 - .05)); const roof = B(g, w + .5, .03, d + .7, std(o.color, .7), 0, h + .05, .1); roof.rotation.x = .12; const cols = ['#c0281f', '#d9682a', '#e8b627', '#3f8a2e']; for (let i = 0; i < 4; i++) { B(g, .45, .18, .35, std('#8a6a40'), -w / 2 + .35 + i * .55, .96, 0); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), std(cols[i], .5)); s.position.set(-w / 2 + .22 + i * .55 + (k % 3) * .12, 1.08 + Math.floor(k / 3) * .05, -.06 + (k % 2) * .1); s.castShadow = true; g.add(s); } } }
  else if (T === 'lamp') { Cy(g, .03, .07, .02, std('#8a6a30', .35, .8), 0, .01, 0); Cy(g, .015, .015, h * .6, std('#8a6a30', .35, .8), 0, h * .3, 0); const sh = Cy(g, w * .28, w * .5, h * .4, new THREE.MeshStandardMaterial({ color: o.color, emissive: '#ffd9a0', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: .9 }), 0, h * .8, 0); sh.geometry = new THREE.CylinderGeometry(w * .28, w * .5, h * .4, 24, 1, true); g.userData.glow = sh; g.userData.lightPos = [0, h * .75, 0]; }
  else if (T === 'floorlamp') { Cy(g, .14, .16, .03, std('#222', .4, .6), 0, .015, 0); Cy(g, .015, .015, h * .82, std('#222', .4, .6), 0, h * .41, 0); const sh = Cy(g, w * .3, w * .5, h * .2, new THREE.MeshStandardMaterial({ color: o.color, emissive: '#ffd9a0', emissiveIntensity: 0, side: THREE.DoubleSide, roughness: .9 }), 0, h * .9, 0); sh.geometry = new THREE.CylinderGeometry(w * .3, w * .5, h * .2, 24, 1, true); g.userData.glow = sh; g.userData.lightPos = [0, h * .88, 0]; }
  else if (T === 'bulb') { const y0 = o.hang ?? 2.5; Cy(g, .005, .005, h, std('#111'), 0, y0 + h / 2, 0); const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), emissive(o.color, 0)); b.position.set(0, y0, 0); g.add(b); g.userData.glow = b; g.userData.lightPos = [0, y0 - .04, 0]; }
  else if (T === 'tube') { const y0 = o.hang ?? 2.7; const b = B(g, w, h, d, emissive(o.color, 0), 0, y0, 0); b.castShadow = false; g.userData.glow = b; g.userData.lightPos = [0, y0 - .05, 0]; }
  else if (T === 'streetlight') { Cy(g, .07, .1, h, std('#3a3a3a', .5, .6), 0, h / 2, 0); B(g, .08, .08, d, std('#3a3a3a', .5, .6), 0, h - .05, d / 2); const b = B(g, .3, .08, .45, emissive(KIT.streetlight.light.color, 0), 0, h - .12, d - .1); b.castShadow = false; g.userData.glow = b; g.userData.lightPos = [0, h - .2, d - .1]; }
  else if (T === 'neon') { const b = B(g, w, h, d, emissive(o.color, 0), 0, o.hang ?? 2.2, 0); b.castShadow = false; g.userData.glow = b; g.userData.lightPos = [0, o.hang ?? 2.2, .08]; }
  else if (T === 'tv') { B(g, w + .04, h + .04, d, std('#111', .3), 0, (o.hang ?? .95), 0); const b = B(g, w, h, .01, emissive(o.color, 0), 0, o.hang ?? .95, d / 2 + .006); b.castShadow = false; g.userData.glow = b; g.userData.lightPos = [0, o.hang ?? .95, .2]; }
  else if (T === 'candle') { Cy(g, w / 2, w / 2, h, std(o.color, .7), 0, h / 2, 0); const f = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), emissive('#ff9a3a', 0)); f.scale.y = 2; f.position.set(0, h + .03, 0); g.add(f); g.userData.glow = f; g.userData.lightPos = [0, h + .04, 0]; }
  else if (T === 'windowlight') { const b = B(g, w, h, d, emissive(o.color, 0), 0, o.hang ?? 1.55, 0); b.castShadow = false; b.receiveShadow = false; g.userData.glow = b; g.userData.lightPos = [0, o.hang ?? 1.55, 0]; }
  else if (T === 'bedside') { Cy(g, .05, .07, .03, std('#5a4630', .5), 0, .015, 0); Cy(g, .012, .012, h * .55, std('#5a4630', .5), 0, h * .3, 0); const sh = Cy(g, w * .3, w * .48, h * .38, new THREE.MeshStandardMaterial({ color: o.color, emissive: '#ffcf8f', emissiveIntensity: 0, roughness: .9, side: THREE.DoubleSide }), 0, h * .78, 0); g.userData.glow = sh; g.userData.lightPos = [0, h * .74, 0]; }
  else if (T === 'phone') { B(g, w, h, d, std('#111', .3), 0, o.hang ?? .9, 0); const b = B(g, w * .9, h * .92, .002, emissive(o.color, 0), 0, o.hang ?? .9, d / 2 + .001); b.castShadow = false; g.userData.glow = b; g.userData.lightPos = [0, o.hang ?? .9, .05]; }
  else if (T === 'fire') { Cy(g, w * .5, w * .45, h * .5, std('#2a2a2a', .6, .4), 0, h * .25, 0); const f = new THREE.Mesh(new THREE.ConeGeometry(w * .3, h * .9, 10), emissive('#ff8a2a', 0)); f.position.set(0, h * .9, 0); g.add(f); g.userData.glow = f; g.userData.lightPos = [0, h * 1.0, 0]; }
  else if (KIT[T] && KIT[T].grip) {   // a C-stand with a frame; the frame faces +Z
    const hy = o.hang ?? 1.6, kind = KIT[T].grip; g.userData.fixtureMeshes = [];
    g.userData.fixtureMeshes.push(Cy(g, .015, .015, hy, std('#222', .5, .6), 0, hy / 2, 0));
    const mat = kind === 'flag' ? std(o.color, .95) : new THREE.MeshStandardMaterial({ color: o.color, roughness: .95, transparent: true, opacity: kind === 'net' ? .45 : .6, side: THREE.DoubleSide, depthWrite: false });
    const fr = B(g, w, h, d, mat, 0, hy, 0); fr.castShadow = false; g.userData.fixtureMeshes.push(fr);
    if (kind === 'flag') { const sh = B(g, w, h, d, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 0, hy, 0); sh.castShadow = true; sh.receiveShadow = false; sh.userData.keep = true; }   // blocks light even while the visible board is hidden from the shot
    g.userData.fixtureVisible = !!o.inShot; }
  else if (KIT[T] && KIT[T].film) {   // stand + head, the head aimed along +Z
    const hy = o.hang ?? 1.9; g.userData.fixtureMeshes = [];
    if (T !== 'bounce') { g.userData.fixtureMeshes.push(Cy(g, .015, .015, hy, std('#111', .5, .6), 0, hy / 2, 0)); for (let k = 0; k < 3; k++) { const leg = Cy(g, .01, .01, .5, std('#111', .5, .6), Math.sin(k * 2.09) * .2, .2, Math.cos(k * 2.09) * .2); leg.rotation.set(Math.cos(k * 2.09) * .5, 0, -Math.sin(k * 2.09) * .5); g.userData.fixtureMeshes.push(leg); } }
    const head = B(g, w, h, d, std(o.color, .6), 0, hy, 0); g.userData.fixtureMeshes.push(head);
    const face = B(g, w * .92, h * .92, .004, emissive('#ffffff', 0), 0, hy, d / 2 + .003); face.castShadow = false; g.userData.glow = face; g.userData.fixtureMeshes.push(face);
    g.userData.lightPos = [0, hy, d / 2 + .02];
  }
  else if (LOCATION_KIT[T]) buildLocation(T, g, o, BUILD_NIGHT);
  else if (OUTDOOR_KIT[T]) buildOutdoor(T, g, o, { B, Cy, std, emissive, night: BUILD_NIGHT });
  // practical light
  const L = KIT[T].light;
  if (L) {
    const S = lightState(o), col = lightColor(o), I = S.base * Math.pow(2, S.stops); let light;
    if (L.kind === 'point') { light = new THREE.PointLight(col, I, 0, 2); light.castShadow = S.shadow; light.shadow.mapSize.set(512, 512); light.shadow.bias = -.002; light.shadow.radius = 2 + S.soft * 6; }
    else if (L.kind === 'rect') { light = new THREE.PointLight(col, I * .3, 0, 2); light.castShadow = !!o.shadow; }
    else if (L.kind === 'spot') { light = new THREE.SpotLight(col, I, 0, Math.min(1.5, (S.beam / 2) * Math.PI / 180), Math.min(1, .15 + S.soft * .85), 2); light.castShadow = S.shadow; light.shadow.mapSize.set(1024, 1024); light.shadow.camera.near = .05; light.shadow.bias = -.0004; light.shadow.radius = 2 + S.soft * 8;
      if (o.aim) {   // aimed at a point in the scene (world): express it in this object's frame
        const dx = o.aim[0] - o.pos[0], dz = o.aim[2] - o.pos[2], r = -(o.rotY || 0), c = Math.cos(r), sn = Math.sin(r);
        light.target.position.set(dx * c + dz * sn, o.aim[1] - (o.pos[1] || 0), -dx * sn + dz * c);
      } else light.target.position.set(0, (g.userData.lightPos || [0, h, 0])[1] + (KIT[T].film ? -.35 : -h), (KIT[T].film ? 3 : d - .1));
      g.add(light.target); }
    else if (L.kind === 'spotsun') { light = new THREE.SpotLight(col, I, 0, .35, .3, 2); light.castShadow = S.shadow; light.shadow.mapSize.set(1024, 1024); light.shadow.bias = -.0004; light.position.set(0, 2.6, -3.2); light.target.position.set(0, 0, 2.5); g.add(light.target); }
    if (L.kind !== 'spotsun') light.position.fromArray(g.userData.lightPos || [0, h, 0]);
    light.userData.base = S.on ? I : 0; light.userData.kind = L.kind; light.userData.film = S.film; light.userData.flicker = S.flicker; light.userData.on = S.on;
    g.add(light); g.userData.practical = light; g.userData.glowColor = col.clone(); g.userData.fixtureVisible = S.fixture;
  }
  g.position.fromArray(o.pos); if (o.rot) g.rotation.set(o.rot[0], o.rot[1], o.rot[2], 'YXZ'); else g.rotation.y = o.rotY || 0;
  return g;
}

/* ---------------- preset sets ---------------- */
const O = (type, x, z, rotDeg = 0, over = {}) => newObj(type, Object.assign({ pos: [x, over.y || 0, z], rotY: rotDeg * Math.PI / 180 }, over));
const room = (w, d, col, floorCol, extra = {}) => [
  O('floor', 0, 0, 0, { size: [w, .05, d], color: floorCol, label: 'Floor' }),
  O(extra.back || 'wall', 0, -d / 2, 0, { size: [w, 2.9, .12], color: col, label: 'Back wall', ...(extra.backOpts || {}) }),
  O(extra.left || 'wall', -w / 2, 0, 90, { size: [d, 2.9, .12], color: col, label: 'Left wall', ...(extra.leftOpts || {}) }),
  O(extra.right || 'wall', w / 2, 0, -90, { size: [d, 2.9, .12], color: col, label: 'Right wall', ...(extra.rightOpts || {}) }),
];

export const PRESETS = {
  parlour: {
    label: 'Lagos parlour, night', env: { sky: 'night', ambient: .06 },
    desc: 'a modest Lagos living room at night: cream walls, a maroon sofa with lace headrest covers, a low centre table, a TV on a stand casting blue light, patterned curtains, a standing fan and a table lamp',
    objects: () => [...room(6, 5, '#d8cdb4', '#5a4a3c', { back: 'windowwall', backOpts: { curtains: '#7a2a40' }, left: 'doorwall', leftOpts: { doorX: .8 } }),
      O('slab', 0, .2, 0, { size: [2.4, .015, 1.7], color: '#7a3030', label: 'Rug' }),
      O('sofa', 0, -1.95, 0, { color: '#6b2e30', label: 'Sofa' }), O('sofa', 2.35, -.4, -90, { size: [.95, .85, .85], color: '#6b2e30', label: 'Armchair' }),
      O('table', 0, -.6, 0, { size: [1.1, .45, .6], color: '#4a3020', label: 'Centre table' }),
      O('table', -2.4, -.6, 90, { size: [1.2, .55, .45], color: '#2a201a', label: 'TV stand' }), O('tv', -2.4, -.6, 90, { hang: .95, label: 'TV' }),
      O('table', 2.5, -1.9, 0, { size: [.45, .6, .45], color: '#4a3020', label: 'Side table' }), O('lamp', 2.5, -1.9, 0, { y: .6 }),
      O('column', -2.4, -2.1, 0, { size: [.06, 1.3, .06], color: '#ddd', label: 'Standing fan' }), O('bulb', 0, .2, 0, { hang: 2.4, I: 0, label: 'Ceiling bulb (off)' })],
    people: [{ name: 'Mama Tolu', age: 'adult', sex: 'f', skin: 's2', heritage: 'yoruba', costume: 'buba_iro', c1: 'white', c2: 'purple', headwear: 'wrap', hair: 'cornrows', pose: 'sit', pos: [-.35, -1.85], rotY: 0, lookAt: 'Tolu' },
      { name: 'Tolu', age: 'teen', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'tee_jeans', c1: 'mustard', c2: 'denim', hair: 'twists', pose: 'hips', pos: [.9, .2], rotY: -150, lookAt: 'Mama Tolu' },
      { name: 'Baba Tolu', age: 'elder', sex: 'm', skin: 's2', heritage: 'yoruba', costume: 'senator', c1: 'cream', c2: 'cream', headwear: 'fila', hair: 'lowcut', facial: 'moustache', pose: 'texting', pos: [2.1, -.4], rotY: -90, lookAt: 'none' }],
    cam: { frame: ['Mama Tolu', 'Tolu'], size: 'MWS', O: 'O2', az: 30 }, look: { L: 'L3', H: 'H0', C: 'C1', A: '1.85' },
  },
  busstop: {
    label: 'Bus stop at night', env: { sky: 'night', ambient: .03 },
    desc: 'a roadside bus stop at night in Lagos: a battered shelter with a bench, a sodium streetlight, a yellow danfo bus pulling up, a kiosk with a pink neon sign, wet tarmac',
    objects: () => [O('floor', 0, 0, 0, { size: [24, .02, 16], color: '#232528', label: 'Road' }), O('slab', 0, -2.5, 0, { size: [24, .15, 3], color: '#5d5a55', label: 'Pavement' }),
      O('wall', 0, -3.6, 0, { size: [3.4, 2.4, .06], color: '#3e4a55', label: 'Shelter back', y: .15 }), O('slab', 0, -3.0, 0, { size: [3.6, .06, 1.4], color: '#3e4a55', label: 'Shelter roof', y: 2.55 }),
      O('column', -1.65, -2.5, 0, { size: [.08, 2.45, .08], y: .15, label: 'Post' }), O('column', 1.65, -2.5, 0, { size: [.08, 2.45, .08], y: .15, label: 'Post' }),
      O('pew', 0, -3.25, 0, { size: [2.2, .85, .45], color: '#555b60', y: .15, label: 'Bench' }),
      O('streetlight', 1.6, -1.2, 180, { y: .15, I: 220 }), O('bus', -5.0, 1.8, 90, { label: 'Danfo bus' }),
      O('slab', 5.8, -3.2, 0, { size: [2, 2.3, 1.6], color: '#2f6a8a', y: .15, label: 'Kiosk' }), O('neon', 5.8, -2.37, 0, { hang: 2.1, y: .15, label: 'Neon sign' }), O('bulb', 5.8, -2.1, 0, { hang: 2.3, I: 2, y: .15 }),
      O('slab', -9, -6, 0, { size: [6, 5, 4], color: '#2a2a2c', label: 'Building' }), O('slab', 9, -6.5, 0, { size: [7, 7, 4], color: '#252528', label: 'Building' }), O('tree', -3.5, -4.6, 0, { y: .15 })],
    people: [{ name: 'Aisha', age: 'young', sex: 'f', skin: 's4', heritage: 'hausa', costume: 'abaya', c1: 'navy', headwear: 'hijab', hair: 'long', pose: 'texting', pos: [-.6, -3.25], rotY: 0, lookAt: 'none' },
      { name: 'Emeka', age: 'adult', sex: 'm', skin: 's2', heritage: 'igbo', costume: 'senator', c1: 'black', c2: 'black', hair: 'lowcut', facial: 'beard', pose: 'pockets', pos: [1.0, -2.2], rotY: -60, lookAt: 'Aisha' }],
    cam: { frame: ['Aisha', 'Emeka'], size: 'MWS', O: 'O2', az: -35 }, look: { L: 'L6', H: 'H1', C: 'C5', exp: .8 },
  },
  church: {
    label: 'Church interior, day', env: { sky: 'day', ambient: .25 },
    desc: 'a simple Nigerian church hall by day: rows of wooden pews, a raised altar with a pulpit, a plain cross on the back wall, tall windows throwing shafts of daylight',
    objects: () => [...room(12, 18, '#e6e0d2', '#7b6a58', { left: 'windowwall', leftOpts: { winX: -2 }, right: 'windowwall', rightOpts: { winX: -2 } }),
      O('windowlight', -6.05, -2, 90, { hang: 1.55, label: 'Window light' }), O('windowlight', 6.05, -2, -90, { hang: 1.55, I: 0, label: 'Window light (off)' }),
      O('floor', 0, -7.6, 0, { size: [10, .45, 2.8], color: '#5b4632', label: 'Altar platform' }), O('table', 0, -7.4, 0, { size: [.7, 1.15, .5], color: '#4a3020', y: .45, label: 'Pulpit' }),
      O('slab', 0, -8.9, 0, { size: [.16, 2.0, .08], color: '#3a2a1e', y: .9, label: 'Cross' }), O('slab', 0, -8.9, 0, { size: [1.0, .16, .08], color: '#3a2a1e', y: 2.2, label: 'Cross bar' }),
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [O('pew', -2.4, -4.6 + i * 1.3, 0, { label: 'Pew' }), O('pew', 2.4, -4.6 + i * 1.3, 0, { label: 'Pew' })])],
    people: [{ name: 'Pastor Femi', age: 'adult', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'clergy', c1: 'black', c2: 'gold', hair: 'lowcut', facial: 'stubble', pose: 'point', pos: [0, -7.85], rotY: 0, lookAt: 'camera', y: .45 },
      { name: 'Sister Ngozi', age: 'adult', sex: 'f', skin: 's2', heritage: 'igbo', costume: 'ankara_dress', c1: 'emerald', c2: 'gold', headwear: 'gele', pose: 'sit', pos: [-2.0, -4.55], rotY: 0, lookAt: 'Pastor Femi' },
      { name: 'Deji', age: 'child', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'shirt_trousers', c1: 'white', c2: 'navy', hair: 'lowcut', pose: 'sit', pos: [-2.7, -4.55], rotY: 0, lookAt: 'Pastor Femi' },
      { name: 'Brother Musa', age: 'elder', sex: 'm', skin: 's4', heritage: 'hausa', costume: 'agbada', c1: 'sky blue', c2: 'white', headwear: 'fila', pose: 'pray', pos: [1.4, -5.9], rotY: 180, lookAt: 'none' }],
    cam: { frame: ['Pastor Femi'], size: 'MWS', O: 'O1', az: 0, el: -6 }, look: { L: 'L3', H: 'H1', C: 'C11' },
  },
  office: {
    label: 'Open-plan office, afternoon', env: { sky: 'day', ambient: .2 },
    desc: 'a cramped open-plan office in an old Lagos tower block: grey desks with glowing monitors, swivel chairs, fluorescent tubes, a window wall with half-open blinds',
    objects: () => [...room(8, 6, '#cfd2cc', '#5a5f63', { back: 'windowwall', backOpts: { blinds: 1, winX: 1.5, label: 'Window wall' } }),
      O('windowlight', 1.5, -3.1, 0, { hang: 1.55, label: 'Window light' }),
      O('desk', -1.8, -1.2, 0), O('desk', 0, -1.2, 0), O('desk', -1.8, .9, 180), O('desk', 0, .9, 180),
      O('chair', -1.8, -.55, 180, { color: '#222' }), O('chair', 0, -.55, 180, { color: '#222' }), O('chair', -1.8, .25, 0, { color: '#222' }),
      O('tube', -1, -1, 0, { hang: 2.75 }), O('tube', -1, 1, 0, { hang: 2.75 }), O('tube', 2, 0, 0, { hang: 2.75 }),
      O('slab', 3.4, -2.4, 0, { size: [.4, 1.2, .4], color: '#e8e8e8', label: 'Water dispenser' }), O('slab', -3.6, 1.6, 0, { size: [.6, 1.9, .5], color: '#7b7f84', label: 'Filing cabinet' })],
    people: [{ name: 'Chidi', age: 'young', sex: 'm', skin: 's3', heritage: 'igbo', costume: 'shirt_trousers', c1: 'sky blue', c2: 'charcoal', hair: 'lowcut', pose: 'sitlean', pos: [0, -.45], rotY: 180, lookAt: 'Mrs Adebayo' },
      { name: 'Mrs Adebayo', age: 'adult', sex: 'f', skin: 's4', heritage: 'yoruba', costume: 'suit', c1: 'charcoal', c2: 'wine', hair: 'bun', pose: 'arms_crossed', pos: [1.1, .4], rotY: -130, lookAt: 'Chidi' },
      { name: 'Kemi', age: 'young', sex: 'f', skin: 's2', heritage: 'yoruba', costume: 'shirt_trousers', c1: 'white', c2: 'black', hair: 'braids', pose: 'sit', pos: [-1.8, .25], rotY: 0, lookAt: 'Mrs Adebayo' }],
    cam: { frame: ['Chidi', 'Mrs Adebayo'], size: 'MS', O: 'O2', az: 70 }, look: { L: 'L9', H: 'H0', C: 'C6', A: '1.85' },
  },
  market: {
    label: 'Market stall, golden hour', env: { sky: 'golden', ambient: .3, sun: { dir: [-1, .35, .4], color: '#ffb36a', I: 3.2 } },
    desc: 'an open-air Lagos market lane at golden hour: wooden stalls under blue and orange tarpaulins, crates of tomatoes, peppers and oranges, a big umbrella, dusty ground',
    objects: () => [O('floor', 0, 0, 0, { size: [30, .02, 30], color: '#8a7056', label: 'Ground' }),
      O('stall', 0, -1.2, 0, { color: '#2a5fa8' }), O('stool', -.6, -2.25, 0), O('stall', -3.0, -1.0, 15, { color: '#d9682a' }), O('stall', 3.2, -1.4, -10, { color: '#c0281f' }),
      O('stall', -1.5, 3.4, 180, { color: '#3f8a2e' }), O('stall', 2.0, 3.6, 180, { color: '#e8b627' }),
      O('column', 1.6, -.2, 0, { size: [.05, 2.4, .05], color: '#ddd', label: 'Umbrella pole' }), O('slab', 1.6, -.2, 0, { size: [2.0, .05, 2.0], y: 2.4, color: '#e3e0d8', label: 'Umbrella' }),
      O('slab', 0, -6, 0, { size: [18, 3.5, .3], color: '#b37a4a', label: 'Back wall' }), O('tree', -6, -4, 0), O('car', 7, 1, 80, { color: '#e3e0d8' })],
    people: [{ name: 'Iya Bisi', age: 'adult', sex: 'f', skin: 's3', heritage: 'yoruba', costume: 'buba_iro', c1: 'orange', c2: 'royal blue', headwear: 'wrap', hair: 'cornrows', build: 'heavy', pose: 'sit', pos: [-.6, -2.3], rotY: 0, lookAt: 'Tunde' },
      { name: 'Tunde', age: 'young', sex: 'm', skin: 's2', heritage: 'yoruba', costume: 'tee_jeans', c1: 'white', c2: 'denim', hair: 'lowcut', pose: 'point', pos: [.3, .35], rotY: 180, lookAt: 'Iya Bisi' },
      { name: 'Hawker', age: 'teen', sex: 'f', skin: 's4', heritage: 'hausa', costume: 'ankara_dress', c1: 'purple', c2: 'gold', headwear: 'wrap', pose: 'carry', pos: [-3.2, 1.6], rotY: 120, lookAt: 'none' }],
    cam: { frame: ['Iya Bisi', 'Tunde'], size: 'MWS', O: 'O1', az: 60 }, look: { L: 'L12', H: 'H1', C: 'C15' },
  },
  car: {
    label: 'Car interior, night', env: { sky: 'night', ambient: .02 },
    desc: 'inside a car at night on a Lagos road: the dashboard glow, rain-streaked windscreen, passing orange streetlight across the faces',
    objects: () => [O('floor', 0, 0, 0, { size: [30, .02, 30], color: '#1d1e20', label: 'Road' }),
      O('slab', 0, 0, 0, { size: [1.7, .3, 2.6], color: '#1a1a1c', label: 'Car floor' }),
      O('slab', 0, 1.0, 0, { size: [1.7, .5, .35], color: '#1c1c1f', y: .3, label: 'Dashboard' }), O('slab', 0, 1.5, 0, { size: [1.7, .05, 2.8], color: '#1c1c1f', y: 1.35, label: 'Roof' }),
      O('slab', -.85, 0, 0, { size: [.06, .5, 2.6], color: '#24262a', y: .3, label: 'Door L' }), O('slab', .85, 0, 0, { size: [.06, .5, 2.6], color: '#24262a', y: .3, label: 'Door R' }),
      O('column', -.8, 1.05, 0, { size: [.06, 1.05, .06], y: .32, color: '#1c1c1f', label: 'A-pillar' }), O('column', .8, 1.05, 0, { size: [.06, 1.05, .06], y: .32, color: '#1c1c1f', label: 'A-pillar' }),
      O('sofa', .4, -.12, 0, { size: [.55, 1.0, .6], color: '#2b2b2e', label: 'Driver seat' }), O('sofa', -.4, -.12, 0, { size: [.55, 1.0, .6], color: '#2b2b2e', label: 'Passenger seat' }),
      O('column', .4, .72, 0, { size: [.38, .03, .38], y: .78, color: '#111', label: 'Steering wheel' }),
      O('tv', 0, .86, 180, { size: [.3, .1, .02], hang: .72, I: .6, color: '#4fd0ff', label: 'Dash glow' }),
      O('streetlight', -3.2, 3, 90, { label: 'Passing streetlight' }), O('streetlight', 3.4, -6, -90)],
    people: [{ name: 'Segun', age: 'young', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'shirt_trousers', c1: 'white', c2: 'black', hair: 'lowcut', facial: 'goatee', pose: 'sit', pos: [.4, -.05], rotY: 0, lookAt: 'Ada' },
      { name: 'Ada', age: 'young', sex: 'f', skin: 's2', heritage: 'igbo', costume: 'ankara_dress', c1: 'red', c2: 'navy', hair: 'braids', pose: 'sit', pos: [-.4, -.05], rotY: 0, lookAt: 'Segun' }],
    cam: { pos: [0, 1.15, .95], target: [0, 1.05, -.1], O: 'O2' }, look: { L: 'L6', H: 'H0', C: 'C13', exp: .5 },
  },
  portrait: {
    label: 'Portrait room (Lukuluku S1b)', env: { sky: 'night', ambient: .05 },
    desc: 'a dim lived-in room with a doorway and a table lamp behind the subject',
    objects: () => [O('floor', 0, 0, 0, { size: [8, .02, 8], color: '#2b2622', label: 'Floor' }), O('doorwall', 0, -1.6, 0, { size: [5, 2.9, .12], color: '#6a6762', doorX: -.95, label: 'Back wall' }),
      O('slab', -.95, -3.6, 0, { size: [1.2, 2.9, 4], color: '#1c1917', label: 'Corridor (dark)' }), O('bulb', -1.0, -2.9, 0, { hang: 1.8 }), O('bulb', -1.2, -4.2, 0, { hang: 1.5, I: 3 }),
      O('slab', .62, -1.53, 0, { size: [.6, .44, .04], color: '#47423e', y: 1.4, label: 'Picture' }), O('table', .8, -1.1, 0, { size: [.6, .75, .5], color: '#3a2a1e' }), O('lamp', .72, -1.12, 0, { y: .75 })],
    people: [{ name: 'Kunle', age: 'young', sex: 'm', skin: 's2', heritage: 'nigerian', costume: 'vest_shorts', c1: 'white', c2: 'khaki', hair: 'lowcut', pose: 'stand', pos: [0, 0], rotY: 0, lookAt: 'camera' }],
    cam: { frame: ['Kunle'], size: 'CU', O: 'O1', az: 0 }, look: { L: 'L7', H: 'H0', C: 'C1' },
  },
  empty: {
    label: 'Empty stage', env: { sky: 'studio', ambient: .25 },
    desc: 'a plain studio set with a seamless grey backdrop',
    objects: () => [O('floor', 0, 0, 0, { size: [14, .02, 14], color: '#7a7a7a', label: 'Floor' }), O('wall', 0, -4, 0, { size: [14, 5, .1], color: '#8a8a8a', label: 'Backdrop' })],
    people: [{ name: 'Person A', age: 'young', sex: 'm', skin: 's3', pose: 'stand', pos: [-.5, 0], rotY: 30, lookAt: 'Person B' }, { name: 'Person B', age: 'young', sex: 'f', skin: 's2', costume: 'ankara_dress', hair: 'afro', pose: 'stand', pos: [.5, 0], rotY: -30, lookAt: 'Person A' }],
    cam: { frame: ['Person A', 'Person B'], size: 'MWS', O: 'O1', az: 0 }, look: { L: 'L7', H: 'H0', C: 'C0', A: '1.85' },
  },
};

Object.assign(PRESETS, outdoorPresets(O), locationPresets(O));

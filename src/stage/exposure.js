/* Lukuluku Stage: camera bodies and exposure.
   A camera may carry a body (sensor width, native ISO) and exposure settings: ISO, frame rate, shutter angle, T-stop (cam.N)
   and ND. The sensor width sets the field of view and depth of field for a given focal length; ISO, shutter, stop and ND
   together brighten or darken the picture against a reference of ISO 800, 180° at 24 fps (1/48 s), no ND, at the lens's own stop
   (the stop each scene's lighting was set for).
   A camera without a body behaves as before: a Super 35 sensor (24.89 mm) and no exposure change. */

export const S35 = 24.89;
/* group: where it sits in the picker. w: sensor width in mm (full sensor width; some bodies crop further in 4K).
   iso: native ISO(s) for cinema bodies, base ISO for stills-first bodies. */
export const GROUPS = ['Cinema', 'Full-frame mirrorless', 'APS-C and Super 35 mirrorless', 'DSLR', 'Micro Four Thirds', 'Phones and pocket cameras'];
export const BODIES = {
  s35:     { group: 'Cinema', name: 'Generic Super 35', short: 'Super 35', w: 24.89, iso: [800] },
  alexa35: { group: 'Cinema', name: 'ARRI ALEXA 35', short: 'ALEXA 35', w: 27.99, iso: [800] },
  minilf:  { group: 'Cinema', name: 'ARRI ALEXA Mini LF', short: 'Mini LF', w: 36.70, iso: [800] },
  venice2: { group: 'Cinema', name: 'Sony VENICE 2 (8K)', short: 'VENICE 2', w: 35.90, iso: [800, 3200] },
  komodo:  { group: 'Cinema', name: 'RED KOMODO 6K', short: 'KOMODO', w: 27.03, iso: [800] },
  fx6:     { group: 'Cinema', name: 'Sony FX6', short: 'FX6', w: 35.70, iso: [800, 12800] },
  fx3:     { group: 'Cinema', name: 'Sony FX3', short: 'FX3', w: 35.60, iso: [800, 12800] },
  fx30:    { group: 'Cinema', name: 'Sony FX30', short: 'FX30', w: 23.30, iso: [800, 2500] },
  c70:     { group: 'Cinema', name: 'Canon EOS C70', short: 'C70', w: 26.20, iso: [800, 3200] },
  bmpcc6k: { group: 'Cinema', name: 'Blackmagic Pocket 6K / 6K Pro', short: 'Pocket 6K', w: 23.10, iso: [400, 3200] },
  bmpcc4k: { group: 'Cinema', name: 'Blackmagic Pocket 4K', short: 'Pocket 4K', w: 18.96, iso: [400, 3200] },
  a7s3:    { group: 'Full-frame mirrorless', name: 'Sony A7S III', short: 'A7S III', w: 35.60, iso: [640, 12800] , crops: [{ label: '4K 120p (1.1× crop)', k: 1.1 }] },
  a7iv:    { group: 'Full-frame mirrorless', name: 'Sony A7 IV', short: 'A7 IV', w: 35.90, iso: [100] , crops: [{ label: '4K 60p (1.5× crop)', k: 1.5 }] },
  a7iii:   { group: 'Full-frame mirrorless', name: 'Sony A7 III', short: 'A7 III', w: 35.60, iso: [100] , crops: [{ label: '4K 30p (1.2× crop)', k: 1.2 }] },
  r6ii:    { group: 'Full-frame mirrorless', name: 'Canon EOS R6 Mark II', short: 'R6 II', w: 35.90, iso: [100] },
  r5:      { group: 'Full-frame mirrorless', name: 'Canon EOS R5', short: 'R5', w: 36.00, iso: [100] },
  z6:      { group: 'Full-frame mirrorless', name: 'Nikon Z6 II / Z6 III', short: 'Z6', w: 35.90, iso: [100] },
  s5ii:    { group: 'Full-frame mirrorless', name: 'Panasonic Lumix S5 II', short: 'S5 II', w: 35.60, iso: [100] },
  a6700:   { group: 'APS-C and Super 35 mirrorless', name: 'Sony A6700', short: 'A6700', w: 23.30, iso: [100] , crops: [{ label: '4K 120p (1.58× crop)', k: 1.58 }] },
  a6400:   { group: 'APS-C and Super 35 mirrorless', name: 'Sony A6400 / ZV-E10', short: 'A6400', w: 23.50, iso: [100] , crops: [{ label: '4K 30p (1.23× crop)', k: 1.23 }] },
  r50:     { group: 'APS-C and Super 35 mirrorless', name: 'Canon EOS R50 / R10 / M50', short: 'R50', w: 22.30, iso: [100] , crops: [{ label: 'R10 4K 60p (1.56× crop)', k: 1.56 }] },
  xt4:     { group: 'APS-C and Super 35 mirrorless', name: 'Fujifilm X-T4 / X-S20 / X-H2S', short: 'Fuji X', w: 23.50, iso: [160] },
  z50:     { group: 'APS-C and Super 35 mirrorless', name: 'Nikon Z50 / Z30 / Z fc', short: 'Z50', w: 23.50, iso: [100] },
  eos5d4:  { group: 'DSLR', name: 'Canon EOS 5D Mark IV', short: '5D IV', w: 36.00, iso: [100] , crops: [{ label: '4K (1.74× crop)', k: 1.74 }] },
  eos80d:  { group: 'DSLR', name: 'Canon EOS 600D / 700D / 80D / 90D', short: 'Canon APS-C', w: 22.30, iso: [100] },
  d750:    { group: 'DSLR', name: 'Nikon D750 / D780', short: 'D750', w: 35.90, iso: [100] },
  d5300:   { group: 'DSLR', name: 'Nikon D3500 / D5300 / D7500', short: 'Nikon APS-C', w: 23.50, iso: [100] },
  gh5:     { group: 'Micro Four Thirds', name: 'Panasonic GH5 / GH5 II / GH6', short: 'GH5', w: 17.30, iso: [200] },
  g7:      { group: 'Micro Four Thirds', name: 'Panasonic G7 / G85 / G9', short: 'G85', w: 17.30, iso: [200] },
  /* phones: lenses in full-frame equivalents. f = equivalent focal length, N = the real aperture (brightness), Neq = equivalent aperture (depth of field) */
  iphone:  { group: 'Phones and pocket cameras', name: 'iPhone 15 Pro / 16 Pro', short: 'iPhone', w: 36, iso: [50], phone: 1, lenses: [{ k: 'uw', label: '0.5×', f: 13, N: 2.2, Neq: 14 }, { k: 'w', label: '1×', f: 24, N: 1.78, Neq: 6.5 }, { k: 't', label: '3×', f: 77, N: 2.8, Neq: 25 }] },
  galaxy:  { group: 'Phones and pocket cameras', name: 'Samsung Galaxy S23 / S24', short: 'Galaxy', w: 36, iso: [50], phone: 1, lenses: [{ k: 'uw', label: '0.6×', f: 13, N: 2.2, Neq: 15 }, { k: 'w', label: '1×', f: 24, N: 1.8, Neq: 8 }, { k: 't', label: '3×', f: 67, N: 2.4, Neq: 24 }] },
  tecno:   { group: 'Phones and pocket cameras', name: 'Tecno Camon / Infinix Note', short: 'Tecno', w: 36, iso: [100], phone: 1, lenses: [{ k: 'uw', label: '0.6×', f: 16, N: 2.2, Neq: 15 }, { k: 'w', label: '1×', f: 26, N: 1.7, Neq: 6.5 }] },
  android: { group: 'Phones and pocket cameras', name: 'Most other Android phones', short: 'Android', w: 36, iso: [100], phone: 1, lenses: [{ k: 'uw', label: '0.6×', f: 16, N: 2.2, Neq: 16 }, { k: 'w', label: '1×', f: 26, N: 1.8, Neq: 10 }] },
  pocket3: { group: 'Phones and pocket cameras', name: 'DJI Osmo Pocket 3', short: 'Pocket 3', w: 36, iso: [100], phone: 1, lenses: [{ k: 'w', label: '20mm', f: 20, N: 2.0, Neq: 5.4 }] },
};
export const ISOS = [100, 160, 200, 400, 640, 800, 1280, 1600, 3200, 6400, 12800];
export const FPS = [24, 25, 30, 48, 50, 60, 120];
export const ANGLES = [45, 90, 144, 172.8, 180, 270, 360];
export const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const NDS = [0, .3, .6, .9, 1.2, 1.5, 1.8, 2.1, 2.4];   // optical density: 0.3 = one stop

/* lenses indie crews own. min/max focal range (a prime has min = max); N = widest aperture at min, Nt = at max (variable-aperture zooms) */
export const LENSES = {
  kit1855:   { name: 'Kit zoom 18–55mm f/3.5–5.6', short: '18–55 kit', min: 18, max: 55, N: 3.5, Nt: 5.6 },
  kit1545:   { name: 'Kit zoom 15–45mm / 16–50mm f/3.5–6.3', short: '16–50 kit', min: 16, max: 50, N: 3.5, Nt: 6.3 },
  z24105:    { name: '24–105mm f/4', short: '24–105 f/4', min: 24, max: 105, N: 4, Nt: 4 },
  tam2875:   { name: 'Tamron / Sigma 28–75mm f/2.8', short: '28–75 f/2.8', min: 28, max: 75, N: 2.8, Nt: 2.8 },
  sig1835:   { name: 'Sigma 18–35mm f/1.8 Art', short: '18–35 f/1.8', min: 18, max: 35, N: 1.8, Nt: 1.8 },
  nifty50:   { name: '50mm f/1.8 (nifty fifty)', short: '50 f/1.8', min: 50, max: 50, N: 1.8, Nt: 1.8 },
  sig30:     { name: 'Sigma 30mm f/1.4 DC', short: '30 f/1.4', min: 30, max: 30, N: 1.4, Nt: 1.4 },
  vil23:     { name: 'Viltrox / TTArtisan 23mm f/1.4', short: '23 f/1.4', min: 23, max: 23, N: 1.4, Nt: 1.4 },
  helios:    { name: 'Helios 44-2 58mm f/2 (vintage, swirly)', short: 'Helios 58', min: 58, max: 58, N: 2, Nt: 2, bokeh: 'swirl' },
  tele70300: { name: '70–300mm f/4.5–5.6', short: '70–300', min: 70, max: 300, N: 4.5, Nt: 5.6 },
};
export const bodyOf = (cam) => (cam && cam.body && BODIES[cam.body]) || null;
export const lensOf = (cam) => (cam && !bodyOf(cam)?.phone && cam.kit && LENSES[cam.kit]) || null;
export const phoneLens = (cam) => { const B = bodyOf(cam); if (!B?.phone) return null; return B.lenses.find(l => l.k === cam.plens) || B.lenses.find(l => l.k === 'w') || B.lenses[0]; };
export const sensorOf = (cam) => { const B = bodyOf(cam); if (!B) return S35; return B.w / (B.crops && cam.crop ? cam.crop : 1); };
/* focal length in mm on this camera: a phone's lens, a kit lens's zoom, else the cinema prime */
export function focalOf(cam, O) { const P = phoneLens(cam); if (P) return P.f; const K = lensOf(cam); if (K) return Math.max(K.min, Math.min(K.max, cam.zoom || K.min)); return O.f; }
/* the widest the lens opens at this focal length */
export function maxStopAt(K, f) { return K.min === K.max ? K.N : +(K.N + (K.Nt - K.N) * Math.sqrt((f - K.min) / (K.max - K.min))).toFixed(1); }
/* the stop that sets depth of field (a phone's equivalent aperture; a kit lens never wider than it opens) */
export function dofStop(cam, O) { const P = phoneLens(cam); if (P) return cam.cine ? 2.8 : P.Neq; const K = lensOf(cam), n = cam.N || (K ? maxStopAt(K, focalOf(cam, O)) : O.N); return K ? Math.max(n, maxStopAt(K, focalOf(cam, O))) : n; }
/* the cinema-prime code nearest to this camera's framing (for look codes and plates) */
export function nearestCode(cam, O, OPTICS) { const eq = focalOf(cam, O) * S35 / sensorOf(cam); let best = null; for (const [k, o] of Object.entries(OPTICS)) { if (o.fisheye || o.ana) continue; const d = Math.abs(Math.log(o.f / eq)); if (!best || d < best.d) best = { k, d }; } return best?.k || cam.O; }

/* the camera's exposure settings, filled with defaults */
const asO = (O) => typeof O === 'object' && O ? O : { N: O || 2.8, f: 40 };
export function exposureOf(cam, O) { O = asO(O); const P = phoneLens(cam); return { iso: cam.iso || 800, fps: cam.fps || 24, angle: cam.angle || 180, N: P ? P.N : (lensOf(cam) ? dofStop(cam, O) : cam.N || O.N), nd: cam.nd || 0 }; }
export const shutterSec = (e) => e.angle / 360 / e.fps;
export const shutterLabel = (e) => { const s = shutterSec(e); return `1/${Math.round(1 / s)} s`; };

/* stops brighter (+) or darker (−) than the reference. 0 for a camera without a body. */
export function exposureEV(cam, O) { O = asO(O); const lensN = lensOf(cam) ? 2.8 : O.N; /* a real lens is metered against T2.8, so a slow kit zoom reads honestly */ if ((!bodyOf(cam) && !lensOf(cam)) || phoneLens(cam)) return 0; const e = exposureOf(cam, O);
  return Math.log2(e.iso / 800) + Math.log2(shutterSec(e) * 48) + 2 * Math.log2(lensN / e.N) - e.nd / .3; }

/* advice for a non-zero offset: the ND (or ISO) that brings it back */
export function exposureAdvice(cam, O) { const ev = exposureEV(cam, O), e = exposureOf(cam, O); if (Math.abs(ev) < .35) return 'On the reference exposure.';
  if (ev > 0) { const nd = NDS.find(d => d >= e.nd + ev * .3 - .05); return `${ev.toFixed(1)} stops over. ${nd != null ? `ND ${nd.toFixed(1)} brings it back` : 'Stop down or lower the ISO'}, or keep it for a brighter, high-key picture.`; }
  return `${(-ev).toFixed(1)} stops under. ${e.nd > 0 ? 'Pull the ND, open up' : 'Open up'} or raise the ISO, or keep it for a darker, low-key picture.`; }

/* one line for prompts, shot lists and the plot sheet */
export function cameraLine(cam, O) { const B = bodyOf(cam); if (!B) return ''; const e = exposureOf(cam, O);
  return `${B.name} · ISO ${e.iso} · ${e.fps} fps ${e.angle}° (${shutterLabel(e)}) · T${e.N}${e.nd ? ` · ND ${e.nd.toFixed(1)}` : ''}`; }

/* the real lens in words, for prompts: "a 35mm kit zoom at f/5", "the iPhone's 1× camera" */
export function lensWords(cam, O) { const P = phoneLens(cam), B = bodyOf(cam); if (P) return `the ${B.short}'s ${P.label} camera${cam.cine ? ' in cinematic mode' : ''}`;
  const K = lensOf(cam); if (!K) return ''; const f = Math.round(focalOf(cam, O)); return `${K.min === K.max ? K.name : `${K.short} zoom at ${f}mm`}, ${dofStop(cam, O) < 2.2 ? 'wide open' : 'f/' + dofStop(cam, O)}`; }

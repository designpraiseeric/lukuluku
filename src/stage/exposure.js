/* Lukuluku Stage: camera bodies and exposure.
   A camera may carry a body (sensor width, native ISO) and exposure settings: ISO, frame rate, shutter angle, T-stop (cam.N)
   and ND. The sensor width sets the field of view and depth of field for a given focal length; ISO, shutter, stop and ND
   together brighten or darken the picture against a reference of ISO 800, 180° at 24 fps (1/48 s), no ND, at the lens's own stop
   (the stop each scene's lighting was set for).
   A camera without a body behaves as before: a Super 35 sensor (24.89 mm) and no exposure change. */

export const S35 = 24.89;
/* group: where it sits in the picker. w: sensor width in mm (full sensor width; some bodies crop further in 4K).
   iso: native ISO(s) for cinema bodies, base ISO for stills-first bodies. */
export const GROUPS = ['Cinema', 'Full-frame mirrorless', 'APS-C and Super 35 mirrorless', 'DSLR', 'Micro Four Thirds'];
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
  a7s3:    { group: 'Full-frame mirrorless', name: 'Sony A7S III', short: 'A7S III', w: 35.60, iso: [640, 12800] },
  a7iv:    { group: 'Full-frame mirrorless', name: 'Sony A7 IV', short: 'A7 IV', w: 35.90, iso: [100] },
  a7iii:   { group: 'Full-frame mirrorless', name: 'Sony A7 III', short: 'A7 III', w: 35.60, iso: [100] },
  r6ii:    { group: 'Full-frame mirrorless', name: 'Canon EOS R6 Mark II', short: 'R6 II', w: 35.90, iso: [100] },
  r5:      { group: 'Full-frame mirrorless', name: 'Canon EOS R5', short: 'R5', w: 36.00, iso: [100] },
  z6:      { group: 'Full-frame mirrorless', name: 'Nikon Z6 II / Z6 III', short: 'Z6', w: 35.90, iso: [100] },
  s5ii:    { group: 'Full-frame mirrorless', name: 'Panasonic Lumix S5 II', short: 'S5 II', w: 35.60, iso: [100] },
  a6700:   { group: 'APS-C and Super 35 mirrorless', name: 'Sony A6700', short: 'A6700', w: 23.30, iso: [100] },
  a6400:   { group: 'APS-C and Super 35 mirrorless', name: 'Sony A6400 / ZV-E10', short: 'A6400', w: 23.50, iso: [100] },
  r50:     { group: 'APS-C and Super 35 mirrorless', name: 'Canon EOS R50 / R10 / M50', short: 'R50', w: 22.30, iso: [100] },
  xt4:     { group: 'APS-C and Super 35 mirrorless', name: 'Fujifilm X-T4 / X-S20 / X-H2S', short: 'Fuji X', w: 23.50, iso: [160] },
  z50:     { group: 'APS-C and Super 35 mirrorless', name: 'Nikon Z50 / Z30 / Z fc', short: 'Z50', w: 23.50, iso: [100] },
  eos5d4:  { group: 'DSLR', name: 'Canon EOS 5D Mark IV', short: '5D IV', w: 36.00, iso: [100] },
  eos80d:  { group: 'DSLR', name: 'Canon EOS 600D / 700D / 80D / 90D', short: 'Canon APS-C', w: 22.30, iso: [100] },
  d750:    { group: 'DSLR', name: 'Nikon D750 / D780', short: 'D750', w: 35.90, iso: [100] },
  d5300:   { group: 'DSLR', name: 'Nikon D3500 / D5300 / D7500', short: 'Nikon APS-C', w: 23.50, iso: [100] },
  gh5:     { group: 'Micro Four Thirds', name: 'Panasonic GH5 / GH5 II / GH6', short: 'GH5', w: 17.30, iso: [200] },
  g7:      { group: 'Micro Four Thirds', name: 'Panasonic G7 / G85 / G9', short: 'G85', w: 17.30, iso: [200] },
};
export const ISOS = [100, 160, 200, 400, 640, 800, 1280, 1600, 3200, 6400, 12800];
export const FPS = [24, 25, 30, 48, 50, 60, 120];
export const ANGLES = [45, 90, 144, 172.8, 180, 270, 360];
export const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const NDS = [0, .3, .6, .9, 1.2, 1.5, 1.8, 2.1, 2.4];   // optical density: 0.3 = one stop

export const bodyOf = (cam) => (cam && cam.body && BODIES[cam.body]) || null;
export const sensorOf = (cam) => bodyOf(cam)?.w || S35;

/* the camera's exposure settings, filled with defaults */
export function exposureOf(cam, lensN = 2.8) { return { iso: cam.iso || 800, fps: cam.fps || 24, angle: cam.angle || 180, N: cam.N || lensN, nd: cam.nd || 0 }; }
export const shutterSec = (e) => e.angle / 360 / e.fps;
export const shutterLabel = (e) => { const s = shutterSec(e); return `1/${Math.round(1 / s)} s`; };

/* stops brighter (+) or darker (−) than the reference. 0 for a camera without a body. */
export function exposureEV(cam, lensN = 2.8) { if (!bodyOf(cam)) return 0; const e = exposureOf(cam, lensN);
  return Math.log2(e.iso / 800) + Math.log2(shutterSec(e) * 48) + 2 * Math.log2(lensN / e.N) - e.nd / .3; }

/* advice for a non-zero offset: the ND (or ISO) that brings it back */
export function exposureAdvice(cam, lensN = 2.8) { const ev = exposureEV(cam, lensN), e = exposureOf(cam, lensN); if (Math.abs(ev) < .35) return 'On the reference exposure.';
  if (ev > 0) { const nd = NDS.find(d => d >= e.nd + ev * .3 - .05); return `${ev.toFixed(1)} stops over. ${nd != null ? `ND ${nd.toFixed(1)} brings it back` : 'Stop down or lower the ISO'}, or keep it for a brighter, high-key picture.`; }
  return `${(-ev).toFixed(1)} stops under. ${e.nd > 0 ? 'Pull the ND, open up' : 'Open up'} or raise the ISO, or keep it for a darker, low-key picture.`; }

/* one line for prompts, shot lists and the plot sheet */
export function cameraLine(cam, lensN = 2.8) { const B = bodyOf(cam); if (!B) return ''; const e = exposureOf(cam, lensN);
  return `${B.name} · ISO ${e.iso} · ${e.fps} fps ${e.angle}° (${shutterLabel(e)}) · T${e.N}${e.nd ? ` · ND ${e.nd.toFixed(1)}` : ''}`; }

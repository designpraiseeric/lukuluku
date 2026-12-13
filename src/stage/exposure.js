/* Lukuluku Stage: camera bodies and exposure.
   A camera may carry a body (sensor width, native ISO) and exposure settings: ISO, frame rate, shutter angle, T-stop (cam.N)
   and ND. The sensor width sets the field of view and depth of field for a given focal length; ISO, shutter, stop and ND
   together brighten or darken the picture against a reference of ISO 800, 180° at 24 fps (1/48 s), no ND, at the lens's own stop
   (the stop each scene's lighting was set for).
   A camera without a body behaves as before: a Super 35 sensor (24.89 mm) and no exposure change. */

export const S35 = 24.89;
export const BODIES = {
  s35:     { name: 'Generic Super 35', short: 'Super 35', w: 24.89, iso: [800] },
  alexa35: { name: 'ARRI ALEXA 35', short: 'ALEXA 35', w: 27.99, iso: [800] },
  minilf:  { name: 'ARRI ALEXA Mini LF', short: 'Mini LF', w: 36.70, iso: [800] },
  venice2: { name: 'Sony VENICE 2 (8K)', short: 'VENICE 2', w: 35.90, iso: [800, 3200] },
  komodo:  { name: 'RED KOMODO 6K', short: 'KOMODO', w: 27.03, iso: [800] },
  fx3:     { name: 'Sony FX3', short: 'FX3', w: 35.60, iso: [800, 12800] },
  c70:     { name: 'Canon EOS C70', short: 'C70', w: 26.20, iso: [800, 3200] },
  bmpcc6k: { name: 'Blackmagic Pocket 6K', short: 'Pocket 6K', w: 23.10, iso: [400, 3200] },
};
export const ISOS = [200, 400, 640, 800, 1280, 1600, 3200, 6400, 12800];
export const FPS = [24, 25, 30, 48, 50, 60, 120];
export const ANGLES = [45, 90, 144, 172.8, 180, 270, 360];
export const STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16, 22];
export const NDS = [0, .3, .6, .9, 1.2, 1.5, 1.8, 2.1, 2.4];   // optical density: 0.3 = one stop

export const bodyOf = (cam) => (cam && cam.body && BODIES[cam.body]) || null;
export const sensorOf = (cam) => bodyOf(cam)?.w || S35;

/* the camera's exposure settings, filled with defaults */
export function exposureOf(cam, lensN = 2.8) { const B = bodyOf(cam); return { iso: cam.iso || B?.iso[0] || 800, fps: cam.fps || 24, angle: cam.angle || 180, N: cam.N || lensN, nd: cam.nd || 0 }; }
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

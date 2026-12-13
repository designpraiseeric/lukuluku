/* Lukuluku Stage: drawing rooms in Plan.
   Walls are ordinary 'wall' / 'doorwall' / 'windowwall' objects: centre at pos, length size[0] along local x, turned by rotY
   (local x → world (cos r, −sin r) in x/z). A traced floor plan (doc.trace) is an image laid under the plot:
   { src (JPEG data URL), x, z (world position of its top-left corner), mpp (metres per image pixel), w, h (pixels), opacity }. */
import { newObj } from './sets.js';

const WALLS = new Set(['wall', 'doorwall', 'windowwall']);
export const GRID = 0.05;   // snap step in metres
const snapV = (v) => Math.round(v / GRID) * GRID;

/* wall ends in world x/z */
export function wallEnds(o) { const h = o.size[0] / 2, c = Math.cos(o.rotY || 0), s = -Math.sin(o.rotY || 0);
  return [[o.pos[0] - c * h, o.pos[2] - s * h], [o.pos[0] + c * h, o.pos[2] + s * h]]; }

/* snap a point: to a wall end or chain point within tol metres, else to the grid; with `from`, hold square (0/45/90°) when close */
export function snapPoint(doc, x, z, tol, from = null, extra = []) {
  const ends = doc.objects.filter(o => WALLS.has(o.type)).flatMap(wallEnds).concat(extra);
  let best = null, bd = tol; for (const [ex, ez] of ends) { const d = Math.hypot(ex - x, ez - z); if (d < bd) { bd = d; best = [ex, ez]; } }
  if (best) return { x: best[0], z: best[1], snapped: 'end' };
  if (from) { const dx = x - from[0], dz = z - from[1], len = Math.hypot(dx, dz), a = Math.atan2(dz, dx), step = Math.PI / 4, q = Math.round(a / step) * step;
    if (len > .2 && Math.abs(a - q) < 6 * Math.PI / 180) { const L = snapV(len); return { x: +(from[0] + Math.cos(q) * L).toFixed(3), z: +(from[1] + Math.sin(q) * L).toFixed(3), snapped: 'square' }; } }
  return { x: +snapV(x).toFixed(3), z: +snapV(z).toFixed(3), snapped: 'grid' }; }

/* a wall object between two points (null if shorter than 10 cm) */
export function wallFromSeg(a, b, over = {}) { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .1) return null;
  return newObj('wall', Object.assign({ pos: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], rotY: Math.atan2(-dz, dx), size: [+len.toFixed(3), 2.8, .12], color: '#b9b2a6', label: 'Wall' }, over)); }

/* four walls and a floor for a rectangle between two corners */
export function roomFromRect(a, b) { const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), z0 = Math.min(a[1], b[1]), z1 = Math.max(a[1], b[1]);
  if (x1 - x0 < .5 || z1 - z0 < .5) return [];
  const pts = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], walls = pts.map((p, i) => wallFromSeg(p, pts[(i + 1) % 4]));
  const floor = newObj('floor', { pos: [(x0 + x1) / 2, 0, (z0 + z1) / 2], size: [+(x1 - x0).toFixed(3), .02, +(z1 - z0).toFixed(3)], color: '#6d5f52', label: 'Floor' });
  return [floor, ...walls]; }

/* the wall under a point (within tol metres of its line), with the offset along it from its centre */
export function wallAt(doc, x, z, tol) { let best = null;
  for (const o of doc.objects) { if (!WALLS.has(o.type)) continue; const r = o.rotY || 0, dx = x - o.pos[0], dz = z - o.pos[2];
    const lx = dx * Math.cos(r) - dz * Math.sin(r), lz = dx * Math.sin(r) + dz * Math.cos(r), d = Math.abs(lz);
    if (Math.abs(lx) <= o.size[0] / 2 && d < Math.max(tol, o.size[2]) && (!best || d < best.d)) best = { o, t: lx, d }; }
  return best; }

/* turn a wall into one with a door or window at offset t, kept clear of the wall's ends */
export function putOpening(o, kind, t) { const w = o.size[0], open = kind === 'door' ? Math.min(1.0, w * .4) : Math.min(1.6, w * .5), lim = Math.max(0, w / 2 - open / 2 - .05);
  const x0 = +Math.max(-lim, Math.min(lim, t)).toFixed(3); o.type = kind === 'door' ? 'doorwall' : 'windowwall'; delete o.doorX; delete o.winX;
  if (kind === 'door') o.doorX = x0; else o.winX = x0; if (!o.label || /^Wall/.test(o.label)) o.label = kind === 'door' ? 'Wall with door' : 'Wall with window'; return o; }

/* rescale a trace so the distance between two world points becomes `metres`, keeping point a fixed */
export function scaleTrace(tr, a, b, metres) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(d > 1e-4) || !(metres > 0)) return false; const k = metres / d;
  tr.mpp *= k; tr.x = a[0] + (tr.x - a[0]) * k; tr.z = a[1] + (tr.z - a[1]) * k; return true; }

/* read an image file into a downscaled JPEG data URL (long side ≤ max px) */
export function readTraceFile(file, max = 1600) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = () => rej(new Error('Could not read the file'));
  fr.onload = () => { const im = new Image(); im.onerror = () => rej(new Error('Not an image this browser can open (use PNG or JPEG; for a PDF, screenshot the page)'));
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(im, 0, 0, w, h); res({ src: cv.toDataURL('image/jpeg', .72), w, h }); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }

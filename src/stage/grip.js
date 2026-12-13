/* Lukuluku Stage: grip on lights. A net or diffusion frame standing in a film light's beam, within 3 m of it, cuts that light
   (nets ½ or 1 stop, diffusion 1 stop) and diffusion softens it. Flags need nothing here: they block light by casting shadows.
   applyGrip writes o.gripStops / o.gripSoft on each film light and returns the ids whose values changed. */
import { KIT, isLight, lightState } from './sets.js';

const D2R = Math.PI / 180;
function forward(o) { if (o.aim) { const dx = o.aim[0] - o.pos[0], dz = o.aim[2] - o.pos[2], n = Math.hypot(dx, dz) || 1; return [dx / n, dz / n]; } const r = o.rotY || 0; return [Math.sin(r), Math.cos(r)]; }

/* the grip pieces modifying one light */
export function gripOn(doc, o) { const S = lightState(o), [fx, fz] = forward(o), half = Math.min(80, (S.beam || 60) / 2 + 10) * D2R, out = [];
  for (const q of doc.objects) { const G = KIT[q.type]; if (!G || !G.grip || G.grip === 'flag' || q.off) continue; const dx = q.pos[0] - o.pos[0], dz = q.pos[2] - o.pos[2], d = Math.hypot(dx, dz);
    if (d < .15 || d > 3) continue; const cos = (dx * fx + dz * fz) / d; if (cos < Math.cos(half)) continue; out.push(q); }
  return out; }

export function applyGrip(doc) { const changed = [];
  for (const o of doc.objects) { const L = KIT[o.type]; if (!L || !isLight(o.type) || !L.film) continue;
    let st = 0, soft = 0; for (const q of gripOn(doc, o)) { const G = KIT[q.type]; st += G.cut || 0; if (G.soft) soft = Math.max(soft, G.soft); }
    st = Math.max(-3, st); const was = [o.gripStops || 0, o.gripSoft || 0];
    if (st) o.gripStops = st; else delete o.gripStops; if (soft) o.gripSoft = soft; else delete o.gripSoft;
    if (was[0] !== (o.gripStops || 0) || was[1] !== (o.gripSoft || 0)) changed.push(o.id); }
  return changed; }

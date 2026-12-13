/* Lukuluku Stage — moving shots.
   doc.anim = { dur: seconds, keys: [{ t, cam: {pos, target, O, focus, roll}, ppl: {id: {pos, y, rotY, pose, layers}}, lights: {id: {on, stops}} }] }
   A key captures the camera, every person's place, facing and pose, and every light's on/off and level. Between keys
   the camera follows a smooth (Catmull-Rom) path, people glide and turn, poses and light switches change at the key,
   and light levels fade. Scrubbing or playing puts that state into the scene without recording undo steps. */
import * as THREE from './three.bundle.js';
import { KIT, isLight, lightState } from './sets.js';
import { poseWord } from './characters.js';

const D2R = Math.PI / 180;
const clone = (o) => JSON.parse(JSON.stringify(o));
const lerp = (a, b, u) => a + (b - a) * u;
const lerp3 = (a, b, u) => [0, 1, 2].map((i) => lerp(a[i], b[i], u));
const angLerp = (a, b, u) => { let d = ((b - a + 540) % 360) - 180; return a + d * u; };
const cr = (p0, p1, p2, p3, u) => { const u2 = u * u, u3 = u2 * u; return .5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); };
const cr3 = (a, b, c, d, u) => [0, 1, 2].map((i) => cr(a[i], b[i], c[i], d[i], u));
const ease = (u) => u * u * (3 - 2 * u);
const pulled = new WeakSet();   // cameras whose focus distance a focus pull set (cleared when the pull ends)

export function captureKey(engine, t) {
  const doc = engine.doc; const c = doc.cam;
  const k = { t: +t.toFixed(2), cam: { pos: [...c.pos], target: [...c.target], O: c.O, focus: c.focus || '', roll: c.roll || 0 }, ppl: {}, lights: {} };
  for (const p of doc.people) k.ppl[p.id] = { pos: [...p.pos], y: p.y || 0, rotY: p.rotY || 0, pose: p.pose, layers: p.layers ? clone(p.layers) : null, poseEdit: p.poseEdit ? clone(p.poseEdit) : null };
  for (const o of doc.objects) if (isLight(o.type)) { const s = lightState(o); k.lights[o.id] = { on: s.on, stops: o.stops || 0 }; }
  return k;
}
export function addKey(doc, key) { doc.anim = doc.anim || { dur: 5, keys: [] }; const ks = doc.anim.keys; const i = ks.findIndex((k) => Math.abs(k.t - key.t) < .05); if (i >= 0) ks[i] = key; else ks.push(key); ks.sort((a, b) => a.t - b.t); }

/* state at time t → the scene (people moved in place; pose/light changes only when they differ) */
export function applyAt(engine, t, hooks = {}) {
  const doc = engine.doc, A = doc.anim; if (!A || !A.keys.length) return;
  const ks = A.keys; let i = ks.findIndex((k) => k.t > t); if (i < 0) i = ks.length; const k1 = ks[Math.min(i, ks.length - 1)], k0 = ks[Math.max(0, i - 1)];
  const span = k1.t - k0.t; let u = span > 0 ? Math.min(1, Math.max(0, (t - k0.t) / span)) : 0;
  const first = i - 1 === 0, last = i === ks.length - 1;
  const uc = first && last ? ease(u) : first ? .5 * u * u + .5 * u : last ? 1 - .5 * (1 - u) * (1 - u) - .5 * (1 - u) : u;   // ease into the move and out of it, not at every key
  // camera: smooth path through the keys
  const P = (j) => ks[Math.max(0, Math.min(ks.length - 1, j))].cam;
  const a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1);
  const cam = doc.cam; let pulling = false;
  if (i <= 0) { Object.assign(cam, clone(k0.cam)); }
  else if (i >= ks.length) { Object.assign(cam, clone(ks[ks.length - 1].cam)); }
  else { cam.pos = cr3(a.pos, b.pos, c.pos, d.pos, uc); cam.target = cr3(a.target, b.target, c.target, d.target, uc); cam.roll = lerp(b.roll || 0, c.roll || 0, uc); cam.O = uc < .5 ? b.O : c.O; cam.focus = uc < .5 ? b.focus : c.focus; }
  // people
  const repose = [];
  for (const p of doc.people) { const s0 = k0.ppl[p.id], s1 = k1.ppl[p.id] || s0; if (!s0) continue;
    const uu = i <= 0 ? 0 : i >= ks.length ? 1 : ease(u);
    p.pos = [lerp(s0.pos[0], s1.pos[0], uu), lerp(s0.pos[1], s1.pos[1], uu)]; p.y = lerp(s0.y || 0, s1.y || 0, uu); p.rotY = angLerp(s0.rotY, s1.rotY, uu);
    const g = engine.ents.get(p.id); if (g) { g.position.set(p.pos[0], p.y, p.pos[1]); g.rotation.y = p.rotY * D2R; }
    const src = (i >= ks.length || u >= 1) ? s1 : s0;   // poses switch at the key
    if (p.pose !== src.pose || JSON.stringify(p.layers || null) !== JSON.stringify(src.layers || null) || JSON.stringify(p.poseEdit || null) !== JSON.stringify(src.poseEdit || null)) {
      p.pose = src.pose; if (src.layers) p.layers = clone(src.layers); else delete p.layers; if (src.poseEdit) p.poseEdit = clone(src.poseEdit); else delete p.poseEdit; repose.push(p.id); } }
  // lights
  let relight = false;
  for (const o of doc.objects) { const l0 = k0.lights[o.id], l1 = k1.lights[o.id] || l0; if (!l0) continue;
    const on = (i >= ks.length || u >= 1) ? l1.on : l0.on; const stops = lerp(l0.stops, l1.stops, i <= 0 ? 0 : i >= ks.length ? 1 : u);
    if (lightState(o).on !== on) { o.on = on; relight = true; }
    if (Math.abs((o.stops || 0) - stops) > .01) { o.stops = +stops.toFixed(2); relight = true; } }
  for (const id of repose) engine.rebuild(id);
  hooks.cam && hooks.cam(); if (relight || repose.length) hooks.relight && hooks.relight(); engine.dirty = true;
  // focus pull: when the focus changes between two keys, rack smoothly from one person to the other across the move
  if (i > 0 && i < ks.length && b.focus && c.focus && b.focus !== c.focus && engine.person(b.focus) && engine.person(c.focus)) {
    const at = new THREE.Vector3().fromArray(cam.pos), d0 = engine.headPos(engine.person(b.focus))?.distanceTo(at), d1 = engine.headPos(engine.person(c.focus))?.distanceTo(at);
    if (d0 && d1) { cam.focusDist = d0 + (d1 - d0) * ease(u); cam.focus = u < .5 ? b.focus : c.focus; pulling = true; } }
  if (!pulling && cam.focusDist && pulled.has(cam)) cam.focusDist = null;
  if (pulling) pulled.add(cam); else pulled.delete(cam);
}

/* the motion in words, for video prompts */
export function describeMotion(engine) {
  const doc = engine.doc, A = doc.anim; if (!A || A.keys.length < 2) return null;
  const k0 = A.keys[0], k1 = A.keys[A.keys.length - 1]; const out = [];
  const v = (a) => new THREE.Vector3(...a); const p0 = v(k0.cam.pos), p1 = v(k1.cam.pos), t0 = v(k0.cam.target), t1 = v(k1.cam.target);
  const d0 = p0.distanceTo(t0), d1 = p1.distanceTo(t1); const cam = [];
  const yaw = (p, t) => Math.atan2(p.x - t.x, p.z - t.z) / D2R; const orbit = ((yaw(p1, t1) - yaw(p0, t0) + 540) % 360) - 180;
  const look = (p, t) => Math.atan2(t.x - p.x, t.z - p.z) / D2R; const pan = ((look(p1, t1) - look(p0, t0) + 540) % 360) - 180;
  const moved = p0.distanceTo(p1);
  if (Math.abs(orbit) > 20 && moved > .5) cam.push(`orbits ${orbit > 0 ? 'to the right' : 'to the left'} around the subject (about ${Math.round(Math.abs(orbit))}°)`);
  else if (moved > .4) { const side = new THREE.Vector3().subVectors(t0, p0).cross(new THREE.Vector3(0, 1, 0)).normalize(); const lat = p1.clone().sub(p0).dot(side); if (Math.abs(lat) > .5) cam.push(`tracks ${lat > 0 ? 'right' : 'left'} alongside`); }
  if (d1 < d0 * .8) cam.push(d1 < d0 * .55 ? 'pushes in close' : 'slowly pushes in'); else if (d1 > d0 * 1.25) cam.push(d1 > d0 * 1.8 ? 'pulls far back to reveal the space' : 'slowly pulls back');
  if (p1.y - p0.y > .4) cam.push('cranes up'); else if (p0.y - p1.y > .4) cam.push('cranes down');
  if (moved < .3 && Math.abs(pan) > 12) cam.push(`pans ${pan > 0 ? 'left' : 'right'}`);
  if (Math.abs((k1.cam.roll || 0) - (k0.cam.roll || 0)) > 5) cam.push('tilts into a Dutch angle');
  if (k0.cam.focus && k1.cam.focus && k0.cam.focus !== k1.cam.focus) cam.push(`focus pulls from ${k0.cam.focus} to ${k1.cam.focus}`);
  if (cam.length) out.push('The camera ' + cam.join(', then '));
  for (const p of doc.people) { const s0 = k0.ppl[p.id], s1 = k1.ppl[p.id]; if (!s0 || !s1) continue; const bits = [];
    const dp = Math.hypot(s1.pos[0] - s0.pos[0], s1.pos[1] - s0.pos[1]);
    if (dp > .5) { const c0 = v(k0.cam.pos); const a0 = Math.hypot(s0.pos[0] - c0.x, s0.pos[1] - c0.z), a1 = Math.hypot(s1.pos[0] - c0.x, s1.pos[1] - c0.z);
      bits.push(a1 < a0 - .4 ? 'walks toward the camera' : a1 > a0 + .4 ? 'walks away from the camera' : 'crosses the frame'); }
    if (Math.abs(((s1.rotY - s0.rotY + 540) % 360) - 180) > 45) bits.push('turns around');
    if (s1.pose !== s0.pose || JSON.stringify(s1.layers) !== JSON.stringify(s0.layers)) bits.push('ends ' + poseWord({ ...p, pose: s1.pose, layers: s1.layers, poseEdit: null }));
    if (bits.length) out.push(`${p.name} ${bits.join(', then ')}`); }
  for (const o of doc.objects) { const l0 = k0.lights[o.id], l1 = k1.lights[o.id]; if (!l0 || !l1) continue; const nm = (o.label || KIT[o.type]?.label || 'a light').toLowerCase();
    if (l0.on !== l1.on) out.push(`the ${nm} switches ${l1.on ? 'on' : 'off'}`); else if (Math.abs(l1.stops - l0.stops) > .9) out.push(`the ${nm} ${l1.stops > l0.stops ? 'brightens' : 'dims'}`); }
  return out.length ? out.join('; ') + ` (over about ${Math.round(A.dur)} seconds)` : null;
}

/* record the viewport while the shot plays: an animatic .webm */
export async function recordAnimatic(canvas, playFn, durS) {
  if (!canvas.captureStream || !window.MediaRecorder) throw new Error('This browser cannot record video');
  const stream = canvas.captureStream(30); const types = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) || ''; const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 8e6 } : undefined);
  const chunks = []; rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise((r) => (rec.onstop = r)); rec.start(200); await playFn(); await new Promise((r) => setTimeout(r, 250)); rec.stop(); await done;
  return new Blob(chunks, { type: mime || 'video/webm' });
}

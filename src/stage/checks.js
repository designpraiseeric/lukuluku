/* Lukuluku Stage: Checks. Reads the scene, the shot camera and the saved shots and reports what an editor,
   a script supervisor or a gaffer would flag: the 180° line, the 30° rule, coverage, gear in frame and mixed colour temperature.
   Each finding: { level: 'problem' | 'note', title, body, act?: { kind: 'shot' | 'select', id } }. */
import * as THREE from './three.bundle.js';
import { KIT, isLight, lightState } from './sets.js';
import { allCams, seesPoint } from './cams.js';

const D2R = Math.PI / 180;
const flat = (a) => new THREE.Vector2(a[0], a[2] ?? a[1]);
const personXZ = (p) => new THREE.Vector2(p.pos[0], p.pos[1]);
const TIGHT = new Set(['ECU', 'CU', 'MCU', 'MS', 'OTS']);

/* the action axis: the focus person and whoever they look at (else the nearest other person) */
export function actionAxis(doc, focusId) {
  if (doc.people.length < 2) return null;
  const A = doc.people.find(p => p.id === focusId) || doc.people[0];
  let B = doc.people.find(p => p !== A && p.name === A.lookAt);
  if (!B) B = doc.people.filter(p => p !== A).sort((p, q) => personXZ(p).distanceTo(personXZ(A)) - personXZ(q).distanceTo(personXZ(A)))[0];
  return { A, B };
}
/* which side of the A–B line a camera stands on: +1 or -1 (0 on the line) */
export function sideOf(axis, camPos) { const a = personXZ(axis.A), b = personXZ(axis.B), c = flat(camPos);
  const cr = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); return Math.abs(cr) < 0.05 ? 0 : Math.sign(cr); }

export function runChecks({ doc, engine, analysis, focusId }) {
  const out = [], shots = doc.shots || [];
  const problem = (title, body, act) => out.push({ level: 'problem', title, body, act });
  const note = (title, body, act) => out.push({ level: 'note', title, body, act });

  // 1. the 180° line, across the saved shots and the current camera
  const axis = actionAxis(doc, focusId);
  if (axis) {
    const sides = shots.map(s => ({ s, side: sideOf(axis, s.cam.pos) })).filter(x => x.side);
    const cur = sideOf(axis, doc.cam.pos);
    const tally = sides.reduce((m, x) => (m[x.side] = (m[x.side] || 0) + 1, m), {});
    const major = (tally[1] || 0) >= (tally[-1] || 0) ? 1 : -1;
    for (const x of sides) if (x.side !== major && sides.length >= 2) problem(`“${x.s.name}” crosses the 180° line`, `It is on the other side of the ${axis.A.name}–${axis.B.name} axis from the rest of the coverage, so screen direction flips on the cut. Move the camera back across, bridge it with a moving shot that crosses the line, or keep it as a deliberate cross.`, { kind: 'shot', id: x.s.id });
    if (sides.length && cur && cur !== major) problem('The camera is across the 180° line', `The shot camera is on the other side of the ${axis.A.name}–${axis.B.name} axis from your saved shots. ${axis.A.name} and ${axis.B.name} will swap sides of frame on the cut.`);
  }

  // 2. the 30° rule between consecutive saved shots of the same subject and size
  for (let i = 1; i < shots.length; i++) { const p = shots[i - 1], q = shots[i];
    if (!p.code || !q.code || p.code !== q.code || (p.mainId && q.mainId && p.mainId !== q.mainId)) continue;
    const tp = flat(p.cam.target), tq = flat(q.cam.target), vp = flat(p.cam.pos).sub(tp), vq = flat(q.cam.pos).sub(tq);
    const ang = Math.acos(THREE.MathUtils.clamp(vp.clone().normalize().dot(vq.clone().normalize()), -1, 1)) / D2R, ratio = vq.length() / (vp.length() || 1);
    if (ang < 30 && ratio > .75 && ratio < 1.33 && p.cam.O === q.cam.O) problem(`Jump cut: “${p.name}” → “${q.name}”`, `Same subject, same size and only ${Math.round(ang)}° apart, so the cut will look like a jump. Move the camera at least 30° round, or change the size (e.g. ${p.code} → a tighter or wider shot).`, { kind: 'shot', id: q.id }); }

  // 2b. the rig: cameras rolling together must not see each other, and should stay on one side of the line
  const rig = doc.cams && doc.cams.length ? allCams(doc) : [];
  if (rig.length > 1) {
    for (let i = 0; i < rig.length; i++) for (let j = i + 1; j < rig.length; j++) { const c = rig[i], o = rig[j], cSees = seesPoint(c, doc.look, o.pos), oSees = seesPoint(o, doc.look, c.pos);
      if (cSees && oSees) problem(`Cameras ${c.id} and ${o.id} see each other`, `Rolling together, each camera would have the other (and its operator) in shot. Bring them to the same side of the action, side by side, with one on a longer lens.`, { kind: 'cam', id: c.on ? o.id : c.id });
      else if (cSees || oSees) { const [seer, seen] = cSees ? [c, o] : [o, c]; problem(`Camera ${seen.id} is in camera ${seer.id}'s shot`, `Rolling together, camera ${seer.id} would see camera ${seen.id} and its operator. Move ${seen.id} behind ${seer.id}, beside it out of frame, or put ${seen.id} on a longer lens further back.`, { kind: 'cam', id: seen.on ? seer.id : seen.id }); } }
    if (axis) { const s = rig.map(c => ({ c, side: sideOf(axis, c.pos) })).filter(x => x.side), pos = s.filter(x => x.side > 0), neg = s.filter(x => x.side < 0);
      const few0 = pos.length <= neg.length ? pos : neg, liveOnly = few0.length === 1 && few0[0].c.on && out.some(x => x.title.startsWith('The camera is across'));
      if (pos.length && neg.length && !liveOnly) { const few = pos.length <= neg.length ? pos : neg; problem(`Camera${few.length > 1 ? 's' : ''} ${few.map(x => x.c.id).join(', ')} across the 180° line`, `The rig straddles the ${axis.A.name}–${axis.B.name} line, so cutting between cameras flips screen direction. Bring ${few.map(x => x.c.id).join(', ')} round to the same side as the others.`, { kind: 'cam', id: few[0].c.id }); } } }

  // 3. coverage: a single on everyone who matters, once there is coverage to judge
  if (shots.length >= 2 && shots.some(s => s.code)) for (const person of doc.people.filter(p => !p.extra).slice(0, 6)) {
    const has = shots.some(s => s.mainId === person.id && TIGHT.has(s.code));
    if (!has) note(`No single on ${person.name}`, `No saved shot holds ${person.name} alone at a medium shot or tighter. Editors usually want one for reactions and for cutting around lines.`, { kind: 'select', id: person.id }); }

  // 4. gear in frame: film lights (stands, softboxes) the shot camera can see
  const cam = engine.shotCam; engine.applyCam(); cam.updateMatrixWorld(true);
  for (const o of doc.objects.filter(o => KIT[o.type] && ((isLight(o.type) && KIT[o.type].film) || (KIT[o.type].grip && !o.inShot)))) {
    const g = engine.ents.get(o.id); if (!g) continue; g.updateWorldMatrix(true, false); const c = g.getWorldPosition(new THREE.Vector3()).project(cam);
    if (c.z < 1 && Math.abs(c.x) < .98 && Math.abs(c.y) < .98) problem(`${o.label || KIT[o.type].label} is in frame`, KIT[o.type].grip ? 'A grip stand (flag, net or frame) is in the shot. Move it out of frame or bring it closer to its light.' : 'A film light (stand, head or modifier) is visible in the shot. Move it out of frame, cheat the camera, or turn it into a practical if it belongs in the world.', { kind: 'select', id: o.id }); }

  // 5. colour temperature: lights that are on, more than ~1500 K apart
  const lit = doc.objects.filter(o => KIT[o.type] && isLight(o.type)).map(o => ({ o, S: lightState(o) })).filter(x => x.S.on && x.S.K);
  if (lit.length >= 2) { const lo = lit.reduce((a, b) => b.S.K < a.S.K ? b : a), hi = lit.reduce((a, b) => b.S.K > a.S.K ? b : a);
    if (hi.S.K - lo.S.K >= 1500) note('Mixed colour temperature', `${lo.o.label || KIT[lo.o.type].label} is ${lo.S.K} K and ${hi.o.label || KIT[hi.o.type].label} is ${hi.S.K} K. Fine as a choice (warm practicals against cool fill); otherwise gel one to match.`, { kind: 'select', id: hi.o.id }); }

  // 6. nobody in frame
  if (analysis && doc.people.length && !analysis.people.length) note('Nobody is in frame', `The shot camera sees none of the cast (${doc.people.map(p => p.name).join(', ')}). Fine for an insert or establishing shot.`);

  return out.sort((a, b) => (a.level === 'problem' ? 0 : 1) - (b.level === 'problem' ? 0 : 1));
}

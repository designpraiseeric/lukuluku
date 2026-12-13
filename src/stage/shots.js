/* Lukuluku Stage — shot analysis, prompts and coverage. */
import * as THREE from './three.bundle.js';
import { CATALOG as CAT } from './catalog.js';
import { describe, POSES, poseWord } from './characters.js';
import { shotWords } from './shotcomp.js';
import { describeMotion } from './anim.js';
import { OPTICS } from './engine.js';
import { sensorOf, exposureOf, bodyOf, cameraLine, focalOf, dofStop, lensWords } from './exposure.js';
import { KIT, isLight, lightState, GELS } from './sets.js';
import { PRESETS } from './sets.js';

const D2R = Math.PI / 180;
const lc = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : '';
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
const strip = s => (s || '').replace(/\s*\(baseline\)/, '').replace(/\.$/, '');
const SIZES = [[.62, 'extreme close-up', 'ECU'], [.4, 'close-up', 'CU'], [.27, 'medium close-up', 'MCU'], [.18, 'medium shot', 'MS'], [.115, 'medium wide shot', 'MWS'], [.058, 'wide shot', 'WS'], [0, 'extreme wide shot', 'EWS']];

/* What the shot camera sees: framing, angle, every visible person's placement, facing and eyeline. */
export function analyse(engine) {
  const doc = engine.doc, cam = engine.shotCam; engine.applyCam(); cam.updateMatrixWorld(true);
  const camPos = cam.position.clone(); const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  const fp = engine.focusPerson();
  const people = [];
  for (const p of doc.people) {
    const g = engine.ents.get(p.id); if (!g) continue; g.updateMatrixWorld(true); const J = g.userData.J;
    const head = engine.headPos(p), top = J.headTop.getWorldPosition(new THREE.Vector3()), chin = J.neck.getWorldPosition(new THREE.Vector3());
    const hips = J.hips.getWorldPosition(new THREE.Vector3()), feet = J.footL.getWorldPosition(new THREE.Vector3());
    const v = head.clone().project(cam), vh = hips.clone().project(cam), vt = top.clone().project(cam), vc = chin.clone().project(cam);
    const inFrame = (q) => q.z < 1 && Math.abs(q.x) <= 1.02 && Math.abs(q.y) <= 1.02;
    const visible = inFrame(v) || inFrame(vh);
    if (!visible) { people.push({ p, visible: false }); continue; }
    const headFrac = Math.abs(vt.y - vc.y) / 2;
    const dist = head.distanceTo(camPos);
    // facing: the head's forward vs the direction to camera
    const hf = new THREE.Vector3(0, 0, 1).applyQuaternion(J.head.getWorldQuaternion(new THREE.Quaternion())); hf.y = 0; hf.normalize();
    const toCam = camPos.clone().sub(head); toCam.y = 0; toCam.normalize();
    const ang = Math.acos(THREE.MathUtils.clamp(hf.dot(toCam), -1, 1)) / D2R;
    const side = new THREE.Vector3().crossVectors(toCam, hf).y; // >0: turned toward screen-left (camera's left)
    const dirW = side > 0 ? 'right' : 'left';
    let facing = ang < 18 ? 'facing the camera' : ang < 60 ? `in three-quarter view, turned toward frame ${dirW}` : ang < 120 ? `in profile, facing frame ${dirW}` : ang < 160 ? 'turned mostly away from camera' : 'with their back to camera';
    let eyeline = '';
    if (p.lookAt === 'camera') eyeline = 'looking straight into the lens';
    else if (p.lookAt && p.lookAt !== 'none') eyeline = `looking at ${p.lookAt}`;
    const xPos = v.x < -.5 ? 'on the left third of frame' : v.x < -.14 ? 'left of centre' : v.x > .5 ? 'on the right third of frame' : v.x > .14 ? 'right of centre' : 'in the centre of frame';
    const cut = vh.y > -1 ? (feet.clone().project(cam).y > -1 ? 'full figure in frame' : 'framed from the knees or thighs up') : (vc.y < -1 ? 'face only' : 'framed from the chest or waist up');
    people.push({ p, visible: true, x: v.x, y: v.y, headFrac, dist, facing, eyeline, xPos, cut, pose: poseWord(p) || 'standing' });
  }
  const vis = people.filter(q => q.visible).sort((a, b) => a.dist - b.dist);
  const main = vis.find(q => fp && q.p.id === fp.id) || vis[0];
  const size = main ? SIZES.find(([t]) => main.headFrac >= t) : SIZES[SIZES.length - 1];
  let shotSize = size[1], code = size[2];
  if (vis.length === 2 && ['MS', 'MWS', 'MCU', 'WS'].includes(code)) shotSize = shotSize.replace(/ shot$/, '') + ' two-shot';
  if (vis.length >= 3 && ['WS', 'MWS', 'MS'].includes(code)) shotSize += ` of a group of ${vis.length}`;
  // over-the-shoulder: a near person close to the frame edge, large and soft, facing away
  const near = vis[0];
  if (vis.length >= 2 && near && near !== main && near.dist < main.dist * .6 && /away|back|profile/.test(near.facing)) { shotSize = `over-the-shoulder ${size[1]}`; code = 'OTS'; }
  // camera height / angle relative to the main subject's eyes
  let angle = 'eye-level';
  if (main) { const hp = engine.headPos(main.p); const dy = camPos.y - hp.y, dh = Math.hypot(camPos.x - hp.x, camPos.z - hp.z); const a = Math.atan2(dy, dh) / D2R;
    angle = a > 65 ? 'overhead, looking straight down' : a > 28 ? 'high angle looking down' : a > 9 ? 'slightly high angle' : a < -28 ? 'very low angle looking up' : a < -9 ? 'low angle looking up' : 'eye-level'; }
  if (doc.cam.roll) angle += `, Dutch tilt ${Math.abs(doc.cam.roll)}°`;
  // notable set pieces in frame
  const props = []; for (const o of doc.objects) { if (isLight(o.type)) continue; if (['floor', 'wall', 'doorwall', 'windowwall', 'slab', 'column'].includes(o.type) && !/rug|cross|picture|kiosk|umbrella|dispenser|cabinet|pulpit|platform|bench|dashboard|steering/i.test(o.label || '')) continue;
    const e = engine.ents.get(o.id); if (!e) continue; const b = new THREE.Box3().setFromObject(e).getCenter(new THREE.Vector3()).project(cam); if (b.z < 1 && Math.abs(b.x) < 1 && Math.abs(b.y) < 1) props.push((o.label || o.type).toLowerCase()); }
  return { shotSize, code, angle, main, people: vis, offscreen: people.filter(q => !q.visible).map(q => q.p.name), props: [...new Set(props)].slice(0, 8), focus: fp?.name, lights: lightWords(engine, cam) };
}
/* every light in words: practicals in frame (on or switched off), off-screen practicals that still light the scene, film lights by direction and quality */
function kWord(K) { return !K ? '' : K < 2300 ? 'deep amber' : K < 3300 ? 'warm tungsten' : K < 4500 ? 'warm-neutral' : K < 6200 ? 'daylight' : 'cool blue'; }
export function lightWords(engine, cam) {
  const out = []; const doc = engine.doc; const T = new THREE.Vector3().fromArray(doc.cam.target);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  for (const o of doc.objects) {
    if (!isLight(o.type)) continue; const S = lightState(o), g = engine.ents.get(o.id); if (!g) continue;
    const lab = (o.label || KIT[o.type].label).replace(/ \(off\)$/, ''); const name = /^[A-Z]{2}/.test(lab) ? lab : lab[0].toLowerCase() + lab.slice(1);
    const col = [kWord(S.K), S.gel !== 'none' ? GELS[S.gel][0].replace(/^(Full|Plus|Minus|Red|Blue|Amber|Teal|Purple)/, m => m.toLowerCase()) + ' gel' : ''].filter(Boolean).join(', ');
    const wp = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()); const pr = wp.clone().project(cam);
    const inFrame = pr.z < 1 && Math.abs(pr.x) < 1 && Math.abs(pr.y) < 1;
    if (!S.film) {
      if (inFrame) out.push(S.on ? `a ${name}, switched on${col ? ' (' + col + ')' : ''}${S.flicker !== 'none' ? ', flickering' : ''}` : `a ${name}, switched off`);
      else if (S.on) out.push(`${col ? col + ' ' : ''}light spilling in from an off-screen ${name}`);
      continue;
    }
    if (!S.on) continue;
    const d = wp.clone().sub(T); const len = d.length() || 1; d.divideScalar(len);
    const side = d.dot(right), front = -d.dot(fwd), up = d.y;
    const dir = front < -.35 ? (Math.abs(side) > .3 ? `behind and to camera ${side > 0 ? 'right' : 'left'} (rim light)` : 'behind the subject (backlight)') : Math.abs(side) < .25 ? 'from beside the camera (frontal)' : `from camera ${side > 0 ? 'right' : 'left'}`;
    const h = up > .55 ? ', high' : up < -.15 ? ', from below' : '';
    out.push(`${S.soft > .6 ? 'soft' : S.soft < .3 ? 'hard' : 'medium-soft'} ${col || 'white'} ${o.type === 'bounce' ? 'bounce fill' : name.replace(/ \(.*\)/, '')} ${dir}${h}${S.fixture && inFrame ? ' (the lamp is visible in frame)' : ''}`);
  }
  return out;
}

function lookWords(look, cam) {
  const L = CAT.lighting[look.L], O = CAT.optics[cam.O || look.O], C = CAT.color[look.C], K = CAT.lens[look.K], D = CAT.diffusion[look.D], M = CAT.medium[look.M];
  const ref = v => v.ref && v.ref !== '—' ? ` (reference: ${v.ref})` : '';
  return {
    light: `${strip(L.name)} lighting: ${lc(strip(L.recipe))}${ref(L)}`,
    lens: `shot on a ${strip(O.name)} lens: ${lc(strip(O.recipe))}`,
    atmo: look.H === 'H1' ? 'light haze in the air, visible light shafts and glowing practicals' : '',
    glass: look.K !== 'K0' ? `${lc(strip(K.name))}: ${lc(strip(K.recipe))}` : '',
    diff: look.D !== 'D0' ? `${lc(strip(D.name))} filter: ${lc(strip(D.recipe))}` : '',
    col: `${strip(C.name)} colour grade: ${lc(strip(C.recipe))}${ref(C)}`,
    med: look.M === 'M0' ? 'clean digital capture' : `${strip(M.name)} look: ${lc(strip(M.recipe))}`,
    ar: look.A === '0.56' ? '9:16 vertical' : `${look.A}:1`,
  };
}
const arString = a => ({ '0.56': '9:16', '1.19': '119:100', '1.33': '4:3', '1.43': '143:100', '1.66': '5:3', '1.85': '37:20', '1.90': '19:10', '2.00': '2:1', '2.20': '11:5', '2.39': '239:100', '2.76': '69:25' }[a] || '16:9');

export function buildPrompt(engine, opts = {}) {
  const doc = engine.doc, A = analyse(engine), W = lookWords(doc.look, doc.cam), style = opts.style || 'image';
  const set = PRESETS[doc.preset]?.desc || doc.setDesc || 'a simple set';
  const lines = A.people.map(q => { const bits = [`${q.p.name}: ${describe(q.p)}, ${q.pose}`, q.xPos, q.facing, q.eyeline, q.p.note].filter(Boolean); return bits.join(', '); });
  const comp = A.people.length ? A.people.map(q => `${q.p.name} ${q.xPos.replace('on the ', '').replace('in the ', '').replace(' of frame', '')}${q.dist > (A.main?.dist || 0) * 1.35 ? ' (further back)' : q !== A.main && q.dist < (A.main?.dist || 1) * .7 ? ' (foreground, soft)' : ''}`).join('; ') : '';
  const note = opts.note || doc.cam.note || '';
  const focusLine = A.focus ? `Focus on ${A.focus}.` : '';
  const sw = shotWords(doc.cam.shot, style); const camLine = `${cap(A.shotSize)}, ${A.angle} camera${sw ? ', ' + sw : ''}${style === 'video' && doc.cam.shot?.move ? '' : ''}${lensWords(doc.cam, OPTICS[doc.cam.O] || OPTICS.O1) ? `, on ${lensWords(doc.cam, OPTICS[doc.cam.O] || OPTICS.O1)}` : ''}${bodyOf(doc.cam) ? `, shot on ${bodyOf(doc.cam).name}${(exposureOf(doc.cam).angle || 180) >= 270 ? ' with a wide shutter (smeared motion)' : (exposureOf(doc.cam).angle || 180) <= 90 ? ' with a narrow shutter (crisp, staccato motion)' : ''}` : ''}`;
  const control = opts.control ? `Use the attached control images: match the composition and scale of the depth map, match every body position to the pose skeletons, and use the ID mask legend (${opts.legend || 'see legend'}) to keep each person where they are. ` : '';
  if (style === 'json') return JSON.stringify(shotJSON(engine, A, W), null, 2);
  if (style === 'mj') return [`cinematic film still, ${note ? note + ', ' : ''}${A.shotSize}, ${A.angle} camera${sw ? ', ' + sw : ''}`, ...A.people.map(q => `${describe(q.p)}, ${q.pose}, ${q.xPos}, ${q.facing}${q.eyeline ? ', ' + q.eyeline : ''}`), `set: ${set}`, ...A.lights, W.light, W.lens, W.atmo, W.glass, W.diff, W.col, W.med].filter(Boolean).join(', ') + ` --ar ${arString(doc.look.A)} --style raw`;
  if (style === 'video') return [`Cinematic live-action shot. ${note ? cap(note) + '. ' : ''}${camLine}. ${focusLine}`, ...lines.map(l => `- ${l}.`), `Set — ${set}.`, A.props.length ? `In frame — ${A.props.join(', ')}.` : '', `Camera — ${W.lens}; ${describeMotion(engine) || doc.cam.shot?.move || 'held shot with subtle natural movement unless the action says otherwise'}.`, `Lighting — ${W.light}.`, A.lights.length && `Lights — ${A.lights.join('; ')}.`, W.atmo && `Atmosphere — ${W.atmo}.`, W.glass && `Glass — ${W.glass}.`, W.diff && `Filtration — ${W.diff}.`, `Look — ${W.col}.`, `Format — ${W.med}; ${W.ar} aspect ratio.`, control && `Reference — ${control}`, 'Photorealistic, natural skin texture, no text or captions.'].filter(Boolean).join('\n');
  return [`${control}Cinematic film still. ${note ? cap(note) + '. ' : ''}${camLine}. ${focusLine}`, lines.map(l => cap(l) + '.').join(' '), comp && `Blocking: ${comp}.`, `Set: ${set}${A.props.length ? '; in frame: ' + A.props.join(', ') : ''}.`, A.lights.length && `Lights: ${A.lights.join('; ')}.`, `${cap(W.light)}.`, `${cap(W.lens)}.`, W.atmo && `${cap(W.atmo)}.`, W.glass && `${cap(W.glass)}.`, W.diff && `${cap(W.diff)}.`, `${cap(W.col)}.`, `${cap(W.med)}.`, `${W.ar} aspect ratio.`, 'Photorealistic, natural skin texture, true-to-life skin tones.'].filter(Boolean).join(' ');
}

export function shotJSON(engine, A, W) {
  A = A || analyse(engine); W = W || lookWords(engine.doc.look, engine.doc.cam); const doc = engine.doc, O = OPTICS[doc.cam.O] || OPTICS.O1;
  return { tool: 'Lukuluku Stage', set: { preset: doc.preset, description: PRESETS[doc.preset]?.desc || doc.setDesc, in_frame: A.props, lights: A.lights },
    camera: { shot_size: A.shotSize, angle: A.angle, lens_mm_s35: O.f, lens_mm: +focalOf(doc.cam, O).toFixed(1), stop: dofStop(doc.cam, O), ...(lensWords(doc.cam, O) ? { lens: lensWords(doc.cam, O) } : {}), ...(bodyOf(doc.cam) ? { body: bodyOf(doc.cam).name, sensor_mm: sensorOf(doc.cam), ...(({ iso, fps, angle, nd }) => ({ iso, fps, shutter_angle: angle, nd }))(exposureOf(doc.cam, O)) } : {}), position_m: doc.cam.pos.map(v => +v.toFixed(2)), target_m: doc.cam.target.map(v => +v.toFixed(2)), focus_on: A.focus || null, aspect: W.ar, roll_deg: doc.cam.roll || 0 },
    people: A.people.map(q => ({ name: q.p.name, description: describe(q.p), pose: q.pose, frame_position: q.xPos, frame_xy: [+q.x.toFixed(2), +q.y.toFixed(2)], distance_m: +q.dist.toFixed(2), facing: q.facing, eyeline: q.eyeline || null, note: q.p.note || null })),
    offscreen: A.offscreen, look: { code: ['L', 'H', 'C', 'K', 'D', 'M'].map(k => doc.look[k]).concat([doc.cam.O]).join('·'), lighting: W.light, lens: W.lens, atmosphere: W.atmo || null, colour: W.col, medium: W.med }, action: doc.cam.note || null };
}

/* ---------- coverage: one blocking, a set of camera setups on one side of the line ---------- */
export function coverage(engine, names) {
  const doc = engine.doc; const ppl = (names && names.length ? names.map(n => engine.person(n)) : doc.people.slice(0, 2)).filter(Boolean);
  if (!ppl.length) return [];
  const H = ppl.map(p => engine.headPos(p)); const camP = new THREE.Vector3().fromArray(doc.cam.pos); const up = new THREE.Vector3(0, 1, 0);
  const mk = (name, pos, target, O, focus, N) => { const c = clearCam(engine, { pos: pos.toArray(), target: target.toArray(), O, focus }, [focus]); return { name, cam: { pos: c.pos.map(v => +v.toFixed(3)), target: c.target.map(v => +v.toFixed(3)), O, focus, N: N || undefined, roll: 0 } }; };
  const out = [];
  if (ppl.length === 1) {
    const a = H[0], p = ppl[0]; const g = engine.ents.get(p.id); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion); fwd.y = 0; fwd.normalize();
    const toCam = camP.clone().sub(a).setY(0).normalize(); const dir = toCam.dot(fwd) > -.2 ? toCam.clone().lerp(fwd, .5).normalize() : fwd;
    const at = (d, h, az = 0) => a.clone().addScaledVector(dir.clone().applyAxisAngle(up, az * D2R), d).setY(h);
    const ar = parseFloat(doc.look.A); const dist = (O, size) => (g.userData.H * g.scale.y / 7.5 / FRAMES[size]) / 2 / (sensorOf(doc.cam) / 2 / OPTICS[O].f / ar);
    out.push(mk(`Wide — ${p.name}`, at(dist('O2', 'WS'), a.y + .1, -12), a.clone().setY(a.y - .55), 'O2', p.name));
    out.push(mk(`Medium — ${p.name}`, at(dist('O1', 'MS'), a.y, -18), a.clone().setY(a.y - .2), 'O1', p.name));
    out.push(mk(`Close-up — ${p.name}`, at(dist('O6', 'CU'), a.y, -22), a.clone().setY(a.y - .02), 'O6', p.name));
    out.push(mk(`Low-angle hero — ${p.name}`, at(1.5, Math.max(.35, a.y - 1.0), 15), a.clone().setY(a.y - .1), 'O2', p.name));
    out.push(mk(`High angle — ${p.name}`, at(1.9, a.y + 1.3, 25), a.clone().setY(a.y - .3), 'O1', p.name));
    out.push(mk(`Profile — ${p.name}`, at(1.9, a.y, 80), a.clone(), 'O7', p.name));
    return out;
  }
  const [A, B] = ppl, a = H[0], b = H[1]; const mid = a.clone().lerp(b, .5); const ab = b.clone().sub(a).setY(0); const dAB = ab.length(); ab.normalize();
  let n = new THREE.Vector3().crossVectors(up, ab).normalize(); if (camP.clone().sub(mid).dot(n) < 0) n.negate(); // stay on the current side of the 180° line
  const ar = parseFloat(doc.look.A); const dist = (O, size) => { const tanV = sensorOf(doc.cam) / 2 / OPTICS[O].f / ar; return (engine.ents.get(A.id).userData.H * engine.ents.get(A.id).scale.y / 7.5 / FRAMES[size]) / 2 / tanV; };
  const two = (O, size) => { const tanH = sensorOf(doc.cam) / 2 / OPTICS[O].f; return Math.max(dist(O, size), (dAB + .8) / 2 / tanH * 1.1); };
  const eye = (a.y + b.y) / 2;
  out.push(mk(`Master wide`, mid.clone().addScaledVector(n, two('O2', 'WS')).setY(eye + .1), mid.clone().setY(eye - .45), 'O2', A.name));
  out.push(mk(`Two-shot`, mid.clone().addScaledVector(n, two('O1', 'MS')).setY(eye - .05), mid.clone().setY(eye - .18), 'O1', A.name));
  const ots = (fgH, bgH) => { const back = fgH.clone().sub(bgH).setY(0); const L = back.length(); back.normalize(); const d = Math.max(dist('O7', 'MCU'), L + .55); return bgH.clone().addScaledVector(back, d).addScaledVector(n, .38).setY(bgH.y + .04); };
  out.push(mk(`Over ${B.name}'s shoulder on ${A.name}`, ots(b, a), a.clone().addScaledVector(n, .08).setY(a.y - .06), 'O7', A.name));
  out.push(mk(`Over ${A.name}'s shoulder on ${B.name}`, ots(a, b), b.clone().addScaledVector(n, .08).setY(b.y - .06), 'O7', B.name));
  const cu = (h, other) => { const toO = other.clone().sub(h).setY(0).normalize(); const d = toO.clone().lerp(n, .45).normalize(); return h.clone().addScaledVector(d, dist('O6', 'CU')).setY(h.y); };
  out.push(mk(`Close-up — ${A.name}`, cu(a, b), a.clone().setY(a.y - .02), 'O6', A.name));
  out.push(mk(`Close-up — ${B.name}`, cu(b, a), b.clone().setY(b.y - .02), 'O6', B.name));
  return out;
}

/* Frame people at a shot size from an angle around them. az: 0 = in front of them, + = toward their left. */
export const FRAMES = { ECU: .8, CU: .5, MCU: .33, MS: .22, MWS: .15, WS: .085, EWS: .04 };
export function frameCam(engine, names, size = 'MS', O = 'O1', az = 0, el = 0, avoid = true) {
  if (avoid) { // try nearby angles; keep the closest one where no set piece blocks a face
    let best = null; for (const d of [0, 12, -12, 25, -25, 40, -40, 55, -55, 70, -70]) { const r = frameCam(engine, names, size, O, az + d, el, false); if (!r) return null; const s = occlusion(engine, r, names) + Math.abs(d) / 400; if (!best || s < best.s) best = { r, s }; if (s < .01) break; } return best.r; }
  const doc = engine.doc; const ppl = names.map(n => engine.person(n)).filter(Boolean); if (!ppl.length) return null;
  const heads = ppl.map(p => engine.headPos(p)); const c = heads.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / heads.length);
  const up = new THREE.Vector3(0, 1, 0); let dir = new THREE.Vector3();
  for (const p of ppl) dir.add(new THREE.Vector3(0, 0, 1).applyAxisAngle(up, (p.rotY || 0) * D2R));
  if (ppl.length > 1) { const ab = heads[heads.length - 1].clone().sub(heads[0]).setY(0).normalize(); let n = new THREE.Vector3().crossVectors(up, ab); if (n.dot(dir) < 0 || dir.length() < .3 && n.z < 0) n.negate(); dir = dir.length() < .6 ? n : dir.normalize().lerp(n, .5); }
  dir.setY(0).normalize().applyAxisAngle(up, az * D2R);
  const ar = parseFloat(doc.look.A), f = O === doc.cam.O ? focalOf(doc.cam, OPTICS[O]) : OPTICS[O].f; const tanH = sensorOf(doc.cam) / 2 / f, tanV = tanH / ar;
  const H = engine.ents.get(ppl[0].id).userData.H * engine.ents.get(ppl[0].id).scale.y; const headH = H / 7.5;
  const Fh = headH / FRAMES[size]; let d = Fh / 2 / tanV;
  if (ppl.length > 1) { const spread = Math.max(...heads.map(h => h.clone().sub(c).setY(0).length())) * 2 + .7; d = Math.max(d, spread / 2 / tanH * 1.12); }
  const eye = c.y; const tgtY = ['ECU', 'CU'].includes(size) ? eye - Fh * .06 : ['WS', 'EWS'].includes(size) ? Math.max(eye - Fh * .3, Fh * .45) : eye - Fh * (1 / 6);
  const target = new THREE.Vector3(c.x, tgtY, c.z);
  const pos = target.clone().addScaledVector(dir, d * Math.cos(el * D2R)); pos.y = tgtY + d * Math.sin(el * D2R) + (el ? 0 : eye - tgtY) * .0;
  if (!el) pos.y = eye - (eye - tgtY) * .15;
  // photographed locations have real walls: keep the camera on this side of them
  const locs = doc.objects.filter(o => o.type.startsWith('loc_')).map(o => engine.ents.get(o.id)).filter(Boolean);
  if (locs.length) { const v = pos.clone().sub(target); const dist = v.length(); const rc = new THREE.Raycaster(target, v.normalize(), .05, dist);
    const hit = rc.intersectObjects(locs, true).find(x => x.object.isMesh); if (hit) pos.copy(target).addScaledVector(v, Math.max(.6, hit.distance - .3)); }
  if (pos.y < .2) pos.y = .2;   // a low angle never puts the camera under the floor
  return { pos: pos.toArray(), target: target.toArray(), O, focus: ppl[0].name };
}
const SENSOR_W_HALF = 24.89 / 2;

/* is a point inside a solid set piece (walls excluded: they are wild) */
export function insideSolid(engine, p) {
  for (const o of engine.doc.objects) { if (['floor', 'wall', 'doorwall', 'windowwall', 'windowlight', 'bulb', 'tube', 'neon', 'streetlight'].includes(o.type) || o.type.startsWith('loc_')) continue; const g = engine.ents.get(o.id); if (!g) continue;
    const b = new THREE.Box3().setFromObject(g).expandByScalar(.12); if (b.containsPoint(p)) return o; }
  return null;
}
/* move a camera so it is not inside anything and nothing blocks the faces; keep it on the same side */
export function clearCam(engine, cam, names) {
  const t = new THREE.Vector3().fromArray(cam.target), p0 = new THREE.Vector3().fromArray(cam.pos), up = new THREE.Vector3(0, 1, 0);
  let best = null;
  for (const d of [0, 10, -10, 20, -20, 32, -32, 45, -45]) {
    const p = t.clone().add(p0.clone().sub(t).applyAxisAngle(up, d * D2R));
    // pull in along the line if inside something
    let k = 0; while (insideSolid(engine, p) && p.distanceTo(t) > .9 && k++ < 40) p.lerp(t, .06);
    const r = { ...cam, pos: p.toArray() }; const s = occlusion(engine, r, names) + Math.abs(d) / 300 + p.distanceTo(p0) / 6 + (insideSolid(engine, p) ? 5 : 0);
    if (!best || s < best.s) best = { r, s }; if (s < .02) break; }
  return best.r;
}
function occlusion(engine, r, names) {
  const rc = new THREE.Raycaster(); const cp = new THREE.Vector3().fromArray(r.pos); let score = insideSolid(engine, cp) ? 5 : 0;
  const blockers = []; for (const o of engine.doc.objects) { if (['wall', 'doorwall', 'windowwall', 'floor'].includes(o.type)) continue; const g = engine.ents.get(o.id); if (g) blockers.push(g); }
  for (const n of names) { const p = engine.person(n); const h = engine.headPos(p); if (!h) continue;
    for (const off of [0, -.25]) { const tgt = h.clone().add(new THREE.Vector3(0, off, 0)); const dir = tgt.clone().sub(cp); const dist = dir.length(); rc.set(cp, dir.normalize()); rc.far = dist - .15;
      const hit = rc.intersectObjects(blockers, true).find(x => x.object.isMesh); if (hit) score += off ? .4 : 1;
      // other people in the way
      for (const q of engine.doc.people) { if (names.includes(q.name)) continue; const g = engine.ents.get(q.id); const hh = rc.intersectObject(g, true).find(x => x.object.isMesh); if (hh) score += .6; } } }
  return score;
}

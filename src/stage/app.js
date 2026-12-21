/* Lukuluku Stage — app shell and UI. */
import * as THREE from './three.bundle.js';
import { CATALOG as CAT } from './catalog.js';
import { Engine, OPTICS } from './engine.js';
import { PRESETS, KIT, newObj, isLight, lightState, GELS, kelvinRGB, FIXTURES, applyFixture, fixtureRange } from './sets.js';
import { applyGrip, gripOn } from './grip.js';
import * as CH from './characters.js';
import { applyPose } from './characters.js';
import { prefetchAll, syncReal } from './real.js';
import { PoseEditor, HANDS } from './poseedit.js';
import { initLookPanel } from './lookpanel.js';
import { initHelp, HELP } from './help.js';
import { initPalette, startScreen } from './palette.js';
import { runChecks } from './checks.js';
import { snapPoint, wallFromSeg, roomFromRect, wallAt, putOpening, scaleTrace, readTraceFile } from './plandraw.js';
import { LENSES, lensOf, phoneLens, focalOf, maxStopAt, dofStop, nearestCode, lensWords, BODIES, GROUPS, ISOS, FPS, ANGLES, NDS, bodyOf, sensorOf, exposureOf, exposureEV, exposureAdvice, shutterLabel, cameraLine } from './exposure.js';
import { ensureCams, allCams, switchCam, addCam, removeCam, fovOf, LETTERS } from './cams.js';
import { draw as drawPlan, fit as planFit, view as planMake, bounds as planBounds, hit as planHit, plotSheetPDF } from './plan.js';
import { LOCATION_KIT } from './locations.js';
let planOn = false, planDirty = true, planView = null, planDrag = null, planUser = null, planPan = null, planShapes = null; const planPts = new Map(); const planOpts = { labels: true, throwOn: true, coneOn: true }; // Plan view state
let planDrawOn = false, drawTool = null, drawSt = {}; const traceImg = new Image(); // drawing rooms in Plan
let mode = 'set', helpOpen = false; // current mode (Set, Cast, Light, Camera, Look, Prompt) and whether the manual is showing
import { SHOT, NAMED, shotPlacement } from './shotcomp.js';
import { captureKey, addKey, applyAt, recordAnimatic } from './anim.js';
import { ensureGradeShape } from './grade.js';
import { buildPrompt, analyse, coverage, shotJSON, frameCam, FRAMES } from './shots.js';
import { zip, storyboardPDF, canvasBlob } from './exports.js';
import { readTorific, presetFor, skyFor, lensFor, sizeFor, elevationFor, rollFor, torificBar, postToTorific, subjectsFor } from './torific.js';

{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 1800); };
const D2R = Math.PI / 180;
const engine = new Engine($('#cv')); window.__stage = engine;
let doc = null, PID = 1; let tlT = 0, tlPlaying = false, tlIsOpen = false; const thumbs = new Map();
function drawReset() { drawSt = {}; planDirty = true; renderTools(); vhint(); }
function drawHint() { const m = { wall: 'Tap to start a wall, tap again for each corner · tap the first point or Done to finish · snaps to wall ends, square angles and 5 cm',
    room: 'Drag a rectangle to make a room: four walls and a floor', door: 'Tap a wall to put a door there', window: 'Tap a wall to put a window there',
    trace: !doc.trace ? 'Import a floor plan image (PNG or JPEG) to trace over' : drawSt.scale ? (drawSt.scale.length ? 'Now tap the other end of something you know the length of' : 'Tap one end of something you know the length of (a wall, a door)') : drawSt.trMove ? 'Drag to move the floor plan under the walls' : 'Set scale first, then trace it with Wall and Room' };
  return m[drawTool] || ''; }
function traceOpts() { const t = doc.trace; if (!t) return null; if (traceImg.dataset.src !== t.src) { traceImg.dataset.src = t.src; traceImg.onload = () => { planDirty = true; }; traceImg.src = t.src; } return { ...t, img: traceImg }; }
const tolM = (px = 12) => px / (planView?.s || 40);
/* pointer down in draw mode: returns true when the tool used the press */
function drawDown(px, py) { const [wx, wz] = planView.from(px, py);
  if (drawTool === 'wall') { const ch = drawSt.chain || (drawSt.chain = []), last = ch[ch.length - 1], p = snapPoint(doc, wx, wz, tolM(), last, ch);
    if (ch.length > 1 && Math.hypot(p.x - ch[0][0], p.z - ch[0][1]) < 1e-3) { addWall(last, ch[0]); drawSt.chain = null; toast('Room closed'); planDirty = true; return true; }
    if (last) { if (Math.hypot(p.x - last[0], p.z - last[1]) < .1) { drawSt.chain = null; planDirty = true; return true; } addWall(last, [p.x, p.z]); }
    ch.push([p.x, p.z]); planDirty = true; return true; }
  if (drawTool === 'room') { const p = snapPoint(doc, wx, wz, tolM()); drawSt.rect = { a: [p.x, p.z], b: [p.x, p.z] }; return true; }
  if (drawTool === 'door' || drawTool === 'window') { const hit = wallAt(doc, wx, wz, tolM(14)); if (!hit) { toast('Tap on a wall'); return true; }
    putOpening(hit.o, drawTool, hit.t); engine.rebuild(hit.o.id); engine.applyLook(); planShapes = null; commit(`Added a ${drawTool}`); planDirty = true; return true; }
  if (drawTool === 'trace' && doc.trace) { if (drawSt.scale) { drawSt.scale.push([wx, wz]); if (drawSt.scale.length === 2) { const [a, b] = drawSt.scale, d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const v = prompt(`How long is that, in metres? (now ${d.toFixed(2)} m)`, d.toFixed(2)); if (v && scaleTrace(doc.trace, a, b, parseFloat(v.replace(',', '.')))) { commit('Scaled the floor plan'); toast(`Scaled: that line is now ${parseFloat(v.replace(',', '.'))} m`); } drawSt.scale = null; renderTools(); }
      planDirty = true; vhint(); return true; }
    if (drawSt.trMove) { drawSt.trDrag = { x: wx, z: wz, ox: doc.trace.x, oz: doc.trace.z }; return true; } }
  return drawTool !== 'trace'; }
function drawMove(px, py) { const [wx, wz] = planView.from(px, py);
  if (drawTool === 'wall') { const ch = drawSt.chain, last = ch && ch[ch.length - 1], p = snapPoint(doc, wx, wz, tolM(), last, ch || []); drawSt.cur = [p.x, p.z]; planDirty = true; return false; }
  if (drawTool === 'room' && drawSt.rect) { const p = snapPoint(doc, wx, wz, tolM()); drawSt.rect.b = [p.x, p.z]; planDirty = true; return true; }
  if (drawSt.trDrag) { const d = drawSt.trDrag; doc.trace.x = +(d.ox + wx - d.x).toFixed(3); doc.trace.z = +(d.oz + wz - d.z).toFixed(3); planDirty = true; return true; }
  return false; }
function drawUp() { if (drawSt.rect) { const objs = roomFromRect(drawSt.rect.a, drawSt.rect.b); drawSt.rect = null; if (objs.length) { for (const o of objs) { doc.objects.push(o); engine.addEnt(o, false); } engine.applyLook(); planShapes = null; commit('Drew a room'); renderLists(); } planDirty = true; return true; }
  if (drawSt.trDrag) { drawSt.trDrag = null; commit('Moved the floor plan'); return true; } return false; }
/* grip goes in front of the selected light (else the film light nearest the action), facing the same way, at its height */
function addGrip(k, t) { const sel = engine.find(engine.selected), lights = doc.objects.filter(o => isLight(o.type) && KIT[o.type].film);
  const L = sel && isLight(sel.type) && KIT[sel.type].film ? sel : lights.sort((a, b) => Math.hypot(a.pos[0] - t.x, a.pos[2] - t.z) - Math.hypot(b.pos[0] - t.x, b.pos[2] - t.z))[0];
  let pos = [t.x + .8, 0, t.z - .3], rotY = 0, hang = 1.6;
  if (L) { const r = L.rotY || 0, fx = L.aim ? (L.aim[0] - L.pos[0]) : Math.sin(r), fz = L.aim ? (L.aim[2] - L.pos[2]) : Math.cos(r), n = Math.hypot(fx, fz) || 1, dd = KIT[k].grip === 'diff' ? 1.2 : .9;
    pos = [+(L.pos[0] + fx / n * dd).toFixed(3), 0, +(L.pos[2] + fz / n * dd).toFixed(3)]; rotY = Math.atan2(fx, fz); hang = L.hang ?? 1.9; }
  const o = newObj(k, { pos, rotY, hang }); doc.objects.push(o); engine.addEnt(o, false); engine.applyLook(); commit(`Added ${KIT[k].label}`); renderLists(); select(o.id);
  toast(L ? `${KIT[k].label} in front of ${L.unit || L.label || KIT[L.type].label}` : `${KIT[k].label} added: put it in front of a light`); }
function addWall(a, b) { const o = wallFromSeg(a, b); if (!o) return; doc.objects.push(o); engine.addEnt(o, false); engine.applyLook(); planShapes = null; commit('Drew a wall'); renderLists(); }
/* the live preview on top of the plan: the chain so far, the wall being drawn with its length, the room rectangle, the scale line */
function drawOverlay(ctx) { const V = planView, to = V.to, acc = '#d903ee'; ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = acc; ctx.fillStyle = acc; ctx.font = '12px "Google Sans Code", ui-monospace, monospace';
  const dot = (p) => { const [x, y] = to(p[0], p[1]); ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); };
  const len = (a, b) => { const [ax, ay] = to(a[0], a[1]), [bx, by] = to(b[0], b[1]); ctx.fillStyle = '#fff'; ctx.fillText(Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(2) + ' m', (ax + bx) / 2 + 8, (ay + by) / 2 - 8); ctx.fillStyle = acc; };
  const ch = drawSt.chain; if (ch && ch.length) { ch.forEach(dot); const last = ch[ch.length - 1]; if (drawSt.cur) { const [ax, ay] = to(last[0], last[1]), [bx, by] = to(drawSt.cur[0], drawSt.cur[1]); ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); ctx.setLineDash([]); len(last, drawSt.cur); } }
  else if (drawTool === 'wall' && drawSt.cur) dot(drawSt.cur);
  const r = drawSt.rect; if (r) { const [ax, ay] = to(r.a[0], r.a[1]), [bx, by] = to(r.b[0], r.b[1]); ctx.setLineDash([6, 4]); ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)); ctx.setLineDash([]); ctx.fillStyle = '#fff'; ctx.fillText(`${Math.abs(r.b[0] - r.a[0]).toFixed(2)} × ${Math.abs(r.b[1] - r.a[1]).toFixed(2)} m`, Math.min(ax, bx) + 6, Math.min(ay, by) - 8); }
  if (drawSt.scale) drawSt.scale.forEach(dot);
  ctx.restore(); }

/* ---------------- document ---------------- */
function newDoc(key) {
  const P = PRESETS[key];
  const people = P.people.map(x => { const { pos, rotY, y, ...rest } = x; return Object.assign(CH.defaultPerson(rest), { id: 'p' + (PID++), pos: [...pos], rotY: rotY || 0, y: y || 0 }); });
  return { v: 1, preset: key, env: clone(P.env), objects: P.objects(), people,
    cam: { pos: P.cam.pos ? [...P.cam.pos] : [0, 1.5, 3], target: P.cam.target ? [...P.cam.target] : [0, 1.4, 0], O: P.cam.O, N: null, focus: null, focusDist: null, roll: 0, note: '', frameSpec: P.cam.frame ? clone(P.cam) : null },
    look: Object.assign({ L: 'L7', H: 'H0', C: 'C1', K: 'K0', D: 'D0', M: 'M0', A: '2.39', exp: 0 }, P.look), shots: [] };
}
function setDoc(d, keepHist) { planUser = null; planShapes = null; if (pose.on) { pose.stop(); tc.enabled = engine.view === 'stage'; } doc = ensureCams(d); doc.look.G = ensureGradeShape(doc.look.G); engine.load(doc); if (lookPanel) lookPanel.sync(); if (typeof realBtns === "function") realBtns();
  if (doc.cam.frameSpec) { const f = doc.cam.frameSpec; const r = frameCam(engine, f.frame, f.size, f.O, f.az || 0, f.el || 0); if (r) Object.assign(doc.cam, r); doc.cam.frameSpec = null; engine.applyLook(); } syncOrbit(); renderAll(); if (!keepHist) { HIST.u = []; HIST.r = []; HIST.last = JSON.stringify(doc); } histBtns(); attachGizmo(); if (typeof tlRender === 'function') { if (!doc.anim) tlIsOpen = false; tlRender(); } }

/* ---------------- history + autosave ---------------- */
const HIST = { u: [], r: [], last: '' }; const LS = 'lukuluku.stage.v1';
/* each step keeps the doc before it and a plain-words label of what changed */
const FIELD = { pos: 'moved', y: 'raised', rotY: 'turned', rot: 'tilted', scale: 'resized', size: 'resized', pose: 'posed', poseEdit: 'posed', costume: 'dressed', c1: 'recoloured', c2: 'recoloured', color: 'recoloured', headwear: 'dressed', hair: 'restyled', skin: 'changed skin', lookAt: 'eyeline', name: 'renamed', label: 'renamed',
  on: 'switched', stops: 'brightness', I: 'brightness', kelvin: 'colour temperature', gel: 'gel', soft: 'softness', beam: 'beam', flicker: 'flicker', fixture: 'fixture', shadow: 'shadows' };
function describe(aS, bS) {
  let a, b; try { a = JSON.parse(aS); b = JSON.parse(bS); } catch (_) { return 'Edit'; }
  const nm = (x) => x.name || x.label || (KIT[x.type] && KIT[x.type].label) || x.type || 'item';
  for (const k of ['people', 'objects']) {
    const A = new Map((a[k] || []).map(x => [x.id, x])), B = new Map((b[k] || []).map(x => [x.id, x]));
    for (const [id, x] of B) if (!A.has(id)) return 'Added ' + nm(x);
    for (const [id, x] of A) if (!B.has(id)) return 'Deleted ' + nm(x);
    for (const [id, x] of B) { const y = A.get(id); if (JSON.stringify(x) === JSON.stringify(y)) continue;
      const f = Object.keys({ ...x, ...y }).filter(f => JSON.stringify(x[f]) !== JSON.stringify(y[f])); const w = [...new Set(f.map(f => FIELD[f] || 'changed'))];
      return nm(x) + ' ' + w.slice(0, 2).join(', '); } }
  if (JSON.stringify(a.cam) !== JSON.stringify(b.cam)) return 'Camera';
  if (JSON.stringify(a.look?.G) !== JSON.stringify(b.look?.G)) return 'Grade';
  if (JSON.stringify(a.look) !== JSON.stringify(b.look)) return 'Look';
  if (JSON.stringify(a.env) !== JSON.stringify(b.env)) return 'Set & sky';
  if (JSON.stringify(a.shots) !== JSON.stringify(b.shots)) return 'Shot list';
  return 'Edit';
}
function commit(label) { const gc = applyGrip(doc); for (const id of gc) engine.rebuild(id); if (gc.length) engine.applyLook(); const cur = JSON.stringify(doc); if (cur !== HIST.last) { HIST.u.push({ s: HIST.last, label: label || describe(HIST.last, cur) }); if (HIST.u.length > 150) HIST.u.shift(); HIST.r = []; HIST.last = cur; } histBtns(); save(); }
function histBtns() { $('#undo').disabled = !HIST.u.length; $('#redo').disabled = !HIST.r.length; const u = HIST.u[HIST.u.length - 1], r = HIST.r[HIST.r.length - 1];
  $('#undo').title = u ? `Undo: ${u.label} (Ctrl+Z)` : 'Nothing to undo'; $('#redo').title = r ? `Redo: ${r.label} (Ctrl+Shift+Z)` : 'Nothing to redo'; if ($('#histPop') && !$('#histPop').hidden) renderHist(); }
function stepBack(n) { let label = ''; for (let i = 0; i < n && HIST.u.length; i++) { const e = HIST.u.pop(); HIST.r.push({ s: HIST.last, label: e.label }); HIST.last = e.s; label = e.label; } return label; }
function stepFwd(n) { let label = ''; for (let i = 0; i < n && HIST.r.length; i++) { const e = HIST.r.pop(); HIST.u.push({ s: HIST.last, label: e.label }); HIST.last = e.s; label = e.label; } return label; }
const keepPose = (pe) => { if (pe && engine.find(pe)) poseEditStart(pe, true); };
function undo(n = 1) { if (!HIST.u.length) return; const sel = engine.selected, pe = pose.on && pose.p && pose.p.id; const l = stepBack(n); setDoc(JSON.parse(HIST.last), true); if (sel && engine.find(sel)) select(sel); keepPose(pe); toast('Undo: ' + l); }
function redo(n = 1) { if (!HIST.r.length) return; const sel = engine.selected, pe = pose.on && pose.p && pose.p.id; const l = stepFwd(n); setDoc(JSON.parse(HIST.last), true); if (sel && engine.find(sel)) select(sel); keepPose(pe); toast('Redo: ' + l); }
function renderHist() { const u = HIST.u, r = HIST.r;
  const rows = [...r.map((e, i) => `<button data-redo="${r.length - i}" class="hfut" title="Redo up to here">${esc(e.label)}</button>`), `<div class="hnow">Now</div>`,
    ...u.slice().reverse().slice(0, 60).map((e, i) => `<button data-undo="${i + 1}" title="Undo back through this step">${esc(e.label)}</button>`), u.length ? '' : '<div class="hnone">Nothing to undo yet</div>'];
  $('#histPop').innerHTML = `<div class="hhead">History <span>Newest at the top. Tap a step to undo it and everything after it; greyed steps above “Now” can be redone.</span></div>` + rows.join(''); }
let saveT; function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(doc)); } catch (e) { } }, 400); }

/* ---------------- controls ---------------- */
const cv = $('#cv');
const orbitShot = new THREE.OrbitControls(engine.shotCam, cv); orbitShot.enableDamping = false; orbitShot.zoomSpeed = .6; orbitShot.rotateSpeed = .5; orbitShot.panSpeed = .6; orbitShot.screenSpacePanning = true;
const orbitEdit = new THREE.OrbitControls(engine.editCam, cv); orbitEdit.enabled = false; orbitEdit.screenSpacePanning = true;
const tc = new THREE.TransformControls(engine.editCam, cv); tc.setSize(.85); const tcH = tc.getHelper ? tc.getHelper() : tc; engine.helpers.add(tcH); tc.enabled = false;
const pose = new PoseEditor({ engine, canvas: cv, setOrbit: (on) => { orbitShot.enabled = on && engine.view === 'shot'; orbitEdit.enabled = on && engine.view === 'stage'; tc.enabled = on && engine.view === 'stage' && !pose.on; },
  onChange: () => renderInspector(), onCommit: () => { commit(); hudSoon(); renderInspector(); } });
const USERPOSES = 'lukuluku-stage-poses';
const userPoses = () => { try { return JSON.parse(localStorage.getItem(USERPOSES) || '{}'); } catch (_) { return {}; } };
function poseEditStart(id, quiet) { tc.detach(); tc.enabled = false; if (!pose.start(id)) return; renderInspector(); if (!quiet) toast('Pose: click a dot. Pink rotates, amber moves a hand, foot or the hips · Esc to finish'); }
function poseEditStop() { if (!pose.on) return; pose.stop(); attachGizmo(); renderInspector(); }
let lookT; const relight = () => { clearTimeout(lookT); lookT = setTimeout(() => engine.applyLook(), 90); };
orbitShot.addEventListener('change', () => { doc.cam.pos = engine.shotCam.position.toArray(); doc.cam.target = orbitShot.target.toArray(); if (doc.cam.roll) engine.shotCam.rotateZ(doc.cam.roll * D2R); relight(); hudSoon(); });
orbitShot.addEventListener('end', () => commit());
function syncOrbit() { engine.applyCam(); orbitShot.target.fromArray(doc.cam.target); orbitShot.update(); }
tc.addEventListener('dragging-changed', e => { orbitEdit.enabled = !e.value; if (!e.value) finishTransform(); });
const yawOf = (q) => { const y = 2 * Math.atan2(q.y, q.w); return Math.atan2(Math.sin(y), Math.cos(y)); };   // turn about the vertical, safe past ±90° (Euler angles flip there)
const isYawOnly = (q) => Math.abs(q.x) < 1e-4 && Math.abs(q.z) < 1e-4;
tc.addEventListener('objectChange', () => { const id = engine.selected, d = engine.find(id), g = engine.ents.get(id); if (!d || !g) return;
  if (d.age) { d.pos = [g.position.x, g.position.z]; d.y = Math.max(0, g.position.y);
    if (tc.getMode() === 'rotate') { const a = yawOf(g.quaternion); g.rotation.set(0, a, 0); d.rotY = +(a / D2R).toFixed(2); }
    if (tc.getMode() === 'scale') { const prev = d.scale || 1, c = [g.scale.x, g.scale.y, g.scale.z]; let k = c.reduce((m, v) => Math.abs(v - prev) > Math.abs(m - prev) ? v : m, prev);   // whichever handle moved
      k = Math.min(2.5, Math.max(.3, k)); g.scale.setScalar(k); d.scale = +k.toFixed(3); if (Math.abs(d.scale - 1) < .005) delete d.scale; } }
  else { d.pos = [g.position.x, g.position.y, g.position.z];
    if (isYawOnly(g.quaternion)) { const a = yawOf(g.quaternion); g.rotation.set(0, a, 0); d.rotY = a; delete d.rot; }
    else { g.rotation.setFromQuaternion(g.quaternion, 'YXZ'); d.rotY = g.rotation.y; d.rot = [g.rotation.x, g.rotation.y, g.rotation.z]; } }
  engine.selBox.update(); });
function finishTransform() { const id = engine.selected, d = engine.find(id), g = engine.ents.get(id); if (!d || !g) return;
  if (!d.age && (Math.abs(g.scale.x - 1) > 1e-3 || Math.abs(g.scale.y - 1) > 1e-3 || Math.abs(g.scale.z - 1) > 1e-3)) { d.size = d.size.map((v, i) => +(v * [g.scale.x, g.scale.y, g.scale.z][i]).toFixed(3)); engine.rebuild(id); attachGizmo(); }
  engine.applyLook(); commit(); renderInspector(); }
function attachGizmo() { const e = engine.selected && engine.ents.get(engine.selected); if (engine.view === 'stage' && e) { tc.attach(e); tc.enabled = true; const isP = engine.find(engine.selected)?.age; tc.showY = !isP || tc.getMode() !== 'translate' ? true : true; if (isP && tc.getMode() === 'rotate') { tc.showX = tc.showZ = false; tc.showY = true; } else { tc.showX = tc.showZ = tc.showY = true; } } else { tc.detach(); tc.enabled = false; } }

/* click-to-select (not drag) */
let down = null; cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
cv.addEventListener('pointerup', e => { if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null; if (moved > 5 || tc.dragging) return;
  const r = cv.getBoundingClientRect(), dpr = cv.width / r.width, vp = engine.vp; const px = (e.clientX - r.left) * dpr, py = (r.bottom - e.clientY) * dpr;
  const nx = (px - vp.x) / vp.w * 2 - 1, ny = (py - vp.y) / vp.h * 2 - 1; if (Math.abs(nx) > 1 || Math.abs(ny) > 1) return;
  if (pose.on && pose.pick(nx, ny)) return;
  select(engine.pick(nx, ny)); });
const narrow = () => matchMedia('(max-width:1000px)').matches;
function select(id, fromList) { if (pose.on && pose.p && pose.p.id !== id) poseEditStop(); engine.select(id); attachGizmo(); if (id) { const k = kindOf(id); if (k && (k !== mode || helpOpen)) setMode(k); } renderLists(); renderInspector(); if (id && narrow() && !fromList) $('#right').scrollIntoView({ behavior: 'smooth', block: 'start' }); }

/* ---------------- views ---------------- */
function setView(v) { planOn = v === 'plan'; if (!planOn && planDrawOn) { planDrawOn = false; drawTool = null; drawSt = {}; } if (planOn) v = 'shot'; engine.view = v; $('#vShot').classList.toggle('on', v === 'shot' && !planOn); $('#vStage').classList.toggle('on', v === 'stage'); $('#vPlan').classList.toggle('on', planOn);
  $('#cv').style.visibility = planOn ? 'hidden' : ''; if (!planOn && !$('#planCv').hidden) { const pc = $('#planCv'); pc.getContext('2d').clearRect(0, 0, pc.width, pc.height); pc.width = 1; pc.height = 1; } $('#planCv').hidden = !planOn; if (!planOn) hudSoon();   // wipe the plan so no stale layer shows, and put the shot line back in the HUD
  $('#planLegend').hidden = !planOn; $('#thirds').style.display = planOn ? 'none' : ''; planDirty = true;
  orbitShot.enabled = v === 'shot' && !planOn; orbitEdit.enabled = v === 'stage'; tc.camera = engine.editCam;
  if (v === 'stage' && !setView.inited) { setView.inited = 1; const t = new THREE.Vector3().fromArray(doc.cam.target); engine.editCam.position.copy(engine.shotCam.position).sub(t).multiplyScalar(2.2).add(t).add(new THREE.Vector3(0, 3, 0)); orbitEdit.target.copy(t); orbitEdit.update(); }
  attachGizmo(); renderTools(); vhint(); }
function vhint() { const h = $('#vhint'); if (!h) return; h.innerHTML = planOn ? (planDrawOn ? drawHint() : 'Drag a person, light or set piece to move it · tap to select · the camera cone is the shot') : engine.view === 'shot' ? 'Drag to orbit · right-drag pans · wheel dollies · tap someone to select · <b>V</b> stage view' : 'Click to select · drag the gizmo · <b>M</b> move · <b>R</b> rotate · <b>S</b> scale · <b>V</b> shot view'; h.classList.add('show'); clearTimeout(vhint.t); vhint.t = setTimeout(() => h.classList.remove('show'), 6000); }
$('#vShot').onclick = () => setView('shot'); $('#vStage').onclick = () => setView('stage'); $('#vPlan').onclick = () => setView('plan');

$('#trFile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const im = await readTraceFile(f), v = planView, [cx, cz] = v ? v.from(v.W / 2, v.H / 2) : [0, 0], wM = v ? v.W / v.s * .7 : 10, mpp = wM / im.w;
    doc.trace = { src: im.src, w: im.w, h: im.h, mpp, x: +(cx - im.w * mpp / 2).toFixed(3), z: +(cz - im.h * mpp / 2).toFixed(3), opacity: .5 };
    commit('Imported a floor plan'); drawTool = 'trace'; drawSt = { scale: [] }; planDirty = true; renderTools(); vhint(); toast('Floor plan in. Now set its scale: tap both ends of something you know the length of'); }
  catch (err) { toast(err.message || String(err)); } });
$('#tools').addEventListener('input', e => { if (e.target.id === 'trOp' && doc.trace) { doc.trace.opacity = +e.target.value; planDirty = true; } });
$('#tools').addEventListener('change', e => { if (e.target.id === 'trOp' && doc.trace) commit('Floor plan opacity'); });
function renderTools() {
  const t = $('#tools');
  if (planOn && planDrawOn) t.innerHTML = drawTool === 'trace' ? `<button data-a="trImport" class="${doc.trace ? '' : 'pri'}">${doc.trace ? 'Replace image' : 'Import floor plan'}</button>${doc.trace ? `<button data-a="trScale" class="${drawSt.scale ? 'on' : ''}">Set scale</button><button data-a="trMove" class="${drawSt.trMove ? 'on' : ''}">Move</button><label class="trop" title="How strongly the floor plan shows">Show <input type="range" id="trOp" min=".1" max="1" step=".05" value="${doc.trace.opacity ?? .5}"></label><button data-a="trRm">Remove</button>` : ''}<button data-a="drBack">Back</button>`
    : ['wall', 'room', 'door', 'window'].map(k => `<button data-a="drTool" data-k="${k}" class="${drawTool === k ? 'on' : ''}">${{ wall: 'Wall', room: 'Room', door: 'Door', window: 'Window' }[k]}</button>`).join('') + `<button data-a="drTrace">Floor plan…</button><button data-a="drDone" class="pri">Done</button>`;
  else if (planOn) t.innerHTML = `<button data-a="plDraw">Draw</button><button data-a="plLabels" class="${planOpts.labels ? 'on' : ''}">Labels</button><button data-a="plThrow" class="${planOpts.throwOn ? 'on' : ''}">Light throw</button><button data-a="plCone" class="${planOpts.coneOn ? 'on' : ''}">Camera cone</button><button data-a="plFit" ${planUser ? '' : 'disabled'}>Fit</button><button data-a="plPng">PNG</button><button data-a="plPdf" class="pri">Plot sheet PDF</button>`;
  else if (engine.view === 'shot') t.innerHTML = `<button data-a="thirds" class="${$('#thirds').classList.contains('on') ? 'on' : ''}">Thirds</button><button data-a="saveShot" class="pri">Save shot</button><button data-a="anim">Moving shot</button><button data-a="passes">Passes</button><button data-a="toStage">Block in stage view</button>`;
  else t.innerHTML = ['translate', 'rotate', 'scale'].map(m => `<button data-a="mode" data-m="${m}" class="${tc.getMode() === m ? 'on' : ''}">${{ translate: 'Move', rotate: 'Rotate', scale: 'Scale' }[m]}<kbd>${{ translate: 'M', rotate: 'R', scale: 'S' }[m]}</kbd></button>`).join('') + `<button data-a="anim">Moving shot</button><button data-a="dup">Duplicate</button><button data-a="del">Delete</button><button data-a="camHere" title="Put the shot camera where this view is">Shot camera ← this view</button>`;
}
$('#tools').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (a === 'thirds') { $('#thirds').classList.toggle('on'); renderTools(); placeThirds(); }
  if (a === 'anim') tlOpen(true); if (a === 'saveShot') saveShot(); if (a === 'passes') { showTab('prompt'); renderPasses(); } if (a === 'toStage') setView('stage');
  if (a === 'mode') { tc.setMode(b.dataset.m); attachGizmo(); renderTools(); }
  if (a === 'dup') duplicate(); if (a === 'del') del();
  if (a === 'plLabels' || a === 'plThrow' || a === 'plCone') { const k = { plLabels: 'labels', plThrow: 'throwOn', plCone: 'coneOn' }[a]; planOpts[k] = !planOpts[k]; planDirty = true; renderTools(); }
  if (a === 'plFit') { planUser = null; planDirty = true; renderTools(); }
  if (a === 'plDraw') { planDrawOn = true; drawTool = 'wall'; drawReset(); }
  if (a === 'drTool') { drawTool = b.dataset.k; drawReset(); }
  if (a === 'drDone') { planDrawOn = false; drawTool = null; drawReset(); }
  if (a === 'drTrace') { drawTool = 'trace'; drawReset(); if (!doc.trace) $('#trFile').click(); }
  if (a === 'drBack') { drawTool = 'wall'; drawReset(); }
  if (a === 'trImport') $('#trFile').click();
  if (a === 'trScale') { drawSt.scale = drawSt.scale ? null : []; drawSt.trMove = false; renderTools(); vhint(); }
  if (a === 'trMove') { drawSt.trMove = !drawSt.trMove; drawSt.scale = null; renderTools(); vhint(); }
  if (a === 'trRm') { delete doc.trace; commit('Removed the floor plan'); drawReset(); }
  if (a === 'plPng') exportPlanPNG(); if (a === 'plPdf') exportPlotSheet(b);
  if (a === 'camHere') { doc.cam.pos = engine.editCam.position.toArray(); doc.cam.target = orbitEdit.target.toArray(); syncOrbit(); engine.applyLook(); commit(); setView('shot'); toast('Shot camera moved to the stage view'); } });

/* ---------------- lists ---------------- */
function renderLists() {
  planDirty = true; planShapes = null;
  { const nL = doc.objects.filter(o => isLight(o.type)).length, nP = doc.people.length, s = engine.find(engine.selected); $('#stCount').textContent = `${nP} ${nP === 1 ? 'person' : 'people'} · ${doc.objects.length - nL} set pieces · ${nL} ${nL === 1 ? 'light' : 'lights'}`; $('#stSel').innerHTML = s ? 'Selected: <b>' + esc(s.age ? s.name : (s.label || KIT[s.type]?.label || '')) + '</b>' : 'Nothing selected'; }
  $('#castList').innerHTML = doc.people.map(p => `<div class="it ${engine.selected === p.id ? 'on' : ''}" data-id="${p.id}" tabindex="0"><span class="sw" style="background:${CH.SKIN.find(s => s.id === p.skin)?.hex}"></span>${esc(p.name)}<small>${esc(CH.poseLabel(p))}</small></div>`).join('') || '<div class="note">No people yet.</div>';
  const lightRow = o => { const S = lightState(o); return `<div class="it ${engine.selected === o.id ? 'on' : ''}" data-id="${o.id}" tabindex="0"><span class="sw" style="background:${S.on ? '#' + (S.K ? kelvinRGB(S.K).getHexString() : new THREE.Color(KIT[o.type].light.color).getHexString()) : '#2c2c30'};border-radius:50%;box-shadow:${S.on ? '0 0 6px rgba(255,200,120,.7)' : 'none'}"></span>${esc(o.label || KIT[o.type].label)}<small>${S.film ? 'film light · ' : ''}${S.on ? 'on' : 'off'}</small><button class="lt" data-toggle="${o.id}" title="${S.on ? 'Switch off' : 'Switch on'}" aria-label="${S.on ? 'Switch off' : 'Switch on'}">${S.on ? '◉' : '○'}</button></div>`; };
  $('#lightList').innerHTML = doc.objects.filter(o => isLight(o.type)).map(lightRow).join('') || '<div class="note">No lights yet. Practicals are lamps, screens and candles in the shot; film lights stay off camera.</div>';
  $('#setList').innerHTML = doc.objects.filter(o => !isLight(o.type)).map(o => `<div class="it ${engine.selected === o.id ? 'on' : ''}" data-id="${o.id}" tabindex="0"><span class="sw" style="background:${esc(o.color)};border-radius:3px"></span>${esc(o.label || KIT[o.type].label)}${KIT[o.type].light ? '<small>light</small>' : ''}</div>`).join('');
}
for (const L of ['#castList', '#setList', '#lightList']) { $(L).addEventListener('click', e => { const tg = e.target.closest('[data-toggle]'); if (tg) { const o = doc.objects.find(x => x.id === tg.dataset.toggle); if (o) { setLight(o, 'on', !lightState(o).on); commit(); if (engine.selected === o.id) renderInspector(); } e.stopPropagation(); return; } const it = e.target.closest('.it'); if (it) select(it.dataset.id); }); $(L).addEventListener('keydown', e => { if (e.key === 'Enter') { const it = e.target.closest('.it'); if (it) select(it.dataset.id); } }); }
{ const groups = {}; for (const [k, v] of Object.entries(KIT)) if (!isLight(k)) (groups[v.cat || 'Interior & props'] ||= []).push(`<option value="${k}">${esc(v.label)}</option>`);
  $('#kitSel').innerHTML = Object.entries(groups).map(([g, o]) => `<optgroup label="${esc(g)}">${o.join('')}</optgroup>`).join(''); }
$('#lightSel').innerHTML = `<optgroup label="Practicals (in the shot)">${Object.entries(KIT).filter(([k, v]) => v.light && !v.film).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</optgroup><optgroup label="Film lights (off camera)">${Object.entries(KIT).filter(([k, v]) => v.film).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</optgroup>${[...new Set(Object.values(FIXTURES).map(f => f.brand))].map(b => `<optgroup label="Fixtures: ${esc(b)}">${Object.entries(FIXTURES).filter(([, f]) => f.brand === b).map(([k, f]) => `<option value="fx:${k}">${esc(f.name)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Grip (in front of a light)">${Object.entries(KIT).filter(([k, v]) => v.grip).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</optgroup>`;
$('#addLight').onclick = () => { let k = $('#lightSel').value; const fx = k.startsWith('fx:') ? k.slice(3) : null; if (fx) k = FIXTURES[fx].type; const t = new THREE.Vector3().fromArray(doc.cam.target);
  if (KIT[k].grip) { addGrip(k, t); return; }
  let pos = [t.x + .8, 0, t.z - .3], rotY = 0;
  if (KIT[k].film) { const cam = engine.shotCam.position; const side = new THREE.Vector3().subVectors(cam, t).normalize(); const left = new THREE.Vector3(side.z, 0, -side.x); const p = t.clone().addScaledVector(side, 1.6).addScaledVector(left, 1.4); pos = [p.x, 0, p.z]; rotY = Math.atan2(t.x - p.x, t.z - p.z); }
  const o = newObj(k, { pos, rotY }); if (fx) applyFixture(o, fx); doc.objects.push(o); engine.addEnt(o, false); engine.applyLook(); commit(fx ? `Added ${FIXTURES[fx].name}` : undefined); renderLists(); select(o.id); };
const FIXEDQ = /[?&]fixedq/.test(location.search); // for capture: keep the chosen render quality
const QUICK = [{ sex: 'f', age: 'young', skin: 's2', hair: 'afro', costume: 'ankara_dress', c1: 'orange', c2: 'teal' }, { sex: 'm', age: 'adult', skin: 's3', costume: 'senator', c1: 'navy', c2: 'navy', facial: 'beard' }, { sex: 'f', age: 'elder', skin: 's2', costume: 'buba_iro', headwear: 'gele', c1: 'gold', c2: 'wine' }, { sex: 'm', age: 'child', skin: 's4', costume: 'school', c1: 'white', c2: 'navy' }, { sex: 'f', age: 'teen', skin: 's5', costume: 'hoodie', hair: 'braids', c1: 'lavender', c2: 'black' }, { sex: 'm', age: 'young', skin: 's1', costume: 'tee_jeans', hair: 'locs', c1: 'black', c2: 'denim' }];
$('#addPerson').onclick = () => { const q = QUICK[doc.people.length % QUICK.length]; const t = new THREE.Vector3().fromArray(doc.cam.target); const p = Object.assign(CH.defaultPerson(q), { id: 'p' + (PID++), pos: [t.x + (Math.random() - .5) * .8, t.z + (Math.random() - .5) * .4], rotY: 0, y: 0 });
  p.name = uniqueName(p.name); const toCam = engine.shotCam.position.clone().sub(t); p.rotY = Math.atan2(toCam.x, toCam.z) / D2R; doc.people.push(p); engine.addEnt(p, true); engine.applyLook(); commit(); renderLists(); select(p.id); };
$('#addObj').onclick = () => { const k = $('#kitSel').value; const t = new THREE.Vector3().fromArray(doc.cam.target); const o = newObj(k, { pos: [t.x + .8, 0, t.z - .3] }); doc.objects.push(o); engine.addEnt(o, false); engine.applyLook(); commit(); renderLists(); select(o.id); };
const uniqueName = n => { let k = n, i = 2; while (doc.people.some(p => p.name === k)) k = `${n} ${i++}`; return k; };
function duplicate() { const d = engine.find(engine.selected); if (!d) return; const c = clone(d);
  if (d.age) { c.id = 'p' + (PID++); c.name = uniqueName(d.name); c.pos = [d.pos[0] + .6, d.pos[1]]; doc.people.push(c); engine.addEnt(c, true); }
  else { c.id = newObj(d.type).id; c.pos = [d.pos[0] + .5, d.pos[1], d.pos[2] + .2]; doc.objects.push(c); engine.addEnt(c, false); }
  engine.applyLook(); commit(); renderLists(); select(c.id); }
function del() { const id = engine.selected; if (!id) return; const d = engine.find(id); doc.people = doc.people.filter(p => p.id !== id); doc.objects = doc.objects.filter(o => o.id !== id);
  if (d?.age) for (const p of doc.people) if (p.lookAt === d.name) p.lookAt = 'none'; engine.remove(id); attachGizmo(); commit(); renderLists(); renderInspector(); }


/* ---------------- pose section: body pose + arm / torso / head layers + joint sliders ---------------- */
const JOINTS = [['head', 'Head'], ['neck', 'Neck'], ['chest', 'Chest'], ['spine', 'Waist'], ['hips', 'Hips'], ['uaL', 'L shoulder'], ['faL', 'L elbow'], ['handL', 'L hand'], ['uaR', 'R shoulder'], ['faR', 'R elbow'], ['handR', 'R hand'], ['thL', 'L hip'], ['shL', 'L knee'], ['footL', 'L foot'], ['thR', 'R hip'], ['shR', 'R knee'], ['footR', 'R foot']];
const IKJ = new Set(['handL', 'handR', 'footL', 'footR']);
const AXES = [['Bend', 0], ['Twist', 1], ['Side', 2]];
function jointEuler(d, k) { const q = d.poseEdit && d.poseEdit.j && d.poseEdit.j[k]; if (!q) return [0, 0, 0]; const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion(...q), k.startsWith('fa') ? 'YXZ' : 'XYZ'); return [e.x, e.y, e.z].map(v => Math.round(v / D2R)); }
function poseSection(d) {
  const L = d.layers || {}, editing = pose.on && pose.p && pose.p.id === d.id, mine = userPoses();
  const both = L.armL === L.armR ? (L.armL || '') : '~';
  const arms = (v, attr) => `<select ${attr}><option value="">From the body pose</option>${both === '~' && attr.includes('both') ? '<option value="~" selected>Different each side</option>' : ''}${opt(Object.entries(CH.ARMS).map(([k, a]) => [k, a.label]), v)}</select>`;
  const lay = (f, lib, v) => `<select data-layer="${f}"><option value="">From the body pose</option>${opt(Object.entries(lib).map(([k, a]) => [k, a.label]), v || '')}</select>`;
  const hand = (side) => `<select data-f="hand" data-side="${side}"><option value="">Automatic</option>${opt(Object.entries(HANDS), (d.poseEdit && d.poseEdit.hands && d.poseEdit.hands[side]) || '')}</select>`;
  let joint = '';
  if (editing) { const k = pose.joint;
    joint = `<div class="jchips" role="group" aria-label="Joint">${JOINTS.map(([j, l]) => `<button data-joint="${j}" class="${k === j ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    if (k && !IKJ.has(k) && k !== 'hips') { const e = jointEuler(d, k); joint += AXES.map(([n, i]) => row(n, `<input type="range" min="-180" max="180" step="1" data-jx="${i}" value="${e[i]}" aria-label="${n}"> <span class="code">${e[i]}°</span>`)).join('') + `<div class="hint">Turns the ${JOINTS.find(x => x[0] === k)[1].replace(/^L /, 'left ').replace(/^R /, 'right ').toLowerCase()} away from where the pose puts it. Drag the rings in the view for free rotation.</div>`; }
    else if (k === 'hips') { const h = (d.poseEdit && d.poseEdit.hip) || [0, 0, 0]; joint += [['Sideways', 0], ['Up / down', 1], ['Forward / back', 2]].map(([n, i]) => row(n, `<input type="range" min="-60" max="60" step="1" data-hx="${i}" value="${Math.round(h[i] * 100)}" aria-label="${n}"> <span class="code">${Math.round(h[i] * 100)} cm</span>`)).join(''); }
    else if (k) joint += `<div class="hint">Drag the arrows in the view: the arm or leg bends itself to follow the ${k.startsWith('hand') ? 'hand' : 'foot'}.</div>`;
    else joint += `<div class="hint">Pick a joint above, or tap a dot on the person.</div>`; }
  return `<div class="sec"><h2>Pose</h2>
    ${row('Body', `<select data-f="pose">${opt(Object.entries(CH.POSES).map(([k, v]) => [k, v.label]), d.poseEdit && d.poseEdit.label ? '' : d.pose)}${Object.keys(mine).length ? `<optgroup label="My poses">${Object.entries(mine).map(([k, v]) => `<option value="user:${esc(k)}"${d.poseEdit && d.poseEdit.label === v.label ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</optgroup>` : ''}</select>`)}
    ${row('Both arms', arms(both === '~' ? '~' : both, 'data-layer="both"'))}
    ${row('Left arm', arms(L.armL || '', 'data-layer="armL"'))}
    ${row('Right arm', arms(L.armR || '', 'data-layer="armR"'))}
    ${row('Torso', lay('torso', CH.TORSO, L.torso))}
    ${row('Head', lay('head', CH.HEADS, L.head))}
    ${row('Left hand', hand('L'))}${row('Right hand', hand('R'))}
    <div class="btns" style="margin:6px 0 4px"><button data-pa="edit" class="${editing ? 'on' : ''}" title="Fine-tune single joints with sliders or by dragging (P)">${editing ? 'Done with joints' : 'Adjust joints…'}</button><button data-pa="mirror" title="Swap left and right">Mirror</button><button data-pa="reset" title="Back to the body pose: clears arm, torso and head choices and joint tweaks (Shift+R)">Reset pose</button><button data-pa="save" title="Keep this pose in My poses">Save pose…</button></div>
    ${joint}</div>`;
}
const LAYER_J = { armL: ['uaL', 'faL', 'handL'], armR: ['uaR', 'faR', 'handR'], torso: ['spine', 'chest'], head: ['head', 'neck'] };
function repose(d, label) { engine.rebuild(d.id); if (pose.on && pose.p && pose.p.id === d.id) { const j = pose.joint; pose.stop(); pose.start(d.id); if (j) pose.selectJoint(j); } attachGizmo(); renderLists(); renderInspector(); commit(label); }
function setLayer(d, f, v) { d.layers = d.layers || {}; const fields = f === 'both' ? ['armL', 'armR'] : [f]; if (v === '~') return;
  for (const x of fields) { if (v) d.layers[x] = v; else delete d.layers[x];
    if (d.poseEdit) { for (const j of LAYER_J[x]) if (d.poseEdit.j) delete d.poseEdit.j[j]; if (x.startsWith('arm') && d.poseEdit.hands) delete d.poseEdit.hands[x.slice(3)]; delete d.poseEdit.label; } }
  if (!Object.keys(d.layers).length) delete d.layers;
  repose(d, d.name + ' posed'); }
const SWAP = { twistL: 'twistR', twistR: 'twistL', sideL: 'sideR', sideR: 'sideL', tiltL: 'tiltR', tiltR: 'tiltL', turnL: 'turnR', turnR: 'turnL' };
function mirrorPose(d) { const L = d.layers; if (L) { [L.armL, L.armR] = [L.armR, L.armL]; for (const k of ['armL', 'armR']) if (!L[k]) delete L[k]; if (SWAP[L.torso]) L.torso = SWAP[L.torso]; if (SWAP[L.head]) L.head = SWAP[L.head]; }
  const E = d.poseEdit; if (E) { const j = {}; for (const [k, q] of Object.entries(E.j || {})) j[k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k] = [q[0], -q[1], -q[2], q[3]]; E.j = j; if (E.hip) E.hip = [-E.hip[0], E.hip[1], E.hip[2]]; E.hands = { L: (E.hands || {}).R, R: (E.hands || {}).L }; }
  repose(d, d.name + ' mirrored'); }
function resetPose(d) { delete d.layers; delete d.poseEdit; repose(d, d.name + ' pose reset'); toast('Pose reset to the body pose'); }
function jointSlide(d, t) { const k = pose.joint, root = pose.root, J = root.userData.J; d.poseEdit = d.poseEdit || { j: {}, hands: {} }; d.poseEdit.j = d.poseEdit.j || {}; delete d.poseEdit.label;
  if (t.dataset.hx !== undefined) { const h = d.poseEdit.hip || [0, 0, 0]; h[+t.dataset.hx] = +t.value / 100; d.poseEdit.hip = h; applyPose(root, d.pose); t.nextElementSibling.textContent = t.value + ' cm'; }
  else { const vals = [...t.closest('.sec').querySelectorAll('[data-jx]')].map(x => +x.value * D2R); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(vals[0], vals[1], vals[2], k.startsWith('fa') ? 'YXZ' : 'XYZ'));
    J[k].quaternion.copy(root.userData.presetQ[k]).multiply(q); d.poseEdit.j[k] = [q.x, q.y, q.z, q.w].map(v => +v.toFixed(5)); t.nextElementSibling.textContent = t.value + '°'; }
  syncReal(root); pose.place(); engine.dirty = true; hudSoon(); }
/* ---------------- inspector ---------------- */
const opt = (pairs, v) => pairs.map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('');
const row = (l, h) => `<div class="row"><label>${l}</label><div>${h}</div></div>`;
function swatches(field, list, val) { return `<div class="sws">${list.map(([k, hex, t]) => `<button data-sw="${field}" data-v="${esc(k)}" class="${k === val ? 'on' : ''}" style="background:${hex}" title="${esc(t || k)}" aria-label="${esc(t || k)}"></button>`).join('')}</div>`; }
function renderInspector() {
  const el = $('#p-insp'); const d = engine.find(engine.selected);
  if (!d) { const msg = { cast: 'Pick a person in the viewport or in the Cast list. Use <b>+ Person</b> to cast someone new.', light: 'Pick a light in the viewport or in the Lights list. Switch lights on and off from the list, and add more with <b>+ Add</b>.' }[mode] || 'Pick a piece of set in the viewport or in the Set list. The sky, ambient light and set notes are below.'; el.innerHTML = `<div class="sec"><h2>Nothing selected</h2><div class="note">${msg}</div></div>${setSection()}`; bindSet(); return; }
  if (d.age) {
    const others = doc.people.filter(p => p.id !== d.id).map(p => [p.name, p.name]);
    const cur = CH.COSTUMES[d.costume]; const c1 = d.c1 || cur.d[0], c2 = d.c2 || cur.d[1];
    el.innerHTML = `<div class="sec"><h2>Person</h2>
      ${row('Name', `<input type="text" data-f="name" value="${esc(d.name)}">`)}
      ${row('Looks at', `<select data-f="lookAt">${opt([['none', 'Their own direction'], ['camera', 'Into the lens'], ...others], d.lookAt)}</select>`)}
      ${row('Turn', `<input type="range" min="-180" max="180" step="1" data-f="rotY" value="${Math.round(((d.rotY + 540) % 360) - 180)}" aria-label="Turn">`)}
      ${row('Size', `<input type="range" min="30" max="250" step="1" data-f="scale" value="${Math.round((d.scale || 1) * 100)}" aria-label="Size"> <span class="code">${Math.round((d.scale || 1) * 100)}%</span>`)}
      ${row('Raise', `<input type="range" min="0" max="1.2" step=".01" data-f="y" value="${d.y || 0}" aria-label="Height above floor">`)}
      ${row('Action note', `<input type="text" data-f="note" value="${esc(d.note)}" placeholder="e.g. holding a letter, tearful">`)}
    </div>${poseSection(d)}<div class="sec"><h2>Who they are</h2>
      ${row('Age', `<select data-f="age">${opt(Object.entries(CH.AGES).map(([k, v]) => [k, v.label]), d.age)}</select>`)}
      ${row('Sex', `<select data-f="sex">${opt([['m', 'Male'], ['f', 'Female']], d.sex)}</select>`)}
      ${row('Build', `<select data-f="build">${opt(Object.entries(CH.BUILDS).map(([k, v]) => [k, v.label]), d.build)}</select>`)}
      ${row('Heritage', `<select data-f="heritage">${opt(CH.HERITAGE, d.heritage)}</select>`)}
      ${row('Skin tone', swatches('skin', CH.SKIN.map(s => [s.id, s.hex, s.word]), d.skin))}
      ${row('Hair', `<select data-f="hair">${opt(Object.entries(CH.HAIR).map(([k, v]) => [k, v.label]), d.hair)}</select>`)}
      ${row('Headwear', `<select data-f="headwear">${opt(Object.entries(CH.HEADWEAR).map(([k, v]) => [k, v.label]), d.headwear)}</select>`)}
      ${row('Facial hair', `<select data-f="facial">${opt(Object.entries(CH.FACIAL).map(([k, v]) => [k, v.label]), d.facial)}</select>`)}
    </div><div class="sec"><h2>Costume</h2>
      ${row('Outfit', `<select data-f="costume">${opt(Object.entries(CH.COSTUMES).map(([k, v]) => [k, v.label]), d.costume)}</select>`)}
      ${row('Main colour', swatches('c1', Object.entries(CH.COLORS).map(([k, v]) => [k, v, k]), c1))}
      ${row('Second colour', swatches('c2', Object.entries(CH.COLORS).map(([k, v]) => [k, v, k]), c2))}
      <div class="note">Prompt reads: “${esc(CH.describe(d))}”.</div>
    </div><div class="sec btns"><button data-x="focus">Focus the camera on ${esc(d.name)}</button><button data-x="dup">Duplicate</button><button data-x="del">Delete</button></div>`;
  } else {
    const k = KIT[d.type];
    el.innerHTML = `${k.light ? lightSection(d) : ''}<div class="sec"${k.light ? ' data-closed="1"' : ''}><h2>${k.light ? 'Placement and size' : esc(k.label)}</h2>
      ${row('Label', `<input type="text" data-f="label" value="${esc(d.label)}">`)}
      ${row('Width (m)', `<input type="number" step=".05" min=".02" data-f="size.0" value="${d.size[0]}">`)}
      ${row('Height (m)', `<input type="number" step=".05" min=".01" data-f="size.1" value="${d.size[1]}">`)}
      ${row('Depth (m)', `<input type="number" step=".05" min=".01" data-f="size.2" value="${d.size[2]}">`)}
      ${row('Raise (m)', `<input type="number" step=".05" data-f="pos.1" value="${(+d.pos[1]).toFixed(2)}">`)}
      ${row('Turn', `<input type="range" min="-180" max="180" step="1" data-f="rotDeg" value="${Math.round((d.rotY || 0) / D2R)}">`)}
      ${row('Colour', `<input type="color" data-f="color" value="${esc(d.color)}" style="width:60px;height:34px;padding:2px;background:#101011;border:1px solid var(--line);border-radius:6px">`)}
    </div><div class="sec btns"><button data-x="dup">Duplicate</button><button data-x="del">Delete</button></div>`;
  }
}
const FLICKER = { none: 'Steady', candle: 'Candle', fire: 'Fire', fluoro: 'Failing tube', tv: 'TV / screen' };
function lightSection(d) {
  const S = lightState(d), L = KIT[d.type].light, spot = L.kind === 'spot';
  const kc = S.K ? '#' + kelvinRGB(S.K).getHexString() : (d.lightColor || L.color);
  return `<div class="sec"><h2>Light <span class="code">${esc(d.label || KIT[d.type].label)} · ${S.on ? 'on' : 'off'}</span></h2>
      <div class="btns" role="group" aria-label="Light switch" style="margin-bottom:8px"><button data-lt="on" class="${S.on ? 'on' : ''}">On</button><button data-lt="off" class="${S.on ? '' : 'on'}">Off</button></div>
      ${KIT[d.type].film ? row('Fixture', `<select data-fixture><option value="">${d.fixtureId ? 'Custom unit' : 'Pick a real fixture…'}</option>${[...new Set(Object.values(FIXTURES).map(f => f.brand))].map(b => `<optgroup label="${esc(b)}">${Object.entries(FIXTURES).filter(([, f]) => f.brand === b).map(([k, f]) => `<option value="${k}" ${d.fixtureId === k ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</optgroup>`).join('')}</select>`) : ''}
      ${row('Unit', `<input type="text" data-lf="unit" value="${esc(d.unit || '')}" placeholder="e.g. Aputure 300d (gear list)">`)}
      ${S.gripStops || d.gripSoft ? `<div class="hint">Grip in front: ${gripOn(doc, d).map(q => esc(q.label || KIT[q.type].label)).join(', ')} (${String(S.gripStops).replace("-", "−")} st${d.gripSoft ? ', softer' : ''}).</div>` : ''}
      ${fixtureRange(d) && fixtureRange(d)[0] === fixtureRange(d)[1] ? `<div class="hint">${esc(FIXTURES[d.fixtureId].name)} is fixed at ${fixtureRange(d)[0]} K: gel it (CTO / CTB) to change its colour.</div>` : ''}
      ${row('Intensity', `<input type="range" min="-4" max="4" step=".5" data-lf="stops" value="${d.stops || 0}" aria-label="Intensity in stops"> <span class="code">${(d.stops || 0) > 0 ? '+' : ''}${d.stops || 0} st</span>`)}
      ${row('Colour temp', `<input type="range" min="1800" max="10000" step="100" data-lf="kelvin" value="${S.K || 5600}" aria-label="Colour temperature"> <span class="code" style="color:${kc}">${S.K ? S.K + ' K' : 'own'}</span>`)}
      </div><div class="sec"><h2>Shape</h2>
      ${row('Gel', `<select data-lf="gel">${opt(Object.entries(GELS).map(([k, v]) => [k, v[0]]), S.gel)}</select>`)}
      ${row('Softness', `<input type="range" min="0" max="1" step=".05" data-lf="soft" value="${S.soft}" aria-label="Softness">`)}
      ${spot ? row('Beam', `<input type="range" min="8" max="160" step="2" data-lf="beam" value="${S.beam}" aria-label="Beam angle"> <span class="code">${Math.round(S.beam)}°</span>`) : ''}
      ${row('Flicker', `<select data-lf="flicker">${opt(Object.entries(FLICKER), S.flicker)}</select>`)}
      </div><div class="sec"><h2>In the shot</h2>
      <label class="chk"><input type="checkbox" data-lf="shadow" ${S.shadow ? 'checked' : ''}> Casts shadows</label>
      <label class="chk"><input type="checkbox" data-lf="fixture" ${S.fixture ? 'checked' : ''}> Fixture visible in the shot</label>
      <div class="note">${S.film ? 'A film light: it lights the scene but stays out of the shot unless you show the fixture.' : 'A practical: part of the set. Switched off, it stays in the room unlit, and the prompt says so.'}</div></div>`;
}
function setSection() { return `<div class="sec"><h2>Set</h2>${row('Preset', `<b>${esc(PRESETS[doc.preset]?.label || 'Custom')}</b>`)}${row('Sky', `<select data-env="sky">${opt([['night', 'Night'], ['day', 'Day'], ['golden', 'Golden hour'], ['dusk', 'Dusk'], ['studio', 'Studio black']], doc.env.sky)}</select>`)}${row('Ambient', `<input type="range" min="0" max="1.5" step=".01" data-env="ambient" value="${doc.env.ambient || 0}">`)}${row('Set notes', `<input type="text" data-env="desc" value="${esc(doc.setDesc || '')}" placeholder="adds to the set description in prompts">`)}</div>`; }
function bindSet() {}
function setLight(d, f, v) { if (f === 'kelvin' && fixtureRange(d)) { const [a, b] = fixtureRange(d); v = Math.min(b, Math.max(a, v)); } if (f === 'unit' && d.fixtureId && v !== FIXTURES[d.fixtureId]?.name) delete d.fixtureId; d[f] = v; if (f === 'on' && d.I === 0) delete d.I; if (f === 'kelvin' || f === 'gel') delete d.lightColor; engine.rebuild(d.id); engine.applyLook(); attachGizmo(); renderLists(); }
$('#p-insp').addEventListener('input', e => { const t = e.target;
  if (t.dataset.lf && t.type === 'range') { const d = engine.find(engine.selected); if (d) { setLight(d, t.dataset.lf, +t.value); const sp = t.parentElement.querySelector('.code'); if (sp) sp.textContent = t.dataset.lf === 'stops' ? `${+t.value > 0 ? '+' : ''}${t.value} st` : t.dataset.lf === 'kelvin' ? `${t.value} K` : t.dataset.lf === 'beam' ? `${t.value}°` : ''; } return; }
  if (t.dataset.env) { if (t.dataset.env === 'desc') { doc.setDesc = t.value; save(); return; } doc.env[t.dataset.env] = t.type === 'range' ? +t.value : t.value; engine.applyLook(); return; }
  if (t.dataset.jx !== undefined || t.dataset.hx !== undefined) { const d = engine.find(engine.selected); if (d && d.age && pose.on && pose.joint) jointSlide(d, t); return; }
  const f = t.dataset.f; if (!f) return; const d = engine.find(engine.selected); if (!d) return; const g = engine.ents.get(d.id);
  if (d.age) {
    if (f === 'rotY') { d.rotY = +t.value; g.rotation.y = d.rotY * D2R; return; }
    if (f === 'y') { d.y = +t.value; g.position.y = d.y; return; }
    if (f === 'scale') { const k = +t.value / 100; if (Math.abs(k - 1) < .005) delete d.scale; else d.scale = k; g.scale.setScalar(k); engine.selBox.update(); const sp = t.parentElement.querySelector('.code'); if (sp) sp.textContent = t.value + '%'; return; }
    if (f === 'name') { const old = d.name; d.name = t.value; for (const p of doc.people) if (p.lookAt === old) p.lookAt = d.name; if (doc.cam.focus === old) doc.cam.focus = d.name; renderLists(); return; }
    if (f === 'note') { d.note = t.value; return; }
  } else {
    if (f === 'rotDeg') { d.rotY = +t.value * D2R; if (d.rot) d.rot[1] = d.rotY; g.rotation.y = d.rotY; return; }
    if (f === 'pos.1') { d.pos[1] = +t.value; g.position.y = d.pos[1]; return; }
    if (f === 'label') { d.label = t.value; renderLists(); return; }
    if (f.startsWith('size.')) { const v = +t.value; if (v > 0) { d.size[+f.slice(5)] = v; engine.rebuild(d.id); attachGizmo(); } return; }
    if (f === 'color' || f === 'lightColor') { d[f] = t.value; engine.rebuild(d.id); attachGizmo(); renderLists(); return; }
    if (f === 'I') { d.I = +t.value; const pl = g.userData.practical; if (pl) { pl.userData.base = d.I; engine.applyLook(); } return; }
  } });
$('#p-insp').addEventListener('change', e => { const t = e.target, f = t.dataset.f; if (t.dataset.env) { commit(); return; }
  if (t.matches('[data-fixture]')) { const d = engine.find(engine.selected); if (d && t.value) { applyFixture(d, t.value); engine.rebuild(d.id); engine.applyLook(); attachGizmo(); renderLists(); commit(`${FIXTURES[t.value].name}`); renderInspector(); toast(`${FIXTURES[t.value].name}: output, colour temperature and beam set`); } return; }
  if (t.dataset.lf) { const d = engine.find(engine.selected); if (d && t.type !== 'range') setLight(d, t.dataset.lf, t.type === 'checkbox' ? t.checked : t.value); commit(); renderInspector(); return; }
  const d = engine.find(engine.selected); if (!d) return;
  if (d.age && t.dataset.layer) { setLayer(d, t.dataset.layer, t.value); return; }
  if (d.age && f === 'pose' && t.value.startsWith('user:')) { const up = userPoses()[t.value.slice(5)]; if (up) { d.pose = up.base; d.poseEdit = JSON.parse(JSON.stringify(up.edit)); d.poseEdit.label = up.label; if (up.layers) d.layers = { ...up.layers }; else delete d.layers; } }
  else if (d.age && f === 'pose') { d.pose = t.value; if (d.poseEdit) delete d.poseEdit.label; }
  if (d.age && f === 'pose') { repose(d, d.name + ' posed'); return; }
  else if (d.age && f === 'hand') { d.poseEdit = d.poseEdit || { j: {}, hands: {} }; d.poseEdit.hands = d.poseEdit.hands || {}; if (t.value) d.poseEdit.hands[t.dataset.side] = t.value; else delete d.poseEdit.hands[t.dataset.side]; const g = engine.ents.get(d.id); if (g) syncReal(g); }
  else if (d.age && ['lookAt', 'age', 'sex', 'build', 'heritage', 'hair', 'headwear', 'facial', 'costume'].includes(f)) { d[f] = t.value; if (f === 'costume') { d.c1 = null; d.c2 = null; } engine.rebuild(d.id); if (pose.on) pose.start(d.id); else attachGizmo(); renderLists(); renderInspector(); }
  commit(); });
$('#p-insp').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = engine.find(engine.selected);
  if (b.dataset.sw && d) { d[b.dataset.sw] = b.dataset.v; engine.rebuild(d.id); attachGizmo(); renderLists(); renderInspector(); commit(); }
  if (b.dataset.joint && d && d.age) { if (!pose.on) poseEditStart(d.id, true); pose.selectJoint(b.dataset.joint); renderInspector(); return; }
  if (b.dataset.pa && d && d.age) {
    if (b.dataset.pa === 'edit') { if (pose.on) poseEditStop(); else poseEditStart(d.id); return; }
    if (b.dataset.pa === 'mirror') return mirrorPose(d);
    if (b.dataset.pa === 'reset') return resetPose(d);
    if (b.dataset.pa === 'save') { const label = prompt('Name this pose (it is saved on this device under My poses):', (CH.POSES[d.pose]?.label || 'Pose') + ' – adjusted'); if (label) { const all = userPoses(); const id = 'p' + Date.now().toString(36); const E = d.poseEdit || {}; all[id] = { label, base: d.pose, layers: d.layers ? { ...d.layers } : undefined, edit: { j: E.j || {}, hip: E.hip, hands: E.hands } }; localStorage.setItem(USERPOSES, JSON.stringify(all)); d.poseEdit = { ...E, j: E.j || {}, label }; commit(); renderInspector(); toast('Saved to My poses'); } return; }
    return; }
  if (b.dataset.lt && d) { setLight(d, 'on', b.dataset.lt === 'on'); commit(); renderInspector(); return; }
  if (b.dataset.x === 'dup') duplicate(); if (b.dataset.x === 'del') del();
  if (b.dataset.x === 'focus' && d) { const h = engine.headPos(d); doc.cam.target = h.toArray(); doc.cam.focus = d.name; syncOrbit(); engine.applyLook(); renderCam(); commit(); setView('shot'); } });

/* ---------------- camera & look ---------------- */
const optTitle = k => CAT.optics[k].short;
function renderCam() {
  const c = doc.cam, L = doc.look, O = OPTICS[c.O];
  const btns = (axis, table, val, attr = 'data-look') => `<div class="btns">${Object.entries(table).map(([k, v]) => `<button ${attr}="${axis}" data-v="${k}" class="${k === val ? 'on' : ''}" title="${esc(v.name)}">${esc(v.short)}</button>`).join('')}</div>`;
  const stops = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16]; const N = c.N || O.N;
  const camH = engine.shotCam.position.y;
  const fpN = (engine.focusPerson() || doc.people[0])?.name || '';
  $('#p-cam').innerHTML = camsHTML() + checksHTML() + `<div class="sec"><h2>Quick framing</h2>
    ${row('Frame', `<select id="qfWho">${doc.people.map(p => `<option ${p.name === fpN ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}${doc.people.length > 1 ? `<option value="__all">Everyone</option>` : ''}</select>`)}
    ${row('Angle', `<select id="qfAz">${opt([['0', 'Front'], ['35', '¾ from their left'], ['-35', '¾ from their right'], ['80', 'Profile, their left'], ['-80', 'Profile, their right'], ['180', 'From behind']], qfAz)}</select>`)}
    ${row('Height', `<select id="qfEl">${opt([['0', 'Eye level'], ['18', 'High angle'], ['50', 'Very high'], ['-18', 'Low angle'], ['-35', 'Very low']], qfEl)}</select>`)}
    <div class="btns">${Object.keys(FRAMES).map(k => `<button data-qf="${k}" title="${k}">${k}</button>`).join('')}</div></div>
  <div class="sec"><h2>Shot design</h2>
    ${row('Named shot', `<input id="sdNamed" list="sdNamedList" placeholder="Search: Kubrick stare, dirty single, Ozu…" value="${esc((c.shot && c.shot.named) || '')}"><datalist id="sdNamedList">${NAMED.map(n => `<option value="${esc(n[0])}">`).join('')}</datalist>`)}
    ${[['size', 'Size'], ['angle', 'Height / angle'], ['pos', 'Position'], ['frame', 'Framing'], ['move', 'Movement']].map(([k, l]) => row(l, `<select data-sd="${k}">${SHOT[k].map((v, i) => `<option value="${esc(v)}" ${(c.shot && c.shot[k]) === v ? 'selected' : ''}>${i ? esc(v) : '—'}</option>`).join('')}</select>`)).join('')}
    ${row('Extra', `<input type="text" data-sd="extra" value="${esc((c.shot && c.shot.extra) || '')}" placeholder="e.g. rain running down the glass">`)}
    <div class="btns"><button data-sd-go class="pri" title="Place the camera for this size, angle and position on the focus person">Frame it</button><button data-sd-clear>Clear</button></div>
    <div class="hint">Size, angle and position move the camera. Framing, movement and the extra note go into the prompt.</div></div>
  ${lensHTML()}
    ${row('Focus on', `<select data-camf="focus"><option value="">Nearest to centre</option>${doc.people.map(p => `<option ${c.focus === p.name ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`)}
    ${row('Wild walls', `<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-camf="wild" ${c.wild !== false ? 'checked' : ''}> Pull walls that block the camera</label>`)}
    ${row('Roll (Dutch)', `<input type="range" min="-30" max="30" step="1" data-camf="roll" value="${c.roll || 0}">`)}
    ${row('Camera height', `<input type="number" step=".05" data-camf="height" value="${camH.toFixed(2)}"> `)}
    ${row('Aspect', `<select data-look-s="A">${opt(Object.entries(CAT.aspect).map(([k, v]) => [k, v.name]), L.A)}</select>`)}
  </div>
  ${expHTML()}
  <div class="sec"><h2>Lighting <span class="code">${L.L}</span></h2>${btns('L', CAT.lighting, L.L)}
    <div class="btns" style="margin-top:6px"><button data-a="bakeRig" title="Replace this lighting look's built-in rig with real lights in the scene that you can move and adjust">${doc.look.L === 'LX' ? 'Lights are editable' : 'Make these lights editable'}</button></div><label style="display:flex;gap:6px;align-items:center;font-size:13px;margin-top:6px"><input type="checkbox" id="rigLock" ${L.rigFrom ? 'checked' : ''}> Lock the lighting to the set (keeps the key on the same side across coverage)</label><div class="note">${esc(CAT.lighting[L.L].recipe)}${CAT.lighting[L.L].ref ? ' <i>' + esc(CAT.lighting[L.L].ref) + '</i>' : ''}</div></div>
  <div class="sec"><h2>Atmosphere</h2>${btns('H', CAT.atmosphere, L.H)}</div>
  <div class="sec"><h2>Colour science <span class="code">${L.C}</span></h2><select data-look-s="C">${opt(Object.entries(CAT.color).map(([k, v]) => [k, v.name]), L.C)}</select><div class="note">${esc(CAT.color[L.C].recipe)}</div></div>
  <div class="sec"><h2>Glass, filter, medium</h2>${row('Glass', `<select data-look-s="K">${opt(Object.entries(CAT.lens).map(([k, v]) => [k, v.name]), L.K)}</select>`)}${row('Diffusion', `<select data-look-s="D">${opt(Object.entries(CAT.diffusion).map(([k, v]) => [k, v.name]), L.D)}</select>`)}${row('Medium', `<select data-look-s="M">${opt(Object.entries(CAT.medium).map(([k, v]) => [k, v.name]), L.M)}</select>`)}
    ${row('Exposure', `<input type="range" min="-3" max="3" step=".1" data-look-s="exp" value="${L.exp || 0}">`)}</div>`;
  $('#lookCode').innerHTML = [L.L, c.O, L.H, L.C, L.K, L.D, L.M].join('<em>◆</em>') + ' · ' + (CAT.aspect[L.A]?.short || L.A); $('#lookCode').classList.add('lc');
}
let qfAz = '0', qfEl = '0';
function camsHTML() { const cs = allCams(doc), many = cs.length > 1;
  return `<div class="sec" id="camsSec"><h2>Cameras <span class="code">${many ? cs.length + ' on this setup' : 'single camera'}</span></h2>
    <div class="btns camrow">${cs.map(c => `<button data-camsw="${c.id}" class="${c.on ? 'on' : ''}" title="Camera ${c.id}: ${esc(CAT.optics[c.O]?.name || '')}">${c.id} · ${esc(CAT.optics[c.O]?.short || '')}</button>`).join('')}
      ${cs.length < LETTERS.length ? `<button data-a="camAdd" title="Add another camera on this setup">+ Camera ${LETTERS[cs.length]}</button>` : ''}</div>
    ${many ? `<div class="btns" style="margin-top:6px"><button data-a="saveSetup" class="pri" title="Save one shot per camera, all on one setup number">Save setup (${cs.map(c => c.id).join(' + ')})</button><button data-a="camRm" title="Remove the live camera">Remove ${doc.camId}</button></div>` : ''}
    <div class="hint">${many ? `Camera ${doc.camId} is live: the picture, lens and framing below are its. The others show on the plan and in Checks.` : 'Add a B camera to shoot two angles at once. It starts beside this one on a longer lens.'}</div></div>`; }
function lensHTML() { const btns = (axis, table, val, attr) => `<div class="btns">${Object.entries(table).map(([k, v]) => `<button ${attr}="${axis}" data-v="${k}" class="${k === val ? 'on' : ''}" title="${esc(v.name)}">${esc(v.short)}</button>`).join('')}</div>`; const c = doc.cam, O = OPTICS[c.O] || OPTICS.O1, P = phoneLens(c), K = lensOf(c), B = bodyOf(c);
  if (P) return `<div class="sec" id="lensSec"><h2>Lens <span class="code">${esc(B.short)} ${esc(P.label)}</span></h2>
    <div class="btns">${B.lenses.map(l => `<button data-plens="${l.k}" class="${l === P ? 'on' : ''}" title="${l.f}mm full-frame equivalent">${esc(l.label)} · ${l.f}mm</button>`).join('')}</div>
    ${row('Cinematic mode', `<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" data-cine ${c.cine ? 'checked' : ''}> Fake shallow focus (portrait / cinematic mode)</label>`)}
    <div class="hint">A phone's lenses are fixed: f/${P.N} on a small sensor, so focus is deep (like f/${P.Neq} on full frame) unless cinematic mode blurs the background.</div>`;
  const kitSel = `<select data-kit><option value="">Cinema primes (the buttons above)</option>${Object.entries(LENSES).map(([k, l]) => `<option value="${k}" ${c.kit === k ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select>`;
  const f = focalOf(c, O), widest = K ? maxStopAt(K, f) : 0, N = dofStop(c, O), stops = (K ? [1.4, 1.8, 2, 2.8, 3.5, 4, 4.5, 5, 5.6, 6.3, 8, 11, 16, 22].filter(x => x >= widest - .01) : [1.4, 2, 2.8, 4, 5.6, 8, 11, 16]);
  if (K && !stops.some(x => Math.abs(x - widest) < .01)) stops.unshift(widest);
  return `<div class="sec" id="lensSec"><h2>Lens <span class="code">${K ? esc(K.short) + (K.min !== K.max ? ' @ ' + Math.round(f) + 'mm' : '') : esc(CAT.optics[c.O].name)}</span></h2>${K ? '' : btns('O', CAT.optics, c.O, 'data-cam')}
    ${row('Lens', kitSel)}
    ${K && K.min !== K.max ? row('Zoom', `<input type="range" data-zoom min="${K.min}" max="${K.max}" step="1" value="${Math.round(f)}"> <span class="code" id="zoomVal">${Math.round(f)}mm</span>`) : ''}
    ${row('Stop', `<select data-camf="N">${stops.map(x => `<option value="${x}" ${Math.abs(x - N) < .01 ? 'selected' : ''}>${K ? 'f/' : 'T'}${x}${K && Math.abs(x - widest) < .01 ? ' (wide open)' : ''}</option>`).join('')}</select>`)}
    ${K && K.Nt > K.N ? `<div class="hint">This zoom opens to f/${K.N} at ${K.min}mm but only f/${K.Nt} at ${K.max}mm, so zooming in darkens the picture once a body is set.</div>` : ''}`;
}
function setCamLens(fn) { const c = doc.cam, O = OPTICS[c.O] || OPTICS.O1; fn(c); c.O = (lensOf(c) || phoneLens(c)) ? nearestCode(c, OPTICS[c.O] || O, OPTICS) : c.O; doc.look.O = c.O; keepFraming.prev = c.O; engine.applyLook(); syncOrbit(); renderCam(); commit(); hudSoon(); }
function expHTML() { const c = doc.cam, B = bodyOf(c), O = OPTICS[c.O] || OPTICS.O1, e = exposureOf(c, O), ev = exposureEV(c, O);
  const sel = (f, list, val, lab = v => v) => `<select data-exp="${f}">${list.map(v => `<option value="${v}" ${+v === +val ? 'selected' : ''}>${lab(v)}</option>`).join('')}</select>`;
  return `<div class="sec" id="expSec"><h2>Camera body &amp; exposure <span class="code">${B ? esc(B.short) : 'off'}</span></h2>
    ${row('Body', `<select data-exp="body"><option value="">None: Super 35 framing, no exposure</option>${GROUPS.map(g => `<optgroup label="${esc(g)}">${Object.entries(BODIES).filter(([, b]) => b.group === g).map(([k, b]) => `<option value="${k}" ${c.body === k ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</optgroup>`).join('')}</select>`)}
    ${B && B.crops ? row('Recording', `<select data-exp="crop"><option value="1">Full sensor width</option>${B.crops.map(x => `<option value="${x.k}" ${+c.crop === x.k ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>`) : ''}
    ${B && B.phone ? '<div class="hint">Phones set exposure automatically. For manual ISO and shutter, film with an app like Blackmagic Camera; the stop is fixed.</div>' : B ? `${row('ISO', sel('iso', [...new Set([...ISOS, ...B.iso])].sort((a, b) => a - b), e.iso, v => B.iso.includes(+v) ? `${v} (${B.group === 'Cinema' || B.iso.length > 1 ? 'native' : 'base'})` : v))}
    ${row('Frame rate', sel('fps', FPS, e.fps, v => `${v} fps`))}
    ${row('Shutter', sel('angle', ANGLES, e.angle, v => `${v}° · ${shutterLabel({ angle: +v, fps: e.fps })}`))}
    ${row('ND', sel('nd', NDS, e.nd, v => +v ? `ND ${(+v).toFixed(1)} (${Math.round(+v / .3)} stop${+v === .3 ? '' : 's'})` : 'None'))}
    <div class="meter ${Math.abs(ev) < .35 ? 'ok' : ev > 0 ? 'over' : 'under'}"><b>${ev >= 0 ? '+' : '−'}${Math.abs(ev).toFixed(1)} EV</b> <span>${esc(exposureAdvice(c, O))}</span></div>
    <div class="hint">Stop (in Lens) counts too. Sensor ${(+sensorOf(c).toFixed(2))} mm${c.crop > 1 ? ' after the crop' : ''}: the ${Math.round(focalOf(c, O))}mm frames like a ${Math.round(focalOf(c, O) * 24.89 / sensorOf(c))}mm on Super 35, and depth of field follows the sensor.</div>` : `<div class="hint">Pick a body to frame for its sensor and to expose with ISO, shutter, stop and ND. Reference: ISO 800, 180° at 24 fps, no ND, at the lens’s own stop (T${O.N}).</div>`}</div>`; }
function setExp(f, v) { const c = doc.cam, O = OPTICS[c.O] || OPTICS.O1;
  if (f === 'body') { const w0 = sensorOf(c); delete c.crop; if (v) c.body = v; else { delete c.body; delete c.iso; delete c.fps; delete c.angle; delete c.nd; } if (!BODIES[v]?.phone) { delete c.plens; delete c.cine; } else { c.plens = 'w'; delete c.kit; delete c.N; c.O = nearestCode(c, OPTICS[c.O] || OPTICS.O1, OPTICS); doc.look.O = c.O; }
    const w1 = sensorOf(c); if (Math.abs(w1 - w0) > .01) { const fp = engine.focusPerson(), anchor = fp ? engine.headPos(fp) : new THREE.Vector3().fromArray(c.target), p = new THREE.Vector3().fromArray(c.pos), sh = p.clone().sub(anchor).multiplyScalar(w0 / w1).add(anchor).sub(p);
      c.pos = p.add(sh).toArray(); c.target = new THREE.Vector3().fromArray(c.target).add(sh).toArray(); syncOrbit(); toast(`Camera moved to keep the framing on the ${(w1 / 24.89 * 100).toFixed(0)}% sensor`); }
    if (v && !c.iso) c.iso = 800; }
  else if (f === 'crop') { if (+v > 1) c.crop = +v; else delete c.crop; c.O = nearestCode(c, OPTICS[c.O] || OPTICS.O1, OPTICS); doc.look.O = c.O; }
  else c[f] = +v;
  engine.applyLook(); syncOrbit(); renderCam(); commit(); hudSoon(); }
function camSwitched(msg) { syncOrbit(); engine.applyLook(); keepFraming.prev = doc.cam.O; renderCam(); commit(); hudSoon(); planDirty = true; if (msg) toast(msg); }
$('#p-cam').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.plens) { setCamLens(c => { c.plens = b.dataset.plens; }); return; }
  if (b.dataset.camsw) { if (switchCam(doc, b.dataset.camsw)) camSwitched(`Camera ${doc.camId} is live`); return; }
  if (b.dataset.a === 'camAdd') { const id = addCam(doc); if (id) { switchCam(doc, id); camSwitched(`Camera ${id} added and live: frame it, then Save setup`); } return; }
  if (b.dataset.a === 'camRm') { const was = doc.camId; if (removeCam(doc, was)) camSwitched(`Camera ${was} removed`); return; }
  if (b.dataset.a === 'saveSetup') { saveSetup(); return; }
  if (b.dataset.a === 'bakeRig') { if (doc.look.L === 'LX') { toast('Already editable: adjust them under Lights'); return; } const L0 = CAT.lighting[doc.look.L]; const specs = engine.rigLights(); let n = 0;
    for (const sp of specs) { const type = sp.point ? 'bulb' : sp.sun ? 'hmi' : sp.soft >= .6 ? 'softbox' : 'fresnel'; const pos = [sp.pos[0], 0, sp.pos[2]];
      const rotY = sp.aim ? Math.atan2(sp.aim[0] - sp.pos[0], sp.aim[2] - sp.pos[2]) : 0;
      const o = newObj(type, { pos, rotY, hang: sp.pos[1], aim: sp.aim, lightColor: sp.color, kelvin: null, I: sp.I, beam: sp.beam, soft: sp.soft, shadow: !!sp.shadow, fixture: false, label: `${String(L0.name).replace(/\s*\(.*\)\s*$/, '')} – ${['key', 'fill', 'back', 'kicker'][n] || 'light ' + (n + 1)}` });
      if (type === 'bulb') { o.pos = sp.pos.slice(); o.hang = sp.pos[1]; o.fixture = false; }
      doc.objects.push(o); engine.addEnt(o, false); n++; }
    doc.look.L = 'LX'; engine.applyLook(); renderCam(); renderLists(); commit(); toast(`${n} lights added: adjust them under Lights`); return; }
  if (b.dataset.qf) { qfAz = $('#qfAz').value; qfEl = $('#qfEl').value; const who = $('#qfWho').value; const names = who === '__all' ? doc.people.map(p => p.name) : [who];
    const r = frameCam(engine, names, b.dataset.qf, doc.cam.O, +qfAz, +qfEl); if (r) { Object.assign(doc.cam, r, { focus: names[0] }); doc.cam.roll = 0; keepFraming.prev = doc.cam.O; syncOrbit(); engine.applyLook(); renderCam(); commit(); hudSoon(); if (outsideSet()) toast('The camera is outside the set walls (they are pulled). A wider lens would keep it inside.'); } return; }
  if (b.dataset.look) { doc.look[b.dataset.look] = b.dataset.v; engine.applyLook(); renderCam(); commit(); }
  if (b.dataset.cam === 'O') { delete doc.cam.kit; delete doc.cam.zoom; doc.cam.O = b.dataset.v; doc.look.O = b.dataset.v; doc.cam.N = null; keepFraming(); renderCam(); commit(); } });
$('#p-cam').addEventListener('input', e => { const t = e.target;
  if (t.dataset.lookS) { doc.look[t.dataset.lookS] = t.dataset.lookS === 'exp' ? +t.value : t.value; if (t.dataset.lookS === 'exp') return; engine.applyLook(); if (t.dataset.lookS === 'A') { syncOrbit(); placeThirds(); } renderCam(); commit(); }
  if (t.dataset.camf === 'roll') { doc.cam.roll = +t.value; engine.applyCam(); }
  if (t.matches('[data-zoom]')) { doc.cam.zoom = +t.value; engine.applyCam(); engine.dirty = true; const z = $('#zoomVal'); if (z) z.textContent = t.value + 'mm'; hudSoon(); }
  if (t.dataset.camf === 'height') { const v = +t.value; if (!isNaN(v)) { const dy = v - doc.cam.pos[1]; doc.cam.pos[1] = v; doc.cam.target[1] += dy; syncOrbit(); relight(); } } });
$('#p-cam').addEventListener('change', e => { const t = e.target;
  if (t.id === 'rigLock') { if (t.checked) { const fp = engine.focusPerson(); doc.look.rigFrom = engine.shotCam.position.toArray(); doc.look.rigAt = fp?.name || null; doc.look.rigTarget = [...doc.cam.target]; } else { delete doc.look.rigFrom; delete doc.look.rigAt; delete doc.look.rigTarget; } engine.applyLook(); commit(); return; }
  if (t.dataset.exp) { setExp(t.dataset.exp, t.value); return; }
  if (t.matches('[data-kit]')) { const v = t.value; setCamLens(c => { const f0 = focalOf(c, OPTICS[c.O] || OPTICS.O1); if (v) { c.kit = v; c.zoom = Math.max(LENSES[v].min, Math.min(LENSES[v].max, Math.round(f0))); } else { delete c.kit; delete c.zoom; } c.N = null; }); return; }
  if (t.matches('[data-zoom]')) { setCamLens(c => { c.zoom = +t.value; if (c.N && c.N < maxStopAt(lensOf(c), c.zoom)) c.N = null; }); return; }
  if (t.matches('[data-cine]')) { setCamLens(c => { if (t.checked) c.cine = true; else delete c.cine; }); return; }
  if (t.dataset.camf === 'N') { doc.cam.N = +t.value; if (bodyOf(doc.cam)) { const x = $('#expSec'); if (x) x.outerHTML = expHTML(); } }
  if (t.dataset.camf === 'wild') { doc.cam.wild = t.checked; }
  if (t.dataset.camf === 'focus') { doc.cam.focus = t.value || null; engine.applyLook(); }
  if (t.dataset.lookS === 'exp') {}
  commit(); });
/* changing focal length keeps the subject the same size by dollying, like Lukuluku's plates */
function keepFraming() { const prev = keepFraming.prev || doc.cam.O; const fp = engine.focusPerson(); const t = new THREE.Vector3().fromArray(doc.cam.target); const anchor = fp ? engine.headPos(fp) : t;
  const p = new THREE.Vector3().fromArray(doc.cam.pos); const dir = p.clone().sub(anchor); const k = OPTICS[doc.cam.O].f / OPTICS[prev].f; p.copy(anchor).addScaledVector(dir, k);
  const shift = p.clone().sub(new THREE.Vector3().fromArray(doc.cam.pos)); doc.cam.pos = p.toArray(); doc.cam.target = t.add(shift.multiplyScalar(0)).toArray(); keepFraming.prev = doc.cam.O; syncOrbit(); engine.applyLook(); }

function outsideSet() { const ws = doc.objects.filter(o => ['wall', 'doorwall', 'windowwall'].includes(o.type)); if (ws.length < 3) return false; const c = new THREE.Vector3().fromArray(doc.cam.pos), t = new THREE.Vector3().fromArray(doc.cam.target);
  return ws.some(o => { const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotY || 0), p = new THREE.Vector3(o.pos[0], 0, o.pos[2]); return Math.sign(n.dot(c.clone().sub(p))) !== Math.sign(n.dot(t.clone().sub(p))); }); }
/* ---------------- shots ---------------- */
let busy = Promise.resolve(); const serial = fn => (busy = busy.then(fn, fn));
function thumb(shot) { return serial(() => thumbNow(shot)); }
async function thumbNow(shot) { const keep = { cam: clone(doc.cam), look: clone(doc.look) }; doc.cam = clone(shot.cam); doc.look = clone(shot.look); await engine.applyLook();
  const ar = parseFloat(doc.look.A); const W = 320, H = Math.round(W / ar); const c = engine.beauty(W, H); const url = c.toDataURL('image/jpeg', .8);
  doc.cam = keep.cam; doc.look = keep.look; await engine.applyLook(); thumbs.set(shot.id, url); return url; }
function specLine(s) { const O = CAT.optics[s.cam.O]; return `${O.short} · ${s.look.L} ${CAT.lighting[s.look.L].short} · ${CAT.color[s.look.C].short}`; }
const nextSetup = () => 1 + Math.max(0, ...doc.shots.map(s => s.setup || 0));
async function saveShot(name, opts = {}) { const A = analyse(engine); const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name || cap(A.shotSize) + (A.main ? ` — ${A.main.p.name}` : ''), cam: clone(doc.cam), look: clone(doc.look), note: doc.cam.note || '', anim: doc.anim ? clone(doc.anim) : undefined, code: A.code, mainId: A.main?.p.id, camId: doc.camId, setup: opts.setup || nextSetup() };
  doc.shots.push(s); if (opts.quiet) return s; await thumb(s); commit(); renderShots(); showTab('shots'); toast('Shot saved'); }
/* one shot per camera, all on one setup number (1A, 1B, 1C…) */
async function saveSetup() { if (!doc.cams.length) return saveShot(); const back = doc.camId, setup = nextSetup(); let n = 0;
  for (const c of allCams(doc)) { switchCam(doc, c.id); engine.applyCam(); await saveShot(null, { setup, quiet: true }); n++; }
  switchCam(doc, back); syncOrbit(); await engine.applyLook(); commit(); renderShots(); renderCam(); showTab('shots'); toast(`Setup ${setup}: ${n} shots saved, one per camera`); }
/* the shot list as CSV (opens in Excel, Google Sheets, Numbers): one row per saved shot */
function shotCSV() { const q = (v) => { const t = String(v ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const head = ['Shot', 'Setup', 'Camera', 'Description', 'Size', 'Subject', 'Focus on', 'Lens', 'Focal length (mm)', 'Stop', 'Body', 'ISO', 'Shutter', 'ND', 'Camera height (m)', 'Movement', 'Lighting', 'Colour', 'Aspect', 'Action / dialogue'];
  const rows = doc.shots.map((s, i) => { const c = s.cam, O = OPTICS[c.O] || OPTICS.O1, B = bodyOf(c), e = exposureOf(c, O), real = lensOf(c) || phoneLens(c), subj = doc.people.find(p => p.id === s.mainId)?.name || '';
    const move = s.anim && s.anim.keys?.length > 1 ? `${s.anim.keys.length} keys over ${s.anim.dur || 5}s` : 'Static';
    return [shotTag(s) || String(i + 1), s.setup || '', s.camId || 'A', s.name, s.code || '', subj, c.focus || '', lensWords(c, O) || CAT.optics[c.O]?.name || c.O, Math.round(focalOf(c, O)), (real ? 'f/' : 'T') + dofStop(c, O), B ? B.name : '', B && !B.phone ? e.iso : '', B && !B.phone ? `${e.angle}° at ${e.fps} fps (${shutterLabel(e)})` : '', B && e.nd ? e.nd.toFixed(1) : '',
      (+c.pos[1]).toFixed(2), move, `${s.look.L} ${CAT.lighting[s.look.L]?.short || ''}`.trim(), CAT.color[s.look.C]?.short || s.look.C, CAT.aspect[s.look.A]?.short || s.look.A, s.note || ''].map(q).join(','); });
  return '\ufeff' + [head.map(q).join(','), ...rows].join('\r\n') + '\r\n'; }
function exportShotCSV() { if (!doc.shots.length) return toast('Save a shot first'); dl(`${fileBase('shotlist')}.csv`, new Blob([shotCSV()], { type: 'text/csv;charset=utf-8' })); toast(`Shot list: ${doc.shots.length} shots as CSV`); }
const shotTag = (s) => s.setup ? `${s.setup}${s.camId || 'A'}` : '';
const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
function renderShots() {
  const sel = new Set(covSel.length ? covSel : doc.people.slice(0, 2).map(p => p.name));
  $('#p-shots').innerHTML = `<div class="sec"><h2>Shot list <span class="code">${doc.shots.length} shots</span></h2>
    <div class="btns"><button class="pri" data-s="save">Save current shot</button></div>
    ${row('Action', `<input type="text" id="actNote" value="${esc(doc.cam.note || '')}" placeholder="What happens in this shot">`)}</div>
    <div class="sec"><h2>Coverage from this blocking</h2><div class="note">Pick one or two people. Lukuluku Stage places a master, a two-shot, both over-the-shoulders and both close-ups on your side of the 180° line (or six setups around one person).</div>
    <div class="btns" style="margin:6px 0">${doc.people.map(p => `<button data-cov="${esc(p.name)}" class="${sel.has(p.name) ? 'on' : ''}">${esc(p.name)}</button>`).join('')}</div>
    <button data-s="cov">Generate coverage</button></div>
    <div class="sec" id="shotList">${doc.shots.map((s, i) => `<div class="shot ${shotOn === s.id ? 'on' : ''}" data-id="${s.id}"><img alt="" src="${thumbs.get(s.id) || ''}"><div><b>${shotTag(s) ? `<span class="code">${shotTag(s)}</span> ` : `${i + 1}. `}${esc(s.name)}</b><small>${esc(specLine(s))}</small><input type="text" data-note="${s.id}" value="${esc(s.note || '')}" placeholder="Action / dialogue" style="min-height:28px;font-size:12px;margin-top:3px"><div class="act"><button data-go="${s.id}">Go</button><button data-upd="${s.id}" title="Replace with the current camera and look">Update</button><button data-up="${s.id}" aria-label="Move up">↑</button><button data-dn="${s.id}" aria-label="Move down">↓</button><button data-rm="${s.id}" aria-label="Delete">✕</button></div></div></div>`).join('') || '<div class="note">No shots yet. Frame something in Shot view and press Save shot, or generate coverage.</div>'}</div>
    <div class="sec"><h2>Export</h2><div class="btns"><button data-s="pdf" ${doc.shots.length ? '' : 'disabled'}>Storyboard PDF</button><button data-s="packAll" ${doc.shots.length ? '' : 'disabled'}>All shot packs (.zip)</button><button data-s="copyAll" ${doc.shots.length ? '' : 'disabled'}>Copy all prompts</button><button data-s="csv" ${doc.shots.length ? '' : 'disabled'}>Shot list CSV</button></div><div class="note" id="expNote"></div></div>`;
  for (const s of doc.shots) if (!thumbs.has(s.id)) thumb(s).then(u => { const im = document.querySelector(`.shot[data-id="${s.id}"] img`); if (im) im.src = u; });
}
let covSel = [], shotOn = null;
$('#p-shots').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const D = b.dataset;
  if (D.s === 'save') saveShot();
  if (D.s === 'csv') exportShotCSV();
  if (D.cov) { const cur = new Set(covSel.length ? covSel : doc.people.slice(0, 2).map(p => p.name)); cur.has(D.cov) ? cur.delete(D.cov) : cur.add(D.cov); covSel = [...cur].slice(-2); renderShots(); }
  if (D.s === 'cov') { const names = covSel.length ? covSel : doc.people.slice(0, 2).map(p => p.name); const list = coverage(engine, names); if (!list.length) return toast('Add a person first');
    const fp = engine.focusPerson(); const lock = doc.look.rigFrom ? {} : { rigFrom: engine.shotCam.position.toArray(), rigAt: fp?.name || names[0], rigTarget: [...doc.cam.target] };
    for (const c of list) doc.shots.push({ id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: c.name, cam: Object.assign(clone(doc.cam), c.cam, { note: doc.cam.note || '' }), look: Object.assign(clone(doc.look), { O: c.cam.O }, lock), note: doc.cam.note || '' });
    commit(); renderShots(); toast(`${list.length} setups added, lighting locked to the set`); }
  if (D.go) goShot(D.go);
  if (D.upd) { const s = doc.shots.find(x => x.id === D.upd); s.cam = clone(doc.cam); s.look = clone(doc.look); s.anim = doc.anim ? clone(doc.anim) : undefined; thumbs.delete(s.id); commit(); renderShots(); }
  if (D.up || D.dn) { const id = D.up || D.dn, i = doc.shots.findIndex(x => x.id === id), j = i + (D.up ? -1 : 1); if (j >= 0 && j < doc.shots.length) { [doc.shots[i], doc.shots[j]] = [doc.shots[j], doc.shots[i]]; commit(); renderShots(); } }
  if (D.rm) { doc.shots = doc.shots.filter(x => x.id !== D.rm); thumbs.delete(D.rm); commit(); renderShots(); }
  if (D.s === 'pdf') exportPDF(); if (D.s === 'packAll') exportAll(); if (D.s === 'copyAll') copyAll(); });
$('#p-shots').addEventListener('input', e => { const t = e.target; if (t.id === 'actNote') { doc.cam.note = t.value; save(); } if (t.dataset.note) { const s = doc.shots.find(x => x.id === t.dataset.note); if (s) { s.note = t.value; s.cam.note = t.value; save(); } } });
$('#p-shots').addEventListener('change', () => commit());
function goShot(id) { return serial(() => goShotNow(id)); }
async function goShotNow(id) { const s = doc.shots.find(x => x.id === id); if (!s) return; shotOn = id; if (s.camId && s.camId !== doc.camId && !doc.cams.some(c => c.id === s.camId)) doc.cams.push({ ...clone(s.cam), id: s.camId }); if (s.camId) switchCam(doc, s.camId); doc.cam = clone(s.cam); doc.cam.note = s.note || ''; doc.look = clone(s.look); if (s.anim) doc.anim = clone(s.anim); else delete doc.anim; tlT = 0; if (doc.anim) { applyAt(engine, 0, tlHooks); tlOpen(true); } else tlRender(); keepFraming.prev = doc.cam.O; syncOrbit(); await engine.applyLook(); setView('shot'); renderCam(); renderShots(); hudSoon(); }

/* ---------------- prompt + passes ---------------- */
let pStyle = 'image', pControl = false, lastPasses = null, sample = null, downloads = null;
function renderPrompt() {
  const txt = buildPrompt(engine, { style: pStyle, control: pControl, legend: lastPasses?.legendText });
  $('#p-prompt').innerHTML = `<div class="sec"><h2>Prompt for this shot</h2>
    ${row('For', `<select id="pStyle">${opt([['image', 'Image model (natural language)'], ['mj', 'Midjourney-style'], ['video', 'Video model'], ['json', 'Shot JSON (for agents)']], pStyle)}</select>`)}
    <label style="display:flex;gap:6px;align-items:center;font-size:13px;margin:4px 0 6px"><input type="checkbox" id="pCtl" ${pControl ? 'checked' : ''}> Mention the control images</label>
    <textarea id="pText" rows="12" aria-label="Prompt">${esc(txt)}</textarea>
    <div class="btns" style="margin-top:6px"><button class="pri" id="pCopy">Copy prompt</button><button id="pRefine" ${sample ? '' : 'hidden'}>Refine with Claude</button><button id="pRefresh">Rebuild</button></div><div class="note" id="pNote">Built from the scene: framing, angle, who is where, facing and eyelines, the set and the full look.</div></div>
    <div class="sec"><h2>Control passes</h2><div class="note">The beauty frame plus a depth map, OpenPose skeletons and an ID mask, rendered from the shot camera. Depth- and pose-guided models use these to hold your blocking exactly.</div>
    <div class="btns" style="margin-top:6px"><button id="pPasses">Render passes</button><button id="pPack" ${canSave() ? '' : 'hidden'}>Download shot pack (.zip)</button></div><div id="passView"></div></div>
    <div class="sec"><h2>Plot sheet</h2><div class="note">A top-down plan of the set, camera, cast and lights, with the frame and a gear list. Name real units on each light (Light › Unit) and they appear by name.</div>
    <div class="btns" style="margin-top:6px"><button data-plot="pdf" class="pri">Plot sheet PDF</button><button data-plot="png">Plan PNG</button><button data-plot="view">Open Plan view</button></div></div>`;
  if (lastPasses) showPasses(lastPasses);
}
$('#p-prompt').addEventListener('click', e => { const b = e.target.closest('[data-plot]'); if (!b) return; if (b.dataset.plot === 'pdf') exportPlotSheet(b); if (b.dataset.plot === 'png') exportPlanPNG(); if (b.dataset.plot === 'view') setView('plan'); });
$('#p-prompt').addEventListener('change', e => { if (e.target.id === 'pStyle') { pStyle = e.target.value; renderPrompt(); } if (e.target.id === 'pCtl') { pControl = e.target.checked; renderPrompt(); } });
$('#p-prompt').addEventListener('click', async e => { const id = e.target.id;
  if (id === 'pCopy') copy($('#pText').value);
  if (id === 'pRefresh') renderPrompt();
  if (id === 'pPasses') renderPasses();
  if (id === 'pPack') { const p = lastPasses || await renderPasses(); savePack([await packFiles('shot', p)]); }
  if (id === 'pRefine') refine(); });
async function copy(t) { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch (_) { const ta = document.createElement('textarea'); ta.value = t; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (__) { } ta.remove(); toast(ok ? 'Copied' : 'Select the text and copy it'); } }
function exportSize() { const ar = parseFloat(doc.look.A); return ar >= 1 ? [1920, Math.round(1920 / ar / 2) * 2] : [Math.round(1920 * ar / 2) * 2, 1920]; }
async function renderPasses() {
  const [W, H] = exportSize(); toast('Rendering passes…'); await new Promise(r => setTimeout(r, 30));
  const beauty = engine.beauty(W, H), depth = engine.depth(W, H), mask = engine.mask(W, H), pose = engine.poseMap(W, H);
  const legendText = mask.legend.filter(l => l.kind === 'person').map(l => `${colourWord(l.color)} = ${l.name}`).join(', ');
  lastPasses = { W, H, beauty, depth, mask: mask.canvas, legend: mask.legend, pose: pose.canvas, keypoints: pose.keypoints, legendText };
  if ($('#passView')) showPasses(lastPasses); return lastPasses;
}
const colourWord = hex => ({ '#ff2d2d': 'red', '#2d7bff': 'blue', '#2dff6a': 'green', '#ffd22d': 'yellow', '#ff2dd8': 'magenta', '#2dfff0': 'cyan', '#ff8a2d': 'orange', '#9a2dff': 'purple', '#b8ff2d': 'lime', '#2dffb0': 'mint' }[hex] || hex);
function showPasses(p) {
  const fig = (cv, cap, key) => `<figure><img src="${cv.toDataURL('image/jpeg', .85)}" alt="${cap}"><figcaption>${cap} ${canSave() ? `<button data-dl="${key}" style="min-height:24px;padding:1px 6px;font-size:11px">PNG</button>` : ''}</figcaption></figure>`;
  $('#passView').innerHTML = `<div class="passes">${fig(p.beauty, 'Beauty', 'beauty')}${fig(p.depth, 'Depth', 'depth')}${fig(p.pose, 'Pose (OpenPose)', 'pose')}${fig(p.mask, 'ID mask', 'mask')}</div><div class="legend">${p.legend.map(l => `<span><i style="background:${l.color}"></i>${esc(l.name)}</span>`).join('')}</div>`;
}
$('#p-prompt').addEventListener('click', async e => { const k = e.target.dataset.dl; if (!k || !lastPasses) return; const blob = await canvasBlob(lastPasses[k]); dl(`${fileBase()}_${k}.png`, blob); });
const fileBase = (n) => `lukuluku_${(n || doc.preset)}_${[doc.look.L, doc.cam.O, doc.look.C].join('_')}`.replace(/[^\w.-]+/g, '_');
async function dl(name, data) { if (!downloads) return saveLocal(name, data); try { await downloads.save({ filename: name, data }); toast('Saved'); } catch (e) { toast(e.code === 'declined' ? 'Not saved' : 'Could not save: ' + (e.message || e.code)); } }
/* outside claude.ai (the Lukuluku web app and Android build): the same save path the look lab uses */
async function saveLocal(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: name.endsWith('.json') ? 'application/json' : 'application/octet-stream' });
  try { const C = window.Capacitor; if (C && C.isNativePlatform?.() && typeof C.nativePromise === 'function') {
      const b64 = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
      const w = await C.nativePromise('Filesystem', 'writeFile', { path: name, data: b64, directory: 'CACHE' });
      try { await C.nativePromise('Share', 'share', { title: name, files: [w.uri], dialogTitle: 'Save or send ' + name }); } catch (e) { if (!/cancel/i.test(e.message || '')) throw e; } return; }
    const f = new File([blob], name, { type: blob.type }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const el = document.createElement('a'); el.download = name; el.href = URL.createObjectURL(blob); document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(el.href), 5000); toast('Saved'); }
  catch (e) { toast('Could not save: ' + (e.message || e)); } }
async function packFiles(folder, p) {
  const prompts = ['image', 'mj', 'video'].map(s => `## ${({ image: 'Image model', mj: 'Midjourney-style', video: 'Video model' })[s]}\n\n${buildPrompt(engine, { style: s, control: true, legend: p.legendText })}\n`).join('\n');
  const js = shotJSON(engine); js.control = { size: [p.W, p.H], legend: p.legend, openpose: p.keypoints.map(k => ({ name: k.name, keypoints_xyc: k.pts.flat().map(v => Math.round(v * 10) / 10) })) };
  return [{ name: `${folder}/beauty.png`, data: p.beauty }, { name: `${folder}/depth.png`, data: p.depth }, { name: `${folder}/pose_openpose.png`, data: p.pose }, { name: `${folder}/id_mask.png`, data: p.mask },
    { name: `${folder}/prompts.md`, data: `# ${folder}\n\n${doc.cam.note ? 'Action: ' + doc.cam.note + '\n\n' : ''}${prompts}` }, { name: `${folder}/shot.json`, data: JSON.stringify(js, null, 2) }];
}
async function savePack(groups, name) { const files = groups.flat(); toast('Packing…'); const z = await zip(files); dl(name || `${fileBase()}_shot.zip`, z); }
function withShot(s, fn) { return serial(() => withShotNow(s, fn)); }
async function withShotNow(s, fn) { const keep = { cam: clone(doc.cam), look: clone(doc.look) }; doc.cam = clone(s.cam); doc.cam.note = s.note || ''; doc.look = clone(s.look); await engine.applyLook(); const r = await fn(); doc.cam = keep.cam; doc.look = keep.look; await engine.applyLook(); syncOrbit(); return r; }
async function exportAll() { const groups = []; let i = 1; for (const s of doc.shots) { $('#expNote').textContent = `Rendering shot ${i} of ${doc.shots.length}…`; const g = await withShot(s, async () => packFiles(`${String(i).padStart(2, '0')}_${s.name.replace(/[^\w-]+/g, '_').slice(0, 40)}`, await renderPasses())); groups.push(g); i++; }
  $('#expNote').textContent = ''; groups.push([{ name: 'project.json', data: JSON.stringify(doc, null, 2) }]); savePack(groups, `${fileBase('storyboard')}_shots.zip`); }
async function exportPDF() { const panels = []; let i = 1; for (const s of doc.shots) { $('#expNote').textContent = `Rendering panel ${i} of ${doc.shots.length}…`;
    const p = await withShot(s, async () => { const ar = parseFloat(doc.look.A); const W = 1200, H = Math.round(W / ar); const c = engine.beauty(W, H); return { img: c.toDataURL('image/jpeg', .86), ar, prompt: buildPrompt(engine, { style: 'image' }), spec: `${analyse(engine).shotSize}, ${analyse(engine).angle} · ${specLine(s)}` }; });
    panels.push(Object.assign(p, { n: i, title: s.name, note: s.note })); i++; }
  $('#expNote').textContent = 'Building PDF…';
  try { const blob = await storyboardPDF(`${PRESETS[doc.preset]?.label || 'Storyboard'}`, panels); $('#expNote').textContent = ''; dl(`${fileBase('storyboard')}.pdf`, blob); } catch (e) { $('#expNote').textContent = e.message; } }
async function copyAll() { const out = []; let i = 1; for (const s of doc.shots) { out.push(await withShot(s, async () => `${i}. ${s.name}${s.note ? ' — ' + s.note : ''}\n${buildPrompt(engine, { style: pStyle })}`)); i++; } copy(out.join('\n\n')); }
async function refine() {
  if (!sample) return; const note = $('#pNote'); note.textContent = 'Asking Claude…';
  const [W, H] = [960, Math.round(960 / parseFloat(doc.look.A))]; const grab = await canvasBlob(engine.beauty(W, H), 'image/jpeg', .85);
  const target = { image: 'a text-to-image model', mj: 'Midjourney', video: 'a text-to-video model', json: 'a text-to-image model' }[pStyle];
  const instr = `You write production prompts for ${target}. Below is a structured description of one storyboard shot from a 3D blocking tool, and the attached image is a stylised render of that exact blocking (mannequin-like figures, not final faces). Write ONE prompt that will produce a photorealistic frame with the same composition: same shot size and camera angle, every person in the same place in frame, with the same pose, facing and eyeline, the same set, light direction and colour, and the look described. Keep each person's age, heritage, skin tone, hair and costume exactly as described; describe real people, not mannequins. Do not invent people or props that are not listed. ${pStyle === 'mj' ? 'Use comma-separated Midjourney style and end with the --ar and --style raw flags given.' : pStyle === 'video' ? 'Write it as a short shot description with one line of motion.' : 'Write natural prose, under 170 words.'} Reply with the prompt only.\n\nSHOT JSON:\n${JSON.stringify(shotJSON(engine))}\n\nBASE PROMPT:\n${buildPrompt(engine, { style: pStyle === 'json' ? 'image' : pStyle })}`;
  try { const lim = await sample.limits?.(); const r = await sample(instr, { images: lim?.images ? [grab] : undefined, modelTier: 'default', onText: ({ text }) => { $('#pText').value = text; } }); $('#pText').value = r.text; note.textContent = 'Refined by Claude from the scene data and the frame.'; }
  catch (e) { note.textContent = e.code === 'not_granted' ? 'Claude access was not granted for this page.' : e.code === 'rate_limited' ? 'Too many requests; try again shortly.' : 'Claude could not refine this one.'; }
}

/* ---------------- tabs, hud, keys, projects ---------------- */
let lookPanel = null;
/* ---------------- Plan view: top-down plot, drag to move, plot sheet ---------------- */
function camInfo() { const c = engine.shotCam; engine.applyCam(); const hfov = 2 * Math.atan(Math.tan(c.fov * D2R / 2) * c.aspect) / D2R; return { pos: doc.cam.pos, target: doc.cam.target, hfov, id: doc.camId, lens: lensShort(), others: doc.cams.map(o => ({ id: o.id, pos: o.pos, target: o.target, hfov: fovOf(o, doc.look).h, lens: CAT.optics[o.O]?.short || '' })) }; }
const lensShort = () => CAT.optics[doc.cam.O]?.short || '';
/* location models: read walls, floors, openings and fittings from their meshes (world boxes), cached until the scene changes */
function locShapes() { if (planShapes) return planShapes; const out = []; let pending = false; const B = new THREE.Box3();
  for (const o of doc.objects) { if (!LOCATION_KIT[o.type]) continue; const g = engine.ents.get(o.id); if (!g) continue; g.updateMatrixWorld(true); let meshes = 0;
    g.traverse((m) => { if (!m.isMesh || m.userData.selBox) return; meshes++; B.setFromObject(m); const w = B.max.x - B.min.x, d = B.max.z - B.min.z, h = B.max.y - B.min.y;
      if (B.min.y > 2.2 || (w < .08 && d < .08) || w * d > 2500) return; const thin = Math.min(w, d) < .4;
      const box = (pad) => { const px = Math.max(0, pad - w) / 2, pz = Math.max(0, pad - d) / 2; return [[B.min.x - px, B.min.z - pz], [B.max.x + px, B.min.z - pz], [B.max.x + px, B.max.z + pz], [B.min.x - px, B.max.z + pz]]; };
      if (h < .15 && B.max.y < .2) out.push({ kind: 'floor', pts: box(0) });
      else if (thin && h >= 1.8) out.push({ kind: 'wall', pts: box(.12) });
      else if (thin && h >= .8 && Math.max(w, d) > .5) out.push({ kind: B.min.y > .3 ? 'window' : 'door', line: w > d ? [[B.min.x, (B.min.z + B.max.z) / 2], [B.max.x, (B.min.z + B.max.z) / 2]] : [[(B.min.x + B.max.x) / 2, B.min.z], [(B.min.x + B.max.x) / 2, B.max.z]] });
      else if (h >= .25) out.push({ kind: 'piece', pts: box(0) }); });
    if (meshes < 2) pending = true; }   // the model is still loading: try again next draw
  if (!pending) planShapes = out; return out; }
function renderPlan() { planDirty = false; const cv = $('#planCv'), r = cv.getBoundingClientRect(); if (!r.width) return; const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(r.width), H = Math.round(r.height);
  if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const cam = camInfo(), shapes = locShapes(); if (planUser) planView = planMake(planUser.s, planUser.ox, planUser.oz, W, H); else if (!planDrag || !planView || planView.W !== W || planView.H !== H) { const tb = $('#tools').offsetHeight + 16, f = planFit(planBounds(doc, cam, shapes), W, Math.max(120, H - tb), narrow() ? 28 : 56); planView = planMake(f.s, f.ox, f.oz, W, H); }  // keep the plan clear of the tool bar
  if (!planShapes) planDirty = true;
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawPlan(ctx, doc, { view: planView, cam, shapes, selected: engine.selected, lens: lensShort(), ...planOpts, trace: traceOpts(), font: getComputedStyle(document.body).fontFamily, mono: '"Google Sans Code", ui-monospace, monospace' }); if (planDrawOn) drawOverlay(ctx);
  $('#planLegend').innerHTML = doc.people.length ? '<b>Cast</b>' + doc.people.map((p, i) => `<span><i>${i + 1}</i>${esc(p.name)} · ${esc(CH.poseLabel(p))}</span>`).join('') : '<span>No cast yet</span>';
  $('#hudL').innerHTML = `<b>Plan</b> · 1 m grid · ${doc.people.length} cast · ${doc.objects.filter(o => isLight(o.type)).length} lights`; }
{ const cv = $('#planCv'); const pt = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { if (!planView) return; const [px, py] = pt(e); planPts.set(e.pointerId, [px, py]); cv.setPointerCapture(e.pointerId);
    if (planPts.size === 2) { planDrag = null; const [a, b] = [...planPts.values()]; planPan = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...planView } }; return; }
    if (planDrawOn && drawDown(px, py)) return;
    const id = planHit(doc, planView, px, py); if (!id) { planPan = { x: px, y: py, v: { ...planView }, moved: false }; return; } select(id, true); planDirty = true;
    const d = engine.find(id), [x, z] = planView.from(px, py), at = d.age ? [d.pos[0], d.pos[1]] : [d.pos[0], d.pos[2]]; planDrag = { id, off: [at[0] - x, at[1] - z], moved: false }; });
  cv.addEventListener('pointermove', e => { if (planPts.has(e.pointerId)) planPts.set(e.pointerId, pt(e)); if (planDrawOn && !planPan && planView) { const [mx, my] = pt(e); if (drawMove(mx, my)) return; }
    if (planPan) { const P = planPan; if (P.pinch && planPts.size === 2) { const [a, b] = [...planPts.values()], f = Math.hypot(a[0] - b[0], a[1] - b[1]) / P.pinch, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = Math.min(400, Math.max(2, P.v.s * f)), k = s / P.v.s;
        planUser = { s, ox: m[0] - (P.mid[0] - P.v.ox) * k, oz: m[1] - (P.mid[1] - P.v.oz) * k }; planDirty = true; }
      else if (!P.pinch) { const [px, py] = pt(e); if (Math.hypot(px - P.x, py - P.y) > 4) P.moved = true; if (P.moved) { planUser = { s: P.v.s, ox: P.v.ox + px - P.x, oz: P.v.oz + py - P.y }; planDirty = true; } } return; }
    if (!planDrag) return; const [px, py] = pt(e), [x, z] = planView.from(px, py), d = engine.find(planDrag.id), g = engine.ents.get(planDrag.id); if (!d) return;
    const nx = +(x + planDrag.off[0]).toFixed(3), nz = +(z + planDrag.off[1]).toFixed(3); if (d.age) d.pos = [nx, nz]; else { d.pos[0] = nx; d.pos[2] = nz; } if (g) { g.position.x = nx; g.position.z = nz; } planDrag.moved = true; planDirty = true; });
  const end = (e) => { planPts.delete(e.pointerId); if (planDrawOn && drawUp()) return; if (planPan) { if (!planPan.moved && !planPan.pinch) select(null, true); if (planPts.size < 2) planPan = null; planDirty = true; return; } if (!planDrag) return; const d = engine.find(planDrag.id); if (planDrag.moved && d) { engine.applyLook(); commit(`Moved ${d.age ? d.name : (d.label || KIT[d.type].label)} in plan`); renderInspector(); hudSoon(); } planDrag = null; planDirty = true; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { if (!planView) return; e.preventDefault(); const [px, py] = pt(e), v = planView, s = Math.min(400, Math.max(2, v.s * Math.exp(-e.deltaY * .0015))), k = s / v.s; planUser = { s, ox: px - (px - v.ox) * k, oz: py - (py - v.oz) * k }; planDirty = true; renderTools(); }, { passive: false }); }
async function exportPlanPNG() { const cv = document.createElement('canvas'); cv.width = 2400; cv.height = 1600; const cam = camInfo();
  const shapes = locShapes(); drawPlan(cv.getContext('2d'), doc, { view: planFit(planBounds(doc, cam, shapes), 2400, 1600, 120), cam, shapes, theme: 'light', lens: lensShort(), names: true, ...planOpts, labels: true });
  dl(`${fileBase('plan')}.png`, await canvasBlob(cv)); }
async function exportPlotSheet(btn) { if (btn) btn.disabled = true; try { const cam = camInfo(), A = analyse(engine), ar = parseFloat(doc.look.A) || 1.78, W = 1280, H = Math.round(W / ar);
    const frame = engine.beauty(W, H).toDataURL('image/jpeg', .85);
    const castLines = doc.people.map((p, i) => `${i + 1}  ${p.name}: ${CH.poseLabel(p)}${p.note ? ' · ' + p.note : ''}`);
    const shotLine = `${cap(A.shotSize)} · ${A.angle} · ${CAT.optics[doc.cam.O]?.name || ''}${A.focus ? ' · focus ' + A.focus : ''}`;
    const blob = await plotSheetPDF({ title: PRESETS[doc.preset]?.label || 'Plot sheet', doc, cam, shapes: locShapes(), lens: lensShort(), shotLine, frame, frameAr: ar, castLines });
    dl(`${fileBase('plot')}.pdf`, blob); } catch (e) { toast('Could not build the plot sheet: ' + (e.message || e)); } finally { if (btn) btn.disabled = false; planDirty = true; } }

/* ---------------- modes: Set, Cast, Light, Camera, Look, Prompt (shooting order) ---------------- */
const PANE = { set: 'insp', cast: 'insp', light: 'insp', camera: 'cam', look: 'grade', prompt: 'prompt' };
function kindOf(id) { const d = id && engine.find(id); if (!d) return null; return d.age ? 'cast' : isLight(d.type) ? 'light' : 'set'; }
function setMode(m) { if (!PANE[m]) m = 'set'; mode = m; helpOpen = false; document.body.dataset.mode = m;
  $$('#modes button').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  const pane = PANE[m]; $$('#right .pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + pane)); $('#helpHead').hidden = true;
  $('#p-shots').classList.toggle('on', m === 'camera' || m === 'prompt'); $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === pane));
  if (pane === 'insp') { const k = kindOf(engine.selected); if (k && k !== m) { if (pose.on) poseEditStop(); engine.select(null); attachGizmo(); renderLists(); } renderInspector(); }
  if (m === 'look' && lookPanel) lookPanel.sync(); if (m === 'camera') renderCam(); if (m === 'prompt') renderPrompt(); if (m === 'camera' || m === 'prompt') renderShots();
  try { localStorage.setItem('lukuluku-mode', m); } catch (_) { } }
function showTab(t) {
  if (t === 'help') { helpOpen = true; $$('#right .pane').forEach(p => p.classList.toggle('on', p.id === 'p-help')); $('#helpHead').hidden = false; if (narrow()) $('#right').scrollIntoView({ block: 'start' }); return; }
  if (t === 'insp') { const k = kindOf(engine.selected); return setMode(k || (PANE[mode] === 'insp' ? mode : 'set')); }
  setMode({ cam: 'camera', shots: 'camera', grade: 'look', prompt: 'prompt' }[t] || 'set'); }
$$('.tabs button').forEach(b => b.onclick = () => showTab(b.dataset.t));
$('#modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
$('#exportBtn').onclick = () => setMode('prompt');
$('#helpClose').onclick = () => setMode(mode);
{ const mq = matchMedia('(max-width:1000px)'); const place = () => { const seg = $('#viewSeg'); if (mq.matches) $('#vp').appendChild(seg); else $('#viewHome').after(seg); }; mq.addEventListener('change', place); place(); }
let hudT; function hudSoon() { clearTimeout(hudT); hudT = setTimeout(hud, 200); }
function hud() { if (!doc) return; planDirty = true; const A = analyse(engine); updateChecks(A); $('#hudL').innerHTML = `<b>${esc(cap(A.shotSize))}</b> · ${esc(A.angle)} · ${esc(CAT.optics[doc.cam.O].short)} ${A.focus ? '· focus ' + esc(A.focus) : ''}`; if ($('#p-prompt').classList.contains('on') && document.activeElement?.id !== 'pText') { const t = $('#pText'); if (t) t.value = buildPrompt(engine, { style: pStyle, control: pControl, legend: lastPasses?.legendText }); } }
/* ---------------- Checks: 180° line, 30° rule, coverage, gear in frame, colour temperature (checks.js) ---------------- */
let lastChecks = [];
function updateChecks(A) { try { lastChecks = runChecks({ doc, engine, analysis: A, focusId: engine.focusPerson()?.id }); } catch (e) { console.warn('checks', e); lastChecks = []; }
  const nP = lastChecks.filter(c => c.level === 'problem').length, nN = lastChecks.length - nP;
  const b = document.querySelector('#modes [data-mode="camera"]'); if (b) { let dot = b.querySelector('.cbadge'); if (!dot) { dot = document.createElement('i'); dot.className = 'cbadge'; b.appendChild(dot); } dot.textContent = nP || ''; dot.hidden = !nP; b.title = nP ? `Camera: ${nP} check${nP > 1 ? 's' : ''} to look at` : 'Camera: framing, lens, named shots and the shot list'; }
  const st = $('#stChecks'); if (st) { st.innerHTML = nP ? `<b class="warn">${nP} problem${nP > 1 ? 's' : ''}</b>` : nN ? `${nN} note${nN > 1 ? 's' : ''}` : 'Checks clear'; }
  const sec = $('#checksSec'); if (sec) sec.outerHTML = checksHTML(); }
function checksHTML() { const nP = lastChecks.filter(c => c.level === 'problem').length;
  return `<div class="sec" id="checksSec"><h2>Checks <span class="code">${lastChecks.length ? (nP ? nP + ' problem' + (nP > 1 ? 's' : '') + ' · ' : '') + (lastChecks.length - nP) + ' note' + (lastChecks.length - nP === 1 ? '' : 's') : 'all clear'}</span></h2>
    <div class="note">Against the 180° and 30° rules, coverage, gear in frame and colour temperature, across your cameras and saved shots.</div>
    ${lastChecks.map((c, i) => `<div class="chk ${c.level}"><span class="chl">${c.level === 'problem' ? 'Problem' : 'Note'}</span><b>${esc(c.title)}</b><p>${esc(c.body)}</p>${c.act ? `<button data-chk="${i}">${c.act.kind === 'shot' ? 'Go to the shot' : c.act.kind === 'cam' ? `Go to camera ${esc(c.act.id)}` : 'Select it'}</button>` : ''}</div>`).join('')}</div>`; }
$('#stChecks').onclick = () => setMode('camera');
$('#p-cam').addEventListener('click', e => { const b = e.target.closest('[data-chk]'); if (!b) return; const c = lastChecks[+b.dataset.chk]; if (!c || !c.act) return;
  if (c.act.kind === 'shot') goShotNow(c.act.id); else if (c.act.kind === 'cam') { if (switchCam(doc, c.act.id)) camSwitched(`Camera ${doc.camId} is live`); } else select(c.act.id, true); });
function placeThirds() { const th = $('#thirds'), vp = engine.vp; if (!vp) return; const r = cv.getBoundingClientRect(), k = r.width / cv.width;
  th.style.left = vp.x * k + 'px'; th.style.width = vp.w * k + 'px'; th.style.top = (cv.height - vp.y - vp.h) * k + 'px'; th.style.height = vp.h * k + 'px';
  const [a, b, c, d] = th.children; a.style.cssText = 'left:33.33%;top:0;bottom:0;width:1px'; b.style.cssText = 'left:66.66%;top:0;bottom:0;width:1px'; c.style.cssText = 'top:33.33%;left:0;right:0;height:1px'; d.style.cssText = 'top:66.66%;left:0;right:0;height:1px'; }
addEventListener('keydown', e => { const ae = document.activeElement, tag = ae?.tagName, k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
  if (planOn && planDrawOn && k === 'escape' && tag !== 'INPUT') { if (drawSt.chain || drawSt.rect || drawSt.scale) { drawSt.chain = null; drawSt.rect = null; drawSt.scale = null; planDirty = true; renderTools(); vhint(); } else { planDrawOn = false; drawTool = null; drawReset(); } e.preventDefault(); return; }
  const typing = tag === 'TEXTAREA' || ae?.isContentEditable || (tag === 'INPUT' && !/^(range|checkbox|radio|button|color)$/.test(ae.type));
  if (typing) return;   // text fields keep their own keys; sliders, ticks and menus still get Ctrl+Z / Ctrl+Y
  if ((tag === 'SELECT' || tag === 'INPUT') && !mod && k !== 'escape') return;
  if (mod && (k === 'z' || k === 'y') && (tag === 'SELECT' || tag === 'INPUT')) ae.blur();
  if (!$('#keys').hidden) { if (k === 'escape' || e.key === '?') { $('#keys').hidden = true; e.preventDefault(); } return; }
  if (mod && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; } if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'h') { e.preventDefault(); toggleHist(); return; }
  if (mod && k === 'd') { e.preventDefault(); duplicate(); return; }
  if (mod || e.altKey) return;
  if (e.key === '?') { e.preventDefault(); $('#keys').hidden = false; $('#keysClose').focus(); return; }
  if (k === 'v') setView(planOn || engine.view === 'stage' ? 'shot' : 'stage');
  if (tlIsOpen && k === ' ') { e.preventDefault(); tlPlay(); return; } if (tlIsOpen && k === 'k') { $('#tlKey').click(); return; }
  if (/^[1-7]$/.test(k)) { quickFrame(Object.keys(FRAMES)[+k - 1]); return; }
  if (k === '[' || k === ']') { const ps = doc.people; if (!ps.length) return; const i = ps.findIndex(p => p.id === engine.selected); const n = i < 0 ? 0 : (i + (k === ']' ? 1 : -1) + ps.length) % ps.length; select(ps[n].id); return; }
  const d = engine.find(engine.selected);
  if (k === 'p' && d?.age) { pose.on ? poseEditStop() : poseEditStart(d.id); return; }
  if (k === 'r' && e.shiftKey && d?.age) { if (d.poseEdit) { delete d.poseEdit; engine.rebuild(d.id); if (pose.on) { pose.stop(); poseEditStart(d.id, true); } commit(d.name + ' pose reset'); renderInspector(); toast('Pose reset to the preset'); } return; }
  if (engine.view === 'stage' && !pose.on) { if (k === 'm' || k === 'g') { tc.setMode('translate'); attachGizmo(); renderTools(); } if (k === 'r') { tc.setMode('rotate'); attachGizmo(); renderTools(); } if (k === 's') { tc.setMode('scale'); attachGizmo(); renderTools(); }
    if (k === 'f' && engine.selected) { const b = new THREE.Box3().setFromObject(engine.ents.get(engine.selected)); orbitEdit.target.copy(b.getCenter(new THREE.Vector3())); orbitEdit.update(); } }
  if (k === 'delete' || k === 'backspace') del();
  if (k === 'escape') { if (!$('#histPop').hidden) toggleHist(false); else if (pose.on) poseEditStop(); else select(null); } });
function quickFrame(size) { const b = document.querySelector(`[data-qf="${size}"]`); if (b) { b.click(); return; }
  const d = engine.find(engine.selected), who = d?.age ? [d.name] : doc.cam.focus ? [doc.cam.focus] : doc.people.slice(0, 1).map(p => p.name); if (!who.length) return;
  const r = frameCam(engine, who, size, doc.cam.O, 0, 0); if (r) { Object.assign(doc.cam, r, { focus: who[0] }); doc.cam.roll = 0; syncOrbit(); engine.applyLook(); renderAll(); commit('Framed ' + size); hudSoon(); } }
function toggleHist(on) { const p = $('#histPop'); on = on ?? p.hidden; p.hidden = !on; $('#histBtn').setAttribute('aria-expanded', on); if (on) renderHist(); }
$('#histBtn').onclick = (e) => { e.stopPropagation(); toggleHist(); };
$('#histPop').onclick = (e) => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.undo) undo(+b.dataset.undo); else if (b.dataset.redo) redo(+b.dataset.redo); };
addEventListener('click', () => { if (!$('#histPop').hidden) toggleHist(false); });
$('#keysBtn').onclick = () => { $('#keys').hidden = false; $('#keysClose').focus(); }; $('#keysClose').onclick = () => { $('#keys').hidden = true; };
$('#keys').onclick = (e) => { if (e.target.id === 'keys') $('#keys').hidden = true; };
$('#resetScene').onclick = () => { const k = PRESETS[doc.preset] ? doc.preset : 'empty'; setDoc(newDoc(k), true); thumbs.clear(); setView.inited = 0; commit('Reset scene'); toast('Scene reset to "' + PRESETS[k].label + '" · Ctrl+Z brings your version back'); };
$('#undo').onclick = () => undo(); $('#redo').onclick = () => redo();
$('#quality').onchange = e => { engine.quality = +e.target.value; };
/* realistic people: one switch for the whole project; the blocking figure shows at once and the body replaces it when its parts arrive */
function realBtns() { const on = doc.realPeople !== false; $('#pReal').classList.toggle('on', on); $('#pBlock').classList.toggle('on', !on); }
function setReal(on) { doc.realPeople = on; realBtns(); for (const p of doc.people) engine.rebuild(p.id); commit(); }
$('#pReal').onclick = () => setReal(true); $('#pBlock').onclick = () => setReal(false);
engine.onReal = (n) => { const el = $('#realLoad'); el.style.display = n > 0 ? '' : 'none'; el.textContent = n > 0 ? `building ${n} ${n === 1 ? 'person' : 'people'}…` : ''; };
$('#realAll').onclick = async () => { const b = $('#realAll'); b.disabled = true;
  try { const n = await prefetchAll((d, t) => { b.textContent = `Saving realistic people… ${Math.round(d / t * 100)}%`; }); b.textContent = `All ${n} files kept for offline use`; } catch (e) { b.textContent = 'Could not download now; try again when online'; b.disabled = false; } };
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 2500));
{ const c = navigator.connection; if (!(c && (c.saveData || /2g|3g/.test(c.effectiveType || '') || c.type === 'cellular'))) idle(() => prefetchAll().catch(() => { }), { timeout: 8000 }); }
$('#preset').innerHTML = Object.entries(PRESETS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('');
$('#preset').onchange = e => { const k = e.target.value; setDoc(newDoc(k), true); thumbs.clear(); setView.inited = 0; commit('Scene: ' + PRESETS[k].label); toast(PRESETS[k].label + ' · Ctrl+Z goes back to the last scene'); };
function confirmSwap() { return true; }
$('#saveProj').onclick = () => dl(`${fileBase('project')}.json`, JSON.stringify(doc, null, 2));
$('#openProj').onclick = () => $('#openFile').click();
$('#openFile').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const d = JSON.parse(await f.text());
  if (d && d['lukuluku-backup'] && d.localStorage) { if (!confirm('Restore this Lukuluku backup? It replaces the projects, My poses and settings on this device.')) { e.target.value = ''; return; } for (const k in d.localStorage) { try { localStorage.setItem(k, d.localStorage[k]); } catch (_) { } } toast('Backup restored'); setTimeout(() => location.reload(), 700); e.target.value = ''; return; }
  if (!d.people || !d.objects || !d.cam) throw 0; PID = 1 + Math.max(0, ...d.people.map(p => +String(p.id).slice(1) || 0)); thumbs.clear(); setDoc(d); toast('Project opened'); } catch (_) { toast('That file is not a Lukuluku Stage project'); } e.target.value = ''; };
const canSave = () => !!downloads || !window.claude;

function renderAll() { $('#preset').value = doc.preset; renderLists(); renderInspector(); renderCam(); if ($('#p-shots').classList.contains('on')) renderShots(); if ($('#p-prompt').classList.contains('on')) renderPrompt(); renderTools(); hudSoon(); }

/* ---------------- boot ---------------- */
let hadSaved = false; let start = null; try { const s = localStorage.getItem(LS); if (s) { const d = JSON.parse(s); if (d && d.v === 1 && d.people) { start = d; hadSaved = true; } } } catch (_) { }
if (start) PID = 1 + Math.max(0, ...start.people.map(p => +String(p.id).slice(1) || 0));
const hashPreset = location.hash.slice(1); if (PRESETS[hashPreset]) start = newDoc(hashPreset);
// Opened from Torific with a shot to frame: a fresh scene set up from the shot. The scene saved on this device is kept aside, and "Back to my scene" restores it.
const TOR = readTorific();
const TOR_KEEP = LS + '.before-torific';
if (TOR) {
  try { const mine = localStorage.getItem(LS); if (mine && !localStorage.getItem(TOR_KEEP)) localStorage.setItem(TOR_KEEP, mine); } catch (_) { }
  const d = newDoc(presetFor(TOR, PRESETS)); const sky = skyFor(TOR); if (sky) d.env.sky = sky;
  const O = lensFor(TOR, OPTICS); if (O) d.cam.O = O;
  // Give the set's people the scene's cast names: a name already on set keeps its person; the others take the remaining people in order.
  const renamed = {}; const cast = [...new Set((TOR.cast || []).map(n => String(n).slice(0, 40)).filter(Boolean))].slice(0, d.people.length);
  const taken = new Set(cast.filter(n => d.people.some(p => p.name === n)));
  const free = d.people.filter(p => !taken.has(p.name));
  cast.filter(n => !taken.has(n)).forEach((n, i) => { const p = free[i]; if (p) { renamed[p.name] = n; p.name = n; } });
  // Frame Torific's shot, not the set's own opening shot: setDoc frames it as the scene loads (the cast in the scene, the shot's size, lens and angle)
  const names = subjectsFor(TOR, d.people.map(p => p.name));
  d.cam.frameSpec = { frame: names, size: sizeFor(TOR), O: d.cam.O, az: 0, el: elevationFor(TOR) }; d.cam.focus = names[0] || null; d.cam.roll = rollFor(TOR);
  d.cam.note = [TOR.shot.number, TOR.shot.description].filter(Boolean).join(': ');
  d.setDesc = [TOR.scene?.slugline, TOR.scene?.synopsis].filter(Boolean).join('. ');
  start = d;
}
setDoc(start || newDoc('parlour'));
if (TOR) setTimeout(() => {
  torificBar(TOR, async () => {
    const ar = parseFloat(doc.look.A); const W = 1280, H = Math.round(W / ar);
    const url = engine.beauty(W, H).toDataURL('image/jpeg', .86);
    const A0 = analyse(engine), Oc = OPTICS[doc.cam.O] || OPTICS.O1, caption = ['Lukuluku Stage', `${A0.shotSize}, ${A0.angle}`, lensWords(doc.cam, Oc) || CAT.optics[doc.cam.O]?.name, bodyOf(doc.cam)?.name].filter(Boolean).join(' · ');
    if (postToTorific(TOR, url, caption)) { toast('Sent to Torific. It is on the shot as a storyboard frame.'); return; }
    dl(`torific_shot_${TOR.shot.number}.jpg`, await (await fetch(url)).blob()); toast('Saved. In Torific, open the shot and add it with Upload.');
  }, () => { try { const k = localStorage.getItem(TOR_KEEP); if (!k) return; setDoc(JSON.parse(k)); localStorage.removeItem(TOR_KEEP); history.replaceState(null, '', location.pathname); commit('Back to my scene'); toast('Your own scene is back'); document.getElementById('torificBar')?.remove(); } catch (_) { toast('Could not restore your scene'); } });
  toast(`Framing Torific shot ${TOR.shot.number}. Adjust anything, then send the frame.`);
}, 900);
let last = performance.now(), acc = 0, frames = 0, slow = 0;
function frame(now) { requestAnimationFrame(frame); if (planOn) { if (planDirty) renderPlan(); } else { pose.place(); engine.render(now / 1000); } frames++; acc += now - last; last = now;
  if (acc > 800) { const ms = acc / frames; $('#hudR').textContent = `${ms.toFixed(0)} ms · ${engine.vp ? engine.vp.w + '×' + engine.vp.h : ''}`; if (!FIXEDQ && ms > 60 && engine.quality > .45 && ++slow > 3) { engine.quality = engine.quality > .7 ? .66 : .45; $('#quality').value = String(engine.quality); slow = 0; toast('Dropped render quality to keep it smooth'); } acc = frames = 0; placeThirds(); } }
requestAnimationFrame(frame);
addEventListener('resize', () => { placeThirds(); planDirty = true; });
$('#backLab2').hidden = !window.LUKULUKU_REPO;
if (window.LUKULUKU_REPO) {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) navigator.serviceWorker.register('../sw.js', { scope: '../' }).then(r => r.addEventListener('updatefound', () => { const n = r.installing; n && n.addEventListener('statechange', () => { if (n.state === 'installed' && navigator.serviceWorker.controller) toast('Update ready: reopen Lukuluku to use it'); }); })).catch(() => { }); }
(async () => { if (!window.claude?.use) return; downloads = await window.claude.use('downloads'); sample = await window.claude.use('sample'); $('#saveProj').hidden = !canSave(); renderAll(); })();
lookPanel = initLookPanel({ el: $('#p-grade'), vp: $('#cv').parentElement, engine, getDoc: () => doc, commit, toast });

/* ---------------- project menu, folding sections, first-run tour ---------------- */
function togglePop(id, btn, on) { const p = $(id); on = on ?? p.hidden; p.hidden = !on; $(btn).setAttribute('aria-expanded', on); if (on) { p.style.left = ''; p.style.right = ''; const r = p.getBoundingClientRect(); if (r.left < 8) { p.style.left = '0'; p.style.right = 'auto'; } } }
$('#projBtn').onclick = (e) => { e.stopPropagation(); toggleHist(false); togglePop('#projPop', '#projBtn'); };
$('#projPop').addEventListener('click', (e) => { if (e.target.closest('button, a')) togglePop('#projPop', '#projBtn', false); });
addEventListener('click', (e) => { if (!$('#projPop').hidden && !e.target.closest('#projPop')) togglePop('#projPop', '#projBtn', false); });
const FOLDS = 'lukuluku-folds'; const folds = (() => { try { return JSON.parse(localStorage.getItem(FOLDS) || '{}'); } catch (_) { return {}; } })();
const secKey = (h) => (h.firstChild && h.firstChild.nodeType === 3 ? h.firstChild.textContent : h.textContent).trim().split('\n')[0];
function foldify() { for (const sec of document.querySelectorAll('#right .sec, #left .sec')) { const h = sec.querySelector(':scope > h2'); if (!h || sec.classList.contains('fold')) continue;
  sec.classList.add('fold'); const k = secKey(h), shut = folds[k] ?? !!sec.dataset.closed; if (shut) sec.classList.add('closed'); h.setAttribute('role', 'button'); h.tabIndex = 0; h.setAttribute('aria-expanded', !shut); } }
document.addEventListener('click', (e) => { const h = e.target.closest('.sec.fold > h2'); if (!h || e.target.closest('button, select, input, a, label')) return; const sec = h.parentElement; const c = sec.classList.toggle('closed'); h.setAttribute('aria-expanded', !c); folds[secKey(h)] = c; try { localStorage.setItem(FOLDS, JSON.stringify(folds)); } catch (_) { } });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.sec.fold > h2')) { e.preventDefault(); e.target.click(); } });
new MutationObserver(() => foldify()).observe(document.body, { childList: true, subtree: true }); foldify();

const TOUR = [
  ['#preset', 'Scenes', 'Start from a ready-made scene here. The Project menu resets it, saves it or opens a saved one.'],
  ['#vp', 'The picture', 'This is the shot camera. Drag to orbit, pinch or wheel to zoom. Tap a person or set piece to select it. V switches to the free stage view for moving things.'],
  ['#modes', 'Six modes', 'Work in shooting order: Set, Cast, Light, Camera, Look, Prompt. Each mode shows only its own list and settings.'],
  ['#right', 'Settings', 'Whatever you select shows here, in plain groups. Tap something in the picture or the list. Camera frames the shot (or press 1–7), Look colours it, Prompt exports it.'],
  ['#undo', 'Undo and History', 'Every change can be undone, and History names each step so you can jump back several at once.'],
  ['#projBtn', 'Help is everywhere', 'Hover any control (or long-press on a phone) for a hint; the ⓘ beside a setting opens its page in the manual. The manual is in this menu, and ? lists every shortcut.'],
];
function tour(i = 0) { let el = document.getElementById('tour'); if (!el) { el = document.createElement('div'); el.id = 'tour'; el.innerHTML = '<div class="ring"></div><div class="card" role="dialog" aria-live="polite"></div>'; document.body.appendChild(el); }
  if (i >= TOUR.length) { el.hidden = true; try { localStorage.setItem('lukuluku-tour', '1'); } catch (_) { } return; }
  const [sel, title, text] = TOUR[i], t = document.querySelector(sel); if (!t || !t.offsetParent) return tour(i + 1); t.scrollIntoView({ block: 'nearest' });
  el.hidden = false; const r = t.getBoundingClientRect(), ring = el.querySelector('.ring'), card = el.querySelector('.card'), pad = 6;
  Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: Math.min(r.height, innerHeight * .7) + pad * 2 + 'px' });
  card.innerHTML = `<b>${title}</b>${text}<div class="tb"><span>${i + 1} of ${TOUR.length}</span><span style="display:flex;gap:6px"><button data-t-skip>Skip</button><button class="pri" data-t-next>${i + 1 < TOUR.length ? 'Next' : 'Done'}</button></span></div>`;
  const cw = card.offsetWidth, ch = card.offsetHeight; let x = Math.min(Math.max(12, r.left), innerWidth - cw - 12), y = r.bottom + 14; if (y + ch > innerHeight - 12) y = Math.max(12, r.top - ch - 14); if (y < 12 || (y < r.bottom && y + ch > r.top)) { y = Math.max(12, innerHeight / 2 - ch / 2); x = Math.max(12, innerWidth / 2 - cw / 2); }
  card.style.left = x + 'px'; card.style.top = y + 'px';
  card.querySelector('[data-t-next]').onclick = () => tour(i + 1); card.querySelector('[data-t-skip]').onclick = () => tour(TOUR.length); card.querySelector('[data-t-next]').focus(); }
$('#tourBtn').onclick = () => setTimeout(() => tour(0), 50);
addEventListener('keydown', (e) => { const t = document.getElementById('tour'); if (t && !t.hidden && e.key === 'Escape') tour(TOUR.length); }, true);
/* first open: the start screen (a scene picker) instead of the tour; the tour is one click away on it */
try { if (!localStorage.getItem('lukuluku-start') && !FIXEDQ && !TOR && !PRESETS[hashPreset]) setTimeout(() => { showStart(true); try { localStorage.setItem('lukuluku-start', '1'); } catch (_) { } }, 700); } catch (_) { }


/* ---------------- moving shots: timeline ---------------- */
const tlHooks = { cam: () => { syncOrbit(); hudSoon(); }, relight: () => { engine.applyLook(); renderLists(); } };
function tlOpen(on) { tlIsOpen = on; $('#tl').hidden = !on; if (on && !doc.anim) { doc.anim = { dur: 5, keys: [] }; } tlRender(); }
function tlRender() { const A = doc.anim; $('#tl').hidden = !tlIsOpen; if (!tlIsOpen || !A) return;
  const r = $('#tlT'); r.max = A.dur; r.value = tlT; $('#tlDur').value = String(A.dur); $('#tlTime').textContent = `${tlT.toFixed(1)} / ${A.dur} s`;
  $('#tlKeys').innerHTML = A.keys.map(k => `<i style="left:${(k.t / A.dur) * 100}%" class="${Math.abs(k.t - tlT) < A.dur * .02 ? 'on' : ''}" title="Key at ${k.t.toFixed(1)} s"></i>`).join('');
  $('#tlPlay').textContent = tlPlaying ? '❚❚' : '▶'; $('#tlPlay').setAttribute('aria-label', tlPlaying ? 'Pause' : 'Play');
  $('#tlDel').disabled = !A.keys.some(k => Math.abs(k.t - tlT) < A.dur * .02); $('#tlRec').disabled = A.keys.length < 2; }
function tlSeek(t) { tlT = Math.max(0, Math.min(doc.anim.dur, t)); applyAt(engine, tlT, tlHooks); tlRender(); }
function tlPlay(from) { if (!doc.anim || doc.anim.keys.length < 2) { toast('Add at least two keys: set the scene, + Key, move the time, change things, + Key'); return Promise.resolve(); }
  if (tlPlaying) { tlPlaying = false; tlRender(); return Promise.resolve(); }
  tlPlaying = true; if (from != null) tlT = from; else if (tlT >= doc.anim.dur - .01) tlT = 0; const t0 = performance.now() - tlT * 1000;
  return new Promise(res => { const step = (now) => { if (!tlPlaying) return res(); tlSeek((now - t0) / 1000); if (tlT >= doc.anim.dur) { tlPlaying = false; tlRender(); return res(); } requestAnimationFrame(step); }; requestAnimationFrame(step); }); }
$('#tlPlay').onclick = () => tlPlay();
$('#tlT').oninput = (e) => { tlPlaying = false; tlSeek(+e.target.value); };
$('#tlDur').onchange = (e) => { const d = +e.target.value, A = doc.anim, k = d / A.dur; A.keys.forEach(x => x.t = +(x.t * k).toFixed(2)); A.dur = d; tlT *= k; commit('Shot length ' + d + ' s'); tlRender(); };
$('#tlKey').onclick = () => { addKey(doc, captureKey(engine, tlT)); commit(`Key at ${tlT.toFixed(1)} s`); tlRender(); toast(doc.anim.keys.length < 2 ? 'Key set. Move the time, change the camera or people, then + Key again' : `Key at ${tlT.toFixed(1)} s`); };
$('#tlDel').onclick = () => { const A = doc.anim; const i = A.keys.findIndex(k => Math.abs(k.t - tlT) < A.dur * .02); if (i >= 0) { A.keys.splice(i, 1); commit('Key removed'); tlRender(); } };
$('#tlClose').onclick = () => { tlPlaying = false; tlOpen(false); };
$('#tlRec').onclick = async () => { if (!doc.anim || doc.anim.keys.length < 2) return; setView('shot'); toast('Recording the animatic…');
  try { const blob = await recordAnimatic(cv, () => tlPlay(0), doc.anim.dur); dl(`${fileBase()}_animatic.webm`, blob); } catch (e) { toast('Could not record: ' + e.message); } };
/* ---------------- shot design (named shots) ---------------- */
function shotFrame() { const sh = doc.cam.shot || {}; const P = shotPlacement(sh); const fp = engine.focusPerson() || doc.people[0]; if (!fp) { toast('Add a person first'); return; }
  if (P.ots && doc.people.length > 1) { const other = doc.people.find(p => p.id !== fp.id); const cov = coverage(engine, [fp.name, other.name]); const o = cov.find(x => x.name.startsWith(`Over ${other.name}'s`)) || cov[2];
    if (o) { Object.assign(doc.cam, o.cam, { focus: fp.name }); } }
  else { const r = frameCam(engine, [fp.name], P.size || 'MS', doc.cam.O, P.az, P.el); if (r) Object.assign(doc.cam, r, { focus: fp.name }); }
  if (P.height != null) doc.cam.pos[1] = P.height; else if (doc.cam.pos[1] < .12) doc.cam.pos[1] = .12;   // never below the floor
  doc.cam.roll = P.roll; syncOrbit(); engine.applyLook(); renderCam(); commit('Shot: ' + (sh.named || sh.size || 'framed')); hudSoon(); }
$('#p-cam').addEventListener('change', (e) => { const t = e.target;
  if (t.id === 'sdNamed') { const n = NAMED.find(x => x[0].toLowerCase() === t.value.trim().toLowerCase()); doc.cam.shot = n ? { named: n[0], size: n[1], angle: n[2], pos: n[3], frame: n[4], move: n[5], extra: n[6] } : { ...(doc.cam.shot || {}), named: '' }; if (n) shotFrame(); else { renderCam(); commit(); } return; }
  if (t.dataset.sd) { doc.cam.shot = { ...(doc.cam.shot || {}), [t.dataset.sd]: t.value, named: '' }; commit('Shot design'); if (['size', 'angle', 'pos'].includes(t.dataset.sd)) shotFrame(); else renderCam(); } });
$('#p-cam').addEventListener('click', (e) => { if (e.target.closest('[data-sd-go]')) shotFrame(); if (e.target.closest('[data-sd-clear]')) { delete doc.cam.shot; renderCam(); commit('Shot design cleared'); } });
const help = initHelp({ pane: $('#p-help'), showTab });
$('#helpBtn').onclick = () => help.go('screen');
/* ---------------- start screen and command palette ---------------- */
function loadScene(k) { if (!PRESETS[k]) return; const p = $('#preset'); p.value = k; p.dispatchEvent(new Event('change')); }
function sceneCards() { return Object.entries(PRESETS).map(([key, v]) => ({ key, label: v.label, sky: v.env?.sky || 'studio', group: /^S\d/.test(key) ? 'Lab scenes' : v.env?.span ? 'Outdoor' : ['empty', 'portrait'].includes(key) ? 'Studio' : 'Indoor',
  line: [(v.people || []).length ? `${v.people.length} ${v.people.length === 1 ? 'person' : 'people'}` : '', (v.desc || '').split(/[:;]/)[0].replace(/^an? /, '')].filter(Boolean).join(' · ') })); }
function showStart(first) { startScreen({ scenes: sceneCards(), canContinue: first ? hadSaved : true, contLabel: first ? 'Continue my last scene' : 'Keep the current scene', onPick: loadScene, onContinue: () => { }, onTour: () => setTimeout(() => tour(0), 60) }); }
$('#startBtn').onclick = () => showStart(false);
const palette = initPalette({ items: () => {
  const it = [], add = (group, label, run, o = {}) => it.push({ group, label, run, ...o });
  for (const [m, l] of [['set', 'Set'], ['cast', 'Cast'], ['light', 'Light'], ['camera', 'Camera'], ['look', 'Look'], ['prompt', 'Prompt']]) add('Go to', l + ' mode', () => setMode(m), { top: 1 });
  add('Go to', 'Shot view', () => setView('shot'), { top: 1, keys: 'V' }); add('Go to', 'Stage view', () => setView('stage'), { top: 1, keys: 'V' }); add('Go to', 'Plan view', () => setView('plan'), { top: 1 });
  add('Actions', 'Save shot', () => saveShot(), { top: 1 }); add('Actions', 'Shot list CSV', () => exportShotCSV()); add('Actions', 'Add a camera (B, C…)', () => { setMode('camera'); const id = addCam(doc); if (id) { switchCam(doc, id); camSwitched(`Camera ${id} added and live`); } }); add('Actions', 'Save setup (one shot per camera)', () => saveSetup()); add('Actions', 'Add a person', () => { setMode('cast'); $('#addPerson').click(); }, { top: 1 }); add('Actions', 'Plot sheet PDF', () => exportPlotSheet(), { top: 1 });
  add('Actions', 'Copy the prompt for this shot', () => { setMode('prompt'); setTimeout(() => $('#pCopy')?.click(), 30); }, { top: 1 }); add('Actions', 'Plan PNG', () => exportPlanPNG()); add('Actions', 'Moving shot timeline', () => tlOpen(true));
  add('Actions', 'Thirds guide on / off', () => { $('#thirds').classList.toggle('on'); placeThirds(); renderTools(); }); add('Actions', 'Undo', () => undo(), { keys: 'Ctrl Z' }); add('Actions', 'Redo', () => redo(), { keys: 'Ctrl ⇧ Z' }); add('Actions', 'History', () => $('#histBtn').click(), { keys: 'Ctrl H' });
  add('Actions', doc.realPeople !== false ? 'Switch to blocking figures' : 'Switch to realistic people', () => setReal(doc.realPeople === false));
  add('Project', 'Start screen: pick a scene', () => showStart(false), { top: 1 }); add('Project', 'Save project (.json)', () => $('#saveProj').click()); add('Project', 'Open project…', () => $('#openProj').click()); add('Project', 'Reset scene', () => $('#resetScene').click());
  add('Project', 'Take the tour', () => tour(0)); add('Project', 'Keyboard shortcuts', () => $('#keysBtn').click(), { keys: '?' });
  Object.keys(FRAMES).forEach((k, i) => add('Frame', `Frame ${k}`, () => quickFrame(k), { keys: String(i + 1), hint: 'the selected person, or the focus' }));
  for (const p of doc.people) add('Select', p.name, () => select(p.id, true), { hint: 'Person · ' + CH.poseLabel(p) });
  for (const o of doc.objects.filter(o => KIT[o.type])) add('Select', o.label || KIT[o.type].label, () => select(o.id, true), { hint: isLight(o.type) ? 'Light · ' + (lightState(o).on ? 'on' : 'off') : 'Set piece' });
  for (const s of sceneCards()) add('Scenes', s.label, () => loadScene(s.key), { hint: s.line });
  for (const h of HELP.filter(h => h.id)) add('Manual', h.title, () => help.go(h.id), { hint: h.short });
  return it; } });
$('#searchBtn').onclick = () => palette.open(); $('#palBtn').onclick = () => palette.open();
/* ---------------- Android Back (and the browser's): each open menu, panel or non-shot view takes one history step,
   so Back closes the top one instead of leaving the app ---------------- */
const BACK = [
  ['view', () => planOn || engine.view === 'stage', () => setView('shot')],
  ['pose', () => pose.on, () => poseEditStop()],
  ['help', () => !$('#helpHead').hidden, () => setMode(mode)],
  ['proj', () => !$('#projPop').hidden, () => togglePop('#projPop', '#projBtn', false)],
  ['hist', () => !$('#histPop').hidden, () => toggleHist(false)],
  ['keys', () => !$('#keys').hidden, () => { $('#keys').hidden = true; }],
  ['tour', () => { const t = document.getElementById('tour'); return !!t && !t.hidden; }, () => { document.getElementById('tour').hidden = true; }],
  ['start', () => { const t = document.getElementById('start'); return !!t && !t.hidden; }, () => { document.getElementById('start').hidden = true; }],
  ['palette', () => palette.isOpen(), () => palette.close()],
];
/* at most one history step ("guard") while anything is open; a step back is never interleaved with a step forward */
const backOrder = []; let backGuard = false, backPending = false, backQueued = false;
const anyOpen = () => BACK.some(b => b[1]());
function backSync() { backQueued = false;
  for (const [k, isOpen] of BACK) { const open = isOpen(), i = backOrder.indexOf(k); if (open && i < 0) backOrder.push(k); else if (!open && i >= 0) backOrder.splice(i, 1); }
  if (backPending) return;   // the popstate of the pending step back re-syncs
  if (backOrder.length && !backGuard) { history.pushState({ lk: 1 }, ''); backGuard = true; }
  else if (!backOrder.length && backGuard) { backGuard = false; backPending = true; history.back(); } }
const backSoon = () => { if (!backQueued) { backQueued = true; queueMicrotask(backSync); } };
addEventListener('popstate', () => {
  if (backPending) { backPending = false; backSync(); return; }   // our own step back landed
  if (!backGuard) return;                                       // not ours (e.g. a hash link)
  backGuard = false; const k = backOrder.pop(), e = BACK.find(x => x[0] === k); if (e && e[1]()) e[2]();   // the user's Back: close the top one
  queueMicrotask(backSync); });
/* in the Android app, Back only reaches the page through the Capacitor App plugin: close the top open thing, else leave the app */
{ const C = window.Capacitor, AppP = C && C.isNativePlatform?.() && C.Plugins && C.Plugins.App;
  if (AppP && AppP.addListener) AppP.addListener('backButton', () => { backSync(); const k = backOrder[backOrder.length - 1], e = BACK.find(x => x[0] === k);
    if (e && e[1]()) { e[2](); queueMicrotask(backSync); } else AppP.exitApp(); }); }
new MutationObserver(backSoon).observe(document.body, { attributes: true, attributeFilter: ['hidden', 'class'], subtree: true, childList: true });
setMode((() => { try { return localStorage.getItem('lukuluku-mode'); } catch (_) { return null; } })() || 'set'); vhint();
if (FIXEDQ) { window.__lk = { engine, pose, doc: () => doc, select, renderInspector, help, syncOrbit, plan: () => planView, checks: () => { hud(); return lastChecks; }, shotCSV: () => shotCSV(), planTo: (x, z) => planView && planView.to(x, z), drawState: () => ({ planDrawOn, drawTool, drawSt }), saveShot, tl: { seek: (t) => tlSeek(t), key: () => $('#tlKey').click(), play: (f) => tlPlay(f) } }; window.__tc = tc; }
}

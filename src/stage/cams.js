/* Lukuluku Stage: cameras A, B, C… on one setup.
   doc.cam is always the live camera and doc.camId its letter ('A' by default); the other cameras wait in doc.cams
   as { id, pos, target, O, N, focus, roll, … }. Switching swaps the live camera into the rig and the chosen one out. */
import { OPTICS } from './engine.js';
import { sensorOf, focalOf } from './exposure.js';

const D2R = Math.PI / 180;
export const LETTERS = 'ABCDEF';
const clone = (o) => JSON.parse(JSON.stringify(o));
const LADDER = ['O5', 'O2', 'O1', 'O7', 'O6', 'O3'];   // wide → long, for picking a B camera's lens

export function ensureCams(doc) { if (!doc.camId) doc.camId = 'A'; if (!Array.isArray(doc.cams)) doc.cams = []; return doc; }

/* every camera, live one included, in letter order */
export function allCams(doc) { ensureCams(doc); return [{ ...doc.cam, id: doc.camId, on: true }, ...doc.cams.map(c => ({ ...c, on: false }))].sort((a, b) => a.id.localeCompare(b.id)); }

/* horizontal / vertical field of view in degrees for a camera at an aspect ratio */
export function fovOf(cam, look) { const O = OPTICS[cam.O || look.O] || OPTICS.O1, ar = parseFloat(look.A) || 2.39;
  const h = 2 * Math.atan(sensorOf(cam) / 2 / focalOf(cam, O)) * (O.fisheye ? 1.18 : 1); return { h: h / D2R, v: 2 * Math.atan(Math.tan(h / 2) / ar) / D2R }; }

/* make another camera live. Returns false if there is no such camera or it is already live. */
export function switchCam(doc, id) { ensureCams(doc); if (id === doc.camId) return false; const i = doc.cams.findIndex(c => c.id === id); if (i < 0) return false;
  const next = doc.cams.splice(i, 1)[0]; doc.cams.push({ ...clone(doc.cam), id: doc.camId }); delete next.id; delete next.on; doc.cam = next; doc.camId = id; return true; }

/* add the next letter: the live camera swung round the subject (B to one side, C to the other…) on the next longer lens */
export function addCam(doc) { ensureCams(doc); const used = new Set(allCams(doc).map(c => c.id)), id = [...LETTERS].find(l => !used.has(l)); if (!id) return null;
  const n = used.size, ang = (n % 2 ? 1 : -1) * 35 * Math.ceil(n / 2) * D2R, c = clone(doc.cam), [px, , pz] = c.pos, [tx, , tz] = c.target;
  const dx = px - tx, dz = pz - tz; c.pos = [tx + dx * Math.cos(ang) - dz * Math.sin(ang), c.pos[1], tz + dx * Math.sin(ang) + dz * Math.cos(ang)];
  const li = LADDER.indexOf(c.O); c.O = LADDER[Math.min(LADDER.length - 1, (li < 0 ? 2 : li) + 1)]; c.N = null; c.roll = 0; c.note = ''; delete c.frameSpec;
  doc.cams.push({ ...c, id }); return id; }

/* remove a camera; removing the live one makes the next one live. The last camera stays. */
export function removeCam(doc, id) { ensureCams(doc); if (!doc.cams.length) return false;
  if (id === doc.camId) switchCam(doc, doc.cams[0].id); doc.cams = doc.cams.filter(c => c.id !== id); return true; }

/* is point p (world [x,y,z]) inside camera c's frame? */
export function seesPoint(c, look, p) { const f = fovOf(c, look);
  const fx = c.target[0] - c.pos[0], fy = c.target[1] - c.pos[1], fz = c.target[2] - c.pos[2], vx = p[0] - c.pos[0], vy = p[1] - c.pos[1], vz = p[2] - c.pos[2];
  const yawF = Math.atan2(fx, fz), yawV = Math.atan2(vx, vz); let dyaw = Math.abs(yawV - yawF) / D2R; if (dyaw > 180) dyaw = 360 - dyaw;
  const pitchF = Math.atan2(fy, Math.hypot(fx, fz)), pitchV = Math.atan2(vy, Math.hypot(vx, vz)), dp = Math.abs(pitchV - pitchF) / D2R;
  return Math.hypot(vx, vy, vz) > .3 && dyaw < f.h / 2 && dp < f.v / 2; }

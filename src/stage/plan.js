/* Lukuluku Stage: Plan view. A top-down plot drawn from the scene (2D canvas, no WebGL),
   hit-testing for select and drag, the gear list, and the plot sheet (PNG / PDF).
   World x runs right, world z runs down the page, so a camera at +z looking toward -z sits at the bottom. */
import { KIT, isLight, lightState, kelvinRGB, GELS } from './sets.js';
import { loadJsPDF } from './exports.js';

const D2R = Math.PI / 180;
const THEMES = {
  dark: { bg: '#0c0c0e', grid: '#1c1c20', grid5: '#26262b', floor: '#141418', wall: '#d8d8dc', piece: '#2a2a30', pieceLine: '#4a4a52', text: '#ededed', dim: '#a3a3a8', accent: '#d903ee', ink: '#f08cff', person: '#f08cff', personText: '#0f0f10', sel: '#ffffff', off: '#5a5a60' },
  light: { bg: '#ffffff', grid: '#ececf0', grid5: '#d6d6dc', floor: '#f6f5f2', wall: '#1a1a1c', piece: '#e4e2dc', pieceLine: '#9a978f', text: '#141414', dim: '#5f5f66', accent: '#b000c4', ink: '#9a00ad', person: '#9a00ad', personText: '#ffffff', sel: '#000000', off: '#a0a0a6' },
};

const rot = (x, z, r) => [x * Math.cos(r) + z * Math.sin(r), -x * Math.sin(r) + z * Math.cos(r)];
const footprint = (o) => { const [w, , d] = o.size, r = o.rotY || 0; return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => { const [a, b] = rot(x, z, r); return [o.pos[0] + a, o.pos[2] + b]; }); };
const insidePts = (pts, x, z) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const WALLS = new Set(['wall', 'doorwall', 'windowwall']), LOCS = new Set(['loc_room', 'loc_street']);
const lightHex = (o) => { const S = lightState(o), L = KIT[o.type].light; return S.K ? '#' + kelvinRGB(S.K).getHexString() : (o.lightColor || L.color); };
function spotDir(o) { const L = KIT[o.type].light; if (L.kind === 'spotsun') { const [a, b] = rot(0, 1, o.rotY || 0); return [a, b]; }
  if (L.kind !== 'spot') return null; if (o.aim) { const dx = o.aim[0] - o.pos[0], dz = o.aim[2] - o.pos[2], n = Math.hypot(dx, dz) || 1; return [dx / n, dz / n]; }
  const [a, b] = rot(0, KIT[o.type].film ? 3 : 1, o.rotY || 0), n = Math.hypot(a, b) || 1; return [a / n, b / n]; }

/* the scene's extent in metres: footprints, people and the camera (floors only if nothing else is there) */
export function bounds(doc, cam, shapes = []) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; const add = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
  // focus on where the action is: the cast and the camera; set pieces count only within reach of them (a skyline 400 m away does not shrink the plan)
  const anchors = doc.people.map(p => [p.pos[0], p.pos[1]]).concat(cam ? [[cam.pos[0], cam.pos[2]], ...(cam.others || []).map(o => [o.pos[0], o.pos[2]])] : []);
  const cx = anchors.length ? anchors.reduce((s, a) => s + a[0], 0) / anchors.length : 0, cz = anchors.length ? anchors.reduce((s, a) => s + a[1], 0) / anchors.length : 0;
  const R = Math.max(8, 1.6 * Math.max(0, ...anchors.map(a => Math.hypot(a[0] - cx, a[1] - cz)))), near = (x, z) => Math.hypot(x - cx, z - cz) <= R;
  const objs = doc.objects.filter(o => KIT[o.type] && o.type !== 'floor' && Math.max(o.size[0], o.size[2]) < 40 && !LOCS.has(o.type) && near(o.pos[0], o.pos[2]));
  for (const o of objs) footprint(o).forEach(([x, z]) => add(x, z));
  for (const sh of shapes) if (sh.kind !== 'floor') (sh.pts || sh.line).forEach(([x, z]) => { if (near(x, z)) add(x, z); });
  for (const p of doc.people) add(p.pos[0], p.pos[1]);
  if (cam) { add(cam.pos[0], cam.pos[2]); for (const o of cam.others || []) add(o.pos[0], o.pos[2]); }
  if (doc.trace) { const t = doc.trace; add(t.x, t.z); add(t.x + t.w * t.mpp, t.z + t.h * t.mpp); }
  if (!isFinite(x0)) for (const o of doc.objects.filter(o => o.type === 'floor')) footprint(o).forEach(([x, z]) => add(x, z));
  if (!isFinite(x0)) { x0 = -3; x1 = 3; z0 = -3; z1 = 3; }
  const pad = .8; return { x0: x0 - pad, x1: x1 + pad, z0: z0 - pad, z1: z1 + pad };
}

/* fit a bounds box into W×H pixels (with a margin for labels) */
export function view(s, ox, oz, W, H) { return { s, ox, oz, W, H, to: (x, z) => [ox + x * s, oz + z * s], from: (px, py) => [(px - ox) / s, (py - oz) / s] }; }
export function fit(b, W, H, margin = 48) { const s = Math.min((W - margin * 2) / (b.x1 - b.x0), (H - margin * 2) / (b.z1 - b.z0));
  return view(s, W / 2 - s * (b.x0 + b.x1) / 2, H / 2 - s * (b.z0 + b.z1) / 2, W, H); }

/* draw the plot. opts: { view (from fit), cam {pos, target, hfov}, selected, theme, labels, throwOn, coneOn, lens } */
export function draw(ctx, doc, opts) {
  const T = THEMES[opts.theme || 'dark'], V = opts.view, { s } = V, to = V.to, W = V.W, H = V.H; const font = opts.font || 'ui-sans-serif, system-ui, sans-serif', mono = opts.mono || 'ui-monospace, monospace';
  ctx.save(); ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  // grid, 1 m (every 5 m stronger)
  const [gx0, gz0] = V.from(0, 0), [gx1, gz1] = V.from(W, H); ctx.lineWidth = 1;
  for (let x = Math.floor(gx0); x <= gx1; x++) { ctx.strokeStyle = x % 5 ? T.grid : T.grid5; const [px] = to(x, 0); ctx.beginPath(); ctx.moveTo(Math.round(px) + .5, 0); ctx.lineTo(Math.round(px) + .5, H); ctx.stroke(); }
  for (let z = Math.floor(gz0); z <= gz1; z++) { ctx.strokeStyle = z % 5 ? T.grid : T.grid5; const [, py] = to(0, z); ctx.beginPath(); ctx.moveTo(0, Math.round(py) + .5); ctx.lineTo(W, Math.round(py) + .5); ctx.stroke(); }
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = to(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
  const objs = doc.objects.filter(o => KIT[o.type]);
  // floors
  for (const o of objs.filter(o => o.type === 'floor')) { poly(footprint(o)); ctx.fillStyle = T.floor; ctx.fill(); }
  const shapes = opts.shapes || []; for (const sh of shapes.filter(x => x.kind === 'floor')) { poly(sh.pts); ctx.fillStyle = T.floor; ctx.fill(); }
  // traced floor plan (an image under the walls), when one is loaded
  const tr = opts.trace; if (tr && tr.img && tr.img.complete && tr.img.naturalWidth) { const [px, py] = to(tr.x, tr.z); ctx.save(); ctx.globalAlpha = tr.opacity ?? .5; ctx.drawImage(tr.img, px, py, tr.w * tr.mpp * s, tr.h * tr.mpp * s); ctx.restore(); }
  // light throw (under everything else)
  if (opts.throwOn !== false) for (const o of objs.filter(o => isLight(o.type))) { const S = lightState(o); if (!S.on) continue; const [px, py] = to(o.pos[0], o.pos[2]), col = lightHex(o), L = KIT[o.type].light, dir = spotDir(o);
    const reach = Math.min(8, (L.kind === 'spot' || L.kind === 'spotsun' ? 4.5 : 1.8) * Math.pow(1.25, S.stops) * (KIT[o.type].film ? 1.3 : 1)) * s;
    const g = ctx.createRadialGradient(px, py, 0, px, py, reach); g.addColorStop(0, col + (opts.theme === 'light' ? '55' : '66')); g.addColorStop(1, col + '00'); ctx.fillStyle = g;
    if (dir) { const a = Math.atan2(dir[1], dir[0]), half = Math.min(80, (L.kind === 'spotsun' ? 20 : S.beam / 2)) * D2R; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, reach, a - half, a + half); ctx.closePath(); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(px, py, reach, 0, Math.PI * 2); ctx.fill(); } }
  // location models (walls, openings, fittings read from their meshes)
  for (const sh of shapes) { if (sh.kind === 'floor') continue; if (sh.kind === 'door' || sh.kind === 'window') { const [a, b] = sh.line, [ax, ay] = to(a[0], a[1]), [bx, by] = to(b[0], b[1]); ctx.strokeStyle = sh.kind === 'door' ? T.bg : '#8fb4ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke(); continue; }
    poly(sh.pts); ctx.fillStyle = sh.kind === 'wall' ? T.wall : T.piece; ctx.fill(); if (sh.kind === 'piece') { ctx.strokeStyle = T.pieceLine; ctx.lineWidth = 1; ctx.stroke(); } }
  // walls and set pieces
  for (const o of objs.filter(o => o.type !== 'floor' && !isLight(o.type) && !LOCS.has(o.type))) { const fp = footprint(o); poly(fp);
    if (WALLS.has(o.type)) { ctx.fillStyle = T.wall; ctx.fill();
      if (o.type !== 'wall') { const r = o.rotY || 0, w = o.type === 'doorwall' ? Math.min(1.0, o.size[0] * .4) : Math.min(1.6, o.size[0] * .5), x0 = (o.type === 'doorwall' ? o.doorX : o.winX) ?? 0;
        const a = rot(x0 - w / 2, 0, r), b = rot(x0 + w / 2, 0, r), [ax, ay] = to(o.pos[0] + a[0], o.pos[2] + a[1]), [bx, by] = to(o.pos[0] + b[0], o.pos[2] + b[1]);
        ctx.strokeStyle = o.type === 'doorwall' ? T.bg : '#8fb4ff'; ctx.lineWidth = Math.max(3, o.size[2] * s + 2); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        if (opts.labels !== false) { ctx.fillStyle = T.dim; ctx.font = `11px ${font}`; ctx.textAlign = 'center'; ctx.fillText(o.type === 'doorwall' ? 'Door' : 'Window', (ax + bx) / 2, (ay + by) / 2 - 8); } } }
    else { ctx.fillStyle = T.piece; ctx.fill(); ctx.strokeStyle = T.pieceLine; ctx.lineWidth = 1; ctx.stroke();
      const big = Math.min(o.size[0], o.size[2]) * s, holdsLight = objs.some(l => isLight(l.type) && insidePts(fp, l.pos[0], l.pos[2])); if (opts.labels !== false && !holdsLight && big > 14 && Math.max(o.size[0], o.size[2]) < 40) { const [cx, cy] = to(o.pos[0], o.pos[2]); ctx.fillStyle = T.dim; ctx.font = `11px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.label || KIT[o.type].label, cx, cy); ctx.textBaseline = 'alphabetic'; } } }
  // cameras: the rig's other cameras dimmed, then the live one on top
  const drawCam = (cam, live) => { const col = live ? T.accent : T.dim, [cx, cy] = to(cam.pos[0], cam.pos[2]), dx = cam.target[0] - cam.pos[0], dz = cam.target[2] - cam.pos[2], dist = Math.hypot(dx, dz) || 1, a = Math.atan2(dz, dx), half = (cam.hfov / 2) * D2R, len = Math.max(dist * 1.5, 3) * s;
    if (opts.coneOn !== false) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a - half) * len, cy + Math.sin(a - half) * len); ctx.lineTo(cx + Math.cos(a + half) * len, cy + Math.sin(a + half) * len); ctx.closePath();
      ctx.fillStyle = col + (live ? '14' : '0c'); ctx.fill(); ctx.setLineDash(live ? [6, 5] : [3, 5]); ctx.strokeStyle = col + (live ? '99' : '66'); ctx.lineWidth = live ? 1.5 : 1; ctx.stroke(); ctx.setLineDash([]); }
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-13, -9, 26, 22, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(8, -9); ctx.lineTo(11, -16); ctx.lineTo(-11, -16); ctx.closePath(); ctx.fill();
    ctx.rotate(-(a + Math.PI / 2)); ctx.fillStyle = live ? T.personText : T.bg; ctx.font = `bold 12px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cam.id || 'A', 0, 0); ctx.restore(); ctx.textBaseline = 'alphabetic';
    if (opts.labels !== false) { ctx.fillStyle = live ? T.ink : T.dim; ctx.font = `12px ${mono}`; ctx.textAlign = 'left'; const lens = live ? (opts.lens || cam.lens) : cam.lens; ctx.fillText(`Cam ${cam.id || 'A'}${lens ? ' · ' + lens : ''}`, cx + 18, cy + 26); } };
  if (opts.cam) { for (const o of opts.cam.others || []) drawCam(o, false); drawCam(opts.cam, true); }
  // people: numbered discs with a facing tick
  doc.people.forEach((p, i) => { const [px, py] = to(p.pos[0], p.pos[1]), r = Math.max(9, .24 * s), f = (p.rotY || 0) * D2R, fx = Math.sin(f), fz = Math.cos(f);
    ctx.strokeStyle = T.person; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + fx * r, py + fz * r); ctx.lineTo(px + fx * (r + 9), py + fz * (r + 9)); ctx.stroke();
    ctx.fillStyle = T.person; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = T.personText; ctx.font = `bold ${Math.round(Math.min(14, r))}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), px, py + .5); ctx.textBaseline = 'alphabetic';
    if (opts.labels !== false && opts.names) { ctx.fillStyle = T.text; ctx.font = `12px ${font}`; ctx.textAlign = 'left'; ctx.fillText(p.name, px + r + 6, py - r + 2); } });
  // lights: icon + label
  for (const o of objs.filter(o => isLight(o.type))) { const S = lightState(o), [px, py] = to(o.pos[0], o.pos[2]), col = S.on ? lightHex(o) : T.off, film = KIT[o.type].film;
    ctx.fillStyle = col; ctx.strokeStyle = T.bg; ctx.lineWidth = 2; ctx.beginPath(); if (film) ctx.rect(px - 7, py - 7, 14, 14); else ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!S.on) { ctx.strokeStyle = T.off; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.stroke(); }
    if (opts.labels !== false) { ctx.textAlign = 'left'; ctx.font = `12px ${font}`; ctx.fillStyle = S.on ? T.text : T.dim; { const nm = o.unit || o.label || KIT[o.type].label; ctx.fillText(nm + (S.on || /\boff\b/i.test(nm) ? '' : ' (off)'), px + 13, py - 1); }
      ctx.font = `11px ${mono}`; ctx.fillStyle = T.dim; ctx.fillText([film ? 'film' : 'practical', S.K ? S.K + ' K' : '', S.gel !== 'none' ? GELS[S.gel][0] : ''].filter(Boolean).join(' · '), px + 13, py + 13); } }
  // selection ring
  if (opts.selected) { const p = doc.people.find(q => q.id === opts.selected), o = doc.objects.find(q => q.id === opts.selected); ctx.strokeStyle = T.sel; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    if (p) { const [px, py] = to(p.pos[0], p.pos[1]); ctx.beginPath(); ctx.arc(px, py, Math.max(9, .24 * s) + 6, 0, Math.PI * 2); ctx.stroke(); }
    else if (o && isLight(o.type)) { const [px, py] = to(o.pos[0], o.pos[2]); ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.stroke(); }
    else if (o) { poly(footprint(o)); ctx.stroke(); } ctx.setLineDash([]); }
  // scale bar
  const m = s >= 60 ? 1 : s >= 25 ? 2 : 5, bx = 18, by = H - 18; ctx.strokeStyle = T.dim; ctx.fillStyle = T.dim; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + m * s, by); ctx.moveTo(bx, by - 5); ctx.lineTo(bx, by + 1); ctx.moveTo(bx + m * s, by - 5); ctx.lineTo(bx + m * s, by + 1); ctx.stroke();
  ctx.font = `11px ${mono}`; ctx.textAlign = 'left'; ctx.fillText(`${m} m`, bx + m * s + 6, by + 4);
  ctx.restore();
}

/* what is under a point (screen px): people first, then lights, then set pieces (smallest first), walls; never the floor */
export function hit(doc, view, px, py) { const [x, z] = view.from(px, py), tol = 14 / view.s;
  const ps = doc.people.filter(p => Math.hypot(p.pos[0] - x, p.pos[1] - z) < Math.max(.3, tol)); if (ps.length) return ps[0].id;
  const ls = doc.objects.filter(o => KIT[o.type] && isLight(o.type) && Math.hypot(o.pos[0] - x, o.pos[2] - z) < Math.max(.25, tol)); if (ls.length) return ls[0].id;
  const inside = (pts) => insidePts(pts, x, z);
  const os = doc.objects.filter(o => KIT[o.type] && o.type !== 'floor' && !isLight(o.type) && !LOCS.has(o.type) && (WALLS.has(o.type) || o.size[0] * o.size[2] <= 25) && inside(footprint(o))).sort((a, b) => (WALLS.has(a.type) - WALLS.has(b.type)) || (a.size[0] * a.size[2] - b.size[0] * b.size[2]));
  return os[0]?.id || null; }

/* gear list: the camera, then lights grouped by unit, kind, colour temperature, gel and on/off */
export function gearList(doc, lens, cam) { const rows = [{ item: `Camera ${cam?.id || 'A'}`, note: lens || '', qty: 1 }, ...(cam?.others || []).map(o => ({ item: `Camera ${o.id}`, note: o.lens || '', qty: 1 }))].sort((a, b) => a.item.localeCompare(b.item)), seen = new Map();
  for (const o of doc.objects.filter(o => KIT[o.type] && isLight(o.type))) { const S = lightState(o), film = KIT[o.type].film;
    const item = o.unit || KIT[o.type].label, note = [film ? 'Film light' : 'Practical', S.K ? S.K + ' K' : '', S.gel !== 'none' ? GELS[S.gel][0] : '', S.on ? '' : 'stays off'].filter(Boolean).join(' · ');
    const k = item + '|' + note; if (seen.has(k)) seen.get(k).qty++; else { const r = { item, note, qty: 1, film: !!film }; seen.set(k, r); rows.push(r); } }
  for (const o of doc.objects.filter(o => KIT[o.type] && KIT[o.type].grip)) { const item = KIT[o.type].label, r = rows.find(x => x.item === item); if (r) r.qty++; else rows.push({ item, note: 'Grip · C-stand', qty: 1 }); }
  return rows; }

/* the plot sheet: A4 landscape. Plan on the left; title, frame, cast, camera and gear list on the right */
export async function plotSheetPDF({ title, doc, cam, shapes = [], lens, shotLine, frame, frameAr, castLines }) {
  const jsPDF = await loadJsPDF(); const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' }); const PW = 297, PH = 210, M = 10, LW = 178, RX = M + LW + 8, RW = PW - RX - M;
  const cv = document.createElement('canvas'); const pxmm = 7; cv.width = LW * pxmm; cv.height = (PH - M * 2) * pxmm; const ctx = cv.getContext('2d');
  const v = fit(bounds(doc, cam, shapes), cv.width, cv.height, 70); draw(ctx, doc, { view: v, cam, shapes, theme: 'light', lens, names: true, font: 'Helvetica, Arial, sans-serif' });
  pdf.addImage(cv.toDataURL('image/jpeg', .9), 'JPEG', M, M, LW, PH - M * 2); pdf.setDrawColor(200); pdf.rect(M, M, LW, PH - M * 2);
  let y = M + 5; pdf.setTextColor(20); pdf.setFont('helvetica', 'bold'); pdf.setFontSize(14); pdf.text(pdf.splitTextToSize(title, RW).slice(0, 2), RX, y); y += 6;
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(110); pdf.text(`Plot sheet · Lukuluku Stage · ${new Date().toLocaleDateString()}`, RX, y); y += 5;
  if (frame) { const h = Math.min(RW / (frameAr || 1.78), 52); pdf.setFillColor(12, 12, 12); pdf.rect(RX, y, RW, h, 'F'); const w = Math.min(RW, h * (frameAr || 1.78)); pdf.addImage(frame, 'JPEG', RX + (RW - w) / 2, y, w, h); y += h + 4; }
  const head = (t) => { pdf.setFont('helvetica', 'bold'); pdf.setFontSize(9); pdf.setTextColor(20); pdf.text(t, RX, y); y += 4.2; pdf.setFont('helvetica', 'normal'); pdf.setFontSize(8); pdf.setTextColor(50); };
  head('Camera'); pdf.text(pdf.splitTextToSize(shotLine || lens || '', RW).slice(0, 2), RX, y); y += 4 * Math.min(2, pdf.splitTextToSize(shotLine || '', RW).length || 1) + 2;
  if (castLines.length) { head('Cast'); for (const l of castLines.slice(0, 10)) { pdf.text(pdf.splitTextToSize(l, RW)[0], RX, y); y += 3.8; } y += 2; }
  head('Gear list'); for (const r of gearList(doc, lens, cam)) { if (y > PH - M - 2) { pdf.text('…', RX, y); break; } pdf.setTextColor(20); pdf.text(`${r.qty} ×  ${r.item}`, RX, y); pdf.setTextColor(110); const n = pdf.splitTextToSize(r.note, RW - 4)[0] || ''; if (n) { y += 3.4; pdf.text(n, RX + 6, y); } y += 4.4; }
  return pdf.output('blob'); }

/* Lukuluku Stage: the Grade tab (folded in from the look lab).
   Pins and side-by-side compare of looks on this shot, before / after split, the full grade (strength, sliders,
   wheels, curves), scopes, .cube LUT export, and "Your frame": any photo or video still through the current look. */
import { buildGradePanel, drawScopes, cubeText, ensureGradeShape, gradeIsDefault, cloneG } from './grade.js';

const isNative = () => { const C = window.Capacitor; return !!(C && (C.isNativePlatform ? C.isNativePlatform() : (C.getPlatform && C.getPlatform() !== 'web'))); };
const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
export async function saveBlob(filename, blob) {
  if (isNative() && typeof window.Capacitor.nativePromise === 'function') {   // Android app: cache file, then the share sheet
    const nat = (p, m, o) => window.Capacitor.nativePromise(p, m, o || {});
    const w = await nat('Filesystem', 'writeFile', { path: filename, data: await blobToB64(blob), directory: 'CACHE' });
    try { await nat('Share', 'share', { title: filename, files: [w.uri], dialogTitle: 'Save or send ' + filename }); } catch (e) { if (!/cancel/i.test(e.message || '')) throw e; return false; }
    return true; }
  const a = document.createElement('a'); a.download = filename; a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
const code = (l, O) => ['L', 'H', 'C', 'K', 'D', 'M'].map(k => l[k]).concat([O || l.O]).join('·');

export function initLookPanel({ el, vp, engine, getDoc, commit, toast }) {
  const doc = () => getDoc(); const G = () => { const d = doc(); d.look.G = ensureGradeShape(d.look.G); return d.look.G; };
  let pins = [];
  el.innerHTML = `
    <div class="sec"><h2>Compare looks</h2>
      <div class="btns"><button data-l="pin" title="Keep the current look and grade to compare">Pin this look</button><button data-l="compare" title="This shot under every pinned look">Compare pins</button><button data-l="split" title="Drag the line in the viewport: left is before the grade">Before / after</button></div>
      <div class="chips" data-l="pins"></div></div>
    <div data-l="grade"></div>
    <div class="sec"><h2>Scopes</h2><div class="scopes"><canvas data-l="wave" width="256" height="128" title="Waveform: brightness across the frame"></canvas><canvas data-l="vec" width="128" height="128" title="Vectorscope; the amber line is the skin-tone line"></canvas></div></div>
    <div class="sec"><h2>Export</h2>
      ${'' /* LUT */}<div class="row"><label>LUT for</label><select data-l="lutIn"><option value="709">Rec.709 / phone video</option><option value="log">ARRI LogC3 footage</option></select></div>
      <div class="btns"><button data-l="cube" class="pri">Export look as LUT (.cube)</button></div>
      <div class="note">Bakes colour science, film tone, the wheels, curves and sliders into a 33³ LUT for Resolve, Premiere or your phone editor. Grain, halation, glow and vignette are spatial, so they stay out of a LUT.</div></div>
    <div class="sec"><h2>Your frame</h2>
      <div class="note">Put a photo or a still from your footage through this look.</div>
      <div class="row"><label>It is</label><select data-l="frameIn"><option value="srgb">a normal photo / video (Rec.709)</option><option value="log">LogC3 (flat camera log)</option></select></div>
      <div class="btns"><label class="btnlike"><input type="file" accept="image/*" data-l="file" hidden>Open an image…</label></div></div>
    <div class="sec note">The classic look lab, with the calibrated reference plates, is still at <a href="../lab.html" target="_self">Classic look lab</a>.</div>`;
  const $ = s => el.querySelector(s);
  const panel = buildGradePanel($('[data-l="grade"]'), G, (final) => { if (frame.img) regradeSoon(); if (final) { commit(); renderPins(); } });

  /* split line in the viewport */
  const line = document.createElement('div'); line.className = 'gsplit'; line.hidden = true; line.innerHTML = '<span>BEFORE</span><span>AFTER</span>'; vp.appendChild(line);
  const cvEl = vp.querySelector('canvas');
  const placeLine = () => { const v = engine.vp; if (!v || !cvEl.width) return; line.style.left = ((v.x + engine.split * v.w) / cvEl.width * 100) + '%'; };
  let drag = false; line.addEventListener('pointerdown', e => { drag = true; line.setPointerCapture(e.pointerId); e.stopPropagation(); });
  line.addEventListener('pointermove', e => { if (!drag) return; const r = cvEl.getBoundingClientRect(), v = engine.vp, k = cvEl.width / r.width;
    engine.split = Math.min(.98, Math.max(.02, ((e.clientX - r.left) * k - v.x) / v.w)); placeLine(); });
  addEventListener('resize', placeLine);
  line.addEventListener('pointerup', () => drag = false);

  /* compare grid */
  const grid = document.createElement('div'); grid.className = 'gcompare'; grid.hidden = true; vp.appendChild(grid);
  async function showCompare() {
    if (!pins.length) { toast('Pin a look first, then change it and pin again'); return; }
    grid.hidden = false; grid.innerHTML = '<div class="note" style="padding:12px">Rendering each pinned look…</div>';
    const r = vp.getBoundingClientRect(), n = pins.length + 1, cols = n <= 2 ? 2 : n <= 4 ? 2 : 3, w = Math.round(Math.min(960, r.width / cols * 1.4)), ar = parseFloat(doc().look.A) || 1.85, h = Math.round(w / ar);
    const items = [{ label: 'Current', look: cloneG(doc().look) }, ...pins];
    const tiles = [];
    for (const it of items) { const cv = await engine.lookCanvas(cloneG(it.look), w, h); tiles.push([it, cv]); }
    grid.innerHTML = `<div class="gctop"><b>Compare: this shot under ${n} looks</b><button data-close>Close</button></div><div class="gcgrid" style="grid-template-columns:repeat(${cols},1fr)"></div>`;
    const g = grid.querySelector('.gcgrid');
    for (const [it, cv] of tiles) { const f = document.createElement('figure'); f.appendChild(cv); const cap = document.createElement('figcaption'); cap.textContent = `${it.label} · ${code(it.look, doc().cam.O)}${gradeIsDefault(it.look.G) ? '' : ' · graded'}`; f.appendChild(cap);
      f.title = 'Use this look'; f.onclick = () => { if (it.label === 'Current') return; doc().look = cloneG(it.look); engine.applyLook(); panel.sync(); commit(); grid.hidden = true; toast('Look loaded'); }; g.appendChild(f); }
    grid.querySelector('[data-close]').onclick = () => grid.hidden = true;
  }
  function renderPins() {
    $('[data-l="pins"]').innerHTML = pins.map((p, i) => `<span class="chip" data-i="${i}" title="Click to load; × to remove">${p.label} · ${code(p.look, doc().cam.O)}${gradeIsDefault(p.look.G) ? '' : ' +grade'}<b data-x="${i}">×</b></span>`).join('') || '<span class="note">No pins yet.</span>';
  }
  el.addEventListener('click', async e => {
    const x = e.target.closest('[data-x]'); if (x) { pins.splice(+x.dataset.x, 1); renderPins(); return; }
    const c = e.target.closest('.chip[data-i]'); if (c) { doc().look = cloneG(pins[+c.dataset.i].look); engine.applyLook(); panel.sync(); commit(); return; }
    const b = e.target.closest('button[data-l]'); if (!b) return; const a = b.dataset.l;
    if (a === 'pin') { pins.push({ label: 'Pin ' + (pins.length + 1), look: cloneG(doc().look) }); renderPins(); toast('Pinned'); }
    if (a === 'compare') showCompare();
    if (a === 'split') { engine.split = engine.split == null ? .5 : null; line.hidden = engine.split == null; b.classList.toggle('on', engine.split != null); placeLine(); }
    if (a === 'cube') { const in709 = $('[data-l="lutIn"]').value !== 'log'; const { px, W, N } = engine.bakeCube(in709);
      const name = `lukuluku_${code(doc().look, doc().cam.O).replace(/·/g, '_')}${gradeIsDefault(G()) ? '' : '_graded'}_${in709 ? 'Rec709in' : 'LogC3in'}`;
      const txt = cubeText(name, `Lukuluku Stage. Input: ${in709 ? 'Rec.709 / sRGB display video' : 'ARRI LogC3, Rec.709 primaries'}. Output: Rec.709 / sRGB display. Look: ${code(doc().look, doc().cam.O)}`, N, px, W);
      if (await saveBlob(name + '.cube', new Blob([txt], { type: 'application/octet-stream' })).catch(err => { toast('Could not save: ' + err.message); return false; })) toast('LUT saved'); }
  });

  /* your frame */
  const frame = { img: null, ov: null, showOrig: false };
  function closeFrame() { frame.img = null; if (frame.ov) frame.ov.remove(); frame.ov = null; }
  function regrade() {
    if (!frame.img) return; const mode = $('[data-l="frameIn"]').value;
    const cv = frame.showOrig ? engine.gradeImage(frame.img, mode, { noGrade: true }) : engine.gradeImage(frame.img, mode);
    const box = frame.ov.querySelector('.gfimg'); box.innerHTML = ''; box.appendChild(cv); frame.cv = cv;
  }
  let rgT; const regradeSoon = () => { clearTimeout(rgT); rgT = setTimeout(regrade, 120); };
  $('[data-l="frameIn"]').onchange = () => regradeSoon();
  $('[data-l="file"]').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode().catch(() => null); if (!img.naturalWidth) { toast('Could not open that image'); return; }
    // keep it light: about 2K wide
    const s = Math.min(1, 2048 / img.naturalWidth); let src = img;
    if (s < 1) { const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); src = c; }
    closeFrame(); frame.img = src;
    frame.ov = document.createElement('div'); frame.ov.className = 'gframe';
    frame.ov.innerHTML = `<div class="gctop"><b>Your frame · ${code(doc().look, doc().cam.O)}</b><span class="btns"><button data-f="orig">Show original</button><button data-f="save" class="pri">Save image</button><button data-f="close">Close</button></span></div><div class="gfimg"></div>`;
    vp.appendChild(frame.ov);
    frame.ov.addEventListener('click', async ev => { const b = ev.target.closest('button[data-f]'); if (!b) return;
      if (b.dataset.f === 'close') closeFrame();
      if (b.dataset.f === 'orig') { frame.showOrig = !frame.showOrig; b.classList.toggle('on', frame.showOrig); b.textContent = frame.showOrig ? 'Show graded' : 'Show original'; regrade(); }
      if (b.dataset.f === 'save' && frame.cv) frame.cv.toBlob(async bl => { if (await saveBlob(`lukuluku_${code(doc().look, doc().cam.O).replace(/·/g, '_')}_yourframe.png`, bl).catch(() => false)) toast('Image saved'); }, 'image/png'); });
    regrade();
  };

  /* scopes while the tab is open */
  setInterval(() => { if (!el.classList.contains('on') || document.hidden) return; try { drawScopes(engine.beauty(320, 160), $('[data-l="wave"]'), $('[data-l="vec"]')); } catch (_) { } }, 2000);

  renderPins();
  return { sync: () => { panel.sync(); renderPins(); if (frame.img) regradeSoon(); }, closeFrame };
}

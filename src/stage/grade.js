/* Lukuluku: the grade (shared by Stage's Grade tab and its LUT export).
   Ported from the look lab so one grade model, one shader stage and one .cube bake serve the whole app.
   A grade G lives on doc.look.G. */
import * as THREE from './three.bundle.js';

export const FLAT = [[0, 0], [1, 1]], HFLAT = [[0, .5], [1, .5]];
export const GRADE0 = {
  exp: 0, con: 1, bri: 0, gam: 1, hi: 0, sh: 0, wh: 0, bk: 0, lutMix: 1, grainK: 1, halK: 1, diffK: 1, vigK: 1, temp: 0, tint: 0, sat: 1, vib: 0, hue: 0, sharp: 0,
  curve: { m: FLAT, r: FLAT, g: FLAT, b: FLAT, hvh: HFLAT, hvs: HFLAT },
  pivot: .45, wpost: false, lowR: .33, highR: .62,
  pw: { lift: [0, 0, 0, 1], gamma: [0, 0, 0, 1], gain: [0, 0, 0, 1], offset: [0, 0, 0, 1] },   // [puckX, puckY, luminance, saturation]
  lw: { sh: [0, 0, 0, 1], mid: [0, 0, 0, 1], hi: [0, 0, 0, 1] },
};
export const cloneG = g => JSON.parse(JSON.stringify(g));
export function ensureGradeShape(G) {
  G = G || cloneG(GRADE0); const d = cloneG(GRADE0);
  for (const k in d) if (G[k] === undefined) G[k] = d[k];
  for (const k in d.curve) if (!G.curve[k]) G.curve[k] = cloneG(d.curve[k]);
  for (const k in d.pw) if (!G.pw[k]) G.pw[k] = d.pw[k].slice(); for (const k in d.lw) if (!G.lw[k]) G.lw[k] = d.lw[k].slice();
  return G;
}
export const gradeIsDefault = G => JSON.stringify(ensureGradeShape(cloneG(G || GRADE0))) === JSON.stringify(GRADE0);

/* puck -> zero-luma colour offset (a YUV-style direction) */
export function puckRGB(x, y) { return [1.14 * y, -0.395 * x - 0.581 * y, 2.032 * x]; }
export function wheelUniforms(G) {
  G = ensureGradeShape(G); const P = G.pw, L = G.lw;
  const add = (a, b, k) => a.map((v, i) => v + b[i] * k), c = w => puckRGB(w[0], w[1]);
  const lw = (w, k) => add([w[2] * k, w[2] * k, w[2] * k], c(w), 0.1);
  return {
    uLift: add([P.lift[2] * .3, P.lift[2] * .3, P.lift[2] * .3], c(P.lift), .18), uGamE: c(P.gamma).map(v => Math.pow(2, -(v * .5 + P.gamma[2] * .8))),
    uGainM: c(P.gain).map(v => Math.pow(2, P.gain[2]) * (1 + v * .35)), uOff: add([P.offset[2] * .15, P.offset[2] * .15, P.offset[2] * .15], c(P.offset), .08),
    uSatR: [P.lift[3], P.gamma[3], P.gain[3]], uLS: lw(L.sh, .15), uLM: lw(L.mid, .15), uLH: lw(L.hi, .15), uLSat: [L.sh[3], L.mid[3], L.hi[3]],
    uLowR: G.lowR, uHighR: G.highR, uPivot: G.pivot, uWPost: G.wpost ? 1 : 0,
    uHueOn: (JSON.stringify(G.curve.hvh) !== JSON.stringify(HFLAT) || JSON.stringify(G.curve.hvs) !== JSON.stringify(HFLAT)) ? 1 : 0,
  };
}
export function evalCurve(pts) {   // monotone cubic through the points, 256 samples
  const p = [...pts].sort((a, b) => a[0] - b[0]); const n = p.length; const out = new Float32Array(256);
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]); const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / Math.max(xs[i + 1] - xs[i], 1e-6));
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = (d[i - 1] * d[i] <= 0) ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
  for (let k = 0; k < 256; k++) { const x = k / 255; let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = Math.max(xs[i + 1] - xs[i], 1e-6), t = Math.min(Math.max((x - xs[i]) / h, 0), 1), t2 = t * t, t3 = t2 * t;
    let y = (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    if (x < xs[0]) y = ys[0]; if (x > xs[n - 1]) y = ys[n - 1]; out[k] = Math.min(Math.max(y, 0), 1); }
  return out;
}
const tex1D = (data, cache) => { if (!cache.t) { cache.t = new THREE.DataTexture(data, 256, 1, THREE.RGBAFormat, THREE.FloatType); cache.t.magFilter = cache.t.minFilter = THREE.LinearFilter; } else cache.t.image.data = data; cache.t.needsUpdate = true; return cache.t; };
const cc = {}, hc = {};
export function curveTexture(G) {
  G = ensureGradeShape(G); const key = JSON.stringify([G.curve.m, G.curve.r, G.curve.g, G.curve.b]); if (cc.key === key) return cc.t;
  const M = evalCurve(G.curve.m), R = evalCurve(G.curve.r), Gc = evalCurve(G.curve.g), B = evalCurve(G.curve.b);
  const look = (arr, v) => { const f = v * 255, i = Math.min(254, Math.floor(f)), t = f - i; return arr[i] * (1 - t) + arr[i + 1] * t; };
  const data = new Float32Array(1024); for (let k = 0; k < 256; k++) { const m = M[k]; data[4 * k] = look(R, m); data[4 * k + 1] = look(Gc, m); data[4 * k + 2] = look(B, m); data[4 * k + 3] = 1; }
  cc.key = key; return tex1D(data, cc);
}
export function hueTexture(G) {
  G = ensureGradeShape(G); const key = JSON.stringify([G.curve.hvh, G.curve.hvs]); if (hc.key === key) return hc.t;
  const H = evalCurve(G.curve.hvh), S = evalCurve(G.curve.hvs); const data = new Float32Array(1024);
  for (let k = 0; k < 256; k++) { data[4 * k] = H[k]; data[4 * k + 1] = S[k]; data[4 * k + 3] = 1; }
  hc.key = key; return tex1D(data, hc);
}
export function whiteBalance(G) { const tk = G.temp * .25, tn = G.tint * .2; let wb = [1 + tk, 1 - tn, 1 - tk]; const wl = wb[0] * .2126 + wb[1] * .7152 + wb[2] * .0722; return wb.map(v => v / wl); }

/* GLSL for the grade stage, spliced into the comp shader */
export const GRADE_GLSL = `
uniform float uSharp,uSat,uVib,uHue,uCon,uHi,uSh,uBri,uGam,uWh,uBk,uLutMix,uExp; uniform sampler2D tCurve,tHue; uniform sampler3D lut0; uniform vec3 uWB;
uniform float uPivot,uWPost,uLowR,uHighR,uHueOn; uniform vec3 uLift,uGamE,uGainM,uOff,uSatR,uLS,uLM,uLH,uLSat;
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));
 float d=q.x-min(q.w,q.y);float e=1e-6;return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x);}
vec3 hsv2rgb(vec3 c){vec3 p=abs(fract(c.xxx+vec3(1.,2./3.,1./3.))*6.-3.);return c.z*mix(vec3(1.),clamp(p-1.,0.,1.),c.y);}
vec3 wheels(vec3 x){
 x=x+uLift*(1.-x); x=x*uGainM; x=pow(max(x,0.),uGamE); x+=uOff;
 float Y=clamp(dot(x,vec3(.2126,.7152,.0722)),0.,1.); float wl=(1.-Y)*(1.-Y), wh=Y*Y, wm=max(0.,1.-wl-wh);
 x=Y+(x-Y)*(1.+wl*(uSatR.x-1.)+wm*(uSatR.y-1.)+wh*(uSatR.z-1.));
 float wS=1.-smoothstep(uLowR-.08,uLowR+.08,Y), wH=smoothstep(uHighR-.08,uHighR+.08,Y), wM=clamp(1.-wS-wH,0.,1.);
 x+=wS*uLS+wM*uLM+wH*uLH;
 float Y2=dot(x,vec3(.2126,.7152,.0722)); x=Y2+(x-Y2)*(1.+wS*(uLSat.x-1.)+wM*(uLSat.y-1.)+wH*(uLSat.z-1.));
 return uPivot+(x-uPivot)*uCon;}
`;
export function gradeUniformValues(G) {
  G = ensureGradeShape(G);
  return { ...wheelUniforms(G), uLutMix: G.lutMix, uSharp: G.sharp, uSat: G.sat * (G.pw.offset ? G.pw.offset[3] : 1), uVib: G.vib, uHue: G.hue * Math.PI / 180, uCon: G.con,
    uHi: G.hi, uSh: G.sh, uWh: G.wh || 0, uBk: G.bk || 0, uBri: G.bri, uGam: G.gam, uExp: G.exp, uWB: whiteBalance(G), tCurve: curveTexture(G), tHue: hueTexture(G) };
}
export function gradeUniforms() {   // declarations for a THREE.RawShaderMaterial
  const v3 = () => ({ value: new THREE.Vector3(1, 1, 1) }), f = (x = 0) => ({ value: x });
  return { uSharp: f(), uSat: f(1), uVib: f(), uHue: f(), uCon: f(1), uHi: f(), uSh: f(), uBri: f(), uGam: f(1), uWh: f(), uBk: f(), uLutMix: f(1), uExp: f(), uWB: v3(), tCurve: { value: null }, tHue: { value: null }, lut0: { value: null },
    uPivot: f(.45), uWPost: f(), uLowR: f(.33), uHighR: f(.62), uHueOn: f(), uLift: v3(), uGamE: v3(), uGainM: v3(), uOff: v3(), uSatR: v3(), uLS: v3(), uLM: v3(), uLH: v3(), uLSat: v3() };
}
export function setGradeUniforms(u, G) {
  for (const [k, v] of Object.entries(gradeUniformValues(G))) { if (!u[k]) continue; if (Array.isArray(v)) u[k].value.fromArray(v); else u[k].value = v; }
}

/* ---------------- UI: sliders, strength, wheels, curves ---------------- */
const sign = v => (v > 0 ? '+' : '') + v.toFixed(2), pct = v => Math.round(v * 100) + '%';
export const SLIDERS = [['exp', 'Exposure', -3, 3, .05, sign], ['bri', 'Brightness', -.5, .5, .01, sign], ['gam', 'Gamma', .5, 2, .01, v => v.toFixed(2)], ['hi', 'Highlights', -1, 1, .01, sign], ['sh', 'Shadows', -1, 1, .01, sign],
  ['wh', 'Whites', -1, 1, .01, sign], ['bk', 'Blacks', -1, 1, .01, sign], ['temp', 'Temperature', -1, 1, .01, sign], ['tint', 'Tint', -1, 1, .01, sign], ['sat', 'Saturation', 0, 2, .01, v => v.toFixed(2)],
  ['vib', 'Colour boost', -1, 1, .01, sign], ['hue', 'Hue', -180, 180, 1, v => (v > 0 ? '+' : '') + v.toFixed(0) + '°'], ['sharp', 'Sharpness', 0, 2, .01, v => v.toFixed(2)]];
export const STRENGTH = [['lutMix', 'Colour look', 0, 1, .01, pct], ['grainK', 'Grain', 0, 2, .01, pct], ['halK', 'Halation', 0, 2, .01, pct], ['diffK', 'Diffusion glow', 0, 2, .01, pct], ['vigK', 'Vignette', 0, 2, .01, pct]];
const WHEEL_EXTRA = [['con', 'Contrast', .5, 1.6, .01, v => v.toFixed(2)], ['pivot', 'Pivot', .2, .75, .01, v => v.toFixed(2)]];
const LOG_RANGES = [['lowR', 'Low range', .15, .5, .01, v => v.toFixed(2)], ['highR', 'High range', .45, .85, .01, v => v.toFixed(2)]];
const WHEELS = { primary: [['lift', 'Lift (lows)'], ['gamma', 'Gamma (mids)'], ['gain', 'Gain (highs)'], ['offset', 'Offset (all)']], log: [['sh', 'Shadow'], ['mid', 'Midtone'], ['hi', 'Highlight']] };
const CH_COL = { m: '#ededed', r: '#e0574f', g: '#55c46b', b: '#4f8ff0', hvh: '#ededed', hvs: '#ededed' };

function sliderRow(def, getG, onchange) {
  const [k, label, mn, mx, st, fmt] = def; const row = document.createElement('div'); row.className = 'gsl';
  row.innerHTML = `<span>${label}</span><input type="range" min="${mn}" max="${mx}" step="${st}" aria-label="${label}"><span class="v" title="Double-click to reset"></span>`;
  const inp = row.querySelector('input'), val = row.querySelector('.v');
  row.sync = () => { inp.value = getG()[k]; val.textContent = fmt(+getG()[k]); }; row.sync();
  inp.oninput = () => { getG()[k] = +inp.value; val.textContent = fmt(+inp.value); onchange(); };
  const reset = () => { getG()[k] = GRADE0[k]; row.sync(); onchange(true); }; val.ondblclick = reset; inp.ondblclick = reset;
  inp.onchange = () => onchange(true);
  return row;
}
function drawWheel(cv, w) {
  const x = cv.getContext('2d'), W = cv.width, R = W / 2 - 6; x.clearRect(0, 0, W, W);
  if (!cv._ring) { const img = x.createImageData(W, W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const dx = (i - W / 2) / R, dy = -(j - W / 2) / R, r = Math.hypot(dx, dy); const o = 4 * (j * W + i);
      if (r > 1) { img.data[o + 3] = 0; continue; } const c = puckRGB(dx, dy), k = .32;
      img.data[o] = Math.max(0, Math.min(255, (.32 + c[0] * k) * 255)); img.data[o + 1] = Math.max(0, Math.min(255, (.32 + c[1] * k) * 255)); img.data[o + 2] = Math.max(0, Math.min(255, (.32 + c[2] * k) * 255)); img.data[o + 3] = r > .97 ? 255 : 150 + 100 * r; }
    cv._ring = img; }
  x.putImageData(cv._ring, 0, 0);
  x.strokeStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.moveTo(W / 2 - 8, W / 2); x.lineTo(W / 2 + 8, W / 2); x.moveTo(W / 2, W / 2 - 8); x.lineTo(W / 2, W / 2 + 8); x.stroke();
  const px = W / 2 + w[0] * R, py = W / 2 - w[1] * R; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 7, 0, 7); x.stroke();
}

/* build the whole grade panel into `el`; getG() returns the live grade; onChange(final) re-renders (final = end of a drag) */
export function buildGradePanel(el, getG, onChange) {
  let wheelMode = 'primary', curCh = 'm';
  el.innerHTML = `
    <div class="sec"><h2>Look strength</h2><div data-g="strength"></div></div>
    <div class="sec"><h2>Grade <span><button data-g="reset" title="Reset every adjustment">Reset</button></span></h2><div data-g="sliders"></div></div>
    <div class="sec"><h2>Colour wheels <span class="btns"><button data-wm="primary" class="on">Primary</button><button data-wm="log">Log</button></span></h2>
      <label class="chk"><input type="checkbox" data-g="wpost"> Apply after the film look</label><div class="gwheels" data-g="wheels"></div><div data-g="wextra"></div></div>
    <div class="sec"><h2>Curves <span class="btns" data-g="ch"><button data-ch="m" class="on">Y</button><button data-ch="r">R</button><button data-ch="g">G</button><button data-ch="b">B</button><button data-ch="hvh" title="Hue vs hue">Hue</button><button data-ch="hvs" title="Hue vs saturation">Sat</button><button data-g="creset" title="Flatten this curve">↺</button></span></h2>
      <canvas data-g="curve" width="512" height="512" class="gcurve" title="Click to add a point, drag to move, double-click to remove"></canvas></div>`;
  const $ = s => el.querySelector(s); const rows = [];
  const fire = (final) => onChange(!!final);
  for (const d of STRENGTH) { const r = sliderRow(d, getG, fire); rows.push(r); $('[data-g="strength"]').appendChild(r); }
  for (const d of SLIDERS) { const r = sliderRow(d, getG, fire); rows.push(r); $('[data-g="sliders"]').appendChild(r); }
  const wheelData = key => (wheelMode === 'primary' ? getG().pw : getG().lw)[key];
  function buildWheels() {
    const box = $('[data-g="wheels"]'); box.innerHTML = '';
    for (const [key, label] of WHEELS[wheelMode]) {
      const d = document.createElement('div'); d.className = 'gwh';
      d.innerHTML = `<span>${label}</span><canvas width="200" height="200" title="Drag to tint; double-click to reset"></canvas>
        <div class="mini"><span>Lum</span><input type="range" min="-1" max="1" step="0.01" data-i="2" aria-label="${label} luminance"></div>
        <div class="mini"><span>Sat</span><input type="range" min="0" max="2" step="0.01" data-i="3" aria-label="${label} saturation"></div>`;
      const cv = d.querySelector('canvas'); const R = cv.width / 2 - 6;
      const setFromEvent = e => { const r = cv.getBoundingClientRect(); let dx = ((e.clientX - r.left) / r.width * cv.width - cv.width / 2) / R, dy = -((e.clientY - r.top) / r.height * cv.height - cv.height / 2) / R;
        const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } const w = wheelData(key); w[0] = dx * .6; w[1] = dy * .6; drawWheel(cv, [dx, dy]); fire(); };
      let drag = false; cv.onpointerdown = e => { drag = true; cv.setPointerCapture(e.pointerId); setFromEvent(e); }; cv.onpointermove = e => { if (drag) setFromEvent(e); }; cv.onpointerup = () => { drag = false; fire(true); };
      cv.ondblclick = () => { const w = wheelData(key); w[0] = 0; w[1] = 0; d.sync(); fire(true); };
      d.querySelectorAll('input').forEach(inp => { inp.oninput = () => { wheelData(key)[+inp.dataset.i] = +inp.value; fire(); }; inp.onchange = () => fire(true); inp.ondblclick = () => { wheelData(key)[+inp.dataset.i] = inp.dataset.i === '3' ? 1 : 0; d.sync(); fire(true); }; });
      d.sync = () => { const w = wheelData(key); drawWheel(cv, [w[0] / .6, w[1] / .6]); d.querySelectorAll('input').forEach(inp => inp.value = w[+inp.dataset.i]); };
      d.sync(); box.appendChild(d);
    }
    const ex = $('[data-g="wextra"]'); ex.innerHTML = '';
    for (const def of (wheelMode === 'log' ? LOG_RANGES.concat(WHEEL_EXTRA) : WHEEL_EXTRA)) { const r = sliderRow(def, getG, fire); ex.appendChild(r); }
    $('[data-g="wpost"]').checked = !!getG().wpost;
  }
  function drawCurve() {
    const cv = $('[data-g="curve"]'), x = cv.getContext('2d'), W = cv.width, H = cv.height; const hue = curCh.startsWith('hv'); const G = getG();
    x.clearRect(0, 0, W, H);
    if (hue) { const g = x.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${i * 60},70%,45%)`); x.globalAlpha = .35; x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
    x.strokeStyle = '#26262a'; x.lineWidth = 1; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * W / 4, 0); x.lineTo(i * W / 4, H); x.moveTo(0, i * H / 4); x.lineTo(W, i * H / 4); x.stroke(); }
    x.strokeStyle = '#444'; x.beginPath(); if (hue) { x.moveTo(0, H / 2); x.lineTo(W, H / 2); } else { x.moveTo(0, H); x.lineTo(W, 0); } x.stroke();
    for (const ch of hue ? [curCh] : ['m', 'r', 'g', 'b']) { if (ch !== curCh && JSON.stringify(G.curve[ch]) === JSON.stringify(FLAT)) continue;
      const ys = evalCurve(G.curve[ch]); x.strokeStyle = CH_COL[ch]; x.globalAlpha = ch === curCh ? 1 : .35; x.lineWidth = ch === curCh ? 3 : 2;
      x.beginPath(); for (let k = 0; k < 256; k++) { const px = k / 255 * W, py = H - ys[k] * H; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = CH_COL[curCh]; for (const [px, py] of G.curve[curCh]) { x.beginPath(); x.arc(px * W, H - py * H, 9, 0, 7); x.fill(); }
    x.fillStyle = '#a3a3a8'; x.font = '20px sans-serif'; if (curCh === 'hvh') x.fillText('↑ shift hue   ↓ shift back', 12, 26); if (curCh === 'hvs') x.fillText('↑ more saturated   ↓ less', 12, 26);
  }
  { const cv = $('[data-g="curve"]'); let drag = -1;
    const pos = e => { const r = cv.getBoundingClientRect(); return [Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1), Math.min(Math.max(1 - (e.clientY - r.top) / r.height, 0), 1)]; };
    const hit = p => getG().curve[curCh].findIndex(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .04);
    cv.onpointerdown = e => { const p = pos(e); let i = hit(p); const pts = getG().curve[curCh]; if (i < 0) { pts.push(p); pts.sort((a, b) => a[0] - b[0]); i = pts.indexOf(p); } drag = i; cv.setPointerCapture(e.pointerId); drawCurve(); fire(); };
    cv.onpointermove = e => { if (drag < 0) return; const pts = getG().curve[curCh]; const p = pos(e); const n = pts.length;
      const lo = drag > 0 ? pts[drag - 1][0] + .01 : 0, hi = drag < n - 1 ? pts[drag + 1][0] - .01 : 1;
      pts[drag] = [(drag === 0) ? 0 : (drag === n - 1) ? 1 : Math.min(Math.max(p[0], lo), hi), p[1]];
      if (curCh.startsWith('hv') && (drag === 0 || drag === n - 1)) { pts[0][1] = p[1]; pts[n - 1][1] = p[1]; }
      drawCurve(); fire(); };
    cv.onpointerup = () => { drag = -1; fire(true); };
    cv.ondblclick = e => { const pts = getG().curve[curCh]; const i = hit(pos(e)); if (i > 0 && i < pts.length - 1) { pts.splice(i, 1); drawCurve(); fire(true); } }; }
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.wm) { wheelMode = b.dataset.wm; el.querySelectorAll('[data-wm]').forEach(x => x.classList.toggle('on', x === b)); buildWheels(); }
    if (b.dataset.ch) { curCh = b.dataset.ch; el.querySelectorAll('[data-ch]').forEach(x => x.classList.toggle('on', x === b)); drawCurve(); }
    if (b.dataset.g === 'creset') { getG().curve[curCh] = (curCh.startsWith('hv') ? HFLAT : FLAT).map(p => p.slice()); drawCurve(); fire(true); }
    if (b.dataset.g === 'reset') { const G = getG(); const d = cloneG(GRADE0); for (const k of Object.keys(G)) delete G[k]; Object.assign(G, d); sync(); fire(true); } });
  $('[data-g="wpost"]').onchange = e => { getG().wpost = e.target.checked; fire(true); };
  function sync() { ensureGradeShape(getG()); rows.forEach(r => r.sync()); buildWheels(); drawCurve(); }
  buildWheels(); drawCurve();
  return { sync };
}

/* ---------------- scopes (waveform + vectorscope) from a canvas ---------------- */
export function drawScopes(src, wave, vec) {
  if (!src || !src.width) return; const w = 256, h = 128, tmp = drawScopes.c || (drawScopes.c = document.createElement('canvas')); tmp.width = w; tmp.height = h;
  const tx = tmp.getContext('2d', { willReadFrequently: true }); tx.drawImage(src, 0, 0, w, h); const px = tx.getImageData(0, 0, w, h).data;
  const wx = wave.getContext('2d'), WW = wave.width, WH = wave.height, acc = new Float32Array(WW * WH);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = 4 * (y * w + x); const Y = (.2126 * px[o] + .7152 * px[o + 1] + .0722 * px[o + 2]) / 255; const X = Math.floor(x / w * WW), YY = Math.floor((1 - Y) * (WH - 1)); acc[YY * WW + X] += 1; acc[YY * WW + Math.min(WW - 1, X + 1)] += 1; }
  const wimg = wx.createImageData(WW, WH); for (let i = 0; i < acc.length; i++) { const v = Math.min(255, acc[i] * 40); wimg.data[4 * i] = v * .55; wimg.data[4 * i + 1] = v; wimg.data[4 * i + 2] = v * .6; wimg.data[4 * i + 3] = 255; }
  wx.putImageData(wimg, 0, 0); wx.strokeStyle = 'rgba(255,255,255,.12)'; for (const g of [.1, .5, .9]) { wx.beginPath(); wx.moveTo(0, (1 - g) * WH); wx.lineTo(WW, (1 - g) * WH); wx.stroke(); }
  const vx = vec.getContext('2d'), S = vec.width, va = new Float32Array(S * S);
  for (let i = 0; i < w * h; i++) { const r = px[4 * i] / 255, g = px[4 * i + 1] / 255, b = px[4 * i + 2] / 255; const cb = -.1146 * r - .3854 * g + .5 * b, cr = .5 * r - .4542 * g - .0458 * b;
    const X = Math.round(S / 2 + cb * S * .9), Y = Math.round(S / 2 - cr * S * .9); if (X >= 0 && X < S && Y >= 0 && Y < S) va[Y * S + X] += 1; }
  const vimg = vx.createImageData(S, S); for (let i = 0; i < va.length; i++) { const v = Math.min(255, va[i] * 25); vimg.data[4 * i] = v * .7; vimg.data[4 * i + 1] = v; vimg.data[4 * i + 2] = v * .7; vimg.data[4 * i + 3] = 255; }
  vx.putImageData(vimg, 0, 0); vx.strokeStyle = 'rgba(255,255,255,.15)'; vx.beginPath(); vx.arc(S / 2, S / 2, S * .45, 0, 7); vx.stroke();
  const a = 123 * Math.PI / 180; vx.strokeStyle = 'rgba(255,168,0,.6)'; vx.beginPath(); vx.moveTo(S / 2, S / 2); vx.lineTo(S / 2 + Math.cos(a) * S * .45, S / 2 - Math.sin(a) * S * .45); vx.stroke();
}

/* ---------------- .cube writer ---------------- */
export function cubeText(name, comment, N, px, W) {
  let txt = `TITLE "${name}"\n# ${comment}\nLUT_3D_SIZE ${N}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n`;
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const o = 4 * (b * W + g * N + r);
    txt += `${Math.min(1, Math.max(0, px[o])).toFixed(6)} ${Math.min(1, Math.max(0, px[o + 1])).toFixed(6)} ${Math.min(1, Math.max(0, px[o + 2])).toFixed(6)}\n`; }
  return txt;
}

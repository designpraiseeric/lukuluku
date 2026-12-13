/* Lukuluku Stage — outdoor kit: roads, structures, land, vehicles and the far distance.
   Every piece is plain JSON (type, size [w, h, d], colour, a few options) like the rest of the set kit, so it
   saves, undoes, duplicates and exports. Sizes are metres: w across, h up, d along the piece. */
import * as THREE from './three.bundle.js';

export const OUTDOOR_KIT = {
  // ground and roads
  ground: { label: 'Ground (large)', size: [200, .02, 200], color: '#6f6a5c', cat: 'Ground & roads', opts: { surface: 'dirt' } },
  road: { label: 'Road (2 lanes)', size: [7, .06, 40], color: '#2b2c2e', cat: 'Ground & roads', opts: { lanes: 2 } },
  highway: { label: 'Highway (divided)', size: [24, .06, 80], color: '#2b2c2e', cat: 'Ground & roads', opts: { lanes: 3 } },
  junction: { label: 'Junction + zebra crossing', size: [14, .06, 14], color: '#2b2c2e', cat: 'Ground & roads' },
  pavement: { label: 'Pavement + kerb', size: [3, .15, 40], color: '#7d7a74', cat: 'Ground & roads' },
  bump: { label: 'Speed bump', size: [7, .1, .6], color: '#d8c13a', cat: 'Ground & roads' },
  barrier: { label: 'Concrete barrier', size: [.6, .8, 4], color: '#b9b6ae', cat: 'Ground & roads' },
  cone: { label: 'Traffic cone', size: [.35, .7, .35], color: '#ff6a1a', cat: 'Ground & roads' },
  // structures
  bridge: { label: 'Bridge / overpass', size: [16, 8, 60], color: '#9b978f', cat: 'Structures' },
  tunnel: { label: 'Tunnel / underpass', size: [12, 6.5, 40], color: '#8c8880', cat: 'Structures' },
  ramp: { label: 'Ramp', size: [4, 1.5, 8], color: '#8a8580', cat: 'Structures' },
  building: { label: 'Building (2–3 storeys)', size: [10, 8, 8], color: '#d8cdb4', cat: 'Structures', opts: { floors: 2 } },
  tower: { label: 'High-rise tower', size: [24, 90, 24], color: '#7e8a96', cat: 'Structures', opts: { floors: 28 } },
  rooftop: { label: 'Rooftop + parapet', size: [16, 1.1, 12], color: '#8f8a80', cat: 'Structures' },
  fence: { label: 'Fence / wall', size: [10, 2, .2], color: '#a39d92', cat: 'Structures' },
  billboard: { label: 'Billboard', size: [8, 9, .4], color: '#e4e0d6', cat: 'Structures' },
  pole: { label: 'Power pole', size: [.3, 9, .3], color: '#5a4a3a', cat: 'Structures' },
  // land
  hill: { label: 'Hill', size: [60, 12, 60], color: '#5f6e45', cat: 'Land', opts: { seed: 3, rough: .5 } },
  mountain: { label: 'Mountain', size: [400, 160, 300], color: '#6b665c', cat: 'Land', opts: { seed: 7, rough: .7 } },
  cliff: { label: 'Cliff edge / ledge', size: [60, 80, 60], color: '#5e6b40', cat: 'Land', opts: { seed: 5 } },
  water: { label: 'Water / lagoon', size: [300, .02, 300], color: '#1d3440', cat: 'Land' },
  sand: { label: 'Sand / beach', size: [80, .02, 40], color: '#c9b38a', cat: 'Land' },
  grass: { label: 'Grass patch', size: [30, .02, 30], color: '#4f6a34', cat: 'Land' },
  // vehicles
  keke: { label: 'Keke (tricycle)', size: [1.3, 1.75, 2.7], color: '#e3b21b', cat: 'Vehicles' },
  okada: { label: 'Okada (motorbike)', size: [.75, 1.1, 2.0], color: '#b0262b', cat: 'Vehicles' },
  truck: { label: 'Truck', size: [2.5, 3.4, 8], color: '#c25a2a', cat: 'Vehicles' },
  tanker: { label: 'Tanker', size: [2.5, 3.3, 11], color: '#d9d4c8', cat: 'Vehicles' },
  brt: { label: 'BRT bus', size: [2.55, 3.1, 12], color: '#2a4fa8', cat: 'Vehicles' },
  // the far distance
  skyline: { label: 'City skyline (backdrop)', size: [600, 90, 1], color: '#56606c', cat: 'Distance', opts: { seed: 11 } },
  ridgeline: { label: 'Mountains (backdrop)', size: [800, 140, 1], color: '#6c7482', cat: 'Distance', opts: { seed: 4 } },
};

/* ---------- helpers ---------- */
const rnd = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
function noise2(seed) {   // value noise with fbm
  const r = rnd(seed * 97 + 13), P = new Float32Array(256); for (let i = 0; i < 256; i++) P[i] = r();
  const h = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 255];
  const v = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - w) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * w; };
  return (x, y, oct = 5, rough = .5) => { let a = 1, f = 1, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * v(x * f, y * f); n += a; a *= rough; f *= 2.03; } return s / n; };
}
const texCache = new Map();
function canvasTex(key, w, h, draw, rep = [1, 1]) {
  const k = key + rep.join(); if (texCache.has(k)) return texCache.get(k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 8;
  texCache.set(k, t); return t;
}
function grit(base, kind) {   // asphalt, dirt, sand, grass, concrete detail
  return (g, w) => { g.fillStyle = base; g.fillRect(0, 0, w, w); const r = rnd(kind.length * 31);
    const n = kind === 'grass' ? 9000 : 6000;
    for (let i = 0; i < n; i++) { const v = r(); g.fillStyle = kind === 'grass' ? `rgba(${v > .5 ? '90,120,50' : '40,60,25'},.35)` : `rgba(${v > .5 ? 255 : 0},${v > .5 ? 255 : 0},${v > .5 ? 255 : 0},${kind === 'asphalt' ? .06 : .08})`;
      g.fillRect(r() * w, r() * w, 1 + r() * (kind === 'dirt' ? 3 : 2), 1 + r() * 2); }
    if (kind === 'asphalt') { g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * w, y = r() * w; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - .5) * 30; y += (r() - .5) * 30; g.lineTo(x, y); } g.stroke(); } }
  };
}
const SURF = { asphalt: '#2b2c2e', dirt: '#7a6a52', sand: '#c9b38a', grass: '#4f6a34', concrete: '#8f8b84' };
function surfaceMat(kind, color, w, d, tile = 4) {
  const t = canvasTex('surf' + kind + color, 256, 256, grit(color || SURF[kind] || '#777', kind), [Math.max(1, w / tile), Math.max(1, d / tile)]);
  return new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'asphalt' ? .92 : .97, color: 0xffffff });
}
function windowsTex(seed, cols, rows, wall, night, glass = '#2a3440') {
  return canvasTex(`win${seed}${cols}x${rows}${wall}${night}`, 512, 512, (g, W) => {
    g.fillStyle = wall; g.fillRect(0, 0, W, W); const r = rnd(seed), cw = W / cols, rh = W / rows;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const lit = night && r() < .35; g.fillStyle = lit ? (r() < .5 ? '#ffd79a' : '#cfe0ff') : glass;
      g.fillRect(x * cw + cw * .18, y * rh + rh * .22, cw * .64, rh * .56); if (!lit) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x * cw + cw * .18, y * rh + rh * .22, cw * .64, rh * .1); } }
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < rows; y++) g.fillRect(0, y * rh, W, 2);
  });
}
/* water: a tileable ripple normal map (integer-frequency waves, so it tiles) and a soft colour-variation map */
function waterNormalTex() { return canvasTex('waterN', 256, 256, (g, W) => {
  const waves = [[3, 1, .9, .3], [-2, 3, .7, 1.9], [5, -2, .45, 4.1], [1, 6, .35, 2.7], [-7, -3, .25, .6], [9, 4, .18, 5.2], [-4, 11, .12, 3.3]];
  const h = (x, y) => { let v = 0; for (const [a, b, amp, ph] of waves) v += amp * Math.sin(2 * Math.PI * (a * x + b * y) / W + ph); return v; };
  const img = g.createImageData(W, W), d = img.data, k = 1.6;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const dx = (h(x + 1, y) - h(x - 1, y)) * k, dy = (h(x, y + 1) - h(x, y - 1)) * k, n = Math.hypot(dx, dy, 1), i = (y * W + x) * 4;
    d[i] = (-dx / n * .5 + .5) * 255; d[i + 1] = (-dy / n * .5 + .5) * 255; d[i + 2] = (1 / n * .5 + .5) * 255; d[i + 3] = 255; }
  g.putImageData(img, 0, 0); }); }
function waterColourTex(color) { return canvasTex('waterC' + color, 256, 256, (g, W) => { const nz = noise2(21); const c = new THREE.Color(color); const img = g.createImageData(W, W), d = img.data;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = .82 + .36 * nz(x / 48, y / 48, 4, .55), i = (y * W + x) * 4; d[i] = Math.min(255, c.r * 255 * v); d[i + 1] = Math.min(255, c.g * 255 * v); d[i + 2] = Math.min(255, c.b * 255 * v); d[i + 3] = 255; }
  g.putImageData(img, 0, 0); }); }
function silhouetteTex(kind, seed, color, night) {   // far backdrops: skyline or mountain ridges, alpha cut out
  return canvasTex(`sil${kind}${seed}${color}${night}`, 2048, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H); const r = rnd(seed); g.fillStyle = color;
    if (kind === 'skyline') {
      let x = 0; while (x < W) { const bw = 20 + r() * 70, bh = H * (.15 + Math.pow(r(), 2) * .8); g.fillRect(x, H - bh, bw, bh);
        if (r() < .15) g.fillRect(x + bw * .45, H - bh - 30, 3, 30);   // antenna
        if (night) { for (let yy = H - bh + 6; yy < H - 6; yy += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 7) if (r() < .18) { g.fillStyle = r() < .6 ? '#ffd08a' : '#bcd4ff'; g.fillRect(xx, yy, 3, 4); } g.fillStyle = color; }
        x += bw + r() * 6; }
    } else {
      const n = noise2(seed); for (const [k, sh, a] of [[0, 1, .55], [1, .82, .8], [2, .64, 1]]) {
        g.fillStyle = color; g.globalAlpha = a; g.beginPath(); g.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) { const y = H - H * sh * (.25 + .75 * Math.pow(n(x / 380 + k * 7, k * 3, 5, .55), 1.6)); g.lineTo(x, y); }
        g.lineTo(W, H); g.fill(); } g.globalAlpha = 1;
    }
  });
}

/* ---------- builders: (g, o, h) where h = { B, Cy, std, emissive, night } ---------- */
export function buildOutdoor(T, g, o, H) {
  const { B, Cy, std, emissive } = H; const [w, h, d] = o.size; const opt = o.opts || {}; const night = !!H.night;
  const plane = (pw, pd, mat, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; g.add(m); return m; };
  const white = std('#e8e6df', .6), yellow = std('#e0b52a', .6);
  const dashes = (x, len, gap, width, mat, z0 = -d / 2, z1 = d / 2, y = h + .002) => { for (let z = z0 + len / 2; z < z1; z += len + gap) { const m = B(g, width, .004, len, mat, x, y, z); m.castShadow = false; } };
  switch (T) {
    case 'ground': case 'sand': case 'grass': {
      const kind = T === 'ground' ? (opt.surface || 'dirt') : T; plane(w, d, surfaceMat(kind, o.color, w, d, kind === 'grass' ? 3 : 6), .001); break; }
    case 'water': {   // rippled surface: the normal map scrolls (engine.updatePeople), so lights and the sun glint and move on it
      const nrm = waterNormalTex().clone(); nrm.colorSpace = THREE.NoColorSpace; nrm.needsUpdate = true; nrm.repeat.set(Math.max(1, w / 28), Math.max(1, d / 28));
      const col = waterColourTex(o.color).clone(); col.needsUpdate = true; col.repeat.set(Math.max(1, w / 60), Math.max(1, d / 60));
      const m = plane(w, d, new THREE.MeshStandardMaterial({ color: '#ffffff', map: col, normalMap: nrm, normalScale: new THREE.Vector2(.3, .3), roughness: .22, metalness: .3 }), .002); m.receiveShadow = true;
      g.userData.water = nrm; g.userData.waterMat = m.material; break; }
    case 'road': case 'highway': {
      const lanes = opt.lanes || (T === 'road' ? 2 : 3); const asph = surfaceMat('asphalt', o.color, w, d, 6);
      B(g, w, h, d, asph, 0, h / 2, 0).castShadow = false;
      if (T === 'road') { dashes(0, 3, 5, .12, white); for (const s of [-1, 1]) dashes(s * (w / 2 - .25), d, 0, .12, white); if (lanes > 2) for (let i = 1; i < lanes / 2; i++) for (const s of [-1, 1]) dashes(s * i * (w / lanes), 3, 6, .1, white); }
      else {   // two carriageways, median barrier, edge barriers
        const med = 1.2, cw = (w - med) / 2, lw = cw / lanes;
        B(g, med, .8, d, std('#b9b6ae', .85), 0, h + .4, 0);
        for (const s of [-1, 1]) { const c0 = s * (med / 2 + cw / 2);
          dashes(s * (med / 2 + .2), d, 0, .14, yellow); dashes(s * (w / 2 - .3), d, 0, .14, white);
          for (let i = 1; i < lanes; i++) dashes(c0 - s * cw / 2 + s * i * lw, 3, 9, .12, white);
          B(g, .5, .8, d, std('#b9b6ae', .85), s * (w / 2 + .25), h + .4, 0); }
      }
      break; }
    case 'junction': { const asph = surfaceMat('asphalt', o.color, w, d, 6); B(g, w, h, d, asph, 0, h / 2, 0).castShadow = false;
      for (const [rx, rz, ax] of [[0, d / 2 - 1.5, 'x'], [0, -d / 2 + 1.5, 'x'], [w / 2 - 1.5, 0, 'z'], [-w / 2 + 1.5, 0, 'z']]) for (let i = -5; i <= 5; i++) {   // zebra stripes
        const m = ax === 'x' ? B(g, .5, .004, 2.4, white, rx + i * 1, h + .002, rz) : B(g, 2.4, .004, .5, white, rx, h + .002, rz + i * 1); m.castShadow = false; }
      break; }
    case 'pavement': { const con = surfaceMat('concrete', o.color, w, d, 2); B(g, w, h, d, con, 0, h / 2, 0); B(g, .18, h + .02, d, std('#c9c5bc', .8), w / 2 - .09, (h + .02) / 2, 0);
      const r = rnd(5); for (let z = -d / 2 + 2; z < d / 2; z += 4 + r() * 3) { const m = B(g, .9, .004, .04, std('#000', 1), 0, h + .001, z); m.material.transparent = true; m.material.opacity = .25; } break; }
    case 'bump': { const m = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, d / 2, w, 16, 1, false, 0, Math.PI), std('#2b2c2e', .9)); m.rotation.z = Math.PI / 2; m.scale.set(h / (d / 2), 1, 1); m.castShadow = m.receiveShadow = true; g.add(m);
      for (let x = -w / 2 + .3; x < w / 2; x += .9) { const s = B(g, .35, .01, d * .9, std(o.color, .6), x, h * .98, 0); s.castShadow = false; } break; }
    case 'barrier': { const prof = [[-w / 2, 0], [w / 2, 0], [w * .22, h * .3], [w * .16, h], [-w * .16, h], [-w * .22, h * .3]];
      const sh = new THREE.Shape(prof.map(([x, y]) => new THREE.Vector2(x, y))); const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2);
      const m = new THREE.Mesh(geo, std(o.color, .85)); m.castShadow = m.receiveShadow = true; g.add(m); break; }
    case 'cone': { Cy(g, .02, w / 2 * .7, h, std(o.color, .5), 0, h / 2, 0); B(g, w, .03, w, std('#222', .7), 0, .015, 0); Cy(g, w * .2, w * .28, h * .15, std('#f2f2f2', .3), 0, h * .58, 0); break; }
    case 'bridge': {   // deck at height h with railings and piers every 20 m; ground-level is y = 0
      const deck = .9, asph = surfaceMat('asphalt', '#2b2c2e', w, d, 6);
      B(g, w, deck, d, std(o.color, .85), 0, h - deck / 2, 0); B(g, w - .6, .05, d, asph, 0, h + .025, 0);
      for (const s of [-1, 1]) { B(g, .35, 1.05, d, std(o.color, .85), s * (w / 2 - .18), h + .53, 0); for (let z = -d / 2 + 2; z < d / 2; z += 2.5) Cy(g, .04, .04, 1.0, std('#6b6f73', .4, .6), s * (w / 2 - .5), h + .5, z, 6); B(g, .08, .08, d, std('#6b6f73', .4, .6), s * (w / 2 - .5), h + 1.0, 0); }
      dashes(0, 3, 5, .12, white, -d / 2, d / 2, h + .06);
      for (let z = -d / 2 + 6; z < d / 2; z += 20) { B(g, w * .35, h - deck, 2.2, std(o.color, .9), 0, (h - deck) / 2, z); B(g, w * .9, .9, 2.4, std(o.color, .9), 0, h - deck - .45, z); }
      break; }
    case 'tunnel': {   // half-cylinder shell (open both ends) on low walls, with a lit strip
      const R = w / 2, wallH = Math.max(0, h - R), seg = 32;
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(R, R, d, seg, 1, true, -Math.PI / 2, Math.PI), std(o.color, .9)); shell.material.side = THREE.DoubleSide; shell.rotation.x = -Math.PI / 2; shell.position.y = wallH; shell.castShadow = shell.receiveShadow = true; g.add(shell);
      for (const s of [-1, 1]) B(g, .4, wallH, d, std(o.color, .9), s * (R + .2), wallH / 2, 0);
      B(g, w, .06, d, surfaceMat('asphalt', '#2b2c2e', w, d, 6), 0, .03, 0); dashes(0, 3, 5, .12, white, -d / 2, d / 2, .07);
      for (let z = -d / 2 + 2; z < d / 2; z += 4) { const l = B(g, .25, .06, 1.6, emissive('#ffb35a', night ? 2.5 : 1.5), 0, wallH + R - .08, z); l.castShadow = false; }
      break; }
    case 'ramp': { const geo = new THREE.BufferGeometry(); const hw = w / 2, hd = d / 2;
      const v = [-hw, 0, -hd, hw, 0, -hd, hw, h, hd, -hw, h, hd, -hw, 0, hd, hw, 0, hd];
      geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 2, 1, 0, 3, 2, 4, 3, 0, 1, 2, 5, 4, 5, 2, 4, 2, 3, 0, 1, 5, 0, 5, 4]); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, std(o.color, .9)); m.material.side = THREE.DoubleSide; m.castShadow = m.receiveShadow = true; g.add(m); break; }
    case 'building': case 'tower': {
      const floors = opt.floors || Math.max(1, Math.round(h / 3.2)), tall = T === 'tower', R = rnd((o.seed || 3) * 31 + Math.round(w * 7 + d * 13)), fh = h / floors;
      const winMat = (face, fw, nfl) => new THREE.MeshStandardMaterial({ map: windowsTex((o.seed || 3) + face, Math.max(2, Math.round(fw / (tall ? 3 : 3.5))), nfl, o.color, night, tall ? '#3a4c5c' : '#2e3338'),
        emissiveMap: night ? windowsTex((o.seed || 3) + face, Math.max(2, Math.round(fw / (tall ? 3 : 3.5))), nfl, '#000000', true, '#000000') : null, emissive: night ? new THREE.Color('#ffffff') : new THREE.Color(0), emissiveIntensity: night ? 1.4 : 0, roughness: tall ? .35 : .85, metalness: tall ? .3 : 0 });
      const roof = std(o.color, .9), trim = std(tall ? '#5d6670' : '#b8ae98', .85);
      const block = (bw, bh, bd, y0, nfl, face0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), [winMat(face0 + 1, bd, nfl), winMat(face0 + 3, bd, nfl), roof, roof, winMat(face0, bw, nfl), winMat(face0 + 2, bw, nfl)]); m.position.y = y0 + bh / 2; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
      if (!tall) {   // a Lagos 2–3 storey block: floor ledges, parapet, black water tanks and a stair hut on the roof, AC units on the walls
        block(w, h, d, 0, floors, 0);
        for (let f = 1; f < floors; f++) B(g, w + .24, .16, d + .24, trim, 0, f * fh, 0);
        B(g, w + .3, .25, d + .3, trim, 0, h + .12, 0); for (const s2 of [-1, 1]) { B(g, w + .3, .7, .14, trim, 0, h + .6, s2 * (d / 2 + .08)); B(g, .14, .7, d + .3, trim, s2 * (w / 2 + .08), h + .6, 0); }
        B(g, w * .4, .12, 1.4, std('#8a8070', .9), w * .15, 3.3, d / 2 + .7); B(g, w * .4, 1, .08, std('#6b6f73', .5, .5), w * .15, 3.9, d / 2 + 1.38);
        const tank = std('#141414', .55); const nt = 1 + Math.floor(R() * 2); for (let i = 0; i < nt; i++) { const tx = (R() - .5) * w * .6, tz = (R() - .5) * d * .6; Cy(g, .55, .6, 1.3, tank, tx, h + .25 + .65, tz); Cy(g, .2, .2, .12, tank, tx, h + 1.62, tz); B(g, 1.3, .25, 1.3, std('#7a7266', .9), tx, h + .25 + .12 - .12, tz); }
        B(g, 2.2, 2.3, 2.4, std(o.color, .9), -w / 2 + 1.6, h + 1.15, -d / 2 + 1.7);
        const ac = std('#d9d6cf', .6); for (let f = 1; f < floors; f++) for (let i = 0; i < 2; i++) if (R() < .55) { const fz = d / 2 + .25, x = (R() - .5) * (w - 1.5); B(g, .8, .55, .4, ac, x, f * fh + .55, fz); }
        for (let i = 0; i < floors; i++) if (R() < .5) { const s2 = R() < .5 ? -1 : 1; B(g, .4, .55, .8, ac, s2 * (w / 2 + .2), i * fh + fh * .55, (R() - .5) * (d - 1.5)); }
      } else {   // a tower in tiers: base, a stepped middle, a slimmer crown with a mast
        const tiers = [[1, .62], [.86, .25], [.68, .13]]; let y = 0, f0 = 0;
        tiers.forEach(([k, frac], i) => { const th = h * frac, nfl = Math.max(1, Math.round(floors * frac)); block(w * k, th, d * k, y, nfl, i * 4); B(g, w * k + .5, .5, d * k + .5, trim, 0, y + th, 0); y += th; f0 += nfl; });
        B(g, w * .4, 3.2, d * .4, std('#6d7680', .6), 0, h + 1.6, 0); Cy(g, .12, .2, 14, std('#9aa0a6', .4, .7), 0, h + 3.2 + 7, 0);
        if (night) { const red = new THREE.Mesh(new THREE.SphereGeometry(.35, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff2a2a', emissiveIntensity: 4 })); red.position.set(0, h + 3.2 + 14.2, 0); g.add(red); }
      }
      break; }
    case 'rooftop': {   // slab at roof level (y = 0 is the roof surface) with parapet, tanks, AC units
      B(g, w, .3, d, surfaceMat('concrete', o.color, w, d, 3), 0, -.15, 0);
      for (const [px, pz, pw, pd] of [[0, d / 2, w, .25], [0, -d / 2, w, .25], [w / 2, 0, .25, d], [-w / 2, 0, .25, d]]) B(g, pw, h, pd, std(o.color, .9), px, h / 2, pz);
      const r = rnd(o.seed || 2); for (let i = 0; i < 2; i++) { const x = -w / 2 + 2 + r() * (w - 4), z = -d / 2 + 2 + r() * (d - 4); B(g, 1.8, 1.6, 1.8, std('#2c4a7a', .5), x, 1.6 + .8, z); for (const sx of [-.8, .8]) for (const sz of [-.8, .8]) Cy(g, .05, .05, 1.6, std('#555', .5, .5), x + sx, .8, z + sz, 6); }
      for (let i = 0; i < 3; i++) { const x = -w / 2 + 1.5 + r() * (w - 3), z = -d / 2 + 1.5 + r() * (d - 3); B(g, 1, .7, .45, std('#cfcac0', .6), x, .35, z); }
      B(g, 1.2, 2.3, 1.2, std(o.color, .9), w / 2 - 1.2, 1.15, -d / 2 + 1.2);   // stair head
      break; }
    case 'fence': { const n = Math.max(2, Math.round(w / 3)); B(g, w, h, d, std(o.color, .9), 0, h / 2, 0); for (let i = 0; i <= n; i++) B(g, d * 1.6, h + .15, d * 1.6, std(o.color, .85), -w / 2 + i * w / n, (h + .15) / 2, 0); break; }
    case 'billboard': { const panelH = Math.min(h * .45, w / 2.2); Cy(g, .2, .25, h - panelH, std('#4a4f55', .5, .6), 0, (h - panelH) / 2, 0);
      const face = B(g, w, panelH, d, std('#222', .6), 0, h - panelH / 2, 0);
      const ad = canvasTex('ad' + o.color + (o.seed || 1), 512, 256, (c, W, H2) => { const r = rnd(o.seed || 1); c.fillStyle = o.color; c.fillRect(0, 0, W, H2); c.fillStyle = ['#d903ee', '#ffa800', '#1f7a7a', '#b8262b'][Math.floor(r() * 4)]; c.fillRect(0, H2 * .62, W, H2 * .38); c.fillStyle = '#1a1a1a'; c.fillRect(30, 40, W * .5, 26); c.fillRect(30, 80, W * .35, 18); c.beginPath(); c.arc(W * .78, H2 * .38, 60, 0, 7); c.fill(); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w * .96, panelH * .92), new THREE.MeshStandardMaterial({ map: ad, roughness: .6, emissive: night ? '#ffffff' : '#000', emissiveMap: night ? ad : null, emissiveIntensity: night ? .5 : 0 })); p.position.set(0, h - panelH / 2, d / 2 + .01); g.add(p); break; }
    case 'pole': { Cy(g, w / 2 * .7, w / 2, h, std(o.color, .9), 0, h / 2, 0); B(g, 2.2, .14, .14, std(o.color, .9), 0, h - .6, 0); for (const x of [-.9, 0, .9]) Cy(g, .05, .05, .15, std('#ddd', .4), x, h - .45, 0, 6);
      for (const x of [-.9, 0, .9]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 30, 4), std('#111', .6)); c.rotation.x = Math.PI / 2; c.position.set(x, h - .4, 0); g.add(c); } break; }
    case 'cliff': {   // ledge: flat top at y = 0 behind the edge (z < 0), a rock face dropping to -h in front
      const n = noise2(o.seed || 5), seg = 80, geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = z + (n(x / 9 + 3, 1, 4, .5) - .5) * 6;   // ragged edge line
        const y = e < 0 ? (n(x / 6, z / 6, 3, .5) - .5) * .25 * Math.min(1, -e / 2) : -h * Math.min(1, Math.pow(e / (d * .18), .7)) - (n(x / 4, z / 4, 5, .6) - .5) * 4 * Math.min(1, e);
        p.setY(i, y); }
      geo.computeVertexNormals(); const top = new THREE.Color(o.color), rock = new THREE.Color('#6a645a'), cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { const ny = geo.attributes.normal.getY(i); const c = top.clone().lerp(rock, Math.min(1, Math.max(0, (.9 - ny) * 4))); cols.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })); m.castShadow = m.receiveShadow = true; g.add(m); break; }
    case 'hill': case 'mountain': {
      const n = noise2(o.seed || 3), rough = opt.rough ?? .5, seg = T === 'mountain' ? 96 : 64;
      const geo = new THREE.PlaneGeometry(w, d, seg, seg); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, z = p.getZ(i) / d; const r = Math.hypot(x * 2, z * 2);
        let fall = Math.max(0, 1 - r); fall = fall * fall * (3 - 2 * fall);
        const nz = n(x * 4 + 10, z * 4 + 10, 6, rough); const peak = T === 'mountain' ? Math.pow(fall, 1.4) * (.55 + .9 * nz) : fall * (.6 + .6 * nz);
        p.setY(i, Math.max(0, h * Math.min(1.2, peak))); }
      geo.computeVertexNormals();
      const col = new THREE.Color(o.color), cols = new Float32Array(p.count * 3), snow = new THREE.Color('#eef0f2'), rock = new THREE.Color('#6a645a');
      for (let i = 0; i < p.count; i++) { const y = p.getY(i) / Math.max(h, 1e-3), ny = geo.attributes.normal.getY(i); const c = col.clone().lerp(rock, Math.min(1, Math.max(0, (.82 - ny) * 3))); if (T === 'mountain' && y > .78) c.lerp(snow, Math.min(1, (y - .78) * 6)); cols.set([c.r, c.g, c.b], i * 3); }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: T !== 'hill' })); m.castShadow = m.receiveShadow = true; g.add(m); break; }
    case 'keke': { const body = std(o.color, .4, .2); B(g, w, h * .55, d * .7, body, 0, .35 + h * .27, -.15); B(g, w * .92, .06, d * .8, std('#222', .5), 0, h, -.1); for (const s of [-1, 1]) Cy(g, .03, .03, h * .45, std('#222', .5, .5), s * w * .44, h * .78, -d * .35, 6);
      B(g, w * .45, .55, .6, body, 0, .7, d * .36); const wheel = (x, z) => { const t = Cy(g, .22, .22, .12, std('#111', .8), x, .22, z, 14); t.rotation.z = Math.PI / 2; }; wheel(0, d * .42); wheel(-w * .45, -d * .3); wheel(w * .45, -d * .3); break; }
    case 'okada': { const body = std(o.color, .35, .4); B(g, .3, .35, d * .55, body, 0, .65, 0); B(g, .32, .12, .7, std('#111', .6), 0, .88, -.2); Cy(g, .02, .02, .7, std('#999', .3, .8), 0, .9, d * .36, 6).rotation.z = Math.PI / 2;
      for (const z of [-d * .38, d * .38]) { const t = Cy(g, .3, .3, .1, std('#111', .8), 0, .3, z, 16); t.rotation.z = Math.PI / 2; } break; }
    case 'truck': case 'tanker': case 'brt': {
      const body = std(o.color, .45, .2), dark = std('#1b1e22', .3, .3), cabL = T === 'brt' ? 0 : 2.2;
      if (T === 'brt') { B(g, w, h - .45, d, body, 0, .45 + (h - .45) / 2, 0); B(g, w + .01, 1, d * .9, dark, 0, h * .62, 0); B(g, w + .01, h * .16, d, std('#e8e8e8', .5), 0, h * .25, 0); }
      else { B(g, w, h * .72, cabL, body, 0, .5 + h * .36, d / 2 - cabL / 2); B(g, w + .01, .8, .05, dark, 0, h * .62, d / 2 + .01); B(g, w * .98, .25, d - cabL, std('#333', .7), 0, .65, -cabL / 2);
        if (T === 'tanker') { const t = Cy(g, w * .5, w * .5, d - cabL - .3, std(o.color, .3, .6), 0, 1.0 + w * .5, -cabL / 2, 24); t.rotation.x = Math.PI / 2; }
        else B(g, w, h - .8, d - cabL - .2, std('#6b6f73', .7), 0, .8 + (h - .8) / 2, -cabL / 2 - .1); }
      const axles = T === 'brt' ? [d * .35, -d * .32] : [d / 2 - 1.2, -d / 2 + 1.5, -d / 2 + 2.9];
      for (const z of axles) for (const s of [-1, 1]) { const t = Cy(g, .5, .5, .35, std('#111', .8), s * (w / 2 - .15), .5, z, 16); t.rotation.z = Math.PI / 2; }
      break; }
    case 'skyline': case 'ridgeline': {
      const t = silhouetteTex(T === 'skyline' ? 'skyline' : 'ridge', o.seed || 11, o.color, night);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .1, fog: true, side: THREE.DoubleSide, toneMapped: true }));
      m.position.y = h / 2; m.userData.backdrop = true; g.add(m); g.userData.backdrop = true; break; }
  }
}

/* ---------- outdoor presets ---------- */
export function outdoorPresets(O) {
  return {
    bridge: {
      label: 'Bridge over the lagoon, golden hour', outdoor: 1, env: { sky: 'golden', ambient: .45, sun: { dir: [-1, .16, .5], color: '#ffae5c', I: 4 }, aerial: .5, span: 40 },
      desc: 'a long concrete bridge over a wide lagoon at golden hour, low sun behind the city skyline, slow traffic, fishermen’s canoes on the water',
      objects: () => [O('water', 0, 0, 0, { size: [900, .02, 900] }), O('bridge', 0, 0, 0, { size: [16, 8, 240] }),
        O('car', -3.5, 25, 0, { y: 8.05, color: '#c9c3b8' }), O('bus', 3.5, -30, 180, { y: 8.05, label: 'Danfo bus' }), O('car', 3.4, 15, 180, { y: 8.05, color: '#7a1c22' }), O('truck', -3.4, -55, 0, { y: 8.05 }),
        O('streetlight', -7.6, -10, 90, { y: 8.05, I: 0, on: false }), O('streetlight', -7.6, 30, 90, { y: 8.05, I: 0, on: false }),
        O('slab', 70, 40, 0, { size: [4, .6, 1.2], color: '#5a3a22', label: 'Canoe' }), O('skyline', 0, -420, 0, { size: [900, 110, 1] })],
      people: [{ name: 'Kunle', age: 'young', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'shirt_trousers', c1: 'white', c2: 'charcoal', hair: 'lowcut', pose: 'pockets', pos: [-6.9, 2], rotY: -90, y: 8.05, lookAt: 'none' },
        { name: 'Tope', age: 'young', sex: 'f', skin: 's4', heritage: 'yoruba', costume: 'ankara_dress', c1: 'orange', c2: 'teal', hair: 'braids', pose: 'relaxed', pos: [-6.9, 3.1], rotY: -110, y: 8.05, lookAt: 'Kunle' }],
      cam: { frame: ['Kunle', 'Tope'], size: 'WS', O: 'O2', az: 40 }, look: { L: 'L12', H: 'H0', C: 'C1' },
    },
    expressway: {
      label: 'Expressway at dusk', outdoor: 1, env: { sky: 'dusk', ambient: .25, aerial: .7, span: 40 },
      desc: 'a busy six-lane expressway at dusk on the edge of Lagos: tanker trucks, a BRT bus, danfos, billboards and streetlights flickering on, a pedestrian bridge in the distance',
      objects: () => [O('ground', 0, 0, 0, { size: [600, .02, 600], opts: { surface: 'dirt' } }), O('highway', 0, 0, 0, { size: [24, .06, 300] }), O('pavement', 14, 0, 0, { size: [3, .15, 300] }),
        O('tanker', 6.5, -20, 180), O('brt', -6.5, 10, 0), O('bus', 2.6, 30, 180, { label: 'Danfo bus' }), O('car', -2.6, -15, 0, { color: '#c9c3b8' }), O('car', -9.8, 40, 0, { color: '#1d2a4a' }), O('truck', 9.8, 60, 180),
        ...[-120, -80, -40, 0, 40, 80, 120].map(z => O('streetlight', 12.6, z, 90, { I: 160 })),
        O('billboard', 22, -30, -30, { size: [10, 11, .4], color: '#e9dfc8', seed: 2 }), O('billboard', -20, 50, 30, { size: [8, 9, .4], color: '#d9e1ea', seed: 5 }),
        O('bridge', 0, -160, 90, { size: [5, 6.5, 60], label: 'Pedestrian bridge' }), O('skyline', 0, -500, 0, { size: [1200, 80, 1] })],
      people: [{ name: 'Bayo', age: 'adult', sex: 'm', skin: 's2', heritage: 'yoruba', costume: 'uniform', c1: 'maroon', c2: 'khaki', hair: 'lowcut', pose: 'point', pos: [14, 9], rotY: -90, y: .15, lookAt: 'none' }],
      cam: { pos: [16.5, 1.6, 22], target: [5, 2.5, -40], O: 'O2' }, look: { L: 'L12', H: 'H1', C: 'C2' },
    },
    tunnel: {
      label: 'Underpass at night', outdoor: 1, env: { sky: 'night', ambient: .02, span: 30 },
      desc: 'a long concrete underpass at night lit by sodium strip lights, a lone car passing, graffiti on the walls, wet asphalt',
      objects: () => [O('ground', 0, 0, 0, { size: [200, .02, 200], opts: { surface: 'asphalt' }, color: '#232426' }), O('tunnel', 0, 0, 0, { size: [12, 6.5, 80] }),
        ...[-30, -15, 0, 15, 30].map(z => O('tube', 0, z, 0, { hang: 6.0, I: 400, kelvin: 2000, label: 'Sodium strip' })),
        O('car', 2.6, -20, 180, { color: '#7a1c22' }), O('barrier', -5.6, 0, 0, { size: [.6, .8, 60] })],
      people: [{ name: 'Ifeoma', age: 'young', sex: 'f', skin: 's3', heritage: 'igbo', costume: 'hoodie', c1: 'charcoal', c2: 'black', hair: 'cornrows', pose: 'walk', pos: [-1.6, 3], rotY: 0, lookAt: 'none' }],
      cam: { pos: [.6, 1.55, -5.5], target: [-1.6, 1.3, 4], O: 'O1' }, look: { L: 'LX', H: 'H1', C: 'C5' },
    },
    rooftop: {
      label: 'Rooftop at night', outdoor: 1, env: { sky: 'night', ambient: .32, span: 25 },
      desc: 'a flat concrete rooftop at night above Lagos Island, water tanks and AC units, the city skyline glittering behind, a warm work lamp',
      objects: () => [O('rooftop', 0, 0, 0, { size: [16, 1.1, 12] }), O('tower', -40, -60, 0, { size: [22, 70, 22], y: -40 }), O('tower', 35, -90, 0, { size: [26, 95, 26], y: -40 }),
        O('building', 25, -25, 0, { size: [14, 9, 10], y: -40 }), O('skyline', 0, -400, 0, { size: [1000, 120, 1], y: -40 }),
        O('floorlamp', 1.7, -2.1, 0, { label: 'Work lamp', I: 9, stops: 2 }), O('stool', 1.5, 1.2, 0)],
      people: [{ name: 'Dayo', age: 'young', sex: 'm', skin: 's3', heritage: 'yoruba', costume: 'jacket_jeans', c1: 'charcoal', c2: 'denim', hair: 'twists', pose: 'arms_crossed', pos: [-.4, -3.4], rotY: 30, lookAt: 'Zainab' },
        { name: 'Zainab', age: 'young', sex: 'f', skin: 's5', heritage: 'hausa', costume: 'kaftan', c1: 'navy', c2: 'gold', headwear: 'hijab', pose: 'stand', pos: [.9, -3.1], rotY: -40, lookAt: 'Dayo' }],
      cam: { frame: ['Dayo', 'Zainab'], size: 'MWS', O: 'O2', az: -15 }, look: { L: 'L8', H: 'H0', C: 'C5' },
    },
    overlook: {
      label: 'Mountain overlook, morning', outdoor: 1, env: { sky: 'day', ambient: .6, sun: { dir: [.5, .55, .6], color: '#fff2dc', I: 3.2 }, aerial: .3, span: 40 },
      desc: 'a rocky overlook high on the Obudu plateau in the morning, green ridges falling away into haze, mountains on the horizon',
      objects: () => [O('cliff', 0, 0, 0, { size: [120, 140, 80], color: '#5e6b40', opts: { seed: 5 }, label: 'Ledge' }), O('grass', 0, 900, 0, { size: [4000, .02, 2000], y: -160, label: 'Valley floor' }),
        O('hill', -90, 220, 0, { size: [260, 70, 200], y: -140, color: '#4f6a34', opts: { seed: 9, rough: .55 } }), O('hill', 140, 330, 0, { size: [320, 90, 240], y: -150, color: '#4f6a34', opts: { seed: 4, rough: .55 } }),
        O('mountain', 260, 1500, 0, { size: [900, 300, 500], y: -160, opts: { seed: 7 } }), O('ridgeline', 0, 2400, 0, { size: [4400, 330, 1], y: -160, color: '#8a94a4' }), O('tree', -9, -12, 0, { size: [3, 6, 3] })],
      people: [{ name: 'Ngozi', age: 'adult', sex: 'f', skin: 's4', heritage: 'igbo', costume: 'jacket_jeans', c1: 'olive', c2: 'denim', hair: 'braids', pose: 'stand', pos: [0, -4], rotY: 10, lookAt: 'none' }],
      cam: { pos: [-3.2, 1.75, -9.5], target: [3, 0, 40], O: 'O2' }, look: { L: 'L13', H: 'H0', C: 'C1' },
    },
    marketroad: {
      label: 'Market road, midday', outdoor: 1, env: { sky: 'day', ambient: .55, sun: { dir: [.3, .9, .2], color: '#fff6e8', I: 4.5 }, aerial: .4, span: 35 },
      desc: 'a busy market road at midday in Lagos: stalls with umbrellas lining both sides, keke and okada weaving through, a danfo loading passengers, two-storey buildings with balconies',
      objects: () => [O('ground', 0, 0, 0, { size: [300, .02, 300], opts: { surface: 'dirt' } }), O('road', 0, 0, 0, { size: [8, .06, 120] }),
        O('pavement', -5.5, 0, 0, { size: [3, .15, 120] }), O('pavement', 5.5, 0, 180, { size: [3, .15, 120] }),
        ...[-24, -12, 0, 12, 24].flatMap((z, i) => [O('stall', -6.2, z, 90, { color: ['#2a5fa8', '#c25a2a', '#1f7a4a'][i % 3] }), O('stall', 6.2, z + 6, -90, { color: ['#c99a2e', '#2a5fa8', '#b8262b'][i % 3] })]),
        ...[-30, -10, 10, 30].flatMap(z => [O('building', -13, z, 90, { size: [10, 8, 8], color: ['#d8cdb4', '#cfd6c4', '#e0c9b0', '#c9c3b8'][Math.abs(z / 10) % 4 | 0], seed: z + 40 }), O('building', 13, z + 5, -90, { size: [10, 7, 8], color: '#d3c8ae', seed: z + 70 })]),
        O('keke', 1.8, -4, 180), O('okada', -1.6, 6, 0), O('okada', 2.2, 14, 180, { color: '#1d2a4a' }), O('bus', -2, 22, 0, { label: 'Danfo bus' }), O('pole', -7.8, -18, 0), O('pole', -7.8, 18, 0)],
      people: [{ name: 'Mama Nkechi', age: 'adult', sex: 'f', skin: 's2', heritage: 'igbo', costume: 'buba_iro', c1: 'white', c2: 'red', headwear: 'wrap', pose: 'point', pos: [-4.6, 1], rotY: 90, lookAt: 'Sule' },
        { name: 'Sule', age: 'young', sex: 'm', skin: 's3', heritage: 'hausa', costume: 'jalabiya', c1: 'sky blue', headwear: 'cap', pose: 'carry', pos: [-2.8, 2.2], rotY: -100, lookAt: 'Mama Nkechi' },
        { name: 'Chidi', age: 'teen', sex: 'm', skin: 's3', heritage: 'igbo', costume: 'tee_jeans', c1: 'red', c2: 'denim', hair: 'afro', pose: 'walk', pos: [3.8, -3], rotY: 180, lookAt: 'none' }],
      cam: { frame: ['Mama Nkechi', 'Sule'], size: 'MWS', O: 'O2', az: 30 }, look: { L: 'L14', H: 'H0', C: 'C1' },
    },
  };
}

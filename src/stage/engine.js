/* Lukuluku Stage — engine: scene graph from the document, look rigs, DOF, post, picking, passes. */
import * as THREE from './three.bundle.js';
import { CATALOG as CAT } from './catalog.js';
import { Post, lutTexture } from './post.js';
import { buildPerson, applyPose, lookAtPoint, defaultPerson } from './characters.js';
import { attachReal, detachReal } from './real.js';
import { buildObject, KIT, setBuildNight } from './sets.js';
import { setOnLocationLoaded } from './locations.js';
import { sensorOf, exposureEV, focalOf, dofStop } from './exposure.js';

export const OPTICS = { O5: { f: 14, N: 4, fisheye: .32 }, O2: { f: 24, N: 8 }, O1: { f: 40, N: 2.8 }, O7: { f: 50, N: 2, bokeh: 'hex' }, O4: { f: 50, N: 2.8, bokeh: 'oval', ana: 1 }, O6: { f: 85, N: 1.4 }, O3: { f: 135, N: 2.8 } };
export const SENSOR_W = 24.89;
const D2R = Math.PI / 180;

const DOF_FS = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex,dep; uniform float near,far,zf,k,expo,barrel,shape,maxR; uniform vec2 px;
float lz(vec2 u){float d=texture(dep,u).x; return near*far/(far-d*(far-near));}
float coc(float z){return min(k*abs(z-zf)/z*.5,maxR);}
vec2 bd(vec2 u){ if(barrel<=0.) return u; vec2 d=(u-.5)*vec2(1.,px.x/px.y); float r2=dot(d,d); d*=1.-barrel*r2; return d/vec2(1.,px.x/px.y)+.5; }
vec2 shp(float a,float r){ vec2 p=vec2(cos(a),sin(a))*r;
 if(shape>.5&&shape<1.5){ float s=3.14159/3.; float aa=mod(a,s)-s*.5; p*=cos(s*.5)/cos(aa); }
 if(shape>1.5){ p.x*=.55; }
 return p; }
void main(){ vec2 u0=bd(uv); if(u0.x<0.||u0.y<0.||u0.x>1.||u0.y>1.){o=vec4(0,0,0,1);return;}
 float z0=lz(u0), c0=k>0.?coc(z0):0.; vec3 acc=texture(tex,u0).rgb; float w=1.;
 if(c0>.6){ for(int i=1;i<72;i++){ float fi=float(i); float r=sqrt(fi/72.)*c0; vec2 u=u0+shp(fi*2.39996,r)*px;
   float z=lz(u); float cs=coc(z); float wt=(z<z0)?step(r,cs+1.):1.; vec3 s=texture(tex,u).rgb; wt*=1.+min(dot(s,vec3(.3)),8.)*.25; acc+=s*wt; w+=wt; } }
 o=vec4(acc/w*exp2(expo),1.); }`;
const VS = `in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;

export class Engine {
  constructor(canvas) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.setPixelRatio(1);
    this.canvas = canvas; this.post = new Post(R); this.scene = new THREE.Scene(); this.helpers = new THREE.Scene();
    this.shotCam = new THREE.PerspectiveCamera(40, 16 / 9, .05, 200); this.editCam = new THREE.PerspectiveCamera(50, 16 / 9, .05, 300);
    this.editCam.position.set(6, 6, 8); this.view = 'shot'; this.quality = 1; this.ents = new Map(); this.lutId = null;
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.dofM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: DOF_FS, depthTest: false, depthWrite: false,
      uniforms: { tex: { value: null }, dep: { value: null }, near: { value: .05 }, far: { value: 200 }, zf: { value: 2 }, k: { value: 0 }, expo: { value: 0 }, barrel: { value: 0 }, shape: { value: 0 }, maxR: { value: 24 }, px: { value: new THREE.Vector2() } } });
    this.dofS = new THREE.Scene(); const q = new THREE.Mesh(tri, this.dofM); q.frustumCulled = false; this.dofS.add(q); this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // rig lights
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0); this.scene.add(this.hemi);
    this.rig = []; for (let i = 0; i < 4; i++) { const s = new THREE.SpotLight(0xffffff, 0, 0, .5, .5, 2); s.castShadow = i < 2; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0003; s.shadow.normalBias = .01; this.scene.add(s, s.target); this.rig.push(s); }
    this.sun = new THREE.DirectionalLight(0xffffff, 0); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const sc = this.sun.shadow.camera; sc.left = sc.bottom = -9; sc.right = sc.top = 9; sc.near = .5; sc.far = 60; this.sun.shadow.bias = -.0004; this.scene.add(this.sun, this.sun.target);
    this.point = new THREE.PointLight(0xff9a3a, 0, 0, 2); this.point.castShadow = true; this.point.shadow.mapSize.set(1024, 1024); this.scene.add(this.point);
    // haze helpers
    this.shaftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { col: { value: new THREE.Color() }, k: { value: 0 } },
      vertexShader: `varying float vY; varying vec3 vN,vV; void main(){vY=uv.y; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform vec3 col; uniform float k; varying float vY; varying vec3 vN,vV; void main(){ float e=pow(abs(dot(vN,vV)),2.); gl_FragColor=vec4(col*k*e*smoothstep(0.,.5,vY),1.);}` });
    this.shafts = new THREE.Group(); this.scene.add(this.shafts); this.glows = new THREE.Group(); this.scene.add(this.glows);
    this.glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
    // editor helpers
    this.grid = new THREE.GridHelper(40, 40, 0x555555, 0x333333); this.grid.material.opacity = .35; this.grid.material.transparent = true; this.helpers.add(this.grid);
    this.camHelper = new THREE.CameraHelper(this.shotCam); this.helpers.add(this.camHelper);
    this.selBox = new THREE.BoxHelper(undefined, 0xffa800); this.selBox.visible = false; this.helpers.add(this.selBox);
    this.rt = null; this.size = '';
  }

  /* ---------- document → scene ---------- */
  load(doc) {
    setOnLocationLoaded(() => { this.dirty = true; this.applyLook(); });   // keeps every person and object that is unchanged since the current doc, so undo and redo only rebuild what changed
    const prev = this.doc, night = (d) => d && d.env && (d.env.sky === 'night' || d.env.sky === 'dusk');
    const was = new Map(); if (prev && prev !== doc) for (const x of [...prev.objects, ...prev.people]) was.set(x.id, JSON.stringify(x));
    const nightSame = prev && night(prev) === night(doc);
    this.doc = doc; const keep = new Set();
    for (const x of [...doc.objects, ...doc.people]) { const e = this.ents.get(x.id); if (e && was.get(x.id) === JSON.stringify(x) && (x.age || nightSame)) { keep.add(x.id); if (x.age) e.userData.p = x; } }
    for (const [id, e] of [...this.ents]) if (!keep.has(id)) { this.scene.remove(e); e.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.ents.delete(id); }
    for (const o of doc.objects) if (!keep.has(o.id)) this.addEnt(o, false);
    for (const p of doc.people) if (!keep.has(p.id)) this.addEnt(p, true);
    if (this.selected && !this.ents.has(this.selected)) this.select(null);
    this.applyLook(); this.applyCam();
  }
  addEnt(d, person) {
    if (!person) setBuildNight(this.doc?.env?.sky === 'night' || this.doc?.env?.sky === 'dusk');
    const g = person ? buildPerson(d) : buildObject(d);
    if (person) { g.position.set(d.pos[0], d.y || 0, d.pos[1]); g.rotation.y = (d.rotY || 0) * D2R; g.scale.setScalar(d.scale || 1); }
    g.userData.id = d.id; g.userData.isPerson = person; g.traverse(o => o.userData.owner = d.id);
    if (person && this.doc.realPeople !== false) { this.pendingReal = (this.pendingReal || 0) + 1; attachReal(g).then(ok => { if (ok) { this.dirty = true; if (this.selected === d.id) this.select(d.id); } }).catch(e => console.warn('realistic person', e)).finally(() => { this.pendingReal--; this.onReal && this.onReal(this.pendingReal); }); }
    this.scene.add(g); this.ents.set(d.id, g); return g;
  }
  rebuild(id) { const d = this.find(id); if (!d) return; const old = this.ents.get(id); if (old) this.scene.remove(old); const g = this.addEnt(d, !!d.age); this.applyLook(); if (this.selected === id) this.select(id); return g; }
  remove(id) { const e = this.ents.get(id); if (e) this.scene.remove(e); this.ents.delete(id); if (this.selected === id) this.select(null); this.applyLook(); }
  find(id) { return this.doc.objects.find(o => o.id === id) || this.doc.people.find(p => p.id === id); }
  person(name) { return this.doc.people.find(p => p.name === name); }
  headPos(p) { const g = this.ents.get(p.id); if (!g) return null; g.updateMatrixWorld(true); const J = g.userData.J; return J.eyeL.getWorldPosition(new THREE.Vector3()).add(J.eyeR.getWorldPosition(new THREE.Vector3())).multiplyScalar(.5); }

  /* ---------- camera ---------- */
  applyCam() {
    const c = this.doc.cam, O = OPTICS[c.O || this.doc.look.O] || OPTICS.O1, ar = parseFloat(this.doc.look.A);
    this.shotCam.position.fromArray(c.pos); this.shotCam.up.set(0, 1, 0); this.shotCam.lookAt(new THREE.Vector3().fromArray(c.target));
    if (c.roll) this.shotCam.rotateZ(c.roll * D2R);
    const hfov = 2 * Math.atan(sensorOf(c) / 2 / focalOf(c, O)) * (O.fisheye && !c.kit && !c.plens ? 1.18 : 1), vfov = 2 * Math.atan(Math.tan(hfov / 2) / ar);
    this.shotCam.fov = vfov / D2R; this.shotCam.aspect = ar; this.shotCam.updateProjectionMatrix(); this.camHelper.update();
  }
  focusDistance() {
    const c = this.doc.cam; if (c.focusDist) return c.focusDist;
    const p = this.focusPerson(); const hp = p && this.headPos(p);
    return hp ? hp.distanceTo(this.shotCam.position) : new THREE.Vector3().fromArray(c.target).distanceTo(this.shotCam.position);
  }
  focusPerson() { const c = this.doc.cam; let p = c.focus && this.person(c.focus); if (p) return p;
    // nearest person to the centre of frame
    let best = null, bs = 1e9; for (const q of this.doc.people) { const h = this.headPos(q); if (!h) continue; const v = h.clone().project(this.shotCam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) continue; const s = Math.hypot(v.x, v.y * .7) + h.distanceTo(this.shotCam.position) * .05; if (s < bs) { bs = s; best = q; } } return best; }

  /* ---------- outdoor: sky dome, long camera range, wide sun shadows ---------- */
  outdoorRange(env) {
    const big = !!env.span;
    for (const c of [this.shotCam, this.editCam]) { const near = big ? .1 : .05, far = big ? 4000 : (c === this.shotCam ? 200 : 300); if (c.near !== near || c.far !== far) { c.near = near; c.far = far; c.updateProjectionMatrix(); } }
    const sc = this.sun.shadow.camera, r = big ? env.span : 9; sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.far = big ? env.span * 4 : 60; sc.updateProjectionMatrix();
    this.sun.shadow.mapSize.set(big ? 4096 : 2048, big ? 4096 : 2048); if (this.sun.shadow.map && this.sun.shadow.map.width !== this.sun.shadow.mapSize.x) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
    this.sun.shadow.bias = big ? -.0008 : -.0004; this.sun.shadow.normalBias = big ? .04 : 0;
    if (!this.skyDome) {
      const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, gnd: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } },
        vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_Position = p.xyww; }`,
        fragmentShader: `uniform vec3 zen,hor,gnd,sunDir,sunCol; varying vec3 vD; void main(){ vec3 d = normalize(vD); float y = d.y;
          vec3 c = y > 0. ? mix(hor, zen, pow(clamp(y,0.,1.), .45)) : mix(hor, gnd, clamp(-y*6.,0.,1.));
          float s = max(dot(d, normalize(sunDir)), 0.); c += sunCol * (pow(s, 900.) * 40. + pow(s, 12.) * .35);
          gl_FragColor = vec4(c, 1.); }` });
      this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), m); this.skyDome.frustumCulled = false; this.skyDome.renderOrder = -1; this.skyDome.userData.noPick = true; this.skyDome.userData.horizon = new THREE.Color(); this.scene.add(this.skyDome);
    }
    const SK = { day: ['#4f7fc0', '#cfdcea', '#6f6a5c'], golden: ['#5f7aa8', '#f2b47a', '#5a4a3c'], dusk: ['#1c2244', '#d98a6a', '#2a2420'], night: ['#020309', '#0e1424', '#050505'] }[env.sky];
    this.skyOn = big && !!SK; this.skyDome.visible = this.skyOn;
    if (this.skyDome.visible) { const u = this.skyDome.material.uniforms, k = env.sky === 'night' ? 1 : env.sky === 'dusk' ? .6 : 1.2;
      u.zen.value.set(SK[0]).convertSRGBToLinear().multiplyScalar(k); u.hor.value.set(SK[1]).convertSRGBToLinear().multiplyScalar(k); u.gnd.value.set(SK[2]).convertSRGBToLinear().multiplyScalar(k);
      this.skyDome.userData.horizon.copy(u.hor.value);
      if (env.sun && env.sky !== 'night') { u.sunDir.value.fromArray(env.sun.dir).normalize(); u.sunCol.value.set(env.sun.color).convertSRGBToLinear().multiplyScalar(env.sky === 'golden' ? .8 : .5); } else u.sunCol.value.setRGB(0, 0, 0);
      this.scene.background = null; }
    this.skyEnv = this.skyOn ? this.makeSkyEnv(SK, env) : null;
  }
  /* a small equirect sky (zenith, horizon, ground, sun) for water to reflect; only water uses it, so no other look changes */
  makeSkyEnv(SK, env) { const k = `${env.sky}|${(env.sun && env.sun.dir || []).join()}`; if (this._skyEnvKey === k && this._skyEnv) return this._skyEnv;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, SK[0]); gr.addColorStop(.47, SK[1]); gr.addColorStop(.5, SK[1]); gr.addColorStop(.56, SK[2]); gr.addColorStop(1, SK[2]); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    if (env.sun && env.sky !== 'night') { const d = new THREE.Vector3().fromArray(env.sun.dir).normalize(), u = (.5 + Math.atan2(d.z, d.x) / (2 * Math.PI)) * 512, v = (.5 - Math.asin(d.y) / Math.PI) * 256;
      const sg = g.createRadialGradient(u, v, 0, u, v, 60); sg.addColorStop(0, env.sun.color || '#fff2dc'); sg.addColorStop(.12, (env.sun.color || '#fff2dc') + 'cc'); sg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sg; g.fillRect(0, 0, 512, 256); }
    const t = new THREE.CanvasTexture(cv); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; if (this._skyEnv) this._skyEnv.dispose(); this._skyEnvKey = k; this._skyEnv = t; return t; }
  skyFollow(cam) { if (this.skyDome && this.skyDome.visible) this.skyDome.position.copy(cam.position); }

  /* ---------- look: lighting rigs, practicals, haze ---------- */
  async applyLook() {
    const L = this.doc.look, env = this.doc.env || {}; this.applyCam();
    const sky = { night: '#04060b', day: '#8fa9c8', golden: '#b8a08c', dusk: '#3a3550', studio: '#0a0a0a' }[env.sky] || '#000';
    this.scene.background = new THREE.Color(sky).convertSRGBToLinear().multiplyScalar(env.sky === 'night' || env.sky === 'studio' ? 1 : .55);
    this.outdoorRange(env);
    for (const s of this.rig) { s.intensity = 0; s.visible = false; } this.sun.intensity = 0; this.point.intensity = 0; this.hemi.intensity = env.ambient || 0;
    this.hemi.color.set(env.sky === 'night' ? '#4a5a7a' : '#cfd8e6'); this.hemi.groundColor.set('#3a3028');
    // subject frame: focus person or target
    const fp = L.rigAt ? this.person(L.rigAt) : this.focusPerson(); const S = (fp && this.headPos(fp)) || new THREE.Vector3().fromArray(L.rigTarget || this.doc.cam.target);
    const camP = L.rigFrom ? new THREE.Vector3().fromArray(L.rigFrom) : this.shotCam.position.clone(); const toCam = camP.clone().sub(S); toCam.y = 0; if (toCam.lengthSq() < 1e-4) toCam.set(0, 0, 1); toCam.normalize();
    const place = (az, el, dist) => { const d = toCam.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), az * D2R); return S.clone().addScaledVector(d, dist * Math.cos(el * D2R)).add(new THREE.Vector3(0, dist * Math.sin(el * D2R), 0)); };
    const spot = (i, az, el, E, col, pen = .5, ang = .35, dist = 2.2, shadowR = 3) => { const s = this.rig[i]; s.position.copy(place(az, el, dist)); s.target.position.copy(S).add(new THREE.Vector3(0, -.15, 0)); s.intensity = E * dist * dist; s.color.set(col); s.penumbra = pen; s.angle = ang; s.shadow.radius = shadowR; s.visible = true; return s; };
    const sunD = env.span ? Math.max(25, env.span * 1.6) : 25; const sunAt = (az, el, E, col) => { this.sun.position.copy(place(az, el, sunD)); this.sun.target.position.copy(S); this.sun.intensity = E; this.sun.color.set(col); };
    let prac = 1, hazeTint = '#8a8278';
    switch (L.L) {
      case 'LX': prac = 1; this.hemi.intensity = Math.max(this.hemi.intensity, .02); break;
      case 'L1': spot(0, 30, 25, 9, '#fff4e8', 1, .5, 2.4, 10); spot(1, -40, 10, 6, '#fff4e8', 1, .6, 2.4); spot(2, 160, 45, 6, '#fff0e0', .8, .4, 2.2); this.hemi.intensity = Math.max(this.hemi.intensity, .9); prac = .5; break;
      case 'L7': spot(0, 52, 35, 10, '#fff4ec', .45, .3, 2.3, 3); spot(1, -40, 5, 2.2, '#fff0e0', 1, .5); spot(2, 150, 40, 7, '#fff0dd', .6, .3); this.hemi.intensity *= .6; prac = .7; break;
      case 'L3': spot(0, 78, 12, 7, '#eef0ff', 1, .6, 2.6, 14); spot(1, -60, 5, 2.2, '#ffe6c8', 1, .6); prac = 1.1; this.hemi.intensity = Math.max(this.hemi.intensity, .15); hazeTint = '#9aa0aa'; break;
      case 'L9': spot(0, 15, 78, 6, '#e3f2dd', 1, .8, 2.4, 12); spot(1, -165, 75, 5, '#e3f2dd', 1, .8, 2.4, 12); this.hemi.intensity = .35; this.hemi.color.set('#d6e8d0'); prac = 1.4; hazeTint = '#8f9a88'; break;
      case 'L10': { const p = this.point; p.position.copy(place(18, -15, .55)); p.intensity = 2.2 * .3; p.color.set('#ff9030'); prac = 1; this.hemi.intensity = 0; hazeTint = '#4a2a14'; this.candle = p; break; }
      case 'L2': spot(0, 72, 20, 12, '#fff0dc', .3, .22, 2.2, 2); this.hemi.intensity = 0; prac = .15; hazeTint = '#3a332c'; break;
      case 'L4': spot(0, 5, 80, 12, '#fff2e0', .3, .22, 2.4, 2); this.hemi.intensity = .01; prac = .3; break;
      case 'L8': spot(0, 150, 40, 6, '#9fb8ff', .35, .45, 3, 2); spot(1, -25, 8, .9, '#5070c0', 1, .6); this.hemi.intensity = .03; this.hemi.color.set('#30406a'); prac = .2; hazeTint = '#203050'; break;
      case 'L11': spot(0, 8, -42, 10, '#fff0dc', .5, .4, 1.1, 3); this.hemi.intensity = .02; prac = .2; break;
      case 'L5': { const s = this.rig[0]; s.position.copy(S).addScaledVector(toCam, -.7).add(new THREE.Vector3(0, 1.4, 0)); s.target.position.copy(S).addScaledVector(toCam, -5); s.intensity = 260; s.angle = .9; s.penumbra = 1; s.castShadow = false; s.color.set('#fff2e4'); s.visible = true; spot(1, 170, 25, 14, '#ffffff', .3, .25, 2); this.hemi.intensity = 0; prac = 1.2; break; }
      case 'L6': spot(0, 62, 6, 12, '#ff2a9e', .6, .4, 2, 4); spot(1, -140, 22, 18, '#22e0ff', .5, .35, 2); this.hemi.intensity = .03; prac = 1; hazeTint = '#205a70'; break;
      case 'L15': spot(0, 0, 42, 10, '#fff4ec', .6, .35, 2.2, 5); spot(1, 0, -25, 2.5, '#fff4ec', 1, .5, 1.6); spot(2, 160, 40, 5, '#fff0dd', .6, .3); this.hemi.intensity = .1; prac = .6; break;
      case 'L12': sunAt(140, 9, 7, '#ffab55'); spot(1, -35, 8, 1.8, '#ffd2a0', 1, .7, 3); this.hemi.intensity = .55; this.hemi.color.set('#9db8e0'); this.hemi.groundColor.set('#6a4a30'); prac = .5; hazeTint = '#c08050'; break;
      case 'L13': sunAt(10, 70, 1.2, '#e8ecf2'); this.hemi.intensity = 1.5; this.hemi.color.set('#dfe4ea'); this.hemi.groundColor.set('#5a554e'); prac = .3; hazeTint = '#b0b4ba'; break;
      case 'L14': sunAt(35, 78, 16, '#fff6e8'); this.hemi.intensity = .6; this.hemi.color.set('#a9c4e6'); this.hemi.groundColor.set('#a89070'); prac = .2; hazeTint = '#c8c0b0'; break;
    }
    this.rig[0].castShadow = L.L !== 'L5';
    if (env.sun && !['L12', 'L13', 'L14'].includes(L.L)) { const d = new THREE.Vector3().fromArray(env.sun.dir).normalize(); this.sun.position.copy(S).addScaledVector(d, sunD); this.sun.target.position.copy(S); this.sun.intensity = env.sun.I; this.sun.color.set(env.sun.color); }
    if (this.sun.intensity > 0) { this.sun.shadow.camera.updateProjectionMatrix(); }
    this.pracLevel = prac;
    // practicals
    const haze = L.H === 'H1'; this.shafts.clear(); this.glows.clear();
    for (const g of this.ents.values()) { const pl = g.userData.practical; if (!pl) continue;
      const lvl = pl.userData.film ? 1 : (env.sky === 'day' || env.sky === 'golden') && pl.userData.kind === 'spotsun' ? Math.max(prac, 1) : prac; pl.userData.lvl = lvl;
      pl.intensity = pl.userData.base * lvl; const glow = g.userData.glow;
      if (glow) { glow.material.emissiveIntensity = (pl.userData.base > 0 ? 1 : 0) * lvl * (pl.userData.kind === 'spotsun' ? 2.5 : pl.userData.kind === 'spot' ? 30 : pl.userData.kind === 'point' && g.userData.lightPos && g.userData.lightPos[1] < 1.2 ? 2.2 : 12); }
      if (pl.intensity > 0) { const wp = pl.getWorldPosition(new THREE.Vector3());
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: g.userData.glowColor.clone().multiplyScalar((haze ? 1.2 : .25) * Math.min(3, lvl)), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
        sp.position.copy(pl.userData.kind === 'spotsun' ? glow.getWorldPosition(new THREE.Vector3()) : wp); sp.scale.setScalar(pl.userData.kind === 'spotsun' ? 2.2 : pl.userData.kind === 'spot' ? 1.4 : .7); this.glows.add(sp);
        if (haze && (pl.userData.kind === 'spot' || pl.userData.kind === 'spotsun')) this.addShaft(pl, .05 * Math.min(2, lvl)); }
    }
    // haze
    const roomy = this.doc.env?.sky === 'night' && this.doc.preset === 'busstop' ? .035 : .07;
    this.scene.fog = haze ? new THREE.FogExp2(new THREE.Color(hazeTint).convertSRGBToLinear().multiplyScalar(.6), roomy) : null;
    if (!haze && env.aerial && this.skyDome) this.scene.fog = new THREE.FogExp2(this.skyDome.userData.horizon.clone().multiplyScalar(.9), .0022 * env.aerial);
    if (haze && this.sun.intensity > 0) { const s = new THREE.SpotLight(this.sun.color, 0); s.position.copy(S).addScaledVector(this.sun.position.clone().sub(S).normalize(), 6); s.target.position.copy(S).add(new THREE.Vector3(0, -1, 0)); this.addShaft(s, .03, 1.2); }
    // colour science LUT
    if (this.lutId !== L.C) { this.lut = await lutTexture(L.C); this.lutId = L.C; }
    if (!this.lut0) this.lut0 = await lutTexture('C0');
    this.dirty = true;
  }
  addShaft(light, k, rad) {
    const p = light.getWorldPosition ? light.getWorldPosition(new THREE.Vector3()) : light.position.clone(); const t = light.target.getWorldPosition(new THREE.Vector3());
    const len = Math.min(p.distanceTo(t) * 1.6, 14), r = rad || Math.tan(light.angle || .4) * len * .8;
    const m = this.shaftM.clone(); m.uniforms.col.value.copy(light.color); m.uniforms.k.value = k;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, len, 32, 1, true), m); c.position.copy(p).lerp(t, .5 * len / p.distanceTo(t)); c.lookAt(t); c.rotateX(-Math.PI / 2); c.frustumCulled = false; this.shafts.add(c);
  }

  /* ---------- per-frame ---------- */
  fixtures(show) {   // film-light stands and heads: visible while blocking, hidden from the shot camera unless asked
    for (const g of this.ents.values()) if (g.userData.fixtureVisible === false) g.traverse(o => { if (o.isMesh && !o.userData.keep) o.visible = show; });
  }
  updatePeople(t) {
    for (const g of this.ents.values()) { const wt = g.userData.water; if (!wt) continue; wt.offset.set(t * .011, t * .007);   // water ripples drift
      const m = g.userData.waterMat, e = this.skyEnv || null; if (m && m.envMap !== e) { m.envMap = e; m.envMapIntensity = .85; m.needsUpdate = true; } }
    for (const g of this.ents.values()) { const pl = g.userData.practical; if (!pl || !pl.userData.flicker || pl.userData.flicker === 'none' || !pl.userData.base) continue;
      const f = pl.userData.flicker, ph = (g.id % 7) * 1.3, n = f === 'candle' ? 1 + Math.sin(t * 13 + ph) * .05 + Math.sin(t * 7.3 + ph) * .06 : f === 'fire' ? 1 + Math.sin(t * 9 + ph) * .12 + Math.sin(t * 23 + ph) * .08 + Math.sin(t * 3.1) * .06 : f === 'fluoro' ? (Math.sin(t * 2.3 + ph) > .93 ? .25 : 1) : f === 'tv' ? 1 + Math.sin(t * 1.7 + ph) * .15 + Math.sin(t * 5.3) * .1 : 1;
      pl.intensity = pl.userData.base * (pl.userData.lvl ?? 1) * n; }
    for (const p of this.doc.people) { const g = this.ents.get(p.id); if (!g) continue;
      let target = null; if (p.lookAt === 'camera') target = this.shotCam.position; else if (p.lookAt && p.lookAt !== 'none') { const q = this.person(p.lookAt); if (q && q.id !== p.id) target = this.headPos(q); }
      lookAtPoint(g, target); }
    if (this.doc.look.L === 'L10' && this.candle) this.candle.intensity = .66 * (1 + Math.sin(t * 13) * .04 + Math.sin(t * 7.3) * .05);
  }
  ensureRT(W, H) {
    const key = W + 'x' + H; if (this.size === key) return; this.size = key;
    if (this.rt) { this.rt.dispose(); this.lin.dispose(); }
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(W, H); this.rt.depthTexture.type = THREE.FloatType;
    this.lin = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  }
  /* render the frame for camera cam into `out` (null = canvas at viewport vp) */
  renderFrame(cam, W, H, out, vp, opts = {}) {
    this.ensureRT(W, H); const R = this.R; this.wildWalls(cam);
    this.shotCam.layers.enableAll();
    this.skyFollow(cam); R.setRenderTarget(this.rt); R.render(this.scene, cam);
    const O = OPTICS[this.doc.cam.O || this.doc.look.O] || OPTICS.O1, u = this.dofM.uniforms, isShot = cam === this.shotCam && !opts.noDof;
    const zf = this.focusDistance(); const fmm = focalOf(this.doc.cam, O);
    u.tex.value = this.rt.texture; u.dep.value = this.rt.depthTexture; u.near.value = cam.near; u.far.value = cam.far; u.zf.value = zf;
    u.k.value = isShot ? (fmm / dofStop(this.doc.cam, O)) * fmm / Math.max(zf * 1000 - fmm, 1) / sensorOf(this.doc.cam) * W : 0; u.maxR.value = 26 * W / 1536;
    u.expo.value = (this.doc.look.exp || 0) + (isShot ? exposureEV(this.doc.cam, O) : 0); u.barrel.value = isShot ? (O.fisheye || 0) : 0; u.shape.value = O.bokeh === 'hex' ? 1 : O.bokeh === 'oval' ? 2 : 0; u.px.value.set(1 / W, 1 / H);
    R.setRenderTarget(this.lin); R.render(this.dofS, this.qCam);
    const look = { ...this.doc.look, O: this.doc.cam.O || this.doc.look.O, A: (W / H).toFixed(2) };
    if (opts.plain) { look.M = 'M0'; look.D = 'D0'; look.K = 'K0'; }
    const po = { seed: opts.seed, lut0: this.lut0, noGrade: !!opts.noGrade };
    if (out) { this.post.render(this.lin, look, this.lut, out, po); }
    else { R.setRenderTarget(null); R.setViewport(vp.x, vp.y, vp.w, vp.h); R.setScissor(vp.x, vp.y, vp.w, vp.h); R.setScissorTest(true); this.post.render(this.lin, look, this.lut, null, po);
      if (this.split != null && !opts.plain) {   // before / after: the left part without the grade
        R.setViewport(vp.x, vp.y, vp.w, vp.h); R.setScissor(vp.x, vp.y, Math.round(vp.w * this.split), vp.h); this.post.render(this.lin, look, this.lut, null, { ...po, noGrade: true }); }
      R.setScissorTest(false); }
  }
  /* wild walls: walls between the camera and what it looks at are pulled, as on a studio set */
  wildWalls(cam) {
    const on = this.doc.cam.wild !== false; const cp = cam.position, tp = new THREE.Vector3().fromArray(this.doc.cam.target);
    for (const o of this.doc.objects) { if (!['wall', 'doorwall', 'windowwall'].includes(o.type)) continue; const g = this.ents.get(o.id); if (!g) continue;
      let hide = false;
      if (on && cam === this.shotCam) { const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotY || 0), c = g.position;
        const sc = n.dot(cp.clone().sub(c)), st = n.dot(tp.clone().sub(c));
        if (Math.sign(sc) !== Math.sign(st) || Math.abs(sc) < .15) { const k = sc / (sc - st); const hit = cp.clone().lerp(tp, isFinite(k) ? k : 0); const along = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), o.rotY || 0).dot(hit.sub(c)); if (Math.abs(along) < o.size[0] / 2 + 1.5) hide = true; } }
      g.visible = !hide; }
  }
  render(t) {
    if (!this.lut || !this.doc) return;
    const cw = this.canvas.clientWidth, ch = this.canvas.clientHeight, dpr = Math.min(devicePixelRatio, 2) * this.quality;
    const CW = Math.max(2, Math.round(cw * dpr)), CH = Math.max(2, Math.round(ch * dpr));
    if (this.canvas.width !== CW || this.canvas.height !== CH) this.R.setSize(CW, CH, false);
    this.updatePeople(t); this.fixtures(this.view === 'stage'); const R = this.R;
    R.setRenderTarget(null); R.setViewport(0, 0, CW, CH); R.setClearColor(0x0b0b0c, 1); R.clear();
    if (this.view === 'shot') {
      const ar = parseFloat(this.doc.look.A); let w = CW, h = Math.round(CW / ar); if (h > CH) { h = CH; w = Math.round(CH * ar); }
      this.vp = { x: Math.round((CW - w) / 2), y: Math.round((CH - h) / 2), w, h };
      const s = Math.min(1, 1920 / w); this.renderFrame(this.shotCam, Math.round(w * s), Math.round(h * s), null, this.vp);
    } else {
      this.editCam.aspect = CW / CH; this.editCam.updateProjectionMatrix(); this.vp = { x: 0, y: 0, w: CW, h: CH };
      const s = Math.min(1, 1920 / CW); this.renderFrame(this.editCam, Math.round(CW * s), Math.round(CH * s), null, this.vp, { plain: 1 });
      R.setViewport(0, 0, CW, CH); R.autoClear = false; this.camHelper.update(); if (this.selBox.visible) this.selBox.update(); R.render(this.helpers, this.editCam); R.autoClear = true;
    }
  }

  /* ---------- picking ---------- */
  pick(ndcX, ndcY) {
    const cam = this.view === 'shot' ? this.shotCam : this.editCam; const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(ndcX, ndcY), cam);
    const hits = rc.intersectObjects([...this.ents.values()], true).filter(h => h.object.isMesh && h.object.visible);
    // prefer people, then small objects over floors/walls
    const rank = h => { const d = this.find(h.object.userData.owner); if (!d) return 9; if (d.age) return 0; if (['floor', 'wall', 'doorwall', 'windowwall'].includes(d.type)) return 2; return 1; };
    hits.sort((a, b) => rank(a) - rank(b) || a.distance - b.distance);
    return hits[0]?.object.userData.owner || null;
  }
  select(id) { this.selected = id; const e = id && this.ents.get(id); this.selBox.visible = !!e; if (e) this.selBox.setFromObject(e); }

  /* ---------- passes for export ---------- */
  readTarget(rt, W, H) { const buf = new Uint8Array(W * H * 4); this.R.readRenderTargetPixels(rt, 0, 0, W, H, buf); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); ctx.putImageData(img, 0, 0); return cv; }
  hideFx(v) { this.shafts.visible = this.glows.visible = v; if (this.skyDome) this.skyDome.visible = v && !!this.skyOn; }
  rigLights() {   // the current look's built-in rig as plain data, to turn into editable lights
    const out = [];
    for (const s of this.rig) if (s.visible && s.intensity > 0) out.push({ pos: s.position.toArray(), aim: s.target.position.toArray(), color: '#' + s.color.getHexString(), I: s.intensity, beam: s.angle * 2 / D2R, soft: s.penumbra, shadow: s.castShadow });
    if (this.sun.intensity > 0) { const d = this.sun.position.clone().sub(this.sun.target.position).normalize(); const p = this.sun.target.position.clone().addScaledVector(d, 9);
      out.push({ pos: p.toArray(), aim: this.sun.target.position.toArray(), color: '#' + this.sun.color.getHexString(), I: this.sun.intensity * 81 * 1.1, beam: 20, soft: .1, shadow: true, sun: 1 }); }
    if (this.point.intensity > 0) out.push({ pos: this.point.position.toArray(), aim: null, color: '#' + this.point.color.getHexString(), I: this.point.intensity, point: 1 });
    return out;
  }
  async lookCanvas(look, W, H) {   // the shot under another look (compare / pins)
    const keep = this.doc.look; this.doc.look = look; await this.applyLook();
    const cv = this.beauty(W, H); this.doc.look = keep; await this.applyLook(); return cv;
  }
  gradeImage(img, mode, opts = {}) {   // your own frame through the current look: mode 'srgb' | 'log'
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, t = new THREE.Texture(img); t.needsUpdate = true; t.flipY = true;
    const lin = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false }), out = new THREE.WebGLRenderTarget(W, H);
    this.post.decode(t, lin, mode === 'log' ? 0 : 1);
    const look = { ...this.doc.look, O: this.doc.cam.O || this.doc.look.O, A: (W / H).toFixed(2) };
    this.post.render(lin, look, this.lut, out, { seed: 3, lut0: this.lut0, noGrade: !!opts.noGrade });
    const cv = this.readTarget(out, W, H); lin.dispose(); out.dispose(); t.dispose(); this.post.size = ''; return cv;
  }
  bakeCube(in709, N = 33) {   // the look + grade as a 3D LUT: colour only, spatial effects off
    const W = N * N, H = N, grid = new Float32Array(W * H * 4);
    for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) { const i = 4 * (b * W + g * N + r); grid[i] = r / (N - 1); grid[i + 1] = g / (N - 1); grid[i + 2] = b / (N - 1); grid[i + 3] = 1; }
    const gt = new THREE.DataTexture(grid, W, H, THREE.RGBAFormat, THREE.FloatType); gt.needsUpdate = true;
    const lin = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false }), out = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
    this.post.decode(gt, lin, in709 ? 1 : 0);
    const look = { ...this.doc.look, O: this.doc.cam.O || this.doc.look.O, A: '2.00' };
    this.post.render(lin, look, this.lut, out, { bake: true, noExposure: in709, lut0: this.lut0, seed: 0 });
    const px = new Float32Array(W * H * 4); this.R.readRenderTargetPixels(out, 0, 0, W, H, px);
    lin.dispose(); out.dispose(); gt.dispose(); this.post.size = ''; return { px, W, N };
  }
  beauty(W, H) { this.fixtures(false); const out = new THREE.WebGLRenderTarget(W, H); this.applyCam(); this.renderFrame(this.shotCam, W, H, out, null, { seed: 7 }); const cv = this.readTarget(out, W, H); out.dispose(); this.size = ''; return cv; }
  depth(W, H) { this.fixtures(false);
    this.applyCam(); const cam = this.shotCam; const box = new THREE.Box3(); for (const p of this.doc.people) { const g = this.ents.get(p.id); if (g) box.expandByObject(g); }
    let far = 0; const corners = []; const all = new THREE.Box3(); for (const g of this.ents.values()) all.expandByObject(g);
    for (const x of [all.min.x, all.max.x]) for (const y of [all.min.y, all.max.y]) for (const z of [all.min.z, all.max.z]) corners.push(new THREE.Vector3(x, y, z));
    for (const c of corners) far = Math.max(far, -c.applyMatrix4(cam.matrixWorldInverse).z); far = Math.min(far, this.doc.env?.span ? 1500 : 60);
    const m = new THREE.ShaderMaterial({ uniforms: { n: { value: .3 }, f: { value: Math.max(far, 3) } }, vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying float vz; void main(){
#include <skinbase_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 mv=modelViewMatrix*vec4(transformed,1.); vz=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform float n,f; varying float vz; void main(){ float t=clamp((vz-n)/(f-n),0.,1.); float d=1.-pow(t,.6); gl_FragColor=vec4(vec3(d),1.); }` });
    this.wildWalls(cam); const out = new THREE.WebGLRenderTarget(W, H); const bg = this.scene.background, fog = this.scene.fog; this.scene.background = new THREE.Color(0); this.scene.fog = null; this.hideFx(false); this.scene.overrideMaterial = m;
    this.R.setRenderTarget(out); this.R.render(this.scene, cam); this.scene.overrideMaterial = null; this.scene.background = bg; this.scene.fog = fog; this.hideFx(true);
    const cv = this.readTarget(out, W, H); out.dispose(); return cv;
  }
  mask(W, H) { this.fixtures(false);
    this.applyCam(); const legend = []; const swaps = []; const used = new Set();
    const pal = ['#ff2d2d', '#2d7bff', '#2dff6a', '#ffd22d', '#ff2dd8', '#2dfff0', '#ff8a2d', '#9a2dff', '#b8ff2d', '#2dffb0'];
    let pi = 0; const setCol = { floor: '#3a3a3a', wall: '#5a5a5a', doorwall: '#5a5a5a', windowwall: '#5a5a5a' };
    for (const [id, g] of this.ents) { const d = this.find(id); if (!d) continue; let col;
      if (d.age) { col = pal[pi++ % pal.length]; legend.push({ color: col, name: d.name, kind: 'person' }); }
      else { col = setCol[d.type] || new THREE.Color().setHSL(((d.type.length * 37 + (d.label || '').length * 11) % 100) / 100, .25, .42).getHexString(); if (!col.startsWith('#')) col = '#' + col; const key = d.label || d.type; if (!used.has(key)) { used.add(key); legend.push({ color: col, name: key, kind: 'set' }); } }
      const mm = new THREE.MeshBasicMaterial({ color: col }); g.traverse(o => { if (o.isMesh) { swaps.push([o, o.material]); o.material = mm; } }); }
    const out = new THREE.WebGLRenderTarget(W, H); const bg = this.scene.background, fog = this.scene.fog; this.scene.background = new THREE.Color(0); this.scene.fog = null; this.hideFx(false);
    this.wildWalls(this.shotCam); this.R.setRenderTarget(out); this.R.render(this.scene, this.shotCam);
    for (const [o, m] of swaps) o.material = m; this.scene.background = bg; this.scene.fog = fog; this.hideFx(true);
    const cv = this.readTarget(out, W, H); out.dispose(); return { canvas: cv, legend };
  }
  /* OpenPose COCO-18 from the exact joints */
  keypoints(W, H) {
    this.applyCam(); const cam = this.shotCam; const res = [];
    const order = [['nose', 'nose'], ['neck', 'neck'], ['shoulderR', 'uaR'], ['elbowR', 'faR'], ['wristR', 'handR'], ['shoulderL', 'uaL'], ['elbowL', 'faL'], ['wristL', 'handL'], ['hipR', 'thR'], ['kneeR', 'shR'], ['ankleR', 'footR'], ['hipL', 'thL'], ['kneeL', 'shL'], ['ankleL', 'footL'], ['eyeR', 'eyeR'], ['eyeL', 'eyeL'], ['earR', 'earR'], ['earL', 'earL']];
    for (const p of this.doc.people) { const g = this.ents.get(p.id); if (!g) continue; g.updateMatrixWorld(true); const J = g.userData.J;
      const pts = order.map(([n, j]) => { const w = J[j].getWorldPosition(new THREE.Vector3()); if (n === 'neck') w.add(J.chest.getWorldPosition(new THREE.Vector3()).sub(w).multiplyScalar(-.05)); const v = w.clone().project(cam); const vis = v.z < 1 && v.z > -1; return vis ? [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, 1] : [0, 0, 0]; });
      res.push({ name: p.name, pts }); }
    return res;
  }
  poseMap(W, H) {
    const kp = this.keypoints(W, H); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    const limbs = [[1, 2], [1, 5], [2, 3], [3, 4], [5, 6], [6, 7], [1, 8], [8, 9], [9, 10], [1, 11], [11, 12], [12, 13], [1, 0], [0, 14], [14, 16], [0, 15], [15, 17]];
    const cols = [[255, 0, 0], [255, 85, 0], [255, 170, 0], [255, 255, 0], [170, 255, 0], [85, 255, 0], [0, 255, 0], [0, 255, 85], [0, 255, 170], [0, 255, 255], [0, 170, 255], [0, 85, 255], [0, 0, 255], [85, 0, 255], [170, 0, 255], [255, 0, 255], [255, 0, 170], [255, 0, 85]];
    const s = Math.max(2, W / 320);
    for (const { pts } of kp) {
      limbs.forEach(([a, b], i) => { const A = pts[a], Bp = pts[b]; if (!A[2] || !Bp[2]) return; x.strokeStyle = `rgba(${cols[i].join(',')},.6)`; x.lineWidth = s * 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(Bp[0], Bp[1]); x.stroke(); });
      pts.forEach((P, i) => { if (!P[2]) return; x.fillStyle = `rgb(${cols[i].join(',')})`; x.beginPath(); x.arc(P[0], P[1], s * 1.6, 0, 7); x.fill(); });
    }
    return { canvas: cv, keypoints: kp };
  }
}
export { defaultPerson, applyPose, KIT };

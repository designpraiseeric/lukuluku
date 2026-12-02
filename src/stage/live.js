/* Lukuluku live look lab: the Blender catalog (catalog_rig.py) running in the browser.
   Same scenes, cast scans, set, optics distances, light rigs, practical levels and exposure offsets as the
   Cycles plates. Renders scene-linear light into a texture that the look lab's own pipeline decodes,
   sharing its WebGL 2 context (no copies). Blender Z-up (x,y,z) -> three Y-up (x,z,-y). */
import * as THREE from './three.bundle.js';
import { GLTFLoader } from './three.bundle.js';

const B = (x, y, z) => new THREE.Vector3(x, z, -y);
const D2R = Math.PI / 180, SENSOR = 24.89;

/* ---------- catalog_rig.py: scenes ---------- */
export const SCENES = {
  S1:  { cast: ['S1'], set: 'room', head: [-0.01, -0.12, 1.55], aim: [-0.01, -0.12, 1.48], frame_w: 0.74, ev: 0.0, backwall: [0.3, 3.45, 1.6], place: { S1: [[0.006, -0.03, 1.331], 0], S1torso: [[0, 0, 0.62], 0] } },
  S1b: { cast: ['adebayo'], set: 'room', head: [-0.01, -0.12, 1.55], aim: [-0.01, -0.12, 1.48], frame_w: 0.74, ev: 0.6, backwall: [0.3, 3.45, 1.6], place: { adebayo: [[0.007, 0.007, -0.13], 0] } },
  S2:  { cast: ['adebayo', 'amara'], set: 'room', head: [0.0, -0.05, 1.6], aim: [0.0, -0.05, 1.32], frame_w: 2.2, ev: 0.6, backwall: [0.3, 3.45, 1.6], place: { adebayo: [[-0.33, 0.05, 0.0], 62], amara: [[0.36, 0.12, 0.0], -62] } },
  S3:  { cast: ['adebayo'], set: 'street', head: [0.0, -0.17, 1.64], aim: [0.0, -0.17, 0.98], frame_w: 3.6, ev: 0.6, backwall: [0.0, 46.0, 3.0], place: { adebayo: [[0.0, 0.0, 0.0], 0] } },
  S4:  { cast: ['amara'], set: 'room', head: [-1.1, 3.43, 1.575], aim: [-1.1, 3.43, 1.30], frame_w: 2.0, ev: 0.6, backwall: [-1.1, 7.4, 1.2], place: { amara: [[-1.096, 3.5, 0.0], 0] } },
  // new in the live lab: daylight exterior on the street set
  S5:  { cast: ['amara'], set: 'street', head: [0.2, 6.83, 1.57], aim: [0.2, 6.83, 0.98], frame_w: 3.6, ev: 0.0, backwall: [0.0, 46.0, 3.0], place: { amara: [[0.2, 6.9, 0.0], 0] }, day: true },
};
export const OPTICS = {
  O1: { f: 40, fstop: 2.8 }, O2: { f: 24, fstop: 8.0 }, O3: { f: 135, fstop: 2.8 }, O4: { f: 40, fstop: 2.0, ratio: 2 },
  O5: { f: 14, fstop: 11.0, distk: 0.51, fisheye: 1 }, O6: { f: 85, fstop: 1.4 }, O7: { f: 50, fstop: 2.0, blades: 6 },
};
const DAY = [0.93, 0.96, 1.0], TUNG = [1.0, 0.62, 0.32], CANDLE = [1.0, 0.5, 0.2], MAGENTA = [1.0, 0.08, 0.55], CYAN = [0.05, 0.75, 1.0], MOON = [0.55, 0.7, 1.0], FLUO = [0.86, 1.0, 0.86];
const SUN_GOLD = [1.0, 0.62, 0.32], SUN_NOON = [1.0, 0.97, 0.92], SKY = [0.55, 0.7, 1.0];
/* lamp-shade emission, neon emission, world strength, world colour, exposure EV  (catalog_rig.PRACT; L12–L15 new) */
const PRACT = {
  L1: [0, 0, 0.35, [0.8, 0.8, 0.8], -2.1], L2: [0, 0, 0.0, [1, 1, 1], -4.5], L3: [6, 0, 0.04, [0.8, 0.85, 1.0], -2.3], L4: [0, 0, 0.0, [1, 1, 1], -2.1],
  L5: [0, 0, 0.0, [1, 1, 1], -1.0], L6: [0, 6, 0.01, [0.3, 0.4, 1.0], -3.3], L7: [0, 0, 0.02, [1, 1, 1], -3.3], L8: [0, 0, 0.006, [0.4, 0.55, 1.0], -0.3],
  L9: [0, 0, 0.05, [0.86, 1.0, 0.86], -2.4], L10: [1.5, 0, 0.0, [1, 1, 1], 0.0], L11: [0, 0, 0.0, [1, 1, 1], -4.6],
  L12: [0, 0, 0.12, [0.55, 0.65, 0.9], -2.6], L13: [0, 0, 0.9, [0.85, 0.88, 0.92], -2.2], L14: [0, 0, 0.25, [0.55, 0.7, 1.0], -3.0], L15: [0, 0, 0.02, [1, 1, 1], -3.0],
};
const HAZE = { H0: 0, H1: 0.045 };

/* rigs: [name, kind, pos(fn of ctx), target, watts, colour, size, spread/spot] — catalog_rig.build_rigs */
function rig(L, c) {
  const H = c.HEAD, A = (ang, dist, el, side = -1) => { const a = ang * D2R, e = el * D2R, h = dist * Math.cos(e); return [H[0] + side * h * Math.sin(a), H[1] - h * Math.cos(a), H[2] + dist * Math.sin(e)]; };
  const BW = c.BACKWALL, bwl = [BW[0], H[1] + 0.6 * (BW[1] - H[1]), BW[2] + 1.3];
  const R = {
    L1: [['key', 'AREA', A(30, 2.0, 20, -1), H, 300, [1, 1, 1], [1.8, 1.8]], ['fill', 'AREA', A(35, 2.2, 10, 1), H, 200, [1, 1, 1], [2, 2]], ['hair', 'AREA', [H[0] + .3, H[1] + 1.2, H[2] + 1], H, 70, [1, 1, 1], [.6, .6]], ['bg', 'AREA', bwl, BW, 650, [1, 1, 1], [3, 1]]],
    L2: [['key', 'AREA', A(72, 1.4, 20, -1), H, 45, [1, 1, 1], [.35, .35], 25]],
    L3: [['window', 'AREA', A(82, 2.4, 12, -1), H, 400, DAY, [2, 3], 60], ['bounce', 'AREA', A(60, 2.0, 0, 1), H, 35, [1, .97, .93], [2, 2], 90], ['practical', 'POINT', [1.0, 2.9, 1.18], H, 40, TUNG, [.08, .08]]],
    L4: [['top', 'SPOT', [H[0], H[1] - .32, H[2] + 1.25], [H[0], H[1] - .06, H[2] - .25], 1100, [1, 1, 1], [.03, .03], 30]],
    L5: [['wall', 'AREA', bwl, BW, 1400, [1, 1, 1], [4, 1], 35], ['corridor', 'AREA', [-1.1, 5.5, 2.05], [-1.1, 5.5, 0], 900, [1, 1, 1], [1.4, 3.5]], ['rim', 'SPOT', A(155, 1.8, 35, 1), H, 900, [1, 1, 1], [.02, .02], 20]],
    L6: [['magenta', 'AREA', A(80, 1.0, 5, -1), H, 120, MAGENTA, [.12, 1], 40], ['cyan', 'AREA', A(145, 1.2, 15, 1), H, 400, CYAN, [.12, 1.2], 40]],
    L7: [['key', 'AREA', A(45, 1.8, 35, -1), H, 220, [1, 1, 1], [.6, .6], 60], ['fill', 'AREA', A(30, 2.4, 5, 1), H, 45, [1, 1, 1], [1.5, 1.5]], ['back', 'SPOT', A(160, 1.8, 45, 1), H, 500, [1, 1, 1], [.05, .05], 25], ['bg', 'AREA', bwl, BW, 120, [1, 1, 1], [2, 1], 60]],
    L8: [['moon', 'AREA', A(125, 3.0, 40, -1), H, 600, MOON, [.4, .4], 20], ['fill', 'AREA', A(20, 3.0, 10, 1), H, 25, MOON, [3, 3]]],
    L9: [['tube_a', 'AREA', [H[0] - .3, H[1] - .4, H[2] + 1.1], [H[0] - .3, H[1] - .4, 0], 260, FLUO, [.15, 1.3]], ['tube_b', 'AREA', [H[0] + .4, H[1] + .6, H[2] + 1.1], [H[0] + .4, H[1] + .6, 0], 260, FLUO, [.15, 1.3]]],
    L10: [['candle', 'POINT', [H[0] - .32, H[1] - .42, H[2] - .38], H, 6, CANDLE, [.02, .02]]],
    L11: [['under', 'AREA', [H[0] + .05, H[1] - .55, H[2] - .75], H, 90, [.95, .97, 1], [.25, .25], 50]],
    // new live setups, in the same idiom (interiors get a hard/soft source standing in for the sun; the street gets a real sun)
    L12: c.ext ? [['sun', 'SUN', A(140, 30, 9, -1), H, 4.5, SUN_GOLD, [.5, .5]], ['bounce', 'AREA', A(35, 2.5, 5, 1), H, 95, [1, .85, .7], [2.5, 2.5]]]
               : [['sun', 'AREA', A(115, 2.8, 12, -1), H, 520, SUN_GOLD, [.3, .3], 20], ['bounce', 'AREA', A(35, 2.4, 5, 1), H, 40, [1, .85, .7], [2, 2]]],
    L13: c.ext ? [['sky', 'SUN', A(10, 30, 70, -1), H, 0.6, [.9, .92, .95], [3, 3]]]
               : [['soft', 'AREA', A(25, 2.6, 45, -1), H, 520, [.95, .97, 1], [3, 3]], ['fill', 'AREA', A(30, 2.6, 0, 1), H, 120, [.95, .97, 1], [3, 3]]],
    L14: c.ext ? [['sun', 'SUN', A(30, 30, 72, -1), H, 9, SUN_NOON, [.1, .1]]]
               : [['sun', 'SPOT', A(25, 2.6, 68, -1), H, 2600, SUN_NOON, [.02, .02], 40]],
    L15: [['key', 'AREA', A(0, 1.7, 40, -1), H, 240, [1, 1, 1], [.6, .6], 60], ['fill', 'AREA', A(0, 1.3, -22, 1), H, 30, [1, 1, 1], [.8, .8]], ['back', 'SPOT', A(165, 1.8, 45, 1), H, 400, [1, 1, 1], [.05, .05], 25]],
  };
  return R[L] || R.L7;
}

/* ---------- skin: wrapped, red-shifted diffuse (subsurface approximation) ---------- */
function skinPatch(mat, strength = 1) {
  mat.onBeforeCompile = (s) => {
    s.defines = Object.assign(s.defines || {}, { SKIN_SSS: '' });
    s.uniforms.skinW = { value: 0.32 * strength };
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      `#ifdef SKIN_SSS
	{ float ndl = dot( geometryNormal, directLight.direction ); vec3 w = skinW * vec3( 1.0, 0.42, 0.26 );
	  vec3 wd = clamp( ( vec3( ndl ) + w ) / ( 1.0 + w ), 0.0, 1.0 );
	  reflectedLight.directDiffuse += directLight.color * wd * BRDF_Lambert( material.diffuseColor ); }
	#else
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	#endif`);
    s.fragmentShader = 'uniform float skinW;\n' + s.fragmentShader.replace('#include <lights_physical_pars_fragment>', chunk);
  };
  mat.customProgramCacheKey = () => 'skin' + strength;
}

/* ---------- DOF (same as Stage) ---------- */
const VS = `in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const DOF_FS = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex,dep; uniform float near,far,zf,k,barrel,shape,maxR; uniform vec2 px;
float lz(vec2 u){float d=texture(dep,u).x; return near*far/(far-d*(far-near));}
float coc(float z){return min(k*abs(z-zf)/z*.5,maxR);}
vec2 bd(vec2 u){ if(barrel<=0.) return u; vec2 d=(u-.5)*vec2(1.,px.x/px.y); float r2=dot(d,d); d*=1.-barrel*r2; return d/vec2(1.,px.x/px.y)+.5; }
vec2 shp(float a,float r){ vec2 p=vec2(cos(a),sin(a))*r;
 if(shape>.5&&shape<1.5){ float s=3.14159/3.; float aa=mod(a+.26,s)-s*.5; p*=cos(s*.5)/cos(aa); }
 if(shape>1.5){ p.x*=.5; }
 return p; }
void main(){ vec2 u0=bd(uv); if(u0.x<0.||u0.y<0.||u0.x>1.||u0.y>1.){o=vec4(0,0,0,1);return;}
 float z0=lz(u0), c0=k>0.?coc(z0):0.; vec3 acc=texture(tex,u0).rgb; float w=1.;
 if(c0>.6){ for(int i=1;i<80;i++){ float fi=float(i); float r=sqrt(fi/80.)*c0; vec2 u=u0+shp(fi*2.39996,r)*px;
   float z=lz(u); float cs=coc(z); float wt=(z<z0)?step(r,cs+1.):1.; vec3 s=texture(tex,u).rgb; wt*=1.+min(dot(s,vec3(.3)),8.)*.25; acc+=s*wt; w+=wt; } }
 o=vec4(acc/w,1.); }`;

/* Haze: single-scattering from every light in a uniform medium (Cycles Principled Volume, anisotropy 0).
   Closed-form airlight integral for a point source along the view ray, spot cones applied at the closest point,
   Beer-Lambert extinction on the surface behind. */
const HAZE_FS = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex,dep; uniform float near,far,sigma; uniform mat4 invProj,camWorld;
uniform int n; uniform vec3 lp[12]; uniform vec3 lc[12]; uniform vec3 ld[12]; uniform vec2 lcone[12]; uniform float lsz[12];
float lz(vec2 u){float d=texture(dep,u).x; return near*far/(far-d*(far-near));}
void main(){ vec3 c=texture(tex,uv).rgb; if(sigma<=0.){o=vec4(c,1.);return;}
 vec4 v=invProj*vec4(uv*2.-1.,1.,1.); vec3 dv=normalize(v.xyz/v.w); float zv=-dv.z;
 vec3 ro=(camWorld*vec4(0,0,0,1)).xyz, rd=normalize((camWorld*vec4(dv,0.)).xyz);
 float T=min(lz(uv)/max(zv,1e-3),60.); vec3 acc=vec3(0);
 float jit=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 for(int i=0;i<12;i++){ if(i>=n) break; float r0=max(lsz[i]*.5,.03);
   if(lcone[i].x<-1.5){ vec3 L=lp[i]-ro; float t0=dot(L,rd); float h=max(length(L-t0*rd),r0); acc+=lc[i]*(atan((T-t0)/h)+atan(t0/h))/h; continue; }
   // spot / area beam: march the view ray through the cone
   float dt=T/32.; vec3 s=vec3(0);
   for(int k=0;k<32;k++){ vec3 p=ro+rd*((float(k)+jit)*dt); vec3 d=p-lp[i]; float r2=max(dot(d,d),r0*r0);
     float ca=dot(d*inversesqrt(r2),ld[i]); s+=vec3(smoothstep(lcone[i].x,lcone[i].y,ca)/r2); }
   acc+=lc[i]*s*dt; }
 o=vec4(c*exp(-sigma*T)+acc*sigma/(4.*3.14159265),1.); }`;

export class LiveLab {
  constructor(gl, canvas, base = '') {
    this.R = new THREE.WebGLRenderer({ canvas, context: gl, antialias: false });
    const R = this.R; R.autoClear = true; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.setPixelRatio(1);
    this.base = base; this.loader = new GLTFLoader(); this.assets = {}; this.scenes = {}; this.orbit = {}; this.size = '';
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.dofM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: DOF_FS, depthTest: false, depthWrite: false,
      uniforms: { tex: { value: null }, dep: { value: null }, near: { value: .05 }, far: { value: 200 }, zf: { value: 2 }, k: { value: 0 }, barrel: { value: 0 }, shape: { value: 0 }, maxR: { value: 24 }, px: { value: new THREE.Vector2() } } });
    this.dofS = new THREE.Scene(); const q = new THREE.Mesh(tri, this.dofM); q.frustumCulled = false; this.dofS.add(q); this.qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const arr = n => Array.from({ length: n }, () => new THREE.Vector3());
    this.hazeM = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: HAZE_FS, depthTest: false, depthWrite: false,
      uniforms: { tex: { value: null }, dep: { value: null }, near: { value: .05 }, far: { value: 200 }, sigma: { value: 0 }, invProj: { value: new THREE.Matrix4() }, camWorld: { value: new THREE.Matrix4() }, n: { value: 0 }, lp: { value: arr(12) }, lc: { value: arr(12) }, ld: { value: arr(12) }, lcone: { value: Array.from({ length: 12 }, () => new THREE.Vector2(-2, -2)) }, lsz: { value: new Array(12).fill(.05) } } });
    this.hazeS = new THREE.Scene(); const q2 = new THREE.Mesh(tri, this.hazeM); q2.frustumCulled = false; this.hazeS.add(q2);
    this.cam = new THREE.PerspectiveCamera(30, 2, .05, 200);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.glowTex = new THREE.CanvasTexture(c);
  }
  async asset(name) {
    if (!this.assets[name]) this.assets[name] = this.loader.loadAsync(`${this.base}cast/${name}.glb`).then(g => g.scene);
    return this.assets[name];
  }
  async load(sid, onProgress) {
    if (this.scenes[sid]) return this.scenes[sid];
    const S = SCENES[sid]; const scene = new THREE.Scene(); const names = { adebayo: 'cast_adebayo', amara: 'cast_amara', S1: 'cast_s1_head' };
    const parts = [this.asset(S.set === 'street' ? 'set_street' : 'set_room'), ...S.cast.map(n => this.asset(names[n]))]; if (S.cast.includes('S1')) parts.push(this.asset('cast_s1_torso'));
    const got = await Promise.all(parts);
    const set = got[0].clone(true); scene.add(set);
    const prac = { shade: [], neon: [], bulbs: [], sodium: [], streetNeon: [], shop: [], win: [] };
    set.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; let m = o.material; if (!m) return; o.material = m = m.clone();
      const n = (m.name || '');
      if (/lampshade/i.test(n)) { m.side = THREE.DoubleSide; prac.shade.push(m); }
      else if (/M_neon/.test(n)) prac.neon.push(m);
      else if (/M_bulb/.test(n)) { prac.bulbs.push(o); o.castShadow = false; }
      else if (/sodium/i.test(n)) { prac.sodium.push(o); o.castShadow = false; }
      else if (/street_neon/i.test(n)) { prac.streetNeon.push(o); o.castShadow = false; }
      else if (/shopwindow/i.test(n)) prac.shop.push(o);
      else if (/win_on/i.test(n)) prac.win.push(m);
      if (/asphalt/i.test(n)) { m.roughness = .32; m.envMapIntensity = 1; } });
    const cast = {};
    S.cast.forEach((n, i) => { const g = got[1 + i].clone(true); const [p, rz] = S.place[n]; g.position.copy(B(...p)); g.rotation.y = rz * D2R; scene.add(g); cast[n] = g;
      g.traverse(o => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m0 = o.material;
        const m = new THREE.MeshPhysicalMaterial({ map: m0.map, normalMap: m0.normalMap, normalScale: new THREE.Vector2(.55, .55), roughness: Math.max(.5, m0.roughness ?? .5), metalness: 0, sheen: .35, sheenRoughness: .6, sheenColor: new THREE.Color(.12, .08, .07), specularIntensity: .55 });
        skinPatch(m, 1); o.material = m; }); });
    if (S.cast.includes('S1')) { const t = got[got.length - 1].clone(true); t.position.copy(B(...S.place.S1torso[0])); scene.add(t); t.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); }
    // street lights: the emissive sodium globes and neon light the street in Cycles; here they get matching lights
    const lights = [];
    const ctr = o => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    for (const o of prac.sodium) { const l = new THREE.PointLight(new THREE.Color(...[1, .62, .28]), 60 / (4 * Math.PI), 0, 2); l.position.copy(ctr(o)).add(new THREE.Vector3(0, -.2, 0)); l.castShadow = lights.length < 2; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; scene.add(l); lights.push(l); }
    for (const o of prac.streetNeon) { const l = new THREE.PointLight(new THREE.Color(1, .12, .55), 1.1, 0, 2); l.position.copy(ctr(o)).add(new THREE.Vector3(.4, 0, 0)); scene.add(l); }
    for (const o of prac.shop) { const l = new THREE.PointLight(new THREE.Color(1, .72, .42), 5, 0, 2); const p = ctr(o); l.position.copy(p).add(new THREE.Vector3(Math.sign(-p.x) * .8, 0, 0)); scene.add(l); }
    const bulbLights = prac.bulbs.map(o => { const l = new THREE.PointLight(new THREE.Color(1, .75, .45), .03, 0, 2); l.position.copy(ctr(o)); scene.add(l); return l; });
    const shadeLight = new THREE.PointLight(new THREE.Color(...TUNG), 0, 0, 2); shadeLight.position.copy(B(1.0, 2.9, 1.18)); scene.add(shadeLight);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x333333, 0); scene.add(hemi);
    const glows = new THREE.Group(); scene.add(glows);
    const extraLights = []; scene.traverse(o => { if (o.isPointLight && o !== shadeLight) extraLights.push(o); }); extraLights.push(shadeLight);
    const st = this.scenes[sid] = { sid, S, scene, set, cast, prac, rig: [], hemi, glows, bulbLights, shadeLight, extraLights, ext: S.set === 'street' };
    return st;
  }
  /* rebuild the rig for L, practical levels, world and haze */
  setLook(st, look) {
    const key = look.L + look.H; if (st.lookKey === key) return; st.lookKey = key;
    const S = st.S, scene = st.scene; for (const l of st.rig) { scene.remove(l); if (l.target) scene.remove(l.target); l.dispose?.(); } st.rig = [];
    const [shade, neon, ws, wc, ev] = PRACT[look.L] || PRACT.L7; const g = Math.pow(2, ev + S.ev);
    const ctx = { HEAD: S.head, BACKWALL: S.backwall, ext: st.ext };
    let shadows = 0;
    for (const [name, kind, pos, tgt, watts, col, size, spread] of rig(look.L, ctx)) {
      const color = new THREE.Color(...col), P = watts * g; let l;
      if (kind === 'SUN') { l = new THREE.DirectionalLight(color, watts * Math.pow(2, S.ev + ev + 2.5)); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const c = l.shadow.camera; c.left = c.bottom = -8; c.right = c.top = 8; c.near = 1; c.far = 80; l.shadow.bias = -.0005; l.shadow.radius = size[0] > 1 ? 10 : 2; }
      else if (kind === 'POINT') { l = new THREE.PointLight(color, P / (4 * Math.PI), 0, 2); l.castShadow = shadows < 2; l.shadow.radius = 3; }
      else { // AREA and SPOT: a spot with the area's on-axis intensity (P/π) or the spot's (P/4π)
        const ang = kind === 'SPOT' ? (spread || 30) * D2R / 2 : Math.min(80, (spread || 180) / 2) * D2R;
        // Cycles area spread concentrates the power into the cone: on-axis intensity P / (π sin²(spread/2))
        const conc = kind === 'AREA' && spread && spread < 180 ? 1 / Math.pow(Math.sin(spread * D2R / 2), 2) : 1;
        l = new THREE.SpotLight(color, kind === 'SPOT' ? P / (4 * Math.PI) : P / Math.PI * conc, 0, ang, kind === 'SPOT' ? .25 : .85, 2);
        l.castShadow = shadows < 3 && watts * g > 0; l.shadow.radius = Math.min(14, 2 + Math.max(...size) * 7); }
      if (l.castShadow) { shadows++; if (!l.shadow.mapSize.x || l.shadow.mapSize.x < 1024) l.shadow.mapSize.set(1024, 1024); l.shadow.bias = l.shadow.bias || -.0004; l.shadow.normalBias = .01; }
      l.position.copy(B(...pos)); if (l.target) { l.target.position.copy(B(...tgt)); scene.add(l.target); }
      if (kind === 'AREA') { // virtual apex behind the panel: the beam starts as wide as the panel, same angle, same irradiance at the subject
        const dir = l.target.position.clone().sub(l.position), dist = dir.length(); dir.normalize();
        const half = Math.max(l.angle, 1e-3), b = Math.min(4, (Math.max(...size) / 2) / Math.tan(half));
        l.position.addScaledVector(dir, -b); l.intensity *= Math.pow((dist + b) / dist, 2);
        if (l.castShadow) { l.shadow.camera.near = Math.max(.05, b * .95); } l.userData.apexBack = b; }
      l.userData.name = name; l.userData.kind = kind; l.userData.size = Math.max(...size); scene.add(l); st.rig.push(l);
    }
    // practicals (catalog_rig.set_lighting): lamp shade, neon, world
    for (const m of st.prac.shade) { m.emissive = new THREE.Color(1, .62, .3); m.emissiveIntensity = shade * g; }
    st.shadeLight.intensity = st.rig.some(l => l.userData.name === 'practical') ? 0 : shade * g * .6;
    for (const m of st.prac.neon) { m.emissive = new THREE.Color(1, .1, .6); m.emissiveIntensity = neon * g; }
    st.hemi.color.setRGB(...wc); st.hemi.groundColor.setRGB(wc[0] * .35, wc[1] * .32, wc[2] * .3); st.hemi.intensity = ws * g * Math.PI;
    scene.background = new THREE.Color(...wc).multiplyScalar(ws * g * (st.ext ? 1 : 0));
    if (st.ext && S.day) scene.background = new THREE.Color(...(look.L === 'L12' ? [1.0, .72, .45] : SKY)).multiplyScalar(ws * g * 2.5);
    // haze: handled by the in-scattering pass (density as catalog_rig.set_atmosphere)
    st.sigma = HAZE[look.H] * (st.ext ? .35 : 1); scene.fog = null;
    st.hazeLights = [...st.rig, ...st.extraLights];
  }
  camera(st, look) {
    const S = st.S, O = OPTICS[look.O] || OPTICS.O1, HEAD = B(...S.head), AIM = B(...S.aim);
    const d = O.distk ? S.frame_w * O.distk : S.frame_w * O.f / SENSOR;
    const base = B(S.aim[0], S.aim[1] - d, S.frame_w < 1.5 ? S.head[2] : S.aim[2] + .25);
    const ob = this.orbit[st.sid] || { yaw: 0, pitch: 0, dolly: 1 };
    const off = base.clone().sub(AIM).multiplyScalar(ob.dolly);
    off.applyAxisAngle(new THREE.Vector3(0, 1, 0), ob.yaw);
    const right = new THREE.Vector3().crossVectors(off, new THREE.Vector3(0, 1, 0)).normalize(); off.applyAxisAngle(right, ob.pitch);
    const cam = this.cam; cam.position.copy(AIM).add(off); cam.up.set(0, 1, 0); cam.lookAt(AIM);
    const hfov = O.fisheye ? 120 * D2R : 2 * Math.atan(SENSOR / 2 / O.f); cam.aspect = 2; cam.fov = 2 * Math.atan(Math.tan(hfov / 2) / 2) / D2R; cam.near = .05; cam.far = 200; cam.updateProjectionMatrix();
    return { focus: HEAD.distanceTo(cam.position), O };
  }
  ensure(W, H) {
    const key = W + 'x' + H; if (this.size === key) return; this.size = key;
    if (this.rt) { this.rt.dispose(); this.lin.dispose(); this.tmp.dispose(); }
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(W, H); this.rt.depthTexture.type = THREE.FloatType;
    this.lin = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
    this.tmp = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
  }
  /* render scene-linear light for one scene + look; returns the raw WebGLTexture for the host pipeline */
  async render(sid, look, W = 1536, H = 768) {
    const st = await this.load(sid); const R = this.R; R.resetState();
    this.setLook(st, look); const { focus, O } = this.camera(st, look); this.ensure(W, H);
    R.setRenderTarget(this.rt); R.render(st.scene, this.cam);
    let src = this.rt.texture;
    if (st.sigma > 0) { // in-scattering
      const h = this.hazeM.uniforms; h.tex.value = this.rt.texture; h.dep.value = this.rt.depthTexture; h.near.value = this.cam.near; h.far.value = this.cam.far; h.sigma.value = st.sigma;
      h.invProj.value.copy(this.cam.projectionMatrixInverse); h.camWorld.value.copy(this.cam.matrixWorld); let k = 0;
      for (const l of st.hazeLights) { if (k >= 12 || !l.visible || l.intensity <= 0 || l.isDirectionalLight || l.isHemisphereLight) continue;
        const p = l.getWorldPosition(new THREE.Vector3()); h.lsz.value[k] = l.userData.size || .1;
        let ki = 1; if (l.userData.apexBack) { const dd = l.target.getWorldPosition(new THREE.Vector3()).sub(p); const dist = dd.length(); p.addScaledVector(dd.normalize(), l.userData.apexBack); ki = Math.pow((dist - l.userData.apexBack) / dist, 2); }
        h.lp.value[k].copy(p); h.lc.value[k].set(l.color.r * l.intensity * ki, l.color.g * l.intensity * ki, l.color.b * l.intensity * ki);
        if (l.isSpotLight) { const d = l.target.getWorldPosition(new THREE.Vector3()).sub(p).normalize(); h.ld.value[k].copy(d); h.lcone.value[k].set(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra))); } else h.lcone.value[k].set(-2, -2);
        k++; }
      h.n.value = k; R.setRenderTarget(this.tmp); R.render(this.hazeS, this.qCam); src = this.tmp.texture; }
    const u = this.dofM.uniforms; u.tex.value = src; u.dep.value = this.rt.depthTexture; u.near.value = this.cam.near; u.far.value = this.cam.far; u.zf.value = focus;
    u.k.value = (O.f / O.fstop) * O.f / Math.max(focus * 1000 - O.f, 1) / SENSOR * W; u.maxR.value = 28 * W / 1536; u.barrel.value = O.fisheye ? .42 : 0; u.shape.value = O.blades ? 1 : O.ratio ? 2 : 0; u.px.value.set(1 / W, 1 / H);
    R.setRenderTarget(this.lin); R.render(this.dofS, this.qCam); R.setRenderTarget(null); R.resetState();
    return { t: R.properties.get(this.lin.texture).__webglTexture, w: W, h: H, live: true };
  }
  orbitBy(sid, dyaw, dpitch, ddolly) { const o = this.orbit[sid] || (this.orbit[sid] = { yaw: 0, pitch: 0, dolly: 1 }); o.yaw = Math.max(-1.4, Math.min(1.4, o.yaw + dyaw)); o.pitch = Math.max(-.5, Math.min(.6, o.pitch + dpitch)); o.dolly = Math.max(.5, Math.min(2.5, o.dolly * ddolly)); }
  reset(sid) { delete this.orbit[sid]; }
  isMoved(sid) { const o = this.orbit[sid]; return !!o && (o.yaw || o.pitch || o.dolly !== 1); }
}

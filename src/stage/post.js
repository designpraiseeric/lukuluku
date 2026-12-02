/* Lukuluku post chain, ported to three.js render targets.
   Input: a scene-linear HalfFloat texture (the live render, after DOF and exposure).
   Same shaders and the same catalog fx values as the plate pipeline in Lukuluku's index.html;
   The grade (sliders, wheels, curves, look strength) runs here too, from look.G (see grade.js). */
import * as THREE from './three.bundle.js';
import { CATALOG as CAT } from './catalog.js';
import { GRADE_GLSL, gradeUniforms, setGradeUniforms, ensureGradeShape, cloneG, GRADE0 } from './grade.js';

const VS = `in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
const LOG10 = `vec3 log10v(vec3 x){return log(x)/2.302585093;}`;
const LOGF = `
const float A=5.555556,B=0.052272,C=0.247190,D=0.385537,E=5.367655,F=0.092809,CUT=0.010591;
vec3 log2lin(vec3 t){return mix((t-F)/E,(pow(vec3(10.),(t-D)/C)-B)/A,step(vec3(E*CUT+F),t));}
vec3 lin2log(vec3 x){return mix(E*x+F,C*log10v(A*max(x,1e-6)+B)+D,step(vec3(CUT),x));}`;
const FS_PRE = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform float thr; uniform vec2 px;
void main(){vec3 c=(texture(tex,uv+px*vec2(-.5,-.5)).rgb+texture(tex,uv+px*vec2(.5,-.5)).rgb+texture(tex,uv+px*vec2(-.5,.5)).rgb+texture(tex,uv+px*vec2(.5,.5)).rgb)*.25;
 c=min(c,vec3(12.)); float y=dot(c,vec3(.2126,.7152,.0722)); o=vec4(c*smoothstep(thr,thr*3.,y),1.);}`;
const FS_BLUR = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform vec2 dir; uniform float sigma;
void main(){ if(sigma<.3){o=texture(tex,uv);return;}
 float r=ceil(sigma*3.); float st=max(1.,r/40.); vec3 acc=vec3(0); float w=0.;
 for(float i=-120.;i<=120.;i+=1.){ float x=i*st; if(abs(x)>r) continue; float k=exp(-.5*x*x/(sigma*sigma)); acc+=texture(tex,uv+dir*x).rgb*k; w+=k; }
 o=vec4(acc/w,1.);}`;
const FS_COMP = `precision highp float; precision highp sampler3D; in vec2 uv; out vec4 o;
uniform sampler2D tLin,tSoft,tG,tDiff,tHal,tStreak; uniform sampler3D lut; uniform float lutN;
uniform float kDiff,kHal,kStreak,lift,flatten,con,gAmp,gSize,chroma,shadowNoise,vig,vhs,lines,hres,gate,ar,frameAr,seed,sat,clipv,sharpen,soften,edgeSoft,ca,matte;
uniform vec3 halTint,warm; uniform vec2 res;
${GRADE_GLSL}
${LOG10}${LOGF}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float grain(vec2 p,float s){return (vn(p/s)+vn(p/s*1.9+17.)*.6+vn(p/s*3.7+41.)*.35)/1.95-.5;}
const vec3 WV=vec3(.2126,.7152,.0722);
void main(){
 vec2 u=uv;
 if(lines>0.){u.y=(floor(u.y*lines)+.5)/lines;}
 if(hres>0.){u.x=(floor(u.x*hres)+.5)/hres;}
 vec2 off=(u-.5)*ca;
 vec3 c=vec3(texture(tSoft,u-off).r,texture(tSoft,u).g,texture(tSoft,u+off).b);
 if(sharpen>0.){vec3 l=texture(tLin,u).rgb; c=max(l+(l-texture(tG,u).rgb)*sharpen,0.);}
 if(uSharp>0.){c=max(c+(texture(tLin,u).rgb-texture(tG,u).rgb)*uSharp*1.5,0.);}
 if(soften>0.){c=mix(c,texture(tG,u).rgb,soften);}
 if(edgeSoft>0.){float r=length((uv-.5)*vec2(2.,1.)); c=mix(c,texture(tG,u).rgb,edgeSoft*smoothstep(.45,1.15,r));}
 if(vhs>0.){ float Y=dot(c,WV); vec3 acc=vec3(0);
   for(float i=-7.;i<=7.;i+=1.){acc+=texture(tSoft,u+vec2((i+4.)/res.x*1.6,0)).rgb;} acc/=15.;
   c=Y+(acc-dot(acc,WV))*1.15; }
 c=max(c+texture(tDiff,uv).rgb*kDiff,0.);
 c+=texture(tHal,uv).rgb*halTint*kHal;
 c+=texture(tStreak,uv).rgb*vec3(.35,.6,1.)*kStreak;
 c=c*exp2(uExp)*uWB;
 c=c*warm+lift;
 float Yl=dot(c,WV); c=max(Yl+(c-Yl)*sat,0.);
 if(uHue!=0.){ vec3 yiq=mat3(.299,.596,.211,.587,-.274,-.523,.114,-.322,.312)*c; float a=uHue; float cs=cos(a),sn=sin(a);
   yiq.yz=mat2(cs,sn,-sn,cs)*yiq.yz; c=max(mat3(1.,1.,1.,.956,-.272,-1.106,.621,-.647,1.703)*yiq,0.);}
 { float Y2=dot(c,WV); float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)); float s0=(mx-mn)/max(mx,1e-4);
   c=max(Y2+(c-Y2)*uSat*(1.+uVib*(1.-s0)),0.); }
 if(uHueOn>0.){ vec3 hv=rgb2hsv(c); vec2 hc=texture(tHue,vec2(fract(hv.x)*.996+.002,.5)).rg; hv.x=fract(hv.x+(hc.x-.5)*.5); hv.y=clamp(hv.y*hc.y*2.,0.,1.); c=hsv2rgb(hv); }
 vec3 t=lin2log(c);
 t=mix(t,vec3(.45),flatten-con);
 t+=uHi*.12*smoothstep(.45,.85,t)+uSh*.12*(1.-smoothstep(.15,.5,t));
 if(uWPost<.5) t=wheels(t);
 if(gAmp>0.){ vec2 p=uv*res+seed;
   float m=grain(p,gSize); vec3 g=vec3(grain(p+vec2(31.,7.),gSize),grain(p+vec2(-13.,59.),gSize),grain(p+vec2(71.,-23.),gSize));
   float y=clamp(dot(t,vec3(.3,.5,.2)),0.,1.); float wgt=.55+1.6*y*(1.-y)+shadowNoise*(1.-y)*2.;
   t+=mix(vec3(m),g,chroma)*gAmp*wgt*2.; }
 vec3 tc=clamp(t,0.,1.)*(lutN-1.)/lutN+.5/lutN; vec3 col=texture(lut,tc).rgb;
 if(uLutMix<.999) col=mix(texture(lut0,tc).rgb,col,uLutMix);
 if(clipv>0.){col=min(col*(1.+clipv),1.);}
 if(uWh!=0.||uBk!=0.){ float Yd=clamp(dot(col,WV),0.,1.); col+=uWh*.22*smoothstep(.55,1.,Yd)+uBk*.14*(1.-smoothstep(0.,.38,Yd)); col=clamp(col,0.,1.); }
 col=clamp(col+uBri*.2,0.,1.); col=pow(col,vec3(1./uGam));
 if(uWPost>.5) col=clamp(wheels(col),0.,1.);
 col=vec3(texture(tCurve,vec2(col.r*.996+.002,.5)).r,texture(tCurve,vec2(col.g*.996+.002,.5)).g,texture(tCurve,vec2(col.b*.996+.002,.5)).b);
 if(vhs>0.){ col*= .9+.1*sin(uv.y*486.*3.14159); col+=(h(uv*res+seed)-.5)*.035; col=mix(col,col*vec3(1.02,.98,1.04),.6);}
 // frame is rendered at the chosen aspect already; 'matte' draws the safe frame when the canvas is wider/taller
 vec2 hv=ar/frameAr<1.?vec2(.5*ar/frameAr,.5):vec2(.5,.5*frameAr/ar); vec2 rel=(uv-.5)/hv;
 float inside=matte>.5?step(abs(rel.x),1.)*step(abs(rel.y),1.):1.;
 vec2 relV=(uv-.5)/vec2(.5); float vv=length(relV*vec2(1.,.8)); col*=mix(1.,smoothstep(1.55,.35,vv),vig);
 if(gate>0.){ vec2 a=abs(relV); vec2 r=vec2(.10*.5/(.5*frameAr),.10); vec2 k=max(a-(1.-r),0.)/r; float m=1.-smoothstep(.9,1.,length(k)); col*=m; }
 o=vec4(mix(vec3(.035),col,inside),1.);
}`;

const tri = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1,-1,0, 3,-1,0, -1,3,0], 3)); return g; })();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
function mat(fs, uniforms) { return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false }); }
function quad(m) { const s = new THREE.Scene(); const q = new THREE.Mesh(tri, m); q.frustumCulled = false; s.add(q); return s; }

/* LUTs: one lazy module per colour science (base64 of the 33³ uint16 cube Lukuluku ships) */
const LUTS = {};
export async function lutTexture(id) {
  if (LUTS[id]) return LUTS[id];
  let bytes;
  if (window.LUKULUKU_REPO) bytes = new Uint8Array(await (await fetch(`../luts/${id}.bin`)).arrayBuffer()); // inside the Lukuluku app: the shipped cubes
  else { const b64 = (await import(`./luts/${id}.js`)).default; bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
  const u = new Uint16Array(bytes.buffer), n = Math.round(Math.cbrt(u.length / 3)), d = new Uint16Array(n * n * n * 4);
  const one = THREE.DataUtils.toHalfFloat(1);
  for (let i = 0; i < n * n * n; i++) { for (let c = 0; c < 3; c++) d[4 * i + c] = THREE.DataUtils.toHalfFloat(u[3 * i + c] / 65535); d[4 * i + 3] = one; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RGBAFormat; t.type = THREE.HalfFloatType;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return LUTS[id] = { t, n };
}

const FS_DEC = `precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform float mode;
${LOG10}${LOGF}
vec3 s2l(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}
void main(){ vec3 c=texture(tex,uv).rgb; o=vec4(mode>1.5?c:mode>.5?s2l(c):log2lin(c),1.); }`;   // mode 0: LogC3, 1: sRGB/Rec.709, 2: already linear
export class Post {
  constructor(renderer) {
    this.R = renderer; this.size = '';
    this.mPre = mat(FS_PRE, { tex: { value: null }, thr: { value: 1 }, px: { value: new THREE.Vector2() } });
    this.mBlur = mat(FS_BLUR, { tex: { value: null }, dir: { value: new THREE.Vector2() }, sigma: { value: 0 } });
    const U = {}; for (const k of 'tLin tSoft tG tDiff tHal tStreak lut'.split(' ')) U[k] = { value: null };
    for (const k of 'lutN kDiff kHal kStreak lift flatten con gAmp gSize chroma shadowNoise vig vhs lines hres gate ar frameAr seed sat clipv sharpen soften edgeSoft ca matte'.split(' ')) U[k] = { value: 0 };
    Object.assign(U, gradeUniforms());
    U.halTint = { value: new THREE.Vector3(1, .35, .12) }; U.warm = { value: new THREE.Vector3(1, 1, 1) }; U.res = { value: new THREE.Vector2() };
    this.mComp = mat(FS_COMP, U);
    this.mDec = mat(FS_DEC, { tex: { value: null }, mode: { value: 1 } }); this.sDec = quad(this.mDec);
    this.sPre = quad(this.mPre); this.sBlur = quad(this.mBlur); this.sComp = quad(this.mComp);
    this.zero = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  }
  ensure(W, H) {
    const key = W + 'x' + H; if (this.size === key) return; this.size = key;
    if (this.rt) for (const r of Object.values(this.rt)) r.dispose();
    const mk = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false });
    this.rt = {}; for (const k of 'tmp soft g dA dB hA hB sA sB'.split(' ')) this.rt[k] = mk();
    this.W = W; this.H = H;
  }
  decode(tex, target, mode) { this.mDec.uniforms.tex.value = tex; this.mDec.uniforms.mode.value = mode; this.pass(this.sDec, target); }
  pass(scene, target) { this.R.setRenderTarget(target); this.R.render(scene, cam); }
  blur2(src, a, b, sx, sy) {
    if (sx < .3 && sy < .3) return src;
    const m = this.mBlur.uniforms;
    m.tex.value = src.texture; m.dir.value.set(1 / this.W, 0); m.sigma.value = sx; this.pass(this.sBlur, a);
    m.tex.value = a.texture; m.dir.value.set(0, 1 / this.H); m.sigma.value = sy; this.pass(this.sBlur, b);
    return b;
  }
  pre(src, target, thr) { const m = this.mPre.uniforms; m.tex.value = src.texture; m.thr.value = thr; m.px.value.set(1 / this.W, 1 / this.H); this.pass(this.sPre, target); }
  /* src: render target holding scene-linear light. look: Lukuluku axis codes. out: target or null (screen). */
  render(src, look, lut, out, opts = {}) {
    const W = src.width, H = src.height; this.ensure(W, H); const s = W / 2048, RT = this.rt;
    const M = CAT.medium[look.M].fx, Dd = CAT.diffusion[look.D].fx, K = CAT.lens[look.K].fx;
    const G = ensureGradeShape(cloneG(opts.noGrade ? GRADE0 : (look.G || GRADE0))), dk = G.diffK;
    if (opts.bake) { if (opts.noExposure) G.exp = 0; G.sharp = 0; G.halK = 0; G.grainK = 0; G.vigK = 0; }
    const Df = { k: Dd.k * dk + (K.bloom || 0), thr: Dd.k > 0 ? Dd.thr : 0.4, sigma: Dd.sigma || 40, lift: (Dd.lift || 0) * dk + (K.lift || 0), flatten: (Dd.flatten || 0) * dk + (K.veil || 0), soften: (Dd.soften || 0) * Math.min(dk, 1.5) };
    if (opts.bake) { Df.k = 0; Df.soften = 0; }
    const soft = opts.bake ? src : this.blur2(src, RT.tmp, RT.soft, (M.softX || 0) * s, (M.softY || 0) * s);
    const gs = Math.max(M.sharpen ? 1.6 : 0, Df.soften ? 3.5 : 0, K.edge ? 5 : 0, G.sharp > 0 ? 1.4 : 0);
    let g = this.zero; if (gs > 0) g = this.blur2(src, RT.tmp, RT.g, gs * s, gs * s);
    let diff = this.zero; if (Df.k > 0) { this.pre(src, RT.dA, Df.thr); diff = this.blur2(RT.dA, RT.dB, RT.dA, Df.sigma * s / 4, Df.sigma * s / 4); }
    let hal = this.zero; if (M.hal > 0 && G.halK > 0) { this.pre(src, RT.hA, 1.5); hal = this.blur2(RT.hA, RT.hB, RT.hA, M.halSigma * s / 2, M.halSigma * s / 2); }
    let str = this.zero; const streak = opts.bake ? 0 : (CAT.optics[look.O].streak || 0); if (streak > 0) { this.pre(src, RT.sA, 6.0); str = this.blur2(RT.sA, RT.sB, RT.sA, 140 * s / 4, 0.6); }
    const u = this.mComp.uniforms, set = (k, v) => u[k].value = v;
    set('tLin', src.texture); set('tSoft', soft.texture); set('tG', g.texture); set('tDiff', diff.texture); set('tHal', hal.texture); set('tStreak', str.texture);
    set('lut', lut.t); set('lutN', lut.n); set('kDiff', Df.k); set('kHal', (M.hal || 0) * G.halK); set('kStreak', streak); set('lift', Df.lift); set('flatten', Df.flatten); set('con', M.con || 0);
    set('gAmp', (M.grain || 0) * G.grainK); set('gSize', Math.max(.6, (M.gsize || 1) * s)); set('chroma', M.chroma != null ? M.chroma : .25); set('shadowNoise', M.shadowNoise || 0);
    set('vig', Math.min(1, ((M.vig || 0) + (K.vig || 0)) * G.vigK)); set('vhs', M.vhs ? 1 : 0); set('lines', M.lines || 0); set('hres', M.hres || 0); set('gate', M.gate ? 1 : 0);
    set('ar', parseFloat(look.A)); set('frameAr', W / H); set('matte', opts.matte ? 1 : 0); set('seed', opts.seed != null ? opts.seed : Math.random() * 1000);
    set('sat', M.sat != null ? M.sat : 1); set('clipv', M.clip || 0); set('sharpen', M.sharpen || 0); set('soften', Df.soften); set('edgeSoft', K.edge || 0); set('ca', K.ca || 0);
    setGradeUniforms(u, G); u.lut0.value = (opts.lut0 || lut).t;
    if (opts.bake) for (const k of ['vhs', 'lines', 'hres', 'gate', 'sharpen', 'soften', 'edgeSoft', 'ca', 'kStreak', 'kHal', 'kDiff', 'gAmp', 'vig', 'matte']) set(k, 0);
    u.halTint.value.fromArray(M.halTint || [1, .35, .12]); u.warm.value.fromArray(M.warm || [1, 1, 1]); u.res.value.set(W, H);
    this.pass(this.sComp, out);
  }
}

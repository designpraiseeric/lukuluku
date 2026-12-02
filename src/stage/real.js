/* Lukuluku Stage: realistic bodies.
   A realistic person is a rigged MakeHuman (MPFB2, CC0) GLB driven by the same invisible joint rig the blocking
   figures use, so every pose, eyeline, OpenPose pass and the prompt text keep working unchanged.
   Retarget: each Stage joint holds a rotation D relative to rest, in a frame aligned with the character
   (Y up, facing +Z, +X = the character's left). For each bone b with corrected rest orientation R'b (model
   space) and parent R'p:  bone.quaternion = R'p⁻¹ · D(b) · R'b.  Unmapped bones get D = identity. */
import * as THREE from './three.bundle.js';
import { GLTFLoader } from './three.bundle.js';

export const REAL = {
  m_young_af: { label: 'Young man, African (test)', file: 'cast/real/m_young_af.glb', sex: 'm' },
  f_adult_af: { label: 'Woman, African, 40s (test)', file: 'cast/real/f_adult_af.glb', sex: 'f' },
  m_elder_af: { label: 'Elder man, African (test)', file: 'cast/real/m_elder_af.glb', sex: 'm' },
};
const MAP = { hips: 'pelvis', spine: 'spine_01', chest: 'spine_03', neck: 'neck_01', head: 'head',
  uaL: 'upperarm_l', faL: 'lowerarm_l', handL: 'hand_l', uaR: 'upperarm_r', faR: 'lowerarm_r', handR: 'hand_r',
  thL: 'thigh_l', shL: 'calf_l', footL: 'foot_l', thR: 'thigh_r', shR: 'calf_r', footR: 'foot_r' };

const base = new URL('../', import.meta.url).href;   // src/
const cache = new Map();
function fetchGLB(id) {
  if (!cache.has(id)) cache.set(id, fetch(base + REAL[id].file).then(r => { if (!r.ok) throw new Error('missing ' + REAL[id].file); return r.arrayBuffer(); }));
  return cache.get(id);
}

/* skin: wrapped, red-shifted diffuse (the look lab's subsurface approximation) */
function skinPatch(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.skinW = { value: 0.32 };
    s.fragmentShader = 'uniform float skinW;\n' + s.fragmentShader.replace('#include <lights_physical_pars_fragment>',
      THREE.ShaderChunk.lights_physical_pars_fragment.replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
        `{ float ndl = dot( geometryNormal, directLight.direction ); vec3 w = skinW * vec3( 1.0, 0.42, 0.26 );
           vec3 wd = clamp( ( vec3( ndl ) + w ) / ( 1.0 + w ), 0.0, 1.0 );
           reflectedLight.directDiffuse += directLight.color * wd * BRDF_Lambert( material.diffuseColor ); }`));
  };
  mat.customProgramCacheKey = () => 'lkskin';
}

export async function attachReal(root, id) {
  const buf = await fetchGLB(id);
  const gltf = await new GLTFLoader().parseAsync(buf.slice(0), base);
  if (root.userData.realWanted !== id) return;                        // person was rebuilt meanwhile
  const model = gltf.scene; model.updateMatrixWorld(true);
  let skin = null; const bones = []; model.traverse(o => {
    if (o.isBone) bones.push(o);
    if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false;
      const part = o.userData.lk_part || '';
      const m = o.material;
      if (part === 'skin') { skin = o; m.roughness = .55; m.metalness = 0; skinPatch(m); }
      else if (part === 'hair') { m.alphaTest = .35; m.transparent = false; m.side = THREE.DoubleSide; m.roughness = .8; }
      else if (part === 'eyes') { m.roughness = .25; m.color.setScalar(.9); }
      else { m.roughness = Math.max(m.roughness ?? .8, .7); m.metalness = 0; } } });
  // scale the body (without hair) to the Stage person's height
  const H = root.userData.H; const bb = new THREE.Box3(); model.traverse(o => { if (o.isMesh && o.userData.lk_part !== 'hair') bb.expandByObject(o); });
  const k = H / (bb.max.y - bb.min.y); model.scale.setScalar(k); model.updateMatrixWorld(true);
  // rest orientations in model space, with the arms brought down from MakeHuman's A-pose
  const inv = new THREE.Quaternion().copy(model.getWorldQuaternion(new THREE.Quaternion())).invert();
  const R = new Map(); for (const b of bones) R.set(b, inv.clone().multiply(b.getWorldQuaternion(new THREE.Quaternion())));
  const byName = Object.fromEntries(bones.map(b => [b.name, b]));
  // straighten each limb segment to the blocking rig's rest (hanging straight down), upper segment first
  for (const side of ['l', 'r']) for (const [a, b] of [['upperarm', 'lowerarm'], ['lowerarm', 'hand'], ['thigh', 'calf'], ['calf', 'foot']]) {
    const A = byName[a + '_' + side], Bn = byName[b + '_' + side]; if (!A || !Bn) continue;
    const pa = A.getWorldPosition(new THREE.Vector3()), pb = Bn.getWorldPosition(new THREE.Vector3());
    // direction of the segment once the corrections so far are applied: rotate the rest direction by A's accumulated correction
    const dir0 = pb.sub(pa).applyQuaternion(inv).normalize();
    const acc = R.get(A).clone().multiply(inv.clone().multiply(A.getWorldQuaternion(new THREE.Quaternion())).invert());
    const dir = dir0.applyQuaternion(acc), want = new THREE.Vector3(0, -1, 0);
    const C = new THREE.Quaternion().setFromUnitVectors(dir, want);
    A.traverse(x => { if (x.isBone) R.set(x, C.clone().multiply(R.get(x))); });
  }
  const parentR = (b) => b.parent && b.parent.isBone ? R.get(b.parent) : inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()));
  const pelvis = byName.pelvis;
  const pelvisRest = pelvis.position.clone(), pelvisH = pelvis.getWorldPosition(new THREE.Vector3()).y - model.getWorldPosition(new THREE.Vector3()).y;
  root.userData.real = { model, bones, R, parentR, byName, pelvis, pelvisRest, pelvisH, k };
  // hide the blocking figure's meshes (kept for picking and the joint rig), show the body
  root.traverse(o => { if (o.isMesh && !o.userData.realPart && !o.userData.prop) o.visible = false; });
  model.traverse(o => { o.userData.owner = root.userData.owner ?? root.userData.id; o.userData.realPart = true; });
  root.add(model); syncReal(root);
}

const _q = new THREE.Quaternion(), _d = new THREE.Quaternion(), _p = new THREE.Vector3(), _m = new THREE.Matrix4();
export function syncReal(root) {
  const S = root.userData.real; if (!S) return; const J = root.userData.J, rest = root.userData.rest;
  const D = {}; for (const [j, bn] of Object.entries(MAP)) if (J[j]) D[bn] = rest[j].clone().invert().multiply(J[j].quaternion);
  for (const b of S.bones) {
    _d.copy(D[b.name] || _q.identity());
    b.quaternion.copy(S.parentR(b)).invert().multiply(_d).multiply(S.R.get(b));
  }
  // hips height and offset (sitting, kneeling, lying) scaled from the blocking rig to this body
  const hips = J.hips, ratio = S.pelvisH / root.userData.hipRestY;
  _p.set(hips.position.x, (hips.position.y - root.userData.hipRestY), hips.position.z).multiplyScalar(ratio);
  S.model.updateMatrixWorld(true);
  const par = S.pelvis.parent; _m.copy(par.matrixWorld).invert();
  const restW = S.pelvisRest.clone().applyMatrix4(par.matrixWorld);
  const offW = _p.clone().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion()));
  S.pelvis.position.copy(restW.add(offW).applyMatrix4(_m));
}

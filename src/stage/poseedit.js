/* Lukuluku Stage: pose editor.
   Works on the blocking figure's joint rig (the realistic body follows it), so a posed person exports the same
   OpenPose, depth and ID passes and keeps its eyeline.
   - joint dots: click one, then drag the rings to rotate that joint
   - hand and foot dots: drag to move the hand or foot; the arm or leg solves itself (two-bone IK)
   - hips dot: drag to move the hips (crouch, lean, shift weight)
   Adjustments are stored on the person as rotations on top of the chosen preset: p.poseEdit = { j: {joint: quat}, hip: [x,y,z], hands: {L, R} } */
import * as THREE from './three.bundle.js';
import { applyPose } from './characters.js';
import { syncReal } from './real.js';

const ROT = ['head', 'neck', 'chest', 'spine', 'uaL', 'faL', 'uaR', 'faR', 'thL', 'shL', 'thR', 'shR', 'handL', 'handR', 'footL', 'footR'];
const IK = { handL: ['uaL', 'faL'], handR: ['uaR', 'faR'], footL: ['thL', 'shL'], footR: ['thR', 'shR'] };
export const HANDS = { relaxed: 'Relaxed', open: 'Open', fist: 'Fist', point: 'Pointing', hold: 'Holding', peace: 'Two fingers up' };
const MIRROR = (k) => k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k;

export class PoseEditor {
  constructor({ engine, canvas, setOrbit, onChange, onCommit }) {
    this.e = engine; this.cv = canvas; this.setOrbit = setOrbit; this.onChange = onChange; this.onCommit = onCommit;
    this.on = false; this.joint = null; this.root = null; this.p = null;
    this.dots = new THREE.Group(); this.dots.name = 'poseDots'; engine.helpers.add(this.dots);
    this.target = new THREE.Object3D(); engine.scene.add(this.target);
    this.tc = new THREE.TransformControls(engine.editCam, canvas); this.tc.setSize(.7);
    this.tcH = this.tc.getHelper ? this.tc.getHelper() : this.tc; engine.helpers.add(this.tcH); this.tc.enabled = false;
    this.tc.addEventListener('dragging-changed', (ev) => { this.setOrbit(!ev.value); if (!ev.value) this.onCommit(); });
    this.tc.addEventListener('objectChange', () => this.changed());
    const geo = new THREE.SphereGeometry(1, 12, 8);
    this.matRot = new THREE.MeshBasicMaterial({ color: '#f08cff', depthTest: false, transparent: true, opacity: .9 });
    this.matIK = new THREE.MeshBasicMaterial({ color: '#ffa800', depthTest: false, transparent: true, opacity: .95 });
    this.matSel = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false });
    this.geo = geo;
  }
  camera() { return this.e.view === 'shot' ? this.e.shotCam : this.e.editCam; }
  start(id) {
    const root = this.e.ents.get(id); const p = this.e.find(id); if (!root || !p || !p.age) return false;
    this.on = true; this.root = root; this.p = p; p.poseEdit = p.poseEdit || { j: {}, hands: {} }; p.poseEdit.j = p.poseEdit.j || {};
    this.buildDots(); this.place(); return true;
  }
  stop() { this.on = false; this.joint = null; this.tc.detach(); this.tc.enabled = false; this.dots.clear(); this.root = null; this.p = null; }
  buildDots() {
    this.dots.clear(); const H = this.root.userData.H;
    const mk = (k, mat, r) => { const m = new THREE.Mesh(this.geo, mat); m.scale.setScalar(r * H); m.userData.joint = k; m.renderOrder = 999; this.dots.add(m); return m; };
    for (const k of ROT) if (!IK[k]) mk(k, this.matRot, .014);
    for (const k of Object.keys(IK)) mk(k, this.matIK, .019);
    mk('hips', this.matIK, .022);
  }
  place() {   // keep the dots on the joints (called every frame while editing)
    if (!this.on || !this.root) return; this.root.updateMatrixWorld(true); const J = this.root.userData.J;
    for (const d of this.dots.children) { const g = J[d.userData.joint]; if (g) g.getWorldPosition(d.position); d.material = d.userData.joint === this.joint ? this.matSel : IK[d.userData.joint] || d.userData.joint === 'hips' ? this.matIK : this.matRot; }
  }
  pick(nx, ny) {   // returns true if a dot was hit
    if (!this.on) return false;
    const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(nx, ny), this.camera());
    const hit = rc.intersectObjects(this.dots.children, false)[0]; if (!hit) return false;
    this.selectJoint(hit.object.userData.joint); return true;
  }
  selectJoint(k) {
    this.joint = k; const J = this.root.userData.J; this.tc.camera = this.camera(); this.tc.enabled = true;
    if (IK[k] || k === 'hips') { J[k].getWorldPosition(this.target.position); this.target.quaternion.identity(); this.tc.setMode('translate'); this.tc.setSpace('world'); this.tc.attach(this.target); }
    else { this.tc.setMode('rotate'); this.tc.setSpace('local'); this.tc.attach(J[k]); }
    this.place(); this.onChange && this.onChange();
  }
  changed() {
    const k = this.joint, J = this.root.userData.J; if (!k) return;
    if (k === 'hips') {   // move the hips in the person's own frame
      const local = this.root.worldToLocal(this.target.position.clone()); const base = this.root.userData.hipBase || (this.root.userData.hipBase = J.hips.position.clone().sub(new THREE.Vector3(...(this.p.poseEdit.hip || [0, 0, 0]))));
      this.p.poseEdit.hip = [local.x - base.x, local.y - base.y, local.z - base.z].map(v => +v.toFixed(4));
      J.hips.position.copy(local);
    } else if (IK[k]) this.solveIK(k);
    this.store(IK[k] || (k === 'hips' ? [] : [k]));
    syncReal(this.root); this.place(); this.e.dirty = true;
  }
  store(keys) {   // edit = presetQ⁻¹ · current
    const J = this.root.userData.J, P = this.root.userData.presetQ;
    for (const k of keys) { const q = P[k].clone().invert().multiply(J[k].quaternion); this.p.poseEdit.j[k] = [q.x, q.y, q.z, q.w].map(v => +v.toFixed(5)); }
  }
  solveIK(end) {   // analytic two-bone IK, keeping the current bend plane
    const J = this.root.userData.J, [a, b] = IK[end];
    const A = J[a].getWorldPosition(new THREE.Vector3()), B = J[b].getWorldPosition(new THREE.Vector3()), C = J[end].getWorldPosition(new THREE.Vector3());
    const T = this.target.position.clone(); const l1 = A.distanceTo(B), l2 = B.distanceTo(C);
    let d = A.distanceTo(T); d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-4), l1 + l2 - 1e-4);
    const dirT = T.clone().sub(A).normalize();
    let pole = B.clone().sub(A).projectOnPlane(dirT); if (pole.lengthSq() < 1e-8) pole = new THREE.Vector3(0, 0, end.startsWith('foot') ? 1 : -1).projectOnPlane(dirT);
    pole.normalize();
    const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const Bnew = A.clone().addScaledVector(dirT, cosA * l1).addScaledVector(pole, sinA * l1), Cnew = A.clone().addScaledVector(dirT, d);
    const turn = (g, from, to, child) => {   // rotate joint g so its child moves from `from` to `to` (world)
      const pos = g.getWorldPosition(new THREE.Vector3()); const q = new THREE.Quaternion().setFromUnitVectors(from.clone().sub(pos).normalize(), to.clone().sub(pos).normalize());
      const wq = g.getWorldQuaternion(new THREE.Quaternion()); const pw = g.parent.getWorldQuaternion(new THREE.Quaternion());
      g.quaternion.copy(pw.invert().multiply(q.multiply(wq))); g.updateMatrixWorld(true);
    };
    turn(J[a], B, Bnew); const C2 = J[end].getWorldPosition(new THREE.Vector3()); turn(J[b], C2, Cnew);
  }
  mirror() {
    if (!this.p) return; const E = this.p.poseEdit, j = {};
    for (const [k, q] of Object.entries(E.j || {})) j[MIRROR(k)] = [q[0], -q[1], -q[2], q[3]];
    E.j = j; if (E.hip) E.hip = [-E.hip[0], E.hip[1], E.hip[2]];
    E.hands = { L: (E.hands || {}).R, R: (E.hands || {}).L };
    this.reapply();
  }
  reset() { if (!this.p) return; this.p.poseEdit = { j: {}, hands: this.p.poseEdit?.hands || {} }; this.root.userData.hipBase = null; this.reapply(); }
  reapply() { applyPose(this.root, this.p.pose); this.root.userData.hipBase = null; syncReal(this.root); if (this.joint) this.selectJoint(this.joint); this.place(); this.e.dirty = true; this.onCommit(); }
}

/* hand shapes for the realistic body's finger bones: curl angles per finger (deg) for the three phalanges */
export const HAND_CURL = {
  relaxed: { thumb: [10, 15, 10], index: [12, 18, 10], middle: [16, 22, 12], ring: [20, 26, 14], pinky: [24, 28, 16] },
  open: { thumb: [0, 0, 0], index: [0, 0, 0], middle: [0, 0, 0], ring: [0, 0, 0], pinky: [0, 0, 0] },
  fist: { thumb: [30, 40, 35], index: [80, 95, 60], middle: [85, 95, 60], ring: [85, 95, 60], pinky: [85, 95, 60] },
  point: { thumb: [30, 40, 35], index: [0, 4, 2], middle: [85, 95, 60], ring: [85, 95, 60], pinky: [85, 95, 60] },
  hold: { thumb: [25, 25, 15], index: [45, 55, 35], middle: [50, 60, 35], ring: [50, 60, 35], pinky: [50, 60, 35] },
  peace: { thumb: [30, 40, 35], index: [0, 4, 2], middle: [0, 4, 2], ring: [85, 95, 60], pinky: [85, 95, 60] },
};

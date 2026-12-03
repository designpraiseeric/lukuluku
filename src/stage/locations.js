/* Lukuluku Stage — the classic lab's photographed locations, as set pieces and presets.
   loc_room and loc_street are the same models the reference plates were rendered from (cast/set_room.glb,
   cast/set_street.glb). Their lamps, neon, bulbs, sodium globes and lit windows glow; the light they throw comes
   from ordinary Stage lights placed in each preset, so you can dim, gel or switch them like any other light.
   S1–S5 are the classic lab's catalog scenes rebuilt with posable realistic people. */
import * as THREE from './three.bundle.js';
import { GLTFLoader } from './three.bundle.js';

export const LOCATION_KIT = {
  loc_room: { label: 'Lived-in room (photographed set)', size: [1, 1, 1], color: '#ffffff', cat: 'Locations', src: 'set_room' },
  loc_street: { label: 'Wet brick street at night (photographed set)', size: [1, 1, 1], color: '#ffffff', cat: 'Locations', src: 'set_street' },
};

let loader = null; const cache = new Map();
export let onLocationLoaded = null; export const setOnLocationLoaded = (f) => { onLocationLoaded = f; };
const GLOW = { M_neon: ['#ff3aa8', 3], M_bulb: ['#ffd29a', 4], M_lampshade: ['#ffc98a', 1.2], M_sodium: ['#ffb35c', 6], M_street_neon: ['#ff2a8a', 5], M_shopwindow: ['#ffcf9a', 1.6], M_win_on: ['#ffd9a0', 1.4] };

export function buildLocation(T, g, o, night) {
  const src = LOCATION_KIT[T].src; g.scale.set(...(o.size || [1, 1, 1]));
  if (!loader) loader = new GLTFLoader();
  if (!cache.has(src)) cache.set(src, loader.loadAsync(new URL(`../cast/${src}.glb`, import.meta.url).href).then((r) => r.scene));
  cache.get(src).then((scene) => {
    const m = scene.clone(true);
    m.traverse((x) => { if (!x.isMesh) return; x.castShadow = x.receiveShadow = true; const mat = x.material = x.material.clone(); const gl = GLOW[mat.name];
      if (gl) { const lit = night || mat.name === 'M_lampshade' || mat.name === 'M_neon' || mat.name === 'M_bulb'; mat.emissive = new THREE.Color(gl[0]); mat.emissiveIntensity = lit ? gl[1] : 0; x.castShadow = false; if (mat.name === 'M_lampshade') mat.side = THREE.DoubleSide; }
      if (/asphalt/i.test(mat.name || '')) mat.roughness = night ? .32 : .6; });
    g.add(m); g.traverse((x) => { x.userData.owner = g.userData.owner || o.id; }); onLocationLoaded && onLocationLoaded();
  }).catch(() => { const err = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff3aa8', wireframe: true })); g.add(err); });
}

/* people stand-ins for the catalog cast */
const ADEBAYO = { name: 'Adebayo', age: 'young', sex: 'm', skin: 's2', heritage: 'yoruba', costume: 'vest_shorts', c1: 'white', c2: 'charcoal', hair: 'lowcut' };
const AMARA = { name: 'Amara', age: 'young', sex: 'f', skin: 's3', heritage: 'igbo', costume: 'ankara_dress', c1: 'denim', c2: 'orange', hair: 'afro' };
const ROOM_LIGHTS = (O, on = true) => [O('lamp', 1.0, -2.9, 0, { y: .6, fixture: false, label: 'Table lamp (in the set)', on }), O('neon', 1.9, -3.4, 0, { y: 1.95, fixture: false, size: [.6, .25, .05], label: 'Neon sign (in the set)', on }),
  O('bulb', -1.1, -7.4, 0, { fixture: false, hang: 1.7, label: 'Corridor bulbs (in the set)', on })];
const STREET_LIGHTS = (O, on = true) => [...[[3.2, -4], [-3.2, -12], [3.2, -20], [-3.2, -28]].map(([x, z], i) => O('tubelight', x, z, 0, { y: 4.3, kelvin: 2000, I: 140, fixture: false, label: 'Sodium lamp ' + (i + 1), on })),
  O('neon', -4.3, -6, 90, { y: 2.6, fixture: false, size: [.8, .3, .05], label: 'Street neon (in the set)', on }), O('tubelight', -3.9, -6, 0, { y: 1.3, kelvin: 2900, I: 8, fixture: false, label: 'Shop window glow', on })];

export function locationPresets(O) {
  return {
    S1b: { label: 'Portrait room, deep skin (S1b)', env: { sky: 'night', ambient: .05 }, desc: 'a dim lived-in room with a doorway and a table lamp behind him',
      objects: () => [O('loc_room', 0, 0, 0), ...ROOM_LIGHTS(O)], people: [{ ...ADEBAYO, pose: 'stand', pos: [0, 0], rotY: 0, lookAt: 'camera' }],
      cam: { frame: ['Adebayo'], size: 'CU', O: 'O1', az: 0 }, look: { L: 'L3', H: 'H0', C: 'C1' } },
    S1: { label: 'Portrait room, light skin (S1)', env: { sky: 'night', ambient: .05 }, desc: 'a dim lived-in room with a doorway and a table lamp behind him',
      objects: () => [O('loc_room', 0, 0, 0), ...ROOM_LIGHTS(O)], people: [{ name: 'Tom', age: 'adult', sex: 'm', skin: 's10', heritage: 'european', costume: 'tee_jeans', c1: 'charcoal', c2: 'denim', hair: 'bald', facial: 'stubble', pose: 'stand', pos: [0, 0], rotY: 0, lookAt: 'camera' }],
      cam: { frame: ['Tom'], size: 'CU', O: 'O1', az: 0 }, look: { L: 'L7', H: 'H0', C: 'C1' } },
    S2: { label: 'Two-shot dialogue in the room (S2)', env: { sky: 'night', ambient: .05 }, desc: 'a dim lived-in room with a doorway and a table lamp behind them',
      objects: () => [O('loc_room', 0, 0, 0), ...ROOM_LIGHTS(O)],
      people: [{ ...ADEBAYO, pose: 'relaxed', pos: [-.33, -.05], rotY: 62, lookAt: 'Amara' }, { ...AMARA, pose: 'arms_crossed', pos: [.36, -.12], rotY: -62, lookAt: 'Adebayo' }],
      cam: { frame: ['Adebayo', 'Amara'], size: 'MS', O: 'O1', az: 0 }, look: { L: 'L3', H: 'H0', C: 'C1' } },
    S3: { label: 'Night street, wet brick (S3)', outdoor: 1, env: { sky: 'night', ambient: .07, span: 25 }, desc: 'a narrow wet brick street at night under sodium lamps, a pink neon sign and a lit shop window',
      objects: () => [O('loc_street', 0, 0, 0), ...STREET_LIGHTS(O)], people: [{ ...ADEBAYO, pose: 'walk', pos: [0, 0], rotY: 0, lookAt: 'none' }],
      cam: { frame: ['Adebayo'], size: 'WS', O: 'O2', az: 0 }, look: { L: 'LX', H: 'H1', C: 'C2' } },
    S4: { label: 'Doorway, corridor in deep space (S4)', env: { sky: 'night', ambient: .04 }, desc: 'a doorway at the end of a dim corridor, bare bulbs behind her',
      objects: () => [O('loc_room', 0, 0, 0), ...ROOM_LIGHTS(O)], people: [{ ...AMARA, pose: 'stand', pos: [-1.1, -3.5], rotY: 0, lookAt: 'camera' }],
      cam: { frame: ['Amara'], size: 'MWS', O: 'O1', az: 0 }, look: { L: 'L10', H: 'H0', C: 'C1' } },
    S5: { label: 'Daylight street (S5)', outdoor: 1, env: { sky: 'day', ambient: .55, sun: { dir: [.4, .7, .6], color: '#fff3e0', I: 4 }, span: 25 }, desc: 'a narrow brick street in daylight, shop fronts and upstairs windows',
      objects: () => [O('loc_street', 0, 0, 0), ...STREET_LIGHTS(O, false)], people: [{ ...AMARA, pose: 'walk', pos: [.2, -6.9], rotY: 0, lookAt: 'none' }],
      cam: { frame: ['Amara'], size: 'MWS', O: 'O2', az: 0 }, look: { L: 'L14', H: 'H0', C: 'C1' } },
  };
}

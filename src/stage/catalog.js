/* Lukuluku Stage reads the look lab's own axis definitions, so both modes share one catalog. */
import '../catalog.js';
export const CATALOG = window.CATALOG;

// Stage-only lighting entry: the look's built-in rig turned into editable lights in the scene
if (CATALOG && CATALOG.lighting && !CATALOG.lighting.LX) CATALOG.lighting.LX = { name: 'Custom lighting (your lights)', recipe: 'lit only by the lights placed in the scene, as described under Lights', ref: '—', stage: 1 };

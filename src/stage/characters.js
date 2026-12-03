/* Lukuluku Stage — characters.
   Procedural, rigged, stylised people: blocking figures that carry age, build, skin tone, hair,
   headwear and costume clearly enough for a storyboard and for an AI to read, with exact joints
   for pose maps. Faces +Z; character's left is +X. Units: metres. */
import * as THREE from './three.bundle.js';
import { syncReal } from './real.js';

/* ---------------- palettes ---------------- */
export const SKIN = [
  { id: 's1', hex: '#2e1a12', word: 'very deep brown' }, { id: 's2', hex: '#3d2218', word: 'deep brown' },
  { id: 's3', hex: '#4e2c1e', word: 'dark brown' }, { id: 's4', hex: '#623a27', word: 'rich brown' },
  { id: 's5', hex: '#7a4a32', word: 'medium brown' }, { id: 's6', hex: '#93603f', word: 'warm brown' },
  { id: 's7', hex: '#ae7a56', word: 'light brown' }, { id: 's8', hex: '#c69470', word: 'tan' },
  { id: 's9', hex: '#dcae8c', word: 'light olive' }, { id: 's10', hex: '#edc8ab', word: 'fair' },
];
export const COLORS = {
  cream: '#e9dfc8', white: '#efefec', black: '#161616', charcoal: '#36383b', grey: '#7c7f84', navy: '#1d2a4a',
  'royal blue': '#2948a8', 'sky blue': '#77a7d6', teal: '#1f7a7a', emerald: '#1d7a4a', olive: '#5e6b2e',
  mustard: '#c99a2e', gold: '#d4a63a', orange: '#d9682a', red: '#b8262b', maroon: '#6a1c22', wine: '#5a1832',
  pink: '#d97aa0', purple: '#5b2a7a', lavender: '#a597c9', brown: '#5b3a24', tan: '#b48a5e', khaki: '#a89b6e', denim: '#3a5578',
};
export const HERITAGE = [
  ['nigerian', 'Nigerian'], ['yoruba', 'Yoruba'], ['igbo', 'Igbo'], ['hausa', 'Hausa-Fulani'], ['west-african', 'West African'],
  ['east-african', 'East African'], ['southern-african', 'Southern African'], ['north-african', 'North African'],
  ['arab', 'Arab'], ['south-asian', 'South Asian'], ['east-asian', 'East Asian'], ['european', 'European'],
  ['latin-american', 'Latin American'], ['mixed', 'mixed-heritage'], ['', '(not stated)'],
];
export const AGES = {
  child: { label: 'Child', H: [1.26, 1.24], heads: 5.9, leg: .46, words: ['a boy of about eight', 'a girl of about eight'] },
  teen: { label: 'Teen', H: [1.66, 1.58], heads: 7.0, leg: .51, words: ['a teenage boy', 'a teenage girl'] },
  young: { label: 'Young adult', H: [1.77, 1.65], heads: 7.5, leg: .52, words: ['a young man in his twenties', 'a young woman in her twenties'] },
  adult: { label: 'Adult', H: [1.76, 1.64], heads: 7.5, leg: .52, words: ['a man in his forties', 'a woman in her forties'] },
  elder: { label: 'Elder', H: [1.70, 1.58], heads: 7.3, leg: .51, words: ['an elderly man', 'an elderly woman'] },
};
export const BUILDS = { slim: { w: .9, belly: 0, label: 'Slim' }, average: { w: 1, belly: 0, label: 'Average' }, broad: { w: 1.1, belly: .2, label: 'Broad' }, heavy: { w: 1.2, belly: 1, label: 'Heavy' } };
export const HAIR = {
  lowcut: { label: 'Low cut', word: 'low-cut hair' }, bald: { label: 'Bald', word: 'a clean-shaven head' },
  afro: { label: 'Afro', word: 'a full afro' }, twists: { label: 'Twists', word: 'short twists' },
  locs: { label: 'Locs', word: 'shoulder-length locs' }, braids: { label: 'Box braids', word: 'long box braids' },
  cornrows: { label: 'Cornrows', word: 'cornrows' }, bun: { label: 'Bun', word: 'hair pulled back in a neat bun' },
  bob: { label: 'Bob', word: 'a straight bob' }, long: { label: 'Long', word: 'long straight hair' },
};
export const HEADWEAR = {
  none: { label: 'None', word: '' }, gele: { label: 'Gele', word: 'a tall gele head-tie' }, fila: { label: 'Fila cap', word: 'a fila cap' },
  hijab: { label: 'Hijab', word: 'a hijab' }, wrap: { label: 'Headwrap', word: 'a headwrap' }, cap: { label: 'Baseball cap', word: 'a baseball cap' },
  beret: { label: 'Beret', word: 'a beret' }, fedora: { label: 'Fedora', word: 'a fedora hat' },
};
export const FACIAL = { none: { label: 'None', word: '' }, stubble: { label: 'Stubble', word: 'light stubble' }, beard: { label: 'Beard', word: 'a full beard' }, moustache: { label: 'Moustache', word: 'a moustache' }, goatee: { label: 'Goatee', word: 'a goatee' } };
export const COSTUMES = {
  tee_jeans: { label: 'T-shirt & jeans', word: (a, b) => `a ${a} t-shirt and ${b} jeans`, top: 'short', bottom: 'trousers', d: ['white', 'denim'], realM: ['tee', 'jeans', 'shoes_sneaker'], realF: ['tee_f', 'jeans', 'shoes_sneaker'] },
  vest_shorts: { label: 'Vest & shorts', word: (a, b) => `a ${a} singlet and ${b} shorts`, top: 'none', bottom: 'shorts', d: ['white', 'khaki'], realM: ['singlet', 'shorts'], realF: ['singlet', 'shorts'] },
  shirt_trousers: { label: 'Shirt & trousers', word: (a, b) => `a ${a} long-sleeved shirt and ${b} trousers`, top: 'long', bottom: 'trousers', d: ['sky blue', 'charcoal'], collar: 1, realM: ['shirt_long', 'trousers', 'shoes_m'], realF: ['shirt_long', 'trousers', 'shoes_flat'] },
  suit: { label: 'Suit & tie', word: (a, b) => `a ${a} suit with a ${b} tie`, top: 'long', bottom: 'trousers', d: ['navy', 'red'], jacket: 1, collar: 1, oneColour: 1, realM: ['mh_suit', 'shoes_dress'], realF: ['mh_suit', 'shoes_f'] },
  senator: { label: 'Senator / kaftan', word: (a, b) => `a ${a} senator kaftan with matching trousers`, top: 'long', bottom: 'trousers', d: ['cream', 'cream'], tunic: 'knee', realM: ['senator_top', 'trousers', 'shoes_dress'], realF: ['kaftan_f', 'shoes_flat'] },
  agbada: { label: 'Agbada', word: (a, b) => `a flowing ${a} agbada over a ${b} kaftan`, top: 'long', bottom: 'trousers', d: ['gold', 'cream'], tunic: 'knee', agbada: 1, realM: ['agbada', 'senator_top', 'sokoto', 'shoes_dress'], realF: ['agbada', 'kaftan_f', 'shoes_flat'] },
  buba_iro: { label: 'Buba & iro', word: (a, b) => `a ${a} buba blouse and a ${b} iro wrapper`, top: 'short', bottom: 'wrapper', d: ['white', 'purple'], pattern2: 1, realM: ['buba_m', 'sokoto', 'shoes_dress'], realF: ['buba', 'iro', 'shoes_flat'] },
  ankara_dress: { label: 'Ankara dress', word: (a, b) => `a knee-length ${a} Ankara-print dress`, top: 'short', bottom: 'skirt', d: ['orange', 'teal'], pattern: 1, dress: 1, realM: ['senator_top', 'trousers', 'shoes_dress'], realF: ['ankara_dress', 'shoes_flat'] },
  abaya: { label: 'Abaya / jalabiya', word: (a) => `a long ${a} abaya`, top: 'long', bottom: 'robe', d: ['black', 'black'], realM: ['jalabiya', 'shoes_dress'], realF: ['abaya', 'shoes_flat'] },
  school: { label: 'School uniform', word: (a, b) => `a ${a} school shirt with ${b} shorts or skirt`, top: 'short', bottom: 'school', d: ['white', 'navy'], collar: 1, realM: ['shirt_school', 'shorts', 'shoes_m'], realF: ['blouse_school_f', 'school_skirt', 'shoes_m'] },
  scrubs: { label: 'Medical scrubs', word: (a) => `${a} medical scrubs`, top: 'short', bottom: 'trousers', d: ['teal', 'teal'], realM: ['scrub_top', 'scrub_trousers', 'shoes_sneaker'], realF: ['scrub_top', 'scrub_trousers', 'shoes_sneaker'] },
  hoodie: { label: 'Hoodie & joggers', word: (a, b) => `a ${a} hoodie and ${b} joggers`, top: 'long', bottom: 'trousers', d: ['grey', 'black'], hood: 1, realM: ['hoodie', 'joggers', 'shoes_sneaker'], realF: ['hoodie', 'joggers', 'shoes_sneaker'] },
  clergy: { label: 'Clergy robe', word: (a, b) => `a ${a} clergy robe with a ${b} stole`, top: 'long', bottom: 'robe', d: ['black', 'gold'], stole: 1, realM: ['cassock', 'shoes_dress'], realF: ['cassock', 'shoes_flat'] },
  uniform: { label: 'Work uniform', word: (a, b) => `a ${a} work uniform with ${b} trousers`, top: 'long', bottom: 'trousers', d: ['khaki', 'khaki'], collar: 1, realM: ['shirt_long', 'trousers', 'shoes_m'], realF: ['shirt_long', 'trousers', 'shoes_m'] },
  ankara_gown: { label: 'Ankara gown (long)', word: (a, b) => `a floor-length ${a} and ${b} Ankara gown`, top: 'short', bottom: 'robe', d: ['emerald', 'gold'], pattern: 1, dress: 1, realM: ['senator_top', 'trousers', 'shoes_dress'], realF: ['ankara_gown', 'shoes_flat'] },
  kaftan: { label: 'Long kaftan (bubu)', word: (a, b) => `a long flowing ${a} kaftan`, top: 'long', bottom: 'robe', d: ['wine', 'gold'], pattern: 1, realM: ['jalabiya', 'shoes_dress'], realF: ['kaftan_f', 'shoes_flat'] },
  wrapper_buba: { label: 'Buba & wrapper (men)', word: (a, b) => `a ${a} buba shirt with a ${b} wrapper tied at the waist`, top: 'short', bottom: 'wrapper', d: ['white', 'maroon'], pattern2: 1, realM: ['buba_m', 'wrapper_m', 'shoes_dress'], realF: ['buba', 'iro', 'shoes_flat'] },
  jacket_jeans: { label: 'Jacket & jeans', word: (a, b) => `a ${a} jacket over a shirt, with ${b} jeans`, top: 'long', bottom: 'trousers', d: ['charcoal', 'denim'], jacket: 1, realM: ['mh_jacket_jeans', 'shoes_m'], realF: ['mh_jacket_jeans', 'shoes_f'] },
  denim_shirt: { label: 'Denim shirt & jeans', word: (a, b) => `a ${a} denim shirt and ${b} jeans`, top: 'long', bottom: 'trousers', d: ['denim', 'denim'], collar: 1, realM: ['mh_denimshirt_jeans', 'shoes_m'], realF: ['mh_denimshirt_jeans', 'shoes_f'] },
  striped_shirt: { label: 'Striped shirt & jeans', word: (a, b) => `a ${a} striped shirt and ${b} jeans`, top: 'long', bottom: 'trousers', d: ['wine', 'denim'], collar: 1, realM: ['mh_stripeshirt_jeans', 'shoes_m'], realF: ['mh_stripeshirt_jeans', 'shoes_f'] },
  office_skirt: { label: 'Blouse & pencil skirt', word: (a, b) => `a ${a} blouse and a ${b} pencil skirt`, top: 'long', bottom: 'skirt', d: ['white', 'charcoal'], collar: 1, realM: ['shirt_long', 'trousers', 'shoes_dress'], realF: ['mh_blouse_skirt', 'shoes_f'] },
  overalls: { label: 'Overalls', word: (a, b) => `${b} work overalls over a ${a} t-shirt`, top: 'short', bottom: 'trousers', d: ['white', 'royal blue'], realM: ['mh_overalls', 'shoes_m'], realF: ['mh_overalls', 'shoes_m'] },
  shirt_skirt: { label: 'Shirt & skirt', word: (a, b) => `a ${a} shirt and a knee-length ${b} skirt`, top: 'long', bottom: 'skirt', d: ['sky blue', 'navy'], collar: 1, realM: ['shirt_long', 'trousers', 'shoes_m'], realF: ['shirt_long', 'school_skirt', 'shoes_flat'] },
  jalabiya: { label: 'Jalabiya / long robe', word: (a) => `a long ${a} jalabiya`, top: 'long', bottom: 'robe', d: ['white', 'white'], realM: ['jalabiya', 'shoes_dress'], realF: ['abaya', 'shoes_flat'] },
};

/* ---------------- poses (degrees; X flex forward is negative for arms/thighs) ---------------- */
const P = (o) => o;
export const POSES = {
  stand: { label: 'Standing', word: 'standing', j: P({ uaL: [0, 0, 6], uaR: [0, 0, -6], faL: [-8, 0, 0], faR: [-8, 0, 0] }) },
  relaxed: { label: 'Standing, weight on one leg', word: 'standing relaxed, weight on one leg', j: P({ hips: [0, 0, 3], spine: [0, 0, -3], thR: [-4, 0, -3], shR: [8, 0, 0], uaL: [0, 0, 5], uaR: [0, 0, -5], faL: [-12, 0, 0], faR: [-6, 0, 0], head: [0, 0, 3] }) },
  walk: { label: 'Walking', word: 'walking', j: P({ thL: [-22, 0, 0], shL: [8, 0, 0], thR: [16, 0, 0], shR: [22, 0, 0], footR: [-10, 0, 0], uaL: [16, 0, 5], uaR: [-18, 0, -5], faL: [-12, 0, 0], faR: [-25, 0, 0], spine: [3, 0, 0] }) },
  run: { label: 'Running', word: 'running', j: P({ spine: [14, 0, 0], thL: [-60, 0, 0], shL: [70, 0, 0], thR: [25, 0, 0], shR: [85, 0, 0], uaL: [35, 0, 8], uaR: [-45, 0, -8], faL: [-80, 0, 0], faR: [-95, 0, 0], head: [-10, 0, 0] }), dy: -.02 },
  sit: { label: 'Sitting on a chair', word: 'seated', j: P({ thL: [-88, 0, 4], thR: [-88, 0, -4], shL: [88, 0, 0], shR: [88, 0, 0], uaL: [-22, 0, 6], uaR: [-22, 0, -6], faL: [-55, 0, 0], faR: [-55, 0, 0] }), sit: 1 },
  sitlean: { label: 'Sitting, leaning forward', word: 'seated, leaning forward with elbows on knees', j: P({ spine: [26, 0, 0], chest: [8, 0, 0], head: [-22, 0, 0], thL: [-88, 0, 6], thR: [-88, 0, -6], shL: [80, 0, 0], shR: [80, 0, 0], uaL: [-45, 0, 0], uaR: [-45, 0, 0], faL: [-70, 0, 0], faR: [-70, 0, 0] }), sit: 1 },
  sitfloor: { label: 'Sitting on the floor', word: 'sitting cross-legged on the floor', j: P({ thL: [-78, -30, 40], thR: [-78, 30, -40], shL: [130, 0, 0], shR: [130, 0, 0], uaL: [-20, 0, 8], uaR: [-20, 0, -8], faL: [-50, 0, 0], faR: [-50, 0, 0] }), floor: 1 },
  kneel: { label: 'Kneeling', word: 'kneeling', j: P({ thL: [-5, 0, 3], thR: [-5, 0, -3], shL: [95, 0, 0], shR: [95, 0, 0], footL: [60, 0, 0], footR: [60, 0, 0], uaL: [-5, 0, 6], uaR: [-5, 0, -6], faL: [-15, 0, 0], faR: [-15, 0, 0] }), kneel: 1 },
  pray: { label: 'Kneeling in prayer', word: 'kneeling in prayer, hands together', j: P({ thL: [-5, 0, 3], thR: [-5, 0, -3], shL: [95, 0, 0], shR: [95, 0, 0], footL: [60, 0, 0], footR: [60, 0, 0], head: [22, 0, 0], uaL: [-30, 0, -14], uaR: [-30, 0, 14], faL: [-105, -25, 0], faR: [-105, 25, 0] }), kneel: 1 },
  lie: { label: 'Lying on the back', word: 'lying on their back', j: P({ uaL: [0, 0, 10], uaR: [0, 0, -10], faL: [-10, 0, 0], faR: [-10, 0, 0] }), lie: 1 },
  arms_crossed: { label: 'Arms crossed', word: 'standing with arms crossed', j: P({ uaL: [-18, 0, 12], uaR: [-18, 0, -12], faL: [-100, -78, 0], faR: [-100, 78, 0] }) },
  hips: { label: 'Hands on hips', word: 'standing with hands on hips', j: P({ uaL: [8, 0, 42], uaR: [8, 0, -42], faL: [-95, -70, 0], faR: [-95, 70, 0] }) },
  point: { label: 'Pointing', word: 'pointing ahead', j: P({ uaR: [-82, 0, -8], faR: [-4, 0, 0], uaL: [0, 0, 6], faL: [-10, 0, 0], chest: [0, -8, 0] }) },
  phone: { label: 'On the phone', word: 'talking on a phone held to the ear', j: P({ uaR: [-25, 0, -32], faR: [-150, 20, 0], uaL: [0, 0, 6], faL: [-10, 0, 0], head: [0, 0, -6] }), prop: 'phoneEar' },
  texting: { label: 'Looking at a phone', word: 'looking down at a phone in their hands', j: P({ uaL: [-12, 0, -2], uaR: [-12, 0, 2], faL: [-88, -32, 0], faR: [-88, 32, 0], head: [28, 0, 0] }), prop: 'phoneHand' },
  wave: { label: 'Waving', word: 'waving', j: P({ uaR: [0, 0, -105], faR: [0, 0, -65], uaL: [0, 0, 6], faL: [-10, 0, 0] }) },
  hug: { label: 'Arms open / embrace', word: 'reaching forward with open arms', j: P({ uaL: [-68, 0, 22], uaR: [-68, 0, -22], faL: [-35, 20, 0], faR: [-35, -20, 0] }) },
  worship: { label: 'Hands raised', word: 'with both hands raised', j: P({ uaL: [-20, 0, 150], uaR: [-20, 0, -150], faL: [-15, 0, 0], faR: [-15, 0, 0], head: [-18, 0, 0] }) },
  pockets: { label: 'Hands in pockets', word: 'standing with hands in pockets', j: P({ uaL: [6, 0, 12], uaR: [6, 0, -12], faL: [-28, -20, 0], faR: [-28, 20, 0] }) },
  think: { label: 'Hand on chin', word: 'thinking, hand on chin', j: P({ uaL: [-20, 0, 10], faL: [-95, -75, 0], uaR: [-30, 0, -10], faR: [-140, 30, 0], head: [6, 0, 0] }) },
  grief: { label: 'Face in hands', word: 'with their face buried in their hands', j: P({ spine: [16, 0, 0], head: [30, 0, 0], uaL: [-45, 0, -6], uaR: [-45, 0, 6], faL: [-140, -20, 0], faR: [-140, 20, 0] }) },
  defend: { label: 'Guarded / fists up', word: 'in a guarded stance with fists raised', j: P({ thL: [-12, 0, 4], shL: [14, 0, 0], thR: [8, 0, -6], shR: [14, 0, 0], spine: [6, 0, 0], uaL: [-40, 0, 10], uaR: [-40, 0, -10], faL: [-125, -20, 0], faR: [-125, 20, 0] }), dy: -.02 },
  carry: { label: 'Carrying on the head', word: 'balancing a load on their head with one hand', j: P({ uaR: [-10, 0, -150], faR: [-20, 0, -15], uaL: [0, 0, 6], faL: [-10, 0, 0] }), prop: 'headLoad' },
};

/* ---------------- pose layers: a base pose (legs, hips, whole-body flags) plus arms, torso and head on top ----------------
   Each arm is written for the LEFT side; the right side is the mirror (y and z flipped). p.layers = { armL, armR, torso, head } */
export const ARMS = {
  down: { label: 'Down by the side', word: 'arm by their side', ua: [0, 0, 6], fa: [-8, 0, 0] },
  lap: { label: 'Resting on the lap', word: 'hand resting on the lap', ua: [-22, 0, 6], fa: [-55, 0, 0] },
  raised: { label: 'Raised high', word: 'arm raised high', ua: [-20, 0, 150], fa: [-15, 0, 0] },
  up: { label: 'Straight up', word: 'arm straight up', ua: [0, 0, 172], fa: [0, 0, 0] },
  out: { label: 'Out to the side', word: 'arm stretched out to the side', ua: [0, 0, 85], fa: [-5, 0, 0] },
  forward: { label: 'Reaching forward', word: 'arm reaching forward', ua: [-80, 0, 6], fa: [-8, 0, 0] },
  open: { label: 'Open, welcoming', word: 'arm open in welcome', ua: [-68, 0, 22], fa: [-35, 20, 0] },
  point: { label: 'Pointing', word: 'pointing', ua: [-82, 0, 8], fa: [-4, 0, 0], hand: 'point' },
  wave: { label: 'Waving', word: 'waving', ua: [0, 0, 105], fa: [0, 0, 65], hand: 'open' },
  hip: { label: 'Hand on hip', word: 'hand on hip', ua: [8, 0, 42], fa: [-95, -70, 0] },
  crossed: { label: 'Folded across chest', word: 'arm folded across the chest', ua: [-18, 0, 12], fa: [-100, -78, 0] },
  pray: { label: 'Hands together', word: 'hands pressed together', ua: [-30, 0, -14], fa: [-105, -25, 0] },
  pocket: { label: 'In pocket', word: 'hand in pocket', ua: [6, 0, 12], fa: [-28, -20, 0] },
  chin: { label: 'Hand on chin', word: 'hand on chin', ua: [-30, 0, 10], fa: [-140, -30, 0] },
  face: { label: 'Hand over face', word: 'hand over the face', ua: [-45, 0, -6], fa: [-140, -20, 0] },
  ear: { label: 'Phone to ear', word: 'holding a phone to the ear', ua: [-25, 0, 32], fa: [-150, -20, 0], hand: 'hold' },
  hold: { label: 'Holding in front', word: 'holding something in front', ua: [-12, 0, -2], fa: [-88, -32, 0], hand: 'hold' },
  fist: { label: 'Fist up, guarded', word: 'fist raised', ua: [-40, 0, 10], fa: [-125, -20, 0], hand: 'fist' },
  head: { label: 'Steadying a load on the head', word: 'steadying a load on the head', ua: [-10, 0, 150], fa: [-20, 0, 15] },
  behind: { label: 'Behind the back', word: 'hand behind the back', ua: [18, 0, 14], fa: [-75, 45, 0] },
};
export const TORSO = {
  upright: { label: 'Upright', word: '', j: { spine: [0, 0, 0], chest: [0, 0, 0] } },
  lean: { label: 'Leaning forward', word: 'leaning forward', j: { spine: [20, 0, 0], chest: [6, 0, 0] } },
  bow: { label: 'Bowing', word: 'bowing', j: { spine: [38, 0, 0], chest: [12, 0, 0] } },
  back: { label: 'Leaning back', word: 'leaning back', j: { spine: [-12, 0, 0], chest: [-6, 0, 0] } },
  slump: { label: 'Slumped', word: 'slumped', j: { spine: [12, 0, 0], chest: [14, 0, 0] } },
  twistL: { label: 'Turned to their left', word: 'turning to their left', j: { spine: [0, 14, 0], chest: [0, 18, 0] } },
  twistR: { label: 'Turned to their right', word: 'turning to their right', j: { spine: [0, -14, 0], chest: [0, -18, 0] } },
  sideL: { label: 'Leaning to their left', word: 'leaning to one side', j: { spine: [0, 0, 10], chest: [0, 0, 6] } },
  sideR: { label: 'Leaning to their right', word: 'leaning to one side', j: { spine: [0, 0, -10], chest: [0, 0, -6] } },
};
export const HEADS = {
  level: { label: 'Level', word: '', j: { head: [0, 0, 0] } },
  down: { label: 'Looking down', word: 'head bowed', j: { head: [28, 0, 0] } },
  up: { label: 'Looking up', word: 'looking up', j: { head: [-24, 0, 0] } },
  tiltL: { label: 'Tilted to their left', word: 'head tilted', j: { head: [0, 0, 14] } },
  tiltR: { label: 'Tilted to their right', word: 'head tilted', j: { head: [0, 0, -14] } },
  turnL: { label: 'Turned to their left', word: 'looking over their shoulder', j: { head: [0, 40, 0] } },
  turnR: { label: 'Turned to their right', word: 'looking over their shoulder', j: { head: [0, -40, 0] } },
};
const PROP_SIDE = { phoneEar: 'R', headLoad: 'R', phoneHand: 'B' };
const ARM_PROP = { ear: 'phoneEar', head: 'headLoad' };
const mirrorE = ([x, y, z]) => [x, -y, -z];
/* the pose actually shown: base pose with any layers on top */
export function poseSpec(p) {
  const base = POSES[p && p.pose] || POSES.stand, L = (p && p.layers) || {}; const j = { ...base.j }; let prop = base.prop;
  for (const s of ['L', 'R']) { const a = ARMS[L['arm' + s]]; if (!a) continue;
    j['ua' + s] = s === 'L' ? a.ua : mirrorE(a.ua); j['fa' + s] = s === 'L' ? a.fa : mirrorE(a.fa);
    if (prop && (PROP_SIDE[prop] === s || PROP_SIDE[prop] === 'B')) prop = null; }
  for (const s of ['R', 'L']) { const ap = ARM_PROP[L['arm' + s]]; if (ap && !prop) prop = ap; }
  if (L.armL === 'hold' && L.armR === 'hold' && !prop) prop = 'phoneHand';
  const T = TORSO[L.torso]; if (T) Object.assign(j, T.j);
  const Hd = HEADS[L.head]; if (Hd) Object.assign(j, Hd.j);
  return { ...base, j, prop };
}
export function poseLabel(p) {   // short form for lists
  if (p.poseEdit && p.poseEdit.label) return p.poseEdit.label; const L = p.layers || {}, b = (POSES[p.pose] || POSES.stand).label;
  const arms = L.armL && L.armL === L.armR ? ARMS[L.armL].label.toLowerCase() : [L.armL && 'L ' + ARMS[L.armL].label.toLowerCase(), L.armR && 'R ' + ARMS[L.armR].label.toLowerCase()].filter(Boolean).join(', ');
  return [b, arms, TORSO[L.torso]?.label.toLowerCase(), HEADS[L.head]?.label.toLowerCase()].filter(Boolean).join(' + ');
}
export function layerHands(p) { const L = (p && p.layers) || {}; return { L: ARMS[L.armL]?.hand, R: ARMS[L.armR]?.hand }; }

/* ---------------- geometry helpers ---------------- */
const segGeo = (len, rTop, rBot, seg = 14) => {
  const pts = [], N = 10;
  pts.push(new THREE.Vector2(0, 0));
  for (let i = 0; i <= N; i++) { const t = i / N, r = THREE.MathUtils.lerp(rTop, rBot, t) * (1 - .12 * Math.pow(2 * t - 1, 8)); pts.push(new THREE.Vector2(r, -t * len)); }
  pts.push(new THREE.Vector2(0, -len));
  return new THREE.LatheGeometry(pts, seg);
};
const profileGeo = (prof, seg = 20) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const sph = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);

function patternTex(c1, c2, kind) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  g.fillStyle = c1; g.fillRect(0, 0, 128, 128);
  if (kind === 'ankara') {
    g.fillStyle = c2; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const cx = x * 32 + (y % 2) * 16 + 16, cy = y * 32 + 16; g.beginPath(); g.arc(cx, cy, 11, 0, 7); g.fill(); g.fillStyle = c1; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); g.fillStyle = c2; }
    g.fillStyle = '#e8c547'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 32 + (y % 2 ? 0 : 16), y * 32, 3, 0, 7); g.fill(); }
  } else if (kind === 'stripe') { g.fillStyle = c2; for (let y = 0; y < 128; y += 32) g.fillRect(0, y + 18, 128, 8); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
const cloth = (hex, rough = .85, map = null) => new THREE.MeshStandardMaterial({ color: map ? 0xffffff : hex, roughness: rough, map });

/* ---------------- build ---------------- */
let NEXT = 1;
export function defaultPerson(over = {}) {
  return Object.assign({ name: 'Person ' + (NEXT++), age: 'young', sex: 'm', build: 'average', skin: 's3', heritage: 'nigerian', hair: 'lowcut', headwear: 'none', facial: 'none',
    costume: 'tee_jeans', c1: null, c2: null, pose: 'stand', lookAt: 'none', note: '' }, over);
}
export const colorName = (hex) => Object.entries(COLORS).find(([, v]) => v === hex)?.[0] || 'coloured';
const colHex = (p, i) => COLORS[(i === 1 ? p.c1 : p.c2) || COSTUMES[p.costume].d[i - 1]] || '#888';
const colWord = (p, i) => (i === 1 ? p.c1 : p.c2) || COSTUMES[p.costume].d[i - 1];

export function buildPerson(p) {
  const A = AGES[p.age], f = p.sex === 'f' ? 1 : 0, Bd = BUILDS[p.build];
  const H = A.H[f], hu = H / A.heads, w = Bd.w;
  const hipY = A.leg * H, chinY = H - hu, neckBaseY = chinY - .03 * H, shY = neckBaseY - .022 * H, chestY = hipY + .42 * (neckBaseY - hipY);
  const shW = (f ? .105 : .122) * H * (p.age === 'child' ? 1.06 : 1) * (.94 + .06 * w), hipW = (f ? .068 : .056) * H * w;
  const skin = new THREE.MeshPhysicalMaterial({ color: SKIN.find(s => s.id === p.skin)?.hex || '#4e2c1e', roughness: .5, sheen: .4, sheenColor: new THREE.Color(.08, .05, .04), clearcoat: .08, clearcoatRoughness: .4 });
  const C = COSTUMES[p.costume];
  const pat = C.pattern ? patternTex(colHex(p, 1), colHex(p, 2), 'ankara') : null;
  const top = cloth(colHex(p, 1), .85, pat);
  const bottom = C.pattern2 ? cloth(0, .85, patternTex(colHex(p, 2), colHex(p, 1), 'ankara')) : C.dress ? top : cloth(colHex(p, 2), C.bottom === 'trousers' && colWord(p, 2) === 'denim' ? .9 : .85);
  if (p.costume === 'suit') bottom.color.set(colHex(p, 1));
  const shoe = cloth(p.costume === 'vest_shorts' ? '#2b2b2b' : '#1b1714', .55);
  const hairM = new THREE.MeshStandardMaterial({ color: p.age === 'elder' ? '#b9b5ae' : '#0f0b09', roughness: .9 });
  const root = new THREE.Group(); root.userData.kind = 'person';
  const J = {}; const mk = (name, parent, x, y, z) => { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); J[name] = g; return g; };
  const add = (parent, geo, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = me.receiveShadow = true; parent.add(me); return me; };

  const hips = mk('hips', root, 0, hipY, 0);
  const spine = mk('spine', hips, 0, 0, 0);
  const chest = mk('chest', spine, 0, chestY - hipY, 0);
  const neck = mk('neck', chest, 0, neckBaseY - chestY, 0);
  const head = mk('head', neck, 0, chinY - neckBaseY, 0);
  // torso
  const depth = f ? .62 : .6, belly = Bd.belly;
  const covTorso = C.top === 'none' ? top : top; // singlet still covers torso
  add(hips, profileGeo([[0, -.06 * H], [hipW * 1.55, -.05 * H], [hipW * 1.7, 0], [hipW * 1.45 + belly * .02, .06 * H], [0, .07 * H]]), bottom, 0, 0, 0, 1, 1, depth + .05);
  add(spine, profileGeo([[0, .04 * H], [hipW * 1.45 + belly * .03, .05 * H], [(shW * .72 + hipW * .35) * (1 + belly * .12), (chestY - hipY) * .7], [shW * .78, chestY - hipY + .02 * H], [0, chestY - hipY + .03 * H]]), covTorso, 0, 0, 0, 1, 1, depth + belly * .12);
  add(chest, profileGeo([[0, -.02 * H], [shW * .8, 0], [shW * .92, (shY - chestY) * .62], [shW * .86, (shY - chestY) * .92], [shW * .55, shY - chestY + .012 * H], [shW * .22, neckBaseY - chestY + .004 * H], [0, neckBaseY - chestY + .006 * H]]), covTorso, 0, 0, 0, 1, 1, depth);
  if (f && p.age !== 'child' && p.age !== 'teen') for (const s of [-1, 1]) add(chest, sph(.034 * H * w, 12, 8), covTorso, s * shW * .36, (shY - chestY) * .32, .06 * H * depth, 1, .85, .6);
  if (belly > .5) add(spine, sph(.12 * H, 14, 10), covTorso, 0, (chestY - hipY) * .45, .05 * H, 1.05, .9, .9);
  // neck + head
  add(neck, segGeo(chinY - neckBaseY + .02 * H, .028 * H, .03 * H), skin, 0, chinY - neckBaseY + .01 * H, 0).rotation.x = 0;
  const hr = hu * .5;
  add(head, sph(hr, 22, 16), skin, 0, hr * .98, -hr * .05, .8, 1, .92);
  add(head, sph(hr * .7, 16, 12), skin, 0, hr * .55, hr * .18, .85, .8, .9); // jaw / face
  const nose = add(head, new THREE.ConeGeometry(hr * .12, hr * .32, 10), skin, 0, hr * .78, hr * .86); nose.rotation.x = Math.PI / 2; nose.scale.set(1.25, 1, .8);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#130d0a', roughness: .25 });
  const scl = new THREE.MeshStandardMaterial({ color: '#d8d2c6', roughness: .3 }); for (const s of [-1, 1]) { add(head, sph(hr * .1, 12, 8), scl, s * hr * .29, hr * 1.02, hr * .7, 1, .75, .6); add(head, sph(hr * .062, 10, 8), eyeM, s * hr * .29, hr * 1.02, hr * .745, 1, 1, .6); add(head, sph(hr * .16, 10, 8), skin, s * hr * .79, hr * .9, -hr * .02, .4, .85, .7); }
  const lipM = new THREE.MeshStandardMaterial({ color: new THREE.Color(SKIN.find(s => s.id === p.skin)?.hex || '#4e2c1e').multiplyScalar(.7), roughness: .45 });
  add(head, new THREE.CapsuleGeometry(hr * .07, hr * .22, 4, 8), lipM, 0, hr * .48, hr * .74).rotation.z = Math.PI / 2;
  // eye/ear anchors for pose maps
  for (const [n, x, y, z] of [['eyeL', hr * .3, hr * 1.02, hr * .8], ['eyeR', -hr * .3, hr * 1.02, hr * .8], ['earL', hr * .8, hr * .9, 0], ['earR', -hr * .8, hr * .9, 0], ['nose', 0, hr * .78, hr * 1.0], ['headTop', 0, hr * 2, 0]]) mk(n, head, x, y, z);
  hair(head, hr, p, hairM, add);
  headwear(head, hr, p, add, colHex(p, 1), colHex(p, 2));
  facial(head, hr, p, hairM, add);
  // arms
  const sleeve = { none: 0, short: 1, long: 2 }[C.top];
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R';
    const ua = mk('ua' + S, chest, s * shW * .86, shY - chestY - .008 * H, -.005 * H);
    const ual = .17 * H, fal = .145 * H, ar = .03 * H * w;
    add(ua, sph(ar * .9, 12, 10), sleeve ? top : skin, 0, -ar * .35, 0, .9, 1.1, .9);
    add(ua, segGeo(ual, ar * 1.15, ar * .92), sleeve ? top : skin);
    const fa = mk('fa' + S, ua, 0, -ual, 0);
    add(fa, sph(ar * .95, 12, 8), sleeve === 2 ? top : skin);
    add(fa, segGeo(fal, ar * .92, ar * .7), sleeve === 2 ? top : skin);
    const hd = mk('hand' + S, fa, 0, -fal, 0);
    add(hd, sph(ar * .95, 12, 10), skin, 0, -.035 * H, .005 * H, .7, 1.25, .5);
    add(hd, new THREE.CapsuleGeometry(ar * .22, ar * .6, 4, 6), skin, -s * ar * .55, -.02 * H, .012 * H).rotation.z = s * .5;
    if (C.agbada) { const wing = add(ua, new THREE.BoxGeometry(.09 * H, .28 * H, .012 * H), top, s * .05 * H, -.13 * H, 0); wing.rotation.z = s * .12; const w2 = add(fa, new THREE.BoxGeometry(.11 * H, .22 * H, .012 * H), top, s * .055 * H, -.06 * H, -.01 * H); }
  }
  // legs
  const legCover = { trousers: 2, shorts: 1, school: f ? 0 : 1, skirt: 0, wrapper: 0, robe: 0 }[C.bottom];
  for (const s of [1, -1]) {
    const S = s > 0 ? 'L' : 'R';
    const th = mk('th' + S, hips, s * hipW * .95, -.03 * H, 0);
    const thl = .245 * H - .03 * H, shl = .23 * H, lr = .05 * H * w;
    add(th, sph(lr, 12, 10), legCover ? bottom : skin);
    add(th, segGeo(thl, lr, lr * .68), legCover ? bottom : skin);
    const sh = mk('sh' + S, th, 0, -thl, 0);
    add(sh, sph(lr * .7, 12, 8), legCover === 2 ? bottom : skin);
    add(sh, segGeo(shl, lr * .7, lr * .45), legCover === 2 ? bottom : skin);
    const ft = mk('foot' + S, sh, 0, -shl, 0);
    add(ft, new THREE.BoxGeometry(.055 * H, .045 * H, .14 * H), shoe, 0, -.022 * H, .04 * H);
  }
  // garments that hang from the hips/shoulders
  const kneeY = -(.245 * H - .03 * H) - .03 * H, ankleY = -(hipY - .05 * H);
  if (C.bottom === 'skirt' || (C.bottom === 'school' && f)) add(hips, profileGeo([[hipW * 1.6, .02 * H], [hipW * 2.3, kneeY * .9]], 24), bottom, 0, 0, 0, 1, 1, .8).material.side = THREE.DoubleSide;
  if (C.bottom === 'wrapper') add(hips, profileGeo([[hipW * 1.65, .04 * H], [hipW * 1.9, ankleY * .55], [hipW * 1.7, ankleY]], 24), bottom, 0, 0, 0, 1, 1, .75).material.side = THREE.DoubleSide;
  if (C.bottom === 'robe') add(chest, profileGeo([[shW * .85, shY - chestY], [hipW * 2.0, hipY - chestY - hipY + .02 * H], [hipW * 2.5, -(chestY) + .03 * H]], 24), top, 0, 0, 0, 1, 1, .72).material.side = THREE.DoubleSide;
  if (C.tunic) add(chest, profileGeo([[shW * .86, shY - chestY], [hipW * 1.9, hipY - chestY], [hipW * 2.15, hipY - chestY + kneeY * .85]], 24), C.agbada ? cloth(colHex(p, 2)) : top, 0, 0, 0, 1, 1, .72).material.side = THREE.DoubleSide;
  if (C.agbada) add(chest, profileGeo([[shW * 1.0, shY - chestY + .01 * H], [shW * 1.45, hipY - chestY], [shW * 1.5, hipY - chestY + kneeY * 1.05]], 28), top, 0, 0, -.005 * H, 1, 1, .55).material.side = THREE.DoubleSide;
  if (C.jacket) add(spine, profileGeo([[hipW * 1.6 + belly * .03, -.09 * H], [(shW * .74) * (1 + belly * .12), (chestY - hipY) * .7]], 20), top, 0, 0, 0, 1.04, 1, depth + .06 + belly * .12);
  if (C.collar || C.jacket) add(chest, new THREE.TorusGeometry(.034 * H, .008 * H, 6, 16), C.jacket ? cloth('#f2f2f0') : top, 0, neckBaseY - chestY - .005 * H, 0, 1, 1, .9).rotation.x = Math.PI / 2;
  if (C.jacket) add(chest, new THREE.BoxGeometry(.018 * H, .16 * H, .006 * H), cloth(colHex(p, 2), .5), 0, (shY - chestY) * .25, .067 * H * depth + .012);
  if (C.stole) for (const s of [-1, 1]) add(chest, new THREE.BoxGeometry(.035 * H, .42 * H, .008 * H), cloth(colHex(p, 2), .6), s * .045 * H, -.08 * H, .075 * H * depth);
  if (C.hood) add(chest, new THREE.TorusGeometry(.06 * H, .022 * H, 8, 16), top, 0, neckBaseY - chestY, -.03 * H, 1, 1.1, .9).rotation.x = Math.PI / 2.4;
  // props
  const propM = new THREE.MeshStandardMaterial({ color: '#111', roughness: .3, metalness: .2 });
  const pr = poseSpec(p).prop;
  if (pr === 'phoneEar' || pr === 'phoneHand') add(J.handR, new THREE.BoxGeometry(.04 * H, .085 * H, .007 * H), propM, 0, -.05 * H, .02 * H).userData.prop = true;
  if (pr === 'headLoad') add(J.head, new THREE.CylinderGeometry(.2 * H / 1.7, .17 * H / 1.7, .08, 20), new THREE.MeshStandardMaterial({ color: '#a86a2c', roughness: .8 }), 0, hr * 2.15, 0).userData.prop = true;

  root.userData.J = J; root.userData.H = H; root.userData.p = p;
  root.userData.rest = Object.fromEntries(Object.entries(J).map(([k, g]) => [k, g.quaternion.clone()]));
  root.userData.hipRestY = hipY;
  applyPose(root, p.pose);
  return root;
}

function hair(head, hr, p, m, add) {
  const s = p.hair, hw = p.headwear;
  if (hw === 'hijab' || hw === 'gele' || hw === 'wrap') { if (hw !== 'hijab' && (s === 'braids' || s === 'locs')) { } else return; }
  const cap = (r = 1.04, cut = .55) => { const k = add(head, new THREE.SphereGeometry(hr * r, 20, 14, 0, Math.PI * 2, 0, Math.PI * Math.min(cut, .42)), m, 0, hr * .98, -hr * .06, .8, 1, .92); k.rotation.x = -.42; return k; };
  if (s === 'bald') return;
  if (s === 'lowcut') { cap(1.05, .42); return; }
  if (s === 'cornrows') { cap(1.03, .52); for (let i = -3; i <= 3; i++) { const r = add(head, new THREE.TorusGeometry(hr * .96, hr * .03, 5, 20, Math.PI * .9), m, i * hr * .1, hr * .98, -hr * .05, .8, 1, .92); r.rotation.y = Math.PI / 2; r.rotation.z = Math.PI * .05; } return; }
  if (s === 'afro') { cap(1.03, .55); add(head, sph(hr * 1.3, 20, 14), m, 0, hr * 1.42, -hr * .42, .92, .82, .86); return; }
  if (s === 'twists') { cap(1.05, .55); for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * .9; const v = new THREE.Vector3(Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)); if (v.z > .55 && v.y < .7) continue; add(head, new THREE.CapsuleGeometry(hr * .07, hr * .14, 3, 5), m, v.x * hr * .82, hr * .98 + v.y * hr * 1.0, -hr * .06 + v.z * hr * .9).lookAt(head.localToWorld(new THREE.Vector3(v.x * 9, v.y * 9, v.z * 9))); } return; }
  if (s === 'locs' || s === 'braids') { cap(1.04, .55); const n = s === 'braids' ? 26 : 18, len = s === 'braids' ? hr * 3.2 : hr * 2.2; for (let i = 0; i < n; i++) { const a = Math.PI * .15 + (i / (n - 1)) * Math.PI * 1.7; const x = Math.cos(a + Math.PI / 2) * hr * .82, z = -Math.abs(Math.sin(a + Math.PI / 2)) * hr * .75 - hr * .05; if (z > hr * .2) continue; const st = add(head, new THREE.CylinderGeometry(hr * .06, hr * .05, len, 5), m, x * 1.02, hr * 1.3 - len / 2, z * 1.05); st.rotation.z = -x / hr * .12; } return; }
  if (s === 'bun') { cap(1.03, .55); add(head, sph(hr * .42, 14, 10), m, 0, hr * 1.55, -hr * .95); return; }
  if (s === 'bob') { add(head, new THREE.SphereGeometry(hr * 1.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * .62), m, 0, hr * .98, -hr * .1, .86, 1.05, .98); return; }
  if (s === 'long') { add(head, new THREE.SphereGeometry(hr * 1.08, 20, 14, 0, Math.PI * 2, 0, Math.PI * .58), m, 0, hr * .98, -hr * .08, .84, 1.04, .96); add(head, new THREE.BoxGeometry(hr * 1.5, hr * 2.6, hr * .3), m, 0, hr * .1, -hr * .75); return; }
}
function headwear(head, hr, p, add, c1, c2) {
  const w = p.headwear; if (w === 'none') return;
  const m = new THREE.MeshStandardMaterial({ color: w === 'gele' || w === 'wrap' ? c1 : w === 'hijab' ? c1 : c2, roughness: w === 'gele' ? .55 : .85, side: THREE.DoubleSide });
  if (w === 'gele') { add(head, new THREE.SphereGeometry(hr * 1.08, 20, 12, 0, Math.PI * 2, 0, Math.PI * .55), m, 0, hr * .98, -hr * .06, .82, 1, .94); for (let i = 0; i < 7; i++) { const fan = add(head, new THREE.ConeGeometry(hr * .55, hr * 1.3, 4, 1, true), m, (i - 3) * hr * .2, hr * 2.0, -hr * .2 - Math.abs(i - 3) * hr * .05); fan.rotation.z = (i - 3) * .28; fan.rotation.x = -.25; fan.scale.z = .35; } }
  if (w === 'wrap') { add(head, new THREE.SphereGeometry(hr * 1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI * .58), m, 0, hr * 1.02, -hr * .1, .84, 1.12, .98); add(head, new THREE.TorusGeometry(hr * .55, hr * .14, 8, 16), m, 0, hr * 1.95, -hr * .1).rotation.x = Math.PI / 2; }
  if (w === 'fila') { add(head, new THREE.CylinderGeometry(hr * .78, hr * .84, hr * .75, 20), m, 0, hr * 1.7, -hr * .08, .95, 1, .95).rotation.z = .12; }
  if (w === 'fedora') { add(head, new THREE.CylinderGeometry(hr * .8, hr * .9, hr * .6, 20), m, 0, hr * 1.75, -hr * .05); add(head, new THREE.CylinderGeometry(hr * 1.45, hr * 1.45, hr * .05, 24), m, 0, hr * 1.45, -hr * .05); }
  if (w === 'beret') { add(head, new THREE.CylinderGeometry(hr * .95, hr * .82, hr * .2, 20), m, hr * .08, hr * 1.85, -hr * .05).rotation.z = .18; }
  if (w === 'cap') { add(head, new THREE.SphereGeometry(hr * 1.06, 20, 12, 0, Math.PI * 2, 0, Math.PI * .45), m, 0, hr * 1.0, -hr * .05, .82, 1, .94); add(head, new THREE.CylinderGeometry(hr * .55, hr * .55, hr * .05, 20, 1, false, -Math.PI / 2, Math.PI), m, 0, hr * 1.38, hr * .62, 1, 1, 1.2); }
  if (w === 'hijab') { add(head, new THREE.SphereGeometry(hr * 1.12, 22, 14, 0, Math.PI * 2, 0, Math.PI * .62), m, 0, hr * .96, -hr * .1, .86, 1.04, .98); const dr = add(head, new THREE.CylinderGeometry(hr * .95, hr * 1.6, hr * 1.7, 22, 1, true, Math.PI * .22, Math.PI * 1.56), m, 0, hr * .05, -hr * .05); dr.scale.z = .85; }
}
function facial(head, hr, p, m, add) {
  const f = p.facial; if (f === 'none' || p.sex === 'f' && f !== 'none' && false) return;
  if (f === 'beard' || f === 'stubble') { const b = add(head, new THREE.SphereGeometry(hr * .74, 16, 10, 0, Math.PI * 2, Math.PI * .45, Math.PI * .55), m, 0, hr * .62, hr * .16, .88, f === 'beard' ? 1.05 : .85, .92); if (f === 'stubble') { b.material = m.clone(); b.material.transparent = true; b.material.opacity = .45; } }
  if (f === 'moustache' || f === 'goatee' || f === 'beard') add(head, new THREE.CapsuleGeometry(hr * .06, hr * .34, 4, 6), m, 0, hr * .6, hr * .78).rotation.z = Math.PI / 2;
  if (f === 'goatee') add(head, sph(hr * .14, 10, 8), m, 0, hr * .25, hr * .62, 1, 1.2, .8);
}

const D2R = Math.PI / 180;
export function applyPose(root, poseId) {
  const up = root.userData.p; const P0 = up && up.pose === poseId ? poseSpec(up) : (POSES[poseId] || POSES.stand), J = root.userData.J, rest = root.userData.rest, H = root.userData.H;
  for (const [k, g] of Object.entries(J)) g.quaternion.copy(rest[k]);
  for (const [k, [x, y, z]] of Object.entries(P0.j)) if (J[k]) J[k].quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x * D2R, y * D2R, z * D2R, k.startsWith('fa') ? 'YXZ' : 'XYZ'))); // forearm Y = swing about the upper-arm axis (+ outward on the left)
  // hand-made adjustments from the pose editor, on top of the preset
  root.userData.presetQ = Object.fromEntries(Object.entries(J).map(([k, g]) => [k, g.quaternion.clone()]));
  const E = root.userData.p && root.userData.p.poseEdit;
  if (E && E.j) for (const [k, q] of Object.entries(E.j)) if (J[k]) J[k].quaternion.multiply(new THREE.Quaternion(q[0], q[1], q[2], q[3]));
  const hips = J.hips; hips.position.y = root.userData.hipRestY; hips.rotation.x = 0; hips.position.x = 0; hips.position.z = 0;
  if (P0.sit) hips.position.y = .265 * H + .03; // seat height scales with the person; chairs are .45 m for adults
  if (P0.floor) hips.position.y = .085 * H;
  if (P0.kneel) hips.position.y = .245 * H + .06 * H;
  if (P0.lie) { hips.position.y = .07 * H; hips.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0))); hips.position.z = 0; }
  if (P0.dy) hips.position.y += P0.dy * H;
  if (E && E.hip) { hips.position.x += E.hip[0]; hips.position.y += E.hip[1]; hips.position.z += E.hip[2]; }
  root.userData.layerHands = up ? layerHands(up) : {}; root.userData.pose = poseId; root.userData.headBase = J.head.quaternion.clone(); root.userData.neckBase = J.neck.quaternion.clone();
  syncReal(root);
}

/* eyeline: turn neck + head toward a world point, limited like a real neck */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function lookAtPoint(root, world) {
  const J = root.userData.J; J.head.quaternion.copy(root.userData.headBase); J.neck.quaternion.copy(root.userData.neckBase);
  if (!world) { syncReal(root); return; }
  root.updateMatrixWorld(true);
  const eye = new THREE.Vector3(); J.head.localToWorld(eye.set(0, root.userData.H / 15, 0));
  const parentInv = new THREE.Matrix4().copy(J.neck.matrixWorld).invert();
  const dirL = _v.copy(world).sub(eye).normalize().transformDirection(parentInv);
  const target = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dirL.x, dirL.y * .8, dirL.z).normalize());
  const base = root.userData.headBase.clone();
  const ang = base.angleTo(target), lim = 75 * D2R;
  const full = ang > lim ? base.clone().slerp(target, lim / ang) : target;
  J.neck.quaternion.copy(root.userData.neckBase).slerp(root.userData.neckBase.clone().multiply(base.clone().invert().multiply(full)), .3);
  J.head.quaternion.copy(base).slerp(full, .7);
  syncReal(root);
}

/* words for prompts */
export function poseWord(p) {
  const P = POSES[p.pose] || POSES.stand; if (p.poseEdit && p.poseEdit.label) return p.poseEdit.label;
  const L = p.layers || {}, parts = []; const aL = ARMS[L.armL], aR = ARMS[L.armR];
  if (aL && aR && L.armL === L.armR) parts.push('both ' + aL.word.replace(/^arm /, 'arms ').replace(/^hand /, 'hands ').replace(/^hands pressed/, 'hands pressed'));
  else { if (aL) parts.push('left ' + aL.word); if (aR) parts.push('right ' + aR.word); }
  if (TORSO[L.torso]?.word) parts.push(TORSO[L.torso].word); if (HEADS[L.head]?.word) parts.push(HEADS[L.head].word);
  const word = (aL || aR) ? (P.sit ? 'seated' : P.kneel ? 'kneeling' : P.lie ? 'lying down' : P.floor ? 'sitting on the floor' : P.word.split(/ with | in a | on a | at a /)[0]) : P.word;
  return word + (parts.length ? ', ' + parts.join(', ') : '') + (p.poseEdit && (Object.keys(p.poseEdit.j || {}).length || p.poseEdit.hip) ? ' (adjusted)' : '');
}
export function describe(p) {
  const A = AGES[p.age], f = p.sex === 'f' ? 1 : 0;
  let who = A.words[f];
  const her = HERITAGE.find(h => h[0] === p.heritage);
  if (her && her[0]) who = who.replace(/^(a|an) (young |teenage |elderly )?/, (m0, art, adj) => `${/^[aeiou]/i.test(adj || her[1]) ? 'an' : 'a'} ${adj || ''}${her[1]} `);
  const parts = [`${SKIN.find(s => s.id === p.skin)?.word || ''} skin`];
  const hw = HEADWEAR[p.headwear].word; const covered = ['hijab', 'gele', 'wrap'].includes(p.headwear);
  if (!covered) parts.push(HAIR[p.hair].word);
  if (p.age === 'elder' && !covered && p.hair !== 'bald') parts[parts.length - 1] = 'grey ' + parts[parts.length - 1].replace(/^a /, '');
  if (FACIAL[p.facial].word) parts.push(FACIAL[p.facial].word);
  const C = COSTUMES[p.costume];
  const wear = 'wearing ' + C.word(colWord(p, 1), colWord(p, 2)) + (hw ? ` and ${hw}${['gele', 'wrap'].includes(p.headwear) ? ' in ' + colWord(p, 1) : ''}` : '');
  return `${who} with ${parts.join(', ')}, ${wear}`;
}

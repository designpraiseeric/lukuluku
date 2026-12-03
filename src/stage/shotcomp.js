/* Lukuluku Stage — shot grammar and named shots (ported from the classic lab's composer).
   A shot design is stored on doc.cam.shot = { named, size, angle, pos, frame, move, extra }. "Frame it" turns the
   size, angle and position into a real camera placement; framing, movement and the extra note go into prompts. */
export const SHOT={
 size:['','extreme close-up','close-up','medium close-up','medium shot','cowboy shot (mid-thigh up)','full shot','wide shot','extreme wide shot'],
 angle:['','eye level','shoulder level','hip level','knee level','ground level','low angle','extreme low angle (worm\'s-eye)','high angle','extreme high angle','overhead (bird\'s-eye / God\'s-eye)','Dutch tilt','low-angle Dutch tilt'],
 pos:['','frontal','three-quarter view','profile','three-quarter from behind','from behind','over-the-shoulder','point-of-view (POV)','through a doorway','through a window','reflection in a mirror','through foreground objects (dirty frame)'],
 frame:['','centred, symmetrical','rule of thirds','short-sided (looking out of frame)','generous lead room','frame within a frame','lots of negative space','tight headroom (haircut framing)','deep staging with a foreground element','one-point perspective','split-diopter, two planes sharp'],
 move:['','static, locked-off','slow push-in','pull-out','dolly left to right','tracking alongside','leading the subject (camera walking backwards)','following from behind','crane up','crane down','handheld','Steadicam float','orbit around the subject','whip pan','dolly zoom (Vertigo effect)','rack focus','tilt-up reveal','slow pan','drone rising'],
};
export const NAMED=[
 ['Kubrick one-point perspective','wide shot','eye level','frontal','one-point perspective','static, locked-off','corridor lines converging on the subject'],
 ['Kubrick stare','close-up','eye level','frontal','centred, symmetrical','slow push-in','head tilted down, eyes looking up into the lens'],
 ['Spielberg face','medium close-up','eye level','three-quarter view','rule of thirds','slow push-in','awestruck face looking just off camera'],
 ['Trunk shot','medium shot','extreme low angle (worm\'s-eye)','frontal','frame within a frame','static, locked-off','looking up from inside a car boot'],
 ['God\'s-eye overhead','wide shot','overhead (bird\'s-eye / God\'s-eye)','','centred, symmetrical','static, locked-off','camera straight down'],
 ['Dolly zoom','medium close-up','eye level','frontal','centred, symmetrical','dolly zoom (Vertigo effect)','background stretches while the face holds size'],
 ['Hero low angle','medium shot','low angle','frontal','centred, symmetrical','slow push-in','subject towering against the sky or ceiling'],
 ['Over-the-shoulder dialogue','medium close-up','eye level','over-the-shoulder','short-sided (looking out of frame)','static, locked-off','soft foreground shoulder of the other speaker'],
 ['Clean single','medium close-up','eye level','three-quarter view','rule of thirds','static, locked-off',''],
 ['Dirty single','medium close-up','eye level','through foreground objects (dirty frame)','rule of thirds','static, locked-off','out-of-focus foreground shoulder'],
 ['50/50 profile two-shot','medium shot','eye level','profile','centred, symmetrical','static, locked-off','two faces in profile facing each other'],
 ['Wes Anderson planimetric','medium shot','eye level','frontal','centred, symmetrical','static, locked-off','flat, perpendicular to the back wall'],
 ['Snorricam','medium close-up','eye level','frontal','centred, symmetrical','handheld','camera rigged to the actor\'s body; background sways'],
 ['Dutch-angle unease','medium shot','Dutch tilt','three-quarter view','rule of thirds','static, locked-off',''],
 ['Split diopter','medium shot','eye level','three-quarter view','split-diopter, two planes sharp','static, locked-off','one face close in the foreground, another sharp in the background'],
 ['Detail insert','extreme close-up','eye level','frontal','centred, symmetrical','static, locked-off','a single detail filling the frame'],
 ['Establishing wide','extreme wide shot','high angle','','lots of negative space','slow pan','the whole location, subject small'],
 ['Walk-and-talk','medium shot','eye level','frontal','centred, symmetrical','leading the subject (camera walking backwards)',''],
 ['Long following take','medium shot','eye level','from behind','centred, symmetrical','Steadicam float','following through doors and corridors'],
 ['Doorway silhouette','full shot','eye level','frontal','frame within a frame','static, locked-off','figure framed by a bright doorway'],
 ['Mirror shot','medium close-up','eye level','reflection in a mirror','frame within a frame','static, locked-off',''],
 ['Through the window','medium shot','eye level','through a window','frame within a frame','static, locked-off','reflections on the glass'],
 ['POV','medium shot','eye level','point-of-view (POV)','','handheld','what the character sees'],
 ['Worm\'s-eye reveal','full shot','extreme low angle (worm\'s-eye)','frontal','centred, symmetrical','tilt-up reveal',''],
 ['Overhead spiral','wide shot','overhead (bird\'s-eye / God\'s-eye)','','centred, symmetrical','orbit around the subject',''],
 ['Crash zoom','medium shot','eye level','frontal','centred, symmetrical','','sudden snap zoom onto the face'],
 ['Whip-pan reveal','medium shot','eye level','three-quarter view','rule of thirds','whip pan',''],
 ['Rack-focus reveal','medium close-up','eye level','three-quarter view','deep staging with a foreground element','rack focus','focus shifts from foreground to subject'],
 ['Leone extreme close-up','extreme close-up','eye level','frontal','centred, symmetrical','slow push-in','only the eyes, filling a wide frame'],
 ['Epic IMAX wide','extreme wide shot','low angle','','lots of negative space','static, locked-off','vast landscape, tiny figure'],
 ['Malick wide-angle float','medium close-up','low angle','three-quarter view','rule of thirds','Steadicam float','wide lens close to the face, sky behind'],
 ['Fincher locked-off','medium shot','eye level','frontal','centred, symmetrical','static, locked-off','precise, controlled framing'],
 ['Documentary handheld','medium close-up','eye level','three-quarter view','rule of thirds','handheld','reactive, slightly searching framing'],
 ['Crowd isolation (long lens)','medium close-up','eye level','through foreground objects (dirty frame)','rule of thirds','tracking alongside','subject isolated among blurred passers-by'],
 ['Bergman two faces','close-up','eye level','frontal','deep staging with a foreground element','static, locked-off','one face in front, a second face behind looking another way'],
 ['Ozu tatami shot','medium shot','knee level','frontal','centred, symmetrical','static, locked-off','camera low, about a seated person\'s eye height'],
 ['Spike Lee double dolly','medium shot','eye level','frontal','centred, symmetrical','','subject glides toward camera without walking'],
 ['Stairwell high angle','full shot','extreme high angle','','one-point perspective','static, locked-off','looking down a stairwell'],
 ['Telephoto deep staging','wide shot','eye level','frontal','deep staging with a foreground element','static, locked-off','layers of people compressed together'],
 ['Tracking profile','medium shot','eye level','profile','generous lead room','tracking alongside',''],
 ['Orbit','medium shot','eye level','three-quarter view','centred, symmetrical','orbit around the subject',''],
 ['Drone reveal','extreme wide shot','overhead (bird\'s-eye / God\'s-eye)','','lots of negative space','drone rising',''],
 ['Car side window','medium close-up','eye level','through a window','frame within a frame','tracking alongside','seen through the car\'s side window'],
 ['Ground-level feet','close-up','ground level','frontal','','tracking alongside','only the feet walking'],
 ['Shadow on the wall','medium shot','eye level','','lots of negative space','static, locked-off','we see only the subject\'s shadow on a wall'],
 ['Peeking through a door','medium shot','eye level','through a doorway','frame within a frame','static, locked-off','door slightly ajar, watched unseen'],
 ['Interrogation table','medium shot','high angle','profile','centred, symmetrical','static, locked-off','two people across a bare table'],
 ['Lonely negative space','extreme wide shot','eye level','','lots of negative space','static, locked-off','subject small in the lower third'],
 ['Tableau','wide shot','eye level','frontal','centred, symmetrical','static, locked-off','everyone arranged like a painting'],
 ['Rain-streaked glass','close-up','eye level','through a window','frame within a frame','static, locked-off','rain running down the glass in front of the face'],
];

const SIZE2F = { 'extreme close-up': 'ECU', 'close-up': 'CU', 'medium close-up': 'MCU', 'medium shot': 'MS', 'cowboy shot (mid-thigh up)': 'MWS', 'full shot': 'WS', 'wide shot': 'WS', 'extreme wide shot': 'EWS' };
const ANGLE2EL = { 'eye level': 0, 'shoulder level': -6, 'hip level': -22, 'knee level': -32, 'ground level': -48, 'low angle': -18, "extreme low angle (worm's-eye)": -42, 'high angle': 20, 'extreme high angle': 48, "overhead (bird's-eye / God's-eye)": 82, 'Dutch tilt': 0, 'low-angle Dutch tilt': -18 };
const POS2AZ = { frontal: 0, 'three-quarter view': 35, profile: 82, 'three-quarter from behind': 140, 'from behind': 180, 'point-of-view (POV)': 0, 'through a doorway': 0, 'through a window': 10, 'reflection in a mirror': 20, 'through foreground objects (dirty frame)': 25 };
export const DUTCH = (angle) => /Dutch/.test(angle || '') ? 12 : 0;
const ANGLE2H = { 'hip level': .95, 'knee level': .5, 'ground level': .12 };   // these are camera heights, not tilts
export function shotPlacement(shot) { const h = ANGLE2H[shot.angle]; return { size: SIZE2F[shot.size] || null, el: h != null ? 0 : (ANGLE2EL[shot.angle] ?? 0), height: h ?? null, az: POS2AZ[shot.pos] ?? 0, ots: shot.pos === 'over-the-shoulder', roll: DUTCH(shot.angle) }; }
export function shotWords(shot, style) {
  if (!shot) return '';
  const w = [shot.named && `the "${shot.named}" setup`, shot.frame, style === 'video' && shot.move, shot.extra].filter(Boolean);
  return w.join(', ');
}

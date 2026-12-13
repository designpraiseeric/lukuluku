/* Lukuluku Stage — the manual, the hover hints and the ⓘ links.
   HELP holds every section of the manual (id, title, short hint, body HTML). BIND maps each control in the app to a
   section, so one place decides what a control's hint says and where its ⓘ leads. Lists of poses, set pieces, looks
   and so on are generated from the app's own data, so the manual can't fall behind them.
   tools/check_help.py fails if any visible control has no entry. */
import { CATALOG as CAT } from './catalog.js';
import { PRESETS, KIT, isLight } from './sets.js';
import * as CH from './characters.js';
import { HANDS } from './poseedit.js';
import { NAMED } from './shotcomp.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ul = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const dl = (pairs) => `<dl>${pairs.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
const kbd = (...k) => k.map((x) => `<kbd>${x}</kbd>`).join(' ');
const axis = (k) => Object.entries((CAT && CAT[k]) || {});
const kitBy = (pred) => { const g = {}; for (const [k, v] of Object.entries(KIT)) if (pred(k, v)) (g[v.cat || 'Interior & props'] ||= []).push(esc(v.label)); return Object.entries(g).map(([c, l]) => `<p><b>${esc(c)}</b>: ${l.join(', ')}.</p>`).join(''); };

/* ---------------- the manual ---------------- */
export const HELP = [
  { part: 'Getting started' },
  { id: 'about', title: 'What Lukuluku Stage is', short: 'A virtual set for planning shots: block people and set pieces, light them, frame them, grade them and export prompts, passes and storyboards.',
    body: `<p>Lukuluku Stage is a small virtual film set that runs in your browser or as the Android app. You place people and set pieces, light them, choose a lens and a framing, give the picture a look, and save shots. From any shot you can export a storyboard PDF, an AI-image or video prompt, control images (depth, pose skeletons, ID mask) and a colour LUT for your editor.</p>
    <p>Everything you see is live 3D: orbit around it, change anything and the frame updates. Nothing is uploaded anywhere; your work stays on this device until you save a project file.</p>` },
  { id: 'screen', title: 'The screen', short: 'Top bar: scene, Shot / Stage view, undo and history, Project menu, Export. Left rail: the six modes. Then the mode\'s list, the viewport, and the settings for whatever is selected.',
    body: dl([['Top bar', 'Scene menu, Shot / Stage view, Undo (↶), Redo (↷), History (⟲), the shortcut sheet (?), the Project menu and Export. The Project menu holds display settings (Realistic / Blocking people, render quality), reset, save, open, this manual and the tour.'],
      ['Modes', 'The rail on the left (along the bottom on a phone) works in shooting order: <b>Set</b>, <b>Cast</b>, <b>Light</b>, <b>Camera</b>, <b>Look</b>, <b>Prompt</b>. Each mode shows only its own list and settings. Selecting something in the picture opens the mode it belongs to.'],
      ['List', 'Set, Cast and Light show their objects and the kit to add more. Camera and Prompt show the shot list. Look has no list, so the picture gets the room.'],
      ['Viewport', 'The picture. In shot view it is exactly what the shot camera sees; in stage view it is a free working view of the whole set. A short hint at the top says what the mouse does in each view.'],
      ['Tool bar', 'Under the viewport. Its buttons change with the view: Thirds, Save shot and Passes in shot view; Move, Rotate, Scale and friends in stage view.'],
      ['Settings', 'On the right: the selected object in plain groups (a light reads Light, Shape, In the shot, then Placement and size), or the camera, the grade or the prompt in those modes. Click a section heading to fold it away; the app remembers which you folded.'],
      ['Status bar', 'At the bottom on a computer: how many people, set pieces and lights, what is selected, and the look code.'],
      ['On a phone', 'The picture stays pinned at the top with Shot / Stage on it, the modes sit along the bottom, and the list and settings scroll in between.']]) },
  { id: 'modes', title: 'Modes', short: 'Set, Cast, Light, Camera, Look, Prompt: the shoot in order. Each mode shows only its own list and settings.',
    body: dl([['Set', 'The room: set pieces, the kit to add more, and with nothing selected the sky, ambient light and set notes.'], ['Cast', 'The people: who they are, pose, costume, eyeline.'], ['Light', 'Practicals and film lights, each with an on/off switch in the list. A light reads Light, Shape, In the shot, then Placement and size (folded).'],
      ['Camera', 'Quick framing, named shots, lens and the shot list.'], ['Look', 'The grade, film look, wheels, curves and scopes. No list here, so the picture gets the room.'], ['Prompt', 'Prompts for image and video models, control passes, storyboards and shot packs. Export in the top bar opens it.'],
      ['Selecting', 'Tapping a person, light or set piece in the picture opens the mode it belongs to. Switching to a mode that does not own the selection clears it.']]) },
  { id: 'plandraw', title: 'Drawing rooms in Plan', short: 'Draw walls, rooms, doors and windows straight onto the plan, or trace them over a floor plan image set to scale.',
    body: dl([['Draw', 'In Plan, press Draw. Wall: tap each corner; tap the first point or Done to close. It snaps to wall ends, square angles and 5 cm. Room: drag a rectangle for four walls and a floor.'],
      ['Doors and windows', 'Door or Window, then tap a wall: the opening goes where you tap, kept clear of the corners. Walls are 2.8 m high and 12 cm thick; change them in the inspector.'],
      ['Floor plan', 'Floor plan… imports a PNG or JPEG (screenshot a PDF page first). Set scale: tap both ends of something you know, such as a 0.9 m door or a wall, and type its real length. Move slides the image under your walls; Show sets how strongly it shows.'],
      ['Undo', 'Every wall, room, opening and floor plan change is one undo step. Esc stops the wall you are drawing; Esc again leaves Draw.']]) },
  { id: 'plan', title: 'Plan view and the plot sheet', short: 'A top-down plot of the set, camera, cast and lights, drawn from the scene. Drag things to move them; export a PNG or a one-page plot sheet PDF.',
    body: dl([['Open it', '<b>Plan</b> beside Shot and Stage at the top (on a phone, on the picture). It is drawn from the scene, so it always matches the shot.'], ['What it shows', 'Walls, doors and windows, set pieces, the camera with its field of view (the dashed cone), numbered cast with a tick for which way they face, and every light with its throw. Film lights are squares, practicals are circles; lights that are off are grey.'],
      ['Move things', 'Tap to select; drag a person, light or set piece to move it. Each move is one undo step. Large structures (a rooftop, a road) are moved from their settings, so dragging on them pans instead.'], ['Pan and zoom', 'Drag empty space (or a large structure) to pan; wheel or pinch to zoom. <b>Fit</b> brings the whole scene back.'], ['Tool bar', 'Labels, Light throw and Camera cone switch those layers. PNG saves the plan on white. Plot sheet PDF builds an A4 sheet: the plan, the frame from the shot camera, the camera line, the cast and a gear list.'],
      ['Gear list', 'The camera with its lens, then the lights grouped by unit, kind, colour temperature and gel. Give a light a real <b>Unit</b> name (Light › Unit) and the list uses it.'], ['Locations', 'The photographed room and street (lab scenes S1–S5) are drawn from their models: walls, doors, windows and fittings. The view fits to the cast and camera, so a far skyline does not shrink it.']]) },
  { id: 'unit', title: 'Unit', short: 'The real fixture this light stands for, e.g. Aputure 300d. Shown on the plan and in the plot sheet gear list.' },
  { id: 'palette', title: 'Search (Ctrl+K)', short: 'One box that finds and runs anything: modes, views, actions, framings, every person, light and set piece, every scene and every page of this manual.',
    body: dl([['Open it', '<b>Ctrl+K</b> (<b>Cmd+K</b> on a Mac), the Search button at the top, or Project ▸ Search on a phone.'], ['Use it', 'Type a few letters of anything: "lamp", "mama", "plot", "ecu", "rooftop", "gel". Arrow keys move, Enter runs it, Esc closes. Letters can skip: "pls" finds Plot sheet.'],
      ['What it finds', 'Go to a mode or view; actions like Save shot, Plot sheet PDF and Copy the prompt; framings ECU to EWS; everyone and everything in the scene (selecting it); every scene; every page of this manual.']]) },
  { id: 'start', title: 'Start screen', short: 'Pick a scene to start from: indoor, outdoor, studio and the lab scenes, each a full set with cast, lights and an opening shot.',
    body: dl([['When it shows', 'The first time you open Stage, and whenever you choose Project ▸ Start screen or search for it.'], ['Cards', 'Each card shows the time of day, how many people and what the place is. Picking one loads it; Ctrl+Z goes back to the scene you had.'],
      ['Buttons', 'Continue my last scene (or Keep the current scene) closes it without changing anything. Take the 60-second tour walks round the screen.']]) },
  { id: 'fixtures', title: 'Fixtures and grip', short: 'Real lights (Godox, Amaran, Nanlite, Aputure, ARRI, a 1K or a work light) and grip: flags, nets, negative fill and diffusion frames.',
    body: dl([['Fixture', 'On a film light, Fixture picks a real unit. It sets the light type, the name in the gear list, its output against the type (from its wattage), its colour temperature and its beam. Bi-colour and RGB units keep the colour temperature inside their range; daylight-only units stay at 5600 K, so gel them to warm them. Add one straight from the Lights list under Fixtures.'],
      ['Grip', 'Add grip from the Lights list: it lands in front of the selected light (else the film light nearest the action), facing the same way. A flag or negative fill blocks light by casting a shadow. A net cuts the light behind it by ½ or 1 stop; a diffusion frame softens it and cuts a stop. Grip within 3 m and inside the beam counts.'],
      ['On the plot', 'Grip shows on the plan and in the plot sheet gear list with a C-stand each. Like film lights, it is hidden from the shot camera, and Checks flags it if it would be in frame.']]) },
  { id: 'lenses', title: 'Lenses, phones and crop', short: 'Shoot on the lenses and cameras indie crews own: kit zooms and cheap fast primes, phones, and 4K crop modes.',
    body: dl([['Lens', 'Cinema primes are the buttons. The Lens list swaps them for a real lens: kit zooms (18–55, 16–50), 24–105 f/4, 28–75 f/2.8, Sigma 18–35, a nifty fifty, Sigma 30, Viltrox 23, a vintage Helios 44 or a 70–300.'],
      ['Zoom and stop', 'Zooms get a Zoom slider. Stop lists only what the lens can do: a kit zoom opens to f/3.5 wide but only f/5.6 long, so with a body set, zooming in darkens the picture and the meter shows it. Real lenses are metered against T2.8, so a slow kit zoom in a dim room reads under, as it would on set.'],
      ['Phones', 'Pick a phone under Body (iPhone, Galaxy, Tecno / Infinix, most Android phones, DJI Osmo Pocket 3). The lens buttons become its cameras (0.5×, 1×, 3×). Focus is deep, as on a real phone; Cinematic mode fakes the blurred background. Phones expose automatically.'],
      ['4K crop', 'Some bodies crop the sensor in some 4K modes (A7 IV at 4K 60p, 5D Mark IV in 4K, the R10 at 4K 60p…). Recording picks the mode, and the same lens frames tighter.']]) },
  { id: 'exposure', title: 'Camera body & exposure', short: 'Pick a real camera body to frame for its sensor, and expose with ISO, shutter, stop and ND. The picture brightens or darkens to match.',
    body: dl([['Body', 'Sets the sensor width. A full-frame body sees wider than Super 35 on the same lens, so the camera moves in to keep your framing, and depth of field gets shallower at the same framing and stop. None keeps the old Super 35 behaviour with no exposure change. The list runs from cinema bodies to the mirrorless, DSLR and Micro Four Thirds cameras most indie crews own; a Micro Four Thirds body crops about 2× against full frame, so the same lens sees much tighter. Some bodies crop further in 4K, which this does not model.'],
      ['Starting ISO', 'Every body starts at ISO 800, so choosing one keeps the picture as bright as before. The list marks each body\'s native ISO (cinema bodies) or base ISO (stills cameras): base ISO is cleanest, but in a dim room it means opening up or adding light.'],
      ['ISO, shutter, ND', 'Together with the stop (under Lens) they set exposure against a reference of ISO 800, 180° at 24 fps, no ND, at the lens’s own stop (the stop the scene was lit for). Each doubling of ISO or shutter time is one stop brighter; each stop down or ND 0.3 is one stop darker.'],
      ['Meter', 'Shows how many stops over or under the reference you are, and the ND that brings an over-exposed picture back.'],
      ['Shutter angle', 'Goes into the prompt: 270° and wider reads as smeared motion, 90° and narrower as crisp, staccato motion.'],
      ['Focus pulls', 'In a moving shot, give two keys different Focus on people: focus racks smoothly from one to the other across that part of the move.']]) },
  { id: 'cameras', title: 'Cameras A, B, C', short: 'Shoot one setup with several cameras at once. Each camera has its own position, lens and framing; one is live at a time.',
    body: dl([['Add', '+ Camera B adds a camera beside the live one, swung about 35° round the subject on the next longer lens, and makes it live. Frame it like any shot.'],
      ['Live camera', 'Click a letter to make that camera live. The picture, lens, stop, framing and Quick framing always work on the live camera.'],
      ['Save setup', 'Saves one shot per camera on one setup number, so the shot list reads 1A, 1B, 1C. Save shot saves the live camera alone as a new setup.'],
      ['Plan', 'Every camera is drawn with its letter and frame; the live one is bright, the others dimmed. The plot sheet and gear list list each camera and its lens.'],
      ['Checks', 'Flags a camera that would see another one, and cameras on opposite sides of the 180° line.']]) },
  { id: 'shotcsv', title: 'Shot list CSV', short: 'Download the saved shots as a spreadsheet file: one row per shot with setup, camera, size, subject, lens, stop, body and exposure, movement, look and action.',
    body: dl([['Where', 'Shot list › Export › Shot list CSV, or search for it.'], ['Opens in', 'Excel, Google Sheets, Numbers or LibreOffice. Shots read 1A, 1B… when saved as setups; older shots are numbered.'], ['Columns', 'Shot, setup, camera, description, size, subject, focus, lens and focal length, stop, body, ISO, shutter, ND, camera height, movement, lighting, colour, aspect and the action or dialogue note.']]) },
  { id: 'checks', title: 'Checks', short: 'What an editor, script supervisor or gaffer would flag: the 180° line, the 30° rule, coverage, gear in frame and mixed colour temperature.',
    body: dl([['Where', 'At the top of Camera mode. The Camera button shows how many problems there are, and the status bar says so too; click it to jump there.'],
      ['180° line', 'Drawn between the focus person and whoever they look at (else the nearest person). A saved shot, or the shot camera, on the other side from the rest of the coverage flips screen direction on the cut.'],
      ['30° rule', 'Two saved shots in a row of the same person at the same size and lens, less than 30° apart, will cut as a jump.'],
      ['Coverage', 'Once you have two or more saved shots: anyone without a medium shot or tighter of their own gets a note.'],
      ['Gear in frame', 'A film light (stand, head, softbox) the shot camera can see.'], ['Colour temperature', 'Lights that are on and more than about 1500 K apart. Often a choice; the note just makes sure it is one.'],
      ['Actions', 'Go to the shot recalls that saved shot; Select it selects the person or light.']]) },
  { id: 'quickstart', title: 'Your first shot in two minutes', short: 'Pick a scene, adjust people, frame, light, save the shot.',
    body: `<ol><li>Pick a scene from the menu at the top left (or start from <b>Empty stage</b>).</li>
    <li>Click a person in the viewport or in the Cast list. In <b>Selected</b> change their pose, outfit and where they look.</li>
    <li>Press <b>V</b> for stage view and drag them where you want (Move), or turn them (Rotate).</li>
    <li>Back in shot view (<b>V</b>), press a number key: <b>1</b> extreme close-up … <b>7</b> extreme wide, or use <b>Camera &amp; look</b> for lens, angle and lighting.</li>
    <li>Press <b>Save shot</b>. Repeat for the next angle. The <b>Shots</b> tab turns them into a storyboard, prompts and packs.</li></ol>
    <p>Made a mess? <b>Ctrl Z</b> undoes, <b>History</b> jumps back several steps, <b>Project → Reset scene</b> starts the scene over.</p>` },

  { part: 'Scenes and projects' },
  { id: 'preset', title: 'Scene menu', short: 'Load a ready-made scene. Switching is an undo step, so Ctrl+Z brings your last scene back.',
    body: `<p>Each scene is a set, a cast in place, a lighting look and a starting camera. Picking one replaces what is on stage; it is recorded in the history, so <b>Undo</b> brings back what you had.</p>
    <p>Scenes available now:</p>${ul(Object.values(PRESETS).map((p) => `<b>${esc(p.label)}</b>${p.desc ? ': ' + esc(p.desc) : ''}`))}` },
  { id: 'project', title: 'Project menu', short: 'Reset the scene, save or open a project, take the tour.', body: dl([['Reset scene', 'Back to how the preset starts (undoable).'], ['Save project', 'Download everything as a .json file.'], ['Open project…', 'Load a .json saved before.'], ['Take the tour', 'A one-minute walk around the screen.'], ['Classic lab', 'The original look lab (web app only).']]) },
  { id: 'reset', title: 'Reset scene', short: 'Put the current scene back exactly as the preset starts. Can be undone.',
    body: `<p>In the <b>Project</b> menu. Throws away every change to the current scene (people, set, lights, camera, look) and loads the preset fresh. It is one step in the history: press <b>Ctrl Z</b> to get your version back. To reset only one person's pose, use <b>Reset pose</b> in their Pose section (<b>Shift R</b>).</p>` },
  { id: 'sky', title: 'Sky', short: 'What is outside: night, day, golden hour, dusk or studio black. Outdoor scenes get a full sky with a horizon.',
    body: `<p>Sets the colour behind the set and, for outdoor scenes, the sky dome with its horizon and sun. Night and dusk also light the windows of buildings from the outdoor kit. The sun's direction and strength come from the lighting look (Camera &amp; look → Lighting).</p>` },
  { id: 'ambient', title: 'Ambient', short: 'Fill light from everywhere at once. Low for moody scenes, higher to see into shadows.',
    body: `<p>Soft, directionless light that lifts every shadow equally. Keep it low for contrast; raise it to see what is in the dark while blocking. It does not cast shadows.</p>` },
  { id: 'setnotes', title: 'Set notes', short: 'Extra words about the place, added to every prompt (e.g. "peeling blue paint, rain on the windows").',
    body: `<p>Free text describing the location. It is added to the set description in every prompt built from this project, so write what an image model should know but cannot see in the blocking: textures, weather, era, smells turned into visuals.</p>` },
  { id: 'saveproj', title: 'Save project', short: 'Download everything (scene, people, shots, look and grade) as a .json file.',
    body: `<p>Saves the whole project as a small <code>.json</code> file you can keep, send or open on another device. Your work is also kept automatically on this device between visits; the file is for backups and moving between devices.</p>` },
  { id: 'openproj', title: 'Open', short: 'Open a .json project saved earlier.', body: `<p>Loads a project file saved with <b>Save project</b>, replacing what is on stage. The history starts fresh from the opened project.</p>` },
  { id: 'autosave', title: 'Autosave and offline use', short: 'Work is saved on this device as you go; the app works offline once loaded.',
    body: `<p>Every change is saved on this device within half a second, so closing the tab or app loses nothing. The app itself works offline after the first visit. Realistic people download in parts the first time they are used; <b>Keep all realistic people offline</b> (under the cast list) downloads all of them at once (about 29 MB), which is worth doing on Wi-Fi before a shoot day.</p>` },

  { part: 'Views and moving around' },
  { id: 'views', title: 'Shot view and Stage view', short: 'Shot view looks through the shot camera. Stage view is a free working view for blocking. Switch with V.',
    body: dl([['Shot view', 'Exactly what the shot camera records, with the lens, look and grade. Drag to orbit the camera around its target, right-drag (two fingers) to pan, wheel or pinch to zoom. The framing you leave is the shot.'],
      ['Stage view', 'A free camera for working on the set. The shot camera is drawn as an orange frustum so you can see what it covers. Click things to select them and use the Move / Rotate / Scale handles. Drag empty space to orbit, right-drag to pan, wheel to zoom, F to centre on the selection.']]) },
  { id: 'people-mode', title: 'Realistic or Blocking people', short: 'Realistic builds each person from their settings; Blocking shows simple figures that load instantly.',
    body: `<p><b>Realistic</b> people are assembled from a library of bodies, outfits, hair and headwear to match each person's settings (age, sex, build, heritage, skin, outfit). <b>Blocking</b> shows simple jointed figures: faster on old phones and fine for working out positions. Both follow the same pose, so passes and prompts are identical either way.</p>` },
  { id: 'quality', title: 'Render quality', short: 'Full res for final frames; Balanced or Draft keep older phones smooth while you work.',
    body: `<p>Sets how many pixels the viewport renders. Exports (passes, storyboards, shot packs) always render at full resolution, whatever this says.</p>` },
  { id: 'thirds', title: 'Thirds', short: 'Show rule-of-thirds guides over the frame.', body: `<p>Draws the thirds grid over the shot view to help place eyes and horizons. It is never part of exports.</p>` },
  { id: 'tostage', title: 'Block in stage view', short: 'Switch to the free stage view to move things around (same as V).', body: `<p>Switches to stage view. See <a data-go="views">Shot view and Stage view</a>.</p>` },

  { part: 'Selecting and arranging' },
  { id: 'select', title: 'Selecting', short: 'Click a person or set piece in the viewport, or a name in the left lists. Esc deselects.',
    body: `<p>Click anything in the viewport, or a name in the Cast, Set or Lights list. The <b>Selected</b> tab then shows its settings. ${kbd('[')} and ${kbd(']')} step through the people. ${kbd('Esc')} closes the joint editor first, then deselects. With nothing selected, Selected shows the set (sky, ambient, set notes).</p>` },
  { id: 'transform', title: 'Move, Rotate, Scale', short: 'Stage view handles: M (or G) moves, R rotates, S scales.',
    body: dl([['Move (M or G)', 'Drag an arrow to slide along one direction, or a square to slide across a plane. People stay on the floor unless raised.'],
      ['Rotate (R)', 'Drag a ring. People only turn on the spot; set pieces can also tilt (the tilt is kept).'],
      ['Scale (S)', 'Drag a handle. Set pieces stretch along that axis (their size in metres updates). People scale evenly from 30 % to 250 %; the Size slider does the same.']]) + `<p>Every drag is one undo step.</p>` },
  { id: 'dup', title: 'Duplicate', short: 'Copy the selection next to itself (Ctrl+D).', body: `<p>Makes a copy beside the original and selects it. Copies of people get a new name.</p>` },
  { id: 'del', title: 'Delete', short: 'Remove the selection (Delete or Backspace). Undo brings it back.', body: `<p>Removes the selected person or set piece. Anyone who was looking at a deleted person goes back to looking ahead.</p>` },
  { id: 'camhere', title: 'Shot camera ← this view', short: 'Move the shot camera to where your stage view is looking from.',
    body: `<p>Copies the stage view's position and direction to the shot camera, then you can switch back to shot view and refine. Handy for odd angles that are easier to find by flying around.</p>` },

  { part: 'People' },
  { id: 'addperson', title: 'Add a person', short: 'Put someone new on stage, facing the camera.', body: `<p>Adds a person near the camera's target, facing the lens, with a new name. Change everything about them in Selected.</p>` },
  { id: 'name', title: 'Name', short: 'Used in lists, eyelines, coverage and prompts.', body: `<p>The name appears in the cast list, in "Looks at" menus, in coverage and storyboards, and in prompts. Renaming keeps eyelines pointing at the right person.</p>` },
  { id: 'lookat', title: 'Looks at', short: 'Where their eyes and head go: ahead, into the lens, or at another person.',
    body: `<p>Turns the neck and head (within what a real neck can do) toward another person or into the lens. "Their own direction" keeps the head where the pose puts it. Eyelines follow as people move.</p>` },
  { id: 'turn', title: 'Turn', short: 'Which way they face, in degrees.', body: `<p>Turns the whole person on the spot. Same as the Rotate handle in stage view.</p>` },
  { id: 'size', title: 'Size', short: 'Scale the person evenly (30–250 %), e.g. to fake a child or a giant.', body: `<p>Scales the whole person. Normal heights come from Age and Build; use Size for special cases. Framing and depth of field follow the new size.</p>` },
  { id: 'raise', title: 'Raise', short: 'Lift them off the floor, e.g. onto a stage, a step or a bed.', body: `<p>Lifts the person by up to 1.2 m. For a full-height bridge or rooftop the presets set this for you.</p>` },
  { id: 'note', title: 'Action note', short: 'What they are doing, in words, added to prompts (e.g. "holding a letter, tearful").', body: `<p>Plain words added to the prompt for this person. Use it for what a pose can't show: what they hold, their emotion, an action.</p>` },
  { id: 'focusperson', title: 'Focus the camera on this person', short: 'Aim the shot camera at their face and pull focus there.', body: `<p>Points the shot camera at this person's eyes, sets focus on them and switches to shot view.</p>` },
  { id: 'who', title: 'Who they are', short: 'Age, sex, build, heritage, skin, hair, headwear and facial hair: these shape the realistic body and the prompt.',
    body: dl([['Age', esc(Object.values(CH.AGES || {}).map((a) => a.label || a).join(', ')) || 'Child to elder.'], ['Sex', 'Male or female body and wardrobe.'], ['Build', esc(Object.values(CH.BUILDS || {}).map((a) => a.label || a).join(', '))],
      ['Heritage', 'Shapes facial features and the words used in prompts: ' + esc(Object.values(CH.HERITAGE || {}).map((a) => a.label || a).join(', ')) + '.'], ['Skin tone', 'Ten tones from very deep brown to fair; the swatch names are used in prompts.'],
      ['Hair', esc(Object.values(CH.HAIR).map((h) => h.label).join(', '))], ['Headwear', esc(Object.values(CH.HEADWEAR || {}).map((h) => h.label || h).join(', '))], ['Facial hair', esc(Object.values(CH.FACIAL || {}).map((h) => h.label || h).join(', '))]]) },
  { id: 'costume', title: 'Outfit and colours', short: 'What they wear, and its two colours. Prints (ankara, aso-oke, lace) use both colours.',
    body: `<p>Outfits:</p><p>${esc(Object.values(CH.COSTUMES).map((c) => c.label).join(' · '))}</p><p><b>Main colour</b> is the dominant fabric; <b>Second colour</b> is the trousers, wrapper, trim or the second colour of a print. Colour names go into prompts.</p>` },

  { part: 'Poses' },
  { id: 'pose', title: 'How poses work', short: 'A body pose, plus optional arms, torso and head on top, plus fine joint adjustments.',
    body: `<p>A pose is built in three layers, each on top of the last:</p><ol><li><b>Body</b>: the whole-body pose (standing, sitting, kneeling, lying…). It decides the legs, the hips and where they sit or kneel.</li>
    <li><b>Arms, torso, head</b>: optional choices that replace just that part of the body pose. "From the body pose" leaves it as the body pose has it. So <i>Kneeling</i> + <i>Both arms: Raised high</i> + <i>Head: Looking up</i> is a kneeling worship pose.</li>
    <li><b>Joint adjustments</b>: fine-tuning single joints with sliders or by dragging, on top of everything else (<a data-go="joints">Adjust joints</a>).</li></ol>
    <p>Changing an arm, torso or head choice clears joint adjustments on that part only, so they never fight each other.</p>` },
  { id: 'body', title: 'Body pose', short: 'The whole-body pose: decides legs, hips, sitting, kneeling or lying. Arms, torso and head can be changed separately below.',
    body: `<p>Body poses:</p>${ul(Object.values(CH.POSES).map((p) => `<b>${esc(p.label)}</b>: ${esc(p.word)}`))}<p>Your saved poses appear under <b>My poses</b> at the bottom of the menu.</p>` },
  { id: 'arms', title: 'Arms', short: 'Set both arms at once, or each arm on its own. "From the body pose" keeps what the body pose does.',
    body: `<p><b>Both arms</b> sets left and right together; <b>Left arm</b> and <b>Right arm</b> set one side (left and right are the person's own). When the two differ, Both arms shows "Different each side". Some arm positions also set the hand shape (pointing points, waving opens) unless you set the hand yourself, and some bring a prop (phone to the ear, a load on the head).</p>
    ${ul(Object.values(CH.ARMS).map((a) => `<b>${esc(a.label)}</b>`))}` },
  { id: 'torso', title: 'Torso', short: 'Lean, bow, slump, twist or lean sideways, on top of the body pose.', body: ul(Object.values(CH.TORSO).map((a) => `<b>${esc(a.label)}</b>`)) },
  { id: 'headpose', title: 'Head', short: 'Head down, up, tilted or turned. "Looks at" still aims the eyes from there.', body: ul(Object.values(CH.HEADS).map((a) => `<b>${esc(a.label)}</b>`)) + `<p>The head choice sets the resting angle; <a data-go="lookat">Looks at</a> then turns from there toward its target.</p>` },
  { id: 'hands', title: 'Hands', short: 'Finger shape for each hand. Automatic follows the arm (e.g. pointing).', body: `<p>Shapes: ${esc(Object.values(HANDS).join(', '))}. Shown on realistic people; blocking figures have mitten hands.</p>` },
  { id: 'joints', title: 'Adjust joints', short: 'Fine-tune single joints: pick a joint, then use the sliders or drag in the view (P).',
    body: `<p>Press <b>Adjust joints…</b> (or <b>P</b>). Dots appear on the person and a row of joint names appears in the panel.</p>
    ${dl([['Pick a joint', 'Tap its name, or tap its dot in the viewport. Pink dots rotate, amber dots move.'],
      ['Head, neck, chest, waist, shoulders, elbows, hips, knees', 'Three sliders: <b>Bend</b> (forward / back), <b>Twist</b> (around the bone) and <b>Side</b> (sideways), in degrees away from where the pose puts the joint. You can also drag the coloured rings in the view.'],
      ['Hands and feet (amber)', 'Drag the arrows; the arm or leg bends itself to follow (two-bone IK).'],
      ['Hips (amber)', 'Sliders move the hips sideways, up / down and forward / back in cm: crouch, shift the weight, lean.']])}
    <p>Every slider release and every drag is one undo step. <b>Done with joints</b> or <b>Esc</b> closes the editor. Adjusted poses show "(adjusted)" in prompts.</p>` },
  { id: 'mirror', title: 'Mirror', short: 'Swap left and right: arms, hands, twists, tilts and joint adjustments.', body: `<p>Mirrors the whole pose, including layer choices (a left twist becomes a right twist) and joint adjustments.</p>` },
  { id: 'resetpose', title: 'Reset pose', short: 'Back to the plain body pose: clears arms, torso, head and joint adjustments (Shift+R).', body: `<p>Keeps the body pose and drops everything layered on top. One undo step.</p>` },
  { id: 'savepose', title: 'Save pose / My poses', short: 'Keep this exact pose under My poses on this device.', body: `<p>Saves the body pose, the layers, the joint adjustments and the hands under a name. It appears at the bottom of the Body menu for every person. My poses live on this device; they travel inside project files only as the poses people are wearing.</p>` },

  { part: 'Set pieces' },
  { id: 'kit', title: 'Adding set pieces', short: 'Pick a piece from the kit menu and press Add. It lands near the camera target.',
    body: `<p>The kit menu is grouped. Everything is a simple block-out shape sized in metres; use them to stand in for real locations.</p>${kitBy((k, v) => !isLight(k))}<p>Outdoor scenes can be very large: roads and the ground can run hundreds of metres, and the skyline and mountain backdrops sit far away on the horizon.</p>` },
  { id: 'objlabel', title: 'Label', short: 'The name of this piece in lists and prompts.', body: `<p>Rename a piece to say what it stands for ("Mama's sewing table"); labels go into prompts.</p>` },
  { id: 'objsize', title: 'Size (width, height, depth)', short: 'The piece\'s size in metres.', body: `<p>Width is across, height is up, depth is front to back, all in metres. The Scale handle in stage view changes the same numbers.</p>` },
  { id: 'objraise', title: 'Raise', short: 'Lift the piece off the floor, in metres.', body: `<p>Moves the piece up or down. Use it to stack pieces or hang things.</p>` },
  { id: 'objturn', title: 'Turn', short: 'Which way the piece faces, in degrees.', body: `<p>Turns the piece on the spot. Tilts made with the Rotate handle are kept.</p>` },
  { id: 'objcolour', title: 'Colour', short: 'The piece\'s base colour.', body: `<p>Changes the surface colour. Outdoor ground, roads and buildings keep their texture and take the colour as a tint.</p>` },

  { part: 'Lights' },
  { id: 'lights', title: 'Lights list and adding lights', short: 'Every practical and film light in the scene, with an on/off switch. Add more from the menu.',
    body: `<p>Lights have their own list so they are easy to find. The switch beside each one turns it on or off; a light that is off stays in the scene as a prop (a bedside lamp in daylight).</p>${kitBy((k) => isLight(k))}<p><b>Practicals</b> are lights that belong in the picture (lamps, screens, fire). <b>Film lights</b> (LED panel, fresnel, softbox, tube, bounce, HMI) are lighting equipment; their bodies are hidden from the shot camera unless you show the fixture.</p>` },
  { id: 'lighton', title: 'On / Off', short: 'Switch the light. Off keeps the fixture in the scene unlit.', body: `<p>Turning a light off keeps it as a prop and remembers its settings for when you turn it back on.</p>` },
  { id: 'stops', title: 'Intensity', short: 'Brightness in stops: +1 doubles the light, −1 halves it.', body: `<p>Measured in photographic stops, like a dimmer that thinks in exposure. 0 is the light's normal output.</p>` },
  { id: 'kelvin', title: 'Colour temperature', short: 'Warm to cool, in kelvin: 2000 K candle, 3200 K tungsten, 5600 K daylight, 7500 K shade.', body: `<p>Sets the colour of white light. Lower is warmer (orange), higher is cooler (blue). A gel replaces this.</p>` },
  { id: 'gel', title: 'Gel', short: 'A colour filter on the light (CTO, CTB, colours, neon).', body: `<p>Coloured filters like the ones gaffers clip to lights. Choosing a gel overrides the colour temperature; choose "None" to go back.</p>` },
  { id: 'soft', title: 'Softness', short: 'Hard, crisp shadows to soft wrapping light.', body: `<p>How large the light source is. Soft light wraps around faces and has gentle shadow edges; hard light gives crisp shadows.</p>` },
  { id: 'beam', title: 'Beam', short: 'How wide the light spreads, in degrees.', body: `<p>The cone angle for spot-type lights. Narrow beams make pools of light; wide beams flood.</p>` },
  { id: 'flicker', title: 'Flicker', short: 'Fire, candle, faulty tube, TV or police-light flicker.', body: `<p>Animates the light's brightness and colour in the viewport. Saved shots and prompts describe it.</p>` },
  { id: 'shadow', title: 'Casts shadows', short: 'Whether this light casts shadows.', body: `<p>Turn off for fill lights that shouldn't add shadows, or to speed up scenes with many lights.</p>` },
  { id: 'fixture', title: 'Show fixture', short: 'Show the light\'s stand or body to the shot camera.', body: `<p>Film lights are hidden from the shot camera by default (they would be out of frame on a real set). Tick this to show them, e.g. for a behind-the-scenes shot.</p>` },

  { part: 'Camera and look' },
  { id: 'quickframe', title: 'Quick framing', short: 'Frame one or more people at a standard shot size, from a chosen angle and height. Keys 1–7.',
    body: `${dl([['Frame', 'Who the shot is about: one person or a group.'], ['Angle', 'Where the camera stands around them: front, three-quarter, profile, over the shoulder, behind.'], ['Height', 'Eye level, high angle or low angle.'],
      ['ECU … EWS', 'Shot sizes: extreme close-up (1), close-up (2), medium close-up (3), medium shot (4), medium wide (5), wide (6), extreme wide (7). The camera distance is worked out from the lens, so a CU on a 24 mm is closer than a CU on an 85 mm.']])}<p>If a wall or set piece blocks the face, quick framing tries nearby angles first.</p>` },
  { id: 'shotdesign', title: 'Shot design and named shots', short: 'Pick a named shot (Kubrick stare, dirty single, Ozu tatami…) or build one from size, angle, position, framing and movement.',
    body: `<p><b>Named shot</b> fills in all the fields from a recipe and frames the camera on the focus person. <b>Size</b>, <b>Height / angle</b> and <b>Position</b> place the camera (over-the-shoulder uses a second person if there is one; Dutch angles roll the frame). <b>Framing</b>, <b>Movement</b> and <b>Extra</b> are written into the prompt (movement only for video prompts). <b>Frame it</b> re-applies the placement after you move people; <b>Clear</b> drops the design.</p><p>Named shots:</p>${ul(NAMED.map((n) => `<b>${esc(n[0])}</b>: ${esc([n[1], n[2], n[3], n[4], n[5]].filter(Boolean).join(', '))}${n[6] ? ' — ' + esc(n[6]) : ''}`))}` },
  { id: 'lens', title: 'Lens', short: 'Focal length and character: wide, normal, portrait, telephoto, anamorphic, vintage, fisheye.', body: ul(axis('optics').map(([k, v]) => `<b>${esc(v.name)}</b>: ${esc(v.recipe || '')}${v.ref ? ` <i>(${esc(v.ref)})</i>` : ''}`)) },
  { id: 'stop', title: 'Stop', short: 'Aperture: smaller numbers blur the background more.', body: `<p>The lens aperture (T-stop / f-stop). Lower numbers mean shallower depth of field; higher numbers keep more in focus.</p>` },
  { id: 'focus', title: 'Focus on', short: 'Who or what is sharp.', body: `<p>Picks the person the lens focuses on. Depth of field is real: what is nearer or further blurs according to the lens and stop.</p>` },
  { id: 'wild', title: 'Wild walls', short: 'Pull walls out of the way when the camera is behind them, as on a studio set.', body: `<p>On real sets, walls are built to be removed for the camera. With this on, a wall between the camera and what it looks at is hidden from the shot, so you can shoot a room from outside its walls.</p>` },
  { id: 'roll', title: 'Roll (Dutch)', short: 'Tilt the camera sideways for a Dutch angle.', body: `<p>Rotates the frame around the lens axis. Small amounts add unease; large amounts read as stylised.</p>` },
  { id: 'camheight', title: 'Camera height', short: 'Lens height above the floor, in metres.', body: `<p>Moves the camera up or down while keeping it aimed at the same point.</p>` },
  { id: 'aspect', title: 'Aspect', short: 'Frame shape: 2.39 scope, 1.85, 16:9, 4:3, 1:1, 9:16 vertical.', body: ul(axis('aspect').map(([k, v]) => esc(v.name))) },
  { id: 'lighting', title: 'Lighting looks', short: 'Classic lighting set-ups. Each places its own rig around the subject; Custom uses only your lights.',
    body: ul(axis('lighting').map(([k, v]) => `<b>${esc(v.name)}</b>: ${esc(v.recipe || '')}${v.ref && v.ref !== '—' ? ` <i>(${esc(v.ref)})</i>` : ''}`)) + `<p>Your own lights (the Lights list) add to whichever look is chosen.</p>` },
  { id: 'bakerig', title: 'Turn this look into editable lights', short: 'Replace the look\'s built-in rig with real lights you can move and adjust; switches to Custom lighting.', body: `<p>Creates film lights in the scene where the current look's rig would put them, then switches the look to <b>Custom lighting</b>. From then on every light is yours to move, dim, gel or switch off.</p>` },
  { id: 'riglock', title: 'Lock the lighting to the set', short: 'Keep the key light on the same side of the set when you move the camera for coverage.', body: `<p>Normally a lighting look is placed relative to the camera, so it always flatters the shot. For continuity across coverage you want the lights fixed to the set instead: tick this and the rig stays where it is as the camera moves.</p>` },
  { id: 'atmos', title: 'Atmosphere', short: 'Clean air, or haze / smoke that shows light beams.', body: ul(axis('atmosphere').map(([k, v]) => `<b>${esc(v.name)}</b>: ${esc(v.recipe || '')}`)) },
  { id: 'colour', title: 'Colour science', short: 'The film stock or camera colour the look is based on.', body: ul(axis('color').map(([k, v]) => `<b>${esc(v.name)}</b>: ${esc(v.recipe || '')}`)) },
  { id: 'glass', title: 'Glass', short: 'Lens character: modern clean glass or vintage flare and softness.', body: ul(axis('lens').map(([k, v]) => esc(v.name))) },
  { id: 'diffusion', title: 'Diffusion', short: 'Filters like Pro-Mist that bloom highlights and soften contrast.', body: ul(axis('diffusion').map(([k, v]) => esc(v.name))) },
  { id: 'medium', title: 'Medium', short: 'Digital, or film grain and gate texture of a film gauge.', body: ul(axis('medium').map(([k, v]) => esc(v.name))) },
  { id: 'exposure', title: 'Exposure', short: 'Brighten or darken the whole picture, in stops.', body: `<p>Like opening or closing the lens without changing depth of field. Use the Grade tab for finer control.</p>` },
  { id: 'lookcode', title: 'Look code', short: 'The short code of the current look: lighting, lens, atmosphere, colour, glass, diffusion, medium, aspect.', body: `<p>A compact label of the current look (e.g. L3·O2·H0·C1·K0·D0·M0·1.85) that matches the classic look lab and the reference plates. Useful for writing down or sharing a look.</p>` },

  { part: 'Moving shots' },
  { id: 'moving', title: 'Moving shots (keyframes)', short: 'Animate the camera, people and lights: set the scene, + Key, move the time, change things, + Key again, then play.',
    body: `<p>Press <b>Moving shot</b> under the picture to open the timeline.</p><ol><li>Set up the start: camera, people, lights. Press <b>+ Key</b> (or <b>K</b>) at 0 s.</li><li>Drag the time slider to where the next moment happens.</li><li>Change things: move the camera (orbit, quick framing, a named shot), move or turn people, change a pose, switch a light. Press <b>+ Key</b>.</li><li>Repeat as needed, then <b>▶</b> (or <b>Space</b>) to play.</li></ol>
    ${dl([['Camera', 'Follows a smooth path through every key, easing in at the start and out at the end.'], ['People', 'Glide and turn between keys; pose and arm/torso/head changes switch at the key.'], ['Lights', 'Switch on or off at the key; brightness fades between keys.'], ['Length', 'Stretches or squeezes every key to fit (3–20 s).'], ['− Key', 'Removes the key under the time slider.'], ['Record', 'Plays the shot and saves it as an animatic video (.webm).']])}
    <p>Saved shots keep their animation. The video prompt describes the move in words (for example: <i>the camera slowly pushes in, then cranes up; Amara walks toward the camera; the lamp switches on</i>).</p>` },
  { id: 'tlkey', title: 'Keys', short: 'A key stores the camera, people and lights at this moment. + Key (K) sets one; − Key removes the one under the slider.', body: `<p>Diamonds on the timeline are keys; the white one is under the slider. Setting a key where one already is replaces it.</p>` },
  { id: 'tlrec', title: 'Record animatic', short: 'Play the moving shot and save it as a video file.', body: `<p>Records the shot view while the shot plays from the start, then downloads a .webm video you can drop into an edit. Needs at least two keys.</p>` },
  { part: 'Grade' },
  { id: 'compare', title: 'Compare looks', short: 'Pin looks, see this shot under each, or split the frame before / after the grade.',
    body: dl([['Pin', 'Keeps the current look and grade as a chip you can go back to.'], ['Compare', 'Shows this shot under every pinned look side by side. Click one to use it.'], ['Split', 'Drag the line in the viewport: left of it is before the grade, right is after.']]) },
  { id: 'strength', title: 'Look strength', short: 'How much of the look\'s colour, grain, halation, glow and vignette to use.', body: dl([['Colour look', 'Blend between neutral and the colour science.'], ['Grain', 'Film grain amount.'], ['Halation', 'Red glow around bright edges, as on film.'], ['Diffusion glow', 'Highlight bloom from the diffusion filter.'], ['Vignette', 'Darkening toward the corners.']]) },
  { id: 'gradesliders', title: 'Grade sliders', short: 'Exposure, brightness, gamma, highlights, shadows, whites, blacks, temperature, tint, saturation, colour boost, hue, sharpness.',
    body: dl([['Exposure', 'Overall brightness in stops.'], ['Brightness', 'Adds or removes light evenly.'], ['Gamma', 'Midtones brighter or darker, ends fixed.'], ['Highlights / Shadows', 'Recover or deepen the bright and dark parts.'], ['Whites / Blacks', 'Move the white point and black point.'],
      ['Temperature / Tint', 'Warmer or cooler; greener or more magenta.'], ['Saturation', 'All colour stronger or weaker.'], ['Colour boost', 'Strengthens muted colours more than already-strong ones, kind to skin.'], ['Hue', 'Rotates every colour around the wheel.'], ['Sharpness', 'Edge contrast.'], ['Reset', 'Puts every grade adjustment back to zero.']]) },
  { id: 'wheels', title: 'Colour wheels', short: 'Lift (shadows), gamma (mids), gain (highlights) and offset: drag the dot to tint, sliders for brightness and saturation.',
    body: `<p>Four wheels as in Resolve. Drag the dot in a wheel toward a colour to tint that range; the two sliders under each set its brightness and saturation.</p>${dl([['Primary / Log', 'Primary wheels work on the whole tonal range with soft overlaps; Log wheels split the range sharply, as for log footage.'], ['Contrast and Pivot', 'Contrast stretches tones around the pivot point.'], ['Apply after the film look', 'Grades the image after the colour science instead of before it.']])}` },
  { id: 'curves', title: 'Curves', short: 'Y and RGB curves, plus hue vs hue and hue vs saturation. Click to add points, drag them, ↺ flattens.', body: `<p><b>Y</b> shapes brightness; <b>R</b>, <b>G</b>, <b>B</b> each colour channel. <b>Hue vs hue</b> shifts one colour toward another (e.g. greens toward teal); <b>Hue vs saturation</b> strengthens or mutes one colour. Click to add a point, drag to move it, ↺ flattens the current curve.</p>` },
  { id: 'scopes', title: 'Scopes', short: 'Waveform (brightness across the frame) and vectorscope (colour), with a skin-tone line.', body: `<p>The waveform shows brightness from left to right of the frame: keep faces in the middle band and avoid clipping at the top. The vectorscope shows colour direction and strength; the amber line is where skin tones of every ethnicity fall.</p>` },
  { id: 'lut', title: 'Export look as LUT', short: 'Save the look as a .cube LUT for Resolve, Premiere or a phone editor.', body: `<p>Bakes colour science, film tone, wheels, curves and sliders into a 33-point .cube file. Choose whether your footage is ordinary Rec.709 video (phones, most cameras) or ARRI LogC3. Grain, halation, glow and vignette depend on the picture, so they are left out of a LUT.</p>` },
  { id: 'yourframe', title: 'Your frame', short: 'See a photo or a still of your own footage through this look.', body: `<p>Open any image and it is shown through the current look and grade instead of the 3D scene. Say whether it is a normal photo / video or LogC3 log footage. Close it to go back to the scene.</p>` },

  { part: 'Shots and exports' },
  { id: 'saveshot', title: 'Save shot', short: 'Keep this camera, lens, look and blocking as a numbered shot.', body: `<p>Saves the current shot camera, lens, framing, look, grade and everyone's positions and poses as a numbered shot with a thumbnail. Type the action in the Action field first, or add it to the shot afterwards.</p>` },
  { id: 'action', title: 'Action', short: 'What happens in this shot, in words; used in the storyboard and the prompt.', body: `<p>A line describing the action of the shot. It appears under the frame in the storyboard and is added to the shot's prompt.</p>` },
  { id: 'shotlist', title: 'Shot list', short: 'Your saved shots: Go returns to one, Update re-saves it, arrows reorder, ✕ deletes.', body: dl([['Go', 'Returns the camera, look and blocking to that shot.'], ['Update', 'Replaces the shot with the current camera and look.'], ['↑ ↓', 'Change the order (the storyboard follows it).'], ['✕', 'Delete the shot.'], ['Action / dialogue', 'A line under each shot, used in the storyboard and its prompt.']]) },
  { id: 'coverage', title: 'Coverage from this blocking', short: 'Plan standard coverage for one or two people (master, two-shot, overs, close-ups), keeping the 180° line.',
    body: `<p>Tick one or two people, then <b>Generate coverage</b>. For two people it plans a master wide, a two-shot, both over-the-shoulders and both close-ups, all on the same side of the 180° line as the current camera, and saves them as shots. For one person it plans a wide, a medium, a close-up, a low-angle hero, a high angle and a profile. Each angle is nudged if a set piece would block a face.</p>` },
  { id: 'storyboard', title: 'Storyboard PDF', short: 'All saved shots as a printable storyboard.', body: `<p>Renders every saved shot at full resolution and lays them out with shot number, size, lens and action as a PDF.</p>` },
  { id: 'packs', title: 'Shot packs', short: 'A .zip per shot: the frame, the control passes, the prompt and the shot JSON.', body: `<p>Each pack holds the beauty frame, depth, OpenPose and ID-mask images, the prompt and a JSON description of the shot, ready for image or video models that take control images.</p>` },
  { id: 'copyall', title: 'Copy all prompts', short: 'Copy every saved shot\'s prompt at once.', body: `<p>Copies the prompts of all saved shots, numbered, to the clipboard.</p>` },
  { id: 'prompt', title: 'Prompt for this shot', short: 'An AI-image or video prompt written from the blocking, look and lights.',
    body: `${dl([['For', 'Image model (natural language), Midjourney-style, Video model, or Shot JSON for agents.'], ['Mention the control images', 'Adds a line telling the model that depth, pose and ID images come with the prompt.'], ['Copy', 'Copies the prompt.'], ['Rebuild', 'Writes it again after you change things.']])}<p>The prompt describes the set, each person (look, outfit, pose, action), the lights (practicals and film lights, on or off, colour, flicker), the lens, the framing and the look.</p>` },
  { id: 'passes', title: 'Control passes', short: 'Beauty frame, depth map, OpenPose skeletons and ID mask for this shot.', body: `<p><b>Render passes</b> makes the four images for the current shot; <b>Download shot pack</b> zips them with the prompt and shot JSON. Control images let ControlNet-style models keep your exact composition and poses.</p>` },

  { part: 'History and keys' },
  { id: 'undo', title: 'Undo and Redo', short: 'Step back or forward one change. The hover tells you which change.',
    body: `<p>Every change is a named step ("Mama Tolu moved", "Camera", "Grade"). ${kbd('Ctrl', 'Z')} undoes, ${kbd('Ctrl', 'Shift', 'Z')} or ${kbd('Ctrl', 'Y')} redoes. Up to 150 steps are kept while the page is open. Only what changed is rebuilt, so undo is quick even with realistic people.</p>` },
  { id: 'history', title: 'History', short: 'Every step by name; tap one to go back to it (Ctrl+H).', body: `<p>Newest at the top. Tap a step to undo it and everything after it; steps above "Now" (greyed) can be redone. Making a new change after going back discards the greyed steps.</p>` },
  { id: 'keys', title: 'Keyboard shortcuts', short: 'Press ? to see every shortcut.',
    body: dl([[kbd('Ctrl', 'Z'), 'Undo'], [kbd('Ctrl', 'Shift', 'Z') + ' · ' + kbd('Ctrl', 'Y'), 'Redo'], [kbd('Ctrl', 'H'), 'History'], [kbd('V'), 'Shot view / stage view'], [kbd('1') + '–' + kbd('7'), 'Shot sizes ECU to EWS'], [kbd('[') + ' ' + kbd(']'), 'Previous / next person'],
      [kbd('Ctrl', 'D'), 'Duplicate'], [kbd('Delete'), 'Delete'], [kbd('P'), 'Adjust joints'], [kbd('Shift', 'R'), 'Reset pose'], [kbd('M') + ' ' + kbd('G') + ' / ' + kbd('R') + ' / ' + kbd('S'), 'Move / Rotate / Scale (stage view)'], [kbd('F'), 'Centre stage view on the selection'], [kbd('Esc'), 'Close joints, then deselect'], [kbd('Space'), 'Play / pause a moving shot (timeline open)'], [kbd('K'), 'Set a key (timeline open)'], [kbd('?'), 'Shortcut sheet']]) + `<p>On a Mac, Cmd works wherever Ctrl is shown. Single-key shortcuts pause while a text field has focus.</p>` },

  { part: 'App' },
  { id: 'offline', title: 'Keep all realistic people offline', short: 'Download every realistic body, outfit and hairstyle now (about 29 MB) so nothing loads later.', body: `<p>Realistic people normally download in parts as they are needed. This fetches the whole library at once. The Android app already includes it.</p>` },
  { id: 'updates', title: 'Updates', short: 'The web app updates itself; the Android app tells you when a new version is out.', body: `<p>On the web, a new version loads the next time you open the page. The Android app checks GitHub when it opens with internet and shows a banner with <b>Download</b>; install the new APK over the old one and your projects and poses stay.</p>` },
  { id: 'classic', title: 'Classic lab', short: 'The original look lab with the calibrated reference plates.', body: `<p>The earlier Lukuluku look lab, kept for its photographed reference plates. Everything it does with looks is also in Stage's Grade and Camera &amp; look tabs.</p>` },
  { id: 'trouble', title: 'If something looks wrong', short: 'Undo, reset the pose or scene, lower the quality, or reload.',
    body: ul(['A person looks broken or stuck: <b>Shift R</b> resets their pose; <b>Reset scene</b> restarts the scene (undoable).', 'Slow on a phone: Render quality → Balanced or Draft, or switch to Blocking people.', 'Realistic people missing: you may be offline and not have downloaded them; use Keep all realistic people offline next time you are on Wi-Fi.', 'Anything else: reload the page. Your work is saved on this device.']) },
];

/* ---------------- which control opens which section ---------------- */
export const BIND = [
  ['#modes [data-mode]', 'modes'], ['#exportBtn', 'prompt'], ['#helpBtn', 'about'], ['#helpClose', 'about'],
  ['#searchBtn', 'palette'], ['#palBtn', 'palette'], ['#palQ', 'palette'], ['#palette .pit', 'palette'], ['#startBtn', 'start'], ['#start .scene', 'start'], ['#start [data-st]', 'start'],
  ['[data-exp]', 'exposure'], ['[data-fixture]', 'fixtures'], ['[data-kit]', 'lenses'], ['[data-zoom]', 'lenses'], ['[data-plens]', 'lenses'], ['[data-cine]', 'lenses'], ['[data-exp="crop"]', 'lenses'],
  ['[data-camsw]', 'cameras'], ['[data-a="camAdd"]', 'cameras'], ['[data-a="camRm"]', 'cameras'], ['[data-a="saveSetup"]', 'cameras'],
  ['[data-s="csv"]', 'shotcsv'],
  ['[data-chk]', 'checks'], ['#stChecks', 'checks'],
  ['#vPlan', 'plan'], ['[data-a^="pl"]', 'plan'], ['[data-a="plDraw"]', 'plandraw'], ['[data-a^="dr"]', 'plandraw'], ['[data-a^="tr"]', 'plandraw'], ['#trOp', 'plandraw'], ['[data-plot]', 'plan'], ['[data-lf="unit"]', 'unit'],
  ['#preset', 'preset'], ['#resetScene', 'reset'], ['#vShot', 'views'], ['#vStage', 'views'], ['#pReal', 'people-mode'], ['#pBlock', 'people-mode'],
  ['#projBtn', 'project'], ['#tourBtn', 'about'], ['#backLab2', 'classic'], ['#tour button', 'about'], ['#undo', 'undo'], ['#redo', 'undo'], ['#histBtn', 'history'], ['#quality', 'quality'], ['#keysBtn', 'keys'], ['#saveProj', 'saveproj'], ['#openProj', 'openproj'],
  ['#addPerson', 'addperson'], ['#realAll', 'offline'], ['#kitSel', 'kit'], ['#addObj', 'kit'], ['#lightSel', 'lights'], ['#addLight', 'lights'], ['[data-toggle]', 'lights'],
  ['#castList .it', 'select'], ['#setList .it', 'select'], ['#lightList .it', 'lights'], ['#backLab', 'classic'], ['#lookCode', 'lookcode'],
  ['[data-a="thirds"]', 'thirds'], ['[data-a="saveShot"]', 'saveshot'], ['[data-a="passes"]', 'passes'], ['[data-a="toStage"]', 'tostage'],
  ['[data-a="mode"]', 'transform'], ['[data-a="dup"]', 'dup'], ['[data-a="del"]', 'del'], ['[data-a="camHere"]', 'camhere'],
  ['[data-t="insp"]', 'select'], ['[data-t="cam"]', 'quickframe'], ['[data-t="shots"]', 'saveshot'], ['[data-t="grade"]', 'compare'], ['[data-t="prompt"]', 'prompt'], ['[data-t="help"]', 'about'],
  ['[data-env="sky"]', 'sky'], ['[data-env="ambient"]', 'ambient'], ['[data-env="desc"]', 'setnotes'],
  ['#qfWho', 'quickframe'], ['#qfAz', 'quickframe'], ['#qfEl', 'quickframe'], ['[data-qf]', 'quickframe'], ['#sdNamed', 'shotdesign'], ['[data-sd]', 'shotdesign'], ['[data-sd-go]', 'shotdesign'], ['[data-sd-clear]', 'shotdesign'], ['[data-cam="O"]', 'lens'], ['[data-camf="N"]', 'stop'], ['[data-camf="focus"]', 'focus'], ['[data-camf="wild"]', 'wild'],
  ['[data-camf="roll"]', 'roll'], ['[data-camf="height"]', 'camheight'], ['[data-look-s="A"]', 'aspect'], ['[data-look="L"]', 'lighting'], ['[data-a="bakeRig"]', 'bakerig'], ['#rigLock', 'riglock'],
  ['[data-look="H"]', 'atmos'], ['[data-look-s="C"]', 'colour'], ['[data-look-s="K"]', 'glass'], ['[data-look-s="D"]', 'diffusion'], ['[data-look-s="M"]', 'medium'], ['[data-look-s="exp"]', 'exposure'],
  ['[data-s="save"]', 'saveshot'], ['#actNote', 'action'], ['[data-cov]', 'coverage'], ['[data-s="cov"]', 'coverage'], ['[data-s="pdf"]', 'storyboard'], ['[data-s="packAll"]', 'packs'], ['[data-s="copyAll"]', 'copyall'], ['#shotList *', 'shotlist'], ['[data-shot]', 'shotlist'],
  ['[data-l="pin"]', 'compare'], ['[data-l="compare"]', 'compare'], ['[data-l="split"]', 'compare'], ['[data-l="lutIn"]', 'lut'], ['[data-l="cube"]', 'lut'], ['[data-l="frameIn"]', 'yourframe'], ['[data-l="file"]', 'yourframe'], ['.btnlike', 'yourframe'],
  ['[data-l="wave"]', 'scopes'], ['[data-l="vec"]', 'scopes'], ['[data-wm]', 'wheels'], ['[data-g="wpost"]', 'wheels'], ['[data-ch]', 'curves'], ['[data-g="creset"]', 'curves'], ['[data-g="reset"]', 'gradesliders'],
  ['#pStyle', 'prompt'], ['#pCtl', 'prompt'], ['#pText', 'prompt'], ['#pCopy', 'prompt'], ['#pRefresh', 'prompt'], ['#pPasses', 'passes'], ['#pPack', 'passes'],
  ['[data-f="name"]', 'name'], ['[data-f="lookAt"]', 'lookat'], ['[data-f="rotY"]', 'turn'], ['[data-f="scale"]', 'size'], ['[data-f="y"]', 'raise'], ['[data-f="note"]', 'note'],
  ['[data-f="pose"]', 'body'], ['[data-layer="both"]', 'arms'], ['[data-layer="armL"]', 'arms'], ['[data-layer="armR"]', 'arms'], ['[data-layer="torso"]', 'torso'], ['[data-layer="head"]', 'headpose'], ['[data-f="hand"]', 'hands'],
  ['[data-pa="edit"]', 'joints'], ['[data-pa="mirror"]', 'mirror'], ['[data-pa="reset"]', 'resetpose'], ['[data-pa="save"]', 'savepose'], ['[data-joint]', 'joints'], ['[data-jx]', 'joints'], ['[data-hx]', 'joints'],
  ['[data-f="age"]', 'who'], ['[data-f="sex"]', 'who'], ['[data-f="build"]', 'who'], ['[data-f="heritage"]', 'who'], ['[data-sw="skin"]', 'who'], ['[data-f="hair"]', 'who'], ['[data-f="headwear"]', 'who'], ['[data-f="facial"]', 'who'],
  ['[data-f="costume"]', 'costume'], ['[data-sw="c1"]', 'costume'], ['[data-sw="c2"]', 'costume'], ['[data-x="focus"]', 'focusperson'], ['[data-x="dup"]', 'dup'], ['[data-x="del"]', 'del'],
  ['[data-f="label"]', 'objlabel'], ['[data-f^="size."]', 'objsize'], ['[data-f="pos.1"]', 'objraise'], ['[data-f="rotDeg"]', 'objturn'], ['[data-f="color"]', 'objcolour'], ['[data-f="lightColor"]', 'kelvin'],
  ['[data-lt]', 'lighton'], ['[data-lf="stops"]', 'stops'], ['[data-lf="kelvin"]', 'kelvin'], ['[data-lf="gel"]', 'gel'], ['[data-lf="soft"]', 'soft'], ['[data-lf="beam"]', 'beam'], ['[data-lf="flicker"]', 'flicker'], ['[data-lf="shadow"]', 'shadow'], ['[data-lf="fixture"]', 'fixture'], ['[data-lf="I"]', 'stops'], ['[data-f="I"]', 'stops'],
  ['[data-g="strength"] input', 'strength'], ['[data-g="sliders"] input', 'gradesliders'], ['[data-g="wheels"] input', 'wheels'], ['[data-g="wheels"] canvas', 'wheels'], ['[data-g="wextra"] input', 'wheels'], ['[data-g="curve"]', 'curves'], ['#helpPrint', 'about'],
  ['[data-a="anim"]', 'moving'], ['#tlPlay', 'moving'], ['#tlT', 'moving'], ['#tlDur', 'moving'], ['#tlKey', 'tlkey'], ['#tlDel', 'tlkey'], ['#tlRec', 'tlrec'], ['#tlClose', 'moving'], ['#keysClose', 'keys'], ['#histPop button', 'history'], ['#helpSearch', 'about'], ['#lkUpdate *', 'updates'],
];
/* grade sliders without their own data attributes are matched by their row label */
const ROWLABEL = { 'Colour look': 'strength', Grain: 'strength', Halation: 'strength', 'Diffusion glow': 'strength', Vignette: 'strength', Contrast: 'wheels', Pivot: 'wheels' };
const GRADE_LABELS = ['Exposure', 'Brightness', 'Gamma', 'Highlights', 'Shadows', 'Whites', 'Blacks', 'Temperature', 'Tint', 'Saturation', 'Colour boost', 'Hue', 'Sharpness'];
const byId = Object.fromEntries(HELP.filter((h) => h.id).map((h) => [h.id, h]));
export const helpFor = (id) => byId[id];

/* ---------------- wiring: hints, ⓘ links, the Help tab ---------------- */
export function initHelp({ pane, showTab }) {
  // the manual
  const toc = [], body = []; let part = '';
  for (const h of HELP) { if (h.part) { part = h.part; toc.push(`<div class="hpart">${esc(part)}</div>`); body.push(`<h2 class="hpart">${esc(part)}</h2>`); continue; }
    toc.push(`<a data-go="${h.id}">${esc(h.title)}</a>`); body.push(`<section id="h-${h.id}" data-sec="${h.id}"><h3>${esc(h.title)}</h3><p class="hshort">${esc(h.short)}</p>${h.body || ''}</section>`); }
  pane.innerHTML = `<div class="help"><div class="hbar"><input id="helpSearch" type="search" placeholder="Search the manual" aria-label="Search the manual"><button id="helpPrint" title="Print or save the manual as PDF">Print</button></div>
    <details class="htoc"><summary>Contents</summary>${toc.join('')}</details><div class="hbody">${body.join('')}</div></div>`;
  const go = (id) => { const el = pane.querySelector('#h-' + CSS.escape(id)); if (!el) return; showTab('help'); pane.querySelectorAll('section').forEach((s) => (s.hidden = false)); pane.querySelector('#helpSearch').value = '';
    requestAnimationFrame(() => { let sc = pane; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      const tabsH = document.querySelector('.tabs')?.offsetHeight || 0, bar = pane.querySelector('.hbar'); bar.style.top = tabsH + 'px';
      if (sc && sc !== document.body) sc.scrollTop += el.getBoundingClientRect().top - sc.getBoundingClientRect().top - tabsH - bar.offsetHeight - 6; else el.scrollIntoView({ block: 'start' });
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }); };
  pane.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (a) { e.preventDefault(); go(a.dataset.go); } });
  new ResizeObserver(() => { pane.querySelector('.hbar').style.top = (document.querySelector('.tabs')?.offsetHeight || 0) + 'px'; }).observe(document.querySelector('.tabs') || pane);
  pane.querySelector('#helpSearch').addEventListener('input', (e) => { const q = e.target.value.trim().toLowerCase();
    pane.querySelectorAll('section').forEach((s) => (s.hidden = !!q && !s.textContent.toLowerCase().includes(q))); pane.querySelectorAll('h2.hpart').forEach((h) => (h.hidden = !!q)); });
  pane.querySelector('#helpPrint').onclick = () => { const w = window.open('', '_blank'); if (!w) return; w.document.write(`<!doctype html><title>Lukuluku Stage manual</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px}h2{margin-top:28px;border-bottom:1px solid #ccc}dt{font-weight:600;margin-top:6px}kbd{border:1px solid #999;border-radius:4px;padding:0 4px}.hshort{font-style:italic}</style><h1>Lukuluku Stage — manual</h1>${pane.querySelector('.hbody').innerHTML}`); w.document.close(); w.focus(); w.print(); };

  // hints: one floating card, on hover (desktop) or long-press (touch)
  const tip = document.createElement('div'); tip.id = 'helpTip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.appendChild(tip);
  let tT, cur = null, hideT;
  const show = (el) => { const h = byId[el.dataset.help]; if (!h || el.getAttribute('aria-expanded') === 'true' || !el.isConnected) return; cur = el;
    tip.innerHTML = `<b>${esc(h.title)}</b><span>${esc(el.dataset.tip || h.short)}</span><button type="button" data-go="${h.id}">More in the manual ›</button>`; tip.hidden = false;
    const r = el.getBoundingClientRect(), tw = Math.min(320, innerWidth - 16); tip.style.width = tw + 'px';
    const th = tip.offsetHeight; let x = Math.min(Math.max(8, r.left), innerWidth - tw - 8), y = r.bottom + 8; if (y + th > innerHeight - 8) y = Math.max(8, r.top - th - 8);
    if (el.closest('#modes') && r.right + tw + 16 < innerWidth) { x = r.right + 8; y = Math.min(r.top, innerHeight - th - 8); } // the rail: open beside it, not over the next mode
    tip.style.left = x + 'px'; tip.style.top = y + 'px'; };
  const hide = () => { tip.hidden = true; cur = null; };
  document.addEventListener('pointerover', (e) => { if (e.pointerType === 'touch') return; const el = e.target.closest('[data-help]:not([aria-expanded="true"])'); clearTimeout(tT);
    if (el === cur) { clearTimeout(hideT); return; } if (e.target.closest('#helpTip')) { clearTimeout(hideT); return; } if (!el) { hideT = setTimeout(hide, 250); return; } tT = setTimeout(() => show(el), 450); });
  let lp; document.addEventListener('pointerdown', (e) => { if (e.target.closest('#helpTip')) return; hide(); if (e.pointerType !== 'touch') return; const el = e.target.closest('[data-help]'); if (!el) return; lp = setTimeout(() => show(el), 550); });
  document.addEventListener('pointerup', () => clearTimeout(lp)); document.addEventListener('pointercancel', () => clearTimeout(lp)); document.addEventListener('scroll', hide, true);
  tip.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { hide(); go(b.dataset.go); } });
  document.addEventListener('click', (e) => { const b = e.target.closest('.ihelp'); if (b) { e.preventDefault(); e.stopPropagation(); go(b.dataset.go); } }, true);

  // tag controls as they appear: hint text + ⓘ beside each row label
  const tag = (el, id) => { if (el.dataset.help) return; el.dataset.help = id; if (el.title) { el.dataset.tip = el.title; el.removeAttribute('title'); }
    const lab = el.closest('.row')?.querySelector(':scope > label'); if (lab && !lab.querySelector('.ihelp')) lab.insertAdjacentHTML('beforeend', ` <button type="button" class="ihelp" data-go="${id}" aria-label="About ${esc(byId[id]?.title || '')}" tabindex="-1">ⓘ</button>`); };
  const decorate = (root = document) => {
    for (const [sel, id] of BIND) root.querySelectorAll(sel).forEach((el) => tag(el, id));
    root.querySelectorAll('.row').forEach((row) => { const l = row.querySelector(':scope > label')?.textContent.replace('ⓘ', '').trim(); const id = ROWLABEL[l] || (GRADE_LABELS.includes(l) ? 'gradesliders' : /^(Lift|Gamma|Gain|Offset) \(/.test(l || '') ? 'wheels' : null);
      if (id) row.querySelectorAll('input, select, button:not(.ihelp)').forEach((el) => tag(el, id)); });
    root.querySelectorAll('.wheel, canvas[data-w], [data-wheel]').forEach((el) => tag(el, 'wheels')); root.querySelectorAll('canvas[data-curve], .gcurve canvas').forEach((el) => tag(el, 'curves'));
  };
  let pend = false; new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; decorate(); }); }).observe(document.body, { childList: true, subtree: true });
  decorate();
  return { go, decorate };
}

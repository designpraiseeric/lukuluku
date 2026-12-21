# Lukuluku: film look lab

See how lighting, lenses, atmosphere, glass, filtration, colour science and film medium land on real faces, with deep skin tones front and centre, before you shoot or prompt anything. By DesignPraise Studio.

- **Web app (installable, works offline):** https://designpraiseeric.github.io/lukuluku/
  - Android (Chrome): menu → *Install app*. iPhone/iPad (Safari): Share → *Add to Home Screen*.
- **Android APK:** see [Releases](../../releases). Download the latest `.apk` on the phone and open it. Every plate is built in, so it works fully offline.

## What it does
- **In camera** (lighting × optics × atmosphere), two sources:
  - **Live 3D** (default): the scene is rendered on the device in WebGL with the same cast scans, set, optics distances and light rigs as the Blender catalog (`catalog_rig.py`, ported in `src/stage/live.js`). Every combination exists, including Butterfly, Golden hour, Overcast, Noon sun and the S5 daylight street; drag to orbit the camera, scroll or pinch to dolly, double-click to reset. Haze is single-scattering from every light; skin uses a wrapped, red-shifted diffuse as a subsurface approximation.
  - **Plates**: the Cycles renders, one plate per combination, five scenes so far.
- **Post** (lens character, diffusion, 17 colour-science LUTs, 11 film/video media, 11 aspect ratios): simulated live in WebGL 2.
- **Grade:** exposure, highlights, shadows, whites, blacks, white balance and more; primary and log colour wheels; curves and hue curves; look-strength controls; undo/redo; waveform and vectorscope; before/after; pinned comparisons.
- **Your frame:** grade a still of your own (normal photo or a LogC3 grab). It stays on the device.
- **Out:** `.cube` LUT export (LogC3 / Rec.709 in), PNG export, a share link that opens the exact look, and prompts for Midjourney, Veo, Runway or Kling with a shot composer.

Every look has a code such as `L1·O1·H0·K0·D0·C0·M0·2.39`.

## Stage (live 3D)
`src/stage/` is a second mode, opened from **Stage · live 3D** in the header. It renders the scene live in WebGL (three.js) in scene-linear light and runs it through the same LogC3 → LUT post chain, so every look code works on it, including the four lighting setups still waiting on Blender renders.
- **Cast:** rigged, posable stand-in people (age band, sex, build, heritage, 10 skin tones, hair, headwear, facial hair, 14 costumes including agbada, senator, buba & iro, Ankara dress, abaya), 23 poses and eyelines (look at someone or into the lens).
- **Set:** blocking kit (slabs, walls with doors and windows, furniture, vehicles, stalls) and practical lights; preset sets: Lagos parlour, bus stop at night, church, office, market stall, car interior, the S1b portrait room and an empty stage. Walls between the camera and the action are pulled automatically ("wild walls").
- **Camera:** the seven optics with real depth of field, focus, roll, quick framing (ECU…EWS from any angle, avoiding anything that blocks a face) and lighting that can be locked to the set.
- **Shots:** shot list, one-click coverage on one side of the 180° line (master, two-shot, both over-the-shoulders, both close-ups), storyboard PDF.
- **For AI:** a prompt built from the scene (shot size, angle, who is where, facing, eyelines, set, look) for image, Midjourney-style or video models, a shot JSON for agents, and control passes (beauty, depth, OpenPose skeletons, ID mask) as a zip per shot.

Stage is self-contained: `src/stage/three.bundle.js` is three.js r170 with OrbitControls, TransformControls and RoundedBoxGeometry; `src/stage/vendor/jspdf.umd.min.js` is jsPDF 2.5.1 (MIT).

## Coming next
The options shown as **soon** (dashed) are waiting on renders. See [`render/RENDER_QUEUE.md`](render/RENDER_QUEUE.md): S4 haze, four new lighting setups (Butterfly, Golden hour, Overcast, Noon sun) and the S5 daylight exterior scene.

## Layout
- `src/index.html`: the app (one file). `src/catalog.js`: every axis, recipe, reference and the roadmap.
- `src/plates/<scene>/*.webp`: LogC3-encoded plates. `src/plates/index.json` is generated and tells the app which plates exist.
- `src/luts/*.bin`: 33³ colour-science LUTs (uint16), with sizes in `luts.json`.
- `src/stage/`: Stage, the live 3D blocking mode (ES modules: `engine.js`, `post.js`, `characters.js`, `sets.js`, `shots.js`, `exports.js`, `app.js`), and `live.js`, the live renderer for the look lab.
- `src/cast/*.glb`: the cast scans and the two sets, exported from the catalog `.blend` (textures 2048 px, the S1 head scan decimated to 30%).
- `tools/build.py`: builds `www/` (manifest, icons, service worker). `tools/icons.py`: app icons. `tools/encode_plates.py`: EXR renders → plates. `tools/render_queue.py`: lists missing plates.
- `render/`: Blender render driver and queue.
- `.github/workflows/`: deploys `www/` to GitHub Pages and builds the Android APK on every push to `main`.

Local: `python3 tools/build.py && npm run serve`, then open http://localhost:8080.

Credits: cast scans (CC BY 4.0) by deep3dstudio and yaro.pro via Sketchfab; set props and textures from Poly Haven (CC0).

## License

Code is under the [PolyForm Shield License 1.0.0](LICENSE): free for any work, client work included; no competing products. Renders, plates, LUTs and writing are © DesignPraise Studio, all rights reserved. Third-party assets keep their own licenses: cast scans are CC BY 4.0 (credits above), Poly Haven props and textures are CC0. Versions before 21 December 2026 were MIT. Details: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Names and logos: https://designpraiseeric.pages.dev/license/#trademarks

## Brand

Lukuluku is a DesignPraise product ("lukuluku · by DesignPraise"). The full proposal is the "Lukuluku — brand proposal" design canvas.

- **Mark:** one unbroken line drawing two lenses joined by a hairpin (built like the dp lettermark), with the amber keyframe diamond as the catch-light.
- **Colour:** darkroom neutrals (`#0f0f10` ground, `#18181a` panels, `#ededed` text) so the interface never tints the image; magenta `#d903ee` for fills, orchid `#f08cff` for magenta text, amber `#ffa800` as the single signal; DesignPraise violet only in the "by DesignPraise" line. Sliders stay neutral.
- **Type:** DesignPraise Sans (a build of Google Sans Flex) and Google Sans Code, both under the SIL Open Font License, in `src/fonts/`.
- **Look codes** are set in mono with amber diamond separators: `L7◆O1◆H0◆C1`.
- **Icons:** magenta tile with the mark in darkroom black and a white catch-light; regenerate from `assets/` (the Android build runs `capacitor-assets` with a magenta icon background).

## One app: Stage is home (2 Dec 2026)

The look lab is folded into Stage. Opening Lukuluku goes straight to Stage; its **Grade** tab carries the look lab's tools: pin and compare looks on the current shot, before/after split, look strength, sliders, primary and log wheels, RGB and hue curves, waveform and vectorscope, `.cube` LUT export (Rec.709 or LogC3 input), and **Your frame** (any photo or still through the current look). Lighting looks can be turned into editable lights (**Make these lights editable** in Camera & look). The classic look lab with the calibrated reference plates stays at `lab.html`.

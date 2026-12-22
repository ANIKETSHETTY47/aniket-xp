# Aniket XP

Aniket Shetty’s interactive cloud portfolio. Open the computer to start Aniket XP. Click a desktop icon to select it and double-click to open it. On a phone, drag the room sideways and double-tap icons. “See desk” widens the shot without resetting open windows. “In a hurry?” skips the boot sequence and links directly to the portfolio and the résumé.

Click the window for Ireland or Mumbai, the desk lamp for task lighting, the string lights for party mode and the boombox for ambient radio. The lanyard opens the résumé, the network switch opens the Azure lab and the notebook opens the scheduling experiment. The paper advert and postcards open in the room. Try `help` in Command Prompt or `scranton` in Run.

## Local development

Use Node 22.12 or newer and npm. The compiled site is in `dist/`. The standalone checkout contains the artwork, renders, Draco decoder, films and phone-free résumé. No connection to the private vault is required.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
npm run build
npm run preview -- --host 127.0.0.1
```

Open `/` for the room. The shortcuts `/quick`, `/desktop`, `/about`, `/resume`, `/contact`, `/projects` and `/projects/<repository-name>` enter through the room. The iframe has a dedicated Vite entry at `/crt/desktop.html`. Use `/crt/desktop.html?fast` to inspect the world independently. Without WebGL 2 the room provides reading links to the PDF and repositories.

## Architecture

- `src/room.tsx` retains one room canvas and one same-origin iframe. A single shared audio controller handles the boombox and My Music. Boot, power, lighting, login and open windows belong to the desktop. Changing city updates room projections, audio ambience and clock only.
- `src/optics.ts` loads `room.glb` and `room.json`. The two calibrated cameras cache depth maps to resolve projection gaps. Each city has four WebP sources for seat and close-up, lit and unlit. A shader on the separate Screen mesh handles CRT distortion, scan lines and a 45-second idle saver. Light shafts, particles and halos are in world space. A raycaster targets the exported volumes. Frame-by-frame glass coordinates keep the desktop preview registered during each film.
- `src/main.tsx`, `world.ts`, `wm.ts`, `sprites.ts` and `shell.tsx` share a perspective camera. WebGL draws the sky, 3D clouds, terrain, 260,000 grass instances, voxel models and bevelled window bodies. CSS3DRenderer positions labels and window faces. React portals attach app content to those faces. The iframe uses a 1024-pixel layout even on phones. Scale compensation keeps the window geometry aligned at different depths.
- `src/apps/` provides Explorer chrome, Recycle Bin, Paint, the résumé reader, mail composition and the arcade. `src/Games.tsx` holds the three infrastructure puzzles. `src/Projects.tsx`, `src/catalog.ts` and `src/evidence.json` contain the lab interfaces, source links and fixed data. The Kubernetes drill is recorded. Azure checks use local fixtures. GPU results are simulated and the separate restart experiment ran on CPU. Access-control examples use synthetic data.
- The room, devices and avatar are illustrations. The public-facing PDF is `public/Aniket-Shetty.pdf`. Its two preview pages come from `pdftoppm -scale-to 1800 -png public/Aniket-Shetty.pdf public/cv`. Keep private application materials outside web and build directories. Contact opens a draft in the visitor’s own mail app. Cassette playback uses a local object URL, with no upload or Spotify integration.

## Verification

Run the build first. The suite needs Chrome and Poppler tools. Set `CHANNEL=chromium` to use Playwright Chromium. Screenshots are saved in `.playwright/`. Use `DESKTOP_ONLY=1` or `ROOM_ONLY=1` to isolate either suite.

```sh
npm run build
npm test
node studio/check-glass.mjs
npx playwright install webkit
node studio/check-webkit.mjs
```

The Chrome suite checks 1600 × 1000, 1366 × 800 and a 390 × 844 phone emulation, plus the 1024-pixel desktop. It covers session continuity, boot and login, city switching, lights, poster inspection, clock and tray controls, app and game interactions, three puzzle wins, PDF bytes and credential links. The additional glass check uses mouse and touch coordinates through the scaled iframe, checks window bounds and captures the tray, portfolio apps and six games at all three viewport sizes. The WebKit test disables WebGL to exercise the reading links. These are browser tests, not measurements on a physical phone.

## Rebuilding the room

The supplied assets were generated on macOS with Blender Python 5.1.2 and Cycles using Metal. Re-rendering needs Python 3.13, uv, FFmpeg with libx264, the system supplemental fonts, Chrome and the texture inputs. Render time depends on GPU and scene complexity. The final stills use a 256-sample ceiling and each of 100 transition frames uses 32, with adaptive sampling and denoising.

```sh
uv venv --python 3.13 studio/work/blender
uv pip install --python studio/work/blender/bin/python bpy==5.1.2 pillow==13.0.0
sh studio/materials.sh
studio/work/blender/bin/python studio/art.py
node studio/posters.mjs
sh studio/render.sh
```

The preview is `studio/work/preview.webp`. To regenerate just the geometry and calibration run `studio/work/blender/bin/python studio/room.py mesh`. Keep the camera poses, projected stills, metadata and films together when changing geometry. The master projection aspect is 16∶10. Each of the four lighting and location combinations has a forward and a reverse H.264 film with 25 frames at 24 fps.

The room-to-desktop architecture was inspired by [Kayzee XP](https://github.com/lefotugrapher/kayzee-xp). Surface scans are [Wood Table 001](https://polyhaven.com/a/wood_table_001) and [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) from Poly Haven. The glTF Draco decoder distributed with Three.js is under the [Apache License 2.0](public/draco/LICENSE).

# Aniket XP

Aniket Shetty’s interactive cloud portfolio. Open the computer in the room to use the desktop, or use the résumé shortcut to go straight to the portfolio. Tap the tower for the boot animation. Switch locations with the window. On a phone, swipe across the room. Open the Start menu for the rest of the apps. Ctrl+K or Cmd+K opens Command Prompt.

## Local preview

Run from this directory with Node 22.12+ and npm. The dev server is local to this Mac.

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 5187 --strictPort
```

Open http://127.0.0.1:5187/ or use /quick, /about, /desktop, /projects, /projects/azure-private-restore, /contact or /resume. The route table in src/catalog.ts also contains the other three project paths. Vercel rewrites map these to the SPA.

```sh
npm run build
npm test
npx playwright install webkit
node studio/check-webkit.mjs
```

The Chrome suite uses a disposable browser profile. It checks projected camera movement, unobstructed hotspots, project controls, audio switches, résumé bytes, transitions, games, saved notes, command handling, local routing and the phone layout with reduced motion. WebKit separately exercises the still fallback. Screenshots are written to .playwright/. Each camera move uses 37 frames at 24 fps.

## Content and privacy

Project copy and results are in src/catalog.ts and src/evidence.json. Check the original experiment evidence in each linked repository before changing numbers. The demos replay fixed results and illustrate diagnostic steps locally. City, discoveries and notes are stored in the visitor’s browser. Audio is opt-in. The blank cassette can play a visitor-selected local audio file for the session.

This preview uses the existing local master PDF, which contains a phone number and email. The PDF is ignored by Git. The preparation script copies it into public/ only when absent. Supply an approved public copy in its place before a separate public release. The compiled dist/ also contains that PDF. Keep the surrounding private vault out of deployment. No analytics, sign-in or mail service is configured.

## Rendering

The generated web assets are checked in. Blender is optional for routine website changes. The original room models, artwork, camera and desktop were built for Aniket. [Kayzee XP](https://github.com/lefotugrapher/kayzee-xp) inspired the room and CRT interaction. The desktop uses original pixel drawings and Lucide icons. The scanned surface textures are [Wood Table 001](https://polyhaven.com/a/wood_table_001) and [Beige Wall 001](https://polyhaven.com/a/beige_wall_001) from [Poly Haven](https://polyhaven.com/license).

To rebuild on macOS, use Python 3.13, the system supplemental fonts, uv and FFmpeg with libx264. The working directory and downloaded texture inputs are ignored.

```sh
uv venv --python 3.13 studio/work/blender
uv pip install --python studio/work/blender/bin/python bpy==5.1.2 pillow==13.0.0
sh studio/materials.sh
python_bin=studio/work/blender/bin/python
"$python_bin" studio/art.py
"$python_bin" studio/meadow.py
"$python_bin" studio/room.py
"$python_bin" studio/room.py mesh
"$python_bin" studio/room.py final
"$python_bin" studio/room.py close
"$python_bin" studio/room.py motion
sh studio/reverse.sh
```

The preview render is in studio/work/preview.webp. The mesh contains a little-endian uint32 coordinate count, signed 16-bit XYZ positions at 5,000 units per metre and uint32 triangle indices. The Three.js camera reprojects the selected Cycles view using the seat camera matrix. It samples a depth buffer to fill narrow gaps caused by foreground objects. The CRT and hotspot positions are updated from the same camera. Camera cuts use src/path.json to register the desktop with the film. Changes to geometry or camera position require matching updates to the hotspot anchors, camera calibration and close-up framing. Check both lighting states for both locations after rendering.

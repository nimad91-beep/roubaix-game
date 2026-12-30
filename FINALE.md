# Roubaix v36 • Grand Finale

[Play on GitHub Pages](https://nimad91-beep.github.io/roubaix-game/). Choose Desktop Extreme for the full lighting and materials. The handheld presets remain available. See [Faces](FACES.md) for portrait controls and [Roadmap](ROADMAP.md) for the visual releases since v30.

## What to look for

- The route, distance, weather and profile sit above the rider metrics on the left. The centre of the road stays clear.
- The finish screen introduces bronze, silver and gold in order. The ceremony uses the race standings, team colours and fictional portraits. Reduced motion keeps the presentation still.
- Sun shadow coverage follows the route. Switching the camera no longer flips the light's focus. Nearby off-screen riders, trees and fans can still cast shadows. The near and distant maps overlap more gradually, with the same transition for atmospheric lighting.
- v36 updates only active entries in rider, spectator and particle buffers. It skips redundant HUD text writes, reuses weather calculations and avoids shader loops where their contribution is zero. Race simulation, graphics presets and texture resolution are unchanged by this pass.

## Build and check

Run from the repository root with Node.js and npm. The Python browser tests use Playwright and system Chromium.

```sh
npm install --no-save --package-lock=false three@0.160.0 esbuild@0.28.2
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
sha256sum -c V36-SHA256SUMS
node scripts/performance.mjs
node scripts/shadows.mjs
node scripts/cascades.mjs
python scripts/lighting.py
python scripts/ceremony.py builds/Roubaix-36-Portable.html /tmp/ceremony36
python scripts/difficulty-ui.py builds/Roubaix-36-Portable.html
WIDTH=800 HEIGHT=500 python scripts/scenes.py builds/Roubaix-36-Desktop.html /tmp/roubaix36 sun36
```

The upload test counts bytes passed to a simulated WebGL driver by Three.js after initial allocation. With eight active entries in a 256-entry matrix, colour and expression batch it measures 736 bytes, down from 23,552. Actual savings depend on batch occupancy. The ceremony test simulates a finish with drawing disabled. The scene test draws two real frames two metres apart in Arenberg. Check frame pacing, pop-in and reverse views on physical GPUs during a full ride.

## Pages

Use a separate checkout of gh-pages, with .nojekyll and the 27 WebP files in desktop/ matching race/desktop/. Build from the main source checkout. The verifier reconstructs the offline Desktop file and checks every byte.

```sh
node scripts/offline.mjs --pages ../roubaix-pages/index.html
python scripts/check-pages.py ../roubaix-pages builds/Roubaix-36-Desktop.html
```

Keep offline HTML files out of the source branch. Desktop uses 106,055,669 bytes of the 250 MiB budget. Portable uses 20,916,045 bytes.

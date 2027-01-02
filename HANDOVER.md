# Roubaix · Start here

**Published baseline** — v43 Graphics Lab with 3 presets (**Steam Deck**, **Desktop**, **Compatibility**), trimmed resolutions (Auto / 720p / 800p / 1080p / 1440p), 4× MSAA at ~800p (sharpen off on Deck), depth-masked camera motion blur, cached 3072 broad shadow (4096 Desktop) with every-frame 2048 near shadow, deduplicated `bounceAt()` AO (6-tap/24 m on Deck), 16-step Deck shafts, 480 px Deck wet mirror, Deck LOD cutoffs + compact balconies + trimmed crowd shadow casters + precomputed `InstancedMesh` bounding spheres, steady 250 ms-throttled performance dashboard, procedural Sanremo greenhouse diffuse/normal/roughness + Fresnel sky shader, Flanders/Roubaix lime-plaster/slate/weathered-brick walls with base & eaves AO, wind-linked foliage sway, reactive crowd waves, grouped **Race → Mode** start screen, simplified left HUD with 3-slot gel packet icons (every **20 km**, max **3**), per-pad RB/LB detection, narrow-climb yielding down to 3.2 m/s, and an isolated `--test` PWA channel (`node scripts/pwa.mjs --test`). Steam Deck targets **45 fps at 90 Hz (OLED)** or **40 Hz (LCD)** for even frame pacing. Check `git status -sb` and `git log -3 --oneline` for newer work. [Play](https://nimad91-beep.github.io/roubaix-game/) · [Test Track](https://nimad91-beep.github.io/roubaix-game/test/) · [Xbox 2D](https://nimad91-beep.github.io/roubaix-game/?canvas=1)

**Xbox check** — Compatibility opens lightweight WebGL 2 before engine import and reuses it for the full race. Pause shows the profile, first frame dimensions and sampled color count, context loss or Canvas 2D with any browser failure reason. See [XBOX.md](XBOX.md).

**Verification** — All Node unit/simulation checks (including 16-run 96 cm gap yielding and tight Flanders pack sprinting), Chrome WebGL 2 shader compilation, 800p/1080p/1440p buffer scaling, and official + `/test/` PWA offline service worker & save-isolation checks passed. Physical Xbox remains unverified ([Xbox check](https://nimad91-beep.github.io/roubaix-game/xbox-check.html)).

**Controls** — LB team orders, RB gel (restores both energy and sprint), A sprint, X camera, R2 pedal. Pause → Calibrate steering saves a horizontal axis. Preserve English and Danish, existing saves, controller navigation and offline startup.

## Work efficiently

Start a fresh chat per feature or release. Read this file, then only the relevant source and tests. Avoid loading the entire README, old handovers, generated HTML or embedded maps. Record changed decisions, tested platforms and next blocker here at the end of a milestone. Keep this page short.

| Work | Start with | Focused checks |
| --- | --- | --- |
| Controls and HUD | race/controls.js, race/play.js, index.html, race/language.js | node scripts/stick.mjs and node scripts/controls.mjs |
| Race rules | race/sim.js, race/tactics.js | scripts/gel.mjs, scripts/difficulty.mjs |
| Rendering | race/view.js, race/compatibility.js, race/canvas-race.js | node scripts/compatibility.mjs |
| Builds and deployment | [PWA.md](PWA.md), scripts/pwa.mjs | scripts/test-pwa.py and relevant device tests |

Keep work local until publication is requested. Publish source to main and the generated PWA to gh-pages. Verify the served files against the build. Older version notes are historical.

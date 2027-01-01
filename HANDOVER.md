# Roubaix · Start here

**Published baseline** — v43 Graphics Lab, game source `a30d1c3`, Pages `44f25d6` (diagnostic added, game unchanged). Check `git status -sb` and `git log -3 --oneline` for newer work. [Play](https://nimad91-beep.github.io/roubaix-game/) · [Xbox 2D](https://nimad91-beep.github.io/roubaix-game/?canvas=1)

**Open issue** — Xbox Edge reported “Error creating WebGL context”. The Canvas 2D fallback works in simulated tests. The player wants the normal 3D game back. Collect the [Xbox check](https://nimad91-beep.github.io/roubaix-game/xbox-check.html) results. Read [XBOX.md](XBOX.md) for the diagnostic and next decision. Physical Xbox and Deck results remain unconfirmed.

**Controls** — LB team orders, RB gel, A sprint, X camera, R2 pedal. Pause → Calibrate steering saves a horizontal axis. Preserve English and Danish, existing saves, controller navigation and offline startup.

## Work efficiently

Start a fresh chat per feature or release. Read this file, then only the relevant source and tests. Avoid loading the entire README, old handovers, generated HTML or embedded maps. Record changed decisions, tested platforms and next blocker here at the end of a milestone. Keep this page short.

| Work | Start with | Focused checks |
| --- | --- | --- |
| Controls and HUD | race/controls.js, race/play.js, index.html, race/language.js | node scripts/stick.mjs and node scripts/controls.mjs |
| Race rules | race/sim.js, race/tactics.js | scripts/gel.mjs, scripts/difficulty.mjs |
| Rendering | race/view.js, race/compatibility.js, race/canvas-race.js | node scripts/compatibility.mjs |
| Builds and deployment | [PWA.md](PWA.md), scripts/pwa.mjs | scripts/test-pwa.py and relevant device tests |

Keep work local until publication is requested. Publish source to main and the generated PWA to gh-pages. Verify the served files against the build. Older version notes are historical.

> **Current local checkpoint • v35 Faces** — Read [FACES.md](FACES.md) for portraits, builds and playtesting. See [PELOTON.md](PELOTON.md) for the v32–34 history. The v30 handover below is historical. Keep changes local pending publication approval. Desktop has a 250 MiB budget.

# Roubaix · Developer handover after v30 Monuments

## Prompt for a new chat

> Continue my Roubaix cycling game from v30 Monuments. Read HANDOVER.md in /workspace/roubaix-game or extract the attached Roubaix-30-Handover.zip into a fresh directory. Confirm the baseline before editing. GitHub main is older. Preserve desktop texture quality, handheld presets, English and Danish, saves and controls. Keep changes local pending my approval for publication. Start with my playtest feedback. If I haven't supplied it, summarise where we left off and ask for it before starting v31.

## Where Niels left off

v30 is a playable candidate covering Paris–Roubaix, Tour of Flanders and Milano–Sanremo. No v31 feature has been selected. Update this document at the next checkpoint.

| Location | Verified at handover |
| --- | --- |
| Local /workspace/roubaix-game on playtest/v30 | Game commit 3e46210a5d4052bf5139da796ed053e4a90c2bb4 followed by handover documentation only |
| [GitHub main](https://github.com/nimad91-beep/roubaix-game/tree/main) | 7aaedb4 · v23 HD |
| [gh-pages](https://github.com/nimad91-beep/roubaix-game/tree/gh-pages) | 5d68873 · v23.1 Riviera · [public game](https://nimad91-beep.github.io/roubaix-game/) |
| Recovery archive | Roubaix-30-Handover.zip includes index.html, race/, scripts/, vendor/, guides, this file and checksums. Git history, installed dependencies and generated HTML are separate. |

Branch tips may change. In the original repository check for newer work before choosing a base.

~~~sh
git status -sb
git log -3 --oneline
git diff 3e46210 HEAD -- race scripts vendor index.html
~~~

Preserve uncommitted changes. With a clean v30 checkout and a requested development task, branch locally from the handover tip. For ZIP recovery, extract into a fresh directory and initialise a local Git baseline before editing. The older Roubaix-30-Source.zip supports bundling but omits vendor/ for the development page.

## Build and recover

Players download **Roubaix-30-Desktop.html** (104,723,653 bytes) or **Roubaix-30-Portable.html** (19,584,029 bytes) and open it locally in a WebGL 2 browser. Both work offline. For visual review use Desktop Extreme. Portable uses smaller textures. Graphics presets are a separate in-game choice. **Roubaix-30-Tour.html** is the screenshot viewer. **MONUMENTS.md** contains photographic references and route shortcuts.

Use Node 24.22.3 and npm from the extracted root. Skip installation if these exact dependencies are present. The build reads the Three.js licence from node_modules. The HD test requires ImageMagick identify.

~~~sh
npm install --no-save --package-lock=false three@0.160.0 esbuild@0.28.2
node scripts/offline.mjs
node scripts/offline.mjs --portable
sha256sum -c V30-SHA256SUMS
node scripts/hd-test.mjs
~~~

These commands regenerate both files in builds/. Check hashes **before editing**. They describe the original v30 only. Preserve all 27 WebP files in race/desktop/, including eleven 4K colour and eleven 2K normal maps. Keep the compact sources in race/maps/. The Desktop build is only 133,947 bytes below the project's 100 MiB check. Measure size before adding assets.

For module development run **python -m http.server 8000 --bind 127.0.0.1** from the root and open http://127.0.0.1:8000/index.html. The offline bundler replaces its import map and entry script. Edit source and rebuild. For a new version check names in index.html, race/language.js and scripts/ including offline.mjs, hd-test.mjs, startup.py and luce-menu.py. Check the browser title after switching language.

## Code map

| Area | Files under race/ | Things to preserve |
| --- | --- | --- |
| App | play.js, controls.js, language.js | Race loop, pause manual, inputs, per-course saves and EN/DA. index.html contains markup and styling. |
| Race | sim.js, events.js, tactics.js, handling.js, equipment.js | Race and Course, mode order, drafting, wind, teams, tyres and optional mechanicals. Check save compatibility before changing identifiers. |
| Routes | course.js, belgium.js, poggio.js, liguria.js, velodrome.js | Distance, profiles, bends and the transition from approach road to oval. Read POGGIO.md before changing elevation. |
| Rendering | view.js, world.js, shadows.js, photometry.js, pavement.js, reflections.js | Three.js scene, streaming, lighting, wet surfaces, visibility and camera. |
| Landmarks | monuments.js, arena.js, barrier.js, primavera.js, riviera.js | Road-relative structures, crowd space, stadium, coastal details and terraces. Inspect repeated passages and short starts. |
| People and presentation | bike.js, posture.js, transmission.js, tifosi.js, convoy.js, festa.js, sound.js, broadcast.js, results.js | Poses, wheels, crowd reactions, traffic, audio, race radio and replay. |

### Rules that affect playtesting

- Medium preserves original tuning. Easy multiplies negative player energy and sprint rates by 0.9 and raises a gel from 40 to 45 sprint points. Opponents retain normal tuning. Three gels, 20 seconds apart, capped at 100. Gels refill sprint. Coasting restores endurance.
- Shelter depends on the wheel ahead and lateral position in wind. Draft reduces energy cost, helps sprint recovery and adds speed. The HUD shows Draft above 15% unless sprinting. Release sprint to recover. Verify behaviour in sim.js before editing the manual.
- Y or R2 pedals, stick or D-pad steers, A or L1 sprints, B or L2 brakes. R3 or G uses a gel. A custom R3 sprint binding takes precedence. Check simultaneous steering and pedalling, pause, help, back and resume. Preserve old saves and keep mechanical failures optional.

## History worth retaining

- v12 was an early checkpoint. **Release 12** later packaged v16. Preserve both names. Earlier work tackled repeating terrain bands, shadow transitions, obstructed approaches, trees near returning roads, rain and road gloss.
- v17–21 introduced animated riders, camera changes, breakaways, team orders, drafting, equipment, race radio, results and replay. v22–23 added the Poggio, Cipressa, Tre Capi and the HD texture set.
- v23.1 addressed a cold-start timing bug. The first animation timestamp can predate the Start click. Try Poggio from a fresh profile with audio on before relying on restart.
- v24 Luce added Extreme lighting, wet roads and surf. v25 Tifosi added convoy and rider detail, and let the bunch pass a braking leader. v26 Chiaroscuro refined shadows and exposure and added difficulty. v27 Festa added roadside paint, pennants, crowd sound and finish scenes. This checkout goes directly from v27 to v30.
- v30 added twelve photo-informed locations. Geometry and siting are interpretations. The short velodrome start previously collapsed some placements onto the same road point. Check approach and full routes together. Keep stadium markings off village paving.

## Verification playbook

Use Python 3.12 with Playwright 1.62.0 and Chromium. Browser scripts here expect /usr/bin/chromium. Install Python dependencies in a virtual environment if needed. Allow time for software rendering. Start with checks covering the edited systems.

~~~sh
for check in difficulty gel handling blockade tactics rig tifosi festa shadows arena monuments
do
  node "scripts/$check.mjs" || exit 1
done
python scripts/difficulty-ui.py builds/Roubaix-30-Portable.html
python scripts/luce-menu.py builds/Roubaix-30-Desktop.html
python scripts/startup.py builds/Roubaix-30-Desktop.html --luce --easy
~~~

For a direct file URL check add --file to startup.py. Use --hd for a 1920×1080 viewport. Without --file the harness serves the HTML on loopback and blocks external requests. Some UI tests suppress drawing or simulate input. Inspect rendered frames separately. Test the downloaded file on target hardware when available.

| Route shortcut | What to inspect |
| --- | --- |
| Arenberg challenge | Forest gate, railway bridge, canopy shadows, road bands in heavy rain |
| Carrefour to Roubaix and Velodrome sprint | Restaurant, brick run-in, clear turn onto the track, packed grandstand and finish |
| Flanders · final climbs and Flanders · Koppenberg | Café square, flags on Paterberg, Koppenberg banks and camera clearance |
| Milano–Sanremo · Tre Capi, Cipressa and Poggio | Promenade, glasshouses, summit kiosk, villa bends, Via Roma and fresh start |

Compare identical scene IDs from scripts/scenes.json, camera, course metres, weather, preset and viewport before and after. See MONUMENTS.md for the twelve-frame command and scripts/tour.py. Capture consecutive frames for pop-in. Check slow and fast movement, wet and dry light, bends and returning roads. Diagnose texture tiling, seams, precision and shadow coverage individually if bands recur.

**Evidence from the v30 session** · The packaged Desktop build started Poggio and paused on Easy. Twelve fixed solo Portable scenes were reviewed at 1200×750 with HUD hidden. Sampled clearance tests covered 17 positions and four stadium modes. English and Danish controls, difficulty and several gameplay checks passed. These were software-rendered or automated checks. They cannot rule out every overlap, confirm physical controls or benchmark Steam Deck or desktop GPUs.

## Next cycle and delivery

Collect Niels’s observations with route, distance, preset, camera and weather. These are proposed directions pending his feedback.

1. **Graphics** — review moving shots for seams, shadow transitions and abrupt crowds. Improve the most noticeable location transitions first. Keep desktop fidelity the priority and retain handheld options.
2. **Race dynamics** — test whether a slowing leader can obstruct a narrow climb, then assess breakaway responses, team cooperation and passing lines in repeatable races.
3. **Simulation** — compare shelter, fatigue and tyre choices on cobbles versus climbs. Keep Medium as the control and evaluate one change at a time.

For completed game development, provide both offline editions, source, visual evidence and test limits. Niels requests one email with the smaller playable HTML attached. Check the agreed recipient and Sent history privately before sending, then verify filename and byte count. v30 Portable was already sent and verified. Do not resend for this handover. Record delivery privately, keeping contact information out of public source. Leave pushes, tags, releases and Pages changes for explicit approval. If publication is requested later, compare current remote branches first and preserve historical releases.

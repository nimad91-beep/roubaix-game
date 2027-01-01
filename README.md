# Roubaix · v43 Graphics Lab

Choose **Spring Classics** in the Race tab to enter the team championship. Pick one of 21 teams and select a rider for each round. The schedule is the Poggio finale, Flanders full express and Roubaix full express. **Single race** leaves championship progress intact. Return to the championship to continue. Progress is local to this browser and site.

When you finish, the first rider from each eligible team scores in finish order, then current road order for teams still racing. The first ten teams earn 25, 18, 15, 12, 10, 8, 6, 4, 2 and 1 point. Latest round position breaks ties. Choose **Standings** after a round or **New season** after round three.

* **v38** weighs terrain, endurance, remaining energy and recent attacks. Pure sprinters conserve their kick for the finish.
* **v39** shows daily form (−2 through +2) and longer-term fatigue on pause. Repeated surges slow recovery. Rest in the slipstream or coast to recover.
* **v40** calls out front groups larger than 12 as splits. Rotating riders in the next group try to bridge gaps up to 65 metres.
* **v41** introduces Spring Classics with separate saves and standings.
* **v42** skips the mirror on dry Handheld roads, skips unused reflected riders in Compatibility mode and draws projecting details closer to the camera in both presets. Desktop keeps the full reflections.

## v37 Specialists

Select a team and rider in **Race** to see the rider’s specialty and five ratings out of ten. These are gameplay estimates for the 2024 start lists. The same ratings apply to the player and rivals. Try Jonathan Milan in a flat sprint, Mads Pedersen on the Koppenberg, and Tadej Pogačar on the Cipressa.

- **Sprint** matters most on level roads. As the gradient rises from 1% to 6%, attacking increasingly depends on uphill ability.
- **Short hills** determines the opening 500 m of a classified climb. **Climbing** gradually takes over until the 2 km mark. Unclassified rises use the short-hill rating.
- **Cobbles** affects speed on rough sectors. **Endurance** affects sustainable pace and energy consumption.

Start with one gel. You get an extra gel at each 25 km of route distance ridden since the selected start, even in express mode. Unused gels accumulate. The 54.5 km Tre Capi ride gives refills at 25 and 50 km. The Poggio ride is 9.3 km, so plan around one gel. Press G or RB and allow 20 seconds between uses. The results count actual gels consumed. Continuing an older race retains its existing supply.

Easy reduces player energy and sprint losses by 15% relative to Medium, up from 10%. Gels still restore up to 45 sprint points on Easy and 40 on Medium. Recovery rates and rival difficulty modifiers are unchanged.

## Build and test v43

Use Node 22 or newer and the dependencies in [PWA.md](PWA.md). For standalone HTML builds and checks, run

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
node scripts/gel.mjs
node scripts/difficulty.mjs
node scripts/specialties.mjs
python scripts/difficulty-ui.py builds/Roubaix-43-Portable.html
```

See [PWA.md](PWA.md) for the installable build, caching and GitHub Pages checks. Earlier versions follow.

# Roubaix · v36 Grand Finale

[Play Roubaix](https://nimad91-beep.github.io/roubaix-game/) · [Build and test v36](FINALE.md) · [Visual roadmap](ROADMAP.md)

Choose Desktop Extreme for full lighting and HD scenery. Use Photo mode for a closer look at the riders. Earlier release notes follow.

# Roubaix · v30 Monuments

Open `builds/Roubaix-30-Desktop.html` and choose **Desktop Extreme**. Choose **Medium** for the original difficulty or **Easy** for slower energy drain and stronger gels. The [v30 guide](MONUMENTS.md) lists the signature locations and photographic references. The [v27 guide](FESTA.md) covers race-day sights and sound. The [v26 guide](CHIAROSCURO.md) covers both settings, lighting, rides and regression checks.

# Roubaix · v25 Tifosi

Open `builds/Roubaix-25-Desktop.html` for the full offline game. The [v25 guide](TIFOSI.md) covers the new rider and bike animation, crowds, television convoy, braking test and build instructions.

# Roubaix · v24 Luce

Open `builds/Roubaix-24-Desktop.html` and try **Desktop Extreme** with **Golden hour** on Poggio. See the [v24 guide](LUCE.md) for lighting modes, graphics options, builds, credits and regression tests.

# Roubaix · 23.1 Riviera

Start with `builds/Roubaix-23.1-Desktop.html` on Desktop Ultra. The [Riviera playtest guide](RIVIERA.md) covers the Poggio start fix, new scenery, test locations, build commands and credits. Earlier checkpoints follow below.

# Roubaix · v23 HD desktop playtest

Open `builds/Roubaix-23-HD-Desktop.html` and leave **Desktop Ultra** selected for the high-resolution pack. The smaller `builds/Roubaix-23-HD-Portable.html` uses compact textures. See the [HD guide](HD.md) for current build commands, test scenes and material credits. Earlier entries below describe their respective checkpoints.

# Roubaix · v23 coastal playtest

Open `builds/Roubaix-23-preview.html` in a WebGL 2 browser. Start at the Cipressa, the Poggio or before the three Capi. See [the v23 test guide and sources](COAST.md), [Poggio notes](POGGIO.md) and [the longer route plan](Milan-San-Remo.md). Roubaix and Flanders remain in the ride selector.

## Three rides to try

1. **Arenberg challenge.** Start on 32 mm tyres at 4 bar with mechanical failures off. Watch the wind arrow. Ride slightly downwind of a wheel and check the draft percentage. Try the crown, the stones either side and the gutter near the edge. Repeat in heavy rain.
2. **Carrefour to Roubaix.** Compare 28 mm at 5 bar with 36 mm at 3 bar. Narrow, firm tyres favour tarmac. Wide, softer tyres reduce losses and vibration on the stones. The middle is stable and a dry gutter is fast, but its edge increases puncture risk and wet gutters reduce steering response. These are game settings only.
3. **Velodrome sprint.** Call for a lead-out with T or L3. Save a burst for the last lap. Select Finish replay from the results and use B or Esc to return. The replay shows up to eight seconds of recorded racing at half speed, with a cut to the finish camera. A very late resume can shorten the clip.

## v20 · 0cc707c

The wind shifts the slipstream sideways. Drafting reduces the extra cost of exposure. Assistance follows the offset wheel and rivals try to form echelons. Riders with strong cobble ratings move forward near sector entrances. Repeated efforts build strain, reducing sprint speed and slowing blue-bar recovery. Draft or coast to recover.

Mechanical failures are off by default. When enabled, all riders can suffer a puncture or drop a chain. A repair slows the bike for eight or four seconds respectively. There is no repair key. The close of each race and the stadium run-in are protected. A mechanical is possible, never guaranteed.

## v21 · presentation

- Race sound mixes synthesized wind, tyres, chain, freewheel, rain and crowd noise. Toggle it at the start or in pause. If a browser blocks automatic audio, use a click or keyboard input to resume.
- Race radio captions announce attacks, gaps, incoming sectors and the final sprint. Spoken calls use a matching offline browser voice when available. Captions and notification tones work without one.
- The clock at the upper right measures the time from the leader passing your position to you reaching it. The break time measures the interval from the last escapee to the first chaser at the same point. Both need enough crossing history. The centre panel still shows physical metres.
- Results show the first three, the riders immediately ahead of you, the winning margin or your deficit, and eight statistics. Attacks counts rival moves. Sprinting and drafting times can overlap. A private simulation completes podium places after an early player finish, with a two-minute limit.
- Existing full-route saves can be resumed. Statistics added in this build start at zero on older saves. The replay buffer stays in memory.

## Rebuild and verify

Use Node 22 or newer and install `npm install --no-save esbuild@0.28.2 three@0.160.0`. Run the following from the project root. Browser tests use Python Playwright, Chromium and software graphics at a 1280 × 800 viewport. These tests do not measure physical handheld performance.

```sh
node scripts/offline.mjs
node scripts/handling.mjs
node scripts/broadcast.mjs
node scripts/tactics.mjs
node scripts/passing.mjs
node race/test.mjs
python scripts/candidate.py builds/Roubaix-21-preview.html
python scripts/finish.py builds/Roubaix-21-preview.html
```

---

# Roubaix · v19 playtest

Open `builds/Roubaix-19-preview.html` in a WebGL 2 browser. This preview includes the two previous checkpoints. Release 12 remains the public game.

| Build | Try this |
| --- | --- |
| v17 · a88bd4e | Sprint, ride a climb, then pause for a side photo. Look for riders rising and rocking, turning cassette teeth, silver rim markings, cameras and hand flags at the barriers. Service cars with roof bikes and race motorcycles are parked in the countryside. |
| v18 · e88e3fa | Press C or X / R1 to cycle through six views. The two TV cameras follow the riders from ahead and behind. Speed changes the field of view. Cobblestone vibration follows wheel travel. The HUD adds gradient, energy percentage, distance to the leader and distance left in a sector. |
| v19 | Start Arenberg as Mads Pedersen. Look for an attack and watch for a gap. Try a lead-out in the velodrome. In a crowded pack it can take a while for a helper to reach you. |

### Team controls

Tap T, click the left stick (L3), or select the yellow order on the HUD. A custom Sprint binding takes priority over L3. Each tap advances one order.

* **Free ride** releases your helper.
* **Lead out** asks a nearby teammate to get in front, ease off if you lose contact and give you a wheel to follow. Steer into their slipstream.
* **Chase break** asks a fresh teammate near the front to raise the pace. The helper eases off if your team is already in the break.
* **Send ahead** sends a teammate up the road in bursts. They spend sprint reserve and energy like other riders.

The signed distance beside the helper is positive when they are ahead. Their name tag turns yellow when visible. The breakaway display counts the first group of up to twelve riders once the gap exceeds six physical metres. Its distance is from the last rider in the break to the first chaser. The centre panel instead measures your distance to the leader. On express routes these physical gaps use a different scale from route kilometres.

Opponents respond to the terrain, their ratings and the situation. They can cover a move, share the work in a break, chase rivals or set up their sprinter. Attack selection varies each race. Team orders and the attack seed are saved with full-route progress.

### Rebuild and test the playtest

Use Node 22 or newer and install `npm install --no-save esbuild@0.28.2 three@0.160.0`. Run `node scripts/offline.mjs` to rebuild v19. Each earlier preview can be rebuilt at its own checkpoint.

Run `node race/test.mjs` and the scripts `life.mjs`, `rig.mjs`, `director.mjs`, `shadows.mjs`, `depth.mjs`, `crowd.mjs`, `passing.mjs`, `gel.mjs`, `controls.mjs` and `tactics.mjs` under scripts with Node. The long real-distance ride is opt-in. The browser checks require Python Playwright and Chromium.

```sh
python scripts/candidate.py builds/Roubaix-19-preview.html
python scripts/scenes.py builds/Roubaix-19-preview.html /tmp/frames roadcheck tv forest service
```

These previews were tested with Chromium software graphics at a 1280 × 800 viewport. Handheld uses a scaled drawing buffer. The checks cannot establish performance or visual consistency on physical Steam Deck hardware.

---

# Roubaix · Release 12

[Download Release 12 for offline play](https://github.com/nimad91-beep/roubaix-game/raw/refs/tags/release-12/builds/Roubaix-Release-12.html) · [Release notes](https://github.com/nimad91-beep/roubaix-game/releases/tag/release-12)

Open the downloaded HTML in a WebGL 2 browser. Release 12 promotes [development build v16](https://github.com/nimad91-beep/roubaix-game/commit/2323d15) with the public version label. The earlier `v12` tag preserves the lighting checkpoint. To rebuild Release 12, run `node scripts/offline.mjs` at commit `6125408`.

A playable 3D cycling prototype. Start with **Lidl–Trek / Mads Pedersen**, turn on riding assistance, and try the one-minute Roubaix velodrome sprint. Move sideways to find clear road before sprinting. Sit close behind a wheel to conserve energy. The blue bar is a short burst reserve. Release Sprint to refill it.

## Roubaix 16 · graphics playtest

[Download the standalone HTML](builds/Roubaix-16-preview.html) with the **Download raw file** button and open it in a WebGL 2 browser. This preview builds on [v13 preview 2](https://github.com/nimad91-beep/roubaix-game/commit/76e8668434965c99557025f80b19b7419bf40f0a). It keeps the same courses, race rules, controls and saved-game format.

| Checkpoint | Changes | Suggested ride |
| --- | --- | --- |
| v14 · fd3fe55 | Polished cobbles, varied asphalt, smoother highlights and moving cloud cover. A filtered light pattern follows the woodland during the Arenberg section. | Arenberg challenge · Sunny and dry · Handheld |
| v15 · 579fe14 | Asymmetric trees, wind in the verges, field contours, bales, silos, shopfronts and glazing. | Full route · express · Morning sun · Handheld + shadows |
| v16 | Rain follows speed and wind. Impacts spread through puddles. Wheel spray drifts behind the bunch, mud remains after the shower and the surface dries in patches. | Arenberg challenge · Heavy rain, then Changing skies |

For the short weather cycle, watch the road at 4, 43, 85 and 110 seconds. Changing skies repeats each 112 seconds. The accumulated mud stays on the kit. The low sun preset gives a wet road without active rainfall. The road uses a local planar reflection and the sky. Distant reflections, filtered light through the trees and the beads at the edge of the lens are approximations.

### Reproduce the comparisons

Use Node 22 or later. Browser tests use Playwright for Python with Chromium at `/usr/bin/chromium`. The timing run samples the same 172-rider field on wet cobbles, using a fixed simulation step and blocking GPU readback. The scene tests drive a temporary copy of each bundled renderer at the positions in `scripts/scenes.json`. The control test runs the packaged game with simulated inputs.

```sh
npm install --no-save esbuild@0.28.2 three@0.160.0
node scripts/offline.mjs
node scripts/sunlight.mjs
node scripts/showers.mjs
node scripts/tree-clearance.mjs
node scripts/canopy.mjs
node scripts/shadows.mjs
node scripts/depth.mjs
python scripts/candidate.py builds/Roubaix-16-preview.html
for v in 13 16; do
  python scripts/scenes.py builds/Roubaix-$v-preview.html captures/scenes-$v
  GROUP=pack DECK=1 FRAMES=7 SAVE=0 SCREENS=1 python scripts/ride.py builds/Roubaix-$v-preview.html captures/rain-$v rain
done
```

| Heavy rain at Arenberg | Median draw calls | Median triangles | Submit time | Frame with readback |
| --- | ---: | ---: | ---: | ---: |
| v13 preview 2 | 326 | 1,227,136 | 34.6 ms | 5,727.8 ms |
| v16 preview | 307 | 1,200,028 | 33.4 ms | 5,428.1 ms |

These are separate seven-frame runs on Chromium with SwiftShader software rendering, a 1280 × 800 viewport and the Handheld preset's 1062 × 664 buffer. Denser rain haze lets distant scenery leave the visible range earlier. Timing varies on a shared CPU. The 40 FPS goal and the original report of horizontal lines still need physical Steam Deck testing.

## Roubaix 13 · preview 2

[Download the new standalone HTML](builds/Roubaix-13-preview.html) with the **Download raw file** button and open it offline in a WebGL 2 browser. This branch starts at [v12](https://github.com/nimad91-beep/roubaix-game/tree/v12). Release 11 remains available in the archive.

- **Road clearance** checks tree crowns, trunks and hedges against nearby stretches of road, including the opposite side of a bend. Plants move farther into the field or are skipped if there is no safe ground. Field edges follow the bends. Two repeated Kwaremont turns in Flanders Express have a wider rendered radius to prevent the road from crossing itself. Race distances and grades are unchanged.
- **Velodrome sprint** clears the brick terrace from the run-in. The high chase camera ducks under the gantry. Test both views at 258.739 and 258.873 km.
- **Arenberg challenge** adds longer, fading shadows, batched crowds, animated middle-distance fans, more clearance under the canopy and progressive preparation of the next road section. Handheld + shadows uses 1536 × 1152 and Full detail uses up to 3072 × 2304. Plain Handheld retains contact shadows.
- The lens rejects false contact shading on depth steps. Repeated bars were reproduced with deliberately quantized depth reads in Full detail. Normal 24-bit software rendering did not reproduce that pattern. Physical Steam Deck verification and final heavy-rain tuning remain open.

To rebuild preview 2, run `node scripts/offline.mjs` at commit `76e8668` after installing the dependencies below. Run `node scripts/tree-clearance.mjs` to scan all nine routes for vegetation crossing the road. Use `ROUTES=0,3,4,8 node scripts/tree-clearance.mjs` for a shorter check. Run `node scripts/routes-test.mjs`, `node scripts/arena.mjs`, `node scripts/canopy.mjs`, `node scripts/stream.mjs`, `node scripts/crowd.mjs`, `node scripts/shadows.mjs`, `node scripts/relief.mjs` and `node scripts/depth.mjs` for focused checks. To repeat the stress test, run the following in a shell with Playwright, Chromium, NumPy and Pillow installed.

```sh
for build in 12 13-preview; do
  GROUP=solo DECK=0 DEPTH_BITS=11 python scripts/ride.py "builds/Roubaix-$build.html" "captures/bands-$build" 164117-0-sun 164117-1-sun 164117-2-sun 45232-0-sun 164115-0-rain
done
python scripts/bands.py captures/bands-12 captures/bands-13-preview
```

## Roubaix 12 · lighting checkpoint

[Download the offline game](https://github.com/nimad91-beep/roubaix-game/raw/refs/tags/v12/builds/Roubaix-12.html) and open it in a WebGL 2 browser. This tag is a work in progress. [Roubaix 11](https://github.com/nimad91-beep/roubaix-game/releases/tag/release-11) was the public release at that time.

- Choose **Arenberg challenge → Sun after rain** to see a low sun, reflected riders and roadside trees on the approach. Try **Morning sun** for a dry surface, or **Heavy rain** for standing water. The glossy layer projects a simplified nearby scene onto the local road plane. Its accuracy falls off on steep changes in grade.
- **Handheld** uses a 320-pixel-wide reflection buffer. **Handheld + shadows** adds a 1024-pixel directional shadow map. **Full detail** uses a wider 576-pixel reflection buffer and a 2048-pixel shadow map. These presets still need testing on a physical Steam Deck.
- Look for new spring foliage, hedges, orchards and varied parcels in the countryside. The two additional plant atlases are generated artwork bundled into the offline file.
- Choose **Velodrome sprint** for the last kilometre. The approach now has two right turns, a short chute and a merge onto the back straight. The bell comes 300 m after entry and the last lap is 500 m. The [2024 finish map](https://d3g42de5vbfx19.cloudfront.net/races/roadbooks/2024_Paris-Roubaix_Women.pdf#page=8) and [Cyclingstage route](https://cdn.cyclingstage.com/images/paris-roubaix/2024/route.gpx) informed the layout. Corner radii and buildings are illustrative.

Rebuild with `node scripts/offline.mjs` after installing `esbuild` and `three@0.160.0` with `npm install --no-save`. Run the following from the repository root.

```sh
node scripts/routes-test.mjs
node scripts/arena.mjs
node scripts/fields.mjs
node scripts/gloss.mjs
node scripts/pavement.mjs
LONG=1 node race/test.mjs
python scripts/candidate.py builds/Roubaix-12.html
python scripts/ride.py builds/Roubaix-12.html captures gate turn bell fields woodland wet 164115-0-gold
```

The Python checks need Playwright and Chromium. The comparison script instruments an in-memory copy of the bundled renderer at fixed race distances. Set `GROUP=pack` for the whole field, `GROUP=sprint` to ride from the start of the final kilometre, and `FRAMES=4` to step forward at 50 ms intervals. `DECK=1` selects Handheld, `DECK=2` adds shadows and `DECK=0` selects Full detail. Developer timings include a blocking WebGL readback. The standalone game has no comparison hooks.

Open checks include the reported horizontal bars on real Deck hardware, shadows and spectator transitions in motion, and the cost of reflections in rain. Recheck these before considering a public release.

## Roubaix 11

[Download the standalone HTML](https://github.com/nimad91-beep/roubaix-game/raw/refs/tags/release-11/builds/Roubaix-11.html) and open it in a WebGL 2 browser. Choose **English** or **Dansk** beside the race date. The browser remembers the language when local storage is available.

Use **G** or click the **right stick (R3)** to take one of three gels. Each tops up the blue sprint meter by up to 40 points. Wait 20 seconds between gels. Pause and choose **How to ride** or **Sådan kører du** for a short guide to drafting, energy and passing.

Release 11 uses the tag [release-11](https://github.com/nimad91-beep/roubaix-game/releases/tag/release-11). The earlier [v11 checkpoint](https://github.com/nimad91-beep/roubaix-game/tree/v11) remains available.

Handheld shows more spectators and scenery ahead. Full detail also extends shadow coverage and uses higher precision for contact shading. The remaining reports of lines across the road and verge need confirmation on Steam Deck.

Hold **Y** or **R2** to pedal while moving the left stick or pressing left or right on the D-pad. On keyboard, keep **W** down while steering with **A** and **D**. With assistance on, holding the pedal button asks the rider to look for passing room. Steering takes priority. **A** on the controller still sprints. A custom Sprint binding overrides that button's normal race action.

Up to five other riders within 14 metres have name labels with a team colour. Labels yield to the HUD and other labels and disappear in photo mode.

Run `node scripts/controls.mjs` and `node scripts/passing.mjs` to check simultaneous steering and pedalling with both steering directions.

Run `node scripts/gel.mjs`, `node scripts/depth.mjs` and `python scripts/candidate.py builds/Roubaix-11.html` to check gel use, depth sampling and the bilingual pause guide. Browser checks use Python Playwright, Chromium and a simulated gamepad.

### Previous version · Roubaix 10

Download [the standalone HTML](builds/Roubaix-10.html?raw=true) and open it in a WebGL 2 browser. On Steam Deck select **Handheld** graphics. Hold **A** or **L1** to sprint. The Sprint button lights up when the game receives the input. **Sprint!** appears when the rider makes the effort. Release to refill the blue bar.

For a different gamepad layout, pause, choose **Bind sprint**, then press the desired button. Its normal race action is replaced while that binding is active. Press A during binding to reset, or Menu to cancel. The browser remembers the binding when local storage is available. If Steam Input sends keyboard events, use Enter, Space or Shift.

Passing clearance now depends on how far the bikes overlap. Riding assistance briefly holds your line when you release steering. Wide approaches leave room between files at the start. The chase camera sits higher and farther back, and riders remain visible behind you. Road and grass sections now share lighting normals at their joins, and texture coordinates stay small throughout long rides.

Check the update with `node scripts/passing.mjs`, `node scripts/pavement.mjs` and `python scripts/deck.py builds/Roubaix-10.html`. The browser test uses a simulated gamepad.

### Previous version · Roubaix 9

[Compare Roubaix 8 and 9](builds/Compare-8-9.html?raw=true) in six matching views. Download the file and drag the divider in your browser.

Save [Roubaix 9](builds/Roubaix-9.html) locally and open it in a WebGL 2 browser. The game runs offline. Try **Arenberg challenge** in rain to see water collect between stones. Choose **Carrefour to Roubaix** in sunshine to see the ruts, grass and road repairs. Pause and press **F** to orbit the rider. Close photos focus on the rider even when the verge limits camera travel.

- The road has uneven wheel tracks, wet hollows, worn paint, repairs and smoother transitions into narrow sectors.
- Riding posture changes with speed and effort. The riders have revised faces, helmets, glasses, jersey graphics and clothing details. Distant riders use simpler geometry.
- Sun position, shadows and the panorama move together. The sky fades into the weather-dependent horizon. Trees sway with the race clock.
- The 2024 GPX tracks are resampled every 5 m with distance corrections at key features. The Roubaix velodrome is a procedural 500 m lap. The bell and finish share the same straight.

Rebuild with `node scripts/offline.mjs`. Run `node scripts/pavement.mjs`, `node scripts/rig.mjs` and `node scripts/routes-test.mjs` to check surface materials, pedal and grip alignment, and course geometry. To regenerate the profiles, download the two Cyclingstage files linked below and run `node scripts/routes.mjs roubaix.gpx flanders.gpx` from the repository root.

### Previous version · Roubaix 8

[Download Roubaix 8](https://github.com/nimad91-beep/roubaix-game/raw/refs/tags/v8/builds/Roubaix-8.html) and open the saved HTML in a WebGL 2 browser. The game runs offline.

Road stages now start inside the bunch. Press **V** to toggle the wide peloton camera or **C** to cycle views. Try Arenberg for animated spectators, rippling flags, revised bikes and more detailed cobbles. Choose **Handheld** for a lighter graphics load.

The new surface maps use CC0 scans from Poly Haven by Rob Tuytel (Cobblestone Floor 08, Cobblestone Color and Asphalt 02), Sơn Nguyễn (Mossy Cobblestone), Amal Kumar (Clay Roof Tiles), Dario Barresi and Dimitrios Savva (Brick Wall 005). The packed textures are included.

### Previous version · Roubaix 7

[Browse eight in-game screenshots](screenshots/Roubaix-7) or [download the interactive comparison](builds/Compare-6-7.html?raw=true). Open the downloaded HTML file in a browser and drag the divider to compare Roubaix 6 and 7 across five matching views.

Open [the standalone game](builds/Roubaix-7.html) in a WebGL 2 browser. Start **Arenberg challenge** for the forest rails, or **Carrefour to Roubaix** with **Sunny and dry** for the open pavé. The first cobbles start about 300 route metres into either stage. Pause and press F to inspect the details. Drag to orbit and press **Save photo** to export a JPEG.

The new steel barriers are two-metre panels with bent tubular corners, hooks, narrow pickets and paired feet. They turn and pitch along the verge. Some carry folded French or Belgian flags. The pavement mesh and the rider use the same crown and wheel ruts. Grass, grit, damp soil and worn stone blend across the shoulders. The broken green centre strip is reserved for selected rural Roubaix sectors.

Rider updates include a continuous forearm, shaped jersey pockets and collar, vented helmets with reflective finishes, wraparound glasses, revised shoes and a sprint pose that keeps the hands on the hoods. The bikes have twin stays, drop bars, disc rotors, tyre sidewalls and a derailleur. Skin colours, helmet proportions and bicycle finishes are illustrative. The riders are generic. Crowd images repeat and the terrain remains an approximation.

The wake combines wheel-level powder, ejected grit and slower wind-blown haze. Wetness suppresses lingering dust and shortens the spray. The effects use race time, including in paused photos. Race rules, handling and route data are unchanged.

The [2024 race gallery](https://bikeraceinfo.com/classics/paris-roubaix/pr2024.html) informed the steel barriers, verge, rider posture and farm tracks. The [2022 gallery](https://bikeraceinfo.com/classics/paris-roubaix/pr2022.html), including Pauline Ballet’s dry-sector photograph, informed the dust and light. These photographs were viewed as references only.

## Build and test Roubaix 8

Build with Node 22+ using `npm install --no-save esbuild three@0.160.0` and `node scripts/offline.mjs`. The output is `builds/Roubaix-8.html`. Run the following from the repository root with Python Playwright and Chromium available for the last two commands.

```sh
node scripts/visuals.mjs
node scripts/controls.mjs
node scripts/rig.mjs
node scripts/fields.mjs
LONG=1 node race/test.mjs
python scripts/deck.py builds/Roubaix-8.html
python scripts/capture.py Arenberg Pave Dust Detail WetForest Breakaway Rails
```

Set `CHROME` to an installed Chromium executable if needed. If local file navigation is restricted, serve this directory and set `CAPTURE_URL=http://127.0.0.1:8000/test.html` for the capture script. The offline test supplies the bundled document from memory with the browser network disabled.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [the game](http://localhost:8000/). The app uses vendored Three.js r160 and ES modules. A WebGL-capable browser is required. Serve this checkout over HTTP. Opening the source index directly can block imports.

| Action | Keyboard | Touch | Standard gamepad |
|---|---|---|---|
| Pedal | W / ↑ | Ride | Y, R2 / RT or ↑ |
| Change line | A / D or ← / → | Arrows | Left stick or D-pad ← → |
| Sprint | Shift / Enter / Space | Sprint | A / L1 |
| Brake | S / ↓ | Brake | L2 / LT, B or ↓ |
| Camera | C | Camera button | X or R1 |
| Toggle peloton view | V | Cycle to Peloton | View |
| Pause | P / Escape | Pause | Menu (☰) |
| Photo mode while paused | F | Photo mode | Y |

With assistance off, release Ride to coast. Assistance supplies a steady pace and follows wheels. Steering overrides automatic line choice. Full rides share one local save slot in the browser. The game saves every 15 seconds and on pause where storage is available. Starting another full ride can replace that save. Changing browser, file location or origin may make the save inaccessible.

## Race design

- Paris–Roubaix 2024 covers 259.7 km, 29 numbered sectors (two sections for Templeuve), 55.7 km of pavé and 172 riders across 25 teams. Play at full distance or use express mode. Standalone stages cover Arenberg, Mons-en-Pévèle, Carrefour through the finish and the velodrome.
- Tour of Flanders 2024 offers 270.8 km in express mode or two shorter challenges. It uses the published 175-entry pre-race roster. The roadbook marks 17 climbs and seven separate flat cobbled features. Mixed-surface climb lengths and the start of each climb are approximate.
- Express mode advances the route by 38 metres per metre ridden on normal roads and 19 on featured sections. The last 800 metres in Roubaix are uncompressed. The Carrefour and Flemish final-climbs stages have their own compression. Riders still interact in physical metres.
- The simulation uses lane clearance, wheel distance, gradient, surface penalties and two energy stores. Rankings are determined by simulated crossing time. All entries are simulated. The renderer uses simpler models for more distant riders, with simplified kits, original game ratings and generic 3D models. AI tactics and energy use are game approximations.
- The renderer samples GPS-derived headings and altitudes at 5 m intervals calibrated to race distance. It smooths turns, approximates the Arenberg slowdown, builds the last lap procedurally and streams 40 m chunks. Local bends, geology, crowd placement, buildings, the mill and stadium geometry are illustrative. This is stylized 3D, without photogrammetry, exact streets or scanned athletes. The 5 m sampling interval describes storage resolution. Accuracy depends on the source tracks and smoothing. Race images and video were used only as visual references.

## Checkpoints and tests

The app starts in `race/play.js`. The original `js/` prototype is retained for comparison. The Roubaix-only checkpoint is `5932d0e`. Separate commits record route and roster data, simulation, visuals, UI and Flanders support. Resume from main for the latest version.

Run `node race/test.mjs` with Node 22+ for the short simulations and course checks. Run `LONG=1 node race/test.mjs` to include the full real-distance race. Checks cover distance conversion, roster totals, cobble totals, shelter, finite positions and finish ranking. For browser QA, try a short stage, switch view, pause, restart, change race, and check full-ride continuation. Physical controllers and individual mobile devices need separate testing.

## Sources

- [Race organiser, 2024 Roubaix report and DNS](https://www.paris-roubaix.fr/en/news/2024/stage-1/mathieu-van-der-poel-the-history-maker-1/4432)
- [Sector table and Arenberg approach](https://www.velowire.com/article/1141/fr/le-parcours-de-paris-roubaix-2024-sur-open-street-maps-et-dans-google-earth--ses-secteurs-paves-et-les-autres-details-de-la-121e-edition-de-l-enfer-du-nord.html)
- [Cyclingstage 2024 GPX tracks](https://www.cyclingstage.com/gpx-2024-pro-cycling-races/) for [Roubaix](https://cdn.cyclingstage.com/images/paris-roubaix/2024/route.gpx) and [Flanders](https://cdn.cyclingstage.com/images/tour-of-flanders/2024/route.gpx)
- [BikeRaceInfo Roubaix start list and photographs](https://bikeraceinfo.com/classics/paris-roubaix/pr2024.html) and [Flanders start list and photographs](https://www.bikeraceinfo.com/classics/Tour%20of%20Flanders/2024-tour-of-flanders.html)
- [Eurosport race highlights](https://www.youtube.com/watch?v=gYphgJhGvxU) for race footage reference frames
- [Flanders roadbook](https://d3g42de5vbfx19.cloudfront.net/races/roadbooks/2024%20-%20Ronde%20van%20Vlaanderen.pdf)

## Second visual build

Pause a race, select **Photo mode** and drag the image horizontally to orbit or vertically to move up and down. Angle and Zoom work without dragging. Save photo exports the 3D canvas as a JPEG without controls. Back returns to the pause menu. Race time stays frozen throughout. Browser download settings determine where the image lands.

The renderer uses custom cross sections for the jersey, helmet and limbs. Race numbers follow the jersey surface. Wheel angle follows road travel and cadence stops during freewheeling. The terrain uses scanned materials, with a crown across the pavé and soil near the verges. Spectators, roadside plants and buildings are instanced. Reduced geometry is used for distant crowds. Nearby trees use trunks and branches plus textured leaf planes. Structure locations within sectors are visual estimates. The Arenberg bridge, Templeuve mill, Mons crossing, Carrefour restaurant and velodrome infrastructure are original interpretations.

### Materials and visual research

The source maps in `race/maps` are WebP encodings of [Poly Haven CC0 assets](https://polyhaven.com/license). They are embedded to keep the game offline-capable.

| Material | Source |
|---|---|
| Paving colour, relief and height | [Cobblestone 05](https://polyhaven.com/a/cobblestone_05) |
| Asphalt | [Asphalt 02](https://polyhaven.com/a/asphalt_02) |
| Verge and fields | [Grass Ground](https://polyhaven.com/a/grass_ground), [Grass Path 3](https://polyhaven.com/a/grass_path_3) |
| Trunks | [Bark Brown 01](https://polyhaven.com/a/bark_brown_01) |
| Houses | [Brick Wall 005](https://polyhaven.com/a/brick_wall_005), [Clay Roof Tiles](https://polyhaven.com/a/clay_roof_tiles) |
| Sky | [Farmland Overcast](https://polyhaven.com/a/farmland_overcast) |

Additional visual references include frames from [GCN's sector ride](https://www.youtube.com/watch?v=H47XSYhei9E) for the bridge, profiles and cobbles, and [the Paris–Roubaix Challenge](https://www.youtube.com/watch?v=1lau0WyUoY8) for the village and farmland transitions. The race photos and footage are visual references only.

## Third visual build

Run `npm install --no-save esbuild three@0.160.0` and `node scripts/offline.mjs` to build **builds/Roubaix-8.html**. The resulting single file includes the engine, route data and textures. Open it in a WebGL browser. The WebGL 2 renderer uses a multisampled colour and depth buffer, short-range contact shading and depth-dependent lens blur. WebGL 1 uses the direct camera path. High pixel densities and large displays increase GPU load.

The supporter and grove textures are original AI-generated transparent image sheets. They are separate from the Poly Haven materials above. Spectators use staggered static cutouts. Canopies overlap around three-dimensional trunks. Expect repetitions and thin profiles from some angles. Pavé uses a displaced surface, camber and a soil underlap. Houses have window surrounds, shutters, flues and gutters. Neither façades nor individual trees are surveyed replicas.

The rider mesh now includes shaped sleeves and forearms, hands, front helmet vents and wraparound lenses. The procedural team templates include front graphics, fabric shading and road spray. Faces and kit designs are still simplified.

For reproducible visual checks, install Python Playwright and its Chromium browser, then run `python scripts/capture.py Arenberg Bunch Compiegne Carrefour Templeuve Roubaix` from the repository root. Set CHROME to use an existing Chromium executable. WIDTH and OUTPUT control resolution and destination. The harness uses the actual renderer with a newly initialised pack at each location. It does not simulate the preceding race or reproduce the historical race order.

## Fourth visual build

The new rider is an original parametric model. Cross sections and displacement functions describe the back, waist, face and legs. Each upper sleeve follows a continuous curved path across the shoulder. The rig solves for the ankle in the moving rider frame and positions the shoe from the pedal. The bodies share one base shape. There are still rigid joints, particularly around the knees and neck. No external scan or artist-sculpted character is included.

Jerseys, bib shorts and socks use Three.js physical materials with procedural tangent-space normal and roughness textures. The effect of the knit is strongest at close range. At riding distance the folds, team panels and sheen are more visible. The 2,048 pixel shadow map also shades the kit. Use a recent WebGL 2 browser. Frame rate depends on the device.

The fields now use cross sections with drainage channels, rolling banks, clumps of wildflowers, field fencing and spectator camps. The motorhomes, awnings, flags and terrain are representative scenery. Their placement and the contours beyond the road are artistic approximations. The new dust effect uses the simulation clock and rider speed, so it remains still when taking a photo.

Run `node scripts/rig.mjs` after installing the dependencies above. The test checks finite vertex attributes and 720 shoe-to-pedal positions across ordinary pedalling and sprinting. Use `python scripts/capture.py Detail Mons Bunch Templeuve Arenberg Chase` to reproduce the new viewpoints.

## Fifth visual build

Pause and select **Photo mode → Aerial** to pull back from the pack. Drag vertically for height and horizontally to orbit. Zoom cycles through the available distances. Rider restores the previous close view. The camera can pass through buildings and trees in enclosed areas. For an open view, try the Carrefour to Roubaix stage.

Five additional [CC0 Poly Haven](https://polyhaven.com/license) scans provide colour and OpenGL normal maps. The offline bundle includes the WebP versions of both maps for each source.

| Surface | Author |
|---|---|
| [Farm Furrows](https://polyhaven.com/a/farm_furrows), [Farm Soil](https://polyhaven.com/a/farm_soil), [Sparse Grass](https://polyhaven.com/a/sparse_grass) | Amal Kumar |
| [Leafy Grass](https://polyhaven.com/a/leafy_grass), [Withered Grass](https://polyhaven.com/a/withered_grass) | Charlotte Baglioni |

These materials form six field treatments. Cereal and flowering crops use different shading on the same leafy base. Crop rows, wheel tracks, grass margins and soil variation are generated in road-relative coordinates. The scan of a short furrow is cropped at load time to avoid repeating the end banks. Field boundaries and planting choices are illustrative. They are seeded by distance with local adjustments around featured sectors. Express compression can change their spacing and sequence. The race line, elevation data, race physics and sector lengths are unchanged.

Run `node scripts/fields.mjs` to check the six field treatments and matching texture coordinates across sampled terrain boundaries in every mode. Capture the reference views with `python scripts/capture.py Fields High Aerial Templeuve Mill Mons`.

## Sixth visual build and Steam Deck

Open the standalone build in a WebGL 2 browser. Start with **Handheld** under Graphics on a Deck. This uses a smaller render buffer, a maximum of 18 visible bikes, no shadow map and no lens pass during play. Photo mode restores the higher quality settings. The simulation always runs the full field.

The game reads the browser Gamepad API. Use a standard gamepad layout in Steam Input for these labels. With the page focused, press a face button to make the controller visible. If the Deck is sending keyboard and mouse events, use the keyboard column in the pause guide or switch the layout. Press Pause on screen to see gamepad detection and test button or stick input. The Menu button is the small three-line button. The Steam system button has no game binding.

Use the D-pad or left stick to move up and down and change choices left or right. A toggles assistance, advances the focused choice or activates a selected button. Menu starts riding or toggles pause. B resumes from pause or returns from photo mode. In photo mode use L1 / R1 to orbit, X to zoom, Y for aerial view and A to export. The game pauses if the active pad disappears. Gamepad support was tested with simulated browser inputs in a nonzero slot. Actual hardware, browser mappings and frame rates remain device-dependent.

Weather options are Changing skies, Sunny and dry, Overcast and Heavy rain. Changing skies cycles over 112 seconds of race time for demonstration, including in the shorter stages. Wetness lingers after rain stops. Full rides save the selected weather and race time. This is a visual effect. Grip and race physics are unchanged. The sky combines the existing overcast environment and the [Kloofendal 48d Partly Cloudy panorama](https://polyhaven.com/a/kloofendal_48d_partly_cloudy) from Poly Haven under CC0. Wet roads reflect an environment approximation. Spray, rain and light movement stop during photo mode.

The updated original character rig uses a continuous thigh-to-calf surface bent in the vertex shader, channelled helmets, a choice of body proportions, small head movements, and local spray patterns. Riders have generic faces and static crowd textures still repeat. The models are procedural.

Run `node scripts/controls.mjs`, `node scripts/rig.mjs`, `node scripts/fields.mjs` and `LONG=1 node race/test.mjs` for regression checks. Capture `Sun Storm WetForest Clearing Mud` with the capture script. Run `python scripts/deck.py builds/Roubaix-6.html` with Playwright and Chromium for the offline gamepad smoke test. Set CHROME to use a chosen executable.

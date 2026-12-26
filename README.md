# Roubaix

A playable 3D cycling prototype. Start with **Lidl–Trek / Mads Pedersen**, turn on riding assistance, and try the one-minute Roubaix velodrome sprint. Move sideways to find clear road before sprinting. Sit close behind a wheel to conserve energy. The blue bar is a short burst reserve. Release Sprint to refill it.

## Run locally

From the repository root, run `python3 -m http.server 8000` and open [the game](http://localhost:8000/). The app uses vendored Three.js r160 and ES modules. A WebGL-capable browser is required. Serve this checkout over HTTP. Opening the source index directly can block imports.

| Action | Keyboard | Touch | Standard gamepad |
|---|---|---|---|
| Pedal | W / ↑ | Ride | RT |
| Change line | A / D or ← / → | Arrows | Left stick |
| Sprint | Shift | Sprint | A |
| Brake | S / ↓ | Brake | B |
| Camera | C | View | |
| Pause | P / Escape | Pause | |

With assistance off, release Ride to coast. Assistance supplies a steady pace and follows wheels. Steering overrides automatic line choice. Full rides share one local save slot in the browser. The game saves every 15 seconds and on pause where storage is available. Starting another full ride can replace that save. Changing browser, file location or origin may make the save inaccessible.

## Race design

- Paris–Roubaix 2024 covers 259.7 km, 29 numbered sectors (two sections for Templeuve), 55.7 km of pavé and 172 riders across 25 teams. Play at full distance or use express mode. Standalone stages cover Arenberg, Mons-en-Pévèle, Carrefour through the finish and the velodrome.
- Tour of Flanders 2024 offers 270.8 km in express mode or two shorter challenges. It uses the published 175-entry pre-race roster. The roadbook marks 17 climbs and seven separate flat cobbled features. Mixed-surface climb lengths and the start of each climb are approximate.
- Express mode advances the route by 38 metres per metre ridden on normal roads and 19 on featured sections. The last 800 metres in Roubaix are uncompressed. The Carrefour and Flemish final-climbs stages have their own compression. Riders still interact in physical metres.
- The simulation uses lane clearance, wheel distance, gradient, surface penalties and two energy stores. Rankings are determined by simulated crossing time. All entries are simulated. Up to 35 nearby riders are rendered, with simplified kits, original game ratings and generic 3D models. AI tactics and energy use are game approximations.
- The renderer samples GPS-derived headings and altitudes at 20 m intervals normalized to race distance. It smooths turns, approximates the Arenberg slowdown, builds the last lap procedurally and streams 40 m chunks. Local bends, geology, crowd placement, buildings, the mill and stadium geometry are illustrative. This is stylized 3D, without photogrammetry, exact streets or scanned athletes. Real-distance mode preserves distance, not survey-grade geography. Race images and video were used only as visual references.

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

# Roubaix 23.1 · Riviera

The Desktop edition includes all eleven original 4K colour scans, their 2K normals and the new vegetation and ground materials. Open `builds/Roubaix-23.1-Desktop.html` in a hardware-accelerated WebGL 2 browser. Portable uses smaller scans for the email attachment. Both play offline.

## What to try

* **Poggio** — load a fresh tab, leave race sound on, choose the 9.3 km ride and press Start once. The rider should set off automatically with assist on. The timer, speed and road sound should advance. Pause, restart and compare. Ride through the crowd as you approach the summit.
* **Cipressa** — look across the first bend for silver olive leaves, woody forks, gravel, low herbs and the coastal orchard. Check the irregular planting beds behind the rail.
* **Tre Capi** — at Capo Cervo around km 240.5 switch to the high camera. Look out over the rail for changes in depth, crossed waves, sunlight and small boats. Compare sunshine and rain.
* **Arenberg** — try heavy rain for wet cobbles, layered woodland and spectators following riders through the barriers.

## Startup

The first animation timestamp can be earlier than the click handler's clock reading. The previous loop then skipped physics, passed uninitialised wind and road values to Web Audio and threw before scheduling another callback. The loop now waits for positive elapsed time, preserving pending sprint input. Each rider also has finite audio inputs from construction. Restart and resume use the same path.

## Scenery

* The new tree generator sweeps tapered branches out of the trunk to support clusters of curved foliage. Its clearance disk includes wind travel. Some palms and more distant northern vegetation retain the previous layered geometry.
* Rounded soil banks replace box plinths under olives. The ground material blends rock, path and leafy ground cover in world space with patch masks and rain darkening. The game bakes a coverage mask for individual sprays before mip filtering.
* The water shader intersects the camera ray with sea level. It combines directional waves, depth colour, sky reflection, foam and a solar highlight. The depth tint is an artistic approximation based on offshore distance. The waves are shaded surface detail, not a fluid simulation. The boats are scenic placements, not GPS observations.
* The second and third ranks on the main roadside now use articulated bodies. The nearby heads have relief, sculpted hair and lighting. Some balconies and distant stands retain atlas spectators. The size of the active group and number of triangles increase in busy scenes.

## Art sources

The additional [willow bark](https://polyhaven.com/a/bark_willow_02) and [grassy path](https://polyhaven.com/a/grass_path_2) colour and normal scans are [CC0 from Poly Haven](https://polyhaven.com/license). The source images are the 2K diffuse and 1K OpenGL normal JPEGs. Convert to WebP quality 82. The botanical atlas is original generated artwork with olive foliage, umbrella pine, grasses and flowers. The game includes the prepared artwork. The wave texture is generated locally by `node scripts/swell.mjs` using ImageMagick. See [HD.md](HD.md) for the v23 HD material credits and [COAST.md](COAST.md) for course references.

## Build and regression tests

Use Node 22 or later with Three.js 0.160.0 and esbuild 0.28.2 installed. The screenshot and startup tests use Python Playwright, Chromium and SwiftShader. The browser loads the local HTML over a temporary loopback connection with outside requests blocked. Run the following in the project root.

```sh
npm install --no-save esbuild@0.28.2 three@0.160.0
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
python scripts/startup.py builds/Roubaix-23.1-Desktop.html --hd
ROUTES=9,0,10,11 node scripts/tree-clearance.mjs
for t in crowd shadows headlands gel controls life poggio coast tactics turn-test routes-test; do node scripts/$t.mjs || exit 1; done
WIDTH=1920 HEIGHT=1080 python scripts/scenes.py builds/Roubaix-23-HD-Desktop.html /tmp/before orchard marina summitHD forestHD
WIDTH=1920 HEIGHT=1080 python scripts/scenes.py builds/Roubaix-23.1-Desktop.html /tmp/after orchard marina summitHD forestHD
python scripts/riviera-gallery.py /tmp/before /tmp/after comparison.html
```

The startup test drives the normal menu on the unchanged HTML and injects an earlier first callback timestamp. The scene tests place a fixed group at matching coordinates in a temporary instrumented copy of each standalone renderer. The camera, weather, elapsed time, rider count, speed and resolution must match. These checks do not measure desktop GPU frame rates.

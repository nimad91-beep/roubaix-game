# Roubaix v24 · Luce

Open `builds/Roubaix-24-Desktop.html` in a hardware-accelerated browser with WebGL 2. Allow time to decode the embedded images. **Desktop Extreme** is the default. **Desktop Ultra** keeps the full 4K colour scans with a less demanding rendering path. The Portable HTML has the same menu and gameplay with smaller textures.

## Where to ride

* **Poggio to Via Roma**. Choose **Golden hour** and ride past the summit. Look out over the left rail at km 284.19, about 3.8 km from the finish. The 25-minute light transition settles at a low western sun. The surface stays dry.
* **Cipressa**. Choose **Heavy rain** at the start. Compare the reflection in a pool with the dark patches where newer asphalt stands above the film.
* **Tre Capi**. Choose **Morning to sunset**. The lighting cycle advances with race time over 55 minutes, then holds the late light. It stays dry. Use the high camera at Capo Cervo near km 240.5.
* **Arenberg**. Compare the light through the trees under **Changing skies**. For a sustained wet surface and low sunlight use **Sun after rain**.

The Danish equivalents for the new options are **Desktop Ekstrem**, **Den gyldne time** and **Morgen til solnedgang**. Replays use the recorded race clock. Pausing freezes the sun, wind, water and rain.

## Rendering

Extreme integrates light along the camera ray against the directional shadow map and samples nearby colour and depth to approximate indirect light and ambient occlusion. Paired depth checks protect inclined surfaces from false contact shadows. The road uses a local planar reflection and the same sky direction as the sun. Its small basins, polished wheel tracks and worn paint stay fixed to the road.

Nearby water uses displacing triangles with three travelling wave trains. The seabed beneath the waves is interpolated from the adjacent terrain mesh. Both tile edges share the same vertices. The far sea uses the existing sky shader. The terrain, rocks, sea, time of day and buildings are scenic interpretations. The ride profile and racing physics are unchanged. The sky and road use approximate reflection and scattering. These are screen-space and raster effects, without ray tracing.

Extra branches and leaf transmission vary the olive, pine and northern broadleaf silhouettes. Street palms have individual fronds. Fine grass shares the layered, distance-faded roadside mesh. Italian walls follow the facade artwork with window recesses, shutters, reflective panes, projecting balconies, flower boxes, rooftop aerials and shop signs. See [RIVIERA.md](RIVIERA.md), [HD.md](HD.md) and [COAST.md](COAST.md) for asset credits and route sources.

## Build and checks

Use Node 22 or newer and the versions below. The packaged HTML needs no server or downloads at play time. Browser tests use Python Playwright, Chromium at `/usr/bin/chromium`, and software WebGL. The asset check also needs ImageMagick.

```sh
npm install --no-save three@0.160.0 esbuild@0.28.2
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
for i in luce shadows sunlight controls gloss showers depth visuals headlands poggio life gel crowd tactics turn-test routes-test; do node scripts/$i.mjs || exit 1; done
EXTREME=1 ROUTES=9,0,10,11 node scripts/tree-clearance.mjs
python scripts/startup.py builds/Roubaix-24-Desktop.html --luce
python scripts/luce-menu.py builds/Roubaix-24-Portable.html
WIDTH=1920 HEIGHT=1080 python scripts/scenes.py builds/Roubaix-23.1-Desktop.html /tmp/before sunset rain24 marina
WIDTH=1920 HEIGHT=1080 python scripts/scenes.py builds/Roubaix-24-Desktop.html /tmp/after evening sunset rain24 marina
python scripts/riviera-gallery.py /tmp/before /tmp/after comparison.html --luce
```

The previous Desktop HTML for the gallery comes from the v23.1 checkpoint. The startup script serves the unchanged HTML on loopback, blocks outside requests and injects a first-frame timestamp earlier than the click. The menu test skips drawing to check language switching and input independently. Scene comparison hooks position a fixed five-rider group in temporary copies and verify race position, time, speed, weather, camera and resolution. These tests do not establish GPU performance.

# Roubaix v23 HD

Download the Desktop file and open it in a WebGL 2 browser with hardware acceleration. Leave Graphics on Desktop Ultra. Try Tre Capi for the coastal rail and rock faces, Poggio for the climb and Via Roma, and Arenberg in heavy rain for wet cobbles.

| Standalone build | Intended use |
| --- | --- |
| `builds/Roubaix-23-HD-Desktop.html` | Eleven 4096 × 4096 colour maps paired with 2048 × 2048 OpenGL normal maps. |
| `builds/Roubaix-23-HD-Portable.html` | Smaller embedded scans for email or machines with less memory. Includes the same routes, artwork, features and graphics menu. |

Both files work without an asset server. Selecting Handheld or Handheld + shadows reduces rendering cost. To reduce the memory occupied by decoded images, use the Portable file. Selecting Desktop Ultra in Portable still uses the smaller scans.

## What changed

* Desktop Ultra keeps the riding view in focus, adds local contrast and reserves lens blur for portrait photography. It renders at native display density up to a 4096-pixel long edge on high-DPI displays. The shadow texture reaches 6144 × 4608 where supported. The road reflection buffer scales with the display up to 1920 pixels wide.
* Close riders retain detailed models farther out. The player's kit uses denser fabric and number textures.
* Coastal walls vary their stone offsets and weathering. Folded guardrails, broken rock faces, grass clumps, recessed storefront details, fabric barriers and a new finish arch add depth at riding height.
* The panorama included a second sea horizon. The coastal shader now fades the water portion into the animated sea and feathers the headland into haze. The edge was checked from the chase camera at 240.500 and 240.507 km.

## Materials

The WebP maps in `race/desktop` use [Poly Haven CC0 scans](https://polyhaven.com/license). The exact asset names, pairings and conversion settings are in [hd-assets.mjs](scripts/hd-assets.mjs). The source pages are at `https://polyhaven.com/a/<asset>`. Optional regeneration uses ImageMagick and the original files named `<asset>_diff_4k.jpg` and `<asset>_nor_gl_2k.jpg`. Run `node scripts/hd-assets.mjs /path/to/originals` to create missing WebPs. The distant bay and café artwork were generated for this game. They are artistic scenery. See [COAST.md](COAST.md) for route and earlier artwork sources.

## Reproduce the checks

Use Node 22 or later. The offline build needs only the included assets, esbuild and Three.js. The texture check uses ImageMagick. Browser tests require Python Playwright and Chromium at /usr/bin/chromium.

```sh
npm install --no-save esbuild@0.28.2 three@0.160.0
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
for t in shadows headlands crowd controls gel tactics turn-test routes-test; do node scripts/$t.mjs || exit 1; done
python scripts/candidate.py builds/Roubaix-23-HD-Desktop.html --desktop
python scripts/candidate.py builds/Roubaix-23-HD-Portable.html
WIDTH=1920 HEIGHT=1080 python scripts/scenes.py builds/Roubaix-23-HD-Desktop.html /tmp/hd rivieraHD villasHD forestHD climbHD
```

The candidate test runs the unmodified standalone file over a temporary loopback connection with external requests blocked. It steps frames and simulates a controller. The scene test adds a test hook to a copy of the bundle to place the same five riders at the same time, speed, weather and camera without the HUD. Pass the original v23 HTML to the same scene test for baseline frames. The coastal sequence includes two positions. The Arenberg comparison was captured before the final Italian horizon and rock seam adjustments. Chromium used SwiftShader, so these captures cannot predict hardware frame rates.

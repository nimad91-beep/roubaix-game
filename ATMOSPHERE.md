# v31 Atmosphere • Playtest 1

Use **Desktop Extreme** in the offline Desktop HTML. Pick Arenberg challenge in Morning sun, Flanders final climbs in Sunshine and Tre Capi in Sun after rain. Then repeat Arenberg in Rain. Look for separation between the rider and the road, depth between the trees and a legible line through turns. Compare to v30 before changing settings.

The new grade uses cool shade in northern France, spring greens in Flanders and warm highlights over cyan shade in Italy. The horizon layer follows world up through turns and descents, with extra mist in the forest. Low sun strengthens existing shadow-aware light shafts. The work reuses the current depth, shadow and light passes. No new texture or render target is needed. The effect requires Extreme with both shadow maps available. No change to handling or race rules.

## Reproduce

Use Node 24.22.3 and the Python / Chromium tools in HANDOVER.md. From the project root run

```sh
npm install --no-save --package-lock=false three@0.160.0 esbuild@0.28.2
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
sha256sum -c V31-SHA256SUMS
```

With the v30 builds from commit 12a42f0 in builds/ as well, run

```sh
for v in 30 31
do
  WIDTH=960 HEIGHT=600 python scripts/scenes.py builds/Roubaix-$v-Desktop.html /tmp/v$v canopy31 banks31 coast31 storm31
done
python scripts/compare31.py /tmp/v30 /tmp/v31 builds/Atmosphere.html
```

Use the roadmap for subsequent milestones. The original v30 handover and checksums remain historical references.

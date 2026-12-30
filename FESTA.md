# Roubaix v27 · Festa

Open `builds/Roubaix-27-Desktop.html` in a WebGL 2 browser. Use Desktop Extreme and Race sound for the full presentation. The Portable HTML has the same effects, controls and simulation with smaller texture maps. Both include the game and its assets.

## Three moments to try

* **Poggio, final hundred metres before the summit.** Look for messages on the asphalt, painted cloth on the barriers and red, white and green pennants. In Sun after rain, the wet road reflects light across the worn letters.
* **Arenberg, either side of the bridge.** Listen on headphones as you approach the crowd. Try passing a rider or letting the pack come around you. The sound follows your riding direction, even in a reverse camera. Bells come from individual fans. The volume builds again as a separate group arrives.
* **Sanremo, Via Roma.** Stay with the leaders to see paper scatter across the line. Win with daylight behind you for a one-handed salute. A lead of six metres or less keeps both hands on the hoods. Use the finish photo controls to look around.

## Implementation notes

The asphalt shader uses a locally generated lettering atlas and distance along each road strip. Paint stays on asphalt and leaves the cobbles alone. Rail cloth follows the orientation of its barrier. Pennants are batched by section and hinged by a vertex shader. Existing scenery random sequences remain independent.

Supporter rows feed both the renderer and the Web Audio mix. Bell position and pitch vary between fans. Bell beats use race time, and stereo applause and tyre noise use the player's position. The cheering and applause are synthesized. They are not recordings. The music-free mix uses the existing Race sound switch.

The finish effect starts once the first rider reaches the last 34 metres with the player inside the final 90 metres. It runs locally on the race clock. It does not record an exact particle history in saves or replays. The leader's salute blends in over the final 19 metres with a full lift at a gap of 14 metres or more. It affects the detailed rider model only. Riding physics, difficulty and AI are unchanged.

## Checks

From the repository root with Three.js 0.160.0, esbuild, Node, ImageMagick, Python Playwright and Chromium installed, run the following.

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
node scripts/festa.mjs
node scripts/rig.mjs
python scripts/ringside.py
python scripts/startup.py builds/Roubaix-27-Portable.html --luce --easy
python scripts/luce-menu.py builds/Roubaix-27-Portable.html
python scripts/difficulty-ui.py builds/Roubaix-27-Portable.html
WIDTH=1280 HEIGHT=800 python scripts/scenes.py builds/Roubaix-27-Desktop.html /tmp/festa via27 poggio27 dawn26
```

The packaged scene test fixes route, clock and riders in memory. The finish sequence advances time at a fixed distance for inspection. The normal startup check loads the unmodified HTML over loopback with external requests blocked. Software rendering does not measure hardware performance. The controls harness substitutes a simulated controller and stubs the 3D renderer. The menu check suppresses draw submission. The audio test measures left and right channel output using the browser's offline audio renderer.

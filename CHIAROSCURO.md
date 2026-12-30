# Roubaix v26 · Chiaroscuro

Open `builds/Roubaix-26-Desktop.html` in a hardware-accelerated WebGL 2 browser and select **Desktop Extreme**. Allow time for the embedded images to decode. The portable HTML uses smaller maps with the same riding controls and race simulation. Both games are self-contained.

## Difficulty

Choose the difficulty on the race setup screen. The D-pad moves between settings and changes the selection. On a keyboard use Tab and the arrow keys. The pause screen shows the active difficulty.

| Setting | Endurance and sprint drain | Sprint restored by each gel | Use a gel at or below |
| --- | --- | --- | --- |
| Medium (default) | Original rates | 40 points | 60% |
| Easy | 10% slower for the player | 45 points | 55% |

The last column indicates when the full gel fits within the 100-point sprint meter. Both levels give three gels per race with a 20-second cooldown. Passive recovery, fatigue rules, top speed and opponents are unchanged. Pedalling assistance remains independent. A continued ride uses its saved difficulty. Rides saved before v26 resume on Medium.

## Where to look

| Ride | Settings | What to watch |
| --- | --- | --- |
| Arenberg challenge | Morning to sunset, Chase | Look past the barriers toward the bridge. Light reaching the forest road changes with the angle of the sun and the tree cover. |
| Milano–Sanremo · Poggio | Sun after rain, Chase | Compare the shine on the bike frame, windows and asphalt as the road turns away from the light. |
| Milano–Sanremo · Cipressa | Heavy rain, Chase | Watch how the angles of the road and camera affect the reflection under each bike. |
| Milano–Sanremo · Tre Capi | Sunny and dry, High | Follow the shadows close to the wheels and look at the distant coast through the haze. |

Desktop Ultra and the handheld presets retain a single shadow map. The two shadow maps, HDR exposure, bloom and enhanced scattering run on Desktop Extreme. The portable edition can also run Extreme. Switching texture editions does not set the graphics preset.

## Rendering

* Two sun-aligned shadow cameras cover the nearby group and the road ahead. Both snap to their own texel grid. At full resolution the close map spans 36 m across 4,096 pixels and the broad map spans 278 m across 5,120 pixels. Smaller texture limits reduce these resolutions. The near map blends out before its edge to avoid a hard transition.
* Clouds project along the light direction into the world. The sky and wet road sample the same moving pattern. A separate canopy pattern moves over Arenberg. The volumetric pass measures how much sunlight reaches 36 points per view ray and uses both shadow maps.
* Contact shading reconstructs nearby geometry from the depth buffer. Paired samples and a distance bias help avoid dark bands on flat, sloping roads. Screen-space shading cannot see objects outside the frame.
* Wet asphalt combines a planar reflection of nearby scenery and riders with a sky reflection. The amount of reflected light depends on angle and wetness. Glass, painted frames and glasses use roughness-filtered environment reflections. These are approximations and cannot reflect every local object.
* The camera meters a centre-weighted average of log luminance. A downsampled highlight image also supplies a soft bloom. Exposure changes more quickly when emerging from shade. It stays fixed while paused and resets on a course change or a long time jump. Extreme uses floating-point render targets when available.

## Reproduce the checks

Use Node 22 or later with `three@0.160.0` and `esbuild`, ImageMagick, Python Playwright and Chromium. Run from the repository root.

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
node scripts/difficulty.mjs
node scripts/gel.mjs
node scripts/cascades.mjs
python scripts/lighting.py
for name in shadows depth gloss sunlight luce showers stream rig visuals director controls passing handling tifosi
do
  node "scripts/$name.mjs" || exit 1
done
python scripts/startup.py builds/Roubaix-26-Desktop.html --luce
python scripts/luce-menu.py builds/Roubaix-26-Portable.html
python scripts/difficulty-ui.py builds/Roubaix-26-Portable.html
python scripts/difficulty-ui.py builds/Roubaix-26-Desktop.html
python scripts/startup.py builds/Roubaix-26-Desktop.html --luce --easy
for version in 25 26
do
  WIDTH=1280 HEIGHT=800 python scripts/scenes.py "builds/Roubaix-$version-Desktop.html" "/tmp/light-$version" dawn26 sunset rain24 convoy25
done
python scripts/riviera-gallery.py /tmp/light-25 /tmp/light-26 comparison.html --lighting
```

With the original repository history, run `node scripts/difficulty.mjs --compare-v25` for a side-by-side check of rider state against the earlier simulation.

The startup check blocks external requests and opens the packaged game on loopback or directly from disk with `--file`. The difficulty UI check exercises the menus, simulated controller and riding logic in both languages with the renderer stubbed out. The menu check suppresses draw submission for UI and audio testing. The lighting fixture compiles the WebGL shaders and measures output during an exposure change, pause and shadow toggle.

The gallery requires the v25 desktop HTML as well. The scene harness instruments a test copy of each standalone HTML to fix the route position, camera, field, weather and simulation clock. It hides the HUD. These are software-rendered frames, unsuitable for predicting desktop GPU frame rates.

See [Luce](LUCE.md) and [the HD guide](HD.md) for asset credits and graphics history.

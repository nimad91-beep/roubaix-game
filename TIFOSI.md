# Roubaix v25 · Tifosi

Open `builds/Roubaix-25-Desktop.html` in a recent WebGL 2 browser. Desktop Extreme keeps the v24 colour maps up to 4096 pixels and normal maps up to 2048 pixels. The standalone Portable edition has smaller textures and the same race logic. Both include the assets needed for offline use.

## A short test ride

* On **Arenberg challenge**, watch the front rows as the first group arrives. A gap of more than nine physical metres starts a separate reaction for the chase. In the stadium the crowd still follows the local lap.
* On **Tre Capi**, take the lead and use the High camera for the TV helicopter and the motorbike up the road. Drop behind the field and cycle the camera with C to **TV front** for the team cars. The convoy is visual. It gives no draft or collision advantage, and road vehicles stay off the track.
* On the **Poggio**, try sprinting uphill and then coasting. Inspect the drive side in photo mode. Close bikes have indexed cassettes, chain links and sprung cages. The simulation chooses display gears automatically. The rider's effort and energy controls are unchanged.
* Get ahead on a wide road and hold the brake. Check whether the riders on both sides keep flowing. Repeat at the edge on cobbles. Some slowing in a tight group is expected.

## How the passing test works

The same seeded field starts with its first rider under player control, braking continuously. It counts other riders below 2 m/s and those ahead at 12 seconds. The table uses 40 ms simulation steps. The suite also runs at 60 steps per second. The test also checks the number past at 38 seconds and verifies the collision envelope on every step after the initial four seconds. Three additional single-file cases put the blocker on the left, right and centre.

| Road | Below 2 m/s in v24 | Below 2 m/s in v25 | Past in v24 | Past in v25 |
| --- | ---: | ---: | ---: | ---: |
| Roubaix at km 110 | 144 | 0 | 21 | 171 |
| Arenberg | 118 | 0 | 49 | 126 |
| Poggio | 93 | 1 | 75 | 154 |
| Koppenberg | 125 | 0 | 47 | 118 |

The wheel envelope tapers sooner while the shoulder clearance stays at 56 cm. Riders anticipate an obstruction, choose passing lines to either side and allow steering room near a blocked wheel. A rider cannot simply ride through another bicycle. This is a fixed-scenario regression, so other positions, speeds or road widths can give different results.

## Reproducible checks

Use Node 22 or newer and install `three@0.160.0` and `esbuild` locally. ImageMagick is used by the texture check. The browser scripts require Python Playwright and Chromium at /usr/bin/chromium.

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
for name in pack-test tifosi blockade passing rig life crowd visuals director luce controls tactics gel handling broadcast turn-test poggio routes-test
do
  node "scripts/$name.mjs" || exit 1
done
python scripts/startup.py builds/Roubaix-25-Desktop.html --luce
python scripts/luce-menu.py builds/Roubaix-25-Portable.html
for version in 24 25
do
  WIDTH=1280 HEIGHT=800 python scripts/scenes.py "builds/Roubaix-$version-Desktop.html" "/tmp/race-$version" drive25 fans25 convoy25 rear25
done
python scripts/riviera-gallery.py /tmp/race-24 /tmp/race-25 comparison.html --tifosi
```

The startup check serves the self-contained HTML on loopback with external requests blocked. The menu check skips draw submission. The comparison harness instruments a test copy to fix riders, position, weather, time and camera and hide the HUD. The side view uses a fixed crank and standing pose. The two convoy views use a solo rider to show both ends of the race. The comparison also needs the v24 standalone from the previous checkpoint. SwiftShader timings describe software rendering only.

See [Luce](LUCE.md) and [the HD notes](HD.md) for graphics settings and asset provenance.

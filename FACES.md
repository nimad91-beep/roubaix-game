# Roubaix v35 • Faces

The detailed rider now uses one of 16 original fictional portraits, selected consistently by bib. A filtered skin texture follows the existing 3D head. Race time drives a small eyelid movement. Effort changes cheek colour, lip opening and shine. The curved visor transmits more of the face at a straight viewing angle. Distant peloton models remain simplified.

The nearest spectators draw from 64 original portraits. Their hands and ears use the corresponding tile's cheek tone. The middle and distant models retain their simpler heads. Wide photo compositions use less defocus. A close portrait still deliberately softens the background.

## Playtest

Start Tre Capi in sunshine. Pause and open Photo mode. From the default rider view, tap Zoom three times and rotate four 45° steps to face the rider. Drag to fine-tune the angle and camera height. One more zoom returns to the wide rider view. The extra close view is for the regular orbit, outside the tunnel. Aerial and peloton modes retain their zoom steps.

Both editions embed two 1254 × 1254 WebP sheets. The cyclist tiles are about 313 pixels wide, and the spectator tiles are about 157 pixels wide. These are generated character designs and do not attempt to identify or reproduce individual athletes. Portraits repeat through the field. The rig uses a shared head shape with scale variation, so texture alignment may vary at extreme angles. The blink and effort effects are shader approximations.

## Reproduce

Use the v34 toolchain in PELOTON.md. Build and verify from the project root.

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
sha256sum -c V35-SHA256SUMS
for check in faces anatomy rig difficulty gel handling tifosi festa shadows arena monuments blockade tactics
do
  node "scripts/$check.mjs" || exit 1
done
python scripts/difficulty-ui.py builds/Roubaix-35-Portable.html
```

With the v34 Desktop build also available, use the v35 scene list to capture both versions.

```sh
export WIDTH=960 HEIGHT=600
python scripts/scenes.py builds/Roubaix-34-Desktop.html /tmp/v34 front35
python scripts/scenes.py builds/Roubaix-35-Desktop.html /tmp/v35 front35 portrait35
python scripts/gallery35.py /tmp builds/Faces.html
```

The two comparison sliders use matching solo rider positions, weather, camera, time and viewport. These are static software-rendered frames with the HUD hidden. Test moving faces, visor reflections and frame pacing on target hardware. The menu harness simulates controls and replaces rendering.

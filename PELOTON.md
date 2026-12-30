# Roubaix v34 • Peloton

This candidate includes the Weather and Surface checkpoints. Download the Desktop HTML, open it locally in a WebGL 2 browser and choose Desktop Extreme. Portable uses smaller textures. No server or network is needed for either edition.

## What to ride

- **v32 Weather** — Tre Capi in Sun after rain. Follow a wheel and look at the tyre paths and spray. In Changing skies, let the 112-second front pass through. The lower cloud bank and the high layer move at different speeds, sharing the same projection between sky, reflections and direct sunlight. Road drainage is visual. The simulation still uses the original wetness, wind and grip model.
- **v33 Surface** — Arenberg in Morning sun. Compare the lips of the stones with the recessed joints. On the way into Roubaix look at wet brickwork and the road edges. The added material effects use existing scans on Extreme.
- **v34 Peloton** — Tre Capi in Sunshine. Pause and orbit in photo mode. Compare seated and out-of-saddle efforts. The detailed rider uses a two-segment elbow solver, a stable leg frame and a pedal-load response in the thigh. Look for shaped sleeves, raglan seams, pocket bindings, compression panels and the grippers on the shorts. These are fitted meshes, textures and material effects. Distant riders retain the cheaper models. The simplified reflection rider is unchanged.

## Local history

Start from playtest/v34-peloton. Earlier milestones are playtest/v32-weather and playtest/v33-surface. The v31 reference is e387308. The Desktop validation ceiling is 250 MiB. Keep builds local pending approval. Preserve both languages, per-course saves, controls, handheld presets and Medium tuning.

## Build and verification

Use Node 24.22.3 and the tools described in HANDOVER.md. From the v34 source root run

```sh
npm install --no-save --package-lock=false three@0.160.0 esbuild@0.28.2
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
sha256sum -c V34-SHA256SUMS
for check in anatomy rig difficulty gel handling blockade tactics tifosi festa shadows arena monuments
do
  node "scripts/$check.mjs" || exit 1
done
python scripts/difficulty-ui.py builds/Roubaix-34-Portable.html
python scripts/luce-menu.py builds/Roubaix-34-Desktop.html
```

With the earlier Desktop HTMLs available, reproduce the gallery from the v34 source tree with

```sh
export WIDTH=960 HEIGHT=600
python scripts/scenes.py builds/Roubaix-31-Desktop.html /tmp/v31 coast31 canopy31
python scripts/scenes.py builds/Roubaix-32-Desktop.html /tmp/v32 coast31
python scripts/scenes.py builds/Roubaix-33-Desktop.html /tmp/v33 canopy31
python scripts/scenes.py builds/Roubaix-34-Desktop.html /tmp/v34 rider34
python scripts/gallery34.py /tmp builds/Peloton.html
```

These captures use fixed solo poses without the HUD. The automated controls tests simulate input. Inspect motion, controller behaviour and frame pacing on target hardware before publication. Watch the elbows at extreme angles, cuff clearance through a complete crank revolution and jersey numbers at normal chase distance.

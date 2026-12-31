# Spring Classics development plan

Each release builds on its predecessor. Keep a playable Portable HTML per version and package Desktop and Pages at the end. Keep the published game on v37 during playtesting.

| Version | Change | Acceptance check |
| --- | --- | --- |
| 38 Race Intelligence | Select attacks by specialty, terrain and energy. Keep finishers fresh. | Compare attack choices on hills, cobbles and flat run-ins. Exercise team orders. |
| 39 Race Day | Vary daily form and accumulate fatigue under heavy efforts. | Check equal treatment, limits, recovery and save continuity. |
| 40 Peloton | Distinguish splits from small breaks and organise bridging. | Force a split, close the gap and check for stale orders. |
| 41 Spring Classics | Score Sanremo, Flanders and Roubaix in order, with persistent standings. | Complete a series, reload between races and check single races stay independent. |
| 42 Performance | Reduce unnecessary work on handheld and compatibility presets. | Count skipped work and verify the packaged menu, race startup and offline assets. Measure hardware frame rates separately. |

# Roubaix • The road from v30

The aim is cinematic light, convincing materials and a living roadside. Keep the race readable at speed. The v31–36 releases are covered in [Peloton](PELOTON.md), [Faces](FACES.md) and [Grand Finale](FINALE.md).

| Release | What changes on screen | Playtest before moving on |
| --- | --- | --- |
| 31 • Atmosphere | Regional lighting, layered haze, directional shafts and film colour on Desktop Extreme | Compare Arenberg, Paterberg and the Riviera with v30 at identical settings. Check the rider in shade, rain and low sun. |
| 32 • Weather | Broken cloud banks, travelling light across fields, localized spray and drying lines | Ride from a shower into sunlight. Look for sudden exposure changes and reflections sliding on bends. |
| 33 • Surface | Irregular cobble joints, verge transitions, worn road paint, finer stone and brick | Follow a wheel through Arenberg in dry and wet conditions. Watch for tiling, flicker and seams. |
| 34 • Peloton | Fabric weave, helmet and bike materials, natural changes in body posture | Inspect a sprint and a climbing group in replay. Check feet, hands and wheel contact. |
| 35 • Faces | Filtered cyclist and spectator portraits, visor transparency and a close photo zoom | Check frontal and profile views, then follow moving riders and watch the roadside faces. |
| 36 • Grand Finale | Reduce buffer uploads, HUD work and redundant lighting calculations | Check frame times and memory on desktop and handheld hardware, verify saves and both offline editions. |

The wider Race Day ideas for spectator reactions and wind through roadside vegetation remain on the wishlist.

## Guardrails

- Benchmark against v30 on the same hardware, resolution, weather, camera and race position. Capture motion as well as stills. Reject gains that obscure the line or introduce visible stutter.
- Keep Medium gameplay, input bindings, saves, EN/DA and the existing handheld choices. Test cold starts, pause and replay. Run the HD and gameplay checks every release.
- Desktop HTML must stay below 250 MiB (262,144,000 bytes). Preserve the 27 Desktop maps. Keep Portable compact. Measure GPU memory and frame times separately from download size.
- Keep generated files out of Git. Use release attachments for large builds only after publication approval.

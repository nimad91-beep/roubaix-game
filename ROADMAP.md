# Roubaix • The road from v30

The aim is cinematic light, convincing materials and a living roadside. Keep the race readable at speed. Local playtest builds now cover v31–35. See PELOTON.md and FACES.md for the implemented scope. The next proposed milestones are v36 and v37.

| Release | What changes on screen | Playtest before moving on |
| --- | --- | --- |
| 31 • Atmosphere | Regional lighting, layered haze, directional shafts and film colour on Desktop Extreme | Compare Arenberg, Paterberg and the Riviera with v30 at identical settings. Check the rider in shade, rain and low sun. |
| 32 • Weather | Broken cloud banks, travelling light across fields, localized spray and drying lines | Ride from a shower into sunlight. Look for sudden exposure changes and reflections sliding on bends. |
| 33 • Surface | Irregular cobble joints, verge transitions, worn road paint, finer stone and brick | Follow a wheel through Arenberg in dry and wet conditions. Watch for tiling, flicker and seams. |
| 34 • Peloton | Fabric weave, helmet and bike materials, natural changes in body posture | Inspect a sprint and a climbing group in replay. Check feet, hands and wheel contact. |
| 35 • Faces | Filtered cyclist and spectator portraits, visor transparency and a close photo zoom | Check frontal and profile views, then follow moving riders and watch the roadside faces. |
| 36 • Race day | Spectator variety, waves of roadside reactions, wind through trees, grass and flags | Revisit Kwaremont three times, then enter the velodrome. Check repetition, clearance and crowd pop-in. |
| 37 • Grand finale | Harmonise all three races, tune level of detail and scale proven effects to lighter presets | Compare frame times and memory on desktop and handheld hardware, verify saves and both offline editions. |

## Guardrails

- Benchmark against v30 on the same hardware, resolution, weather, camera and race position. Capture motion as well as stills. Reject gains that obscure the line or introduce visible stutter.
- Keep Medium gameplay, input bindings, saves, EN/DA and the existing handheld choices. Test cold starts, pause and replay. Run the HD and gameplay checks every release.
- Desktop HTML must stay below 250 MiB (262,144,000 bytes). Preserve the 27 Desktop maps. Keep Portable compact. Measure GPU memory and frame times separately from download size.
- Keep generated files out of Git. Use release attachments for large builds only after publication approval.

# The coastal finale · v23

Open the single offline HTML in a WebGL 2 browser. Each Italian start has its own local checkpoint. Choose that ride in the menu to see Continue. Browser settings and the file location can affect local storage.

| Start | Distance | Suggested test |
|---|---:|---|
| Poggio | 9.3 km | Compare greenhouse terraces with v22. Brake before a bend with B, L2, S or Down when riding without assistance. |
| Cipressa (default) | 27.3 km | Try attacking around the 9% pitch, about 2.3 km before the summit. Look for the painted wall before the village. Compare the gap at the tunnel and at the Poggio. |
| Tre Capi | 54.5 km | Start in Laigueglia. Save energy behind a wheel on exposed headlands. Watch how the wind changes through the towns. Try T or L3 to cycle team orders. |

The full coastal start takes about 72 minutes in simulation. The blue reserve powers sprints and recharges when sprint is released. Use G or R3 for a gel. The longer rides temper the continuous extra effort from holding pedal while assisted. Helpers shelter fast finishers on the exposed SS1. Unrepresented teams chase breaks. The peloton camera temporarily uses a lower view under the tunnel roof.

## Course evidence

[Official 2024 archive](https://www.milanosanremo.it/en/archive_stages/milano-sanremo-2024/) and timetable [page one](https://static2.milanosanremo.it/wp-content/uploads/2024/02/8UYp6q1kV73zh88ERHhn_270224-073205.jpg) and [page two](https://static2.milanosanremo.it/wp-content/uploads/2024/02/ZNJKdEMRVh6hr2UCtUl4_270224-073206.jpg) give these anchors.

| Feature | Race km | Height |
|---|---:|---:|
| Laigueglia | 233.5 | 10 m |
| Capo Mele | 236.4 | 67 m |
| Capo Cervo | 241.3 | 61 m |
| Capo Berta | 249.1 | 130 m |
| San Lorenzo al Mare | 260.7 | 5 m |
| Cipressa | 266.3 | 239 m |
| Aregai | 269.6 | 11 m |
| Poggio | 282.4 | 160 m |
| Via Roma | 288.0 | 5 m |

The [Cipressa chart](https://static2.milanosanremo.it/wp-content/uploads/2024/02/Og2qd3aitY64gflec7Vj_270224-072803.jpg) gives a 5 m start, 234 m gain and 9% maximum. The timetable lists 3 m at the foot. Its rounded 5.6 km distance is used instead of the chart axis of 5.65 km. The [final 27.3 km profile](https://static2.milanosanremo.it/wp-content/uploads/2024/02/A4PRE5st9Iy0hhFB2V0e_280224-095807.jpg) also supports the 5 m foot. For Poggio see POGGIO.md. The game reconstructs intermediate grades, smooths turns and samples the same metre grid for the world and rider physics. Tunnels are stylised. The 142 m gallery at race km 276 uses 4 m scenery sections.

The [2024 Cyclingstage GPX](https://cdn.cyclingstage.com/images/milan-san-remo/2024/route.gpx) supplies bearings and intermediate elevation references. Run `python scripts/coast.py route.gpx` with NumPy and SciPy to regenerate coast-data.js against the checked-in Poggio bearings.

## Art sources

Photo references include [Tourissimo's painted wall](https://www.tourissimo.travel/peloton-italy), [RTBF's Cipressa race photo](https://www.rtbf.be/article/cipressa-et-poggio-en-habituel-enchainement-final-decouvrez-le-parcours-de-milan-sanremo-2025-11520078), [the Capo Berta coastline](https://www.komoot.com/highlight/4321162) and [the Poggio photo gallery](https://climbfinder.com/en/climbs/poggio-di-sanremo). The roadside scenes are illustrative. No press images are embedded. The wall lettering, glass panels, terrain and water are procedural. The four façade designs and Mediterranean tree atlas were generated for this game. The rock and masonry colour and normal maps are WebP encodings of Poly Haven's [Rock Wall 03](https://polyhaven.com/a/rock_wall_03) and [Rustic Stone Wall](https://polyhaven.com/a/rustic_stone_wall), [CC0](https://polyhaven.com/license).

## Reproduce

Use Node 24, esbuild and three@0.160.0. Browser checks use Python Playwright and Chromium.

    node scripts/offline.mjs
    node scripts/routes-test.mjs
    node scripts/coast.mjs
    node scripts/headlands.mjs
    node scripts/turn-test.mjs
    python scripts/candidate.py builds/Roubaix-23-preview.html
    python scripts/finish.py builds/Roubaix-23-preview.html --capi --quick
    python scripts/scenes.py builds/Roubaix-23-preview.html /tmp/coastal cervo inside cape palm welcome ramp roma

The simulation logs race metre, elapsed seconds, place, metres to the leader, energy, sprint reserve, number within 35 m of first and the last position where the detected break ended. These are repeatable 0.2 s simulation steps, with assistance and a sprint over the last 165 m. Pogačar alone holds extra effort up the Cipressa. These are sample tactics, not controlled rankings of the three riders. Scene capture uses a test copy of the bundled renderer with fixed riders and no menu or HUD.

## Sample Tre Capi rides

| Rider | Cipressa summit gap to leader | Poggio summit gap | Within 35 m of leader at 200 m to go | Result |
|---|---:|---:|---:|---:|
| Tadej Pogačar | 0 m | 0 m | 7 | 3rd |
| Mads Pedersen | 243 m | 212 m | 13 | 14th |
| Jasper Philipsen | 4 m | 188 m | 11 | 13th |

These numbers are from scripts/coast.mjs on the v23 simulation, with seed 1.5, dry conditions and the default equipment. All three still had 100% sprint reserve before their final sprint. The detailed output is in the source archive.

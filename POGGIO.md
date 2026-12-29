# Milano–Sanremo 2024 · Poggio to Via Roma

Select Milano–Sanremo · Poggio. Try accelerating as the road kicks up after the easier middle section, roughly 1 km before the summit. Follow the elevation marker and watch the bend warnings. With assistance off, brake with B, L2 or Down before a tight turn. A late entry can cost speed on exit. The safety brake stays active. In rain, the game reduces grip and allows more stopping distance.

## Elevation and alignment

The [2024 organiser archive](https://www.milanosanremo.it/en/archive_stages/milano-sanremo-2024/) has three complementary charts.

* The [timetable](https://static2.milanosanremo.it/wp-content/uploads/2024/02/ZNJKdEMRVh6hr2UCtUl4_270224-073206.jpg) sets chainage at 278.7 km, 282.4 km, 285.7 km and 288 km for the foot, summit, SS1 rejoin and finish. That places the summit 5.6 km out.
* The [climb chart](https://static2.milanosanremo.it/wp-content/uploads/2024/02/wUpcagBWISy03q73hbOu_270224-072805.jpg) gives the foot as 24 m (timetable 22), the junction at 2.05 km as 113 m and the summit as 160 m. The game uses those values, the chart's half-kilometre averages and an 8% maximum. The 136 m is net elevation gain. There is a small dip on the climb.
* The [final kilometres](https://static2.milanosanremo.it/wp-content/uploads/2024/02/hwDxcdEx83iYPj9iQ117_270224-073053.jpg) show the summit at 5.45 km remaining. We keep the timetable distances and match the chart's heights of 128, 80 and 31 m at 5, 4 and 3 km remaining, then 11 m at the rejoin and 5 m at the finish.

Intermediate points, including the precise location and duration of the steep ramp, are estimates. The game interpolates signed gradients over 18 m transitions, solving for the grade that reaches each target height. One game metre is one horizontal metre. The HUD, simulation and world path share this table. The roadside landscape is illustrative.

The [Cyclingstage GPX](https://cdn.cyclingstage.com/images/milan-san-remo/2024/route.gpx) supplies turn directions. Its sampled summit and finish heights are about 164 and 11 m, so the official charts supply elevations. We align the turns at the foot, summit, SS1 and last corner, smooth GPS noise and limit curvature for safe passage. The [entry list](https://www.cyclingstage.com/milan-san-remo-2024/riders-msr-2024/) supplies 175 names. Game bibs, ratings and positions are simulated.

## Reproduce

The generated data is checked in. To regenerate from saved copies of the GPX and entry page, use Python with NumPy and SciPy and run `python scripts/poggio.py route.gpx riders.html` from the repository root.

    npm install --no-save esbuild three@0.160.0
    node scripts/offline.mjs
    node scripts/routes-test.mjs
    node scripts/poggio.mjs
    node scripts/turn-test.mjs
    python scripts/candidate.py builds/Roubaix-22-preview.html
    python scripts/finish.py builds/Roubaix-22-preview.html --poggio

Use Node 24, Python Playwright and /usr/bin/chromium. The metre checks validate implementation consistency and selected chart anchors. The timed races use assistance, continuous pedalling and a sprint over the last 165 m. They do not measure graphics performance.

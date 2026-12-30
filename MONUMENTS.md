# Roubaix v30 · Monuments

Open the Desktop or Portable HTML file in a WebGL 2 browser. Both editions include the scenery and require no asset downloads. Use Desktop Extreme for the full maps, glazing and shadows.

## Where to ride

* **Arenberg challenge** starts before the forest entrance. The gate and railway bridge are separate structures.
* **Carrefour to Roubaix** passes the restaurant at the end of sector four. Continue toward the stadium for the brick terraces. **Velodrome sprint** starts later on the access road. The home straight has extra crowd tiers and a glazed gallery. The brick changing rooms sit beyond the gate.
* **Flanders · final climbs** includes Kwaremont village and the Paterberg. Select **Flanders · Koppenberg** for the sunken lane. The village appears on all three Kwaremont passages in the full race.
* **Milano–Sanremo · Tre Capi** includes the palm promenades. Start at **Cipressa** for the flower terraces. Select **Poggio** for the telephone kiosk, descending villa gardens and the Via Roma finish.

## Photographic studies

These are visual references for original geometry and materials. No reference photos are redistributed. The site layouts, shop signs, dimensions and positions are interpretations based on the existing course and photographs. Some links lead to photo collections. The Koppenberg and nursery images came from search previews without a stable individual page link.

| Study | Detail |
| --- | --- |
| [Arenberg](<https://climbfinder.com/fr/montees/montee-du-secteur-trouee-d-arenberg>) | Dark steel span, narrow guard rails and long tunnel of trees. |
| [L’Arbre](<https://www.larbre.com/fr/>) | Twin gables, ochre brick, pale arch and black fascia. |
| [Gruson](<https://www.escapades-en-hautsdefrance.com/a-la-decouverte-de-gruson/>) | Roof line and chimneys. |
| [Hem](<https://www.hem-immobilier.fr/detail.php?item=305>) | Regional brickwork and pitched roofs, used as inspiration for the run-in. |
| [André-Pétrieux](<https://www.europlan-online.de/stade-v%C3%A9lodrome-andr%C3%A9-p%C3%A9trieux/stadion-99550.html>) | Open oval, covered gallery and light structure. |
| [Parc des Sports](<https://www.nieuwsblad.be/sport/kasseien-van-parijs-roubaix-worden-binnenkort-officieel-beschermd-erfgoed-de-toekomst-is-gegarandeerd-voor-de-volgende-generaties/145343480.html>) | Overall footprint. |
| [Kwaremont village](<https://www.nieuwsblad.be/nieuws/kwaremont/63630475.html>) | Square church tower, tree line and village scale. |
| [Flemish cafés](<https://www.de2pktjes.be/post/authentieke-cafes-in-de-vlaamse-ardennen>) | Terrace furniture and awnings. |
| [Koppenberg](<https://www.gettyimages.com/>) | Getty Images, 2020 Tour of Flanders. Steep banks and a narrow strip of light. |
| [Paterberg](<https://www.cyclingnews.com/features/what-is-the-paterberg-inside-the-final-climb-of-the-tour-of-flanders/>) | Dense rows of supporters and large yellow lion flags. |
| [Alassio](<https://www.citalia.com/holidays/italy/liguria/alassio/>) | Open seaward promenade, dark handrail, warm façades and palms. |
| [Cipressa](<https://www.tourissimo.travel/peloton-italy>) | Road mural at the upper bend. |
| [Flower cultivation](<https://www.gettyimages.com/>) | Getty Images, StevanZZ. Stepped greenhouse roofs in the Sanremo area. |
| [Poggio junction](<https://www.lequipe.fr/Cyclisme-sur-route/Actualites/Milan-san-remo-si-pronto-la-cabine-telephonique-au-sommet-du-poggio-ne-repond-plus/1455058>) | The red and silver phone kiosk. |
| [Poggio sign](<https://climbfinder.com/fr/montees/poggio-di-sanremo>) | White two-line town sign with black lettering. |
| [Descent](<https://escapecollective.com/its-all-downhill-from-here/>) | Layered houses, railings and close trees. |
| [Via Roma](<https://www.bikeraceinfo.com/classics/Milan-San%20Remo/2018-milan-san-remo.html>) | Scale of street frontage around the finish. |
| [Sanremo street](<https://www.sanremonews.it/2024/03/16/leggi-notizia/argomenti/eventi-1/articolo/milano-sanremo-2024-mentre-la-gara-sta-per-entrare-nel-vivo-in-via-roma-anche-nibali-e-larbitro-ma.html>) | Stone trim, tall windows and continuous balconies. |

## Reproducing the checks

Use the dependencies in FESTA.md. Run from the repository root.

```sh
node scripts/offline.mjs
node scripts/offline.mjs --portable
node scripts/hd-test.mjs
node scripts/arena.mjs
node scripts/monuments.mjs
python scripts/startup.py builds/Roubaix-30-Desktop.html --luce --easy
WIDTH=1200 HEIGHT=750 python scripts/scenes.py builds/Roubaix-30-Portable.html /tmp/tour forest30 arbre30 roubaix30 oval30 kware30 kop30 pater30 sea30 flowers30 summit30 villas30 roma30
python scripts/tour.py /tmp/tour /tmp/Monuments.html
```

The geometry checks sample box and plane instances at rider and camera heights. They cannot exclude every possible overlap. The photo tour uses the packaged renderer with a fixed solo rider and the HUD hidden. The Portable handheld preset runs at 83 percent of viewport resolution. This test is for layout and composition, not GPU performance.

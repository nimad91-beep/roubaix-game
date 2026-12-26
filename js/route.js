// Paris-Roubaix 2024 route data
// Total: 259.7 km, 29 sectors, 55.7 km of cobblestones
// Sectors are numbered in reverse: #29 comes first, #1 is last before the velodrome

export const RACE = {
  name: "Paris-Roubaix 2024",
  totalDistance: 259.7, // km
  totalCobbles: 55.7,   // km
  start: "Compiègne",
  finish: "Vélodrome André Pétrieux, Roubaix",
};

// km = distance from start where sector begins
// len = sector length in km
// stars = difficulty 1-5
export const SECTORS = [
  { num: 29, name: "Troisvilles–Inchy",              km: 96.0,  len: 2.2, stars: 3 },
  { num: 28, name: "Viesly–Quiévy",                   km: 102.5, len: 1.8, stars: 3 },
  { num: 27, name: "Quiévy–Saint-Python",             km: 105.1, len: 3.7, stars: 4 },
  { num: 26, name: "Viesly–Briastre",                 km: 111.3, len: 3.0, stars: 3 },
  { num: 25, name: "Vertain–St-Martin-sur-Écaillon",  km: 122.6, len: 2.3, stars: 3 },
  { num: 24, name: "Capelle–Ruesnes",                 km: 129.3, len: 1.7, stars: 3 },
  { num: 23, name: "Artres–Quérénaing",               km: 138.3, len: 1.3, stars: 2 },
  { num: 22, name: "Quérénaing–Maing",                km: 140.1, len: 2.5, stars: 3 },
  { num: 21, name: "Maing–Monchaux-sur-Écaillon",     km: 143.2, len: 1.6, stars: 3 },
  { num: 20, name: "Haveluy–Wallers",                 km: 156.2, len: 2.5, stars: 4 },
  { num: 19, name: "Trouée d'Arenberg",               km: 164.4, len: 2.3, stars: 5 },
  { num: 18, name: "Wallers–Hélesmes",                km: 170.4, len: 1.6, stars: 3 },
  { num: 17, name: "Hornaing–Wandignies",             km: 177.2, len: 3.7, stars: 4 },
  { num: 16, name: "Warling–Brillon",                km: 184.7, len: 2.4, stars: 3 },
  { num: 15, name: "Tilloy–Sars-et-Rosières",         km: 188.2, len: 2.4, stars: 4 },
  { num: 14, name: "Beuvry–Orchies",                  km: 194.5, len: 1.4, stars: 3 },
  { num: 13, name: "Orchies",                         km: 199.5, len: 1.7, stars: 3 },
  { num: 12, name: "Auchy–Bersée",                    km: 205.6, len: 2.7, stars: 4 },
  { num: 11, name: "Mons-en-Pévèle",                  km: 211.1, len: 3.0, stars: 5 },
  { num: 10, name: "Mérignies–Avelin",                km: 217.1, len: 0.7, stars: 2 },
  { num: 9,  name: "Pont-Thibault–Ennevelin",         km: 220.5, len: 1.4, stars: 3 },
  { num: 8,  name: "Templeuve–L'Épinette",            km: 225.9, len: 0.2, stars: 1 },
  { num: 8,  name: "Templeuve–Moulin-de-Vertain",     km: 226.4, len: 0.5, stars: 2 },
  { num: 7,  name: "Cysoing–Bourghelles",             km: 232.8, len: 1.3, stars: 3 },
  { num: 6,  name: "Bourghelles–Wannehain",           km: 235.3, len: 1.1, stars: 3 },
  { num: 5,  name: "Camphin-en-Pévèle",               km: 239.8, len: 1.8, stars: 4 },
  { num: 4,  name: "Carrefour de l'Arbre",            km: 242.5, len: 2.1, stars: 5 },
  { num: 3,  name: "Gruson",                          km: 244.8, len: 1.1, stars: 2 },
  { num: 2,  name: "Willems–Hem",                     km: 251.5, len: 1.4, stars: 2 },
  { num: 1,  name: "Roubaix (velodrome)",             km: 258.3, len: 0.3, stars: 1 },
];

// Game-world scale: compress 259.7 km into a playable road
export const WORLD_SCALE = 20; // 1 game unit = 20 real meters → ~13 km of road

export function kmToWorld(km) {
  return (km / RACE.totalDistance) * (RACE.totalDistance * 1000 / WORLD_SCALE) / 1000 * 1000 / 1000;
}

// Simpler: world position = (km / totalDistance) * totalWorldLength
export const WORLD_LENGTH = 1300; // game units for the full route

export function kmToWorldPos(km) {
  return (km / RACE.totalDistance) * WORLD_LENGTH;
}

export function getSectorAt(km) {
  return SECTORS.find(s => km >= s.km && km <= s.km + s.len) || null;
}

export function getNextSector(km) {
  const upcoming = SECTORS.filter(s => s.km > km).sort((a, b) => a.km - b.km);
  return upcoming[0] || null;
}

// ─── Elevation profile ───
// Simplified Paris-Roubaix 2024 elevation (meters above sea level)
// Key points: Compiègne ~60m, gradual descent, Mons-en-Pévèle climb at km 211,
// Carrefour de l'Arbre slight rise at km 242, Roubaix velodrome ~30m

const ELEVATION_POINTS = [
  { km: 0,    elev: 60 },   // Compiègne start
  { km: 20,   elev: 55 },
  { km: 40,   elev: 50 },
  { km: 60,   elev: 46 },
  { km: 80,   elev: 43 },
  { km: 96,   elev: 41 },   // First cobbles
  { km: 120,  elev: 39 },
  { km: 140,  elev: 37 },
  { km: 160,  elev: 36 },   // Arenberg
  { km: 180,  elev: 35 },
  { km: 200,  elev: 34 },
  { km: 208,  elev: 34 },   // Mons-en-Pévèle climb base
  { km: 211,  elev: 36 },
  { km: 214,  elev: 48 },   // Mons-en-Pévèle summit (+12m over sector)
  { km: 220,  elev: 44 },
  { km: 230,  elev: 41 },
  { km: 240,  elev: 40 },
  { km: 242,  elev: 42 },   // Carrefour de l'Arbre slight rise
  { km: 245,  elev: 41 },
  { km: 250,  elev: 38 },
  { km: 255,  elev: 34 },
  { km: 259.7, elev: 30 },  // Roubaix velodrome
];

export const ELEVATION_SCALE = 0.15; // world units per meter of elevation
const BASE_ELEVATION = 30; // Roubaix velodrome elevation — offset so min = 0

export function elevationAt(km) {
  // Find surrounding points
  for (let i = 0; i < ELEVATION_POINTS.length - 1; i++) {
    const p1 = ELEVATION_POINTS[i];
    const p2 = ELEVATION_POINTS[i + 1];
    if (km >= p1.km && km <= p2.km) {
      const t = (km - p1.km) / (p2.km - p1.km);
      const elev = p1.elev + (p2.elev - p1.elev) * t;
      return (elev - BASE_ELEVATION) * ELEVATION_SCALE;
    }
  }
  return (ELEVATION_POINTS[ELEVATION_POINTS.length - 1].elev - BASE_ELEVATION) * ELEVATION_SCALE;
}

export function gradeAt(km) {
  const delta = 0.5; // km
  const e1 = elevationAt(Math.max(0, km - delta));
  const e2 = elevationAt(Math.min(RACE.totalDistance, km + delta));
  const distWorld = ((Math.min(RACE.totalDistance, km + delta) - Math.max(0, km - delta)) / RACE.totalDistance) * WORLD_LENGTH;
  if (distWorld <= 0) return 0;
  return (e2 - e1) / distWorld; // rise over run
}

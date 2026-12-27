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
  { num: 16, name: "Warlaing–Brillon",                km: 184.7, len: 2.4, stars: 3 },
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
  { num: 1,  name: "Roubaix · Espace Charles Crupelandt",             km: 258.3, len: 0.3, stars: 1 },
];
export const finish=259700, track=finish-800;
for(const s of SECTORS){
 s.start=Math.round(s.km*1000);
 s.end=s.start+Math.round(s.len*1000);
}
export const sector=m=>SECTORS.find(s=>m>=s.start&&m<s.end);
export const next=m=>SECTORS.find(s=>m<s.start);
// A staggered taper on the approach and exit. The old one-sided linear
// taper stepped up by as much as 3.74 m in a single mesh row on exit.
// Use the narrower envelope in short gaps between consecutive sections.
export function roadWidth(features,m){
 let width=7;
 for(const s of features){
  if(s.start-m>=120)break;
  if(m-s.end>=80)continue;
  const u=Math.max(0,(s.start-m)/120,(m-s.end)/80);
  const narrow=4.5-Math.max(0,s.stars-1)*.31;
  width=Math.min(width,narrow+(7-narrow)*u*u*(3-2*u));
 }
 return width;
}
export const width=m=>roadWidth(SECTORS,m);

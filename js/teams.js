// World Tour teams and riders for Paris-Roubaix 2024
// Colors are approximate kit colors for the 3D model

export const TEAMS = [
  {
    id: 'alpecin',
    name: 'Alpecin-Deceuninck',
    color: 0x1a1a1a,      // black
    accent: 0xffd700,     // gold/yellow
    riders: [
      { name: 'Mathieu van der Poel', country: 'NED', punch: 9, endurance: 8, cobbles: 10 },
      { name: 'Jasper Philipsen', country: 'BEL', punch: 10, endurance: 7, cobbles: 8 },
      { name: 'Gianni Vermeersch', country: 'BEL', punch: 7, endurance: 8, cobbles: 9 },
    ],
  },
  {
    id: 'lidl-trek',
    name: 'Lidl-Trek',
    color: 0xcc0000,      // red
    accent: 0x1a1a1a,     // black
    riders: [
      { name: 'Mads Pedersen', country: 'DEN', punch: 9, endurance: 9, cobbles: 9 },
      { name: 'Tim Declercq', country: 'BEL', punch: 6, endurance: 9, cobbles: 9 },
      { name: 'Edward Theuns', country: 'BEL', punch: 7, endurance: 7, cobbles: 7 },
    ],
  },
  {
    id: 'visma',
    name: 'Team Visma | Lease a Bike',
    color: 0xffdd00,      // yellow
    accent: 0x0055aa,     // blue
    riders: [
      { name: 'Dylan van Baarle', country: 'NED', punch: 7, endurance: 9, cobbles: 10 },
      { name: 'Christophe Laporte', country: 'FRA', punch: 8, endurance: 8, cobbles: 8 },
      { name: 'Tiesj Benoot', country: 'BEL', punch: 6, endurance: 8, cobbles: 7 },
    ],
  },
  {
    id: 'ineos',
    name: 'Ineos Grenadiers',
    color: 0xffdd00,      // yellow
    accent: 0x1a1a1a,     // black
    riders: [
      { name: 'Tom Pidcock', country: 'GBR', punch: 8, endurance: 7, cobbles: 7 },
      { name: 'Ben Swift', country: 'GBR', punch: 8, endurance: 8, cobbles: 7 },
      { name: 'Josh Tarling', country: 'GBR', punch: 6, endurance: 9, cobbles: 7 },
    ],
  },
  {
    id: 'soudal',
    name: 'Soudal Quick-Step',
    color: 0xcc0000,      // red
    accent: 0xffdd00,     // yellow
    riders: [
      { name: 'Yves Lampaert', country: 'BEL', punch: 6, endurance: 9, cobbles: 10 },
      { name: 'Kasper Asgreen', country: 'DEN', punch: 5, endurance: 10, cobbles: 9 },
      { name: 'Bert Van Lerberghe', country: 'BEL', punch: 6, endurance: 8, cobbles: 9 },
    ],
  },
  {
    id: 'groupama',
    name: 'Groupama-FDJ',
    color: 0x0055aa,      // blue
    accent: 0xcc0000,     // red
    riders: [
      { name: 'Stefan Küng', country: 'SUI', punch: 8, endurance: 8, cobbles: 8 },
      { name: 'Marc Sarreau', country: 'FRA', punch: 5, endurance: 9, cobbles: 9 },
      { name: 'Laurence Pithie', country: 'NZL', punch: 7, endurance: 7, cobbles: 8 },
    ],
  },
  {
    id: 'uae',
    name: 'UAE Team Emirates',
    color: 0xffffff,      // white
    accent: 0xcc0000,     // red
    riders: [
      { name: 'Nils Politt', country: 'GER', punch: 6, endurance: 9, cobbles: 8 },
      { name: 'Tim Wellens', country: 'BEL', punch: 7, endurance: 8, cobbles: 8 },
      { name: 'Mikkel Bjerg', country: 'DEN', punch: 5, endurance: 9, cobbles: 8 },
    ],
  },
  {
    id: 'bora',
    name: 'Bora-Hansgrohe',
    color: 0x006633,      // green
    accent: 0x1a1a1a,     // black
    riders: [
      { name: 'Jordi Meeus', country: 'BEL', punch: 8, endurance: 7, cobbles: 7 },
      { name: 'Sam Welsford', country: 'AUS', punch: 9, endurance: 6, cobbles: 6 },
      { name: 'Felix Großschartner', country: 'AUT', punch: 5, endurance: 9, cobbles: 7 },
    ],
  },
  {
    id: 'arkea',
    name: 'Arkéa-B&B Hotels',
    color: 0xff6600,      // orange
    accent: 0x1a1a1a,     // black
    riders: [
      { name: 'Luca Mozzato', country: 'ITA', punch: 8, endurance: 7, cobbles: 7 },
      { name: 'Florian Sénéchal', country: 'FRA', punch: 6, endurance: 8, cobbles: 8 },
      { name: 'Jenthe Biermans', country: 'BEL', punch: 5, endurance: 8, cobbles: 8 },
    ],
  },
  {
    id: 'ag2r',
    name: 'Decathlon AG2R La Mondiale',
    color: 0x0055aa,      // blue
    accent: 0xffdd00,     // yellow
    riders: [
      { name: 'Oliver Naesen', country: 'BEL', punch: 5, endurance: 10, cobbles: 9 },
      { name: 'Edvald Boasson Hagen', country: 'NOR', punch: 8, endurance: 8, cobbles: 7 },
      { name: 'Dries de Bondt', country: 'BEL', punch: 6, endurance: 8, cobbles: 8 },
    ],
  },
  {
    id: 'movistar',
    name: 'Movistar Team',
    color: 0x003399,      // dark blue
    accent: 0xffffff,     // white
    riders: [
      { name: 'Iván García Cortina', country: 'ESP', punch: 6, endurance: 8, cobbles: 8 },
      { name: 'Oier Lazkano', country: 'ESP', punch: 7, endurance: 7, cobbles: 7 },
    ],
  },
  {
    id: 'uno-x',
    name: 'Uno-X Mobility',
    color: 0xcc0000,      // red
    accent: 0x1a1a1a,     // black
    riders: [
      { name: 'Alexander Kristoff', country: 'NOR', punch: 9, endurance: 8, cobbles: 7 },
      { name: 'Jonas Abrahamsen', country: 'NOR', punch: 6, endurance: 9, cobbles: 8 },
      { name: 'Rasmus Tiller', country: 'NOR', punch: 5, endurance: 9, cobbles: 8 },
    ],
  },
  {
    id: 'bahrain',
    name: 'Bahrain Victorious',
    color: 0xcc0000,      // red
    accent: 0xffffff,     // white
    riders: [
      { name: 'Fred Wright', country: 'GBR', punch: 7, endurance: 8, cobbles: 8 },
      { name: 'Andrea Pasqualon', country: 'ITA', punch: 6, endurance: 8, cobbles: 8 },
    ],
  },
  {
    id: 'intermarché',
    name: 'Intermarché-Wanty',
    color: 0x0055aa,      // blue
    accent: 0xcc0000,     // red
    riders: [
      { name: 'Biniam Girmay', country: 'ERI', punch: 9, endurance: 7, cobbles: 7 },
      { name: 'Mike Teunissen', country: 'NED', punch: 6, endurance: 8, cobbles: 8 },
      { name: 'Baptiste Planckaert', country: 'BEL', punch: 5, endurance: 8, cobbles: 9 },
    ],
  },
  {
    id: 'astana',
    name: 'Astana Qazaqstan',
    color: 0x00aadd,      // cyan
    accent: 0xffdd00,     // yellow
    riders: [
      { name: 'Cees Bol', country: 'NED', punch: 8, endurance: 7, cobbles: 6 },
      { name: 'Yevgeniy Fedorov', country: 'KAZ', punch: 6, endurance: 8, cobbles: 7 },
      { name: 'Rüdiger Selig', country: 'GER', punch: 5, endurance: 8, cobbles: 8 },
    ],
  },
];

export function getTeam(id) {
  return TEAMS.find(t => t.id === id);
}

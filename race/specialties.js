// Gameplay ratings for the 2024 start lists, not measured rider data.
// Use full names so that a rider keeps the same strengths when their bib,
// team order, spelling or accents change between races.
const key=name=>name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('ø','o').replaceAll('ł','l').replace(/[-’']/g,' ');
const profiles=new Map();
function group(type,climb,punch,kick,stones,stamina,names){
 for(const name of names.split('|'))profiles.set(key(name),{type,climb,punch,kick,stones,stamina});
}

//                   climb, punch, sprint, cobbles, endurance
group('Sprinter',      4,  4, 10,  6,  8,'Tim Merlier|Sam Welsford');
group('Sprinter',      5,  6, 10,  8,  9,'Jonathan Milan');
group('Sprinter',      6,  7, 10,  9,  9,'Jasper Philipsen');
group('Sprinter',      5,  6, 10,  7,  8,'Olav Kooij');
group('Sprinter',      4,  5,  9,  7,  8,'Arnaud Démare|Elia Viviani|Casper van Uden|Juan Sebastian Molano|Jordi Meeus|Milan Fretin|Ethan Vernon|Alvaro Jose Hodeg Chagui');
group('Sprinter',      5,  6,  9,  8,  9,'Alexander Kristoff|Søren Wærenskjold|Danny van Poppel');
group('Sprinter',      6,  8,  9,  8,  9,'Biniam Girmay|Marijn van den Berg');
group('Sprinter',      4,  5,  8,  6,  7,'Alexander Krieger|Alexander Salby|Blake Quick|Cameron Scott|Cees Bol|Daniel McLay|David Dekker|Davide Cimolai|Dusan Rajovic|Emilien Jeanniere|Enrico Zanoncello|Giovanni Lonardi|Gleb Syritsa|Jules Hesters|Lorrenzo Manzin|Marc Sarreau|Niccolò Bonifazio|Pavel Bittner|Rick Zabel|Riley Pickrell|Rüdiger Selig|Sasha Weemaes|Stanislaw Aniolkowski|Szymon Sajnok|Tord Gudmestad');
group('Sprinter',      6,  7,  8,  7,  8,'Amaury Capiot|Andrea Pasqualon|Axel Zingle|Corbin Strong|Edward Theuns|Hugo Hofstetter|Hugo Page|Luca Mozzato|Luke Lamperti|Luka Mezgec|Madis Mihkels|Marius Mayrhofer|Ryan Gibbons|Vincenzo Albanese');

group('Climber',      10, 10,  7,  8, 10,'Tadej Pogačar');
group('Climber',       9,  8,  6,  6,  9,'Isaac del Toro|Jakob Fuglsang|Laurens De Plus|Johannes Staune-Mittet');
group('Climber',       8,  7,  5,  5,  8,'Andrew August|Andrey Amador|Chris Hamilton|Clément Champoussin|Domen Novak|Floris De Tier|Germán Darió Gómez|Giovanni Aleotti|Larry Warbasse|Lars Craps|Lilian Calmejane|Lucas Hamilton|Lukas Nerurkar|Odd Christian Eiking|Quentin Pacher|Sergio Samitier|Simon Geschke|Valerio Conti');

group('Puncheur',      9, 10,  7,  8,  9,'Tom Pidcock|Julian Alaphilippe');
group('Puncheur',      9,  9,  7,  7,  9,'Marc Hirschi|Maxim Van Gils|Benoît Cosnefroy|Dylan Teuns|Jhonatan Narváez');
group('Puncheur',      8,  9,  7,  8,  9,'Tim Wellens|Matej Mohorič|Toms Skujins|Alberto Bettiol|Michał Kwiatkowski|Valentin Madouas');
group('Puncheur',      8,  8,  7,  6,  8,'Alessandro Covi|Alexey Lutsenko|Andrea Vendrame|Christian Scaroni|Diego Ulissi|Georg Zimmermann|Gonzalo Serrano|Krists Neilands|Kevin Vermaerke|Simone Velasco|Simon Clarke|Xandro Meurisse');
group('Puncheur',      7,  8,  8,  7,  8,'Alexander Kamp|Anders Foldager|António Morgado|Axel Laurance|Bastien Tronchon|Davide de Pretto|Fredrik Dversnes|Jenno Berckmoes|Samuele Battistella|Stefano Oldani');

group('Classics',      8, 10,  9, 10, 10,'Mathieu van der Poel');
group('Classics',      8,  9,  9, 10, 10,'Mads Pedersen');
group('Classics',      8,  9,  9,  8,  9,'Michael Matthews');
group('Classics',      8,  9,  7,  9, 10,'Tiesj Benoot');
group('Classics',      7,  8,  8,  9,  9,'Jasper Stuyven|John Degenkolb|Christophe Laporte|Matteo Trentin|Gianni Vermeersch|Laurence Pithie|Ivan Garcia Cortina|Anthony Turgis|Michael Valgren|Florian Sénéchal');
group('Classics',      7,  8,  7, 10, 10,'Dylan van Baarle|Kasper Asgreen|Nils Politt');
group('Classics',      7,  8,  7,  9,  9,'Stefan Küng|Yves Lampaert|Oliver Naesen|Oier Lazkano|Søren Kragh Andersen|Rasmus Tiller|Gianni Moscon|Fred Wright|Ben Turner|Laurenz Rex');
group('Classics',      6,  7,  7,  8,  8,'Adrien Petit|Aimé De Gendt|Alex Kirsch|Alexis Renard|Ben Swift|Bert Van Lerberghe|Casper Pedersen|Cédric Beullens|Connor Swift|Dries De Bondt|Dries van Gestel|Edvald Boasson Hagen|Edward Planckaert|Guillaume Boivin|Jasper De Buyst|Jenthe Biermans|Jonas Abrahamsen|Lewis Askey|Luke Rowe|Marco Haller|Markus Hoelgaard|Mathias Vacek|Mick Van Dijke|Mike Teunissen|Per Strand Hagenes|Per Strand Hagnes|Piet Allegaert|Samuel Watson|Silvan Dillier|Tim Van Dijke|Timo Kielich|Tom Van Asbroeck');

group('Rouleur',       7,  7,  8,  9, 10,'Filippo Ganna');
group('Rouleur',       6,  7,  6,  8, 10,'Joshua Tarling|Mikkel Bjerg|Mikkel Norsgaard Bjerg|Edoardo Affini|Stefan Bissegger|Rémi Cavagna|Victor Campenaerts|Tim Declercq');
group('Rouleur',       6,  6,  6,  7,  9,'Alec Segaert|Alex Edmondson|Benjamin Thomas|Brent Van Moer|Daan Hoole|Gijs Van Hoecke|Josef Cerny|Kamil Gradek|Kelland O’Brien|Luke Durbridge|Mathias Norsgaard|Max Walscheid|Maximilian Richard Walscheid|Michael Hepburn|Miles Scotson|Ryan Mullen|Tobias Ludvigsson|Vegard Stake Laengen');
group('All-rounder',   9,  9,  6,  8, 10,'Matteo Jorgenson');
group('All-rounder',   8,  8,  7,  7,  9,'Magnus Sheffield|Luke Plapp|Matteo Sobrero|Mattia Cattaneo');
// Lead-out riders and supporting riders share the same scale as leaders.
group('Sprinter',      5,  6,  8,  8,  9,'Michael Mørkøv|Jacopo Guarnieri');
group('Sprinter',      5,  6,  8,  7,  8,'Albert Torres|Donavan Grondin|Lionel Taminiaux|Michele Gazzoli|Nikias Arndt|Rory Townsend|Stian Edvardsen-Fredheim|Stian Fredheim');
group('Sprinter',      5,  6,  8,  6,  7,'Dylan Vandenstorme|Lucas Boniface|Sebastian Kolze Changizi|Warre Vangheluwe');
group('Sprinter',      6,  7,  8,  6,  7,'Filippo Magli|Matevz Govekar|Nicolò Buratti');
group('Rouleur',       7,  7,  7,  7,  9,'Nico Denz|Patrick Bevin|Lorenzo Milesi');
group('Rouleur',       6,  6,  5,  7,  9,'Clément Davy|Dmitriy Gruzdev|Filip Maciejuk|Hugo Houle|Joseph Rosskopf|Julien Vermote|Ludovic Robeet|Mathijs Paasschens|Otto Vergaerde|Patrick Gamper|Thibault Guernalec');
group('Rouleur',       6,  6,  6,  6,  8,'Arthur Kluckers|Cyrus Monk|Fran Miholjević|Manlio Moro|Nicolas Debeaumarché|Patrick Eddy|Samuele Zoccarato|Sébastien Grignard|Thomas Gachignard|Tim Naberman|Victor Vercouillie|Yevgeniy Fedorov');
group('Rouleur',       6,  7,  7,  7,  8,'Andrea Pietrobon|Jannik Steimle|Mirco Maestri|Petr Kelemen');
group('Climber',       8,  7,  5,  6,  9,'Alessandro de Marchi|Davide Bais|Mattia Bais');
group('Climber',       8,  6,  5,  5,  7,'Alessio Martinelli|Kyrylo Tsarenko|Martijn Tusveld|Thomas Champion|Vinicius Rangel Costa|Yuhi Todome');
group('Puncheur',      7,  8,  7,  6,  8,'Dion Smith|Fabio Christen|Johan Meens|Jon Barrenetxea|Loic Vliegen|Martin Marcellusi|Sandy Dujardin');
group('Classics',      6,  6,  6,  8,  8,'Amund Grøndahl Jansen|Grøndahl Jansen Amund|Elmar Reinders|Erik Nordsaeter Resell|Erik Resell|Johan Jacobs|Jonas Iversby Hvideberg|Jonas Rutsch|Lukasz Wisniowski|Oscar Riesebeek|Tom Devriendt');
group('Classics',      6,  7,  7,  7,  7,'Baptiste Planckaert|Christophe Noppe|Clément Russo|Damien Touzé|Dries De Pooter|Fabian Lienhard|Jarrad Drizners|Kristian Sbaragli|Niklas Märkl|Rick Pluimers|Sander De Pestel');
group('Classics',      7,  7,  7,  8,  8,'Erik Bystrøm Sven|Sven Erik Bystrøm|Harrison Sweeny|Harry Sweeny|Nils Eekhoff|Olivier Le Gac|Owain Doull|Pierre Gautherat|Riley Sheehan|Tosh Van der Sande');
group('Classics',      5,  6,  6,  7,  7,'Aaron Van Der Beken|Ceriel Desal|Jelle Vermoote|Liam Slock|Luca De Meester|Siebe Deweirdt|Tom Paquot|Ward Vanhoof|Yentl Vandevelde');
group('All-rounder',   7,  7,  6,  7,  9,'Alessandro Tonelli|Frank Van Den Broek|Jacopo Mosca|Pascal Eenkhoorn|Salvatore Puccio');
group('All-rounder',   7,  7,  6,  6,  8,'Davide Gabburo|Diego Pablo Sevilla|Harrison Wood|Jacob Eriksson|Kamil Malecki|Lorenzo Germani|Mathis Le Berre|Romain Combaud|Łukasz Owsian');
group('All-rounder',   6,  7,  7,  6,  7,'Carlos Canal|Davide Baldaccini|Emil Herzog|Jordan Labrosse|Lorenzo Quartucci|Louis Blouwe|Luca Van Boven|Luis-Joe Lührs|William Blume Levy|Yevgeniy Gidich');
group('All-rounder',   7,  6,  6,  6,  7,'Jardi Christiaan van der Lee|Marco Murgano|Nadav Raisberg');
const standard={type:'All-rounder',climb:6,punch:6,kick:6,stones:6,stamina:8};
export const specialty=name=>profiles.get(key(name))??standard;

// Punch dominates the first 500 route metres. Progressively favour sustained
// climbing by 2 km, independent of express mode's compressed race clock.
export function ascentRating(r,sector,metres){
 const weight=sector?.hill?Math.max(0,Math.min(1,(metres-sector.start-500)/1500)):0;
 return r.punch+(r.climb-r.punch)*weight;
}

// Spelets data: råvaror (med pris och smakprofil), kundgrupper, lokalstegen och startläget.
// Ingen DOM här – filen kan läsas av Node-testerna också.

// Smakprofilens fem axlar, i den här ordningen överallt: sött, salt, starkt, fett, fräscht
export const TASTE_AXES = ['sott', 'salt', 'starkt', 'fett', 'frascht'];
export const TASTE_NAME = { sott: 'Sött', salt: 'Salt', starkt: 'Starkt', fett: 'Fett', frascht: 'Fräscht' };

// Råvarorna. cost = kronor per portion hos grossisten. taste = [sött, salt, starkt, fett, fräscht].
// kind: deg | sas | ost | top. Pålägg: färgerna i pizza-art.js (TOPS).
export const INGREDIENTS = [
  { id: 'deg', kind: 'deg', name: 'Deg', cost: 6, taste: [0.4, 0.4, 0, 0.4, 0] },
  { id: 'tomat', kind: 'sas', name: 'Tomatsås', cost: 3, taste: [0.8, 0.6, 0.2, 0, 1.2] },
  { id: 'vit', kind: 'sas', name: 'Vit sås', cost: 4, taste: [0.4, 0.6, 0, 1.4, 0.4] },
  { id: 'bbq', kind: 'sas', name: 'BBQ-sås', cost: 4, taste: [1.6, 0.8, 0.6, 0.4, 0] },
  { id: 'mozzarella', kind: 'ost', name: 'Mozzarella', cost: 8, taste: [0.2, 0.6, 0, 1.2, 0.6] },
  { id: 'cheddar', kind: 'ost', name: 'Cheddar', cost: 7, taste: [0.2, 1.2, 0.2, 1.6, 0] },
  { id: 'skinka', kind: 'top', name: 'Skinka', cost: 7, taste: [0.2, 1.4, 0, 0.8, 0] },
  { id: 'ananas', kind: 'top', name: 'Ananas', cost: 4, taste: [2, 0, 0, 0, 1.2] },
  { id: 'champinjoner', kind: 'top', name: 'Champinjoner', cost: 4, taste: [0, 0.4, 0, 0.2, 0.8] },
  { id: 'kebab', kind: 'top', name: 'Kebab', cost: 10, taste: [0, 1.4, 1.2, 1.8, 0] },
  { id: 'salami', kind: 'top', name: 'Salami', cost: 7, taste: [0, 1.6, 1, 1.4, 0] },
  { id: 'oliver', kind: 'top', name: 'Oliver', cost: 5, taste: [0, 1.6, 0.4, 0.6, 0.6] },
  { id: 'paprika', kind: 'top', name: 'Paprika', cost: 3, taste: [0.6, 0, 0.4, 0, 1.6] },
  { id: 'lok', kind: 'top', name: 'Lök', cost: 2, taste: [0.4, 0.2, 1, 0, 0.8] },
  // Gourmetpålägg (köpet «gourmet», 1.0): finns i designern och hos grossisten först när köpet är gjort
  { id: 'tryffel', kind: 'top', name: 'Tryffel', cost: 14, taste: [0, 0.8, 0, 1.4, 0.6], gourmet: true },
  { id: 'nduja', kind: 'top', name: 'Nduja', cost: 9, taste: [0, 1.2, 2, 1.6, 0], gourmet: true },
  { id: 'rucola', kind: 'top', name: 'Ruccola', cost: 4, taste: [0, 0.2, 0.6, 0, 2], gourmet: true },
  { id: 'fikon', kind: 'top', name: 'Fikon', cost: 8, taste: [1.8, 0, 0, 0.2, 0.8], gourmet: true },
  // Säsongspizzor (köpet «vinter», p6 0.8.2): vinterpålägg, på samma sätt som gourmetpåläggen
  { id: 'julskinka', kind: 'top', name: 'Julskinka', cost: 9, taste: [0.6, 1.4, 0.2, 1, 0], pack: 'vinter' },
  { id: 'saffran', kind: 'top', name: 'Saffran', cost: 12, taste: [0.6, 0.2, 0.4, 0, 0.8], pack: 'vinter' },
  { id: 'lingon', kind: 'top', name: 'Lingon', cost: 5, taste: [1.4, 0, 0, 0, 1.4], pack: 'vinter' },
];
// köpet som låser upp en råvara (null = finns från start). Köpets nyckel i kop.js är samma som paketets namn.
for (const i of INGREDIENTS) i.pack ||= i.gourmet ? 'gourmet' : null;
export const ING = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));
export const SAUCES = ['tomat', 'vit', 'bbq'];          // + null = ingen sås
export const CHEESES = ['mozzarella', 'cheddar'];       // + null = ingen ost
export const TOPPINGS = INGREDIENTS.filter((i) => i.kind === 'top').map((i) => i.id);
export const BASE_TOPS = TOPPINGS.filter((id) => !ING[id].pack);          // de åtta på bänken från start
export const GOURMET_TOPS = TOPPINGS.filter((id) => ING[id].pack === 'gourmet');
export const VINTER_TOPS = TOPPINGS.filter((id) => ING[id].pack === 'vinter');
export const BENCH_TOPS = 8;                             // bänken rymmer åtta sorters pålägg
export const MAX_TOPS = 5;
export const PACK = 10;                                  // grossisten säljer tio portioner i taget

// Kundgrupperna. like = vikter för smakaxlarna (+ gillar, − ogillar), budget = vad de tycker
// en pizza får kosta, share = andelen av gästerna i stadsdelen (0.1: en stadsdel).
export const GROUPS = [
  { id: 'barn', name: 'Barn', like: [1.1, 0, -1.3, 0.5, -0.5], budget: 60, share: 0.2, plain: 0.3 },
  { id: 'studenter', name: 'Studenter', like: [0.1, 0.6, 0.7, 0.8, -0.1], budget: 62, share: 0.34, plain: -0.4 },
  { id: 'familjer', name: 'Familjer', like: [0.4, 0.3, -0.3, 0.3, 0.4], budget: 85, share: 0.26, plain: 0 },
  { id: 'pensionarer', name: 'Pensionärer', like: [-0.1, 0.5, -0.9, -0.4, 0.9], budget: 75, share: 0.2, plain: 0.2 },
];
export const GROUP = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

// Lokalstegen (0.1: steg 1–2). Det som syns i rummet styrs av id:t i room.js.
export const STAGES = [
  // solo: första lokalen i varje pizzeria – där gör du allt själv och kan inte anställa (Carl 2026-12-13)
  { n: 1, id: 'halet', name: 'Hålet i väggen', tables: 2, ovenSlots: 1, rent: 200, menuSlots: 3, oven: 'el', solo: true },
  // patience: extra sekunder gästerna tål att vänta (rutiga dukar och levande ljus – trivsel)
  { n: 2, id: 'kvarter', name: 'Kvarterspizzerian', tables: 4, ovenSlots: 2, rent: 350, menuSlots: 5, oven: 'sten', patience: 6,
    cost: 2000, needHappy: 50 },
  // s2 (0.7.0): Trattorian – fem bord (köket rymmer inte fler), italienska flaggor, och en pizzabagare att anställa
  { n: 3, id: 'trattoria', name: 'Trattorian', tables: 5, ovenSlots: 2, rent: 480, menuSlots: 7, oven: 'sten', patience: 12, kuvert: 20,
    cost: 6000, needHappy: 220, chef: true },
];
// Inredningen (s6, 0.7.4): köps för spelpengar i kvällsmenyn (Lokalen → Inredning). Varje sak ger gästerna 2 s mer
// tålamod och syns på gatan på startskärmen (js/scenes/gata.js).
export const INRED = [
  { id: 'vaxter', name: 'Olivträd', desc: 'Två olivträd i kruka vid luckan.', price: 300, pat: 2 },
  { id: 'lampor', name: 'Lyktor', desc: 'Två lyktor som lyser vid luckan.', price: 400, pat: 2 },
  { id: 'bord', name: 'Bord till', desc: 'Ett bistrobord till på trottoaren.', price: 600, pat: 2 },
  { id: 'skylt', name: 'Neonskylt', desc: 'En neonskylt som syns långt.', price: 800, pat: 2 },
];
export const NEXT_STAGE_TEXT = 'Fler lokaler kommer i en uppdatering';

// UTRUSTNINGEN (0.10.0, balansrundan): femton saker som byggs ut steg för steg för spelpengar, så att det finns något att
// köpa varje kväll och något nytt nästan varje dag. nojda = nöjda gäster totalt innan saken öppnas, lokal = lägsta lokal,
// roll = den anställda som måste finnas. Priset blir UTR_VAXT gånger högre för varje steg men planar ut mot UTR_TAK,
// så att ett steg aldrig kostar mycket mer än en dags vinst. Effekterna räknas i state.js och day.js.
export const UTR_MAX = 10, UTR_VAXT = 1.65, UTR_TAK = 3050;
export const UTR = [
  { id: 'ugn', name: 'Het ugn', desc: 'Gräddar 3 % fortare', pris: 60 },
  { id: 'skor', name: 'Snabba skor', desc: 'Du går 3 % fortare', pris: 80 },
  { id: 'burk', name: 'Dricksburk', desc: '5 % mer dricks', pris: 100, nojda: 20 },
  { id: 'stolar', name: 'Sköna stolar', desc: 'Gästerna väntar 1 s längre', pris: 120, nojda: 60 },
  { id: 'flygblad', name: 'Flygblad', desc: 'Fler gäster hittar hit', pris: 160, nojda: 140 },
  { id: 'moped', name: 'Mopedservice', desc: 'Snabbare körning och 2 kr till', pris: 160, nojda: 210, lokal: 2 },
  { id: 'deg', name: 'Surdeg', desc: 'Gästerna betalar 2 % mer', pris: 220, nojda: 310 },
  { id: 'kaffe', name: 'Kaffemaskin', desc: 'Bordsgäster ger 2 kr till', pris: 220, nojda: 420 },
  { id: 'telefon', name: 'Ny telefon', desc: 'Det ringer oftare', pris: 220, nojda: 530, lokal: 2 },
  { id: 'lask', name: 'Läskkyl', desc: 'Ta med-gäster ger 2 kr till', pris: 220, nojda: 650 },
  { id: 'servkurs', name: 'Servitörskurs', desc: 'Servitören går fortare', pris: 240, nojda: 780, roll: 'servitor' },
  { id: 'glass', name: 'Glassvagn', desc: 'Barn och familjer ger 4 kr till', pris: 260, nojda: 910 },
  { id: 'kasskurs', name: 'Kassakurs', desc: 'Kassören går fortare', pris: 260, nojda: 1100, roll: 'kassor' },
  { id: 'bagkurs', name: 'Bagarkurs', desc: 'Pizzabagaren jobbar fortare', pris: 280, nojda: 1330, roll: 'bagare' },
  { id: 'stamkort', name: 'Stamkort', desc: 'Uppdragen ger 10 % mer', pris: 300, nojda: 1560 },
];
export const FORSTA_DAGEN = 75;          // den allra första dagen är kortare och har halv hyra, så att första köpet kommer snabbt

// Personalen (0.1: servitör). Lön per dag; veckolön = 7 dagar.
// guestsAvg 12 (speltest 2026-12-13, tools/play-test.mjs --skicklig/--kvarter --fart 1): en skicklig ensam bagare
// når 8–9 gäster/dag i Hålet i väggen (en elugn, 2 bord) och 12–13 i Kvarterspizzerian (snitt 12,7 över 3 dagar) när
// stenugnens båda platser används, gästerna tål 6 s mer och sista beställningen är 20 s före stängning. 12 är alltså
// nåbart ensam men kräver att man spelar bra – en milstolpe.
export const HIRE_RULE = { weeks: 2, guestsAvg: 12, days: 3 };
export const DAY_SECONDS = 180;          // serveringen, i sekunder
export const OPEN_H = 11, CLOSE_H = 14;  // klockan på väggen går 11:00 → 14:00

// Startläget
export const START = {
  cash: 800,
  stock: { deg: 16, tomat: 16, vit: 0, bbq: 0, mozzarella: 16, cheddar: 0, skinka: 10, ananas: 6, champinjoner: 0, kebab: 0, salami: 0, oliver: 0, paprika: 0, lok: 0 },
  menu: [
    { name: 'Margherita', sauce: 'tomat', cheese: 'mozzarella', tops: [], price: 45 },
    { name: 'Vesuvio', sauce: 'tomat', cheese: 'mozzarella', tops: ['skinka'], price: 60 },
    { name: 'Hawaii', sauce: 'tomat', cheese: 'mozzarella', tops: ['skinka', 'ananas'], price: 70 },
  ],
};

// Vad en pizza kostar i råvaror
export function costOf(p) {
  let c = ING.deg.cost;
  if (p.sauce) c += ING[p.sauce].cost;
  if (p.cheese) c += ING[p.cheese].cost;
  for (const t of p.tops) c += ING[t].cost;
  return c;
}
export const suggestPrice = (p) => Math.max(20, Math.round(costOf(p) * 2.5 / 5) * 5);
// Receptets nyckel: samma sås, ost och pålägg = samma pizza
export const recipeKey = (p) => `${p.sauce || '-'}|${p.cheese || '-'}|${[...p.tops].sort().join(',')}`;

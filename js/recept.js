// RECEPTBOKEN (s8, 0.7.6): alla kombinationer spelaren har provat (provsmakat eller sparat på menyn), med stjärnorna
// per kundgrupp, och åtta «hemliga» recept att hitta. Ingen DOM här (Node-testerna kan läsa filen).
// Sparfilen: s.recept = { t: { <recipeKey>: { n, sauce, cheese, tops, price, r: {barn, studenter, familjer, pensionarer}, d } }, h: [hemliga id] }
import { recipeKey } from './data.js';
import { ratingsOf } from './taste.js';

// Hemliga recept av råvarorna som finns (pommes finns inte som pålägg, så kioskklassikern blir kebab och lök på vit sås).
// sauce/cheese: undefined = vilken som helst, null = ingen. tops = exakt de påläggen, i valfri ordning.
export const HEMLIGA = [
  { id: 'kebabspecial', name: 'Kebabpizza special', hint: 'Kebab och lök på vit sås.', sauce: 'vit', tops: ['kebab', 'lok'] },
  { id: 'bbqhawaii', name: 'BBQ-Hawaii', hint: 'Hawaii, fast på BBQ-sås.', sauce: 'bbq', tops: ['skinka', 'ananas'] },
  { id: 'marinara', name: 'Marinara', hint: 'Bara tomatsås. Ingen ost!', sauce: 'tomat', cheese: null, tops: [] },
  { id: 'biancafunghi', name: 'Bianca Funghi', hint: 'Svamp och lök på vit sås.', sauce: 'vit', tops: ['champinjoner', 'lok'] },
  { id: 'stagioni', name: 'Quattro Stagioni', hint: 'Skinka, svamp och två till.', tops: ['skinka', 'champinjoner', 'oliver', 'paprika'] },
  { id: 'tradgard', name: 'Trädgården', hint: 'Fyra grönsaker, inget kött.', tops: ['paprika', 'lok', 'champinjoner', 'oliver'] },
  { id: 'studentdrom', name: 'Studentens dröm', hint: 'Tre sorters kött och cheddar.', cheese: 'cheddar', tops: ['kebab', 'salami', 'skinka'] },
  { id: 'tryffel', name: 'Tryffel Bianca', hint: 'Tryffel och svamp på vit sås.', sauce: 'vit', tops: ['tryffel', 'champinjoner'] },
];
export const HEMLIG_BONUS = 100;   // kronor första gången ett hemligt recept hittas
const MAX_PROVADE = 200;

export function hemligFor(p) {
  const key = [...p.tops].sort().join(',');
  return HEMLIGA.find((h) => [...h.tops].sort().join(',') === key
    && (h.sauce === undefined || h.sauce === (p.sauce || null))
    && (h.cheese === undefined || h.cheese === (p.cheese || null))) || null;
}
export const bok = (s) => (s.recept ||= { t: {}, h: [] });

// Skriver in pizzan i boken. Returnerar det hemliga receptet om det hittades nu för första gången (annars null).
// tyst = märk hemliga som hittade utan bonus (menyn som fanns innan receptboken).
export function provad(s, p, { tyst = false } = {}) {
  const b = bok(s), k = recipeKey(p);
  b.t[k] = { n: p.name, sauce: p.sauce || null, cheese: p.cheese || null, tops: [...p.tops], price: p.price, r: ratingsOf(p, p.price), d: s.day };
  const keys = Object.keys(b.t);
  if (keys.length > MAX_PROVADE) {   // de sämsta åker ut först
    const sum = (e) => Object.values(e.r).reduce((a, v) => a + v, 0);
    keys.sort((a, c) => sum(b.t[a]) - sum(b.t[c])).slice(0, keys.length - MAX_PROVADE).forEach((x) => { if (x !== k) delete b.t[x]; });
  }
  const h = hemligFor(p);
  if (!h || b.h.includes(h.id)) return null;
  b.h.push(h.id);
  if (tyst) return null;
  s.cash += HEMLIG_BONUS;
  return h;
}
// Menyn som fanns innan boken kom med (körs när boken eller designern öppnas)
export function fyllFranMenyn(s) {
  const b = bok(s);
  for (const p of s.menu) if (!b.t[recipeKey(p)]) provad(s, p, { tyst: true });
  return b;
}
// Boken sorterad: flest stjärnor totalt först, sedan nyast
export function provadeLista(s) {
  const b = bok(s), sum = (e) => Object.values(e.r).reduce((a, v) => a + v, 0);
  return Object.entries(b.t).map(([k, e]) => ({ k, ...e })).sort((a, c) => sum(c) - sum(a) || c.d - a.d);
}

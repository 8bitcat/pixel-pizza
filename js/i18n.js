// Spelets texter på 15 språk (1.1). Svenskan är nyckeln: t('Svensk text') slår upp översättningen. Engelskan ligger i
// i18n-en.js (EN), övriga språk i js/i18n/<id>.js:
//   export default { t: { 'Svensk text': 'Översättning', … } };   alla nycklar i i18n-en.js, {0} {1} orörda
// Saknas en text visas engelskan. Språket väljs på startskärmen (knappen med jordgloben, sparas per enhet i
// 'pixelpizza.lang'); utan val gäller enhetens språk, annars engelska. Byte av språk laddar om sidan, eftersom
// pixeltexterna cachas i bilder. Kolla språkfilerna: node tools/i18n-sprak.mjs
//   ?lang=de   tvingar ett språk (tester, skärmbilder)
// Samma motor som Cafe Tycoon 1.2 och Burger Tycoon 1.1.
import { EN } from './i18n-en.js';

export const LANGS = [
  ['en', 'English'], ['sv', 'Svenska'], ['de', 'Deutsch'], ['fr', 'Français'], ['es', 'Español'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['nb', 'Norsk'], ['da', 'Dansk'], ['fi', 'Suomi'], ['pl', 'Polski'],
  ['tr', 'Türkçe'], ['id', 'Indonesia'], ['cs', 'Čeština'],
];
const IDS = LANGS.map((l) => l[0]);
const LANG_KEY = 'pixelpizza.lang';
function pick() {
  try { const q = new URLSearchParams(location.search).get('lang'); if (IDS.includes(q)) return q; } catch { /* ingen URL */ }
  try { const s = localStorage.getItem(LANG_KEY); if (IDS.includes(s)) return s; } catch { /* privat läge */ }
  const navs = (typeof navigator !== 'undefined' && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const l of navs) {
    const b = String(l || '').toLowerCase().split('-')[0];
    const id = b === 'no' || b === 'nn' ? 'nb' : b === 'in' ? 'id' : b;
    if (IDS.includes(id)) return id;
  }
  return 'en';
}
export const LANG = typeof location === 'undefined' ? 'en' : pick();
let P = {};
if (LANG !== 'sv' && LANG !== 'en') {
  try { P = (await import(`./i18n/${LANG}.js`)).default || {}; } catch (e) { console.warn('språket saknas:', LANG, e?.message); }
}
const TX = P.t || {};
export function setLang(id) {
  try { localStorage.setItem(LANG_KEY, id); } catch { /* privat läge */ }
  location.reload();
}
export const langName = (id = LANG) => (LANGS.find((l) => l[0] === id) || LANGS[0])[1];

// t('Text {0} och {1}', a, b)
export function t(s, ...vals) {
  let out = LANG === 'sv' ? s : (TX[s] || EN[s] || s);
  if (vals.length) out = out.replace(/\{(\d)\}/g, (_, i) => String(vals[+i] ?? ''));
  return out;
}
// kronor: "45:-" på svenska, "45 kr" på övriga språk
export const kr = (n) => (LANG === 'sv' ? `${Math.round(n)}:-` : `${Math.round(n)} kr`);

// namnförslag från taste.js → text. Namnen och mallarna går genom t(), så att de finns på alla språk.
const PART = { skinka: 'Skinka', ananas: 'Ananas', champinjoner: 'Svamp', kebab: 'Kebab', salami: 'Salami', oliver: 'Oliv', paprika: 'Paprika', lok: 'Lök', tryffel: 'Tryffel', nduja: 'Nduja', rucola: 'Ruccola', fikon: 'Fikon' };
const NAMN = { n_bbq: 'BBQ-pizza', n_cheddar: 'Cheddarpizza', n_allt: 'Allt i allo', n_vild: 'Vilda västern', n_special: 'Husets special', n_favorit: 'Kvartersfavorit', n_nonnas: 'Nonnas pizza' };
const MALL = { n_bagarens: 'Bagarens {0}', n_hålets: 'Hålets {0}', n_heta: 'Heta {0}' };
export function ideaText(id) {
  const [k, arg] = id.split(':');
  if (NAMN[k]) return t(NAMN[k]);
  if (MALL[k] && PART[arg]) return t(MALL[k], LANG === 'sv' ? PART[arg].toLowerCase() : t(PART[arg]));
  return id;
}

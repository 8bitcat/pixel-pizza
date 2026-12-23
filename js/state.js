// Sparfilen och spelets ekonomi: kassa, lager, meny, historik, personal, lokalsteg.
// Sparas i localStorage under 'pixelpizza.save' med ett versionsfält (v) så att äldre
// sparfiler kan uppgraderas i migrate().
import { FIRST_NAMES } from './folk/index.js';
import { START, STAGES, HIRE_RULE, ING, INGREDIENTS, PACK, BASE_TOPS, BENCH_TOPS, INRED, UTR, UTR_MAX, UTR_VAXT, UTR_TAK, DAY_SECONDS, FORSTA_DAGEN, costOf, recipeKey } from './data.js';
import { owns } from './kop.js';

export const SAVE_KEY = 'pixelpizza.save';
export const SAVE_V = 1;

export function seedRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let uid = 1;
const newId = () => 'p' + Date.now().toString(36) + (uid++);

export function newGame() {
  return {
    v: SAVE_V,
    day: 1,
    guideDone: false,
    extraSlots: 0,                             // menyplatser köpta för spelpengar (0.2.2)                          // guiden första dagen (0.2.1)
    guide: null,                               // pilarna: null = på de tre första dagarna, sedan Guide-knappen
    phase: 'day',                 // 'day' = nästa dag väntar, 'evening' = kvällsmenyn efter en dag
    cash: START.cash,
    stage: 1,
    stock: Object.fromEntries(INGREDIENTS.map((i) => [i.id, START.stock[i.id] || 0])),
    menu: START.menu.map((p) => ({ ...p, tops: [...p.tops], id: newId() })),
    happyTotal: 0,
    guestsTotal: 0,
    history: [],                  // en rad per spelad dag
    last: null,                   // senaste dagens resultat (visas i kvällsmenyn)
    staff: [],                    // anställda
    utr: {},                      // utrustningens steg { ugn: 3, … } (0.10.0)
    skuld: 0,                     // råvaror på krita hos grossisten (0.10.0)
    fiveStarDays: 0,              // antal 5-stjärniga dagar (första ger betygsfrågan)
    seed: (Math.random() * 0x7fffffff) | 0,
    created: Date.now(),
  };
}

const LON_NY = 0.65;
// Uppgradera en äldre sparfil till nuvarande version (v1 är första; fler steg läggs till här)
export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if (!s.v) s.v = 1;
  // 0.10.0: sparfiler från tiden före utrustningen. Lönerna sänktes, så de som redan är anställda får också den nya
  // lönen, och en kassa på minus (gick att fastna i, i Trattorian) börjar om från noll. Inget annat ändras.
  if (!s.utr) {
    for (const e of s.staff || []) e.wage = Math.round(e.wage * LON_NY / 5) * 5;
    if (s.cash < 0) s.cash = 0;
  }
  const base = newGame();
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  for (const i of INGREDIENTS) if (typeof s.stock[i.id] !== 'number') s.stock[i.id] = 0;
  s.v = SAVE_V;
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch { return null; }
}
export function save(s) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); return true; } catch { return false; }
}
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch { /* inget att göra */ } }

export const stageOf = (s) => STAGES[Math.min(STAGES.length, s.stage) - 1];
export const nextStage = (s) => STAGES[s.stage] || null;
// köpet «Fler menyplatser»: +2 i varje lokal
export const MENU_MAX = 12;
// menyplatser köpta för spelpengar (Carl 13 dec: «upp till 12 platser … de första två köper man för 2500 kr styck»);
// sedan 5 000 kr styck (en trappa +2 500 per plats blev 92 500 kr för alla nio – för brant)
// 0.10.0: 800 kr för den första och 400 kr mer för varje, aldrig dyrare än förut
export const slotPrice = (s) => 800 + 400 * (s.extraSlots || 0);
export const menuSlots = (s) => Math.min(MENU_MAX, stageOf(s).menuSlots + (owns('menu') ? 2 : 0) + (s.extraSlots || 0));
export const canBuySlot = (s) => menuSlots(s) < MENU_MAX;
export function buySlot(s) {
  if (!canBuySlot(s) || s.cash < slotPrice(s)) return false;
  s.cash -= slotPrice(s); s.extraSlots = (s.extraSlots || 0) + 1;
  return true;
}
export const MENU_BONUS = 2;

// ---------- utrustningen (0.10.0) ----------
export const utrNiva = (s, id) => s?.utr?.[id] || 0;
// null = öppen, annars vad som saknas: { nojda } | { lokal } | { roll }
export function utrLast(s, u) {
  if (utrNiva(s, u.id)) return null;
  if (u.lokal && s.stage < u.lokal) return { lokal: u.lokal };
  if (u.nojda && s.happyTotal < u.nojda) return { nojda: u.nojda };
  if (u.roll && !s.staff.some((e) => e.role === u.roll)) return { roll: u.roll };
  return null;
}
export const utrPris = (s, u) => { const p = u.pris * UTR_VAXT ** utrNiva(s, u.id); return Math.round(p / (1 + p / UTR_TAK) / 10) * 10; };
export const utrFull = (s, u) => utrNiva(s, u.id) >= UTR_MAX;
export const utrSumma = (s) => UTR.reduce((a, u) => a + utrNiva(s, u.id), 0);
export const UTR_ALLA = UTR.length * UTR_MAX;
// det billigaste steget som går att köpa nu (förslaget på kvällstavlan), eller null när allt är utbyggt
export const utrForslag = (s) => UTR.filter((u) => !utrFull(s, u) && !utrLast(s, u)).sort((a, b) => utrPris(s, a) - utrPris(s, b))[0] || null;
export function kopUtr(s, id) {
  const u = UTR.find((x) => x.id === id);
  if (!u || utrFull(s, u) || utrLast(s, u) || s.cash < utrPris(s, u)) return false;
  s.cash -= utrPris(s, u); (s.utr ||= {})[id] = utrNiva(s, id) + 1;
  return true;
}
// det som öppnats sedan spelaren såg tavlan sist (första gången för en gammal sparfil: inget ropas ut)
export function utrNytt(s) {
  const oppna = UTR.filter((u) => !utrLast(s, u)).map((u) => u.id), nya = s.utrSett ? oppna.filter((id) => !s.utrSett.includes(id)) : [];
  if (!s.utrSett || nya.length) s.utrSett = [...new Set([...(s.utrSett || []), ...oppna])];
  return nya.map((id) => UTR.find((u) => u.id === id));
}
// Dörrens takt: större lokal, mer personal och flygblad ger tätare mellan gästerna (tal under 1 = tätare)
export const dorrTakt = (s) => [1, 0.82, 0.76][Math.min(3, s.stage) - 1] * (1 - 0.04 * s.staff.length) * (1 - 0.015 * utrNiva(s, 'flygblad'));
// Det gästen betalar utöver menypriset: surdeg i procent, kaffe och kuvertavgift vid bord, läsk till Ta med, glass till barnen
export const notan = (s, pris, { take = false, group = '' } = {}) => Math.round(pris * (1 + 0.02 * utrNiva(s, 'deg')))
  + (take ? 2 * utrNiva(s, 'lask') : 2 * utrNiva(s, 'kaffe') + (stageOf(s).kuvert || 0)) + (group === 'barn' || group === 'familjer' ? 4 * utrNiva(s, 'glass') : 0);
export const dricks = (s, tip) => Math.round(tip * (1 + 0.05 * utrNiva(s, 'burk')));
export const dagLangd = (s) => (s.day === 1 ? FORSTA_DAGEN : DAY_SECONDS);

// ---------- grossisten ----------
export const packPrice = (id) => ING[id].cost * PACK;
export function buy(s, id, packs = 1) {
  const price = packPrice(id) * packs;
  if (s.cash < price) return false;
  s.cash -= price;
  s.stock[id] = (s.stock[id] || 0) + PACK * packs;
  return true;
}
// RÅVAROR PÅ KRITA (0.10.0): den som köpt en lokal för sina sista kronor kunde stå utan både råvaror och pengar, och kassan
// sjönk för alltid. Räcker varken lagret eller kassan till en dags bak lämnar grossisten råvaror till hela
// menyn. Det dras av senare, högst halva dagens vinst åt gången (endDay). → kronor på krita, 0 = behövs inte
export function paKrita(s) {
  const behov = (p) => ['deg', p.sauce, p.cheese, ...p.tops].filter(Boolean);
  if (Math.max(0, ...s.menu.map((p) => Math.min(...behov(p).map((id) => s.stock[id] || 0)))) >= 6) return 0;
  const p = [...s.menu].sort((a, b) => costOf(a) - costOf(b))[0], ids = p ? behov(p) : [];
  if (!p || s.cash >= ids.reduce((a, id) => a + ((s.stock[id] || 0) < PACK ? packPrice(id) : 0), 0)) return 0;
  let kr = 0;   // hela menyn, så att dagen ger mer än hyran och lönerna
  for (const id of menuIngredients(s)) { const mal = ['deg', 'tomat', 'mozzarella'].includes(id) ? 20 : 10; while ((s.stock[id] || 0) < mal) { s.stock[id] = (s.stock[id] || 0) + PACK; kr += packPrice(id); } }
  s.skuld = (s.skuld || 0) + kr;
  return kr;
}
// Råvarorna som menyn använder (deg alltid)
export function menuIngredients(s) {
  const set = new Set(['deg']);
  for (const p of s.menu) { if (p.sauce) set.add(p.sauce); if (p.cheese) set.add(p.cheese); p.tops.forEach((t) => set.add(t)); }
  return set;
}
// Fyll på allt menyn behöver till minst `goal` portioner – så långt kassan räcker
export function restockAll(s, goal = 20) {
  let spent = 0;
  for (const id of menuIngredients(s)) {
    while ((s.stock[id] || 0) < goal && s.cash >= packPrice(id)) { spent += packPrice(id); buy(s, id); }
  }
  return spent;
}
export const canBake = (stock, p) => stock.deg > 0 && (!p.sauce || stock[p.sauce] > 0) && (!p.cheese || stock[p.cheese] > 0) && p.tops.every((t) => stock[t] > 0);

// ---------- menyn ----------
export function setMenuPizza(s, slot, p) {
  const key = recipeKey(p);
  const dup = s.menu.findIndex((q, i) => i !== slot && recipeKey(q) === key);
  if (dup >= 0) return 'dup';
  // bänken rymmer åtta sorters pålägg (gourmetköpet ger fler att välja på, inte fler backar)
  const tops = new Set(p.tops);
  s.menu.forEach((q, i) => { if (i !== slot) q.tops.forEach((t) => tops.add(t)); });
  if (tops.size > BENCH_TOPS) return 'bench';
  const entry = { id: s.menu[slot]?.id || newId(), name: p.name, sauce: p.sauce, cheese: p.cheese, tops: [...p.tops], price: p.price };
  if (slot >= s.menu.length) s.menu.push(entry); else s.menu[slot] = entry;
  return 'ok';
}
// Påläggen på bänken i dag: de åtta vanliga på sina vanliga platser. Använder menyn gourmetpålägg tar de
// platsen för vanliga pålägg som menyn inte använder (bakifrån), så att backarna står där de brukar.
export function benchTops(s) {
  const used = new Set(s.menu.flatMap((p) => p.tops));
  const out = BASE_TOPS.slice(0, BENCH_TOPS);
  for (const t of used) {
    if (out.includes(t)) continue;
    for (let i = out.length - 1; i >= 0; i--) if (!used.has(out[i]) && !ING[out[i]].pack) { out[i] = t; break; }
  }
  return out;
}
export function removeMenuPizza(s, slot) { if (s.menu.length > 1) s.menu.splice(slot, 1); }
export const marginOf = (p) => p.price - costOf(p);

// ---------- dagen ----------
// Bokför en spelad dag: res = { guests, happy, left, revenue, tips, used (kr), stock }
export function endDay(s, res) {
  const st = stageOf(s);
  const wages = s.staff.reduce((a, e) => a + e.wage, 0);
  const row = {
    day: s.day, stage: s.stage, guests: res.guests, happy: res.happy, left: res.left, wrong: res.wrong || 0, closed: res.closed || 0,
    revenue: res.revenue, tips: res.tips, used: res.used, rent: s.day === 1 ? st.rent / 2 : st.rent, wages,
  };
  row.profit = row.revenue + row.tips - row.used - row.rent - row.wages;
  row.stars = dayStars(row);
  if (row.stars === 5) s.fiveStarDays = (s.fiveStarDays || 0) + 1;
  s.stock = { ...res.stock };
  s.cash = Math.max(0, s.cash + row.revenue + row.tips - row.rent - row.wages);   // hyresvärden väntar hellre än att kassan går minus
  if (s.skuld > 0 && row.profit > 0) { row.betalt = Math.min(s.skuld, Math.ceil(row.profit / 2), Math.round(s.cash)); s.skuld -= row.betalt; s.cash -= row.betalt; }
  s.happyTotal += res.happy;
  s.guestsTotal += res.guests;
  s.history.push(row);
  if (s.history.length > 60) s.history.shift();
  s.last = row;
  s.day += 1;
  s.phase = 'evening';
  return row;
}

// Dagens betyg (1–5 stjärnor): andelen nöjda av alla som kom in och ville ha mat (fel pizza och gäster som
// gick hem drar ner; gäster som satt kvar vid stängning räknas inte). 5 stjärnor kräver minst 6 gäster.
export function dayStars(r) {
  const all = r.guests + r.left + (r.wrong || 0);
  if (!all) return 1;
  const q = r.happy / all;
  if (q >= 0.9 && r.guests >= 6) return 5;
  return q >= 0.75 ? 4 : q >= 0.55 ? 3 : q >= 0.35 ? 2 : 1;
}

// ---------- lokalsteget ----------
export function stageReady(s) {
  const nx = nextStage(s);
  if (!nx) return null;
  return { stage: nx, cashOk: s.cash >= nx.cost, happyOk: s.happyTotal >= nx.needHappy };
}
export function upgradeStage(s) {
  const r = stageReady(s);
  if (!r || !r.cashOk || !r.happyOk) return false;
  s.cash -= r.stage.cost;
  s.stage = r.stage.n;
  return true;
}

// ---------- personalen ----------
// Tre sökande ur sparfilens frö (samma kort tills någon anställs). look = frö till makeLook.
export function applicants(s) {
  const rng = seedRng(s.seed + 977 * (s.staff.length + 1));
  const out = [];
  for (let i = 0; i < 3; i++) {
    const speed = 1 + Math.floor(rng() * 5), friendly = 1 + Math.floor(rng() * 5);
    const wage = Math.round((90 + 14 * (speed + friendly) + rng() * 20) * LON_NY / 5) * 5;   // 0.10.0: lägre löner, så att en anställd lönar sig
    // tre olika namn (förr kunde två kort heta Kalle, 12-13)
    let nameIx = Math.floor(rng() * 1e6);
    for (let k = 0; k < 20 && out.some((o) => o.nameIx % FIRST_NAMES.length === nameIx % FIRST_NAMES.length); k++) nameIx = Math.floor(rng() * 1e6);
    out.push({ id: 'a' + i, role: nextRole(s) || 'servitor', nameIx, lookSeed: Math.floor(rng() * 0x7fffffff), speed, friendly, wage });
  }
  return out;
}
// inredningen (s6): s.inred = [id …]
export const hasInred = (s, id) => (s.inred || []).includes(id);
export const inredPatience = (s) => INRED.reduce((a, x) => a + (hasInred(s, x.id) ? x.pat : 0), 0);
export function buyInred(s, id) {
  const x = INRED.find((i) => i.id === id);
  if (!x || hasInred(s, id) || s.cash < x.price) return false;
  s.cash -= x.price; s.inred = [...(s.inred || []), id];
  return true;
}
export const weekWage = (wage) => wage * 7;
// vem man kan anställa härnäst: först en servitör, sedan en kassör för Ta med-kön (s7, 0.7.5) och i Trattorian
// en pizzabagare (s2, 0.7.0)
export function nextRole(s) {
  const has = (r) => s.staff.some((e) => e.role === r);
  if (!has('servitor')) return 'servitor';
  if (!has('kassor')) return 'kassor';
  if (stageOf(s).chef && !has('bagare')) return 'bagare';
  return null;
}
export const roleAvg = (role) => (role === 'bagare' ? 16 : role === 'kassor' ? 14 : HIRE_RULE.guestsAvg);
// Första lokalen i varje pizzeria (Hålet i väggen) är alltid solo: där kan man inte anställa alls.
export const hireLocked = (s) => !!stageOf(s).solo;
export const hireUnlockStage = (s) => STAGES.find((st) => st.n > s.stage && !st.solo) || null;
// Anställ-knappens två mätare: kassa mot 2 veckolöner (billigaste sökande) och snittet gäster.
// Gäller först i en lokal där man får anställa (locked = solo-lokal, mätarna visas inte då).
export function hireMeters(s) {
  const locked = hireLocked(s);
  const apps = applicants(s);
  const minWage = Math.min(...apps.map((a) => a.wage));
  const needCash = HIRE_RULE.weeks * weekWage(minWage);
  const recent = s.history.slice(-HIRE_RULE.days);
  const avg = recent.reduce((a, r) => a + r.guests, 0) / HIRE_RULE.days;
  const role = nextRole(s), needAvg = roleAvg(role);
  return {
    role,
    cash: s.cash, needCash, cashOk: s.cash >= needCash,
    avg, needAvg, avgOk: avg >= needAvg,
    locked,
    open: !locked && s.cash >= needCash && avg >= needAvg,
    full: !role,
  };
}
export function hire(s, a) {
  const m = hireMeters(s);
  if (!m.open || m.full) return false;
  if (s.cash < HIRE_RULE.weeks * weekWage(a.wage)) return false;
  s.staff.push({ ...a, id: newId(), hiredDay: s.day });
  return true;
}

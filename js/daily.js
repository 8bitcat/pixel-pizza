// DAGENS GÅVA OCH DAGLIGA UPPDRAG (0.6.0, rapporten m24/s1: «ett skäl att komma tillbaka i morgon»).
// - Gåvan: en gång per kalenderdag, i en svit på sju dagar som växer (100 … 750 kr, mer i större lokaler).
//   En missad dag gör ingenting: sviten fortsätter där den var (0.10.0). s.gift = { last: 'YYYY-MM-DD', n: antal hämtade i sviten }.
// - Uppdragen: tre små uppdrag per kalenderdag («Servera 4 Hawaii», «En dag utan att någon går hem» …).
//   Belöningen hamnar i kassan direkt när uppdraget blir klart. s.daily = { date, q: [{ id, need, have, wish, reward, done }] }.
// Allt gäller bara den egna pizzerian från dag 2 (inte guidedagen, besök eller demo).
import { t, kr } from './i18n.js';
import { utrNiva } from './state.js';

const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// window.__ppToday: testerna kan låtsas att det är en annan dag
export const today = () => window.__ppToday || key(new Date());
const factor = (s) => 1 + 0.5 * ((s.stage || 1) - 1);
const r10 = (v) => Math.round(v / 10) * 10;

export const GIFTS = [100, 150, 200, 250, 300, 400, 750];
export const giftAmount = (s, i) => r10(GIFTS[i % 7] * factor(s));
export const dailyOn = (s) => !!s && s.day >= 2;

// { ready, idx (0–6, dagen i sviten som hämtas nu eller hämtades i dag), n }
export function giftState(s) {
  const g = s.gift || {}, d = today();
  if (g.last === d) return { ready: false, idx: (g.n - 1) % 7, n: g.n };
  const n = g.last ? (g.n || 0) + 1 : 1;
  return { ready: true, idx: (n - 1) % 7, n };
}
export function claimGift(s) {
  const st = giftState(s);
  if (!st.ready || !dailyOn(s)) return 0;
  const amt = giftAmount(s, st.idx);
  s.gift = { last: today(), n: st.n };
  s.cash += amt;
  return amt;
}

// ---------- uppdragen ----------
const KINDS = {
  serve: { reward: 120, make: (s) => { const m = s.menu[(Math.random() * s.menu.length) | 0]; return { wish: m?.name || 'Margherita', need: 3 + ((Math.random() * 3) | 0) }; } },
  happy: { reward: 150, make: (s) => ({ need: 8 + 2 * (s.stage || 1) + ((Math.random() * 4) | 0) }) },
  tips: { reward: 120, make: (s) => ({ need: r10(40 * factor(s) + Math.random() * 30) }) },
  noleave: { reward: 200, make: () => ({ need: 1 }) },
  stars: { reward: 200, make: () => ({ need: 1 }) },
  profit: { reward: 200, make: (s) => { const p = (s.history || []).slice(-5).map((r) => r.profit).filter((v) => v > 0); const avg = p.length ? p.reduce((a, b) => a + b, 0) / p.length : 150; return { need: Math.max(100, Math.round(avg * 1.1 / 50) * 50) }; } },
};
export function questText(q) {
  if (q.id === 'serve') return t('Servera {0} {1}', q.need, q.wish);
  if (q.id === 'happy') return t('{0} nöjda gäster', q.need);
  if (q.id === 'tips') return t('Få {0} i dricks', kr(q.need));
  if (q.id === 'noleave') return t('En dag utan att någon går hem');
  if (q.id === 'stars') return t('Minst 4 stjärnor på en dag');
  return t('Tjäna {0} på en dag', kr(q.need));
}
// dagens tre uppdrag (nya varje kalenderdag): alltid ett «Servera», sedan två till av olika slag
export function ensureDaily(s) {
  if (!dailyOn(s)) return null;
  if (s.daily?.date === today()) return s.daily;
  const rest = ['happy', 'tips', 'noleave', 'stars', 'profit'].sort(() => Math.random() - 0.5).slice(0, 2);
  s.daily = { date: today(), q: ['serve', ...rest].map((id) => ({ id, have: 0, done: false, reward: r10(KINDS[id].reward * factor(s)), ...KINDS[id].make(s) })) };
  return s.daily;
}
// belöningen med stamkortet inräknat (utrustningen, 0.10.0)
export const questReward = (s, q) => (q.done ? q.reward : r10(q.reward * (1 + 0.1 * utrNiva(s, 'stamkort'))));
function bump(s, q, have) {
  if (q.done) return null;
  q.have = Math.min(q.need, have);
  if (q.have < q.need) return null;
  q.reward = questReward(s, q); q.done = true; s.cash += q.reward;
  return q;
}
// en pizza serverad (rätt sort): räkna «Servera», nöjda gäster och dricks. Returnerar uppdragen som blev klara.
export function questServe(s, wishName, happy, tip) {
  const d = ensureDaily(s);
  if (!d) return [];
  const out = [];
  for (const q of d.q) {
    let r = null;
    // pizzan i uppdraget har tagits bort från menyn: uppdraget byter till den första på menyn
    if (q.id === 'serve' && !q.done && s.menu.length && !s.menu.some((p) => p.name === q.wish)) q.wish = s.menu[0].name;
    if (q.id === 'serve' && q.wish === wishName) r = bump(s, q, q.have + 1);
    else if (q.id === 'happy' && happy) r = bump(s, q, q.have + 1);
    else if (q.id === 'tips' && tip > 0) r = bump(s, q, q.have + tip);
    if (r) out.push(r);
  }
  return out;
}
// dagen är slut: uppdragen som gäller en hel dag
export function questDayEnd(s, row) {
  const d = ensureDaily(s);
  if (!d) return [];
  const out = [];
  for (const q of d.q) {
    let r = null;
    if (q.id === 'noleave' && row.left === 0 && row.guests >= 4) r = bump(s, q, 1);
    else if (q.id === 'stars' && row.stars >= 4) r = bump(s, q, 1);
    else if (q.id === 'profit') { if (row.profit > q.have) r = bump(s, q, Math.max(q.have, row.profit)); }
    if (r) out.push(r);
  }
  return out;
}
// något att hämta eller se på startskärmen (den röda pricken)
export const dailyNews = (s) => dailyOn(s) && giftState(s).ready;

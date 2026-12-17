// DAGEN: serveringen (~3 min). Du bakar själv – deg → sås → ost → pålägg → ugnen → tallrik eller
// kartong → rätt kund. Kunderna beställer från din meny (bubblan visar receptet), betalar menypriset
// och ger dricks för snabb och perfekt service. Råvarorna tas från lagret.
// Baksteget är Pixelcitys pizzeria (D:\GamesProjects\snabbfilen\js\jobs\jobb-pizzeria.js) utan
// kompisläget: samma stationer, bubblor, tålamod, ugnstimer och soptunna – utbyggt med menyn,
// lagret, elugnens ojämna värme, betalning/dricks och servitören.
import { drawPerson, makeLook, FIRST_NAMES } from '../core/people.js';
import { SMALL, BIG, ctxText, textW, css, hash } from '../core/floor-pix.js';
import { createWalker, makePops, WALK_SEQ } from '../walker.js';
import { pizzaSprite, spadeSprite, plateSprite, boxSprite, tablePlate, ICON, perfect, stageOf, bubble, bubbleSide, TOPS, TOP_IX, T_OK, T_BURN } from '../pizza-art.js';
import {
  FW, FH, WALL_B, OV, EL, EL_GLASS, PASS, ISL, WS, STAND_Y, BINS, BENCH_FIELDS, AISLE_Y, TABLES_ALL, TAKE, SIGN, TUBES, MENU,
  paintRoom, paintBench, setBench, paintTable, paintChair, paintDecor, ovenGlow, archTop, menuLayout, signW,
} from '../room.js';
import { ING, GROUPS, DAY_SECONDS, OPEN_H, CLOSE_H, MAX_TOPS, recipeKey } from '../data.js';
import { stageOf as stageInfo, endDay, seedRng, benchTops, inredPatience } from '../state.js';
import { questServe, questDayEnd } from '../daily.js';
import { starsFor } from '../taste.js';
import { owns } from '../kop.js';
import { drawHud } from '../hud.js';
import { play as playRaw, loop, music, crowdLevel, isMuted, setMuted, isSorl, setSorl } from '../sound.js';
import { t, kr } from '../i18n.js';
import { DEMO_KOD } from '../config.js';
import { ui, txt, btn, dim, chalkboard, wrap, fit, ICONS, GOLD, CHALK, CHALK_DIM, BIG as UBIG } from '../ui.js';

// pratbubblan (0.5.2, rapporten u3 + m9): «1 MARGHERITA» och «Äter här»/«Ta med» i text med tallrik eller kartong
// (förut en bild av pizzan och en siffra). Lika hög som förut, så att den inte täcker menytavlan. Bredden följer
// namnet (högst BUBBLE_W med ramen); BUBBLE_W används också för gångytan som bubblorna vid sidan tar.
const BUBBLE_W = 50, BUBBLE_H = 21, SIDE_BUBBLE_Y = 28, BUB_IH = 19;
const LAST_ORDER = 20;   // sekunder före stängning då dörren slutar släppa in nya gäster
const OVERTIME = 40;     // m17 (0.5.12): så länge de som redan beställt får vänta på sin pizza efter 14:00
const WHY = { wrong: 'Fel pizza!', burnt: 'Bränd! Halva priset', pale: 'Blek! Halva priset' };

export const BAKER_LOOK = (() => {
  const L = makeLook(seedRng(4242));
  return { ...L, kid: false, top: 'chef', shirt: '#f4f1ea', accent: '#c9323a', hat: 'chef', cap: '#f4f1ea', glasses: false, bag: null, phones: false, beard: false, build: 5, pants: '#2b2b30', shoes: '#1c1c1c' };
})();
export function waiterLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'shirt', shirt: '#f4f1ea', accent: '#2f3440', hat: null, bag: null, phones: false, apron: true, pants: '#2b2b30' };
}
export function kassorLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'vest', shirt: '#f4f1ea', accent: '#c9323a', hat: null, bag: null, phones: false, pants: '#2b2b30' };
}
export function bagareLook(seed) {
  const L = makeLook(seedRng(seed));
  return { ...L, kid: false, top: 'chef', shirt: '#f4f1ea', accent: '#2f8f46', hat: 'chef', cap: '#f4f1ea', bag: null, phones: false, pants: '#2b2b30', shoes: '#1c1c1c' };
}
export const nameOf = (ix) => FIRST_NAMES[ix % FIRST_NAMES.length];

export function makeDay(G, opts = {}) {
  music('dag');
  // besok = vi är gäst hos en vän (flerspelarsidan): värdens sparfil, ingen egen simulering, inget sparas
  const besok = opts.besok || null;
  // demo = demovännen (js/config.js DEMO_KOD): en lokal värddag på en låtsas-sparfil, värden är en bot
  const demo = opts.demo || null, gast = besok || demo;
  const s = besok ? besok.init.save : demo ? demo.save : G.save, st = stageInfo(s), stageN = s.stage;
  // TILLSAMMANS: ljud och puffar skickas vidare till besökarna (net.on när någon är inne)
  const net = { on: false, ev: [] };
  const play = (n, o) => { playRaw(n, o); if (net.on) net.ev.push(['s', n, o || 0]); };
  const menu = s.menu.map((p, i) => ({ ...p, i, key: recipeKey(p) }));
  const stock = { ...s.stock };
  // dagens påläggsbackar (gourmetpålägg på menyn tar en vanlig backe). Det som är slut på morgonen hamnar i ett grått
  // fält (0.5.2). Besökaren räknar fram samma fält ur värdens sparfil, så att facken står på samma ställe hos båda.
  setBench(benchTops(s), Object.keys(s.stock || {}).filter((id) => id !== 'deg' && (s.stock[id] || 0) <= 0));
  const res = { guests: 0, happy: 0, left: 0, wrong: 0, closed: 0, revenue: 0, tips: 0, used: 0 };
  const tables = TABLES_ALL.slice(0, st.tables);
  const slots = st.ovenSlots;
  const SLOT_X = slots === 1 ? [132] : [121, 143];
  const SLOT_TOP = slots === 1 ? 54 : 53;
  const OVEN_STAND = slots === 1 ? [94] : [OV.mx0 - 8, OV.mx1 + 8];
  const OVEN_POP_Y = slots === 1 ? 44 : 56;
  let walker = createWalker({ top: 96, bottom: FH - 5, spawn: [WS.x, STAND_Y] });
  const ovenBox = slots === 1 ? [EL.x0 - 2, 84, EL.x1 + 2, 95] : [OV.cx - 47, 84, OV.cx + 47, 95];
  const obstacles = [
    [2, 84, 21, 97], ovenBox, [PASS.x0, 84, PASS.x1, 93], [ISL.x0, ISL.front + 1, ISL.x1, ISL.base],
    ...tables.map((tb) => [tb.x - 2, tb.y > AISLE_Y ? tb.y - 16 : WALL_B, tb.x + 26, tb.y + 1]),
    [SIGN.x + 9 - signW(), SIGN.y - 5, SIGN.x + 12, SIGN.y + 1],
    [186, 200, 208, 208],
    ...tables.filter((tb) => tb.y > AISLE_Y).map((tb) => [tb.x - BUBBLE_W - 4, AISLE_Y, tb.x - 1, FH]),
    ...TAKE.map((sp) => [sp.x - BUBBLE_W - 10, AISLE_Y + 12, sp.x - 7, FH]),
  ];
  walker.setObstacles(obstacles);
  const pops = makePops();
  { const add = pops.add; pops.add = (x, y, tx, c) => { add(x, y, tx, c); if (net.on) net.ev.push(['p', Math.round(x), Math.round(y), String(tx), c]); }; }
  let customers = [], tm = 0, seq = 0, custIn = 2.5, carry = null, bench = null, parts = [];
  const oven = new Array(slots).fill(null);
  let workT = 0, trashT = 0, hover = null, closing = false, doneT = 0, finished = false, outOfStockT = 0;
  // PAUS OCH KASSAN (0.5.0, rapporten u2): ⏸ i den svarta raden pausar dagen. Kassan räknar upp när gästen betalar
  // (förut stod den still hela dagen och fick dagens pengar först vid stängning). Hyra och löner dras vid stängning.
  let paused = false, shownCash = s.cash, cashBump = 0;
  const cashPops = [];   // «+45» som dyker upp under kassan
  const earned = () => s.cash + res.revenue + res.tips;
  function tickCash(dt) {
    // mynten som flyger till kassan (m10/a1, 0.5.8): kassan räknas upp först när de har landat
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.age += dt;
      if (c.age < COIN_FLY) continue;
      coins.splice(i, 1);
      if (c.last) { inFlight -= c.n; land(c.n); if (c.tip) play('coin'); }
    }
    const want = earned() - inFlight, d = want - shownCash;
    if (d > 0) shownCash = Math.min(want, shownCash + Math.max(1, d * dt * 5)); else shownCash = want;
    if (cashBump > 0) cashBump = Math.max(0, cashBump - dt * 1.6);
    for (const p of cashPops) p.age += dt;
    while (cashPops.length && cashPops[0].age > 1.4) cashPops.shift();
  }
  const coins = [], COIN_FLY = 0.6;
  let inFlight = 0;
  function land(n) { cashPops.push({ n, age: 0 }); cashBump = 1; }
  // pengarna flyger från gästen till kassan: 2–5 mynt för betalningen, ett eget glittrande mynt för dricksen
  function cashIn(n, x, y, tip = false) {
    if (n <= 0) return;
    if (x === undefined) { land(n); return; }
    const cnt = tip ? 1 : Math.min(5, 2 + Math.floor(n / 40));
    inFlight += n;
    for (let i = 0; i < cnt; i++) coins.push({ x0: x + Math.round((i - (cnt - 1) / 2) * 4), y0: y, age: -i * 0.07, n, tip, last: i === cnt - 1 });
  }
  function drawCoins(ctx, right) {
    const tx = right - 30, ty = 5;
    for (const c of coins) {
      if (c.age < 0) continue;
      const p = Math.min(1, c.age / COIN_FLY), e = p * p * (3 - 2 * p);
      const x = Math.round(c.x0 + (tx - c.x0) * e), y = Math.round(c.y0 + (ty - c.y0) * e - Math.sin(Math.PI * p) * 22);
      ctx.drawImage(ICONS.coin, x - 3, y - 3);
      if (c.tip) { ctx.fillStyle = (tm * 10 | 0) % 2 ? '#ffffff' : '#fff8c0'; ctx.fillRect(x + 3, y - 5, 1, 3); ctx.fillRect(x + 2, y - 4, 3, 1); }
    }
  }
  const canPause = () => !gast && !others.length && !closing;
  // GUIDEN (0.2.1, Carl 13 dec: «en guide som hjälper dig och visar vad kunder vill ha … för alla tre pizzor»).
  // Första dagen: tre gäster i tur och ordning, en för varje pizza på menyn (den andra tar med). Klockan och
  // tålamodet står still tills de tre har fått sina pizzor. Pilarna visar nästa tryck; rutan nere till vänster
  // visar vad gästen vill ha och bockar av ingredienserna. Pilarna är på de tre första dagarna och kan slås
  // av och på med knappen Guide. Menytavlan öppnar receptkortet (alla pizzorna och vad som finns på dem).
  // «Visa guiden igen» i Meny (0.5.0) sätter s.guideAgain: då kommer guiden tillbaka vilken dag det än är.
  const tutQ = (s.day === 1 || s.guideAgain) && !s.guideDone && !G.noGuide && !gast ? menu.slice(0, 3).map((m, i) => ({ wish: i, take: i === 1 })) : [];
  let doneCard = 0, lastSign = 0, lastShown = false, overtime = false, noOvertime = false;
  let tut = tutQ.length > 0, tutNext = 0, tutServed = 0, tutSpawned = 0, tutT = 0;
  let card = tut ? { sel: 0, intro: true } : null;
  const guideOn = () => !gast && (tut || (s.guide ?? s.day <= 3));
  // m14 (0.5.10): när guiden är av kommer pilen tillbaka som hjälp efter två fel i rad, tills nästa nöjda gäst.
  // Varje pizza räknas som högst ett fel (fel pålägg + släng den = ett fel).
  let slips = 0;
  const helpOn = () => !guideOn() && !gast && slips >= 2;
  function slip(pz) {
    if (pz && pz.slipped) return;
    if (pz) pz.slipped = true;
    slips++;
    if (slips === 2 && !guideOn() && !gast) G.st8?.('guide_hjalp');
  }
  const dayT = () => tm - tutT;          // dagens klocka (står still under guiden); tm driver animationerna
  let flick = 0, flickT = 3, tubeOff = -1;
  const cache = {};
  const bg = () => (cache.bg ||= paintRoom(stageN, s.menu, owns('guldugn')));
  const benchImg = () => (cache.bench ||= paintBench(stageN));
  const tableImg = () => (cache.table ||= paintTable(stageN));
  const chairImg = () => (cache.chair ||= paintChair(stageN));
  const decor = () => (cache.decor ||= paintDecor(stageN));
  const glow = () => (cache.glow ||= ovenGlow());

  // ---------- servitören ----------
  const staff = s.staff.find((e) => e.role === 'servitor');
  const PASS_SPOTS = [PASS.x0 + 16, PASS.x0 + 40];
  const passItems = [null, null];     // packade pizzor som väntar på servitören
  let waiter = null;
  if (staff) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [258, 100], speed: 46 + staff.speed * 6 });
    W.setObstacles(obstacles);
    waiter = { w: W, look: waiterLook(staff.lookSeed), name: nameOf(staff.nameIx), st: 'idle', item: null, target: null, wait: 0 };
  }
  const friendly = staff ? staff.friendly : 0;
  if (waiter) { waiter.home = [258, 100]; waiter.onlyTake = false; }
  // ---------- kassören (s7, 0.7.5): tar kartongerna på passet till Ta med-kön, och Ta med-gästerna väntar lugnare ----------
  const kStaff = s.staff.find((e) => e.role === 'kassor');
  let kassor = null;
  if (kStaff) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [318, 190], speed: 44 + kStaff.speed * 6 });
    W.setObstacles(obstacles);
    kassor = { w: W, look: kassorLook(kStaff.lookSeed), name: nameOf(kStaff.nameIx), st: 'idle', item: null, target: null, wait: 0, home: [318, 190], onlyTake: true };
  }

  // ---------- pizzabagaren (s2, Trattorian 0.7.0) ----------
  // står vid bänkens vänstra ände och lägger deg, sås och ost åt en gäst som väntar när bänken är tom
  const bagStaff = s.staff.find((e) => e.role === 'bagare');
  let bagare = null;
  if (bagStaff) {
    const W = createWalker({ top: 96, bottom: FH - 5, spawn: [17, STAND_Y], speed: 30 });
    bagare = { w: W, look: bagareLook(bagStaff.lookSeed), name: nameOf(bagStaff.nameIx), t: 0, workT: 0, delay: 4 - 0.4 * bagStaff.speed };
  }

  // ---------- menyn och lagret ----------
  const kindOf = (pz) => (pz && pz.sauce !== undefined ? menu.findIndex((m) => m.key === recipeKey(pz)) : -1);
  const needs = (r) => ['deg', r.sauce, r.cheese, ...r.tops].filter(Boolean);
  function reserved() {
    const R = {};
    for (const k of customers) if (k.state === 'walk' || k.state === 'sit') for (const id of needs(menu[k.wish])) R[id] = (R[id] || 0) + 1;
    return R;
  }
  const bakeable = (r, R = {}) => needs(r).every((id) => stock[id] > (R[id] || 0));
  function take(id) {
    if (stock[id] <= 0) return false;
    stock[id]--; res.used += ING[id].cost;
    return true;
  }

  // ---------- kunder ----------
  const freeTables = () => tables.filter((tb) => !customers.some((k) => k.table === tb));
  const freeSpots = () => [0, 1].filter((i) => !customers.some((k) => k.take && k.spot === i));
  function walkPath(k) {
    if (k.take) { const sp = TAKE[k.spot]; return [[sp.x, AISLE_Y], [sp.x, sp.y]]; }
    return [[k.table.x - 10, AISLE_Y], [k.table.x - 10, k.table.sy], [k.table.sx, k.table.sy]];
  }
  function leavePath(k) {
    return k.take ? [[k.x, AISLE_Y], [FW + 16, AISLE_Y]] : [[k.table.x - 10, k.table.sy], [k.table.x - 10, AISLE_Y], [FW + 16, AISLE_Y]];
  }
  function pickGroup() {
    let r = Math.random(), acc = 0;
    for (const g of GROUPS) { acc += g.share; if (r < acc) return g.id; }
    return GROUPS[0].id;
  }
  function lookFor(gid) {
    const L = makeLook(Math.random);
    if (gid === 'barn') return { ...L, kid: true, build: 4, beard: false };
    if (gid === 'pensionarer') return { ...L, kid: false, hair: Math.random() < 0.5 ? '#b9b3ab' : '#e6e2da', style: Math.random() < 0.4 ? 'bald' : L.style, glasses: Math.random() < 0.6 ? 'round' : L.glasses, bag: null, phones: false };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack', phones: Math.random() < 0.4 };
    return { ...L, kid: false };
  }
  // Kunden väljer pizza från menyn, viktat efter betyget för sin grupp (stjärnor²)
  function choosePizza(gid) {
    const R = reserved();
    const ok = menu.filter((m) => bakeable(m, R));
    if (!ok.length) return -1;
    const w = ok.map((m) => starsFor(m, gid, m.price) ** 2);
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ok.length; i++) { r -= w[i]; if (r <= 0) return ok[i].i; }
    return ok[ok.length - 1].i;
  }
  function spawn(now = false, wish, takeAway) {
    const tbs = freeTables(), sps = freeSpots();
    if (!tbs.length && !sps.length) return null;
    const group = pickGroup();
    const kind = wish ?? choosePizza(group);
    if (kind < 0) { if (outOfStockT <= 0) { pops.add(300, 150, t('Slut i lagret!'), '#ff6a6a'); outOfStockT = 12; } return null; }
    let tk = takeAway ?? (sps.length > 0 && (!tbs.length || Math.random() < 0.34));
    if (tk && !sps.length) tk = false;
    if (!tk && !tbs.length) tk = true;
    const pat = (tk ? 50 : 56) + (st.patience || 0) + inredPatience(s) - 6 * Math.min(1, dayT() / DAY_SECONDS);   // + inredningen (s6)
    const k = { look: lookFor(group), group, take: tk, wish: kind, patience: pat, pmax: pat, eat: 0, id: seq++, dir: 'left', state: 'walk', x: FW + 12, y: AISLE_Y };
    if (tk) k.spot = sps[(Math.random() * sps.length) | 0]; else k.table = tbs[(Math.random() * tbs.length) | 0];
    k.path = walkPath(k);
    if (now) { const [x, y] = k.path[k.path.length - 1]; k.x = x; k.y = y; k.path = []; k.state = 'sit'; k.dir = 'down'; }
    customers.push(k);
    if (!now) play('door');
    return k;
  }
  const leave = (k) => { k.state = 'leave'; k.path = leavePath(k); };
  // ---------- specialgäster (s4, 0.7.2) ----------
  // Från dag 3 kommer en eller två om dagen. Matkritikern vill bara ha en perfekt pizza och ger bonus för den,
  // födelsedagsbarnet har bråttom men ger tre gånger så mycket dricks, och på fredagar (dag 5, 12, 19 …) kommer
  // fotbollslaget: tre i samma tröja som vill ha samma pizza och ger lagbonus när alla har fått sin.
  const VIP = {
    kritiker: { name: 'Matkritikern', tag: 'Matkritiker', say: 'Bara en perfekt pizza duger. Bonus om den är det', bonus: 80,
      look: { hat: 'beret', top: 'turtleneck', shirt: '#2b2b30', accent: '#c9323a', glasses: 'round', bag: null, phones: false, kid: false } },
    fodelsedag: { name: 'Födelsedagsbarnet', tag: 'Födelsedag', say: 'Har lite bråttom, men dricksen blir tre gånger så stor', bonus: 0,
      look: { hat: 'party', cap: '#e8404a', bag: null, phones: false } },
    fotboll: { name: 'Fotbollslaget', tag: 'Fotbollslaget', say: 'Tre i samma tröja vill ha samma pizza. Lagbonus när alla fått sin', bonus: 120,
      look: { top: 'football', shirt: '#2f8f46', accent: '#f4f1ea', hat: null, bag: null, phones: false, kid: false } },
  };
  const vipPlan = [];
  if (s.day >= 3 && !gast && !tutQ.length) {
    const friday = s.day % 7 === 5, pool = Math.random() < 0.5 ? ['kritiker', 'fodelsedag'] : ['fodelsedag', 'kritiker'];
    const kinds = friday ? ['fotboll'] : [];
    const n = 1 + (Math.random() < 0.4 ? 1 : 0);
    while (kinds.length < n) kinds.push(pool.shift());
    kinds.forEach((kind, i) => vipPlan.push({ kind, at: DAY_SECONDS * (0.18 + 0.5 * (i + Math.random() * 0.8) / n), done: false }));
  }
  let vipSign = null;   // { t, title, sub }
  function spawnVip(kind) {
    const V = VIP[kind];
    if (kind === 'fotboll') {
      const n = Math.min(3, freeTables().length);
      if (n < 2) return false;
      const wish = choosePizza(pickGroup());
      if (wish < 0) return false;
      const team = { n: 0, done: 0, ok: 0 };
      for (let i = 0; i < n; i++) {
        const k = spawn(false, wish, false);
        if (!k) break;
        k.vip = kind; k.team = team; team.n++; k.look = { ...k.look, ...V.look }; k.x += i * 14;
      }
      if (!team.n) return false;
    } else {
      if (!freeTables().length) return false;
      const k = spawn(false, undefined, false);
      if (!k) return false;
      k.vip = kind; k.look = { ...k.look, ...V.look };
      if (kind === 'fodelsedag') { k.patience = Math.round(k.patience * 0.85); k.pmax = k.patience; }
    }
    vipSign = { t: 4.2, title: t(V.name), sub: t(V.say) };
    G.st8?.('special_' + kind);
    return true;
  }
  function updVip() {
    if (others.length || closing || lastShown) return;
    for (const p of vipPlan) if (!p.done && dayT() >= p.at) { if (spawnVip(p.kind)) p.done = true; else p.at += 3; }
  }
  // efter en servering eller när en specialgäst går hem
  function vipServed(k, happy, perfectBox) {
    if (!k.vip) return;
    const V = VIP[k.vip], x = k.x, y = popY(k) - 22;
    if (k.vip === 'kritiker') {
      if (happy && perfectBox) {
        res.tips += V.bonus; res.happy += 2; cashIn(V.bonus, x, y);
        pops.add(x, y, t('Fem stjärnor i tidningen!') + ' +' + kr(V.bonus), GOLD); play('fanfare', { delay: 0.4 });
      } else pops.add(x, y, t('Sågad i tidningen!'), '#ff6a6a');
    } else if (k.vip === 'fodelsedag' && happy) {
      hearts(k); pops.add(x, y, t('Grattis på födelsedagen!'), GOLD); play('fanfare', { delay: 0.4 });
    } else if (k.vip === 'fotboll' && k.team) {
      const T = k.team; T.done++; if (happy) T.ok++;
      if (T.done === T.n && T.ok === T.n) {
        res.tips += V.bonus; cashIn(V.bonus, x, y);
        pops.add(x, y, t('Laget är mätt!') + ' +' + kr(V.bonus), GOLD); play('fanfare', { delay: 0.4 });
      }
    }
  }
  const lowRow = (k) => k.take || k.table.y > AISLE_Y;
  const tipOf = (k) => Math.round(k.y) - (k.take ? 40 : 36);
  const sideX1 = (k) => (k.take ? Math.round(k.x) - 8 : k.table.x - 2);
  function bubbleDims(k) {
    const r = menu[k.wish], n1 = String(k.wish + 1), l3 = k.take ? t('Tar med') : t('Äter här');
    const icw = (k.take ? ICON.box : ICON.plate).width;
    let iw = Math.max(30, Math.min(BUBBLE_W - 2, Math.max(textW(SMALL, n1) + 1 + textW(SMALL, r.name) + 3, icw + 3 + textW(SMALL, l3) + 3)));
    if (lowRow(k)) iw = Math.min(iw, sideX1(k) - 1);
    return { iw, ih: BUB_IH, n1, name: r.name, l3 };
  }
  function bubbleRect(k) {
    const { iw, ih } = bubbleDims(k), W = iw + 2, H = ih + 2;
    if (!lowRow(k)) { const cx = Math.round(k.x), tip = tipOf(k); return [cx - (W >> 1), tip - 2 - H, cx - (W >> 1) + W, tip]; }
    const x1 = sideX1(k), y0 = Math.round(k.y) - SIDE_BUBBLE_Y;
    return [x1 - W, y0, x1 + 2, y0 + H];
  }
  const popY = (k) => (lowRow(k) ? Math.round(k.y) - 50 : tipOf(k) - 32);
  function customerAt(x, y) {
    return customers.find((k) => {
      if (k.state !== 'sit') return false;
      const [bx0, by0, bx1, by1] = bubbleRect(k);
      if (x >= bx0 - 1 && x <= bx1 + 1 && y >= by0 - 1 && y <= by1 + 1) return true;
      if (Math.abs(x - k.x) <= 8 && y >= k.y - 39 && y <= k.y + 3) return true;
      return !k.take && x >= k.table.x - 2 && x <= k.table.x + 26 && y >= k.table.y - 20 && y <= k.table.y + 2;
    });
  }
  const servePoint = (k) => (k.take ? [k.x + 16, k.y] : [k.table.x + 31, k.table.y + 1]);

  // ---------- hjälpare ----------
  function hint(s2, x, y) { pops.add(x, y, s2, '#ffd23f'); play('click'); }
  function sprinkle(fromX, fromY, cols, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      parts.push({ k: 'arc', x0: fromX + (Math.random() * 4 - 2), y0: fromY, x1: WS.x + Math.cos(a) * r * 11, y1: WS.y + Math.sin(a) * r * 3.5, t: -i * 0.018, dur: 0.3, h: 7 + Math.random() * 6, c: cols[i % cols.length] });
    }
  }
  function puff(x, y, cols, n = 10, spread = 12) {
    for (let i = 0; i < n; i++) parts.push({ k: 'puff', x: x + (Math.random() * 2 - 1) * spread, y: y + (Math.random() * 2 - 1) * 3, vx: (Math.random() * 2 - 1) * 10, vy: -4 - Math.random() * 8, life: 0.5 + Math.random() * 0.3, age: 0, c: cols[i % cols.length] });
  }
  // a5 (0.6.4): bränd pizza ryker svart (dark), större tussar som blir gråa när de stiger
  const smoke = (x, y, dark = false) => parts.push({ k: 'smoke', dark, x: x + Math.random() * 8 - 4, y, vx: Math.random() * 6 - 3, vy: -10 - Math.random() * 6, life: dark ? 2 : 1.6, age: 0 });
  function updParts(dt) {
    for (const p of parts) { if (p.k === 'arc') p.t += dt; else { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'puff') p.vy += 18 * dt; if (p.k === 'heart') p.x += Math.sin(p.age * 6 + p.ph) * 6 * dt; } }
    parts = parts.filter((p) => (p.k === 'arc' ? p.t < p.dur : p.age < p.life));
  }
  function drawParts(ctx, onTop = false) {
    for (const p of parts) {
      if (onTop !== (p.k === 'heart')) continue;
      if (p.k === 'arc') {
        if (p.t < 0) continue;
        const q = p.t / p.dur, x = p.x0 + (p.x1 - p.x0) * q, y = p.y0 + (p.y1 - p.y0) * q - p.h * 4 * q * (1 - q);
        ctx.fillStyle = css(p.c); ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      } else if (p.k === 'puff') {
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = css(p.c); ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
        ctx.globalAlpha = 1;
      } else if (p.k === 'smoke') {
        const q = p.age / p.life, sz = p.dark ? (q < 0.3 ? 3 : q < 0.65 ? 4 : 5) : q < 0.35 ? 2 : 3;
        ctx.fillStyle = p.dark ? `rgba(${q < 0.4 ? '30,26,28' : '74,68,70'},${(0.9 * (1 - q)).toFixed(2)})` : `rgba(${q < 0.3 ? '96,90,88' : '168,162,160'},${(0.85 * (1 - q)).toFixed(2)})`;
        ctx.fillRect(Math.round(p.x) - (sz >> 1), Math.round(p.y), sz, sz - 1);
      } else if (p.k === 'heart') {   // a6 (0.6.5): små hjärtan över den nöjda gästen (ritas efter bubblorna)
        if (p.age < 0 || !onTop) continue;
        ctx.globalAlpha = Math.max(0, Math.min(1, 1.4 * (1 - p.age / p.life)));
        const x = Math.round(p.x), y = Math.round(p.y);
        ctx.fillStyle = '#e8404a'; ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 3, y, 2, 2); ctx.fillRect(x, y + 1, 5, 2); ctx.fillRect(x + 1, y + 3, 3, 1); ctx.fillRect(x + 2, y + 4, 1, 1);
        ctx.fillStyle = '#ffb0b8'; ctx.fillRect(x + 1, y, 1, 1);
        ctx.globalAlpha = 1;
      } else if (p.k === 'spark') {
        ctx.fillStyle = p.age < p.life * 0.5 ? '#ffe28a' : '#ff8a2a';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
      }
    }
  }

  // ---------- stationerna ----------
  const work = () => { workT = 0.3; };
  const binById = (id) => BINS.find((b) => b.id === id);
  const binName = (id) => t(ING[id].name);
  function actDough() {
    if (bench) { hint(t('Bänken är upptagen'), WS.x, 96); return; }
    if (!take('deg')) { hint(t('Slut på deg!'), WS.x, 96); return; }
    bench = { sauce: null, cheese: null, tops: [], bake: 0 };
    work(); play('dough');
    puff(WS.x, WS.y - 1, [0xfffcf4, 0xf4ecdc, 0xffffff], 14, 13);
  }
  function actBin(id) {
    if (id === 'deg') { actDough(); return; }
    const b = binById(id), kind = ING[id].kind;
    if (!bench) { hint(t('Lägg en deg först'), b.x, 98); return; }
    if (kind === 'sas' && bench.sauce) { hint(t('Det finns redan sås'), WS.x, 98); return; }
    if (kind === 'ost' && bench.cheese) { hint(t('Det finns redan ost'), WS.x, 98); return; }
    if (kind === 'top') {
      if (bench.tops.includes(id)) { hint(t('{0} finns redan', binName(id)), WS.x, 98); return; }
      if (bench.tops.length >= MAX_TOPS) { hint(t('Högst {0} pålägg', MAX_TOPS), WS.x, 98); return; }
    }
    if (!take(id)) { hint(t('Slut på {0}!', binName(id).toLowerCase()), b.x, 98); play('fel'); return; }
    if (kind === 'sas') { bench.sauce = id; sprinkle(b.x, 110, id === 'tomat' ? [0xe04830, 0xf46c4a, 0xb42c20] : id === 'vit' ? [0xfffaf0, 0xf2e4cc, 0xdcc8a8] : [0x9a3a24, 0xc0583c, 0x6e2416], 14); }
    else if (kind === 'ost') { bench.cheese = id; sprinkle(b.x, 110, id === 'mozzarella' ? [0xfffcf4, 0xf0e2c2, 0xf6e8c6] : [0xffe8a0, 0xf8cc5c, 0xe8a83a], 16); }
    else { bench.tops.push(id); const pal = TOPS[TOP_IX[id]].pal; sprinkle(b.x, 110, [pal.b, pal.a, pal.c], 10); }
    pops.add(WS.x, 96, '+' + binName(id), '#f4f1ea');
    if (!customers.some((c) => (c.state === 'sit' || c.state === 'walk') && fits(bench, menu[c.wish]))) slip(bench);
    work(); play(kind === 'sas' ? 'sauce' : kind === 'ost' ? 'cheese' : 'sprinkle');
  }
  function updBagare(dt) {
    if (!bagare) return;
    if (bagare.workT > 0) bagare.workT -= dt;
    const sit = customers.filter((c) => c.state === 'sit' && !c.tut);
    let k = null;
    if (!bench && !closing) {
      const C = coveredSet(sit);
      const held = carry?.pz ? kindOf(carry.pz) : -1;
      k = sit.filter((c) => !C.has(c) && c.wish !== held).sort((a, b) => a.patience - b.patience)[0] || null;   // den som väntat längst
    }
    if (!k) { bagare.t = 0; return; }
    bagare.t += dt;
    if (bagare.t < bagare.delay) return;
    bagare.t = 0;
    const r = menu[k.wish];
    if (!r || stock.deg <= 0) return;
    take('deg');
    bench = { sauce: null, cheese: null, tops: [], bake: 0, bag: true };
    if (r.sauce && take(r.sauce)) bench.sauce = r.sauce;
    if (r.cheese && take(r.cheese)) bench.cheese = r.cheese;
    bagare.workT = 0.6;
    play('dough');
    puff(WS.x, WS.y - 1, [0xfffcf4, 0xf4ecdc, 0xffffff], 14, 13);
    pops.add(WS.x, 96, t('{0} lade degen', bagare.name), '#bfe8c4');
  }
  // ---------- hemkörning med moped (s3, 0.7.1) ----------
  // Från Kvarterspizzerian ringer telefonen ibland: en lapp med pizzan och kvarteret hamnar vid mopeden nere till
  // vänster. Baka pizzan, packa den i kartong och tryck på mopeden, välj kvarteret på lappen, och mopeden kör iväg.
  // Pengarna (pizzan + köravgift + dricks) kommer när mopeden är tillbaka. En moped, så en körning i taget.
  const KV = [{ name: 'Torget', trip: 8, fee: 10 }, { name: 'Norr', trip: 12, fee: 15 }, { name: 'Söder', trip: 12, fee: 15 }, { name: 'Hamnen', trip: 16, fee: 20 }];
  const MOPED = { x: 3, y: 190 }, TICKET = { x: 1, y: 142, w: 46, h: 21 }, PHONE_PAT = 85;
  const phones = [];          // { id, wish, kv, pat, pmax }
  let moped = null, picker = null, phoneIn = 28 + Math.random() * 20, phoneSeq = 0, phoneSign = 0;
  const deliveryOn = () => stageN >= 2 && !gast && !tut && !others.length;
  function updDelivery(dt) {
    if (phoneSign > 0) phoneSign -= dt;
    if (moped) {
      moped.t += dt;
      if (moped.t >= moped.trip) mopedHome();
    }
    if (!deliveryOn()) return;
    for (const o of phones) o.pat -= dt;
    for (let i = phones.length - 1; i >= 0; i--) {
      if (phones[i].pat > 0) continue;
      const o = phones.splice(i, 1)[0]; res.left++;
      pops.add(TICKET.x + 30, TICKET.y + 4, t('Avbokad: {0}', menu[o.wish]?.name || ''), '#ff6a6a'); play('sad');
      if (picker && !phones.length) picker = null;
    }
    if (closing || lastShown) return;
    phoneIn -= dt;
    if (phoneIn > 0) return;
    phoneIn = 40 + Math.random() * 35;
    if (phones.length >= 2 || dayT() > DAY_SECONDS - LAST_ORDER - 25) return;
    const wish = Math.floor(Math.random() * menu.length), kv = Math.floor(Math.random() * KV.length);
    phones.push({ id: ++phoneSeq, wish, kv, pat: PHONE_PAT, pmax: PHONE_PAT });
    play('door'); play('door', { delay: 0.25 });
    pops.add(TICKET.x + 32, TICKET.y - 4, t('Ring ring! Hemkörning'), '#ffd23f');
    if ((s.phoneTips || 0) < 3) { s.phoneTips = (s.phoneTips || 0) + 1; phoneSign = 4.5; }
    G.st8?.('telefon');
  }
  function onMoped(x, y) { return deliveryOn() && x >= 0 && x < 46 && y >= TICKET.y - 2 && y < FH; }
  function mopedTap() {
    if (moped) { hint(t('Mopeden är ute och kör'), 30, MOPED.y - 6); return; }
    if (!phones.length) { hint(t('Ingen har ringt än'), 30, MOPED.y - 6); return; }
    if (!carry || carry.on !== 'kartong') { hint(t('Packa pizzan i kartong först'), 34, MOPED.y - 6); return; }
    const kind = kindOf(carry.pz);
    if (!phones.some((o) => o.wish === kind)) { hint(t('Ingen har ringt om {0}', menu[kind]?.name || t('den pizzan')), 40, MOPED.y - 6); play('fel'); return; }
    // tre kvarter att välja bland: de som beställt just den här pizzan och sedan fler i fast ordning
    const opts = [...new Set(phones.filter((o) => o.wish === kind).map((o) => o.kv))];
    for (let i = 0; opts.length < 3; i++) if (!opts.includes(i)) opts.push(i);
    opts.sort((a, b) => a - b);
    picker = { kind, opts };
    play('click');
  }
  function pickKv(kv) {
    if (!picker || !carry || carry.on !== 'kartong') { picker = null; return; }
    const ix = phones.findIndex((o) => o.wish === picker.kind && o.kv === kv);
    if (ix < 0) {
      const o = phones.find((p) => p.wish === picker.kind);
      hint(t('Fel kvarter! Lappen säger {0}', t(KV[o.kv].name)), 120, 172); play('fel');
      return;
    }
    const o = phones.splice(ix, 1)[0], g = stageOf(carry.pz), m = menu[o.wish];
    const happy = g === 3, pay = (happy ? m.price : Math.round(m.price / 2)) + KV[kv].fee;
    const tip = happy ? Math.max(2, Math.round(m.price * (0.06 + 0.16 * Math.max(0, o.pat / o.pmax)))) : 0;
    moped = { t: 0, trip: KV[kv].trip, pay, tip, happy, kv, m, g, mark: carry.mark };
    carry = null; picker = null; work();
    play('box');
    pops.add(40, MOPED.y - 10, t('Mopeden kör till {0}', t(KV[kv].name)), '#f4f1ea');
  }
  function mopedHome() {
    const d = moped; moped = null;
    res.guests++; res.revenue += d.pay; res.tips += d.tip;
    cashIn(d.pay, 20, MOPED.y - 4);
    if (d.tip) cashIn(d.tip, 26, MOPED.y - 10, true);
    if (d.happy) { res.happy++; slips = 0; }
    pops.add(30, MOPED.y - 8, t('Hemkörning') + ' +' + kr(d.pay), d.happy ? '#8ee03c' : '#ffd23f');
    if (!d.happy) pops.add(30, MOPED.y + 2, t(d.g === 4 ? WHY.burnt : WHY.pale), '#ffb0a0');
    questsAfterServe({ x: 24, y: MOPED.y }, d.m, d.happy, d.tip);
    play('cash'); if (d.tip) play('coin', { delay: 0.3 });
    G.st8?.('hemkorning');
  }
  // mopeden: röd med en låda baktill; t = hur långt körningen kommit (kör ut åt vänster och tillbaka)
  function drawMopedAt(ctx, x, y, rider) {
    const R = (c, xx, yy, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + xx, y + yy, w, h); };
    R('rgba(42,28,30,.35)', 2, 19, 28, 2);                     // markskugga
    R('#2a1c1e', 3, 13, 8, 8); R('#2a1c1e', 21, 13, 8, 8);     // hjulen
    R('#5a5056', 5, 15, 4, 4); R('#5a5056', 23, 15, 4, 4);
    R('#c4ccd4', 6, 16, 2, 2); R('#c4ccd4', 24, 16, 2, 2);
    R('#7a1a22', 4, 9, 22, 6); R('#c9323a', 5, 8, 20, 5); R('#e8606a', 6, 8, 12, 1);   // karossen
    R('#2b2b30', 9, 6, 10, 3);                                  // sadeln
    R('#7a1a22', 23, 2, 3, 8); R('#2a1c1e', 21, 1, 7, 2);      // styret
    R('#ffe07a', 27, 4, 2, 2);                                  // lyktan
    R('#8a4a10', 1, 0, 9, 8); R('#c8873a', 2, 1, 7, 6); R('#f4f1ea', 4, 3, 3, 2);   // pizzalådan
    if (rider) {
      R('#2f3440', 12, -6, 6, 9); R('#e8b48a', 13, -10, 4, 4); R('#c9323a', 12, -12, 6, 3); R('#f4f1ea', 13, -12, 4, 1);
    }
  }
  function drawDelivery(ctx) {
    if (!deliveryOn() && !moped) return;
    // mopedens plats
    if (!moped) drawMopedAt(ctx, MOPED.x, MOPED.y, false);
    else {
      const p = moped.t, back = moped.trip - p, X = p < 1 ? MOPED.x - p * 46 : back < 1 ? MOPED.x - back * 46 : null;
      ctx.fillStyle = '#c8b89c'; for (let i = 0; i < 26; i += 3) { ctx.fillRect(MOPED.x + 2 + i, MOPED.y + 20, 2, 1); }
      if (X !== null) drawMopedAt(ctx, Math.round(X), MOPED.y, true);
      else {
        const l = t('Ute {0} s', Math.ceil(back)), w = textW(SMALL, l) + 6;
        ctx.fillStyle = '#17151a'; ctx.fillRect(MOPED.x + 1, MOPED.y + 8, w, 9);
        ctxText(ctx, SMALL, l, MOPED.x + 4, MOPED.y + 10, '#ffd23f');
      }
    }
    // telefonlapparna
    phones.slice(0, 2).forEach((o, i) => {
      const x = TICKET.x, y = TICKET.y + i * (TICKET.h + 2), w = TICKET.w, h = TICKET.h, m = menu[o.wish];
      const hotT = !!carry && carry.on === 'kartong' && kindOf(carry.pz) === o.wish;
      const warn = o.pat < 12 && (tm * 3 | 0) % 2;
      ctx.fillStyle = warn ? '#d9433b' : hotT ? '#e8b230' : '#17151a'; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = warn ? '#ffe0d8' : '#fff8ec'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = '#c9323a'; ctx.fillRect(x + 1, y + 1, w - 2, 1);
      // telefonluren
      ctx.fillStyle = '#2a1c1e'; ctx.fillRect(x + 3, y + 3, 2, 2); ctx.fillRect(x + 4, y + 4, 4, 1); ctx.fillRect(x + 7, y + 3, 2, 2);
      const n1 = String(o.wish + 1), nx = x + 11 + textW(SMALL, n1) + 1, nm = fit(m?.name || '?', x + w - 2 - nx);
      ctxText(ctx, SMALL, n1, x + 11, y + 3, '#b8281e');
      ctxText(ctx, SMALL, nm, nx, y + 3, '#2a1c1e');
      const bx = x + 3, kx = bx + ICON.box.width + 2;
      ctx.drawImage(ICON.box, bx, y + 10 + ((5 - ICON.box.height) >> 1));
      ctxText(ctx, SMALL, fit(t(KV[o.kv].name), x + w - 2 - kx), kx, y + 10, '#8a4a10');
      const left = Math.max(0, o.pat / o.pmax), bw = w - 4;
      ctx.fillStyle = '#cfc6b2'; ctx.fillRect(x + 2, y + h - 3, bw, 1);
      ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b'; ctx.fillRect(x + 2, y + h - 3, Math.max(1, Math.round(bw * left)), 1);
    });
    if (phones.length > 2) ctxText(ctx, SMALL, '+' + (phones.length - 2), TICKET.x + TICKET.w + 2, TICKET.y + 2 * (TICKET.h + 2) - 8, '#ffd23f');
    // kvartersvalet
    if (picker) {
      const x = 50, y = 176, w = 146, h = 32;
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, fit(t('Vilket kvarter?'), w - 8), x + 5, y + 4, GOLD);
      picker.opts.forEach((kv, i) => btn(ctx, 'kv:' + kv, x + 4 + i * 47, y + 14, 44, 14, t(KV[kv].name), { style: 'paper', font: SMALL }));
    }
  }
  function drawBanner(ctx, tt, dur, title, sub) {
    const a = Math.min(1, tt / 0.4, (dur - tt) / 0.2), w = Math.min(360, Math.max(250, textW(SMALL, sub) + 16)) & ~1, h = 38, x = (FW - w) >> 1, y = 24;
    ctx.globalAlpha = Math.max(0, a);
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, title, FW >> 1, y + 7, GOLD, { font: UBIG, align: 'center', shadow: '#3a2a10' });
    txt(ctx, fit(sub, w - 12), FW >> 1, y + 23, '#f4dca0', { align: 'center' });
    ctx.globalAlpha = 1;
  }
  function drawPhoneSign(ctx) {
    if (phoneSign > 0) drawBanner(ctx, phoneSign, 4.5, t('Hemkörning!'), t('Baka pizzan på lappen, packa i kartong och tryck på mopeden'));
  }
  function actBench() {
    if (!carry && bench) { carry = { pz: bench, on: 'spade' }; bench = null; work(); play('click'); return; }
    if (!carry && !bench) { actDough(); return; }
    if (carry && !bench && carry.on === 'spade' && carry.pz.bake === 0) { bench = carry.pz; carry = null; work(); play('click'); return; }
    hint(carry && !bench && carry.pz.bake > 0 ? t('Den är redan gräddad') : t('Händerna är fulla'), WS.x, 96);
  }
  function ovenIn(slot) {
    if (!carry || carry.on !== 'spade') return false;
    if (carry.pz.bake > 0) { hint(t('Den är redan gräddad'), SLOT_X[0], OVEN_POP_Y); return true; }
    let sIx = !oven[slot] ? slot : oven.findIndex((o) => !o);
    if (sIx < 0) { hint(t('Ugnen är full'), SLOT_X[0], OVEN_POP_Y); return true; }
    const pz = carry.pz;
    if (slots === 1) {   // elugnens ojämna värme: fönstret flyttar sig och är smalare än stenugnens
      pz.okT = 3.6 + Math.random() * 2;
      pz.burnT = pz.okT + 3.4 + Math.random() * 1.2;
    } else { pz.okT = T_OK; pz.burnT = T_BURN; }
    // p5 (0.8.1): Guldugnen gräddar 30 % fortare och ger 2 sekunder extra innan pizzan bränns
    if (owns('guldugn')) { const win = pz.burnT - pz.okT; pz.okT *= 0.7; pz.burnT = pz.okT + win + 2; }
    oven[sIx] = pz; carry = null; play('ovenin'); work();
    // m6 (0.5.7): medan ugnen gräddar kommer nästa guidegäst in, så att bagaren kan börja på nästa deg
    if (tut && tutNext <= 0 && tutSpawned < tutQ.length && tutSpawned - tutServed < 2) tutNext = 0.8;
    puff(SLOT_X[sIx], 58, [0xffc040, 0xff7a1c, 0xfff0a0], 6, 6);
    return true;
  }
  function ovenPop(sIx, pz) {
    const g = stageOf(pz);
    pops.add(SLOT_X[sIx], OVEN_POP_Y, g === 3 ? t('Gyllene!') : g === 4 ? t('Bränd!') : t('Blek!'), g === 3 ? '#8ee03c' : '#ffd23f');
  }
  function ovenOut(slot) {
    const sIx = oven[slot] ? slot : oven.findIndex((o) => o);
    if (sIx < 0) return false;
    const pz = oven[sIx];
    carry = { pz, on: 'spade' }; oven[sIx] = null; play('ovenout'); work();
    ovenPop(sIx, pz);
    return true;
  }
  function actOven(slot) {
    walker.dir = slots === 1 || slot === 0 ? 'right' : 'left';
    if (carry) { if (carry.on !== 'spade') { hint(t('Den är redan packad'), SLOT_X[0], OVEN_POP_Y); return; } ovenIn(slot); return; }
    if (!ovenOut(slot)) hint(t('Ugnen är tom'), SLOT_X[0], OVEN_POP_Y);
  }
  function actVessel(kind) {
    walker.dir = 'up';
    const x = kind === 'tallrik' ? PASS.plates : PASS.boxes;
    if (!carry) {
      // tomma händer vid passet: ta tillbaka en pizza som står och väntar (för att slänga den)
      const i = passItems.findIndex((p) => p);
      if (i >= 0) { carry = passItems[i]; passItems[i] = null; play('click'); return; }
      hint(t('Hämta en pizza först'), x, 50); return;
    }
    if (carry.on !== 'spade') { if (!toPass()) hint(t('Den är redan packad'), x, 50); return; }
    if (carry.pz.bake <= 0) { hint(t('Grädda den först!'), x, 50); return; }
    carry.on = kind; carry.mark = kindOf(carry.pz) + 1 || '?'; work(); play(kind === 'kartong' ? 'box' : 'plate');
    toPass();
  }
  // med servitör: den packade pizzan ställs på passet och pingklockan ringer
  function toPass() {
    if (!waiter || !carry || carry.on === 'spade') return false;
    const i = passItems.findIndex((p) => !p);
    if (i < 0) return false;
    passItems[i] = carry; carry = null; play('bell');
    pops.add(PASS_SPOTS[i], 58, t('Passet!'), '#8ee03c');
    return true;
  }
  function actTrash() {
    if (!carry) { hint(t('Inget att slänga'), 12, 72); return; }
    if (!carry.pz.bag) slip(carry.pz);   // bagarens deg som inte passade räknas inte som spelarens fel
    carry = null; trashT = 0.6; play('trash');
    pops.add(14, 72, t('Slängd'), '#d8d2c0');
  }
  function stationAt(x, y) {
    if (slots === 1 && y >= 30 && y < 96 && x >= EL.x0 && x < EL.x1) return { k: 'ugn', slot: 0, name: t('Elugnen') };
    if (slots === 2 && y >= 22 && y < 96 && x >= OV.cx - 44 && x < OV.cx + 44) return { k: 'ugn', slot: x < OV.cx ? 0 : 1, name: t('Stenugnen') };
    if (y >= 40 && y < 94 && x >= PASS.x0 && x < PASS.x1) return x < PASS.x0 + 28 ? { k: 'tallrik', name: t('Tallrikar') } : { k: 'kartong', name: t('Kartonger') };
    if (y >= 78 && y < 99 && x >= 1 && x < 23) return { k: 'sopor', name: t('Soptunnan') };
    if (y >= 100 && y < ISL.base + 1 && x >= ISL.x0 && x < ISL.x1) {
      if (Math.abs(x - WS.x) <= 14) return { k: 'bank', name: bench ? t('Pizzan') : t('Bänken') };
      let best = null, bd = 8;
      for (const b of BINS) { const d = Math.abs(b.x - x) - (b.id === 'deg' ? 10 : 0); if (d < bd) { best = b; bd = d; } }
      if (best) return { k: 'bin', bin: best, name: `${binName(best.id)} (${stock[best.id]})` };
    }
    return null;
  }
  const standX = (b) => (b.id === 'deg' ? b.x + 14 : Math.max(b.x - 8, Math.min(b.x + 8, Math.round((b.x + WS.x) / 2))));
  function doStation(sn) {
    if (sn.k === 'ugn') {
      if (!carry && !oven[sn.slot] && bench) {
        walker.walkTo(WS.x, STAND_Y, () => { if (carry || !bench) return; actBench(); walker.walkTo(OVEN_STAND[sn.slot], 97, () => actOven(sn.slot)); });
        return;
      }
      walker.walkTo(OVEN_STAND[sn.slot], 97, () => actOven(sn.slot));
    } else if (sn.k === 'tallrik' || sn.k === 'kartong') walker.walkTo(sn.k === 'tallrik' ? PASS.plates : PASS.boxes, 97, () => actVessel(sn.k));
    else if (sn.k === 'sopor') walker.walkTo(26, 100, actTrash);
    else if (sn.k === 'bank') walker.walkTo(WS.x, STAND_Y, actBench);
    else if (sn.k === 'bin') walker.walkTo(standX(sn.bin), STAND_Y, () => actBin(sn.bin.id));
  }
  // tangenten E/mellanslag: närmaste station eller kund inom räckhåll
  function interactNearest() {
    const px = walker.px, py = walker.py, cands = [];
    for (const k of customers) if (k.state === 'sit') { const [sx, sy] = servePoint(k); cands.push([Math.hypot(sx - px, sy - py), () => serveWalk(k)]); }
    for (let i = 0; i < slots; i++) cands.push([Math.hypot(OVEN_STAND[i] - px, 97 - py), () => doStation({ k: 'ugn', slot: i })]);
    cands.push([Math.hypot(PASS.plates - px, 97 - py), () => doStation({ k: 'tallrik' })]);
    cands.push([Math.hypot(PASS.boxes - px, 97 - py), () => doStation({ k: 'kartong' })]);
    cands.push([Math.hypot(26 - px, 100 - py), () => doStation({ k: 'sopor' })]);
    if (Math.abs(py - STAND_Y) < 12) {
      cands.push([Math.abs(WS.x - px) + 2, () => doStation({ k: 'bank' })]);
      for (const b of BINS) cands.push([Math.abs(standX(b) - px) + 4, () => doStation({ k: 'bin', bin: b })]);
    }
    cands.sort((a, b) => a[0] - b[0]);
    if (cands.length && cands[0][0] < 26) cands[0][1]();
    else hint(t('Gå närmare'), px, py - 48);
  }

  // ---------- servera ----------
  function serveWalk(k) { const [sx, sy] = servePoint(k); walker.walkTo(sx, sy, () => { if (k.state === 'sit') tryServe(k); }); }
  function tryServe(k) {
    if (!carry) { hint(t('Hämta pizzan först'), k.x, popY(k)); return; }
    if (carry.on === 'spade') { hint(k.take ? t('I en kartong först') : t('På en tallrik först'), k.x, popY(k)); return; }
    serveTo(k, carry, false);
    carry = null;
  }
  // Domen: rätt pizza och gyllene = nöjd gäst, full betalning (+ dricks om snabbt och rätt
  // förpackning). Rätt pizza men blek/bränd = halva priset. Fel pizza = ingen betalning.
  function hearts(k) {
    const hy = Math.round(k.y) - (lowRow(k) ? 34 : 30);
    for (let i = 0; i < 3; i++) parts.push({ k: 'heart', x: k.x - 6 + i * 5, y: hy, vx: 0, vy: -9 - i * 2, life: 1.4, age: -i * 0.15, ph: i * 2 });
  }
  function questsAfterServe(k, m, happy, tip) {
    if (gast || s.day < 2) return;
    for (const q of questServe(s, m.name, happy, tip)) {
      cashIn(q.reward, k.x, popY(k) - 12);
      pops.add(FW >> 1, 60, t('Uppdrag klart!') + ' +' + kr(q.reward), GOLD);
      play('fanfare', { delay: 0.3 }); G.st8?.('uppdrag_' + q.id); G.persist();
    }
  }
  function serveTo(k, item, byWaiter) {
    const pz = item.pz, kind = kindOf(pz), g = stageOf(pz), m = menu[k.wish];
    if (kind !== k.wish) {
      res.wrong++; k.patience = Math.max(3, k.patience - 8); if (!byWaiter) slip(pz);
      play('fel'); play('sad', { delay: 0.15 }); pops.add(k.x, popY(k), t(WHY.wrong), '#ff6a6a');
      return false;
    }
    const boxOk = (item.on === 'kartong') === k.take;
    let pay = m.price, tip = 0, happy = false, msg;
    if (g === 3) {
      happy = true;
      if (!boxOk) { pay = Math.round(pay * 0.8); msg = k.take ? t('I kartong, tack! -20%') : t('På tallrik, tack! -20%'); }
      else {
        // dricks för varje perfekt pizza i rätt förpackning: mer ju snabbare (förut bara över 45 % tålamod kvar,
        // och då blev det nästan aldrig dricks för den som bakar själv och har kö)
        const frac = Math.max(0, k.patience / k.pmax);
        tip = Math.max(2, Math.round(m.price * (0.06 + 0.16 * frac + (byWaiter ? friendly * 0.02 : 0))));
      }
    } else { pay = Math.round(pay / 2); msg = t(g === 4 ? WHY.burnt : WHY.pale); }
    if (k.vip === 'fodelsedag') tip *= 3;
    vipServed(k, happy, boxOk);
    res.guests++; res.revenue += pay; res.tips += tip; cashIn(pay, k.x, popY(k));
    if (happy) {
      res.happy++;
      hearts(k);
    }
    if (!byWaiter) { if (happy) slips = 0; else slip(pz); }
    // dagliga uppdrag (0.6.0): belöningen flyger till kassan när uppdraget blir klart
    questsAfterServe(k, m, happy, tip);
    play('cash'); if (happy) play('happy', { delay: 0.35 });
    pops.add(k.x, popY(k), (happy ? t('Grazie!') + ' ' : '') + '+' + kr(pay), happy ? '#8ee03c' : '#ffd23f');
    if (tip) { res.tips -= tip; setTimeout(() => { res.tips += tip; cashIn(tip, k.x, popY(k) + 10, true); pops.add(k.x, popY(k) + 10, t('+{0} dricks', tip), '#ffd23f'); }, 250); }
    if (msg) pops.add(k.x, popY(k) + 10, msg, '#ffb0a0');
    if (k.take) { k.box = item.mark || k.wish + 1; leave(k); } else { k.state = 'eat'; k.eat = 5; k.served = pz; }
    if (tut && k.tut) { tutServed++; if (tutServed >= tutQ.length) endTut(false); else if (tutSpawned <= tutServed && tutNext <= 0) tutNext = 2.2; }
    return true;
  }

  // ---------- servitörens arbete ----------
  // servitören och kassören (s7) är samma sorts löpare: R = { w, st, item, target, home, onlyTake }
  function updWaiter(dt) { updRunner(kassor, dt); updRunner(waiter, dt); }
  function updRunner(R, dt) {
    if (!R) return;
    const W = R.w;
    W.update(dt);
    if (W.path.length) return;
    if (R.st === 'idle') {
      // en pizza på passet som någon väntar på? (kassören tar bara kartonger till Ta med-gästerna)
      for (let i = 0; i < 2; i++) {
        const it = passItems[i];
        if (!it || (it.by && it.by !== R) || (R.onlyTake && it.on !== 'kartong')) continue;
        const k = matchFor(it, R.onlyTake);
        if (k) { R.st = 'fetch'; R.target = k; it.by = R; W.walkTo(PASS_SPOTS[i], 97, () => pickUp(R, i)); return; }
      }
      if (Math.hypot(W.px - R.home[0], W.py - R.home[1]) > 3) W.walkTo(R.home[0], R.home[1]);
    }
  }
  function matchFor(it, onlyTake = false) {
    const kind = kindOf(it.pz);
    return customers.find((k) => k.state === 'sit' && k.wish === kind && k.take === (it.on === 'kartong') && !k.claimed)
      || (onlyTake ? null : customers.find((k) => k.state === 'sit' && k.wish === kind && !k.claimed));
  }
  function pickUp(R, i) {
    const it = passItems[i];
    if (!it) { R.st = 'idle'; return; }
    it.by = null;
    let k = R.target;
    if (!k || k.state !== 'sit') k = matchFor(it, R.onlyTake);
    if (!k) { R.st = 'idle'; return; }
    passItems[i] = null; R.item = it; R.st = 'carry'; k.claimed = true; R.target = k;
    const [sx, sy] = servePoint(k);
    R.w.walkTo(sx, sy, () => deliver(R));
  }
  function deliver(R) {
    const k = R.target, it = R.item;
    if (k) k.claimed = false;
    if (k && k.state === 'sit') { serveTo(k, it, true); R.item = null; R.st = 'idle'; return; }
    // kunden gick: hitta en annan, annars tillbaka till passet
    const k2 = matchFor(it, R.onlyTake);
    if (k2) { k2.claimed = true; R.target = k2; const [sx, sy] = servePoint(k2); R.w.walkTo(sx, sy, () => deliver(R)); return; }
    const free = passItems.findIndex((p) => !p);
    R.st = 'back';
    R.w.walkTo(PASS_SPOTS[Math.max(0, free)], 97, () => { const f = passItems.findIndex((p) => !p); if (f >= 0) passItems[f] = R.item; R.item = null; R.st = 'idle'; });
  }

  // ---------- rita ----------
  function drawFire(ctx) {
    const fx = OV.cx - 21;
    for (let i = 0; i < 8; i++) {
      const bx = fx + i * 2;
      const h = 3 + Math.round(3 * Math.abs(Math.sin(tm * 6.1 + i * 1.7)) + 2.5 * Math.abs(Math.sin(tm * 10.3 + i * 0.9))) + (i > 1 && i < 6 ? 2 : 0);
      const top = Math.max(archTop(bx) + 1, archTop(bx + 1) + 1, 55 - h);
      for (let y = top; y < 56; y++) {
        const f = (y - top) / Math.max(1, 56 - top);
        ctx.fillStyle = f < 0.25 ? '#b8301a' : f < 0.55 ? '#ff741c' : f < 0.82 ? '#ffc23e' : '#fff2a8';
        ctx.fillRect(bx, y, 2, 1);
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = OV.cx + 4 + ((hash(i, 1, 61) * 16) | 0), y = 54 + ((hash(i, 2, 61) * 3) | 0), sn = Math.sin(tm * 3.4 + i * 1.3);
      ctx.fillStyle = sn > 0.45 ? '#ffb048' : sn > -0.3 ? '#ff6a20' : '#a8301a';
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // elugnens insida: glödande värmeslingor (ojämnt), ugnsgallret och pizzan bakom glaset
  function drawElInside(ctx) {
    const { x0, y0, x1, y1 } = EL_GLASS;
    ctx.fillStyle = '#2a1610'; ctx.fillRect(x0, y0 + 1, x1 - x0, y1 - y0 - 1);
    const heat = oven[0] ? 1 : 0.45;
    for (const cy of [y0 + 2, y1 - 2]) for (let x = x0 + 2; x < x1 - 2; x++) {
      const v = (0.55 + 0.45 * Math.sin(tm * 2.3 + x * 0.21 + cy)) * heat;
      ctx.fillStyle = v > 0.75 ? '#ff9a3a' : v > 0.45 ? '#d8401a' : '#6a1e10';
      if (((x + (cy & 1)) & 3) !== 3) ctx.fillRect(x, cy, 1, 1);
    }
    ctx.fillStyle = '#5a4a44'; ctx.fillRect(x0 + 3, y1 - 5, x1 - x0 - 6, 1);
    if (oven[0]) { const sp = pizzaSprite(oven[0], 'E'); ctx.drawImage(sp, SLOT_X[0] - (sp.width >> 1), y1 - sp.height - 1); }
    // glaset: smutsiga strimmor
    ctx.fillStyle = 'rgba(255,240,200,.10)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x0 + 6 + i * 11, y0 + 1, 2, y1 - y0 - 1);
    if (oven[0] && stageOf(oven[0]) === 4 && Math.random() < 0.45) smoke(SLOT_X[0], EL.door0 - 1, true);
  }
  // stapeln (m6, 0.5.7): större, med en ljusgrön zon där pizzan är gyllene och en vit markör som visar hur långt den kommit
  function drawGauge(ctx, sIx) {
    const pz = oven[sIx], W = slots === 1 ? 28 : 20, x = SLOT_X[sIx] - (W >> 1), y = slots === 1 ? EL.door1 + 1 : 64;
    const TMAX = (pz?.burnT ?? T_BURN) + 2;
    const g = pz ? stageOf(pz) : 0, blink = g === 3 && (tm * 4 | 0) % 2;
    ctx.fillStyle = blink ? '#b8ffb0' : '#2a1812'; ctx.fillRect(x - 1, y - 1, W + 2, 5);
    if (!pz) { ctx.fillStyle = '#4a3a30'; ctx.fillRect(x, y, W, 3); return; }
    const ok = Math.round(W * pz.okT / TMAX), burn = Math.round(W * pz.burnT / TMAX);
    ctx.fillStyle = '#7a6a3a'; ctx.fillRect(x, y, ok, 3);
    ctx.fillStyle = '#44c050'; ctx.fillRect(x + ok, y, burn - ok, 3);
    ctx.fillStyle = '#a83a2a'; ctx.fillRect(x + burn, y, W - burn, 3);
    const p = Math.min(W, Math.round(W * pz.bake / TMAX));
    ctx.fillStyle = g < 3 ? '#f0c040' : g === 3 ? (blink ? '#e8ffe0' : '#8ef09a') : '#ff5a3a';
    ctx.fillRect(x, y, p, 2);   // den nedersta raden visar alltid zonerna
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + Math.min(W - 1, p), y - 1, 1, 5);
  }
  function drawSteam(ctx, x, y, seed) {
    for (let i = 0; i < 3; i++) {
      const ph = (tm * 0.8 + i * 0.33 + seed * 0.17) % 1;
      const sx = x - 4 + i * 4 + Math.round(Math.sin(tm * 2.3 + i * 1.7 + seed) * 1.5), sy = y - Math.round(ph * 9);
      ctx.fillStyle = `rgba(255,255,255,${(0.55 * (1 - ph)).toFixed(2)})`;
      ctx.fillRect(sx, sy, 1, 1 + (ph > 0.4 ? 1 : 0));
    }
  }
  function drawCandle(ctx, x, y, seed) {
    ctx.fillStyle = '#5a3a14'; ctx.fillRect(x - 2, y - 3, 5, 4);
    ctx.fillStyle = '#d8b060'; ctx.fillRect(x - 1, y - 3, 3, 3);
    ctx.fillStyle = '#2a6a3a'; ctx.fillRect(x, y - 5, 1, 2);
    ctx.fillStyle = '#f6f0e0'; ctx.fillRect(x, y - 8, 1, 3);
    const f = Math.sin(tm * 9 + seed * 2.1) > -0.2;
    ctx.fillStyle = '#ffd860'; ctx.fillRect(x, y - 10, 1, 2);
    ctx.fillStyle = f ? '#fff4c0' : '#ff9a30'; ctx.fillRect(x, y - 9, 1, 1);
  }
  function drawTickets(ctx) {
    customers.filter((k) => k.state === 'sit').slice(0, 5).forEach((k, i) => {
      const x = PASS.x0 + 3 + i * 10, y = 34, left = k.patience / k.pmax;
      ctx.fillStyle = 'rgba(40,30,20,0.25)'; ctx.fillRect(x + 1, y + 1, 9, 11);
      ctx.fillStyle = '#fffdf4'; ctx.fillRect(x, y, 9, 11);
      ctx.fillStyle = '#e8e2d2'; ctx.fillRect(x, y + 10, 9, 1);
      ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b'; ctx.fillRect(x, y, 9, 1);
      ctx.fillStyle = '#3e434b'; ctx.fillRect(x + 4, y - 2, 1, 2);
      const m = String(k.wish + 1);
      ctxText(ctx, SMALL, m, x + ((9 - textW(SMALL, m)) >> 1), y + 2, '#b8281e');
      if (k.take) { ctx.fillStyle = '#c89a5a'; ctx.fillRect(x + 2, y + 8, 5, 2); ctx.fillStyle = '#8a6430'; ctx.fillRect(x + 2, y + 9, 5, 1); }
      else { ctx.fillStyle = '#aeb6c2'; ctx.fillRect(x + 2, y + 9, 5, 1); ctx.fillStyle = '#6e7684'; ctx.fillRect(x + 3, y + 8, 3, 1); }
    });
  }
  const sour = (k) => k.state === 'sit' && !k.tut && k.patience < 10;
  // a5 (0.6.4): ett litet åskmoln med blixt över gästen som tröttnar
  function drawCloud(ctx, x, y) {
    const rows = ['..aaa....', '.abbbaa..', 'abbbbbba.', 'abbbbbbba', '.aaaaaaa.'];
    rows.forEach((r, j) => { for (let i = 0; i < 9; i++) { const c = r[i]; if (c === '.') continue; ctx.fillStyle = c === 'a' ? '#2a2630' : '#5a5662'; ctx.fillRect(x + i, y + j, 1, 1); } });
    if ((tm * 6 | 0) % 4 === 0) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 4, y + 5, 1, 1); ctx.fillRect(x + 3, y + 6, 1, 1); ctx.fillRect(x + 4, y + 7, 1, 1); ctx.fillRect(x + 3, y + 8, 1, 1); }
  }
  function drawOrderBubble(ctx, k) {
    const hold = carry || waiter?.item;
    const hot = !!carry && carry.on !== 'spade' && kindOf(carry.pz) === k.wish && (carry.on === 'kartong') === k.take && stageOf(carry.pz) === 3;
    const nudge = hot && (tm * 4 | 0) % 2 ? 1 : 0;
    // m16 (0.5.11): de sista 10 sekunderna blinkar bubblan rött, innan gästen går hem
    const fr = hot || (sour(k) && (tm * 3 | 0) % 2 ? 'warn' : false);
    let ix, iy;
    const D = bubbleDims(k), iw = D.iw;
    if (lowRow(k)) { const [bx0, by0] = bubbleRect(k); [ix, iy] = bubbleSide(ctx, bx0 - nudge, by0, iw, D.ih, fr); }
    else [ix, iy] = bubble(ctx, Math.round(k.x), tipOf(k) - nudge, iw, D.ih, fr);
    if (k.vip) {   // s4: specialgästens lapp ovanför bubblan
      const l = t(VIP[k.vip].tag), lw = textW(SMALL, l) + 6, lx = Math.max(1, Math.min(FW - lw - 1, ix + (iw >> 1) - (lw >> 1))), ly = iy - 11;
      ctx.fillStyle = '#17151a'; ctx.fillRect(lx, ly, lw, 9);
      ctx.fillStyle = '#5a3a10'; ctx.fillRect(lx + 1, ly + 1, lw - 2, 7);
      ctxText(ctx, SMALL, l, lx + 3, ly + 2, GOLD);
    }
    // «1 MARGHERITA»
    const w1 = textW(SMALL, D.n1), gap = w1 + 2 + textW(SMALL, D.name) + 2 <= iw ? 2 : 1, nm = fit(D.name, iw - w1 - gap - 2), wn = w1 + gap + textW(SMALL, nm), x1 = ix + ((iw - wn) >> 1);
    ctxText(ctx, SMALL, D.n1, x1, iy + 2, '#b8281e');
    ctxText(ctx, SMALL, nm, x1 + w1 + gap, iy + 2, '#2a1c1e');
    // «Äter här» med tallrik eller «Ta med» med kartong
    const ic = k.take ? ICON.box : ICON.plate, l3 = fit(D.l3, iw - ic.width - 5), w3 = textW(SMALL, l3);
    const x3 = ix + ((iw - ic.width - 3 - w3) >> 1);
    ctx.drawImage(ic, x3, iy + 9 + ((5 - ic.height) >> 1));
    ctxText(ctx, SMALL, l3, x3 + ic.width + 3, iy + 9, k.take ? '#8a4a10' : '#1f5f8f');
    const left = Math.max(0, Math.min(1, k.patience / k.pmax)), bw = iw - 4;
    ctx.fillStyle = '#cfc6b2'; ctx.fillRect(ix + 2, iy + 16, bw, 2);
    ctx.fillStyle = left > 0.5 ? '#45b964' : left > 0.27 ? '#f0b429' : '#d9433b';
    ctx.fillRect(ix + 2, iy + 16, Math.max(1, Math.round(bw * left)), 2);
    if (k.patience < 9 && Math.sin(tm * 6) > 0) {
      const mx = lowRow(k) ? ix - 4 : ix + iw - 1;
      ctx.fillStyle = '#17151a'; ctx.fillRect(mx, iy - 4, 5, 10);
      ctx.fillStyle = '#d9433b'; ctx.fillRect(mx + 1, iy - 3, 3, 5); ctx.fillRect(mx + 1, iy + 3, 3, 2);
    }
    void hold;
  }
  const carrySprite = (c) => (c.on === 'spade' ? spadeSprite(c.pz, owns('starter')) : c.on === 'tallrik' ? plateSprite(c.pz) : boxSprite(c.mark || '?'));
  function personDrawable(ctx, W, look, carrying, list) {
    const walking = W.path.length > 0 || W.keyMove;
    const frame = carrying ? (walking ? [7, 9, 8, 9][Math.floor(tm * 8.5) % 4] : 9) : walking ? WALK_SEQ[Math.floor(tm * 8.5) % 4] : (Math.sin(tm * 2) > 0.9 ? 4 : 0);
    list.push({ fy: W.py, draw: () => drawPerson(ctx, W.px, W.py, look, W.dir, frame) });
  }
  function drawCarry(ctx, W, item, list) {
    const sp = carrySprite(item), dir = W.dir;
    const ox = dir === 'left' ? -9 : dir === 'right' ? 9 : 0;
    const x = Math.round(W.px) + ox - (sp.width >> 1), y = Math.round(W.py) - 12 - (sp.height - 1);
    list.push({ fy: W.py + (dir === 'up' ? -0.01 : 0.01), draw: () => { ctx.drawImage(sp, x, y); if (item.on !== 'kartong' && item.pz.bake > 0) drawSteam(ctx, x + (sp.width >> 1), y + 2, 1); } });
  }
  const clockText = () => {
    const mins = Math.min(1, dayT() / DAY_SECONDS) * (CLOSE_H - OPEN_H) * 60;
    const h = OPEN_H + Math.floor(mins / 60), m = Math.floor(mins % 60);
    return `${h}:${String(m).padStart(2, '0')}`;
  };

  // ---------- guiden och receptkortet ----------
  const ML = menuLayout(menu), menuPitch = ML.pitch, menuHt = ML.h;   // som paintDining i room.js
  const onMenu = (x, y) => x >= MENU.x && x < MENU.x + MENU.w && y >= MENU.y && y < MENU.y + menuHt;
  function spawnTut(now) { const q = tutQ[tutSpawned]; if (!q) return; const k = spawn(now, q.wish, q.take); if (k) { k.tut = true; tutSpawned++; } else tutNext = 1; }
  function endTut(skipped) {
    if (!tut) return;
    tut = false; tutNext = 0; s.guideDone = true; s.guideAgain = false; G.persist();
    for (const k of customers) k.tut = false;
    G.st8?.(skipped ? 'guide_hoppad' : 'guide_klar');
    // m12 (0.5.9): ett tydligt slut – en egen ruta överst, klockan blinkar grönt och en klocka ringer in öppningen
    if (!skipped) { doneCard = 3.4; play('happy'); play('bell', { delay: 0.5 }); }
    custIn = 2.5;
  }
  // stämmer det som ligger på pizzan med receptet (så långt den har kommit)?
  const fits = (pz, r) => (!pz.sauce || pz.sauce === r.sauce) && (!pz.cheese || pz.cheese === r.cheese) && pz.tops.every((x) => r.tops.includes(x));
  const complete = (pz, r) => pz.sauce === r.sauce && pz.cheese === r.cheese && r.tops.every((x) => pz.tops.includes(x)) && pz.tops.length === r.tops.length;
  // gästen guiden hjälper till med: den som väntar på det du redan gör, annars den som har minst tålamod kvar
  // gästerna som redan har en pizza i ugnen (m6): en pizza per gäst, den med minst tålamod först
  function coveredSet(sit) {
    const C = new Set();
    for (const o of oven) {
      if (!o) continue;
      const k = sit.find((c) => !C.has(c) && kindOf(o) === c.wish);
      if (k) C.add(k);
    }
    return C;
  }
  function focusCust() {
    const sit = customers.filter((k) => k.state === 'sit').sort((a, b) => a.patience / a.pmax - b.patience / b.pmax);
    if (!sit.length) return null;
    const C = coveredSet(sit);
    if (carry) {
      const w = carry.pz, packed = carry.on !== 'spade';
      const ok = (k) => (w.bake > 0 ? kindOf(w) === k.wish : fits(w, menu[k.wish]));
      return sit.find((k) => ok(k) && (!packed || k.take === (carry.on === 'kartong'))) || sit.find(ok) || sit[0];
    }
    if (bench) {
      const ok = (k) => fits(bench, menu[k.wish]);
      return sit.find((k) => ok(k) && !C.has(k)) || sit.find(ok) || sit[0];
    }
    // ingen pizza i händerna eller på bänken: en färdig pizza i ugnen går först, annars nästa gäst utan pizza
    const done = oven.find((o) => o && stageOf(o) >= 3);
    if (done) return sit.find((k) => kindOf(done) === k.wish) || sit[0];
    return sit.find((k) => !C.has(k)) || sit[0];
  }
  function guideStep(k) {
    const r = menu[k.wish];
    const binT = (id, msg) => { const b = binById(id); return { x: b ? b.x : WS.x, y: 107, msg: msg || t('Tryck på {0}', binName(id)), lbl: binName(id) }; };
    const ovenT = (msg, lbl = t('Ugnen')) => ({ x: SLOT_X[0], y: slots === 1 ? EL.door0 : 42, msg, lbl });
    const trashT2 = (msg) => ({ x: 11, y: 71, msg, lbl: t('Släng') });
    if (carry) {
      const pz = carry.pz;
      if (carry.on === 'spade') {
        if (pz.bake <= 0) return complete(pz, r) ? ovenT(t('In i ugnen!')) : trashT2(t('Fel pålägg: släng den i soptunnan'));
        if (kindOf(pz) !== k.wish) return trashT2(t('Ingen vill ha den: släng den'));
        if (stageOf(pz) === 4) return trashT2(t('Bränd: släng den och baka en ny'));
        return k.take ? { x: PASS.boxes, y: 59, msg: t('Ta med: packa den i en kartong'), lbl: t('Kartong') } : { x: PASS.plates, y: 59, msg: t('Äter här: lägg den på en tallrik'), lbl: t('Tallrik') };
      }
      if (kindOf(pz) !== k.wish) return trashT2(t('Fel pizza: släng den'));
      const [bx0, by0, bx1, by1] = bubbleRect(k);
      return { x: (bx0 + bx1) >> 1, y: by0 - 1, below: by1, msg: t('Ge pizzan till gästen'), lbl: t('Servera!') };
    }
    // en gyllene eller bränd pizza i ugnen går före allt annat (annars bränns den medan bagaren gör nästa)
    const done = oven.findIndex((o) => o && stageOf(o) >= 3);
    if (done >= 0) return ovenT(stageOf(oven[done]) === 3 ? t('Gyllene! Tryck på ugnen nu') : t('Bränd! Ta ut den'), t('Ta ut!'));
    if (bench) {
      if (!fits(bench, r)) return { x: WS.x, y: 103, msg: t('Fel pålägg: ta pizzan och släng den'), lbl: t('Ta pizzan') };
      if (r.sauce && !bench.sauce) return binT(r.sauce);
      if (r.cheese && !bench.cheese) return binT(r.cheese);
      const miss = r.tops.find((x) => !bench.tops.includes(x));
      if (miss) return binT(miss);
      return oven.some((o) => !o) ? ovenT(t('Klar! Tryck på ugnen')) : ovenT(t('Vänta tills ugnen är ledig'), t('Vänta …'));
    }
    const baking = oven.some(Boolean);
    const sit = customers.filter((c) => c.state === 'sit');
    if (!coveredSet(sit).has(k)) return binT('deg', baking ? t('Medan ugnen gräddar: börja på nästa') : t('Ta en deg'));
    return ovenT(t('Vänta tills stapeln blir grön'), t('Vänta …'));
  }

  // vilka ingredienser som redan är på (för bockarna i rutan)
  function doneSet(k) {
    const r = menu[k.wish], D = new Set();
    const w = carry?.pz || bench || oven.find(Boolean);
    if (!w || (w.bake > 0 ? kindOf(w) !== k.wish : !fits(w, r))) return D;
    D.add('deg'); if (w.sauce) D.add(w.sauce); if (w.cheese) D.add(w.cheese); for (const x of w.tops) D.add(x);
    return D;
  }
  function drawArrow(ctx, x, y, lbl = '', below = null) {
    const b = Math.round(Math.abs(Math.sin(tm * 5)) * 3);
    const w = Math.max(18, textW(SMALL, lbl) + 6), keep = guardRects();
    const over = (cx, cy, cw, ch) => keep.some((r) => cx < r.x + r.w && cx + cw > r.x && cy < r.y + r.h && cy + ch > r.y);
    const hit = (cx, cy) => cx < 1 || cx + w > FW - 1 || cy < 20 || over(cx, cy, w, 9);
    // a2 (0.6.1): pilen och ordet läggs aldrig över menytavlans eller ugnens text. Ligger målet under tavlan (bubblan
    // vid övre bordsraden) pekar pilen underifrån, annars hamnar ordet till vänster eller höger om pilen.
    const up = below != null && over(x - 7, y - 16 - b, 14, 16);
    const ay = up ? below + 1 : y - 16;   // pilens överkant
    const rows = up ? ['...X...', '..XOX..', '.XOOOX.', 'XXXOXXX', '..XOX..', '..XOX..', '..XOX..', '..XXX..'] : ['..XXX..', '..XOX..', '..XOX..', '..XOX..', 'XXXOXXX', '.XOOOX.', '..XOX..', '...X...'];
    // dubbel storlek, så att den syns på telefonen
    rows.forEach((row, j) => { for (let i = 0; i < 7; i++) { const ch = row[i]; if (ch === '.') continue; ctx.fillStyle = ch === 'X' ? '#17151a' : GOLD; ctx.fillRect(x - 7 + i * 2, ay + (up ? b : -b) + j * 2, 2, 2); } });
    // ett kort ord vid pilen (som i Café Tycoon); ordet och pilen är en knapp som gör samma sak som att trycka på målet
    let lx = Math.max(1, Math.min(FW - w - 1, x - (w >> 1))), ly = up ? ay + 18 + b : Math.max(20, y - 27 - b);
    if (!up && hit(lx, ly)) {
      const alt = [[x - 10 - w, y - 14 - b], [x + 10, y - 14 - b], [lx, y + 3]].find(([cx, cy]) => !hit(cx, cy));
      if (alt) [lx, ly] = alt;
    }
    const d = ui.pressed === 'guidestep' ? 1 : 0;
    ctx.fillStyle = 'rgba(23,21,26,.92)'; ctx.fillRect(lx, ly + d, w, 9);
    ctx.fillStyle = GOLD; ctx.fillRect(lx, ly + 8 + d, w, 1);
    ctxText(ctx, SMALL, lbl, lx + ((w - textW(SMALL, lbl)) >> 1), ly + 2 + d, GOLD);
    // tryckytan täcker både pilen och ordet, var ordet än ligger
    const rx0 = Math.min(lx, x - 9), ry0 = Math.min(ly - 2, ay - 2), rx1 = Math.max(lx + w, x + 9), ry1 = Math.max(ly + 9, ay + 16);
    ui.add('guidestep', rx0, ry0, rx1 - rx0 + 2, ry1 - ry0 + 2);
  }
  const guardRects = () => [
    { x: MENU.x, y: MENU.y, w: MENU.w, h: menuHt },
    slots === 1 ? { x: EL.x0 + 34, y: EL.top + 2, w: 32, h: 9 } : { x: OV.cx - 12, y: 31, w: 24, h: 10 },
  ];
  const guideW = (l) => Math.max(40, textW(SMALL, l) + 8);   // «Rehber kapalı», «Samouczek wył.» är bredare än 40
  function drawGuide(ctx) {
    // Guide-knappen (0.5.2): uppe till vänster under remsan, 26 spelpixlar hög (43 punkter), ute ur hemlinjens zon
    const help = helpOn();
    if (!guideOn() && !help) { btn(ctx, 'guide', 3, 22, guideW(t('Guide av')) + 8, 26, t('Guide av'), { style: 'paper', font: SMALL }); return; }
    const k = focusCust();
    let step = null;
    if (k) step = guideStep(k);
    // rutan nere till vänster: vad gästen vill ha + bockar
    const x0 = 4, y0 = 142, w = 214;
    const r = k ? menu[k.wish] : null;
    let h = 14;
    const chips = [];
    if (r) {
      const D = doneSet(k);
      let cx = x0 + 6, cy = y0 + 16;
      for (const id of needs(r)) {
        const nm = binName(id), cw = textW(SMALL, nm) + 8;
        if (cx + cw > x0 + w - 4) { cx = x0 + 6; cy += 8; }
        chips.push({ id, nm, x: cx, y: cy, done: D.has(id) });
        cx += cw + 2;
      }
      h = cy - y0 + 10 + 9;
    }
    ctx.fillStyle = 'rgba(23,21,26,0.9)'; ctx.fillRect(x0, y0, w, h);
    ctx.fillStyle = '#3a3440'; ctx.fillRect(x0, y0, w, 1);
    if (r) {
      const sp = pizzaSprite(perfect(r), 'B');
      ctx.drawImage(sp, x0 + 2, y0 + 1);
      const head = t('Gästen vill ha {0} {1}', k.wish + 1, r.name.toUpperCase()) + '  ' + (k.take ? t('(ta med)') : t('(äter här)'));
      ctxText(ctx, SMALL, head, x0 + 24, y0 + 4, '#f4f1ea');
      for (const c of chips) {
        ctx.fillStyle = c.done ? '#2f8f46' : '#5a5660'; ctx.fillRect(c.x, c.y, 5, 5);
        if (c.done) { ctx.fillStyle = '#ffffff'; ctx.fillRect(c.x + 1, c.y + 2, 1, 1); ctx.fillRect(c.x + 2, c.y + 3, 1, 1); ctx.fillRect(c.x + 3, c.y + 2, 1, 1); ctx.fillRect(c.x + 4, c.y + 1, 1, 1); }
        ctxText(ctx, SMALL, c.nm, c.x + 7, c.y, c.done ? '#7ac88a' : '#e8dcc0');
      }
      if (step) ctxText(ctx, SMALL, step.msg, x0 + 6, y0 + h - 9, Math.sin(tm * 4) > -0.6 ? GOLD : '#c8a830');
    } else ctxText(ctx, SMALL, tut ? t('Nästa gäst är på väg in …') : t('Väntar på gäster …'), x0 + 6, y0 + 4, '#e8dcc0');
    if (step) drawArrow(ctx, step.x, step.y, step.lbl, step.below);
    if (tut) {
      const n = t('Gäst {0} av {1}', Math.min(tutServed + 1, tutQ.length), tutQ.length);
      ctxText(ctx, SMALL, n, x0 + w - 4 - textW(SMALL, n), y0 + h - 9, '#8ad8ff');
      const sw = Math.max(76, textW(SMALL, t('Hoppa över guiden')) + 10);
      btn(ctx, 'skipguide', 3, 22, sw, 26, t('Hoppa över guiden'), { style: 'paper', font: SMALL });
      txt(ctx, t('Klockan står still under guiden'), x0 + 2, y0 + h + 3, '#fff4c0', { shadow: '#17151a' });
    } else if (help) {
      btn(ctx, 'guide', 3, 22, guideW(t('Guide av')) + 8, 26, t('Guide av'), { style: 'paper', font: SMALL });
      txt(ctx, t('Två fel i rad: pilen hjälper dig en stund'), x0 + 2, y0 + h + 3, '#fff4c0', { shadow: '#17151a' });
    } else btn(ctx, 'guide', 3, 22, guideW(t('Guide på')) + 8, 26, t('Guide på'), { style: 'paper', font: SMALL, sel: true });
  }
  // receptkortet: alla pizzorna på menyn och vad som finns på dem
  function drawCard(ctx) {
    dim(ctx, 0.6);
    // fler än sju pizzor: tätare rader (namn och pålägg på var sin tunn rad), utan underrubriken
    const tight = menu.length > 7, rowH = tight ? 13 : menu.length > 5 ? 17 : 22, top = tight ? 22 : 32;
    const w = 300, h = top + 12 + menu.length * rowH + 16, x = (FW - w) >> 1, y = Math.max(tight ? 4 : 20, (FH - h) >> 1);
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, card.intro ? t('Välkommen! Så här bakar du menyns pizzor') : t('Menyn: vad som finns på pizzorna'), x + 10, y + 9, GOLD, { font: UBIG });
    if (!tight) txt(ctx, t('Varje pizza: deg, sås, ost och pålägg. Sedan in i ugnen tills den är gyllene.'), x + 10, y + 21, CHALK_DIM);
    menu.forEach((m, i) => {
      const ry = y + top + i * rowH;
      if (i === card.sel) { ctx.fillStyle = 'rgba(255,210,63,.12)'; ctx.fillRect(x + 6, ry - 2, w - 12, rowH - 1); }
      const sp = pizzaSprite(perfect(m), tight ? 'B' : 'C');
      ctx.drawImage(sp, x + 10 + (tight ? 3 : 0), ry + ((rowH - 4 - sp.height) >> 1));
      txt(ctx, `${i + 1}  ${m.name.toUpperCase()}`, x + 40, ry + (tight ? 0 : 1), GOLD);
      txt(ctx, kr(m.price), x + w - 12 - textW(SMALL, kr(m.price)), ry + (tight ? 0 : 1), GOLD);
      const parts = needs(m).map((id) => binName(id));
      wrap(parts.join(' + '), w - 56).slice(0, rowH > 17 ? 2 : 1).forEach((l, j) => txt(ctx, l, x + 40, ry + (tight ? 6 : 9) + j * 7, CHALK));
    });
    txt(ctx, card.intro ? t('Äter här = tallrik · Ta med = kartong · Tryck för att börja') : t('Äter här = tallrik · Ta med = kartong · Tryck för att stänga'), x + (w >> 1), y + h - 13, CHALK_DIM, { align: 'center' });
  }

  function openMenuCard(x, y) {
    const row = Math.max(0, Math.floor((y - MENU.y - 12) / menuPitch)), col = ML.cols === 2 && x >= MENU.x + (MENU.w >> 1) ? 1 : 0;
    card = { sel: Math.max(0, Math.min(menu.length - 1, col * ML.rows + Math.min(row, ML.rows - 1))) }; hover = null; playRaw('click');
  }
  // ett tryck i köket: gäst, station eller golv (för värden själv och för en besökares tryck via withB)
  function tapAt(x, y) {
    if (picker) { picker = null; }
    if (onMoped(x, y) && !customerAt(x, y)) { walker.walkTo(30, 184, mopedTap); return; }
    const k = customerAt(x, y);
    if (k) { serveWalk(k); return; }
    const sn = stationAt(x, y);
    if (sn) { doStation(sn); return; }
    if (y > 20) walker.walkTo(x, y);
  }

  // ---------- dagens slut ----------
  function finish() {
    if (finished) return;
    finished = true;
    if (demo) { G.goto('flerspelare', { msg: t('Bra bakat! Dagen hos {0} är slut', demo.namn) }); return; }
    if (moped) mopedHome();   // s3: mopeden som är ute när dagen tar slut lämnar pizzan och pengarna räknas
    const row = endDay(s, { ...res, stock });
    const quests = !gast && row.day >= 2 ? questDayEnd(s, row) : [];
    for (const q of quests) G.st8?.('uppdrag_' + q.id);
    G.persist();
    // statistik: första dagen är introduktionen (intro_klar), första dagen med vinst är första vinsten (forsta_vinst)
    if (s.day === 2) G.st8?.('intro_klar');
    if (s.day >= 2 && s.day <= 8) G.st8?.('dag_' + (s.day - 1) + '_klar');   // p2: hela första veckan (dag_1_klar … dag_7_klar)
    if (row.profit > 0 && !s.wonOnce) { if (s.history.filter((r) => r.profit > 0).length === 1) G.st8?.('forsta_vinst'); s.wonOnce = true; G.persist(); }
    if (row.stars === 5 && s.fiveStarDays === 1) { G.st8?.('fem_stjarnor'); G.happy?.('5stjarnor'); }   // glatt ögonblick: första 5-stjärniga dagen
    G.dayDone?.(row);   // notiserna: dagar i rad, och lov att skicka notiser efter första dagen med vinst (js/notify.js)
    G.goto('evening', { row, quests });
  }

  // Restaurangsorlet (Carl 16 dec: «på senare banor när det är många gäster, inte i början – första banorna lugnare»):
  // bara i Kvarterspizzerian och senare, aldrig i Hålet i väggen. Hörs så fort en gäst är inne och växer till fullt vid
  // sex gäster (bord + kö); tonas ut när gästerna går vid stängning.
  const crowdAt = () => {
    if (stageN < 2) return 0;
    const n = customers.filter((k) => k.state !== 'leave' && k.state !== 'gone').length;
    return n ? Math.min(1, 0.5 + 0.5 * n / 6) : 0;
  };
  // NAMN OCH LAGER PÅ FACKEN (0.5.2, rapporten u3): lagret står på facket (rött kryss när det är slut) och namnet
  // på bänkfronten under. Får namnen inte plats bredvid varandra står vartannat på en andra rad. De tomma facken
  // står i ett grått fält med «N tomma» och var man köper (grossisten i kvällsmenyn).
  function drawBenchLabels(ctx) {
    const front = ISL.front;
    const vis = BINS.filter((b) => !b.tom).sort((a, b) => a.x - b.x);
    const names = vis.map((b) => binName(b.id));
    const fieldsL = (x) => Math.max(ISL.x0 + 1, ...BENCH_FIELDS.filter((f) => f.x1 <= x).map((f) => f.x1 + 1));
    const fieldsR = (x) => Math.min(ISL.x1 - 1, ...BENCH_FIELDS.filter((f) => f.x0 >= x).map((f) => f.x0 - 1));
    const room = (i, step) => {
      const b = vis[i], L = vis[i - step], R = vis[i + step];
      const l = Math.max(fieldsL(b.x), L ? (L.x + b.x) / 2 : -1e9), r = Math.min(fieldsR(b.x), R ? (R.x + b.x) / 2 : 1e9);
      return Math.floor(2 * Math.min(b.x - l, r - b.x)) - 1;
    };
    const single = vis.every((b, i) => textW(SMALL, names[i]) <= room(i, 1));
    vis.forEach((b, i) => {
      const nm = fit(names[i], room(i, single ? 1 : 2)), w = textW(SMALL, nm);
      const y = single ? front + 5 : front + 2 + (i % 2) * 7;
      const x = Math.round(b.x - w / 2);
      ctx.fillStyle = 'rgba(20,12,10,.55)'; ctx.fillRect(x - 1, y - 1, w + 2, 7);
      ctxText(ctx, SMALL, nm, x, y, '#f4e8cc');
      // lagret på facket
      const n = stock[b.id], col = n <= 0 ? '#ff6a6a' : n < 4 ? '#ffd23f' : '#fff8ec';
      const sN = String(Math.min(99, Math.max(0, n))), sw = textW(SMALL, sN);
      const by = b.id === 'deg' ? 116 : 115;
      ctx.fillStyle = 'rgba(23,21,26,.82)'; ctx.fillRect(b.x - (sw >> 1) - 1, by, sw + 2, 7);
      ctxText(ctx, SMALL, sN, b.x - (sw >> 1), by + 1, col);
      if (n <= 0) { ctx.fillStyle = 'rgba(200,40,40,.85)'; for (let d = 0; d < 7; d++) { ctx.fillRect(b.x - 3 + d, 108 + d, 1, 1); ctx.fillRect(b.x + 3 - d, 108 + d, 1, 1); } }
    });
    for (const f of BENCH_FIELDS) {
      const cx = (f.x0 + f.x1) >> 1, inner = f.x1 - f.x0 - 2;
      const a = fit(t('{0} tomma', f.ids.length), inner), b2 = fit(t('Grossisten'), f.x1 - f.x0 + 6);
      ctxText(ctx, SMALL, a, cx - (textW(SMALL, a) >> 1), 113, '#3a3630');
      const w2 = textW(SMALL, b2), y2 = front + 5;
      ctx.fillStyle = 'rgba(20,12,10,.55)'; ctx.fillRect(cx - (w2 >> 1) - 1, y2 - 1, w2 + 2, 7);
      ctxText(ctx, SMALL, b2, cx - (w2 >> 1), y2, '#c8bca0');
    }
  }
  // pausrutan (0.5.0): Fortsätt, receptkortet, butiken, ljud, sorl och Till start (dagen börjar om från morgonen)
  function drawLastOrder(ctx) {
    if (lastSign > 0) {
      const a = Math.min(1, lastSign / 0.4, (3.2 - lastSign) / 0.2), w = 220, h = 38, x = (FW - w) >> 1, y = 24;
      ctx.globalAlpha = Math.max(0, a);
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, t('Sista beställningen!'), FW >> 1, y + 7, GOLD, { font: UBIG, align: 'center', shadow: '#3a2a10' });
      txt(ctx, fit(t('Inga nya gäster. Vi stänger om 20 sekunder'), w - 12), FW >> 1, y + 23, '#f4dca0', { align: 'center' });
      ctx.globalAlpha = 1;
      return;
    }
    if (!lastShown) return;
    // en liten skylt under remsan tills dagen är slut
    const l = overtime ? t('Stängt: de som beställt får sin pizza') : t('Sista beställningen');
    const w = textW(SMALL, l) + 10, x = (FW - w) >> 1, y = 21;
    ctx.fillStyle = '#17151a'; ctx.fillRect(x, y, w, 11);
    ctx.fillStyle = overtime ? '#7a1a22' : '#5a3a10'; ctx.fillRect(x + 1, y + 1, w - 2, 9);
    ctxText(ctx, SMALL, l, x + 5, y + 3, overtime && (tm * 2 | 0) % 2 ? '#ffffff' : '#ffd23f');
  }
  function drawDoneCard(ctx) {
    const a = Math.min(1, doneCard / 0.4, (3.4 - doneCard) / 0.2), w = 220, h = 38, x = (FW - w) >> 1, y = 24;
    ctx.globalAlpha = Math.max(0, a);
    ctx.drawImage(chalkboard(w, h), x, y);
    const t1 = t('Bra jobbat!'), t2 = fit(t('Nu öppnar vi på riktigt. Klockan går!'), w - 12);
    txt(ctx, t1, FW >> 1, y + 7, GOLD, { font: UBIG, align: 'center', shadow: '#3a2a10' });
    txt(ctx, t2, FW >> 1, y + 23, '#8ee03c', { align: 'center' });
    ctx.globalAlpha = 1;
  }
  function drawPause(ctx) {
    dim(ctx, 0.6);
    ui.add('pausblock', 0, 0, FW, FH);
    const w = 232, h = 170, x = (FW - w) >> 1, y = 28;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Paus'), x + 10, y + 9, GOLD, { font: UBIG });
    txt(ctx, t('Dag {0}', s.day) + '  ' + clockText(), x + w - 10, y + 10, CHALK_DIM, { align: 'right' });
    const bw = (w - 26) >> 1, c1 = x + 10, c2 = x + w - 10 - bw;
    btn(ctx, 'p:fortsatt', c1, y + 26, w - 20, 27, t('Fortsätt'), { style: 'tomato', font: UBIG, icon: ICONS.arrow });
    btn(ctx, 'p:recept', c1, y + 59, bw, 27, t('Receptkortet'), { style: 'paper', font: SMALL });
    btn(ctx, 'p:butik', c2, y + 59, bw, 27, t('Butiken'), { style: 'paper', font: SMALL, icon: ICONS.coin });
    btn(ctx, 'p:ljud', c1, y + 92, bw, 27, isMuted() ? t('Ljud av') : t('Ljud på'), { style: 'paper', font: SMALL, icon: isMuted() ? ICONS.soundOff : ICONS.sound, sel: !isMuted() });
    btn(ctx, 'p:sorl', c2, y + 92, bw, 27, isSorl() ? t('Sorl på') : t('Sorl av'), { style: 'paper', font: SMALL, icon: isSorl() ? ICONS.crowd : ICONS.crowdOff, sel: isSorl() });
    btn(ctx, 'p:start', c1, y + 125, w - 20, 27, t('Till startskärmen'), { style: 'paper', font: SMALL, sub: t('Dagen börjar om från morgonen') });
  }
  const api = {
    name: 'day',
    update(dt) {
      tickCash(dt);
      if (card || paused) { loop('fras', 0); return; }   // receptkortet och pausen pausar dagen
      pops.update(dt); updParts(dt);
      loop('fras', !closing && oven.some((o) => o) ? 1 : 0);   // ugnen fräser medan något gräddas
      crowdLevel(crowdAt());
      if (closing) {
        doneT += dt;
        for (const k of customers) if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        if (doneT > 2.7) finish();   // a4 (0.6.3): skylten vänds, ljuset dämpas, sedan kvällen
        return;
      }
      tm += dt;
      if (doneCard > 0) doneCard -= dt;
      if (tut) { tutT += dt; if (tutNext > 0) { tutNext -= dt; if (tutNext <= 0) spawnTut(false); } }
      if (outOfStockT > 0) outOfStockT -= dt;
      // m17: skylten «Sista beställningen» 20 s före stängning
      if (!lastShown && !tut && dayT() > DAY_SECONDS - LAST_ORDER) { lastShown = true; if (dayT() < DAY_SECONDS - 5) { lastSign = 3.2; play('bell'); } }
      if (lastSign > 0) lastSign -= dt;
      // efter 14:00 får gästerna som redan beställt vänta på sin pizza (bara när man bakar själv)
      const waiting = customers.some((k) => k.state === 'sit' || k.state === 'walk');
      if (dayT() >= DAY_SECONDS && waiting && !noOvertime && !others.length && !gast && !demo && dayT() < DAY_SECONDS + OVERTIME) {
        if (!overtime) { overtime = true; lastSign = 0; play('bell'); G.st8?.('overtid'); }
      } else if (dayT() >= DAY_SECONDS) {
        closing = true;
        // gäster som satt kvar när det stängde räknas för sig – de gick inte hem av sig själva
        for (const k of customers) if (k.state === 'sit' || k.state === 'walk') { res.closed++; leave(k); }
        play('bell');
        return;
      }
      // tangentstyrning
      const kx = (G.keys.right ? 1 : 0) - (G.keys.left ? 1 : 0), ky = (G.keys.down ? 1 : 0) - (G.keys.up ? 1 : 0);
      if (kx || ky) walker.step(kx, ky, dt); else walker.keyMove = false;
      walker.update(dt);
      updWaiter(dt);
      updBagare(dt);
      updDelivery(dt);
      updVip();
      if (vipSign && (vipSign.t -= dt) <= 0) vipSign = null;
      if (workT > 0) workT -= dt;
      if (trashT > 0) trashT -= dt;
      // ugnen gräddar
      for (let i = 0; i < slots; i++) {
        const pz = oven[i];
        if (!pz) continue;
        const a = stageOf(pz);
        pz.bake += dt;
        const b = stageOf(pz);
        if (a < 3 && b === 3) { play('ok'); pops.add(SLOT_X[i], OVEN_POP_Y, t('Klar!'), '#8ee03c'); }
        if (a < 4 && b === 4) { play('burnt'); pops.add(SLOT_X[i], OVEN_POP_Y, t('Bränns!'), '#ff6a6a'); }
        if (slots === 2 && b === 4 && Math.random() < dt * 18) smoke(SLOT_X[i], archTop(SLOT_X[i]) + 1, true);
        if (a < 4 && b === 4) for (let j = 0; j < 7; j++) smoke(SLOT_X[i], slots === 1 ? EL.door0 - 1 : archTop(SLOT_X[i]) + 1, true);   // ett svart moln när den bränns
      }
      if (slots === 2 && Math.random() < dt * 2.5) parts.push({ k: 'spark', x: OV.cx - 18 + Math.random() * 10, y: 52, vx: Math.random() * 8 - 2, vy: -10 - Math.random() * 6, life: 0.6, age: 0 });
      for (const p of parts) if (p.k === 'spark' && p.y < archTop(Math.round(p.x)) + 1) p.age = p.life;
      // lysröret blinkar (steg 1)
      if (stageN === 1) {
        flickT -= dt;
        if (flickT <= 0) { flick = 0.08 + Math.random() * 0.25; tubeOff = (Math.random() * TUBES.length) | 0; flickT = 2.5 + Math.random() * 6; play('buzz'); }
        if (flick > 0) flick -= dt;
      }
      // nya kunder: tätare mot lunchen, och tätare med bättre meny och större lokal
      if (!tut) custIn -= dt;
      // sista beställningen 20 s före stängning: ingen ny gäst som ändå inte hinner få sin pizza
      if (custIn <= 0 && dayT() > DAY_SECONDS - LAST_ORDER) custIn = 1e9;
      if (custIn <= 0) {
        const avgStars = menu.reduce((a, m) => a + GROUPS.reduce((b, g) => b + starsFor(m, g.id, m.price) * g.share, 0), 0) / menu.length;
        const busy = Math.sin(Math.min(1, dayT() / DAY_SECONDS) * Math.PI);   // lunchrusningen mitt på dagen
        custIn = (10.5 - 3.5 * busy + Math.random() * 3) * (1.25 - 0.1 * (avgStars - 3)) * (stageN >= 2 ? 0.82 : 1) * (others.length ? 0.72 : 1);   // fler bagare, fler gäster
        spawn(false);
      }
      const pf = 1 - friendly * 0.04;
      for (const k of customers) {
        if (k.state === 'walk' || k.state === 'leave') stepCust(k, dt);
        else if (k.state === 'sit') {
          if (!k.tut) k.patience -= dt * pf * (k.take && kassor ? 0.7 : 1);   // s7: Ta med-gästerna väntar lugnare hos kassören
          if (k.patience <= 0) { k.angry = true; leave(k); res.left++; if (!gast) G.st8?.('gast_gick_hem'); if (k.vip === 'fotboll') vipServed(k, false, false); play('sad'); pops.add(k.x, popY(k) + 12, t('Gick hem!'), '#d8d2c0'); }
        } else if (k.state === 'eat') { k.eat -= dt; if (k.eat <= 0) leave(k); }
      }
      customers = customers.filter((k) => k.state !== 'gone');
    },
    pause() { if (canPause() && !paused) { paused = true; card = null; hover = null; } },
    move(x, y) { hover = closing || card || paused ? null : onMenu(x, y) ? { k: 'meny', name: t('Menyn: tryck för recepten') } : stationAt(x, y); },
    down(x, y) {
      if (paused) return;
      if (card) { card = null; play('click'); return; }
      if (closing) return;
      if (badgeAt(x, y)) return;
      if (onMenu(x, y)) { openMenuCard(x, y); return; }
      tapAt(x, y);
    },
    click(r) {
      if (paused) {
        if (r.id === 'p:fortsatt') { paused = false; play('click'); }
        else if (r.id === 'p:recept') { paused = false; card = { sel: 0 }; play('click'); }
        else if (r.id === 'p:ljud') { setMuted(!isMuted()); play('click'); }
        else if (r.id === 'p:sorl') { setSorl(!isSorl()); play('click'); }
        else if (r.id === 'p:butik') { G.openShop?.('paus'); }
        else if (r.id === 'p:start') { play('click'); G.st8?.('paus_till_start'); G.goto('start'); }
        return;
      }
      if (r.id === 'paus') { api.pause(); play('click'); G.st8?.('paus'); return; }
      if (r.id === 'guide') { s.guide = !guideOn(); G.persist(); play('click'); }
      else if (r.id === 'skipguide') { endTut(true); play('click'); }
      else if (r.id.startsWith('kv:')) pickKv(+r.id.slice(3));
      else if (r.id === 'guidestep') { const k = focusCust(), st2 = k && guideStep(k); if (st2 && !/Vänta|Wait/.test(st2.msg)) api.down(st2.x, st2.y + 8); }
    },
    onPurchase() { cache.bg = null; },   // Guldugnen syns direkt
    key(code) {
      if (paused) { if (code === 'Escape' || code === 'KeyP') paused = false; return; }
      if (code === 'Escape' || code === 'KeyP') { if (!card) { api.pause(); return; } }
      if (card) { card = null; return; }
      if (closing) return;
      if (code === 'Space' || code === 'KeyE' || code === 'Enter') interactNearest();
    },
    draw(ctx) {
      ctx.drawImage(bg(), 0, 0);
      if (slots === 2) {
        const fl = 0.55 + 0.25 * Math.sin(tm * 7.3) * Math.sin(tm * 3.1) + 0.1 * Math.sin(tm * 17);
        ctx.globalAlpha = Math.max(0, Math.min(1, fl)); ctx.drawImage(glow(), 0, 0); ctx.globalAlpha = 1;
        drawFire(ctx);
        for (let i = 0; i < 2; i++) { if (oven[i]) ctx.drawImage(pizzaSprite(oven[i], 'O'), SLOT_X[i] - 10, SLOT_TOP); drawGauge(ctx, i); }
      } else { drawElInside(ctx); drawGauge(ctx, 0); }
      drawTickets(ctx);
      // pizzor som väntar på passet (servitören tar dem)
      passItems.forEach((it, i) => { if (it) { const sp = carrySprite(it); ctx.drawImage(sp, PASS_SPOTS[i] - (sp.width >> 1), PASS.top - sp.height + 4); } });
      if (trashT > 0) {
        ctx.fillStyle = '#2a2d33'; ctx.fillRect(5, 83, 14, 2);
        ctx.fillStyle = '#8e98a4'; ctx.fillRect(4, 72, 16, 10);
        ctx.fillStyle = '#c4ccd4'; ctx.fillRect(5, 73, 14, 8);
        ctx.fillStyle = '#5a646e'; ctx.fillRect(4, 81, 16, 1);
      }
      const list = [];
      personDrawable(ctx, walker, BAKER_LOOK, !!carry || workT > 0, list);
      if (carry) drawCarry(ctx, walker, carry, list);
      if (bagare) personDrawable(ctx, bagare.w, bagare.look, bagare.workT > 0, list);
      if (kassor) { personDrawable(ctx, kassor.w, kassor.look, !!kassor.item, list); if (kassor.item) drawCarry(ctx, kassor.w, kassor.item, list); }
      if (waiter) { personDrawable(ctx, waiter.w, waiter.look, !!waiter.item, list); if (waiter.item) drawCarry(ctx, waiter.w, waiter.item, list); }
      for (const b of others) { personDrawable(ctx, b.w, b.look, !!b.carry || b.workT > 0, list); if (b.carry) drawCarry(ctx, b.w, b.carry, list); }
      // de som tittar in (främlingar, rollen gast): står vid dörren på gästernas sida och tittar in
      tittare.forEach((b, i) => { b.w.px = FW - 10 - i * 13; b.w.py = FH - 6; list.push({ fy: b.w.py, draw: () => drawPerson(ctx, b.w.px, b.w.py, b.look, 'up', 0) }); });
      list.push({ fy: ISL.base, draw: () => {
        ctx.drawImage(benchImg(), 0, 0);
        if (bench) { const sp = pizzaSprite(bench, 'L'); ctx.drawImage(sp, WS.x - (sp.width >> 1), WS.y - 7); }
        drawBenchLabels(ctx);
      } });
      const D = decor();
      list.push({ fy: SIGN.y, draw: () => ctx.drawImage(D.sign, D.signAt[0], D.signAt[1]) });
      for (const e of D.extra) list.push({ fy: e.fy, draw: () => ctx.drawImage(e.img, e.at[0], e.at[1]) });
      for (const tb of tables) {
        const k = customers.find((c) => c.table === tb);
        list.push({ fy: tb.sy - 0.5, draw: () => ctx.drawImage(chairImg(), tb.sx - 8, tb.sy - 24) });
        list.push({ fy: tb.y, draw: () => {
          const ti = tableImg(); ctx.drawImage(ti, tb.x, tb.y - ti.height);
          if (stageN >= 2) drawCandle(ctx, tb.x + 20, tb.y - 13, tb.x);
          if (k && k.state === 'eat') { const sp = tablePlate(k.served, k.eat < 2); ctx.drawImage(sp, tb.x + 10 - (sp.width >> 1), tb.y - 20); if (k.eat > 3) drawSteam(ctx, tb.x + 10, tb.y - 20, tb.x); }
        } });
      }
      for (const k of customers) list.push({ fy: k.y, draw: () => {
        const moving = k.state === 'walk' || k.state === 'leave';
        const withBox = !!k.box && k.state === 'leave';
        const frame = withBox ? [7, 9, 8, 9][Math.floor(tm * 8.5 + k.id * 0.37) % 4] : moving ? WALK_SEQ[Math.floor(tm * 8.5 + k.id * 0.37) % 4] : k.take ? (Math.sin(tm * 1.7 + k.id) > 0.93 ? 4 : 0) : k.state === 'eat' ? 6 : 5;
        const box = withBox && (() => { const sp = boxSprite(k.box); ctx.drawImage(sp, Math.round(k.x) - (sp.width >> 1) + (k.dir === 'right' ? 6 : k.dir === 'left' ? -6 : 0), Math.round(k.y) - 12 - (sp.height - 1)); });
        if (box && k.dir === 'up') box();
        const sr = sour(k), jx = sr && (tm * 12 | 0) % 2 ? 1 : 0;   // m16: sur gäst skakar lite
        drawPerson(ctx, k.x + jx, k.y, k.look, moving ? k.dir : 'down', frame);
        if (sr) drawCloud(ctx, Math.round(k.x) + 3, Math.round(k.y) - 34);
        else if (k.angry && k.state === 'leave') drawCloud(ctx, Math.round(k.x) - 4, Math.round(k.y) - 36);
        if (box && k.dir !== 'up') box();
      } });
      list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
      drawParts(ctx);
      for (const k of customers) if (k.state === 'sit') drawOrderBubble(ctx, k);
      drawParts(ctx, true);
      drawDelivery(ctx);
      // lysrören: tända (med ett blink då och då) – steg 1
      if (stageN === 1) {
        TUBES.forEach((tb, i) => {
          const off = flick > 0 && i === tubeOff;
          ctx.fillStyle = off ? '#8a9098' : '#f4fbff'; ctx.fillRect(tb.x + 2, 22, tb.w - 4, 2);
          if (!off) { ctx.fillStyle = 'rgba(230,245,255,.10)'; ctx.fillRect(tb.x - 6, 25, tb.w + 12, 6); }
        });
        if (flick > 0) { ctx.fillStyle = 'rgba(16,20,40,.16)'; ctx.fillRect(0, 18, FW, FH - 18); }
      }
      if (hover && !closing) {
        const w = textW(SMALL, hover.name) + 4;
        const hx = hover.k === 'bin' ? hover.bin.x : hover.k === 'bank' ? WS.x : hover.k === 'ugn' ? SLOT_X[hover.slot] : hover.k === 'tallrik' ? PASS.plates : hover.k === 'kartong' ? PASS.boxes : hover.k === 'meny' ? MENU.x + (MENU.w >> 1) : 14;
        const hy = hover.k === 'bin' || hover.k === 'bank' ? 99 : hover.k === 'ugn' ? 28 : hover.k === 'sopor' ? 74 : hover.k === 'meny' ? MENU.y + menuHt + 2 : 52;
        const x0 = Math.max(1, Math.min(FW - w - 1, Math.round(hx - w / 2)));
        ctx.fillStyle = 'rgba(23,21,26,0.88)'; ctx.fillRect(x0, hy, w, 9);
        ctxText(ctx, SMALL, hover.name, x0 + 2, hy + 2, '#ffd23f');
      }
      // «Tryck = recept» längst ner på menytavlan när det finns plats (0.5.2): tavlan är receptkortets knapp
      if (!closing && ML.cols === 1 && 14 + ML.rows * ML.pitch <= menuHt - 9) {
        const hs = fit(t('Tryck = recept'), MENU.w - 8), hw = textW(SMALL, hs);
        ctxText(ctx, SMALL, hs, MENU.x + ((MENU.w - hw) >> 1), MENU.y + menuHt - 9, Math.sin(tm * 2) > -0.3 ? '#ffd23f' : '#c8a830');
      }
      drawBadges(ctx);
      pops.draw(ctx);
      if (!closing && !card && !gast) drawGuide(ctx);
      if (gast && !closing) drawVisit(ctx);
      if (tm < 9 && !closing && !guideOn() && !gast) {
        const s2 = t('Deg, sås, ost, pålägg - in i ugnen - tallrik eller kartong!'), w = textW(SMALL, s2) + 8;
        ctx.globalAlpha = tm > 8 ? 9 - tm : 1;
        ctx.fillStyle = 'rgba(23,21,26,0.88)'; ctx.fillRect((FW - w) >> 1, 160, w, 10);
        ctxText(ctx, SMALL, s2, ((FW - w) >> 1) + 4, 163, '#ffd23f');
        ctx.globalAlpha = 1;
      }
      const pz = canPause() || paused;
      drawHud(ctx, s, { clock: clockText(), clockCol: doneCard > 0 && (doneCard * 4 | 0) % 2 ? '#8ee03c' : null, cash: Math.floor(shownCash), pause: pz, pauseDown: ui.pressed === 'paus', bump: cashBump });
      if (pz && !paused) ui.add('paus', 354, 0, 30, 22);
      drawCoins(ctx, pz ? 357 : 380);
      if (doneCard > 0) drawDoneCard(ctx);
      if (!closing && !card) { drawLastOrder(ctx); if (lastSign <= 0) { if (vipSign) drawBanner(ctx, vipSign.t, 4.2, vipSign.title, vipSign.sub); else drawPhoneSign(ctx); } }
      for (const p of cashPops) {
        const sN = '+' + kr(p.n), w = textW(SMALL, sN) + 4, y = 21 + Math.round(p.age * 5);
        ctx.globalAlpha = p.age > 1 ? Math.max(0, 1.4 - p.age) / 0.4 : 1;
        ctx.fillStyle = 'rgba(23,21,26,0.8)'; ctx.fillRect((pz ? 357 : 380) - w, y, w, 9);
        ctxText(ctx, SMALL, sN, (pz ? 357 : 380) - w + 2, y + 2, '#8ee03c');
        ctx.globalAlpha = 1;
      }
      // tidsremsan under remsan
      const f = Math.min(1, dayT() / DAY_SECONDS);
      ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, 18, FW, 1);
      ctx.fillStyle = f > 0.85 ? '#ff6a4a' : '#ffd23f'; ctx.fillRect(0, 18, Math.round(FW * f), 1);
      if (card) drawCard(ctx);
      if (paused) drawPause(ctx);
      if (closing) {
        // a4 (0.6.3): ljuset dämpas, skylten i kedjor vänds från Öppet till Stängt, och sist mörknar allt inför kvällen
        ctx.fillStyle = `rgba(14,10,24,${Math.min(0.62, doneT / 1.4 * 0.62).toFixed(2)})`; ctx.fillRect(0, 19, FW, FH - 19);
        const k = Math.min(1, doneT / 0.55), shut = k >= 0.5, s3 = shut ? t('Stängt!') : t('Öppet'), w = Math.max(textW(BIG, t('Stängt!'), 3), textW(BIG, t('Öppet'), 3));
        const sx = Math.abs(Math.cos(Math.PI * k)), bob = doneT > 0.55 ? Math.round(Math.sin((doneT - 0.55) * 9) * 2 * Math.max(0, 1 - (doneT - 0.55))) : 0;
        const fw = Math.max(2, Math.round((w + 16) * sx)), fx = (FW >> 1) - (fw >> 1), fy = 84 + bob;
        ctx.fillStyle = '#8a8f98'; ctx.fillRect((FW >> 1) - (w >> 1) - 2, 19, 1, fy - 19); ctx.fillRect((FW >> 1) + (w >> 1) + 1, 19, 1, fy - 19);   // kedjorna
        ctx.fillStyle = '#17151a'; ctx.fillRect(fx, fy, fw, 37);
        ctx.fillStyle = shut ? '#c9323a' : '#2f8f46'; ctx.fillRect(fx + 2, fy + 2, Math.max(0, fw - 4), 33);
        if (sx > 0.9) ctxText(ctx, BIG, s3, (FW >> 1) - (textW(BIG, s3, 3) >> 1), fy + 8, '#fff4c0', 3);
        if (shut) txt(ctx, t('Gäster {0} · Nöjda {1} · Kassa +{2}', res.guests, res.happy, kr(res.revenue + res.tips)), FW >> 1, 126 + bob, '#fff4c0', { align: 'center', shadow: '#17151a' });
        if (doneT > 2.2) { ctx.fillStyle = `rgba(14,10,24,${Math.min(0.8, (doneT - 2.2) / 0.5 * 0.8).toFixed(2)})`; ctx.fillRect(0, 0, FW, FH); }
      }
    },
    _debug: null,
  };
  function stepCust(k, dt) {
    const sp = (k.state === 'walk' ? 36 : 42) * dt, wp = k.path[0];
    if (wp) {
      const dx = wp[0] - k.x, dy = wp[1] - k.y, d = Math.hypot(dx, dy);
      k.dir = Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      if (d <= sp) { k.x = wp[0]; k.y = wp[1]; k.path.shift(); if (!k.path.length) { if (k.state === 'walk') { k.state = 'sit'; k.dir = 'down'; } else k.state = 'gone'; } }
      else { k.x += dx / d * sp; k.y += dy / d * sp; }
    } else k.state = k.state === 'walk' ? 'sit' : 'gone';
  }


  // ---------- TILLSAMMANS (0.3.0, Carl 13 dec: «man kan vara två i samma ställe och ha det tillsammans … om man
  // besöker caféet så ser man det … och allt som händer i realtid»). Värden kör dagen som vanligt; vännerna som
  // kommer in får en egen bagare i samma kök (samma bänk, ugn och gäster). Deras tryck kommer över rummet
  // (server/src/rum.js) och körs med withB(), som byter in deras bagare, händer och arbetstimer. Värden skickar
  // läget tio gånger i sekunden; besökaren ritar bara det den får och simulerar ingenting.
  const DIRS = ['down', 'up', 'left', 'right'];
  const r1 = (v) => Math.round((v || 0) * 10) / 10;
  const pzOut = (pz) => (pz ? [pz.sauce || 0, pz.cheese || 0, pz.tops || [], r1(pz.bake), r1(pz.okT ?? T_OK), r1(pz.burnT ?? T_BURN)] : 0);
  const pzIn = (a) => (a ? { sauce: a[0] || null, cheese: a[1] || null, tops: a[2] || [], bake: a[3], okT: a[4], burnT: a[5] } : null);
  const itemOut = (c) => (c ? [c.on, pzOut(c.pz), c.mark ?? 0] : 0);
  const itemIn = (a) => (a ? { on: a[0], pz: pzIn(a[1]), mark: a[2] || undefined } : null);
  const wOut = (W) => [Math.round(W.px), Math.round(W.py), Math.max(0, DIRS.indexOf(W.dir)), W.path.length > 0 || W.keyMove ? 1 : 0];
  const others = [];   // de andra bagarna: { kod, namn, w, look, carry, workT }
  const tittare = [];  // främlingar som tittar in (rollen gast): { kod, namn, look, w: { px, py } }
  const newTittare = (kod, namn) => ({ kod, namn: namn || '?', look: { ...makeLook(seedRng([...String(kod)].reduce((a, c) => (a * 37 + c.charCodeAt(0)) >>> 0, 3))), kid: false }, w: { px: FW - 10, py: FH - 6, dir: 'up', path: [] } });
  const myKod = G.V?.me?.()?.kod || null;
  function guestLook(kod) {
    const n = [...String(kod)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const L = makeLook(seedRng(n));
    return { ...L, kid: false, top: 'chef', shirt: '#f4f1ea', accent: ['#2f8f46', '#3a7bd5', '#e8b230', '#8a4ad0', '#e07a2a'][n % 5], hat: 'chef', cap: '#f4f1ea', bag: null, phones: false, build: 5, pants: '#2b2b30', shoes: '#1c1c1c' };
  }
  function newBaker(kod, namn, at = [WS.x + 34, STAND_Y]) {
    const w = createWalker({ top: 96, bottom: FH - 5, spawn: at });
    w.setObstacles(obstacles);
    return { kod, namn: namn || '?', w, look: guestLook(kod), carry: null, workT: 0 };
  }
  // kör fn som bagaren b (hans gångare, händer och arbetstimer)
  function withB(b, fn) {
    const sv = [walker, carry, workT];
    walker = b.w; carry = b.carry; workT = b.workT;
    try { fn(); } finally { b.carry = carry; b.workT = workT; walker = sv[0]; carry = sv[1]; workT = sv[2]; }
  }
  // namnskyltarna: en spelarikon och namnet ovanför varje spelares bagare. Tryck på en som inte är din vän → vänförfrågan
  let badges = [];
  function drawBadges(ctx) {
    badges = [];
    const list = [...(gast ? [{ kod: gast.kod, namn: gast.namn, w: walker, vard: true }] : []), ...others, ...tittare];
    if (!list.length || closing) return;
    const placed = [];
    for (const b of list) {
      const self = b.kod === myKod, van = self || (b.vard && !besok?.gast) || !!G.V?.arVan?.(b.kod);
      const nm = self ? t('Du') : fit(b.namn, 60), w = textW(SMALL, nm) + 13 + (van ? 0 : 6);
      const x = Math.max(1, Math.min(FW - w - 1, Math.round(b.w.px) - (w >> 1)));
      let y = Math.max(20, Math.round(b.w.py) - 52);
      // två bagare på samma ställe: skyltarna staplas i stället för att hamna på varandra
      while (placed.some((q) => x < q.x + q.w + 1 && q.x < x + w + 1 && Math.abs(q.y - y) < 11)) y -= 11;
      placed.push({ x, y, w });
      ctx.fillStyle = self ? 'rgba(80,60,10,.9)' : 'rgba(23,21,26,.88)'; ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(x, y + 9, w, 1);
      ctx.drawImage(ICONS.person, x + 2, y + 1);
      ctxText(ctx, SMALL, nm, x + 10, y + 2, self ? GOLD : '#e8f6ff');
      if (!van) ctx.drawImage(ICONS.plus, x + w - 6, y + 3);
      ctx.fillStyle = self ? GOLD : '#8ad8ff'; ctx.fillRect(Math.round(b.w.px), y + 10, 1, Math.max(2, Math.round(b.w.py) - 42 - y));
      if (!self) { badges.push({ kod: b.kod, namn: b.namn, x, y, w }); ui.add('spelare:' + b.kod, x, y - 1, w, 13, b); }
    }
  }
  const badgeAt = (x, y) => badges.some((b) => x >= b.x && x < b.x + b.w && y >= b.y - 1 && y < b.y + 12);
  function befriend(b) {
    if (!G.V?.me?.()) return;
    if (G.V.arVan(b.kod) || b.kod === DEMO_KOD) { pops.add(b.w?.px ?? FW >> 1, 150, t('{0} är din vän', b.namn), '#8ad8ff'); return; }
    playRaw('click');
    G.V.fraga(b.kod).then((j) => {
      if (!j.ok) pops.add(FW >> 1, 150, t('Det gick inte just nu'), '#ff6a6a');
      else { pops.add(FW >> 1, 150, j.vanner ? t('Ni är vänner nu: {0}', b.namn) : t('Förfrågan skickad till {0}', b.namn), '#8ee03c'); if (j.vanner) G.pushTill?.(); }
    });
  }

  // ----- värden -----
  let host = null;
  function openRoom() {
    if (besok || finished || !myKod) return;
    const conn = G.V.rum(myKod, {
      msg: hostMsg,
      stangd: (why) => {
        if (!host || host.conn !== conn) return;
        host.conn = null; others.length = 0; net.on = false;
        if (!host.left && why !== 'ersatt') setTimeout(() => { if (host && !host.left && !host.conn) openRoom(); }, 4000);
      },
    });
    if (!conn) return;
    host = host || { left: false, sendT: 0, lookT: 0, looks: new Set() };
    host.conn = conn;
  }
  function sendInit() {
    host?.conn?.send({ t: 'init', save: { ...s, history: [], last: null } });
    host.looks.clear();
  }
  function hostMsg(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hej') {   // (åter)ansluten: de som redan är inne
      for (const a of m.alla || []) {
        if (a.vard || a.kod === myKod || others.some((b) => b.kod === a.kod) || tittare.some((b) => b.kod === a.kod)) continue;
        if (a.roll === 'gast') tittare.push(newTittare(a.kod, a.namn)); else others.push(newBaker(a.kod, a.namn));
      }
      net.on = others.length + tittare.length > 0;
      if (net.on) sendInit();
    } else if (m.t === 'in') {
      if (m.roll === 'gast') {
        if (!tittare.some((b) => b.kod === m.kod)) tittare.push(newTittare(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} tittar in', m.namn || '?'), '#8ad8ff');
      } else {
        if (!others.some((b) => b.kod === m.kod)) others.push(newBaker(m.kod, m.namn));
        pops.add(FW >> 1, 150, t('{0} kom in och bakar med dig!', m.namn || '?'), '#8ad8ff');
      }
      net.on = true; sendInit(); playRaw('door');
      G.st8?.(m.roll === 'gast' ? 'titta_in' : 'besok_in');
    } else if (m.t === 'ut') {
      const i = others.findIndex((b) => b.kod === m.kod), j = tittare.findIndex((b) => b.kod === m.kod);
      if (i >= 0) { others.splice(i, 1); pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0'); }
      if (j >= 0) tittare.splice(j, 1);
      net.on = others.length + tittare.length > 0;
    } else if (m.fran && m.roll !== 'gast' && (m.t === 'tap' || m.t === 'e')) {   // bara vänner får baka
      const b = others.find((o) => o.kod === m.fran);
      if (!b || closing || finished) return;
      if (m.t === 'tap') { const x = Number(m.x), y = Number(m.y); if (Number.isFinite(x) && Number.isFinite(y)) withB(b, () => tapAt(Math.max(0, Math.min(FW, x)), Math.max(0, Math.min(FH, y)))); }
      else withB(b, interactNearest);
    }
  }
  function hostTick(dt) {
    if (!host || !(others.length || tittare.length)) return;
    if (!card && !closing) for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    host.sendT -= dt; host.lookT -= dt;
    if (host.sendT > 0) return;
    host.sendT = 0.1;
    if (host.lookT <= 0) { host.looks.clear(); host.lookT = 3; }   // utseendena skickas om då och då (ett tappat meddelande)
    const cs = customers.map((k) => {
      const o = { i: k.id, x: Math.round(k.x), y: Math.round(k.y), d: Math.max(0, DIRS.indexOf(k.dir)), s: k.state, w: k.wish, k: k.take ? 1 : 0, tb: k.take ? k.spot : tables.indexOf(k.table), p: r1(k.patience), pm: r1(k.pmax) };
      if (k.box) o.b = k.box;
      if (k.state === 'eat') { o.e = r1(k.eat); o.sv = pzOut(k.served); }
      if (!host.looks.has(k.id)) { o.l = k.look; host.looks.add(k.id); }
      return o;
    });
    host.conn?.send({
      t: 's', d: r1(dayT()), cl: closing ? 1 : 0, cs, bn: pzOut(bench), ov: oven.map(pzOut), ps: passItems.map(itemOut), st: stock, rs: res,
      h: [...wOut(walker), itemOut(carry), workT > 0 ? 1 : 0],
      g: others.map((b) => [b.kod, b.namn, ...wOut(b.w), itemOut(b.carry), b.workT > 0 ? 1 : 0]),
      wt: waiter ? [...wOut(waiter.w), itemOut(waiter.item)] : 0,
      tt: tittare.map((b) => [b.kod, b.namn]),
      ev: net.ev.splice(0, 40),
    });
    if (net.ev.length > 200) net.ev.length = 0;
  }

  // ----- besökaren -----
  let visit = null, visitOff = null;
  function setW(W, a, snap) {
    W.tx = a[0]; W.ty = a[1]; W.dir = DIRS[a[2]] || 'down'; W.keyMove = !!a[3]; W.path = []; W.onArrive = null;
    if (snap || Math.hypot(W.px - a[0], W.py - a[1]) > 40) { W.px = a[0]; W.py = a[1]; }
  }
  function applySnap(m) {
    const first = !visit.got;
    visit.got = true; visit.quiet = 0;
    tutT = tm - (m.d || 0);
    closing = !!m.cl;
    const old = new Map(customers.map((k) => [k.id, k]));
    customers = (m.cs || []).map((c) => {
      let k = old.get(c.i);
      if (!k) k = { id: c.i, x: c.x, y: c.y, look: c.l || visit.looks.get(c.i) || lookFor('familjer') };
      if (c.l) { k.look = c.l; visit.looks.set(c.i, c.l); }
      k.tx = c.x; k.ty = c.y; k.dir = DIRS[c.d] || 'down'; k.state = c.s; k.wish = c.w; k.take = !!c.k;
      if (k.take) k.spot = c.tb; else k.table = tables[c.tb] || tables[0];
      if (!k.take && !k.table) k.take = true;
      k.patience = c.p; k.pmax = c.pm || 1; k.box = c.b; k.eat = c.e || 0; k.served = pzIn(c.sv);
      return k;
    });
    bench = pzIn(m.bn);
    (m.ov || []).forEach((a, i) => { if (i < slots) oven[i] = pzIn(a); });
    (m.ps || []).forEach((a, i) => { if (i < 2) passItems[i] = itemIn(a); });
    if (m.st) Object.assign(stock, m.st);
    if (m.rs) Object.assign(res, m.rs);
    if (m.h) { setW(walker, m.h, first); carry = itemIn(m.h[4]); workT = m.h[5] ? 0.3 : 0; }
    const g = m.g || [];
    for (let i = others.length - 1; i >= 0; i--) if (!g.some((a) => a[0] === others[i].kod)) others.splice(i, 1);
    for (const a of g) {
      let b = others.find((o) => o.kod === a[0]);
      const isNew = !b;
      if (!b) { b = newBaker(a[0], a[1], [a[2], a[3]]); others.push(b); }
      setW(b.w, a.slice(2), isNew); b.carry = itemIn(a[6]); b.workT = a[7] ? 0.3 : 0;
    }
    if (waiter && m.wt) { setW(waiter.w, m.wt, first); waiter.item = itemIn(m.wt[4]); }
    const tt = m.tt || [];
    for (let i = tittare.length - 1; i >= 0; i--) if (!tt.some((a) => a[0] === tittare[i].kod)) tittare.splice(i, 1);
    for (const a of tt) if (!tittare.some((b) => b.kod === a[0])) tittare.push(newTittare(a[0], a[1]));
    for (const e of m.ev || []) {
      if (e[0] === 'p') pops.add(e[1], e[2], e[3], e[4]);
      else if (e[0] === 's') playRaw(e[1], e[2] || undefined);
    }
  }
  function endVisit(msg) {
    if (!visit || visit.done) return;
    visit.done = true;
    try { besok?.conn.close(); } catch { /* redan stängd */ }
    G.goto('flerspelare', { msg });
  }
  function visitUpdate(dt) {
    tm += dt; pops.update(dt); updParts(dt);
    visit.quiet += dt;
    if (visit.quiet > 12) { endVisit(t('Tappade kontakten med {0}', besok.namn)); return; }
    loop('fras', !closing && oven.some((o) => o) ? 1 : 0);
    crowdLevel(crowdAt());
    const ease = Math.min(1, dt * 12);
    const glide = (W) => { if (W.tx === undefined) return; W.px += (W.tx - W.px) * ease; W.py += (W.ty - W.py) * ease; };
    glide(walker); for (const b of others) glide(b.w); if (waiter) glide(waiter.w);
    for (const k of customers) { if (k.tx === undefined) continue; k.x += (k.tx - k.x) * ease; k.y += (k.ty - k.y) * ease; }
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
  }
  function drawVisit(ctx) {
    const s2 = besok?.gast ? t('Du tittar in hos {0}', gast.namn) : t('Hos {0}', gast.namn), w = textW(SMALL, s2) + 16;
    ctx.fillStyle = 'rgba(23,21,26,.9)'; ctx.fillRect(4, 189, w, 11);
    ctx.drawImage(ICONS.person, 6, 191);
    ctxText(ctx, SMALL, s2, 14, 192, '#8ad8ff');
    btn(ctx, 'lamna', 4, 203, 52, 11, t('Gå hem'), { style: 'paper', font: SMALL });
    if (!visit.got) txt(ctx, t('Går in …'), FW >> 1, 150, '#fff4c0', { align: 'center', shadow: '#17151a' });
    if (visit.tap) { ctx.fillStyle = GOLD; const { x, y } = visit.tap, r = Math.round((0.4 - visit.tap.t) * 12); ctx.fillRect(x - r, y, 2 * r + 1, 1); ctx.fillRect(x, y - r, 1, 2 * r + 1); }
  }
  let botT = 2, meB = null;
  if (demo) {
    // demovännen: jag är gästbagaren, värdens bagare är en bot som följer guidens steg
    meB = newBaker(myKod || 'DU', t('Du')); others.push(meB);
    visit = { got: true, quiet: 0, done: false, looks: new Map(), tap: null };
  } else if (besok) {
    visit = { got: false, quiet: 0, done: false, looks: new Map(), tap: null };
    customers = []; walker.stop();
    besok.box.h = (m) => {
      if (m.t === 's') applySnap(m);
      else if (m.t === 'slut') endVisit(t('Dagen är slut hos {0}', besok.namn));
      else if (m.t === 'in' && m.kod !== myKod) pops.add(FW >> 1, 150, t('{0} kom in', m.namn || '?'), '#8ad8ff');
      else if (m.t === 'ut' && m.kod !== besok.kod) pops.add(FW >> 1, 150, t('{0} gick hem', m.namn || '?'), '#d8d2c0');
    };
    besok.box.c = (why) => endVisit(why === 'ersatt' ? t('Du gick in från en annan telefon') : t('{0} stängde för dagen', besok.namn));
  } else if (myKod) {
    // rummet öppnas när man har minst en vän (också om vännen läggs till mitt under dagen)
    if ((G.V.state.vanner || []).length) openRoom();
    else visitOff = G.V.on((stt) => { if (!host && stt.vanner.length && !finished) openRoom(); });
  }

  const baseUpdate = api.update, baseDown = api.down, baseClick = api.click, baseKey = api.key, baseMove = api.move;
  function demoTick(dt) {
    if (card || closing) return;
    for (const b of others) withB(b, () => { walker.update(dt); if (workT > 0) workT -= dt; });
    if (visit.tap) { visit.tap.t -= dt; if (visit.tap.t <= 0) visit.tap = null; }
    botT -= dt;
    if (botT > 0 || walker.path.length) return;
    botT = 0.8 + Math.random() * 0.9;
    const k = focusCust(), st2 = k && guideStep(k);
    if (st2 && !/Vänta|Wait/.test(st2.msg)) tapAt(st2.x, st2.y + 8);
  }
  api.besok = !!gast;
  api.update = (dt) => {
    if (besok) { visitUpdate(dt); return; }
    baseUpdate(dt);
    if (demo) demoTick(dt); else hostTick(dt);
  };
  api.down = (x, y) => {
    if (!gast) { baseDown(x, y); return; }
    if (card) { card = null; playRaw('click'); return; }
    if (closing || badgeAt(x, y)) return;
    if (onMenu(x, y)) { openMenuCard(x, y); return; }
    if (y >= 200 && x < 60) return;   // Gå hem-knappen
    visit.tap = { x: Math.round(x), y: Math.round(y), t: 0.4 };
    if (demo) { withB(meB, () => tapAt(x, y)); return; }
    if (besok.gast) { if (!visit.hint) { visit.hint = true; pops.add(FW >> 1, 150, t('Bli vänner för att baka ihop'), '#ffd23f'); } return; }
    besok.conn.send({ t: 'tap', x: Math.round(x), y: Math.round(y) });
  };
  api.click = (r) => {
    if (r.id.startsWith('spelare:')) { befriend(r.data); return; }
    if (gast) { if (r.id === 'lamna') { playRaw('click'); endVisit(''); } return; }
    baseClick(r);
  };
  api.key = (code) => {
    if (!gast) { baseKey(code); return; }
    if (card) { card = null; return; }
    if (code === 'Space' || code === 'KeyE' || code === 'Enter') { if (demo) withB(meB, interactNearest); else if (!besok.gast) besok.conn.send({ t: 'e' }); }
    if (code === 'Escape') endVisit('');
  };
  api.move = (x, y) => { baseMove(x, y); };
  // scenen byts (main.js goto): värden stänger rummet (besökarna får «slut»), besökaren går ut
  api.leave = () => {
    visitOff?.();
    if (host) { host.left = true; host.conn?.send({ t: 'slut' }); host.conn?.close(); host.conn = null; }
    if (besok && visit && !visit.done) { visit.done = true; try { besok.conn.close(); } catch { /* ok */ } }
  };

  // ---------- för testerna (tools/play-test.mjs, tools/shot.mjs) ----------
  api._debug = {
    hearts: () => { for (const k of customers) if (k.state === 'sit') hearts(k); },
    questServe: (i, happy = true, tip = 0) => { const k = customers[0] || { x: 200, y: 140 }; questsAfterServe(k, menu[i], happy, tip); },
    setPatience(v) { for (const k of customers) if (k.state === 'sit') k.patience = v; },
    slips: () => slips, setSlips(n) { slips = n; },
    endGuide: () => { tut = true; endTut(false); }, doneCard: () => doneCard,
    res, stock,
    time: () => tm,
    setTime(v) { tm = v; },
    calm() { custIn = 1e9; },
    forceCustomer(wish = 0, takeAway = false) { const k = spawn(true, wish, takeAway); return k ? { id: k.id, wish: k.wish, take: k.take } : null; },
    customers: () => customers.map((k) => ({ id: k.id, wish: k.wish, take: k.take, state: k.state, x: Math.round(k.x), y: Math.round(k.y), group: k.group, patience: +k.patience.toFixed(1) })),
    recipe: (i) => ({ ...menu[i] }),
    spot(id) {
      if (id === 'ugn') return slots === 1 ? [132, 58] : [SLOT_X[0], 56];
      if (id === 'ugn1') return slots === 1 ? [132, 58] : [SLOT_X[1] + 6, 56];
      if (id === 'bank') return [WS.x, WS.y];
      if (id === 'tallrik') return [PASS.plates, 66];
      if (id === 'kartong') return [PASS.boxes, 66];
      if (id === 'sopor') return [11, 90];
      const b = binById(id); return b ? [b.x, 116] : null;
    },
    servePointOf(id) { const k = customers.find((c) => c.id === id); return k ? servePoint(k) : null; },
    customerSpot(id) { const k = customers.find((c) => c.id === id); return k ? [Math.round(k.x), Math.round(k.y) - 20] : null; },
    idle: () => walker.path.length === 0,
    bench: () => (bench ? { sauce: bench.sauce, cheese: bench.cheese, tops: [...bench.tops] } : null),
    carrying: () => (carry ? { kind: kindOf(carry.pz), on: carry.on, stage: stageOf(carry.pz) } : null),
    oven: () => oven.map((pz) => (pz ? { kind: kindOf(pz), bake: +pz.bake.toFixed(2), stage: stageOf(pz), okT: +pz.okT.toFixed(2), burnT: +pz.burnT.toFixed(2) } : null)),
    // ställ en pizza i ugnen direkt (skärmbilderna): recept i menyn, sekunder i ugnen
    forceOven(i = 0, bake = 6) { const r = menu[i]; oven[0] = { sauce: r.sauce, cheese: r.cheese, tops: [...r.tops], bake, okT: 4.2, burnT: 8.4 }; },
    forceBench(i = 0, nTops = 99) { const r = menu[i]; bench = { sauce: r.sauce, cheese: r.cheese, tops: r.tops.slice(0, nTops), bake: 0 }; },
    forceCarry(i = 0, on = 'tallrik') { const r = menu[i]; carry = { pz: { ...perfect(r), bake: 6, st: undefined, okT: 4, burnT: 9 }, on, mark: i + 1 }; },
    place(x, y, dir = 'down') { walker.stop(); walker.px = x; walker.py = y; walker.dir = dir; },
    finishNow() { noOvertime = true; tm = DAY_SECONDS + tutT; }, overtime: () => overtime, lastSign: () => lastSign,
    guide: () => ({ tut, tutServed, card: !!card, on: guideOn(), step: (() => { const k = focusCust(); return k ? guideStep(k) : null; })() }),
    closeCard() { card = null; },
    get paused() { return paused; }, cashIn: (n, x, y, tip) => { res.tips += n; cashIn(n, x, y, tip); }, coins: () => coins.length, shownCash: () => Math.floor(shownCash), earned: () => earned(),
    openCard(i = 0) { card = { sel: i }; },
    serveVip(i = 0, on = 'tallrik', g = 3) { const k = customers.filter((c) => c.vip && c.state === 'sit')[i]; if (!k) return null; const r = menu[k.wish]; const pz = { ...perfect(r), bake: g === 3 ? 6 : 12, okT: 4, burnT: 9 }; const ok = serveTo(k, { pz, on, mark: k.wish + 1 }, false); return { ok, tips: res.tips, happy: res.happy }; },
    seatAll() { for (const k of customers) if (k.state === 'walk') { const [x, y] = k.path[k.path.length - 1]; k.x = x; k.y = y; k.path = []; k.state = 'sit'; k.dir = 'down'; } },
    vip: (kind) => spawnVip(kind), vipPlan: () => vipPlan.map((p) => ({ ...p, at: Math.round(p.at) })),
    phone(wish = 0, kv = 1) { phones.push({ id: ++phoneSeq, wish, kv, pat: PHONE_PAT, pmax: PHONE_PAT }); },
    phones: () => phones.map((o) => ({ wish: o.wish, kv: o.kv, pat: Math.round(o.pat) })),
    moped: () => (moped ? { t: +moped.t.toFixed(1), trip: moped.trip, pay: moped.pay } : null),
    picker: () => picker,
    mopedTap: () => mopedTap(), pickKv: (kv) => pickKv(kv),
    deliveryOn: () => deliveryOn(), phoneSign() { phoneSign = 4.5; },
    toPass(i = 0, on = 'kartong') { const r = menu[i]; const f = passItems.findIndex((x) => !x); if (f >= 0) passItems[f] = { pz: { ...perfect(r), bake: 6, okT: 4, burnT: 9 }, on, mark: i + 1 }; return f; },
    kassor: () => (kassor ? { st: kassor.st, x: Math.round(kassor.w.px), y: Math.round(kassor.w.py), item: !!kassor.item } : null),
    bagare: () => (bagare ? { t: +bagare.t.toFixed(2), delay: bagare.delay, bench: !!bench } : null),
    waiter: () => (waiter ? { st: waiter.st, x: Math.round(waiter.w.px), y: Math.round(waiter.w.py), item: !!waiter.item } : null),
    passItems: () => passItems.map((p) => (p ? kindOf(p.pz) : null)),
  };
  api._debug.others = () => others.map((b) => ({ kod: b.kod, namn: b.namn, x: Math.round(b.w.px), y: Math.round(b.w.py), carry: b.carry ? b.carry.on : null }));
  api._debug.net = () => ({ host: !!host?.conn, visit: visit ? { got: visit.got } : null, on: net.on });
  if (besok) { /* besökaren: gästerna kommer med värdens läge */ } else if (tut) spawnTut(true); else spawn(true);
  api._debug.tittare = () => tittare.map((b) => b.kod);   // en gäst sitter redan och väntar när dagen börjar
  return api;
}

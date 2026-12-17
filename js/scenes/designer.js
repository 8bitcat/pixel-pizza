// PIZZADESIGNERN («Ny pizza»): bakbänken i mjöligt trä. Välj sås, ost och upp till fem pålägg,
// döp pizzan och sätt priset. Förhandsvisningen är samma pizzasprite som i spelet (pizzaGrid),
// i designerns storlek och i bubblans storlek. Smakprofilen ger betyg per kundgrupp, och en
// provpanel på tre gäster säger vad de tycker.
import { personSprite, makeLook } from '../core/people.js';
import { BIG, SMALL, textW } from '../core/floor-pix.js';
import { ui, btn, txt, tw, fit, wrap, card, woodBench, cloth, stars, groupIcon, ICONS, CHALK, CHALK_DIM, GOLD, INK, TOMATO, dim, chalkboard, meter } from '../ui.js';
import { pizzaSprite, perfect, ingIcon, bubble, ICON } from '../pizza-art.js';
import { SAUCES, CHEESES, BASE_TOPS, GOURMET_TOPS, VINTER_TOPS, BENCH_TOPS, MAX_TOPS, GROUPS, ING, TASTE_AXES, TASTE_NAME, costOf, suggestPrice } from '../data.js';
import { setMenuPizza, removeMenuPizza } from '../state.js';
import { owns } from '../kop.js';
import { profileOf, ratingsOf, starsFor, commentFor, nameIdeas, contestParts, veckaAv, temaAv, veckanSlut } from '../taste.js';
import { drawHud } from '../hud.js';
import { provad, fyllFranMenyn, HEMLIG_BONUS } from '../recept.js';
import { play, music } from '../sound.js';
import { t, kr, ideaText } from '../i18n.js';

const COMMENT = {
  k_trakig: 'Lite tråkig.', k_formycket: 'För mycket grejer!', k_ingenost: 'Var är osten?', k_ingensas: 'Torr utan sås.',
  k_ananaskebab: 'Ananas OCH kebab?!', k_ananasoliver: 'Ananas med oliver? Nej.', k_usch_oliver: 'Usch, oliver!', k_usch_lok: 'Usch, lök!',
  k_salt: 'För salt.', k_fet: 'För fet för mig.', k_stark: 'För stark!', k_frasch: 'Fräsch!', k_dyr: 'För dyr.', k_billig: 'Billig och god!',
  k_barnen: 'Perfekt till barnen!', k_basta: 'Bästa på länge!', k_mums: 'Mums!', k_god: 'God!', k_godig: 'Riktigt god.', k_okej: 'Helt okej.', k_nej: 'Nej tack.',
};
export { COMMENT };

export function makeDesigner(G, { slot = 0, preset = null } = {}) {
  music('kvall');
  const s = G.save;
  fyllFranMenyn(s);
  G.st8?.('designer_oppnad');
  const old = s.menu[slot];
  // preset (s8): ett recept ur receptboken som läggs på en ny plats
  const src = old || preset;
  const p = src ? { name: src.name || '', sauce: src.sauce, cheese: src.cheese, tops: [...src.tops], price: src.price || 0 }
    : { name: '', sauce: 'tomat', cheese: 'mozzarella', tops: [], price: 0 };
  let ideas = nameIdeas(p), ideaIx = 0, named = !!old || !!preset?.name, priced = !!old || !!preset?.price;
  if (!named) p.name = ideaText(ideas[0]);
  if (!priced) p.price = suggestPrice(p);
  let panel = null, flash = null, flashT = 0, tm = 0, editing = false, page = 'bas', delT = 0;
  const say = (m) => { flash = m; flashT = 2.4; };
  // receptboken (s8): provsmakade och sparade pizzor skrivs in; ett hemligt recept ger bonus och en fanfar
  function bokfor() {
    const h = provad(s, p);
    G.persist();
    if (h) { G.st8?.('hemligt_' + h.id); }
    return h;
  }
  const hemligText = (h) => t('Hemligt recept: {0}! +{1}', t(h.name), kr(HEMLIG_BONUS));
  function changed() {
    ideas = nameIdeas(p);
    if (!named) { ideaIx = 0; p.name = ideaText(ideas[0]); }
    if (!priced) p.price = suggestPrice(p);
    panel = null;
  }
  function tasterLook(gid, seed) {
    let n = seed;
    const L = makeLook(() => { n = (n * 16807) % 2147483647; return n / 2147483647; });
    if (gid === 'barn') return { ...L, kid: true, build: 4, beard: false };
    if (gid === 'pensionarer') return { ...L, kid: false, hair: '#e6e2da', glasses: 'round' };
    if (gid === 'studenter') return { ...L, kid: false, bag: 'backpack' };
    return { ...L, kid: false };
  }
  function runPanel() {
    const gs = [...GROUPS].sort(() => Math.random() - 0.5).slice(0, 3);
    panel = gs.map((g, i) => ({ gid: g.id, st: starsFor(p, g.id, p.price), c: COMMENT[commentFor(p, g.id, p.price)] || '', look: tasterLook(g.id, 1 + ((Math.random() * 1e6) | 0)), at: i * 0.35 }));
    play('chalk'); G.st8?.('provsmak');
    const h = bokfor();
    if (h) { say(hemligText(h)); flashT = 4; play('fanfare'); if (!named) { p.name = t(h.name); named = true; } }
  }

  // ---------- veckans pizzatävling (s5, 0.7.3) ----------
  // Panelen: veckans tema, den här pizzans poäng från provpanelen, «Tävla med pizzan» och topplistan (du och vännerna).
  // Poängen sparas på servern (server/src/tavling.js) när man har en vänkod; utan vänkod sparas veckans bästa lokalt.
  const TEMA_NAMN = { stark: 'Stark', sot: 'Söt', veg: 'Vegetarisk' };
  const TEMA_RAD = { stark: 'Starkast vinner: nduja, salami, kebab och lök.', sot: 'Sötast vinner: ananas, fikon, paprika och BBQ-sås.', veg: 'Inget kött. Fräschast vinner: grönsaker och ruccola.' };
  let tav = null;   // { lista, laddar, msg }
  const vecka = () => veckaAv(Date.now());
  const egenBasta = () => (s.tavling && s.tavling.v === vecka() ? s.tavling : null);
  async function hamtaLista() {
    if (!tav) return;
    if (!G.V?.me()) { tav.lista = null; return; }
    tav.laddar = true;
    const j = await G.V.anrop('/van/tavling/lista');
    if (!tav) return;
    tav.laddar = false;
    tav.lista = j.ok ? j.lista : null;
    if (!j.ok) tav.msg = t('Topplistan gick inte att hämta');
  }
  function oppnaTavling() { tav = { lista: null, laddar: false, msg: null }; play('chalk'); G.st8?.('tavling_oppnad'); hamtaLista(); }
  async function tavla() {
    const tema = temaAv(vecka()), sc = contestParts(p, tema).score, namn = p.name.trim() || ideaText(ideas[0]);
    const gammal = egenBasta();
    if (!gammal || sc > gammal.p) { s.tavling = { v: vecka(), p: sc, n: namn }; G.persist(); }
    play('buy'); G.st8?.('tavling_skickad');
    if (!G.V?.me()) { tav.msg = gammal && sc <= gammal.p ? t('Din bästa i veckan är fortfarande {0} poäng', gammal.p) : t('{0} poäng! Skaffa en vänkod för att tävla mot vännerna', sc); return; }
    const j = await G.V.anrop('/van/tavling/skicka', { poang: sc, pizza: { namn, ing: [p.sauce, p.cheese, ...p.tops].filter(Boolean) } });
    if (!tav) return;
    tav.msg = !j.ok ? t('Kunde inte skicka. Försök igen') : j.nytt ? t('{0} poäng! Ditt bästa i veckan', sc) : t('Din bästa i veckan är fortfarande {0} poäng', j.poang);
    hamtaLista();
  }
  function drawTavling(ctx) {
    dim(ctx, 0.6);
    const x = 14, y = 22, w = 356, h = 188, v = vecka(), tema = temaAv(v), parts = contestParts(p, tema);
    ctx.drawImage(chalkboard(w, h), x, y);
    ctx.drawImage(ICONS.trophy, x + 10, y + 10);
    txt(ctx, t('Veckans pizzatävling'), x + 20, y + 9, GOLD, { font: BIG });
    btn(ctx, 'tavstang', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    // vänster: temat och den här pizzan
    const L = x + 10, cw = 160;
    const dagar = Math.max(0, Math.ceil((veckanSlut(v) - Date.now()) / 864e5));
    txt(ctx, t('Tema: {0}', t(TEMA_NAMN[tema])), L, y + 26, '#fff4c0', { font: BIG });
    wrap(t(TEMA_RAD[tema]), cw).forEach((l, i) => txt(ctx, l, L, y + 40 + i * 8, CHALK));
    txt(ctx, dagar <= 1 ? t('Slutar i natt') : t('Slutar om {0} dagar', dagar), L, y + 60, CHALK_DIM);
    card(ctx, L, y + 72, cw, 56, { tape: false, line: false, tint: 0xfbf6ea });
    txt(ctx, fit(p.name || '?', cw - 10), L + 5, y + 76, INK, { font: BIG });
    txt(ctx, t('Provpanelen ger'), L + 5, y + 89, '#6a6050');
    txt(ctx, t('{0} poäng', parts.score), L + cw - 5, y + 86, '#9e1b22', { font: BIG, align: 'right' });
    txt(ctx, t('Temat'), L + 5, y + 101, '#4a4038'); meter(ctx, L + 52, y + 101, cw - 62, 5, parts.fit);
    txt(ctx, t('Smaken'), L + 5, y + 111, '#4a4038'); meter(ctx, L + 52, y + 111, cw - 62, 5, parts.q);
    const eb = egenBasta();
    if (eb) txt(ctx, fit(t('Ditt bästa: {0} ({1})', eb.p, eb.n), cw - 10), L + 5, y + 120, '#1d5a2c');
    btn(ctx, 'tavla', L, y + 134, cw, 20, t('Tävla med pizzan'), { style: 'basil', font: SMALL, icon: ICONS.trophy });
    if (tav.msg) wrap(tav.msg, cw).slice(0, 2).forEach((l, i) => txt(ctx, l, L, y + 160 + i * 8, GOLD));
    // höger: topplistan
    const R = x + 184, rw = w - 194;
    txt(ctx, t('Topplistan: du och vännerna'), R, y + 26, '#fff4c0');
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(R, y + 35, rw, 1);
    if (!G.V?.me()) {
      wrap(t('Skaffa en vänkod under Spela ihop, så hamnar du och dina vänner på topplistan.'), rw).forEach((l, i) => txt(ctx, l, R, y + 42 + i * 8, CHALK));
      return;
    }
    if (tav.laddar && !tav.lista) { txt(ctx, t('Hämtar …'), R, y + 42, CHALK_DIM); return; }
    const lista = tav.lista || [];
    if (!lista.length) { wrap(t('Ingen har tävlat än den här veckan. Bli först!'), rw).forEach((l, i) => txt(ctx, l, R, y + 42 + i * 8, CHALK)); return; }
    const jagIx = lista.findIndex((r) => r.jag), visa = lista.slice(0, 9);
    if (jagIx >= 9) visa[8] = lista[jagIx];
    visa.forEach((r, i) => {
      const ry = y + 40 + i * 15, rank = r === lista[jagIx] ? jagIx + 1 : i + 1;
      if (r.jag) { ctx.fillStyle = 'rgba(255,210,63,.18)'; ctx.fillRect(R - 2, ry - 2, rw + 4, 14); }
      const col = rank === 1 ? GOLD : r.jag ? '#fff4c0' : CHALK;
      txt(ctx, rank + '.', R, ry, col);
      txt(ctx, fit(r.namn, 60), R + 14, ry, col);
      // andras pizzanamn är fritext (inget filter) och visas därför inte: deras pizza syns som påläggen (Apple 1.2, 1.2-inskicket)
      if (r.jag) txt(ctx, fit(r.pizza || '', rw - 104), R + 78, ry, CHALK_DIM);
      else (r.ing || []).filter((id) => ING[id]).slice(-5).forEach((id, j) => ctx.drawImage(ingIcon(id), R + 78 + j * 12, ry - 1));
      txt(ctx, String(r.poang), R + rw, ry, col, { align: 'right' });
    });
  }

  function chip(ctx, id, x, y, w, h, label, on, { icon = null, data = null, disabled = false } = {}) {
    btn(ctx, id, x, y, w, h, label, { style: 'paper', font: SMALL, sel: on, icon, data, disabled });
  }

  return {
    name: 'designer',
    update(dt) { tm += dt; if (flashT > 0) flashT -= dt; if (delT > 0) delT -= dt; },
    draw(ctx) {
      ctx.drawImage(woodBench(384, 216), 0, 0);
      // ---------- vänster: förhandsvisningen ----------
      // en rund träskärbräda under pizzan
      ctx.fillStyle = 'rgba(40,20,10,.35)'; ctx.fillRect(16, 63, 124, 2);
      for (let y = 0; y < 36; y++) {
        const hw = Math.round(Math.sqrt(1 - ((y - 17.5) / 18) ** 2) * 62);
        ctx.fillStyle = y < 3 ? '#e8b878' : y > 31 ? '#7a4a24' : y % 5 === 0 ? '#b07a44' : '#c08a50';
        ctx.fillRect(78 - hw, 28 + y, hw * 2, 1);
      }
      const big = pizzaSprite(perfect(p), 'D');
      ctx.drawImage(big, 78 - (big.width >> 1), 46 - (big.height >> 1));
      // bubblan: så ser kunden beställa den
      // samma bubbla som gästerna har (0.5.2): namnet och «Äter här»
      { const nm = fit(p.name || '?', 42), l3 = t('Äter här'), iw = Math.max(30, Math.min(44, Math.max(textW(SMALL, nm), ICON.plate.width + 3 + textW(SMALL, l3)) + 4));
        const [bx, by] = bubble(ctx, 139, 62, iw, 19);
        txt(ctx, nm, bx + (iw >> 1), by + 2, '#2a1c1e', { align: 'center' });
        const w3 = ICON.plate.width + 3 + textW(SMALL, l3), x3 = bx + ((iw - w3) >> 1);
        ctx.drawImage(ICON.plate, x3, by + 9); txt(ctx, l3, x3 + ICON.plate.width + 3, by + 9, '#1f5f8f'); }
      // namnet
      ui.add('name', 6, 70, 130, 17);
      card(ctx, 6, 70, 130, 17, { tape: false, line: false });
      const caret = editing && (tm * 2 | 0) % 2 ? '_' : '';
      txt(ctx, fit(p.name.toUpperCase(), 112) + caret, 11, 75, INK, { font: BIG });
      ctx.drawImage(ICONS.pen, 125, 75);
      btn(ctx, 'dice', 140, 70, 17, 17, '', { style: 'paper', icon: ICONS.dice });
      // priset
      txt(ctx, t('Pris'), 8, 98, '#3a2414');
      btn(ctx, 'pminus', 30, 92, 16, 16, '', { style: 'tomato', icon: ICONS.minus });
      card(ctx, 49, 92, 50, 16, { tape: false, line: false });
      txt(ctx, kr(p.price), 74, 97, '#9e1b22', { font: BIG, align: 'center' });
      btn(ctx, 'pplus', 102, 92, 16, 16, '', { style: 'tomato', icon: ICONS.plus });
      const sug = suggestPrice(p);
      btn(ctx, 'psug', 122, 92, 36, 16, t('Förslag'), { style: 'paper', font: SMALL, sel: p.price === sug });
      const cost = costOf(p);
      txt(ctx, t('Råvaror {0} · förslag {1}', kr(cost), kr(sug)), 8, 113, '#4a2e18');
      txt(ctx, t('Vinst per pizza {0}', kr(p.price - cost)), 8, 121, p.price - cost > 0 ? '#1d5a2c' : '#9e1b22');
      // smakprofilen
      card(ctx, 6, 131, 152, 52, { tape: false, line: false, tint: 0xf6efe0 });
      txt(ctx, t('Smakprofil'), 11, 134, '#9e1b22');
      const P = profileOf(p);
      const cols = ['#e07ab0', '#5a8ac8', '#e0502a', '#e8b030', '#45b964'];
      TASTE_AXES.forEach((ax, i) => {
        const y = 143 + i * 8;
        txt(ctx, t(TASTE_NAME[ax]), 11, y, INK);
        const w = Math.min(96, Math.round(P[i] / 6 * 96));
        ctx.fillStyle = '#d8ccb4'; ctx.fillRect(56, y, 96, 5);
        ctx.fillStyle = cols[i]; ctx.fillRect(56, y, w, 5);
        ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(56, y, w, 1);
      });
      btn(ctx, 'panel', 6, 188, 98, 22, t('Provsmaka (3 gäster)'), { style: 'basil', font: SMALL });
      btn(ctx, 'tavling', 107, 188, 51, 22, t('Tävling'), { style: 'paper', font: SMALL, icon: ICONS.trophy });

      // ---------- höger: valen ----------
      txt(ctx, t('Sås'), 166, 22, '#3a2414');
      [...SAUCES, null].forEach((id, i) => chip(ctx, 'sauce:' + i, 166 + i * 60, 29, id ? 57 : 32, 14, id ? fit(t(ING[id].name), 38) : t('Ingen'), p.sauce === id, { data: id, icon: id ? ingIcon(id) : null }));   // tre såser + «ingen» (smalare)
      txt(ctx, t('Ost'), 166, 47, '#3a2414');
      [...CHEESES, null].forEach((id, i) => chip(ctx, 'cheese:' + i, 166 + i * 72, 54, 69, 14, id ? t(ING[id].name) : t('Ingen'), p.cheese === id, { data: id, icon: id ? ingIcon(id) : null }));
      // pålägg på en egen rad med flikarna (0.5.4, rapporten u5): en mörk skiljelinje under ostarna, och flikarna är
      // mörka flikar i stället för papperslappar, så att Vanliga inte ser ut som en tredje ostknapp
      ctx.fillStyle = 'rgba(58,36,20,.45)'; ctx.fillRect(164, 71, 214, 1);
      txt(ctx, t('Pålägg ({0}/{1})', p.tops.length, MAX_TOPS), 166, 77, '#3a2414');
      // två sidor pålägg: de vanliga och gourmetpåläggen (köp i appen); de låsta öppnar butiken
      btn(ctx, 'page:bas', 262, 74, 56, 12, t('Vanliga'), { style: 'dark', font: SMALL, sel: page === 'bas' });
      // p6 (0.8.2): andra fliken heter Extra och har gourmetpåläggen på första raden och vinterpåläggen på andra.
      // Ett låst pålägg är en papperslapp med ett hänglås i hörnet; den öppnar butiken.
      const lasta = !owns('gourmet') && !owns('vinter');
      btn(ctx, 'page:gourmet', 322, 74, 56, 12, t('Extra'), { style: 'dark', font: SMALL, sel: page === 'gourmet', icon: lasta ? ICONS.lock : null });
      const topChip = (id, x, y) => {
        const on = p.tops.includes(id);
        chip(ctx, 'top:' + id, x, y, 51, 14, fit(t(ING[id].name), 32), on, { data: id, icon: ingIcon(id), disabled: !on && p.tops.length >= MAX_TOPS });
      };
      if (page === 'bas') {
        BASE_TOPS.forEach((id, i) => topChip(id, 166 + (i % 4) * 54, 89 + (i >> 2) * 15));
      } else {
        [GOURMET_TOPS, VINTER_TOPS].forEach((rad, r) => rad.forEach((id, i) => {
          const x = 166 + (i % 4) * 54, y = 89 + r * 15;
          if (owns(ING[id].pack)) { topChip(id, x, y); return; }
          btn(ctx, 'golock', x, y, 51, 14, fit(t(ING[id].name), 32), { style: 'paper', font: SMALL, icon: ingIcon(id), data: ING[id].pack });
          ctx.drawImage(ICONS.lock, x + 51 - ICONS.lock.width + 2, y - 3);
        }));
        // fjärde platsen på vinterraden: «Vinter» som etikett
        txt(ctx, fit(t('Vinter'), 40), 166 + 3 * 54 + 25, 93 + 15, '#2a5a8a', { align: 'center' });
      }
      // betyget per kundgrupp eller provpanelen
      if (!panel) {
        card(ctx, 164, 121, 214, 63, { tape: false, line: false, tint: 0xfbf6ea });
        txt(ctx, t('Betyg per kundgrupp'), 170, 123, '#9e1b22');
        const R = ratingsOf(p, p.price);
        GROUPS.forEach((g, i) => {
          const y = 132 + i * 13;
          ctx.drawImage(groupIcon(g.id), 170, y);
          txt(ctx, t(g.name), 182, y + 2, INK);
          stars(ctx, 250, y, R[g.id]);
          const why = commentFor(p, g.id, p.price, () => 0.99);
          txt(ctx, fit(t(COMMENT[why] || ''), 84), 290, y + 2, '#6a6050');
        });
      } else {
        ctx.drawImage(cloth(214, 64), 164, 120);
        ctx.fillStyle = INK; ctx.fillRect(164, 120, 214, 1); ctx.fillRect(164, 183, 214, 1); ctx.fillRect(164, 120, 1, 64); ctx.fillRect(377, 120, 1, 64);
        panel.forEach((q, i) => {
          const y = 122 + i * 21;
          const spr = personSprite(q.look, 'down', 0);
          ctx.fillStyle = '#f1ebe0'; ctx.fillRect(167, y, 22, 19);
          ctx.drawImage(spr, 2, 1, 20, 18, 168, y + 1, 20, 18);
          ctx.fillStyle = INK; ctx.fillRect(166, y - 1, 24, 1); ctx.fillRect(166, y + 19, 24, 1); ctx.fillRect(166, y, 1, 19); ctx.fillRect(189, y, 1, 19);
          // pratbubbla med kommentaren
          const w = 182;
          ctx.fillStyle = INK; ctx.fillRect(193, y, w, 19); ctx.fillRect(191, y + 8, 2, 3);
          ctx.fillStyle = '#f4f1ea'; ctx.fillRect(194, y + 1, w - 2, 17); ctx.fillRect(192, y + 9, 2, 1);
          ctx.drawImage(groupIcon(q.gid), 197, y + 2);
          stars(ctx, 209, y + 2, q.st);
          txt(ctx, t(GROUPS.find((g) => g.id === q.gid).name), 247, y + 3, '#6a6050');
          txt(ctx, fit(t(q.c), w - 10), 198, y + 11, INK);
        });
        btn(ctx, 'closepanel', 362, 122, 13, 12, '', { style: 'paper', icon: ICONS.cross });
      }
      // knapparna ligger ovanför hemlinjen (0.5.3). «Ta bort från menyn» bor här i stället för ett litet ✕ på kortet.
      const canDel = !!old && s.menu.length > 1;
      btn(ctx, 'cancel', 166, 186, canDel ? 56 : 70, 24, t('Avbryt'), { style: 'paper', font: SMALL });
      if (canDel) btn(ctx, 'del', 226, 186, 64, 24, delT > 0 ? t('Säker?') : t('Ta bort'), { style: delT > 0 ? 'tomato' : 'paper', font: SMALL, icon: delT > 0 ? null : ICONS.cross });
      btn(ctx, 'save', canDel ? 294 : 252, 186, canDel ? 84 : 126, 24, t('Spara på menyn'), { style: 'tomato', font: SMALL });
      if (flash && flashT > 0) { const w = tw(flash) + 10; ctx.fillStyle = INK; ctx.fillRect(192 - (w >> 1), 172, w, 11); txt(ctx, flash, 192, 175, GOLD, { align: 'center' }); }
      drawHud(ctx, s);
      // rubriken (vad vi gör just nu) uppe till vänster, ovanför skärbrädan
      const title = old ? t('Ändra pizza {0}', slot + 1) : t('Ny pizza');
      txt(ctx, title, 7, 20, TOMATO, { font: BIG, shadow: '#3a2414' });
      if (tav) drawTavling(ctx);
    },
    click(r) {
      const id = r.id;
      if (tav) {
        if (id === 'tavstang') { tav = null; play('click'); }
        else if (id === 'tavla') tavla();
        return;
      }
      if (id === 'tavling') { oppnaTavling(); return; }
      if (id === '__disabled') { play('fel'); say(t('Högst {0} pålägg', MAX_TOPS)); return; }
      if (id.startsWith('sauce:')) { p.sauce = r.data; changed(); play('tap'); }
      else if (id.startsWith('cheese:')) { p.cheese = r.data; changed(); play('tap'); }
      else if (id.startsWith('page:')) { page = id.slice(5); play('tap'); }
      else if (id === 'golock') G.openShop?.('designer');
      else if (id.startsWith('top:')) {
        const i = p.tops.indexOf(r.data);
        if (i >= 0) p.tops.splice(i, 1); else if (p.tops.length < MAX_TOPS) p.tops.push(r.data);
        changed(); play('sprinkle');
      } else if (id === 'dice') { ideaIx = (ideaIx + 1) % ideas.length; p.name = ideaText(ideas[ideaIx]); named = true; play('tap'); }
      else if (id === 'name') {
        play('tap'); editing = true;
        G.editText(p.name, 14, (v) => { p.name = v; named = true; }, () => { editing = false; if (!p.name.trim()) { named = false; changed(); } });
      } else if (id === 'pminus') { p.price = Math.max(10, p.price - 5); priced = true; panel = null; play('tap'); }
      else if (id === 'pplus') { p.price = Math.min(300, p.price + 5); priced = true; panel = null; play('tap'); }
      else if (id === 'psug') { p.price = suggestPrice(p); priced = false; panel = null; play('tap'); }
      else if (id === 'panel') runPanel();
      else if (id === 'closepanel') panel = null;
      else if (id === 'cancel') { play('click'); G.goto('evening', { tab: 'meny' }); }
      else if (id === 'del') {
        if (delT > 0) { removeMenuPizza(s, slot); G.persist(); play('chalk'); G.goto('evening', { tab: 'meny' }); }
        else { delT = 2.5; play('tap'); }
      }
      else if (id === 'save') {
        if (!p.name.trim()) p.name = ideaText(ideas[0]);
        const ok = setMenuPizza(s, slot, p);
        if (ok === 'dup') { play('fel'); say(t('Den pizzan finns redan på menyn')); return; }
        if (ok === 'bench') { play('fel'); say(t('Menyn får ha högst {0} sorters pålägg', BENCH_TOPS)); return; }
        const h = bokfor();
        play('buy');
        G.goto('evening', { tab: 'meny', hemlig: h ? hemligText(h) : null });
      }
    },
    key(code) { if (code === 'Escape') { if (tav) tav = null; else G.goto('evening', { tab: 'meny' }); } },
    _debug: { pizza: () => ({ ...p, tops: [...p.tops] }), panel: () => panel, runPanel, tavling: oppnaTavling, tav: () => tav, tavla, setTops(a) { p.tops = [...a]; changed(); } },
  };
}

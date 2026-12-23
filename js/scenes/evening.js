// KVÄLLSMENYN: griffeltavlan på tegelväggen. Flikar (kritade lappar) till vänster: dagens resultat,
// grossisten, menyn och lokalen. Under dem anställ-lappen med sina två mätare och den stora
// tomatröda knappen «Nästa dag». Allt ritas i canvas i spelets formspråk.
import { personSprite } from '../folk/index.js';
import { BIG, SMALL } from '../core/floor-pix.js';
import { inredBild, bokBild, stallning, stolpe, planka, pil } from './smasaker.js';
import { ui, etikett, btn, txt, tw, fit, wrap, card, chalkboard, brickWall, meter, stars, groupIcon, ICONS, dim, CHALK, CHALK_DIM, GOLD, INK } from '../ui.js';
import { pizzaSprite, perfect, ingIcon } from '../pizza-art.js';
import { INGREDIENTS, ING, GROUPS, STAGES, HIRE_RULE, INRED, UTR, costOf, PACK, suggestPrice } from '../data.js';
import { HEMLIGA, HEMLIG_BONUS, bok, fyllFranMenyn, provadeLista } from '../recept.js';
import { owns, kop, PRODUCTS, erbjudAktivt, erbjudKvar, startaErbjud, klocka } from '../kop.js';
import { buy as kopIApp, priceText, canBuy } from '../shop.js';
import { drawIcon } from '../butik.js';
import { stageOf, nextStage, stageReady, upgradeStage, buy, packPrice, restockAll, menuIngredients, menuSlots, slotPrice, canBuySlot, buySlot, MENU_MAX, removeMenuPizza, applicants, hireMeters, hire, weekWage, hireUnlockStage, hasInred, buyInred, inredPatience, utrForslag, utrPris, utrNiva, utrSumma, utrNytt, kopUtr, UTR_ALLA } from '../state.js';
import { drawUtr, utrIkon, PER_SIDA } from './utrustning.js';
import { ratingsOf } from '../taste.js';
import { drawHud } from '../hud.js';
import { waiterLook, bagareLook, kassorLook, nameOf, BAKER_LOOK } from './day.js';
import { makeStreet } from './gata.js';
import { paintRoom, paintBench, paintDecor, paintTable, paintChair, TABLES_ALL } from '../room.js';
import { play, music } from '../sound.js';
import { t, kr } from '../i18n.js';
import { questText } from '../daily.js';

const TABS = [['dagen', 'Dagen'], ['grossist', 'Grossisten'], ['meny', 'Menyn'], ['lokal', 'Lokalen']];
const X0 = 96, Y0 = 26;

export function makeEvening(G, opts = {}) {
  music('kvall');
  const s = G.save;
  let tab = opts.tab || 'dagen';
  let overlay = null;              // { kind: 'upgrade' | 'hired', ... }
  let flash = null, flashT = 0;    // kort kritmeddelande
  let tm = 0;
  const say = (m) => { flash = m; flashT = 2.2; };
  // a4: kvällen tonar fram ur mörkret efter stängningen och siffrorna räknas upp (bara direkt efter en dag)
  const fresh = !!opts.row, COUNT0 = 0.35, COUNT = 1.2, STAR0 = COUNT0 + COUNT + 0.15, STARDT = 0.28;
  const countF = () => { if (!fresh) return 1; const k = Math.max(0, Math.min(1, (tm - COUNT0) / COUNT)); return 1 - (1 - k) * (1 - k) * (1 - k); };
  let starSnd = 0, rainT = 0;   // a6 (0.6.5): stjärnregn när dagen fick 5 stjärnor
  // p3 (0.7.9): startpaketet som erbjudande, en gång, efter första dagen med vinst (från dag 2) – när siffrorna har räknats upp
  let erbjudVantar = fresh && opts.row.profit > 0 && opts.row.day >= 2 && !owns('starter') && !kop.erbjud && canBuy(), erbjudBusy = false;
  const starsShown = (n) => (fresh ? Math.max(0, Math.min(n, Math.floor((tm - STAR0) / STARDT) + 1)) : n);
  // uppdrag som blev klara när dagen tog slut (0.6.0)
  if (opts.hemlig) { flash = fit(opts.hemlig, 280); flashT = 4; play('fanfare'); }
  else if (opts.quests?.length) { const q = opts.quests[0]; flash = fit(t('Uppdrag klart!') + ' ' + questText(q) + ' +' + kr(opts.quests.reduce((a, x) => a + x.reward, 0)), 280); flashT = 4.5; }
  // utrustningen (0.10.0): det som öppnats sedan i går ropas ut och märks på tavlan
  const nyUtr = utrNytt(s);
  if (nyUtr.length && !flash) { flash = fit(t('Ny utrustning: {0}', nyUtr.map((u) => t(u.name)).join(', ')), 280); flashT = 4.5; }
  if (opts.row?.betalt) { flash = fit(t('Betalt till grossisten: {0}', kr(opts.row.betalt)), 280); flashT = 4; }
  const nyaId = nyUtr.map((u) => u.id);
  function kopSteg(id) {
    if (!kopUtr(s, id)) { play('fel'); return; }
    G.persist(); play('buy'); G.st8?.('utr_' + id); G.st8?.('utr_steg_' + Math.ceil(utrSumma(s) / 10) * 10);
    if (!utrForslag(s) && utrSumma(s) >= UTR_ALLA && !nextStage(s)) window.balans8?.ingetAttKopa();
  }
  // m20 (0.5.13): de första kvällarna pekar guiden på verkstaden tills spelaren har öppnat den en gång
  const vHint = () => !s.verkstadSeen && s.day <= 4 && s.menu.length > 0 && !overlay;
  const vSlot = () => { const i = s.menu.findIndex((p) => p.name === 'Hawaii'); return i >= 0 ? i : Math.min(2, s.menu.length - 1); };
  function hintLabel(ctx, l, x, y, blink) {
    const w = tw(l) + 8;
    etikett(ctx, x, y, w, 11, { kant: '#d8a034', a: 1 });
    txt(ctx, l, x + 4, y + 3, blink ? '#fff4c0' : GOLD);
    return w;
  }
  function goldFrame(ctx, x, y, w, h) {
    if ((tm * 3 | 0) % 2) return;
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - 2, y - 2, w + 4, 2); ctx.fillRect(x - 2, y + h, w + 4, 2);
    ctx.fillRect(x - 2, y, 2, h); ctx.fillRect(x + w, y, 2, h);
  }
  function upArrow(ctx, x, y) {
    const b = Math.round(Math.abs(Math.sin(tm * 5)) * 3);
    ctx.drawImage(pil(true), x - 7, y + b);
  }
  function drawVHint(ctx) {
    if (!vHint()) return;
    if (tab !== 'meny') {
      // flikarna: Menyn lyser och en lapp bredvid
      goldFrame(ctx, 10, 62, 78, 15);
      // lappen längst ner i kvällens fält, där den inte skymmer dagens siffror
      hintLabel(ctx, fit(t('Gör din egen pizza') + ': ' + t('Tryck på {0}', t('Menyn')), 270), X0 + 4, 193, (tm * 2 | 0) % 2);
      return;
    }
    const n = menuSlots(s), i = vSlot(), p = s.menu[i];
    if (!p) return;
    const cols = n > 6 ? 4 : 3, cw = n > 6 ? 66 : 86, pitch = n > 6 ? 69 : 92, low = n > 8, ch = low ? 47 : 68, rp = low ? 49 : 74;
    const x = X0 + 4 + (i % cols) * pitch, y = Y0 + 18 + ((i / cols) | 0) * rp;
    goldFrame(ctx, x, y, cw, ch);
    upArrow(ctx, x + (cw >> 1), y + ch + 3);
    const l = t('Gör din egen: tryck på {0} och byt pålägg', p.name), w = tw(l) + 8;
    hintLabel(ctx, l, Math.max(X0 + 2, Math.min(380 - w, x + (cw >> 1) - (w >> 1))), y + ch + 21, (tm * 2 | 0) % 2);
  }

  function bust(ctx, look, x, y) {
    const spr = personSprite(look, 'down', 0);
    // porträttet: ljusblå fond med ljus ram som ett foto
    ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, 42, 50); ctx.fillStyle = '#fffbf0'; ctx.fillRect(x, y, 40, 48);
    ctx.fillStyle = '#a8d0d8'; ctx.fillRect(x + 2, y + 2, 36, 44); ctx.fillStyle = '#c4e4e4'; ctx.fillRect(x + 2, y + 2, 36, 18);
    // hela figuren i spelets egen pixelstorlek, framför en disk med rutig duk
    ctx.fillStyle = '#7cb8a0'; ctx.fillRect(x + 2, y + 34, 36, 12); ctx.fillStyle = '#acdcc0'; ctx.fillRect(x + 2, y + 34, 36, 1);
    ctx.fillStyle = 'rgba(44,26,32,.28)'; ctx.fillRect(x + 14, y + 42, 13, 2); ctx.drawImage(spr, x + 8, y + 3);
  }
  // en rad om den sökande, efter vad hen är bra på
  function blurb(a) {
    if (a.role === 'kassor') {
      if (a.speed >= 4) return 'Snabb vid kassan.';
      return ['Har jobbat i kiosk.', 'Räknar fort i huvudet.', 'Pluggar på dagarna.', 'Ler mot alla gäster.'][a.nameIx % 4];
    }
    if (a.role === 'bagare') {
      if (a.speed >= 4) return 'Kavlar deg på nolltid.';
      if (a.speed <= 2) return 'Ny i branschen.';
      return ['Har bakat i Neapel.', 'Älskar surdeg.', 'Har jobbat på bageri.', 'Gör egen tomatsås.'][a.nameIx % 4];
    }
    if (a.speed >= 4 && a.friendly >= 4) return 'Snabb och alltid glad.';
    if (a.speed >= 4) return 'Snabb som en moped.';
    if (a.friendly >= 4) return 'Ler mot alla gäster.';
    if (a.speed <= 2 && a.friendly <= 2) return 'Ny i branschen.';
    return ['Har jobbat på café.', 'Pluggar på dagarna.', 'Har kört pizzabud.', 'Vill lära sig baka.'][a.nameIx % 4];
  }
  // s2 (0.7.0): två roller – servitören och pizzabagaren i Trattorian
  const roleName = (e) => (e.role === 'bagare' ? t('Pizzabagare') : e.role === 'kassor' ? t('Kassör') : t('Servitör'));
  const lookOf = (e) => (e.role === 'bagare' ? bagareLook(e.lookSeed) : e.role === 'kassor' ? kassorLook(e.lookSeed) : waiterLook(e.lookSeed));
  const roleJob = (r) => (r === 'bagare' ? t('Lägger deg, sås och ost åt nästa gäst när bänken är tom.') : r === 'kassor' ? t('Tar kartongerna på passet till Ta med-kön. Ta med-gästerna väntar lugnare.') : t('Bär ut pizzorna från passet och tar betalt.'));
  function pips(ctx, x, y, n, col = '#cc3a32') {
    for (let i = 0; i < 5; i++) { ctx.fillStyle = INK; ctx.fillRect(x + i * 6, y, 5, 5); ctx.fillStyle = i < n ? col : '#e6d2ae'; ctx.fillRect(x + i * 6 + 1, y + 1, 3, 3); if (i < n) { ctx.fillStyle = 'rgba(255,255,230,.5)'; ctx.fillRect(x + i * 6 + 1, y + 1, 3, 1); } }
  }

  // ---------- flikarna ----------
  function drawDagen(ctx) {
    const r = s.last;
    if (!r) {
      txt(ctx, t('Välkommen till Hålet i väggen!'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const lines = wrap(t('Du har hyrt ett sunkigt hål i väggen med en gammal elugn. Baka varje pizza själv, håll kunderna nöjda och spara till nästa lokal. Kunderna beställer från din meny.'), 270);
      lines.forEach((l, i) => txt(ctx, l, X0 + 4, Y0 + 18 + i * 8, CHALK));
      txt(ctx, t('Tryck på Nästa dag för att öppna!'), X0 + 4, Y0 + 24 + lines.length * 8, '#a8e468');
    } else {
      txt(ctx, t('Dag {0} - resultat', r.day), X0 + 4, Y0 + 4, GOLD, { font: BIG });
      const L = [[t('Gäster'), r.guests], [t('Nöjda gäster'), r.happy], [t('Gick hem'), r.left], [t('Fel pizza'), r.wrong]];
      // a4 (0.6.3): direkt efter dagen räknas siffrorna upp och stjärnorna kommer sist, en i taget
      const f = countF(), v = (n) => Math.round(n * f), shownStars = starsShown(r.stars);
      L.forEach(([a, b], i) => { txt(ctx, a, X0 + 4, Y0 + 20 + i * 10, CHALK); txt(ctx, String(v(b)), X0 + 100, Y0 + 20 + i * 10, CHALK, { align: 'right' }); });
      if (r.stars) { txt(ctx, t('Dagens betyg'), X0 + 4, Y0 + 64, GOLD); stars(ctx, X0 + 4, Y0 + 73, shownStars); }
      const R = [[t('Intäkt'), r.revenue, 1], [t('Dricks'), r.tips, 1], [t('Råvaror'), -r.used, 0], [t('Hyra'), -r.rent, 0], [t('Löner'), -r.wages, 0]];
      R.forEach(([a, b], i) => { txt(ctx, a, X0 + 140, Y0 + 20 + i * 10, CHALK); txt(ctx, (b > 0 ? '+' : '') + kr(v(b)), X0 + 274, Y0 + 20 + i * 10, b < 0 ? '#ffb0a0' : '#c8f0a8', { align: 'right' }); });
      ctx.fillStyle = CHALK; ctx.fillRect(X0 + 140, Y0 + 71, 134, 1);
      txt(ctx, t('Vinst'), X0 + 140, Y0 + 75, GOLD, { font: BIG });
      txt(ctx, (r.profit > 0 ? '+' : '') + kr(v(r.profit)), X0 + 274, Y0 + 75, r.profit >= 0 ? '#a8e468' : '#ff6a6a', { font: BIG, align: 'right' });
    }
    // låga lager bland menyns råvaror
    const low = [...menuIngredients(s)].filter((id) => s.stock[id] < 6);
    const yb = Y0 + 94;
    if (low.length) {
      txt(ctx, t('Snart slut:'), X0 + 4, yb, '#ffb0a0');
      let x = X0 + 4 + tw(t('Snart slut:')) + 4;
      for (const id of low.slice(0, 6)) { ctx.drawImage(ingIcon(id), x, yb - 2); x += 14; txt(ctx, String(s.stock[id]), x, yb, s.stock[id] ? GOLD : '#ff6a6a'); x += 12; }
      btn(ctx, 'tab:grossist', X0 + 196, yb - 5, 80, 15, t('Till grossisten'), { style: 'chalk', font: SMALL });
    } else txt(ctx, t('Lagret räcker till menyn.'), X0 + 4, yb, '#c8f0a8');
    // nästa mål
    goalBlock(ctx, X0 + 4, yb + 12);
    // utrustningen: tavlan, och det billigaste steget direkt på knappen
    btn(ctx, 'utrknapp', X0 + 4, Y0 + 145, 92, 20, t('Utrustning'), { style: 'paper', font: SMALL, icon: nyaId.length ? ICONS.star : null });
    const u = utrForslag(s);
    if (u) {
      btn(ctx, 'utrkop', X0 + 100, Y0 + 145, 176, 20, fit(t(u.name), 86) + ' ' + (utrNiva(s, u.id) + 1) + '  ' + kr(utrPris(s, u)), { style: 'basil', font: SMALL, disabled: s.cash < utrPris(s, u), data: u.id });
      ctx.drawImage(utrIkon(u.id), X0 + 104, Y0 + 146);
    }
  }
  function goalBlock(ctx, x, y) {
    const rd = stageReady(s);
    if (rd) {
      txt(ctx, t('Nästa lokal: {0}', t(rd.stage.name)), x, y, GOLD);
      meterRow(ctx, x, y + 10, ICONS.smile, t('Nöjda gäster'), s.happyTotal, rd.stage.needHappy, `${s.happyTotal}/${rd.stage.needHappy}`);
      meterRow(ctx, x, y + 22, ICONS.coin, t('Kassa'), s.cash, rd.stage.cost, `${Math.round(s.cash)}/${rd.stage.cost}`);
      if (rd.cashOk && rd.happyOk) btn(ctx, 'tab:lokal', x + 190, y + 8, 82, 24, t('Bygg om!'), { style: 'tomato', font: BIG });
    } else {
      txt(ctx, t('Lokalen: {0}', t(stageOf(s).name)), x, y, GOLD);
      meterRow(ctx, x, y + 11, ICONS.star, t('Utrustning'), utrSumma(s), UTR_ALLA, `${utrSumma(s)}/${UTR_ALLA}`);
    }
  }
  function meterRow(ctx, x, y, icon, label, have, need, num) {
    ctx.drawImage(icon, x, y - 1);
    txt(ctx, label, x + 10, y, CHALK);
    meter(ctx, x + 84, y, 70, 5, need ? have / need : 1);
    txt(ctx, num, x + 160, y, have >= need ? '#a8e468' : CHALK);
  }

  function drawGrossist(ctx) {
    txt(ctx, t('Grossisten'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    txt(ctx, t('{0} portioner per förpackning', PACK), X0 + 100, Y0 + 6, CHALK_DIM);
    const used = menuIngredients(s);
    // gourmetpåläggen (köp i appen) står bara här när de är köpta; då blir raderna tätare (9 per kolumn)
    const list = INGREDIENTS.filter((ing) => !ing.pack || owns(ing.pack) || s.stock[ing.id] > 0);   // p6: vinterpåläggen likadant
    // p6: med båda paketen (fler än tio rader per kolumn) blir varje råvara en rad: namn, lagret som tal och knappen
    const per = Math.ceil(list.length / 2), tat = per > 10, rh = tat ? 12 : per > 7 ? 16 : 21, bh = tat ? 11 : per > 7 ? 14 : 16;
    list.forEach((ing, i) => {
      const col = i < per ? 0 : 1, row = i % per, x = X0 + 2 + col * 140, y = Y0 + 18 + row * rh;
      const on = used.has(ing.id);
      const n = s.stock[ing.id], ncol = n <= 0 ? '#ff6a6a' : on && n < 6 ? GOLD : CHALK_DIM;
      ctx.drawImage(ingIcon(ing.id), x, tat ? y + 2 : y + 1);
      if (tat) {
        txt(ctx, fit(t(ing.name), 52), x + 15, y + 3, on ? '#fff4c0' : CHALK_DIM);
        txt(ctx, String(n), x + 84, y + 3, ncol, { align: 'right' });
      } else {
        txt(ctx, fit(t(ing.name), 70), x + 15, y + 1, on ? '#fff4c0' : CHALK_DIM);
        txt(ctx, t('I lager {0}', n), x + 15, y + 9, ncol);
      }
      const pr = packPrice(ing.id);
      btn(ctx, 'buy:' + ing.id, x + 88, y, 46, bh, '+' + PACK + ' ' + kr(pr), { style: 'paper', font: SMALL, disabled: s.cash < pr, data: ing.id });
    });
    // fyll på allt menyn behöver
    let est = 0;
    for (const id of used) est += Math.max(0, Math.ceil((20 - s.stock[id]) / PACK)) * packPrice(id);
    btn(ctx, 'restock', X0 + 4, Y0 + 168, 170, 18, est ? t('Fyll på menyns råvaror ({0})', kr(est)) : t('Menyns råvaror är påfyllda'), { style: 'basil', font: SMALL, disabled: !est || s.cash < Math.min(...[...used].map(packPrice)) });
  }

  // «✎ Ändra» uppe till höger på kortet (0.5.3): hela kortet är knappen, lappen visar det. Ta bort finns i verkstaden.
  function andra(ctx, cx, cy, cw, i) {
    const wide = cw >= 80, l = t('Ändra'), w = wide ? Math.min(cw - 44, tw(l) + 13) : 11, x = cx + cw - w - 2, y = cy + 2;
    etikett(ctx, x, y, w, 10, { bg: '#ffe494', kant: '#b87c2c', a: 1 });
    ctx.drawImage(ICONS.pen, x + 1, y + 1);
    if (wide) txt(ctx, fit(l, w - 10), x + 10, y + 3, INK);
    void i;
  }
  function drawMeny(ctx) {
    const n = menuSlots(s);
    txt(ctx, t('Menyn'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    txt(ctx, t('{0} av {1} platser', s.menu.length, n), X0 + 50, Y0 + 6, CHALK_DIM);
    // en rad som säger vad man kan göra (0.5.3, rapporten u4): full meny = byt ut en pizza med ✎ Ändra
    const fullNu = s.menu.length >= n;
    txt(ctx, fit(fullNu ? t('Menyn är full: byt ut en pizza med Ändra') : t('Tryck på en pizza för att ändra den'), 170), X0 + 276, Y0 + 6, fullNu ? GOLD : CHALK_DIM, { align: 'right' });
    // fler än sex platser: fyra smalare lappar per rad; fler än åtta (upp till tolv): tre rader med låga lappar utan betygen
    const cols = n > 6 ? 4 : 3, cw = n > 6 ? 66 : 86, pitch = n > 6 ? 69 : 92, half = cw >> 1;
    const low = n > 8, ch = low ? 47 : 68, rp = low ? 49 : 74;
    for (let i = 0; i < n; i++) {
      const col = i % cols, row = (i / cols) | 0, x = X0 + 4 + col * pitch, y = Y0 + 18 + row * rp;
      const p = s.menu[i];
      if (!p) {
        btn(ctx, 'new:' + i, x, y, cw, ch, t('+ Ny pizza'), { style: 'chalk', font: SMALL, data: i });
        continue;
      }
      ui.add('edit:' + i, x, y, cw, ch, i);
      const down = ui.pressed === 'edit:' + i ? 1 : 0;
      card(ctx, x + down, y + down, cw, ch, { tape: true, line: false });
      const cx = x + down, cy = y + down;
      txt(ctx, String(i + 1), cx + 4, cy + 4, '#b42c30', { font: BIG });
      const sp = pizzaSprite(perfect(p), 'C');
      ctx.drawImage(sp, cw >= 80 ? cx + 14 : cx + half - (sp.width >> 1), cy + 5);   // breda kort: pizzan till vänster, «✎ Ändra» till höger
      txt(ctx, fit(p.name, cw - 6), cx + half, cy + 22, INK, { align: 'center' });
      txt(ctx, kr(p.price), cx + half, cy + 30, '#b42c30', { font: BIG, align: 'center' });
      txt(ctx, fit(t('Råvaror {0}', kr(costOf(p))), cw - 4), cx + half, cy + 40, '#6a6050', { align: 'center' });
      andra(ctx, cx, cy, cw, i);
      if (low) continue;
      const R = ratingsOf(p, p.price), gw = cols === 4 ? 31 : 41, sq = cols === 4 ? 4 : 5;
      GROUPS.forEach((g, gi) => {
        const gx = cx + 3 + (gi & 1) * gw, gy = cy + 48 + (gi >> 1) * 9;
        ctx.drawImage(groupIcon(g.id), gx, gy);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k < R[g.id] ? '#e8a020' : '#e6d2ae'; ctx.fillRect(gx + 10 + k * sq, gy + 2, sq - 1, sq - 1); }
      });
    }
    const full = s.menu.length >= n;
    // s8: «Ny pizza» blev smalare så att Receptboken får plats bredvid
    // bredderna efter texten (franska och nederländska «Ny pizza» är långa); ikonen på Ny pizza faller bort om den inte får plats
    const lN = t('Ny pizza'), lR = t('Recept'), wR = Math.min(60, tw(lR) + 20), wN = 123 - wR;
    btn(ctx, 'newpizza', X0 + 4, Y0 + 166, wN, 20, lN, { style: 'tomato', font: SMALL, icon: tw(lN) + 18 <= wN ? ICONS.slice : null, disabled: full });
    btn(ctx, 'receptbok', X0 + 7 + wN, Y0 + 166, wR, 20, lR, { style: 'paper', font: SMALL, icon: ICONS.book });
    // en plats till för spelpengar (2 500 kr de två första, sedan 2 500 kr dyrare för varje), högst tolv
    if (canBuySlot(s)) {
      btn(ctx, 'slot', X0 + 130, Y0 + 166, owns('menu') ? 146 : 92, 20, t('+1 plats {0}', kr(slotPrice(s))), { style: 'basil', font: SMALL, disabled: s.cash < slotPrice(s) });
      if (!owns('menu')) btn(ctx, 'shop:meny', X0 + 226, Y0 + 166, 50, 20, t('+2 butik'), { style: 'chalk', font: SMALL, icon: ICONS.coin });
    } else if (full) wrap(t('Menyn är full ({0} platser) - tryck på en pizza för att byta ut den', MENU_MAX), 144).forEach((l, i) => txt(ctx, l, X0 + 130, Y0 + 168 + i * 8, CHALK_DIM));
  }

  // p4 (0.8.0): «Saknas pengar?» – när bara kassan saknas vid Bygg om eller Anställ visas den minsta kassapåse som
  // täcker skillnaden, med vad den räcker till. Bara i appen (där köp går) och bara när det andra kravet är uppfyllt.
  const PASAR = ['kassa1', 'kassa2', 'kassa3'];
  const pasFor = (saknas) => (saknas > 0 && canBuy() ? PASAR.find((k) => PRODUCTS[k].cash >= saknas) || null : null);
  function saknasRad(ctx, x, y, w, saknas, mal) {
    const k = pasFor(saknas);
    if (!k) return false;
    const p = PRODUCTS[k], bw = 62;
    card(ctx, x, y, w, 26, { tape: false, line: false, tint: 0xfff2c0 });
    drawIcon(ctx, k, x + 14, y + 13);
    txt(ctx, fit(t('Saknas {0}?', kr(Math.ceil(saknas))) + ' ' + t(p.name) + ': +' + kr(p.cash), w - bw - 40), x + 30, y + 5, INK);
    txt(ctx, fit(mal, w - bw - 40), x + 30, y + 15, '#1d5a2c');
    btn(ctx, 'saknas:' + k, x + w - bw - 4, y + 4, bw, 18, erbjudBusy ? '...' : priceText(k), { style: 'tomato', font: SMALL, data: k, disabled: erbjudBusy });
    return true;
  }

  function kopPase(k) {
    if (erbjudBusy) return;
    erbjudBusy = true; play('click'); G.st8?.('saknas_' + k);
    kopIApp(k).then((res) => {
      erbjudBusy = false;
      if (res === 'ok') { play('buy'); G.onPurchase?.(k); say(t('Tack! {0} i kassan', kr(PRODUCTS[k].cash))); }
      else if (res === 'pending') say(t('Köpet väntar på godkännande'));
      else if (res !== 'cancel') { play('fel'); say(t('Något gick fel. Försök igen.')); }
    });
  }

  function drawLokal(ctx) {
    const cur = stageOf(s), nx = nextStage(s);
    txt(ctx, t('Lokalen'), X0 + 4, Y0 + 4, GOLD, { font: BIG });
    const info = (st, x, y, w, head) => {
      card(ctx, x, y, w, 72, { tape: false });
      txt(ctx, head, x + 5, y + 2, '#b42c30');
      txt(ctx, fit(t(st.name), w - 8), x + 5, y + 12, INK, { font: BIG });
      [[t('Bord'), st.tables], [t('Ugnsplatser'), `${st.ovenSlots} (${t(st.oven === 'el' ? 'gammal elugn' : 'stenugn')})`], [t('Menyplatser'), Math.min(MENU_MAX, menuSlots(s) - cur.menuSlots + st.menuSlots)], [t('Hyra per dag'), kr(st.rent)]]
        .forEach(([a, b], i) => { txt(ctx, a, x + 5, y + 26 + i * 9, '#4a4038'); txt(ctx, String(b), x + w - 5, y + 26 + i * 9, INK, { align: 'right' }); });
    };
    info(cur, X0 + 4, Y0 + 18, 130, t('Nu'));
    if (nx) {
      info(nx, X0 + 146, Y0 + 18, 130, t('Nästa'));
      const rd = stageReady(s);
      meterRow(ctx, X0 + 4, Y0 + 104, ICONS.smile, t('Nöjda gäster'), s.happyTotal, nx.needHappy, `${s.happyTotal}/${nx.needHappy}`);
      meterRow(ctx, X0 + 4, Y0 + 116, ICONS.coin, t('Kassa'), s.cash, nx.cost, `${Math.round(s.cash)}/${nx.cost}`);
      const visad = rd.happyOk && !rd.cashOk && saknasRad(ctx, X0 + 4, Y0 + 128, 272, nx.cost - s.cash, t('Räcker till {0}', t(nx.name)));
      if (!visad) {
        const lines = wrap(nx.chef ? t('Fem bord, flaggor under taket, gäster med mer tålamod och en pizzabagare att anställa.') : t('Skurat golv, rutiga dukar, fyra bord och en stenugn med två platser.'), 270);
        lines.forEach((l, i) => txt(ctx, l, X0 + 4, Y0 + 132 + i * 8, CHALK));
      }
      btn(ctx, 'inredning', X0 + 4, Y0 + 158, 88, 26, t('Inredning ({0}/{1})', (s.inred || []).length, INRED.length), { style: 'paper', font: SMALL });
      btn(ctx, 'utrknapp', X0 + 96, Y0 + 158, 74, 26, t('Utrustning'), { style: 'paper', font: SMALL });
      btn(ctx, 'upgrade', X0 + 174, Y0 + 158, 102, 26, t('Bygg om ({0})', kr(nx.cost)), { style: 'tomato', font: SMALL, disabled: !(rd.cashOk && rd.happyOk) });
    } else {
      card(ctx, X0 + 146, Y0 + 18, 130, 72, { tape: false, tint: 0xe6d8c0 });
      ctx.drawImage(ICONS.lock, X0 + 152, Y0 + 24);
      btn(ctx, 'inredning', X0 + 4, Y0 + 158, 140, 26, t('Inredning ({0}/{1})', (s.inred || []).length, INRED.length), { style: 'paper', font: SMALL, icon: ICONS.star });
      btn(ctx, 'utrknapp', X0 + 150, Y0 + 158, 126, 26, t('Utrustning'), { style: 'paper', font: SMALL });
      txt(ctx, t('Fler lokaler'), X0 + 162, Y0 + 26, INK, { font: BIG });
      wrap(t('Kommer i en uppdatering.'), 118).forEach((l, i) => txt(ctx, l, X0 + 152, Y0 + 42 + i * 8, '#4a4038'));
    }
  }

  // ---------- inredningen (s6, 0.7.4) ----------
  function inredIcon(ctx, id, x, y) {
    ctx.drawImage(inredBild(id), x - 1, y - 1);
  }
  // ---------- receptboken (s8, 0.7.6) ----------
  // Vänster sida: alla provade pizzor med stjärnorna per kundgrupp (flest stjärnor först, sex per sida).
  // Höger sida: de åtta hemliga recepten. Tryck på ett recept för att lägga det på menyn.
  function drawBok(ctx) {
    dim(ctx, 0.6);
    const x = 14, y = 22, w = 356, h = 190;
    ctx.drawImage(bokBild(w, h, 8, w - 8 - 166, 21, 166, h - 27), x, y);
    ctx.drawImage(ICONS.book, x + 10, y + 6);
    txt(ctx, t('Receptboken'), x + 21, y + 5, GOLD, { font: BIG, shadow: '#3a2226' });
    btn(ctx, 'closeov', x + w - 21, y + 4, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    const py = y + 21, ph = h - 27, pw = 166, L = x + 8, R = x + w - 8 - pw;
    txt(ctx, fit(t('Tryck på ett recept för att lägga det på menyn'), R + pw - 28 - (x + 104)), R + pw - 28, y + 8, '#f0d8b8', { align: 'right' });
    // vänster: provade pizzor
    const lista = provadeLista(s), per = 6, sidor = Math.max(1, Math.ceil(lista.length / per));
    overlay.sida = Math.max(0, Math.min(overlay.sida || 0, sidor - 1));
    txt(ctx, t('Provade pizzor ({0})', lista.length), L + 5, py + 4, '#982634');
    lista.slice(overlay.sida * per, overlay.sida * per + per).forEach((e, i) => {
      const ry = py + 15 + i * 21;
      ui.add('rb:' + i, L + 2, ry - 1, pw - 4, 20, e);
      if (ui.pressed === 'rb:' + i) { ctx.fillStyle = '#f0e4c8'; ctx.fillRect(L + 2, ry - 1, pw - 4, 20); }
      if (i) { ctx.fillStyle = '#e6dcc6'; ctx.fillRect(L + 4, ry - 2, pw - 8, 1); }
      const sp = pizzaSprite(perfect(e), 'C');
      ctx.drawImage(sp, L + 4, ry + 2);
      txt(ctx, fit(e.n, pw - 72), L + 32, ry + 1, INK);
      txt(ctx, kr(e.price), L + pw - 5, ry + 1, '#982634', { align: 'right' });
      GROUPS.forEach((g, gi) => {
        const gx = L + 32 + gi * 33;
        ctx.drawImage(groupIcon(g.id), gx, ry + 10);
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k < e.r[g.id] ? '#e8a020' : '#e6d2ae'; ctx.fillRect(gx + 10 + k * 4, ry + 12, 3, 3); }
      });
    });
    if (!lista.length) wrap(t('Provsmaka en pizza under Ny pizza, så skrivs den in här.'), pw - 12).forEach((l, i) => txt(ctx, l, L + 6, py + 18 + i * 8, '#6a6050'));
    if (sidor > 1) {
      const by = py + ph - 15;
      btn(ctx, 'rbprev', L + 5, by, 18, 12, '', { style: 'paper', icon: ICONS.left, disabled: overlay.sida <= 0 });
      txt(ctx, `${overlay.sida + 1}/${sidor}`, L + (pw >> 1), by + 3, '#6a6050', { align: 'center' });
      btn(ctx, 'rbnext', L + pw - 23, by, 18, 12, '', { style: 'paper', icon: ICONS.right, disabled: overlay.sida >= sidor - 1 });
    }
    // höger: hemliga recept
    const b = bok(s);
    txt(ctx, t('Hemliga recept ({0}/{1})', b.h.length, HEMLIGA.length), R + 5, py + 4, '#982634');
    txt(ctx, '+' + kr(HEMLIG_BONUS), R + pw - 5, py + 4, '#1d5a2c', { align: 'right' });
    HEMLIGA.forEach((hm, i) => {
      const ry = py + 15 + i * 18, hit = b.h.includes(hm.id);
      if (i) { ctx.fillStyle = '#e6dcc6'; ctx.fillRect(R + 4, ry - 2, pw - 8, 1); }
      if (hit) {
        ui.add('rh:' + i, R + 2, ry - 1, pw - 4, 17, hm);
        if (ui.pressed === 'rh:' + i) { ctx.fillStyle = '#f0e4c8'; ctx.fillRect(R + 2, ry - 1, pw - 4, 17); }
        ctx.drawImage(ICONS.check, R + 5, ry + 1);
        txt(ctx, fit(t(hm.name), pw - 20), R + 15, ry + 1, '#1d5a2c');
        [hm.sauce === undefined ? 'tomat' : hm.sauce, hm.cheese === undefined ? 'mozzarella' : hm.cheese, ...hm.tops].filter(Boolean)
          .forEach((id, j) => ctx.drawImage(ingIcon(id), R + 15 + j * 13, ry + 8));
      } else {
        ctx.drawImage(ICONS.lock, R + 5, ry + 3);
        wrap(t(hm.hint), pw - 20).slice(0, 2).forEach((l, j) => txt(ctx, l, R + 15, ry + 1 + j * 8, '#6a6050'));
      }
    });
  }
  // ett recept ur boken till en ny plats på menyn (designern öppnas med receptet)
  function bokTillMenyn(pz) {
    if (pz.tops.some((id) => ING[id].pack && !owns(ING[id].pack))) { G.openShop?.('receptbok'); return; }
    if (s.menu.length >= menuSlots(s)) { overlay = null; play('fel'); say(t('Menyn är full: byt ut en pizza med Ändra')); return; }
    play('click');
    G.goto('designer', { slot: s.menu.length, preset: pz });
  }

  function drawErbjud(ctx) {
    dim(ctx, 0.65);
    const x = 52, y = 34, w = 280, h = 150, p = PRODUCTS.starter, kvar = erbjudKvar() || 0;
    card(ctx, x, y, w, h, { tape: true, tint: 0xfff6dc });
    txt(ctx, t('Grattis till vinsten!'), x + w / 2, y + 9, '#1d5a2c', { font: BIG, align: 'center' });
    txt(ctx, t('Erbjudande: {0}', t(p.name)), x + w / 2, y + 23, '#982634', { font: BIG, align: 'center' });
    drawIcon(ctx, 'starter', x + 46, y + 62);
    txt(ctx, fit(t(p.desc), w - 96), x + 86, y + 44, INK);
    txt(ctx, fit(G.shop?.worth?.() || '', w - 96), x + 86, y + 55, '#1d5a2c');
    txt(ctx, fit(t('Finns bara i 48 timmar.'), w - 96), x + 86, y + 66, '#4a4038');
    txt(ctx, t('Kvar: {0}', klocka(kvar)), x + 86, y + 78, '#cc3a32', { font: BIG });
    btn(ctx, 'erbjud:kop', x + 16, y + h - 48, w - 32, 22, erbjudBusy ? '...' : t('Köp för {0}', priceText('starter')), { style: 'tomato', font: BIG, disabled: erbjudBusy || kvar <= 0 });
    btn(ctx, 'erbjud:nej', x + w / 2 - 50, y + h - 23, 100, 19, t('Inte nu'), { style: 'paper', font: SMALL });
  }

  function drawInred(ctx) {
    dim(ctx, 0.6);
    const x = 26, y = 24, w = 332, h = 186;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Inredning'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closeov', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    txt(ctx, fit(t('Syns på gatan och ger gästerna mer tålamod: +{0} s nu', inredPatience(s)), w - 20), x + 10, y + 24, CHALK);
    INRED.forEach((it, i) => {
      const cx = x + 10 + (i % 2) * 158, cy = y + 36 + (i >> 1) * 74, cw = 152, ch = 68, own = hasInred(s, it.id);
      card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: own ? 0xe4f2dc : 0xfbf6ea });
      inredIcon(ctx, it.id, cx + 6, cy + 8);
      txt(ctx, fit(t(it.name), cw - 34), cx + 28, cy + 8, INK, { font: BIG });
      wrap(t(it.desc), cw - 34).slice(0, 2).forEach((l, j) => txt(ctx, l, cx + 28, cy + 20 + j * 8, '#4a4038'));
      txt(ctx, t('+{0} s tålamod', it.pat), cx + 28, cy + 38, '#1d5a2c');
      if (own) txt(ctx, t('Köpt'), cx + cw - 8, cy + ch - 16, '#1d5a2c', { font: BIG, align: 'right' });
      else btn(ctx, 'inred:' + it.id, cx + 6, cy + ch - 20, cw - 12, 15, t('Köp för {0}', kr(it.price)), { style: 'basil', font: SMALL, disabled: s.cash < it.price, data: it.id });
    });
  }

  // ---------- anställ: lappen till vänster och panelen ----------
  function drawHireCard(ctx, x, y) {
    const m = hireMeters(s);
    const id = 'hire';
    ui.add(id, x, y, 78, 54);
    const d = ui.pressed === id ? 1 : 0;
    card(ctx, x + d, y + d, 78, 54, { tape: true, line: false, tint: m.open && !m.full ? 0xfff2c0 : 0xf1ebe0 });
    txt(ctx, m.full ? t('Personal') : t('Anställ'), x + 6 + d, y + 5 + d, m.open || m.full ? '#1d5a2c' : '#7a1a22', { font: BIG });
    if (!m.open && !m.full) ctx.drawImage(ICONS.lock, x + 68 + d, y + 4 + d);
    if (m.locked) {
      // solo-lokalen: ingen mätare, bara var anställningen låses upp
      const un = hireUnlockStage(s);
      txt(ctx, t('Här gör du'), x + 6 + d, y + 18 + d, '#4a4038');
      txt(ctx, t('allt själv.'), x + 6 + d, y + 26 + d, '#4a4038');
      ctx.fillStyle = '#7a1a22'; ctx.fillRect(x + 4 + d, y + 35 + d, 70, 1);
      txt(ctx, t('Låses upp i'), x + 6 + d, y + 38 + d, '#7a1a22');
      txt(ctx, fit(t(un ? un.name : 'Kvarterspizzerian'), 68), x + 6 + d, y + 46 + d, '#7a1a22');
      return;
    }
    if (m.full) {
      if (s.staff.length > 2) {
        s.staff.slice(0, 3).forEach((e, i) => txt(ctx, fit(nameOf(e.nameIx) + ' · ' + roleName(e), 68), x + 6 + d, y + 19 + i * 10 + d, i % 2 ? '#6a6050' : INK));
        return;
      }
      if (s.staff.length > 1) {
        s.staff.slice(0, 2).forEach((e, i) => { txt(ctx, fit(nameOf(e.nameIx), 66), x + 6 + d, y + 18 + i * 17 + d, INK); txt(ctx, fit(roleName(e), 66), x + 6 + d, y + 26 + i * 17 + d, '#6a6050'); });
        return;
      }
      const e = s.staff[0];
      txt(ctx, fit(nameOf(e.nameIx), 64), x + 6 + d, y + 18 + d, INK);
      txt(ctx, roleName(e), x + 6 + d, y + 27 + d, '#6a6050');
      txt(ctx, t('Lön {0}/dag', kr(e.wage)), x + 6 + d, y + 37 + d, '#6a6050');
      return;
    }
    ctx.drawImage(ICONS.coin, x + 5 + d, y + 18 + d);
    meter(ctx, x + 14 + d, y + 19 + d, 58, 4, m.cash / m.needCash);
    txt(ctx, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`, x + 14 + d, y + 26 + d, m.cashOk ? '#1d5a2c' : '#6a6050');
    ctx.drawImage(ICONS.slice, x + 4 + d, y + 35 + d);
    meter(ctx, x + 14 + d, y + 36 + d, 58, 4, m.avg / m.needAvg);
    txt(ctx, `${m.avg.toFixed(1)}/${m.needAvg} ${t('per dag')}`, x + 14 + d, y + 43 + d, m.avgOk ? '#1d5a2c' : '#6a6050');
  }
  function drawHirePanel(ctx) {
    dim(ctx, 0.6);
    const x = 26, y = 24, w = 332, h = 186;
    ctx.drawImage(chalkboard(w, h), x, y);
    const m = hireMeters(s);
    const bag = m.role === 'bagare', kas = m.role === 'kassor';
    txt(ctx, m.full ? t('Personalen') : m.locked ? t('Anställa?') : bag ? t('Anställ en pizzabagare') : kas ? t('Anställ en kassör') : t('Anställ en servitör'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closehire', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    if (m.full) {
      const n = Math.min(3, s.staff.length), cw = n >= 3 ? 100 : 150, gap = n >= 3 ? 106 : 160;
      s.staff.slice(0, 3).forEach((e, i) => {
        const cx = x + 10 + i * gap, tx = cx + (n >= 3 ? 6 : 52), ty = n >= 3 ? y + 82 : y + 34;
        card(ctx, cx, y + 26, cw, 100, { tape: true, line: false });
        bust(ctx, lookOf(e), cx + 6, y + 34);
        txt(ctx, fit(nameOf(e.nameIx), cw - (tx - cx) - 4), n >= 3 ? cx + 52 : tx, y + 34, INK, { font: BIG });
        txt(ctx, fit(roleName(e), cw - 56), cx + 52, y + 45, '#6a6050');
        txt(ctx, t('Snabbhet'), n >= 3 ? cx + 52 : tx, n >= 3 ? y + 56 : y + 56, INK); pips(ctx, n >= 3 ? cx + 52 : tx, y + 63, e.speed);
        if (e.role === 'servitor') { txt(ctx, t('Vänlighet'), n >= 3 ? cx + 52 : tx, y + 72, INK); pips(ctx, n >= 3 ? cx + 52 : tx, y + 79, e.friendly, '#74b64c'); }
        txt(ctx, fit(t('Lön {0}/dag', kr(e.wage)), cw - 10), cx + 6, y + 112, INK);
        if (n > 1) wrap(roleJob(e.role), cw).slice(0, 4).forEach((l, j) => txt(ctx, l, cx, y + 132 + j * 8, CHALK));
      });
      if (n === 1) {
        const nx = s.stage >= 2 ? ' ' + t('Nästa: en kassör för Ta med-kön.') : '';
        wrap(t('Hen tar pizzorna från passet till rätt gäst och tar betalt. Du bakar.') + nx, 150).forEach((l, i) => txt(ctx, l, x + 170, y + 30 + i * 8, CHALK));
      } else if (!stageOf(s).chef) wrap(t('I Trattorian kan du också anställa en pizzabagare.'), w - 20).forEach((l, i) => txt(ctx, l, x + 10, y + h - 18 + i * 8, GOLD));
      return;
    }
    if (m.locked) {
      const un = hireUnlockStage(s);
      const L = wrap(t('I Hålet i väggen gör du allt själv: bakar, tar betalt och serverar. Med en ny lokal kommer friheten.'), w - 24);
      L.forEach((l, i) => txt(ctx, l, x + 10, y + 26 + i * 8, CHALK));
      const yy = y + 34 + L.length * 8;
      card(ctx, x + 10, yy, w - 20, 26 + 8 * 2 + 6, { tape: true, line: false, tint: 0xfbf6ea });
      ctx.drawImage(ICONS.lock, x + 18, yy + 9);
      txt(ctx, t('Låses upp i {0}', t(un ? un.name : 'Kvarterspizzerian')), x + 30, yy + 10, '#7a1a22', { font: BIG });
      const L2 = wrap(t('Där kan du anställa en servitör när kassan räcker till {0} veckolöner och du har i snitt {1} gäster om dagen ({2} dagar).', HIRE_RULE.weeks, HIRE_RULE.guestsAvg, HIRE_RULE.days), w - 44);
      L2.forEach((l, i) => txt(ctx, l, x + 18, yy + 26 + i * 8, '#4a4038'));
      const rd = stageReady(s);
      if (rd) {
        const ym2 = yy + 60;
        txt(ctx, t('Nästa lokal: {0}', t(rd.stage.name)), x + 10, ym2, GOLD);
        meterRow(ctx, x + 10, ym2 + 11, ICONS.smile, t('Nöjda gäster'), s.happyTotal, rd.stage.needHappy, `${s.happyTotal}/${rd.stage.needHappy}`);
        meterRow(ctx, x + 10, ym2 + 23, ICONS.coin, t('Kassa'), s.cash, rd.stage.cost, `${Math.max(0, Math.round(s.cash))}/${rd.stage.cost}`);
      }
      return;
    }
    const intro = wrap(kas ? t('En kassör tar kartongerna på passet till Ta med-kön, så att servitören kan ta borden. Ta med-gästerna väntar lugnare.') : bag ? t('I Trattorian kan du anställa en pizzabagare. Hen lägger deg, sås och ost åt nästa gäst, så att du bara behöver lägga på pålägget.') : t('Man börjar alltid själv. När kassan och gästerna räcker kan du anställa en servitör som bär ut pizzorna och tar betalt medan du bakar.'), w - 24);
    intro.forEach((l, i) => txt(ctx, l, x + 10, y + 24 + i * 8, CHALK));
    const ym = y + 26 + intro.length * 8;
    meterRow(ctx, x + 10, ym, ICONS.coin, t('Kassa'), m.cash, m.needCash, `${Math.max(0, Math.round(m.cash))}/${m.needCash}`);
    txt(ctx, t('= {0} veckolöner', HIRE_RULE.weeks), x + 214, ym, CHALK_DIM);
    meterRow(ctx, x + 10, ym + 12, ICONS.slice, t('Gäster/dag'), m.avg, m.needAvg, `${m.avg.toFixed(1)}/${m.needAvg}`);
    txt(ctx, t('snitt {0} dagar', HIRE_RULE.days), x + 214, ym + 12, CHALK_DIM);
    const apps = applicants(s), yc = ym + 26;
    apps.forEach((a, i) => {
      const cx = x + 10 + i * 106, cw = 100, chh = y + h - yc - 8;
      card(ctx, cx, yc, cw, chh, { tape: true, line: false, tint: m.open ? 0xfbf6ea : 0xd8d0c4 });
      bust(ctx, lookOf(a), cx + 5, yc + 6);
      txt(ctx, fit(nameOf(a.nameIx), 50), cx + 49, yc + 7, INK, { font: BIG });
      txt(ctx, t('Snabbhet'), cx + 49, yc + 18, '#4a4038'); pips(ctx, cx + 49, yc + 25, a.speed);
      if (!bag && !kas) { txt(ctx, t('Vänlighet'), cx + 49, yc + 33, '#4a4038'); pips(ctx, cx + 49, yc + 40, a.friendly, '#74b64c'); }
      txt(ctx, t('Lön {0}/dag', kr(a.wage)), cx + 5, yc + 57, INK);
      // receptlappens nedre halva: en rad om personen och vad anställningen kräver i kassan
      ctx.fillStyle = '#e6d2ae'; for (let xx = cx + 5; xx < cx + cw - 5; xx += 2) ctx.fillRect(xx, yc + 66, 1, 1);
      txt(ctx, fit(t(blurb(a)), cw - 10), cx + 5, yc + 70, '#6a5a48');
      const need = HIRE_RULE.weeks * weekWage(a.wage);
      txt(ctx, fit(t('Kräver {0} i kassan', kr(need)), cw - 10), cx + 5, yc + 79, s.cash >= need ? '#1d5a2c' : '#9a3a2a');
      const can = m.open && s.cash >= need;
      btn(ctx, 'hireapp:' + i, cx + 5, yc + chh - 20, cw - 10, 15, m.open ? t('Anställ') : t('Låst'), { style: 'basil', font: SMALL, disabled: !can, data: a });
    });
    if (!m.open) {
      ctx.fillStyle = 'rgba(34,18,28,.35)'; ctx.fillRect(x + 8, yc - 2, w - 16, y + h - yc - 4);
      const mal = bag ? t('Räcker till pizzabagaren') : kas ? t('Räcker till kassören') : t('Räcker till servitören');
      if (m.avgOk && !m.cashOk && saknasRad(ctx, x + 30, yc + 30, w - 60, m.needCash - m.cash, mal)) return;
      const s2 = t('Fyll båda mätarna för att låsa upp'), ww = tw(s2) + 12;
      etikett(ctx, x + (w >> 1) - (ww >> 1), yc + 36, ww, 12, { kant: '#d8a034', a: 1 });
      ctx.drawImage(ICONS.lock, x + (w >> 1) - (ww >> 1) - 10, yc + 35);
      txt(ctx, s2, x + (w >> 1), yc + 39, GOLD, { align: 'center' });
    }
  }
  // a3 (0.6.2): lokalbytet visas – byggställning på gatan, ett svep och sedan det nya köket, innan grattiskortet
  const BUILD = 2.8, SWEEP = 0.7, SHOW = 3;
  let street = null, newRoom = null;
  function drawScaffold(ctx, p) {
    const x0 = 146, x1 = 240, y0 = 30, y1 = 130, n = 7;
    if (p > 0.25) {   // byggnätet
      const nw = Math.round((x1 - x0) * Math.min(1, (p - 0.25) / 0.6)); if (nw > 0) ctx.drawImage(stallning(x1 - x0, y1 - y0), 0, 0, nw, y1 - y0, x0, y0, nw, y1 - y0);
    }
    for (let i = 0; i < n; i++) {
      if (i / (n - 1) > p * 1.4) break;
      const x = x0 + i * 15;
      ctx.drawImage(stolpe(y1 - y0), x - 1, y0 - 1);
    }
    const shown = Math.min(x1 - x0, Math.round((x1 - x0) * p * 1.4));
    for (const y of [58, 88, 118]) if (shown > 4) ctx.drawImage(planka(x1 - x0 + 4), 0, 0, shown + 5, 5, x0 - 3, y - 1, shown + 5, 5);
    // damm och gnistor där det byggs
    for (let i = 0; i < 6; i++) {
      const ph = (tm * 1.7 + i * 0.37) % 1, bx = x0 + 8 + ((i * 37 + Math.floor(tm * 3) * 13) % (shown || 1)), by = [58, 88, 118][i % 3];
      ctx.fillStyle = i % 2 ? `rgba(220,210,190,${(0.7 * (1 - ph)).toFixed(2)})` : `rgba(255,210,80,${(1 - ph).toFixed(2)})`;
      ctx.fillRect(bx + Math.round(ph * (i % 2 ? 6 : -4)), by - Math.round(ph * 10), i % 2 ? 3 : 1, i % 2 ? 2 : 1);
    }
    if (p > 0.5) { etikett(ctx, x0 + 20, 96, 54, 14, { bg: '#f8d058', a: 1 }); ctx.fillStyle = '#2c1a20'; for (let i = 0; i < 52; i += 6) { ctx.fillRect(x0 + 21 + i, 97, 3, 1); ctx.fillRect(x0 + 21 + i, 108, 3, 1); } txt(ctx, fit(t('Ombyggnad'), 48), x0 + 47, 100, INK, { align: 'center' }); }
  }
  function drawBuild(ctx) {
    const b = overlay, tt = b.t;
    street ||= makeStreet(BAKER_LOOK, () => s.inred);
    newRoom ||= { bg: paintRoom(s.stage, s.menu), bench: paintBench(s.stage), decor: paintDecor(s.stage), table: paintTable(s.stage), chair: paintChair(s.stage), n: stageOf(s).tables };
    const room = () => { ctx.drawImage(newRoom.bg, 0, 0); for (const tb of TABLES_ALL.slice(0, newRoom.n)) { ctx.drawImage(newRoom.chair, tb.sx - 8, tb.sy - 24); ctx.drawImage(newRoom.table, tb.x, tb.y - newRoom.table.height); } ctx.drawImage(newRoom.bench, 0, 0); ctx.drawImage(newRoom.decor.sign, newRoom.decor.signAt[0], newRoom.decor.signAt[1]); };
    ui.add('bygge', 0, 0, 384, 216);   // tryck = hoppa till nästa steg
    if (tt < BUILD + SWEEP) {
      street.draw(ctx);
      drawScaffold(ctx, Math.min(1, tt / (BUILD * 0.8)));
      if (tt >= BUILD) {   // svepet: det nya köket glider in från vänster bakom en ljus kant
        const sx = Math.round(384 * (tt - BUILD) / SWEEP);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, sx, 216); ctx.clip(); room(); ctx.restore();
        ctx.fillStyle = '#fff8ec'; ctx.fillRect(sx - 3, 0, 3, 216); ctx.fillStyle = '#ffd85c'; ctx.fillRect(sx, 0, 2, 216);
      }
      const l = t('Bygger om till {0}', t(b.name)), w = tw(l) + 16, x = 192 - (w >> 1);
      etikett(ctx, x, 4, w, 20, { kant: '#d8a034', a: 1 });
      txt(ctx, l, 192, 7, GOLD, { align: 'center' });
      meter(ctx, x + 8, 16, w - 16, 3, Math.min(1, tt / BUILD));
    } else {
      room();
      const k = Math.min(1, (tt - BUILD - SWEEP) / 0.35), w = 220, h = 36, x = 192 - (w >> 1), y = 26 - Math.round((1 - k) * 40);
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, t('Ny lokal!'), 192, y + 6, '#a8e468', { align: 'center' });
      txt(ctx, t(b.name), 192, y + 17, GOLD, { font: BIG, align: 'center', shadow: '#3a2a10' });
      for (let i = 0; i < 30; i++) {   // konfetti över hela köket
        const a = tm * 2 + i, cx = (i * 53) % 384, cy = ((i * 37 + (tt - BUILD) * 45) % 230) - 10;
        ctx.fillStyle = ['#cc3a32', '#ffd85c', '#74b64c', '#fff8ec'][i % 4]; ctx.fillRect(Math.round(cx + Math.sin(a) * 4), Math.round(cy), 2, 2);
      }
      if (tt > BUILD + SWEEP + 0.8) { const lw = tw(t('Tryck för att fortsätta')) + 10; etikett(ctx, 192 - (lw >> 1), y + h + 1, lw, 11); }
      if (tt > BUILD + SWEEP + 0.8) txt(ctx, t('Tryck för att fortsätta'), 192, y + h + 4, '#fff4c0', { align: 'center', shadow: '#2c1a20' });
    }
  }
  function drawUpgradeOverlay(ctx) {
    dim(ctx, 0.65);
    const x = 62, y = 40, w = 260, h = 140;
    card(ctx, x, y, w, h, { tape: true, tint: 0xfff6dc });
    txt(ctx, t('Grattis!'), x + w / 2, y + 12, '#b42c30', { font: BIG, align: 'center' });
    txt(ctx, t(overlay.name), x + w / 2, y + 26, INK, { font: BIG, align: 'center' });
    const L = overlay.kind === 'upgrade'
      ? (stageOf(s).chef
        ? [t('Italienska flaggor under taket.'), t('Fem bord i stället för fyra.'), t('Gästerna har mer tålamod här.'), t('Nu kan du anställa en pizzabagare.'), t('Kuvertavgift: {0} till för varje gäst vid bord.', kr(stageOf(s).kuvert))]
        : [t('Golvet är skurat och borden har rutiga dukar.'), t('Fyra bord i stället för två.'), t('Stenugn med två platser och jämn värme.'), owns('menu') ? t('Sju platser på menyn.') : t('Fem platser på menyn.')])
      : overlay.role === 'bagare'
        ? [t('{0} börjar i morgon.', overlay.name), t('Pizzabagaren lägger deg, sås och ost åt dig.')]
        : overlay.role === 'kassor'
        ? [t('{0} börjar i morgon.', overlay.name), t('Lägg kartongerna på passet - kassören tar dem till Ta med-kön.')]
        : [t('{0} börjar i morgon.', overlay.name), t('Lämna pizzorna på passet - servitören tar dem.')];
    L.forEach((l, i) => txt(ctx, l, x + 16, y + 44 + i * 10, '#3a3028'));
    for (let i = 0; i < 18; i++) {   // konfetti i pizzafärger
      const a = tm * 2 + i, cx = x + 10 + ((i * 53) % (w - 20)), cy = y + 6 + ((i * 29 + tm * 30) % (h - 12));
      ctx.fillStyle = ['#cc3a32', '#ffd85c', '#74b64c', '#f1ebe0'][i % 4]; ctx.fillRect(Math.round(cx + Math.sin(a) * 3), Math.round(cy), 2, 2);
    }
    btn(ctx, 'closeov', x + w / 2 - 40, y + h - 28, 80, 20, t('Härligt!'), { style: 'basil', font: BIG });
  }

  return {
    name: 'evening',
    update(dt) {
      tm += dt; if (flashT > 0) flashT -= dt; if (rainT > 0) rainT -= dt;
      if (erbjudVantar && !overlay && !G.shop?.open && tm > STAR0 + 5 * STARDT + 0.8) { erbjudVantar = false; startaErbjud(); overlay = { kind: 'erbjud' }; play('coin'); G.st8?.('erbjud_visat'); }
      if (fresh && tab === 'dagen' && s.last?.stars) {   // en ton per stjärna som tänds
        const n = starsShown(s.last.stars);
        if (n > starSnd) { starSnd = n; play(n === s.last.stars && n >= 4 ? 'happy' : 'coin'); if (n === 5) { rainT = 3.2; play('fanfare', { delay: 0.25 }); } }
      }
      if (overlay?.kind === 'bygge') {
        const was = overlay.t; overlay.t += dt; street?.update(Math.min(dt, 0.1));
        if (overlay.t < BUILD && Math.floor(overlay.t * 3.2) !== Math.floor(was * 3.2)) play(Math.random() < 0.5 ? 'tap' : 'chalk');   // hammarslag
        if (was < BUILD && overlay.t >= BUILD) play('slide');
        if (was < BUILD + SWEEP && overlay.t >= BUILD + SWEEP) play('fanfare');
        if (overlay.t > BUILD + SWEEP + SHOW + 2) overlay = { kind: 'upgrade', name: overlay.name };
      }
    },
    draw(ctx) {
      ctx.drawImage(brickWall(384, 216), 0, 0);
      ctx.drawImage(chalkboard(380, 194), 2, 20);
      // flikar
      TABS.forEach(([id, label], i) => btn(ctx, 'tab:' + id, 10, 28 + i * 17, 78, 15, t(label), { style: 'dark', font: SMALL, sel: tab === id && !overlay }));
      btn(ctx, 'shop:tab', 10, 96, 78, 15, t('Butiken'), { style: 'dark', font: SMALL, icon: ICONS.coin });   // köp i appen (js/butik.js)
      if (erbjudAktivt()) {   // p3: märket med timmarna kvar på erbjudandet
        const l = Math.ceil(erbjudKvar() / 3600e3) + 'h', bw = tw(l) + 5;
        etikett(ctx, 87 - bw, 93, bw + 2, 10, { bg: '#cc3a32', a: 1 });
        txt(ctx, l, 88 - bw / 2, 96, '#fff8ec', { align: 'center' });
      }
      drawHireCard(ctx, 10, 116);
      btn(ctx, 'next', 10, 180, 78, 26, t('Nästa dag'), { style: 'tomato', font: SMALL, icon: ICONS.arrow });
      // skiljelinje av krita
      ctx.fillStyle = 'rgba(255,248,234,.3)'; for (let y = 26; y < 208; y += 2) ctx.fillRect(92, y, 1, 1);
      if (tab === 'dagen') drawDagen(ctx);
      else if (tab === 'grossist') drawGrossist(ctx);
      else if (tab === 'meny') drawMeny(ctx);
      else if (tab === 'lokal') drawLokal(ctx);
      drawVHint(ctx);
      if (flash && flashT > 0) { const w = tw(flash) + 10; const fy = tab === 'dagen' ? 194 : 178; etikett(ctx, 236 - (w >> 1), fy, w, 11, { kant: '#d8a034', a: 1 }); txt(ctx, flash, 236, fy + 3, GOLD, { align: 'center' }); }   // ovanför knapparna, inte över dem
      if (overlay?.kind === 'hire') drawHirePanel(ctx);
      else if (overlay?.kind === 'inred') drawInred(ctx);
      else if (overlay?.kind === 'utr') drawUtr(ctx, s, overlay.sida, nyaId);
      else if (overlay?.kind === 'recept') drawBok(ctx);
      else if (overlay?.kind === 'erbjud') drawErbjud(ctx);
      else if (overlay?.kind === 'bygge') drawBuild(ctx);
      else if (overlay) drawUpgradeOverlay(ctx);
      if (rainT > 0 && !overlay) {
        ctx.globalAlpha = Math.min(1, rainT / 0.6);
        for (let i = 0; i < 26; i++) {
          const sx = 96 + ((i * 47) % 284), sy = ((i * 31) % 60) - 30 + (3.2 - rainT) * (60 + (i % 5) * 14);
          if (sy > 20 && sy < 210) ctx.drawImage(ICONS.star, Math.round(sx + Math.sin(tm * 3 + i) * 3), Math.round(sy));
        }
        ctx.globalAlpha = 1;
      }
      if (overlay?.kind !== 'bygge') drawHud(ctx, s);
      if (fresh && tm < 0.5) { ctx.fillStyle = `rgba(14,10,24,${(0.8 * (1 - tm / 0.5)).toFixed(2)})`; ctx.fillRect(0, 0, 384, 216); }
    },
    click(r) {
      const id = r.id;
      if (overlay?.kind === 'bygge') {
        // tryck: hoppa förbi bygget, sedan förbi visningen av köket
        if (overlay.t < BUILD) overlay.t = BUILD; else if (overlay.t >= BUILD + SWEEP + 0.5) overlay = { kind: 'upgrade', name: overlay.name };
        return;
      }
      if (overlay) {
        if (id === 'closehire' || id === 'closeov' || id === 'erbjud:nej') { overlay = null; play('click'); }
        else if (id.startsWith('saknas:')) kopPase(r.data);
        else if (id === 'erbjud:kop') {
          if (erbjudBusy) return;
          erbjudBusy = true; play('click');
          kopIApp('starter').then((res) => {
            erbjudBusy = false;
            if (res === 'ok') { play('buy'); G.onPurchase?.('starter'); overlay = null; say(t('Tack! {0} i kassan', kr(PRODUCTS.starter.cash))); }
            else if (res === 'pending') say(t('Köpet väntar på godkännande'));
            else if (res !== 'cancel') { play('fel'); say(t('Något gick fel. Försök igen.')); }
          });
        }
        else if (id === 'rbprev') { overlay.sida = Math.max(0, (overlay.sida || 0) - 1); play('tap'); }
        else if (id === 'rbnext') { overlay.sida = (overlay.sida || 0) + 1; play('tap'); }
        else if (id.startsWith('rb:')) { const e = r.data; bokTillMenyn({ name: e.n, sauce: e.sauce, cheese: e.cheese, tops: [...e.tops], price: e.price }); }
        else if (id.startsWith('rh:')) {
          const hm = r.data, pz = { name: t(hm.name), sauce: hm.sauce === undefined ? 'tomat' : hm.sauce, cheese: hm.cheese === undefined ? 'mozzarella' : hm.cheese, tops: [...hm.tops] };
          bokTillMenyn({ ...pz, price: suggestPrice(pz) });
        }
        else if (id.startsWith('inred:')) { if (buyInred(s, r.data)) { G.persist(); play('buy'); G.st8?.('inred_' + r.data); } else play('fel'); }
        else if (id.startsWith('utr:')) kopSteg(r.data);
        else if (id.startsWith('utrsida:')) { overlay.sida += id.endsWith('h') ? 1 : -1; play('tap'); }
        else if (id === '__disabled' && String(r.data?.id).startsWith('utr:')) { play('fel'); window.balans8?.valutaSlut(); }
        else if (id.startsWith('hireapp:')) {
          if (hire(s, r.data)) {
            G.persist(); play('fanfare'); overlay = { kind: 'hired', name: nameOf(r.data.nameIx), role: r.data.role };
            if (s.staff.length === 1) { G.st8?.('anstalld_1'); G.happy?.('anstalld'); }   // glatt ögonblick: första anställda
          }
        } else if (id === '__disabled') play('fel');
        return;
      }
      if (id.startsWith('tab:')) { tab = id.slice(4); flashT = 0; play('chalk'); }   // «Köpt för …» följer inte med till nästa flik (0.5.3)
      else if (id.startsWith('shop:')) G.openShop?.(id === 'shop:meny' ? 'meny' : 'kvall');
      else if (id === 'slot') { if (buySlot(s)) { G.persist(); play('cash'); G.st8?.('menyplats'); G.st8?.('menyplats_' + menuSlots(s)); } else play('fel'); }
      else if (id === 'next') { play('click'); G.goto('day'); }
      else if (id === 'hire') { overlay = { kind: 'hire' }; play('click'); }
      else if (id.startsWith('saknas:')) kopPase(r.data);
      else if (id === 'receptbok') { fyllFranMenyn(s); G.persist(); overlay = { kind: 'recept', sida: 0 }; play('click'); G.st8?.('receptbok'); }
      else if (id === 'utrkop') kopSteg(r.data);
      else if (id === 'utrknapp') { const i = UTR.findIndex((u) => nyaId.includes(u.id)); overlay = { kind: 'utr', sida: i < 0 ? 0 : (i / PER_SIDA) | 0 }; play('click'); G.st8?.('utr_oppnad'); }
      else if (id === 'inredning') { overlay = { kind: 'inred' }; play('click'); G.st8?.('inred_oppnad'); }
      else if (id.startsWith('buy:')) { if (buy(s, r.data)) { play('buy'); G.persist(); } else play('fel'); }
      else if (id === 'restock') { const sp = restockAll(s); if (sp) { play('buy'); say(t('Köpt för {0}', kr(sp))); G.persist(); } }
      else if (id.startsWith('edit:') || id.startsWith('new:') || id === 'newpizza') {
        if (!s.verkstadSeen) { const g = vHint(); s.verkstadSeen = true; G.persist(); G.st8?.(g ? 'verkstad_guide' : 'verkstad_forsta'); }
        play('click'); G.goto('designer', { slot: id.startsWith('edit:') ? r.data : s.menu.length });
      }
      else if (id === 'upgrade') { const nx = nextStage(s); if (upgradeStage(s)) { G.persist(); play('click'); overlay = { kind: 'bygge', t: 0, name: nx.name }; G.st8?.('lokal_' + s.stage); window.balans8?.niva(s.stage); } }
      else if (id === '__disabled') play('fel');
    },
    key(code) { if (code === 'Enter' && !overlay) G.goto('day'); if (code === 'Escape' && overlay) overlay = null; },
    _debug: { rain: () => rainT, setTab(v) { tab = v; }, openInred() { overlay = { kind: 'inred' }; }, openErbjud() { startaErbjud(); overlay = { kind: 'erbjud' }; }, erbjudVantar: () => erbjudVantar, openBok() { fyllFranMenyn(s); overlay = { kind: 'recept', sida: 0 }; }, build(name = 'Kvarterspizzerian', t0 = 0) { overlay = { kind: 'bygge', t: t0, name }; }, overlay: () => overlay?.kind, openHire() { overlay = { kind: 'hire' }; }, close() { overlay = null; }, tab: () => tab },
  };
}
export { STAGES, ING };

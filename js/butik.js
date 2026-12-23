// BUTIKEN: köpen i appen på en griffeltavla med sex receptlappar (samma formspråk som kvällsmenyn).
// Öppnas från startskärmen, kvällsmenyn och designerns låsta gourmetpålägg. Ritas ovanpå scenen av main.js,
// som också skickar klicken hit medan den är öppen. Priserna kommer från StoreKit (shop.js), reservpriset i USD.
// Inget köp ger personal eller intäkter när appen är stängd; Hålet i väggen förblir solo.
import { ui, etikett, btn, txt, wrap, fit, card, dim, chalkboard, ICONS, GOLD, INK, CHALK, CHALK_DIM, BIG, SMALL } from './ui.js';
import { cached, ingIcon, spadeSprite } from './pizza-art.js';
import { F, lös, platta, klot } from './rita.js';
import { PRODUCTS, ORDER, owns, starterSynlig, erbjudAktivt, erbjudKvar, klocka } from './kop.js';
import { GOURMET_TOPS, VINTER_TOPS } from './data.js';
import { buy, restore, priceText, canBuy, finns } from './shop.js';
import { play } from './sound.js';
import { t, kr } from './i18n.js';
import { textW } from './core/floor-pix.js';
import { STAGES } from './data.js';

// små pixelbilder per köp (ritas en gång)
const T = F.tomat, M = F.massing, S = F.stal, E = F.ek;
const bild = (key, w, h, rita) => cached('butik|' + key, () => lös(w, h, rita));
const mynt = () => bild('mynt', 7, 7, (Q) => { klot(Q, 3.5, 3.5, 3.5, 3.5, [M[1], M[1], M[2], M[3], M[3]]); klot(Q, 3.5, 3.5, 2.3, 2.3, [M[0], M[1], M[1], M[2], M[2]]); Q.vl(3, 2, 3, M[3]); });
// jutesäcken med mynt i öppningen
const pase = (w, h) => bild(`pase${w}`, w, h, (Q) => {
  const R = [0xfff0c8, 0xf0d49c, 0xd8b474, 0xb08850, 0x84603a], m = w / 2;
  klot(Q, m, h - (h - 4) / 2, m, (h - 3) / 2, R); Q.rect(2, h - 2, w - 4, 2, R[3]);
  for (const [x, y] of [[m - 3, 1], [m, 0], [m + 2, 1]]) { Q.rect(x, y, 3, 3, M[1]); Q.px(x, y, M[0]); }
  Q.hl(m - 4, 4, 8, T[1]); Q.hl(m - 3, 5, 6, T[2]);
  klot(Q, m, h - 6, 3, 3, [M[0], M[1], M[1], M[2], M[2]]); Q.vl(m - 0.5, h - 8, 4, M[3]);
});
const skap = () => bild('skap', 18, 17, (Q) => {
  Q.rect(2, 15, 3, 2, S[4]); Q.rect(13, 15, 3, 2, S[4]); platta(Q, 0, 0, 18, 15, F.majblå, 1); platta(Q, 2, 2, 14, 11, F.majblå, 2);
  klot(Q, 8, 7.5, 3.6, 3.6, S); klot(Q, 8, 7.5, 1.3, 1.3, M); Q.rect(13, 5, 1, 5, M[1]); Q.px(3, 3, M[1]); Q.px(14, 3, M[1]); Q.px(3, 11, M[1]); Q.px(14, 11, M[1]);
});
const gran = () => bild('gran', 11, 15, (Q) => {
  Q.rect(4, 13, 3, 2, F.valnot[2]); for (const [y, n] of [[2, 3], [5, 4], [9, 5]]) for (let j = 0; j < 4; j++) { const b = Math.min(n, j + n - 2); Q.hl(5 - b, y + j, b * 2 + 1, j === 3 ? F.basil[3] : F.basil[2]); Q.hl(5 - b, y + j, b, j === 3 ? F.basil[2] : F.basil[1]); }
  Q.px(5, 0, M[0]); Q.hl(4, 1, 3, M[1]); for (const [x, y, c] of [[4, 5, T[1]], [7, 8, M[1]], [3, 9, 0x8ac8f0], [6, 11, T[1]]]) Q.px(x, y, c);
});
// Guldugnen: guldvalv, tegelkupol och eld
const ugn = () => bild('guldugn', 23, 17, (Q) => {
  for (let y = 0; y < 14; y++) for (let x = 0; x < 23; x++) {
    const d = Math.hypot((x + 0.5 - 11.5) / 11.5, (y + 0.5 - 14) / 14), m = Math.hypot((x + 0.5 - 11.5) / 6, (y + 0.5 - 13) / 7);
    if (d > 1) continue;
    Q.px(x, y, m < 0.76 ? (y > 10 ? (x % 3 ? 0xffb038 : 0xffe880) : y > 8 ? 0xd85820 : 0x401610) : m < 1.02 ? (x < 11 ? M[0] : M[1]) : (y % 4 === 3 || (x + (y >> 2) * 3) % 6 === 0) ? F.tegel[3] : x + y < 13 ? F.tegel[0] : F.tegel[1 + (x > 17)]);
  }
  platta(Q, 0, 14, 23, 3, M, 1);
});
export function drawIcon(ctx, k, cx, cy) {
  const coin = mynt();
  const at = (img, dx, dy) => ctx.drawImage(img, Math.round(cx + dx - img.width / 2), Math.round(cy + dy - img.height / 2));
  if (k === 'starter') {
    at(spadeSprite({ sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 }, true), -6, 0);
    at(coin, 14, 3); at(coin, 18, -2); at(coin, 21, 4);
  } else if (k === 'gourmet') {
    GOURMET_TOPS.forEach((id, i) => at(ingIcon(id), -19 + i * 13, (i & 1) ? 2 : -1));
  } else if (k === 'menu') {
    // en liten menytavla med «+2»
    at(bild('tavla', 30, 15, (Q) => { platta(Q, 0, 0, 30, 15, E, 1); Q.rect(2, 2, 26, 11, 0x203832); Q.hl(2, 2, 26, 0x142420); }), 0, 0);
    ctx.fillStyle = '#a8b0a4'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - 11, cy - 3 + i * 3, 9, 1);
    txt(ctx, '+2', cx + 6, cy - 3, GOLD, { font: BIG, align: 'center' });
  } else if (k === 'guldugn') {
    at(ugn(), 0, 0);
    at(coin, 15, 4);
  } else if (k === 'vinter') {   // p6: vinterpåläggen och en liten gran med stjärna
    VINTER_TOPS.forEach((id, i) => at(ingIcon(id), -14 + i * 13, (i & 1) ? 2 : -1));
    at(gran(), 23, -1);
  } else if (k === 'kassa1') at(pase(13, 14), 0, 0);
  else if (k === 'kassa2') { at(pase(13, 14), -9, 2); at(pase(15, 16), 6, 1); }
  else if (k === 'kassa3') { at(skap(), -5, 0); at(coin, 10, 5); at(coin, 16, 6); at(coin, 13, 1); }
}

export function makeButik(G) {
  // vad startpaketets 1 500 kr betyder i spelet: i Hålet i väggen vägen till nästa lokal, sedan dagar av vinst
  function starterWorth() {
    const s = G.save, cash = PRODUCTS.starter.cash, nx = STAGES.find((q) => q.n === (s?.stage || 1) + 1);
    if (nx?.cost && cash * 2 > nx.cost) return t('Mer än halva vägen till {0}', t(nx.name));
    const win = (s?.history || []).slice(-5).map((r) => r.profit).filter((v) => v > 0);
    const avg = win.length ? win.reduce((a, b) => a + b, 0) / win.length : 200;
    return t('Lika mycket som {0} dagars vinst', Math.max(2, Math.round(cash / avg)));
  }
  let open = false, busy = false, flash = '', flashT = 0, from = '';
  const say = (m) => { flash = m; flashT = 3; };
  const B = {
    get open() { return open; },
    worth: () => starterWorth(),   // p3: erbjudandet på kvällen visar samma rad
    show(src = '') { open = true; from = src; flashT = 0; play('click'); G.st8?.('butik'); G.st8?.('butik_' + (src || 'okand')); },
    hide() { open = false; play('click'); G.scene?.onShopClosed?.(); },
    update(dt) { if (flashT > 0) flashT -= dt; },
    draw(ctx) {
      if (!open) return;
      dim(ctx, 0.6);
      ui.add('shop:block', 0, 0, 384, 216);
      const x = 12, y = 9, w = 360, h = 198;
      ctx.drawImage(chalkboard(w, h), x, y);
      txt(ctx, t('Butiken'), x + 10, y + 9, GOLD, { font: BIG });
      // kassan syns överst (0.5.6, rapporten u7) och ✕ är 26 spelpixlar (43 punkter)
      const cashW = G.save ? txt(ctx, t('Du har {0}', kr(G.save.cash)), x + w - 36, y + 10, GOLD, { align: 'right' }) : 0;
      txt(ctx, fit(t('Köp i appen. Allt går också att spela sig till.'), w - 110 - cashW), x + 62, y + 10, CHALK_DIM);
      btn(ctx, 'shop:close', x + w - 30, y + 4, 26, 22, '', { style: 'paper', icon: ICONS.cross });
      const price = (k, bx, by, bw, bh) => {
        const p = PRODUCTS[k], have = p.once && owns(k);
        if (have) btn(ctx, 'shop:owned', bx, by, bw, bh, t('Köpt'), { style: 'paper', font: SMALL, icon: ICONS.check, disabled: true });
        else if (!canBuy()) btn(ctx, 'shop:web', bx, by, bw, bh, t('Finns i appen'), { style: 'paper', font: SMALL, disabled: true });
        else btn(ctx, 'shop:buy:' + k, bx, by, bw, bh, busy ? '...' : priceText(k), { style: 'tomato', font: BIG, data: k, disabled: busy });
      };
      // startpaketet först, på en egen rad, med vad pengarna räcker till
      // p3: när erbjudandets 48 timmar har gått finns startpaketet inte längre
      // p5: med fler än fem andra köp (Guldugnen m.fl.) ligger startpaketet i rutnätet i stället, med nedräkningen på ett band
      const alla = ORDER.filter((k) => finns(k) && (k !== 'starter' || owns('starter') || starterSynlig()));
      const banner = !owns('starter') && starterSynlig() && alla.length <= 6;
      const rest = banner ? alla.filter((k) => k !== 'starter') : alla;
      let ry = y + 28;
      if (banner) {
        const p = PRODUCTS.starter, cx = x + 10, cw = w - 20, ch = 50;
        card(ctx, cx, ry, cw, ch, { tape: true, line: false, tint: 0xfbf0d8 });
        drawIcon(ctx, 'starter', cx + 30, ry + 25);
        txt(ctx, t(p.name), cx + 62, ry + 6, '#982634', { font: BIG });
        txt(ctx, fit(t(p.desc), cw - 160), cx + 62, ry + 17, INK);
        txt(ctx, fit(starterWorth(), cw - 160), cx + 62, ry + 27, '#1d5a2c');
        if (erbjudAktivt()) txt(ctx, fit(t('Erbjudandet slutar om {0}', klocka(erbjudKvar())), cw - 160), cx + 62, ry + 37, '#cc3a32');
        else txt(ctx, fit(t('Bara en gång'), cw - 160), cx + 62, ry + 37, '#6a6050');
        price('starter', cx + cw - 92, ry + 14, 84, 24);
        ry += ch + 6;
      }
      // resten i en rad (eller två rader om startpaketet redan är köpt)
      const n = rest.length, perRow = n > 6 ? 4 : n > 5 ? 3 : 5, gap = 4, cw = Math.floor((w - 20 - gap * (perRow - 1)) / perRow);
      const rows = Math.ceil(n / perRow), ch = Math.floor((y + h - 26 - ry) / rows) - 4;
      const tat = ch < 72;   // två rader med fyra lappar: ikonen högre upp och lägre prisknapp, så att tre rader text får plats
      const iy = tat ? 9 : 12, ny = tat ? 20 : 23, bh = tat ? 15 : 17;
      const band = (cx, cy, l, bg, fg, col) => {
        const lw = Math.min(cw - 4, textW(SMALL, l) + 6);
        etikett(ctx, cx + cw - lw - 1, cy - 3, lw, 9, { bg, kant: fg, a: 1 });
        txt(ctx, fit(l, lw - 4), cx + cw - 1 - (lw >> 1), cy - 1, col, { align: 'center' });
      };
      rest.forEach((k, i) => {
        const p = PRODUCTS[k], cx = x + 10 + (i % perRow) * (cw + gap), cy = ry + ((i / perRow) | 0) * (ch + 4);
        card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: k === 'gourmet' || k === 'starter' || k === 'guldugn' || k === 'vinter' ? 0xfbf0d8 : 0xfbf6ea });
        drawIcon(ctx, k, cx + (cw >> 1), cy + iy);
        const nm = wrap(t(p.name), cw - 6).slice(0, 2);
        nm.forEach((l, j) => txt(ctx, l, cx + (cw >> 1), cy + ny + j * 7, '#982634', { align: 'center' }));
        const dy = cy + ny + 2 + nm.length * 7, room = Math.max(1, Math.floor((cy + ch - bh - 3 - dy) / 7));
        wrap(t(p.desc), cw - 6).slice(0, room).forEach((l, j) => txt(ctx, l, cx + (cw >> 1), dy + j * 7, INK, { align: 'center' }));
        if (k === 'kassa2') band(cx, cy, t('Populärast'), '#e8b230', '#8a6010', INK);   // «Populärast»
        if (k === 'starter' && erbjudAktivt()) band(cx, cy, klocka(erbjudKvar()), '#cc3a32', '#7a1a1e', '#fff8ec');
        price(k, cx + 4, cy + ch - bh - 3, cw - 8, bh);
      });
      btn(ctx, 'shop:restore', x + 10, y + h - 21, 100, 14, t('Återställ köp'), { style: 'paper', font: SMALL, disabled: busy });
      if (flash && flashT > 0) {
        etikett(ctx, x + 116, y + h - 21, 150, 14, { kant: '#d8a034', a: 1 });
        txt(ctx, fit(flash, 144), x + 191, y + h - 16, GOLD, { align: 'center' });
      }
    },
    async click(r) {
      const id = r.id;
      if (id === 'shop:close') { B.hide(); return; }
      if (id === '__disabled') { if (r.data?.id === 'shop:web') { play('fel'); say(t('Köpen finns i appen i App Store')); } return; }
      if (busy) return;
      if (id.startsWith('shop:buy:')) {
        const k = r.data;
        busy = true; play('click');
        const res = await buy(k);
        busy = false;
        if (res === 'ok') {
          play('buy');
          const p = PRODUCTS[k];
          say(p.cash ? t('Tack! {0} i kassan', kr(p.cash)) : t('Tack! {0} är upplåst', t(p.name)));
          G.onPurchase?.(k);
        } else if (res === 'pending') say(t('Köpet väntar på godkännande'));
        else if (res === 'cancel') say(t('Köpet avbröts'));
        else if (res === 'owned') say(t('Du har redan köpt det'));
        else if (res === 'web') say(t('Köpen finns i appen i App Store'));
        else say(t('Något gick fel. Försök igen.'));
      } else if (id === 'shop:restore') {
        busy = true; play('click');
        const n = await restore(false);
        busy = false;
        if (n === 'web') say(t('Köpen finns i appen i App Store'));
        else if (n === 'error') say(t('Något gick fel. Försök igen.'));
        else if (n > 0) { say(t('{0} köp återställda', n)); G.onPurchase?.(null); }
        else say(t('Inga köp att återställa'));
      }
    },
    key(code) { if (code === 'Escape') B.hide(); },
    _debug: { from: () => from, flash: () => flash },
  };
  return B;
}

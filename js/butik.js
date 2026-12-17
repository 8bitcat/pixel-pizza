// BUTIKEN: köpen i appen på en griffeltavla med sex receptlappar (samma formspråk som kvällsmenyn).
// Öppnas från startskärmen, kvällsmenyn och designerns låsta gourmetpålägg. Ritas ovanpå scenen av main.js,
// som också skickar klicken hit medan den är öppen. Priserna kommer från StoreKit (shop.js), reservpriset i USD.
// Inget köp ger personal eller intäkter när appen är stängd; Hålet i väggen förblir solo.
import { ui, btn, txt, wrap, fit, card, dim, chalkboard, ICONS, GOLD, INK, CHALK, CHALK_DIM, BIG, SMALL } from './ui.js';
import { grid, gset, outlined, gCanvas, cached, ingIcon, spadeSprite } from './pizza-art.js';
import { PRODUCTS, ORDER, owns, starterSynlig, erbjudAktivt, erbjudKvar, klocka } from './kop.js';
import { GOURMET_TOPS, VINTER_TOPS } from './data.js';
import { buy, restore, priceText, canBuy, finns } from './shop.js';
import { play } from './sound.js';
import { t, kr } from './i18n.js';
import { textW } from './core/floor-pix.js';
import { STAGES } from './data.js';

// små pixelbilder per köp (ritas en gång)
function mapIcon(key, rows, pal) {
  return cached('butik|' + key, () => {
    const G = grid(rows[0].length, rows.length);
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
    return gCanvas(outlined(G));
  });
}
const BAG_PAL = { a: 0x8a5a30, b: 0xe0c48a, c: 0xc8a466, d: 0xa8844a, e: 0xffd23f, f: 0xb8801c };
const BAG = ['..a.a..', '...a...', '..bbb..', '.bbbbc.', 'bbbebbc', 'bbeeebc', 'bbbebbd', 'bbeeebd', '.bbbbd.', '..ddd..'];
const BIGBAG = ['...a.a...', '....a....', '...bbb...', '..bbbbc..', '.bbbbbbc.', 'bbbbebbbc', 'bbbeeebbc', 'bbbbebbbd', 'bbbeeebbd', 'bbbbebbbd', '.bbbbbbd.', '..dddd...'];
const SAFE = [
  'aaaaaaaaaaaaaa', 'abbbbbbbbbbbba', 'abccccccccccda', 'abc........cda', 'abc..eeee..cda', 'abc.eff.fe.cda', 'abc.ef.g.e.cda',
  'abc.eff.fe.cda', 'abc..eeee..cda', 'abc........cda', 'abddddddddddda', 'aaaaaaaaaaaaaa', '.hh........hh.',
];
const SAFE_PAL = { a: 0x2a2e36, b: 0x8a94a4, c: 0x6a7484, d: 0x4a525e, e: 0xd8dce4, f: 0xffd23f, g: 0x17151a, h: 0x3a3e46 };
const COINS = ['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'];
const COIN_PAL = { a: 0xfff0a0, b: 0xf0c040, c: 0xb8801c, d: 0xa8701a };

// p6: en liten gran med stjärna (Säsongspizzor)
const GRANI = ['..a..', '..b..', '.bcb.', '..b..', '.bcbb', 'bbcbb', '.bbcb', 'bbbbb', '..d..'];
const GRANI_PAL = { a: 0xffd23f, b: 0x2f6a3a, c: 0x4a9a4a, d: 0x6a4220 };
// p5: Guldugnen – en liten stenugn med guldvalv och eld i munnen
const UGN = [
  '.....aaaaa.....', '...aabbbbbaa...', '..abbbcbbbbba..', '.abbbbbbbbbbba.', '.abbbggggbbbba.', 'abbbgffffgbbbba',
  'abbgfeeeefgbbba', 'abbgfehheefgbba', 'abbgfhiihefgbba', 'dddgfiiiiefgddd', 'dddddddddddddd.', '.jjjjjjjjjjjjj.',
];
const UGN_PAL = { a: 0x7a3420, b: 0xa8442c, c: 0xc85a3a, d: 0xc2baac, e: 0x3a1208, f: 0xd8a030, g: 0xfff0a0, h: 0xd8601c, i: 0xffc040, j: 0x6a2c1a };
export function drawIcon(ctx, k, cx, cy) {
  const coin = mapIcon('mynt', COINS, COIN_PAL);
  const at = (img, dx, dy) => ctx.drawImage(img, Math.round(cx + dx - img.width / 2), Math.round(cy + dy - img.height / 2));
  if (k === 'starter') {
    at(spadeSprite({ sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 }, true), -6, 0);
    at(coin, 14, 3); at(coin, 18, -2); at(coin, 21, 4);
  } else if (k === 'gourmet') {
    GOURMET_TOPS.forEach((id, i) => at(ingIcon(id), -19 + i * 13, (i & 1) ? 2 : -1));
  } else if (k === 'menu') {
    // en liten menytavla med «+2»
    ctx.fillStyle = INK; ctx.fillRect(cx - 15, cy - 9, 30, 19);
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(cx - 14, cy - 8, 28, 17);
    ctx.fillStyle = '#26342c'; ctx.fillRect(cx - 12, cy - 6, 24, 13);
    ctx.fillStyle = '#a8b0a4'; for (let i = 0; i < 3; i++) ctx.fillRect(cx - 10, cy - 4 + i * 4, 9, 1);
    txt(ctx, '+2', cx + 6, cy - 3, GOLD, { font: BIG, align: 'center' });
  } else if (k === 'guldugn') {
    at(mapIcon('guldugn', UGN, UGN_PAL), 0, 0);
    at(coin, 11, -6);
  } else if (k === 'vinter') {   // p6: vinterpåläggen och en liten gran med stjärna
    VINTER_TOPS.forEach((id, i) => at(ingIcon(id), -14 + i * 13, (i & 1) ? 2 : -1));
    at(mapIcon('gran', GRANI, GRANI_PAL), 22, -2);
  } else if (k === 'kassa1') at(mapIcon('pase1', BAG, BAG_PAL), 0, 0);
  else if (k === 'kassa2') { at(mapIcon('pase1', BAG, BAG_PAL), -7, 1); at(mapIcon('pase2', BIGBAG, BAG_PAL), 5, -1); }
  else if (k === 'kassa3') { at(mapIcon('skap', SAFE, SAFE_PAL), -4, 0); at(coin, 12, 5); at(coin, 15, 1); }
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
        txt(ctx, t(p.name), cx + 62, ry + 6, '#9e1b22', { font: BIG });
        txt(ctx, fit(t(p.desc), cw - 160), cx + 62, ry + 17, INK);
        txt(ctx, fit(starterWorth(), cw - 160), cx + 62, ry + 27, '#1d5a2c');
        if (erbjudAktivt()) txt(ctx, fit(t('Erbjudandet slutar om {0}', klocka(erbjudKvar())), cw - 160), cx + 62, ry + 37, '#c9323a');
        else txt(ctx, fit(t('Bara en gång'), cw - 160), cx + 62, ry + 37, '#6a6050');
        price('starter', cx + cw - 92, ry + 14, 84, 24);
        ry += ch + 6;
      }
      // resten i en rad (eller två rader om startpaketet redan är köpt)
      const n = rest.length, perRow = n > 6 ? 4 : n > 5 ? 3 : 5, gap = 4, cw = Math.floor((w - 20 - gap * (perRow - 1)) / perRow);
      const rows = Math.ceil(n / perRow), ch = Math.floor((y + h - 26 - ry) / rows) - 4;
      const tat = ch < 72;   // två rader med fyra lappar: ikonen högre upp och lägre prisknapp, så att tre rader text får plats
      const iy = tat ? 10 : 12, ny = tat ? 20 : 23, bh = tat ? 15 : 17;
      const band = (cx, cy, l, bg, fg, col) => {
        const lw = Math.min(cw - 4, textW(SMALL, l) + 6);
        ctx.fillStyle = bg; ctx.fillRect(cx + cw - lw - 1, cy - 3, lw, 9);
        ctx.fillStyle = fg; ctx.fillRect(cx + cw - lw - 1, cy + 5, lw, 1);
        txt(ctx, fit(l, lw - 4), cx + cw - 1 - (lw >> 1), cy - 1, col, { align: 'center' });
      };
      rest.forEach((k, i) => {
        const p = PRODUCTS[k], cx = x + 10 + (i % perRow) * (cw + gap), cy = ry + ((i / perRow) | 0) * (ch + 4);
        card(ctx, cx, cy, cw, ch, { tape: true, line: false, tint: k === 'gourmet' || k === 'starter' || k === 'guldugn' || k === 'vinter' ? 0xfbf0d8 : 0xfbf6ea });
        drawIcon(ctx, k, cx + (cw >> 1), cy + iy);
        const nm = wrap(t(p.name), cw - 6).slice(0, 2);
        nm.forEach((l, j) => txt(ctx, l, cx + (cw >> 1), cy + ny + j * 7, '#9e1b22', { align: 'center' }));
        const dy = cy + ny + 2 + nm.length * 7, room = Math.max(1, Math.floor((cy + ch - bh - 3 - dy) / 7));
        wrap(t(p.desc), cw - 6).slice(0, room).forEach((l, j) => txt(ctx, l, cx + (cw >> 1), dy + j * 7, INK, { align: 'center' }));
        if (k === 'kassa2') band(cx, cy, t('Populärast'), '#e8b230', '#8a6010', INK);   // «Populärast»
        if (k === 'starter' && erbjudAktivt()) band(cx, cy, klocka(erbjudKvar()), '#c9323a', '#7a1a1e', '#fff8ec');
        price(k, cx + 4, cy + ch - bh - 3, cw - 8, bh);
      });
      btn(ctx, 'shop:restore', x + 10, y + h - 21, 100, 14, t('Återställ köp'), { style: 'paper', font: SMALL, disabled: busy });
      if (flash && flashT > 0) {
        ctx.fillStyle = INK; ctx.fillRect(x + 116, y + h - 21, 150, 14);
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

// Den nya första App Store-bilden (rapporten p1) till PPO-testet: Trattorian i full fart med rubriken
// «Baka, servera, bygg ut». Spelbilden ritas i 384×216 spelpixlar (scenens egen draw) och förstoras med ett HELTAL utan
// utjämning; rubriken ritas med spelets pixeltypsnitt (BIG) och förstoras likadant. Bakgrunden är kvällens tegelvägg.
//   node tools/ppo-bild.mjs [sv,en]   → app/store/ppo/<sv|en>/iphone69-1.png (2868×1320), iphone65-1.png (2688×1242),
//                                        ipad-1.png (2752×2064)
// iPhone: rubriken i tre rader till vänster om spelbilden. iPad: rubriken på en rad ovanför.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8974);
const SPRAK = (process.argv[2] || 'sv,en').split(',');
// utan komman: BIG-typsnittets komma blir en prick med skuggan. iPad: pizzabitar mellan orden.
const RUBRIK = { sv: ['BAKA', 'SERVERA', 'BYGG UT'], en: ['BAKE', 'SERVE', 'EXPAND'] };
const ENHET = {
  iphone69: { W: 2868, H: 1320, skala: 5, layout: 'sida' },
  iphone65: { W: 2688, H: 1242, skala: 5, layout: 'sida' },
  ipad: { W: 2752, H: 2064, skala: 7, layout: 'topp' },
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const srv = await startServer(PORT);
const browser = await chromium.launch();
const fel = [];
try {
  for (const lang of SPRAK) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, locale: lang === 'en' ? 'en-US' : 'sv-SE' })).newPage();
    page.on('pageerror', (e) => fel.push(`[${lang}] ${e.message}`));
    await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
    await page.addInitScript((l) => { try { localStorage.setItem('pixelpizza.lang', l); } catch { /* */ } }, lang);
    await page.goto(`http://127.0.0.1:${PORT}/index.html`);
    await page.waitForFunction(() => window.__pp && window.__pp.scene);
    // Trattorian, dag 31: servitör, kassör och pizzabagare, fullt i matsalen, en kartong på passet och mopeden ute
    await page.evaluate(async () => {
      window.__pp.G.persist = () => {};
      const m = await import('/js/state.js');
      const s = m.newGame();
      Object.assign(s, { day: 31, phase: 'day', stage: 3, cash: 8400, happyTotal: 420, tutorialDone: true, guideDone: true, verkstadSeen: true, inred: ['vaxter', 'lampor'] });
      s.menu.push({ id: 'x4', name: 'Diavola', sauce: 'tomat', cheese: 'mozzarella', tops: ['salami', 'paprika', 'lok'], price: 65 }, { id: 'x5', name: 'Kebabpizza', sauce: 'tomat', cheese: 'mozzarella', tops: ['kebab', 'lok'], price: 75 });
      for (const k in s.stock) s.stock[k] = 30;
      s.staff.push({ id: 'st1', role: 'servitor', nameIx: 5, lookSeed: 991, speed: 4, friendly: 3, wage: 170, hiredDay: 12 },
        { id: 'st2', role: 'kassor', nameIx: 9, lookSeed: 4242, speed: 4, friendly: 3, wage: 160, hiredDay: 20 },
        { id: 'st3', role: 'bagare', nameIx: 14, lookSeed: 777, speed: 4, friendly: 3, wage: 190, hiredDay: 26 });
      m.save(s);
    });
    await page.reload();
    await page.waitForFunction(() => window.__pp && window.__pp.scene);
    await page.evaluate(() => window.__pp.G.goto('day'));
    await wait(300);
    await page.evaluate(() => {
      const d = window.__pp.scene._debug;
      d.calm(); d.setTime(95);
      d.forceCustomer(3, false); d.forceCustomer(4, false); d.forceCustomer(0, false); d.forceCustomer(1, false); d.forceCustomer(2, false); d.forceCustomer(4, true);
      d.seatAll(); d.forceOven(3, 5); d.forceBench(4); d.toPass(1, 'kartong'); d.phone(2, 1); d.place(170, 121);
    });
    await wait(1500);
    for (const [id, E] of Object.entries(ENHET)) {
      const url = await page.evaluate(async ({ E, rad }) => {
        const { txt, tw, ICONS } = await import('/js/ui.js');
        const { BIG } = await import('/js/core/floor-pix.js');
        // spelbilden: scenens egen ritning i 384×216
        const sp = document.createElement('canvas'); sp.width = 384; sp.height = 216;
        const sc = sp.getContext('2d'); sc.imageSmoothingEnabled = false;
        window.__pp.scene.draw(sc);
        const c = document.createElement('canvas'); c.width = E.W; c.height = E.H;
        const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
        // tegelväggen (kvällens): 8×4 tegel i spelpixlar × skala/2
        const q = Math.max(2, E.skala >> 1);
        x.fillStyle = '#5e2218'; x.fillRect(0, 0, E.W, E.H);
        for (let y = 0, r = 0; y < E.H; y += 6 * q, r++) for (let xx = -(r % 2) * 8 * q; xx < E.W; xx += 16 * q) { x.fillStyle = ((xx / (16 * q) + r) & 3) ? '#7a2e22' : '#8a3424'; x.fillRect(xx + q, y + q, 15 * q, 5 * q); }
        x.fillStyle = 'rgba(42,28,30,.45)'; x.fillRect(0, 0, E.W, E.H);
        const gw = 384 * E.skala, gh = 216 * E.skala;
        let gx, gy;
        const rubrik = (linjer, cx, cy, maxW, maxH, enRad = false) => {
          // texten i 1:1 och förstorad med heltal; enRad = orden på en rad med en pizzabit emellan
          const bit = ICONS.slice, gap = bit.width + 8;
          const w0 = enRad ? linjer.reduce((a, l) => a + tw(l, BIG), 0) + gap * (linjer.length - 1) + 4 : Math.max(...linjer.map((l) => tw(l, BIG))) + 4;
          const h0 = enRad ? 11 : linjer.length * 11 + 2;
          const lt = document.createElement('canvas'); lt.width = w0; lt.height = h0;
          const t = lt.getContext('2d');
          let bred = 0;
          if (enRad) {
            let px = 1;
            linjer.forEach((l, i) => { px += txt(t, l, px, 2, '#ffd23f', { font: BIG, shadow: '#2a1c1e' }); if (i < linjer.length - 1) { t.drawImage(bit, px + 4, 2 + ((7 - bit.height) >> 1)); px += gap; } });
            bred = px;
          } else linjer.forEach((l, i) => { bred = Math.max(bred, txt(t, l, 1, 1 + i * 11, '#ffd23f', { font: BIG, shadow: '#2a1c1e' })); });
          const k = Math.max(1, Math.floor(Math.min(maxW / (bred + 2), maxH / h0)));
          const ww = (bred + 2) * k, hh = h0 * k;
          x.drawImage(lt, 0, 0, bred + 2, h0, Math.round(cx - ww / 2), Math.round(cy - hh / 2), ww, hh);
          return k;
        };
        if (E.layout === 'sida') {
          gx = E.W - gw - Math.round((E.H - gh) / 2); gy = Math.round((E.H - gh) / 2);
          const kol = gx - 2 * E.skala;
          rubrik(rad, kol / 2, E.H / 2, kol - 8 * E.skala, E.H * 0.8);
        } else {
          gx = Math.round((E.W - gw) / 2); gy = E.H - gh - Math.round((E.W - gw) / 2);
          rubrik(rad, E.W / 2, gy / 2, E.W - 16 * E.skala, gy - 8 * E.skala, true);
        }
        // mörk pixelram runt spelbilden och spelbilden i heltalsskala
        x.fillStyle = '#2a1c1e'; x.fillRect(gx - 2 * E.skala, gy - 2 * E.skala, gw + 4 * E.skala, gh + 4 * E.skala);
        x.fillStyle = '#ffd23f'; x.fillRect(gx - E.skala, gy - E.skala, gw + 2 * E.skala, gh + 2 * E.skala);
        x.drawImage(sp, gx, gy, gw, gh);
        return c.toDataURL('image/png');
      }, { E, rad: RUBRIK[lang] });
      const ut = path.join(ROOT, 'app', 'store', 'ppo', lang);
      fs.mkdirSync(ut, { recursive: true });
      const fil = path.join(ut, `${id}-1.png`);
      fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64'));
      // App Store vill ha bilder utan alfakanal: platta till RGB (PIL)
      const r = spawnSync('python', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[1])', fil]);
      if (r.status) throw new Error('kunde inte platta ' + fil + ': ' + r.stderr);
      console.log(`${lang}/${id}-1.png ${E.W}×${E.H}`);
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  srv.close();
}
if (fel.length) { console.log('FEL:\n' + fel.join('\n')); process.exitCode = 1; } else console.log('Inga fel.');

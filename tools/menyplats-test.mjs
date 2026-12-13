// Menyplatserna (0.2.2): köp platser för spelpengar (2 500, 2 500, sedan 5 000 kr styck) upp till tolv, och se att kvällens
// menyflik, menytavlan i köket och receptkortet klarar tolv pizzor.  node tools/menyplats-test.mjs → shots/menyplats-*.png
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 8971, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = await startServer(PORT);
const browser = await chromium.launch();
const errs = []; let fel = 0;
const check = (ok, msg) => { console.log((ok ? 'OK   ' : 'FEL  ') + msg); if (!ok) fel++; };
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('mt')) { sessionStorage.setItem('mt', '1'); localStorage.removeItem('pixelpizza.save'); localStorage.removeItem('pixelpizza.kop'); } localStorage.setItem('pixelpizza.lang', 'sv'); } catch { /* */ } });
  await page.goto(`http://127.0.0.1:${PORT}/index.html?ingenguide=1`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  await page.evaluate(async () => {
    window.__pp.G.persist = () => {};
    const m = await import('/js/state.js'); const s = m.newGame(); s.day = 4; s.phase = 'evening'; s.cash = 60000; m.save(s);
  });
  await page.reload(); await page.waitForFunction(() => window.__pp?.scene);
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'meny' })); await sleep(200);
  const ui = async () => page.evaluate(async () => (await import('/js/ui.js')).ui.all());
  const press = async (id) => {
    const r = (await ui()).find((x) => x.id === id); if (!r) return false;
    const [cx, cy] = await page.evaluate(([a, b]) => window.__pp.toClient(a, b), [r.x + r.w / 2, r.y + r.h / 2]);
    await page.mouse.click(cx, cy); await sleep(120); return true;
  };
  const st = () => page.evaluate(async () => { const m = await import('/js/state.js'); const s = window.__pp.G.save; return { cash: s.cash, extra: s.extraSlots, slots: m.menuSlots(s) }; });
  const a = await st();
  check(a.slots === 3, `Hålet börjar med 3 platser (${a.slots})`);
  const priser = [];
  for (let i = 0; i < 12; i++) { const f = await st(); if (!(await press('slot'))) break; const g = await st(); priser.push(f.cash - g.cash); }
  const b = await st();
  check(b.slots === 12, `tolv platser efter köpen (${b.slots})`);
  check(priser[0] === 2500 && priser[1] === 2500 && priser[2] === 5000 && priser[8] === 5000, 'priserna 2 500, 2 500, sedan 5 000 ('  + priser.join(', ') + ')');
  check(!(await ui()).some((r) => r.id === 'slot'), 'ingen köpknapp vid tolv platser');
  // tolv pizzor på menyn
  await page.evaluate(async () => {
    const s = window.__pp.G.save;
    const names = ['Capricciosa', 'Quattro Formaggi', 'Diavola', 'Kebabpizza', 'Bussola', 'Funghi', 'Calzone', 'Marinara', 'Salami'];
    const tops = [['skinka', 'champinjoner'], ['oliver'], ['salami', 'paprika', 'lok'], ['kebab', 'lok'], ['skinka', 'oliver'], ['champinjoner'], ['skinka'], ['lok'], ['salami']];
    names.forEach((n, i) => s.menu.push({ id: 'x' + i, name: n, sauce: 'tomat', cheese: 'mozzarella', tops: tops[i], price: 60 + i * 5 }));
  });
  await page.evaluate(() => window.__pp.G.goto('evening', { tab: 'meny' })); await sleep(300);
  await page.screenshot({ path: path.join(OUT, 'menyplats-kvall.png') });
  await page.evaluate(() => { window.__pp.G.save.phase = 'day'; window.__pp.G.goto('day'); }); await sleep(400);
  await page.evaluate(() => window.__pp.scene._debug.calm());
  await page.screenshot({ path: path.join(OUT, 'menyplats-tavla.png') });
  // tryck på pizza 9 på tavlan (andra kolumnen, rad 3)
  const [cx, cy] = await page.evaluate(() => window.__pp.toClient(335, 24 + 12 + 2 * 7 + 2));
  await page.mouse.click(cx, cy); await sleep(200);
  const g = await page.evaluate(() => window.__pp.scene._debug.guide());
  check(g.card, 'menytavlan öppnar receptkortet med tolv pizzor');
  await page.screenshot({ path: path.join(OUT, 'menyplats-kort.png') });
} catch (e) { console.log('FEL  testet kraschade:', e.message); fel++; }
check(errs.length === 0, 'inga konsolfel' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(fel ? `MENYPLATSTEST UNDERKÄNT (${fel})` : 'MENYPLATSTEST GODKÄNT');
await browser.close(); srv.close(); process.exit(fel ? 1 : 0);

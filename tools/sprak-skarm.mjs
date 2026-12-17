// Skärmbilder per språk (1.1): startskärmen, språktavlan, köket och kvällsmenyn, iPhone liggande.
//   node tools/sprak-skarm.mjs [de pl cs …]   →  shots/sprak/<id>-<scen>.png
// Kollar också att konsolen är tom och att språket faktiskt laddades (t('Spela') ≠ svenskan).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLA = ['en', 'sv', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALLA;
const port = 8975; const srv = await startServer(port); const close = () => srv.close();
const ut = path.join(ROOT, 'shots', 'sprak'); fs.mkdirSync(ut, { recursive: true });
const browser = await chromium.launch();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let fel = 0;
for (const id of ids) {
  const ctx = await browser.newContext({ viewport: { width: 812, height: 375 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: id });
  const page = await ctx.newPage();
  const err = [];
  page.on('pageerror', (e) => err.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) err.push(m.text()); });
  await page.route('https://stats.8bitcat.io/**', (r) => r.fulfill({ status: 204, body: '' }));
  await page.goto(`http://127.0.0.1:${port}/index.html?lang=${id}&ingenguide=1`);
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
  await wait(600);
  await page.screenshot({ path: path.join(ut, `${id}-1-start.png`) });
  await page.evaluate(() => { window.__pp.G.scene.click({ id: 'meny' }); window.__pp.G.scene.click({ id: 'langs' }); });   // språket ligger i Meny sedan 0.5.0
  await wait(300);
  await page.screenshot({ path: path.join(ut, `${id}-2-sprak.png`) });
  await page.evaluate(() => window.__pp.G.scene.click({ id: 'closelangs' }));
  await page.evaluate(() => window.__pp.G.startGame());
  await wait(4000);
  await page.screenshot({ path: path.join(ut, `${id}-3-kok.png`) });
  await page.evaluate(async () => {
    window.__pp.G.persist = () => {};
    const m = await import('/js/state.js'); const s = m.newGame();
    s.day = 3; s.phase = 'evening'; s.cash = 1240; s.happyTotal = 17;
    s.history = [{ day: 1, guests: 9, happy: 7, left: 2, wrong: 1, revenue: 540, tips: 38, used: 230, rent: 200, wages: 0, profit: 148 }, { day: 2, guests: 11, happy: 10, left: 0, wrong: 0, revenue: 655, tips: 61, used: 262, rent: 200, wages: 0, profit: 254, stars: 5 }];
    s.last = s.history[1]; m.save(s);
  });
  await page.reload();
  await page.waitForFunction(() => window.__pp && window.__pp.scene);
  await page.evaluate(() => window.__pp.G.goto('evening'));
  await wait(800);
  await page.screenshot({ path: path.join(ut, `${id}-4-kvall.png`) });
  const spela = await page.evaluate(async () => (await import('/js/i18n.js')).t('Spela'));
  const ok = !err.length && (id === 'sv' || spela !== 'Spela');
  if (!ok) fel++;
  console.log(`${ok ? 'OK ' : 'FEL'} ${id}: Spela = «${spela}»${err.length ? ' · ' + err.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}
await browser.close(); close();
console.log(fel ? `${fel} språk med fel` : 'ALLA SPRÅK OK');
process.exit(fel ? 1 : 0);

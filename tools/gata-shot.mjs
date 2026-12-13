// Skärmbilder av startskärmens gata över tid (för att se kön, uteserveringen och bilarna röra sig).
//   node tools/gata-shot.mjs [antal=4] [mellanrum ms=2500]  →  shots/gata-N.png (1280×720) + konsolfel
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'shots'); fs.mkdirSync(OUT, { recursive: true });
const N = +(process.argv[2] || 4), GAP = +(process.argv[3] || 2500);
const srv = await startServer(8971);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://127.0.0.1:8971/index.html');
await page.waitForFunction(() => window.__pp && window.__pp.scene);
for (let i = 0; i < N; i++) { await page.waitForTimeout(GAP); await page.screenshot({ path: path.join(OUT, `gata-${i + 1}.png`) }); }
console.log(errs.length ? 'FEL:\n' + errs.join('\n') : 'inga konsolfel');
await browser.close(); srv.close();

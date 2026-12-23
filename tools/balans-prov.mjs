// Balansprovet (0.10.0): en spelare som följer guidens pilar med riktiga tryck, i telefonmått, för att mäta tiderna och takten.
//   node tools/balans-prov.mjs start [--sta] [--bild mapp]     nytt spel i verklig tid: första pengarna, första dagen, första uppgraderingen
//   node tools/balans-prov.mjs dag <lokal 1–3> <anställda 0–3> [--utr nivå] [--dagar 2] [--fart 3]   gäster och vinst per dag
// --react 0.45: sekunder mellan trycken (speltid). Spelaren trycker bara via canvasen, aldrig via spelets funktioner.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import { startServer } from './serve.mjs';
const A = process.argv.slice(2), fl = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A[i + 1]; }, LAGE = A[0] || 'start';
const FART = +fl('fart', LAGE === 'start' ? 1 : 3), REACT = +fl('react', 0.45), PORT = +(process.env.PP_PORT || 8983), BILD = fl('bild', null);
const srv = await startServer(PORT), b = await chromium.launch(), fel = [];
const vp = A.includes('--sta') ? { width: 390, height: 844 } : { width: 844, height: 390 };
const page = await (await b.newContext({ viewport: vp, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage();
page.on('pageerror', (e) => fel.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') fel.push(m.text()); });
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const bild = async (n) => { if (BILD) { fs.mkdirSync(BILD, { recursive: true }); await page.screenshot({ path: path.join(BILD, n + '.png') }); } };
const spar = LAGE === 'dag' ? { steg: +A[1] || 1, anst: +A[2] || 0, utr: +fl('utr', 0) } : null;
await page.addInitScript((sp) => { localStorage.setItem('pixelpizza.lang', 'sv'); window.__sp = sp; }, spar);
await page.goto(`http://127.0.0.1:${PORT}/index.html`);
await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
if (spar) await page.evaluate(async (o) => {
  const st = await import('/js/state.js'), D = await import('/js/data.js'), G = window.__pp.G, s = st.newGame();
  s.day = 20; s.stage = o.steg; s.cash = 3000; s.happyTotal = 5000; s.guideDone = true; s.guide = true;
  for (const [i, role] of ['servitor', 'kassor', 'bagare'].entries()) if (i < o.anst) s.staff.push({ id: 'x' + i, role, nameIx: i + 3, lookSeed: 99 + i, speed: 3, friendly: 3, wage: 175, hiredDay: 4 });
  const M = [['Funghi', 'tomat', 'mozzarella', ['champinjoner']], ['Diavola', 'tomat', 'mozzarella', ['salami', 'paprika']], ['Bianca', 'vit', 'mozzarella', ['champinjoner', 'lok']], ['Fratelli', 'tomat', 'mozzarella', ['skinka', 'paprika']]];
  for (const [i, [name, sauce, cheese, tops]] of M.entries()) if (i < o.steg * 2 - 2) { const p = { id: 'm' + i, name, sauce, cheese, tops }; p.price = D.suggestPrice(p); s.menu.push(p); }
  for (const u of D.UTR || []) (s.utr ||= {})[u.id] = Math.min(D.UTR_MAX, o.utr);
  for (const k in s.stock) if (!D.ING[k].pack) s.stock[k] = 400;
  G.save = s; G.goto('day');
}, spar);
// roboten: trycker på canvasen där pilen pekar
await page.evaluate(([react, fart]) => {
  window.__pp.speed = fart; const cv = document.getElementById('game'), T = window.__t = { start: performance.now(), handelser: [] };
  const mark = (n) => { if (!T.handelser.some((h) => h[0] === n)) T.handelser.push([n, +((performance.now() - T.start) / 1000 * fart).toFixed(1)]); };
  window.__mark = mark;
  window.__tryck = (x, y) => { const [cx, cy] = window.__pp.toClient(x, y), o = { clientX: cx, clientY: cy, bubbles: true, cancelable: true, pointerId: 1 }; cv.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent('pointerup', o)); };
  let last = 0; setInterval(() => {
    const sc = window.__pp.scene, d = sc?._debug, nu = performance.now(); if (sc?.name !== 'day' || nu - last < react * 1000 / fart) return;
    if (d.res.revenue + d.res.tips > 0) mark('första betalningen'); if (d.earned() > window.__pp.G.save.cash) mark('första pengarna');
    const g = d.guide(); if (g.card) { last = nu + 1500 / fart; if (window.__kort) window.__tryck(192, 108); window.__kort = 1; return; }
    if (!d.idle() || !g.step || /Vänta/.test(g.step.msg)) return;
    last = nu; window.__tryck(g.step.x, g.step.y + (g.step.below ? 6 : 8));
  }, 30);
}, [REACT, FART]);
const knapp = async (id) => page.evaluate(async (i) => { const r = (await import('/js/ui.js')).ui.all().reverse().find((q) => q.id === i || (i.endsWith('*') && q.id.startsWith(i.slice(0, -1)))); if (r) window.__tryck(r.x + (r.w >> 1), r.y + (r.h >> 1)); return r?.id || null; }, id);
const kvall = () => page.waitForFunction(() => window.__pp.scene?.name === 'evening', null, { timeout: 420000 });
const rad = () => page.evaluate(() => window.__pp.G.save.last);
if (LAGE === 'start') {
  await vanta(600); await bild('0-start'); await page.evaluate(() => { window.__t.start = performance.now(); window.__pp.G.noGuide = false; }); await knapp('play');
  await vanta(1200); await bild('1-kort');
  await page.waitForFunction(() => window.__t.handelser.some((h) => h[0] === 'första betalningen'), null, { timeout: 120000 }); await bild('2-forsta-gasten');
  await kvall(); await page.evaluate(() => window.__mark('första kvällen')); await vanta(4500); await bild('3-kvall');
  await knapp('utrknapp') || await knapp('tab:lokal'); await vanta(700); await bild('4-utrustning');
  const k = await knapp('utr:*') || (await knapp('inredning'), await vanta(500), await knapp('inred:*')); await vanta(300); if (k && k !== '__disabled') await page.evaluate(() => window.__mark('första uppgraderingen')); console.log('köpt:', k); await vanta(400); await bild('5-kopt');
  console.log(JSON.stringify(await page.evaluate(() => window.__t.handelser))); console.log(JSON.stringify(await rad()));
  await knapp('closeov'); await vanta(200); await knapp('tab:grossist'); await vanta(300); await knapp('restock'); await vanta(300);
  // dag två, tills kvällen
  await page.evaluate(() => { const G = window.__pp.G; window.__pp.speed = 3; G.goto('day'); }); await vanta(1500); await bild('6-dag2'); await kvall(); await vanta(2500); await bild('7-kvall2'); console.log(JSON.stringify(await rad()));
} else for (let i = 0; i < +fl('dagar', 2); i++) { await kvall(); const r = await rad(); console.log(`steg ${r.stage}, ${A[2] || 0} anställda, utr ${fl('utr', 0)}: gäster ${r.guests}, nöjda ${r.happy}, gick hem ${r.left}, intäkt ${r.revenue}, dricks ${r.tips}, råvaror ${r.used}, hyra ${r.rent}, löner ${r.wages}, vinst ${r.profit}`); await page.evaluate(() => { const s = window.__pp.G.save; for (const k in s.stock) if (s.stock[k]) s.stock[k] = 400; window.__pp.G.goto('day'); }); }
console.log(fel.length ? 'SIDFEL:\n' + fel.join('\n') : 'inga sidfel'); await b.close(); srv.close(); process.exit(fel.length ? 1 : 0);

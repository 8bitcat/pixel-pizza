// Ljudtest för Pixel Pizza: node tools/ljud-test.mjs [--iphone] [--status0]   (port 8971 – aldrig 8792)
// --status0: fetch svarar på ljudfilerna som Capacitors filserver på iPhone (status 0, ok = false, men med innehållet).
// Kontrollerar att alla effekter i audio/sfx laddas utan 404 och avkodas, att det inte finns någon musik längre, att
// restaurangsorlet (audio/miljo) bara hörs i Kvarterspizzerian med gäster inne och ligger ~12 dB under effekterna, att
// sorlknappen och ljud av tystar, att ugnens slinga går och tystnar, att sorlslingorna har en tät söm, och att konsolen är ren.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.env.PP_PORT || 8971);
const PHONE = process.argv.includes('--iphone');
const STATUS0 = process.argv.includes('--status0');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MILJO = fs.readdirSync(path.join(ROOT, 'audio', 'miljo')).filter((f) => f.endsWith('.m4a')).map((f) => `miljo/${f}`);
const files = ['sfx'].flatMap((d) => fs.readdirSync(path.join(ROOT, 'audio', d)).filter((f) => f.endsWith('.m4a')).map((f) => `${d}/${f}`));
const errors = [], bad = [], got = new Set();
const res = [];
const check = (ok, what) => { res.push([ok, what]); console.log(`${ok ? 'OK ' : 'FEL'}  ${what}`); };

const srv = await startServer(PORT);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const ctx = await browser.newContext(PHONE
    ? { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { const u = r.url(); if (u.includes('/audio/')) { if (r.status() >= 400) bad.push(`${r.status()} ${u}`); else got.add(u.split('/audio/')[1]); } });
  await page.addInitScript(() => { try { localStorage.removeItem('pixelpizza.save'); localStorage.setItem('pixelpizza.lang', 'sv'); localStorage.removeItem('pixelpizza.ljud'); } catch { /* */ } });
  if (STATUS0) await page.addInitScript(() => {
    const f0 = window.fetch.bind(window);
    window.fetch = async (u, o) => {
      const r = await f0(u, o);
      if (!String(u).includes('audio/')) return r;
      window.__status0 = (window.__status0 || 0) + 1;
      return { ok: false, status: 0, statusText: '', url: r.url, headers: r.headers, arrayBuffer: () => r.arrayBuffer(), blob: () => r.blob(), text: () => r.text(), json: () => r.json() };
    };
  });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  // ett tryck på startskärmen (utanför knapparna) låser upp ljudet
  const [cx, cy] = await page.evaluate(() => window.__pp.toClient(6, 120));
  if (PHONE) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
  const want = files.length;
  await page.waitForFunction((n) => { const s = window.__ppSound.status(); return s.loaded.length + s.failed.length >= n; }, want, { timeout: 30000 }).catch(() => {});
  let st = await page.evaluate(() => window.__ppSound.status());
  check(bad.length === 0, `inga 404/fel på ljudfilerna (${bad.join(', ') || 'inga'})`);
  check(st.loaded.length === want && st.failed.length === 0, `alla ${want} filer laddade och avkodade (${st.loaded.length} ok, misslyckade: ${st.failed.join(', ') || 'inga'})`);
  check(files.every((f) => got.has(f)), 'varje fil i audio/ hämtades av spelet');
  if (STATUS0) check(await page.evaluate(() => window.__status0 || 0) >= want, 'iPhone-läget: alla ljudfiler kom med status 0 (ok = false)');
  check(!fs.existsSync(path.join(ROOT, 'audio', 'music')) || !fs.readdirSync(path.join(ROOT, 'audio', 'music')).length, 'ingen musik kvar i audio/music (Carl 16 dec: miljöljud i stället)');
  check(st.music === 'kvall' && !st.crowd, `startskärmen: inget sorl (${st.music}, ${JSON.stringify(st.crowd)})`);

  // ugnens slinga (filen) på startskärmen, där ingen bildruta styr den
  await page.evaluate(async () => (await import('/js/sound.js')).loop('fras', 1));
  await sleep(600);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.loops.fras > 0.2 && !st.loopSynth.fras, `ugnens slinga (filen) går (${st.loops.fras}, ljudklockan ${st.state} ${(+st.t).toFixed(2)} s)`);
  // dagen: köksmusik; dagens bildruta stänger av slingan när ugnen är tom
  await page.evaluate(() => window.__pp.G.newGame());
  await sleep(600);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.music === 'dag', `köket: scenen dag (${st.music})`);
  check(st.loops.fras === 0, 'tom ugn: ingen fräs');
  // spela alla effekter en gång (inga undantag, inga konsolfel)
  const names = await page.evaluate(async () => { const m = await import('/js/sound.js'); const n = ['click', 'tap', 'chalk', 'fel', 'dough', 'sauce', 'cheese', 'sprinkle', 'ovenin', 'ovenout', 'ok', 'burnt', 'trash', 'box', 'plate', 'bell', 'door', 'buzz', 'cash', 'coin', 'buy', 'happy', 'sad', 'fanfare']; n.forEach((x, i) => m.play(x, { delay: i * 0.05 })); return n.length; });
  await sleep(1500);
  // Hålet i väggen: inget sorl, inte ens med gäster inne (Carl: «inte i början – första banorna lugnare»)
  await sleep(4000);
  st = await page.evaluate(() => window.__ppSound.status());
  check(!st.crowd, `Hålet i väggen: inget sorl (${JSON.stringify(st.crowd)})`);
  // Kvarterspizzerian: sorlet kommer när gästerna kommer, under effekterna
  await page.evaluate(() => { const G = window.__pp.G; G.save.stage = 2; G.save.phase = 'day'; G.goto('day'); });
  await page.waitForFunction(() => window.__ppSound.status().crowd?.playing, null, { timeout: 20000 }).catch(() => {});
  await sleep(3500);
  st = await page.evaluate(() => window.__ppSound.status());
  check(!!st.crowd?.playing && /^restaurang-[12]$/.test(st.crowd.f) && st.crowd.lv > 0 && st.crowd.lv <= 0.11 + 1e-9, `Kvarterspizzerian: sorlet ${st.crowd?.f} går med gäster inne (nivå ${st.crowd?.lv?.toFixed(3)}, högst 0,11)`);
  // sorlknappen: av tystar bara sorlet och sparas, på igen
  await page.evaluate(async () => (await import('/js/sound.js')).setSorl(false));
  st = await page.evaluate(() => window.__ppSound.status());
  check(!st.sorl && st.sorlBus === 0 && st.master > 0.5, `sorlknappen av: sorlet tyst, effekterna kvar (sorlbuss ${st.sorlBus}, huvud ${st.master.toFixed(2)})`);
  check(await page.evaluate(() => localStorage.getItem('pixelpizza.sorl')) === 'av', 'sorl av sparas i telefonen');
  await page.evaluate(async () => (await import('/js/sound.js')).setSorl(true));
  // ljud av: allt tystnar och det sparas
  await page.evaluate(async () => (await import('/js/sound.js')).setMuted(true));
  await sleep(400);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.muted && st.master < 0.01, `ljud av tystar allt (huvudvolym ${st.master.toFixed(3)}, ljudklockan ${st.state} ${(+st.t).toFixed(2)} s)`);
  check(await page.evaluate(() => localStorage.getItem('pixelpizza.ljud')) === 'av', 'ljud av sparas i telefonen');
  await page.evaluate(async () => (await import('/js/sound.js')).setMuted(false));
  // kvällen: kvällsmusik, och ugnens slinga tystnar
  await page.evaluate(() => window.__pp.G.goto('evening'));
  await sleep(800);
  st = await page.evaluate(() => window.__ppSound.status());
  await sleep(2600);
  st = await page.evaluate(() => window.__ppSound.status());
  check(st.music === 'kvall' && !st.crowd, `kvällsmenyn: sorlet tonat ut (${JSON.stringify(st.crowd)})`);
  check(MILJO.some((f) => got.has(f)), `sorlslingan hämtades (${MILJO.filter((f) => got.has(f)).join(', ')})`);
  check(st.loops.fras === 0, 'ugnens slinga tystnar när köket stänger');
  // sömmen i musikslingorna: hoppet mellan sista och första provet (efter AAC-tystnaden) jämfört med vanliga steg
  const seams = await page.evaluate(async () => {
    const out = {};
    for (const n of ['restaurang-1', 'restaurang-2']) {
      const ab = await (await fetch(`audio/miljo/${n}.m4a`)).arrayBuffer();
      const b = await new OfflineAudioContext(2, 44100, 44100).decodeAudioData(ab);
      const x = b.getChannelData(0); let a = 0, e = x.length - 1;
      while (a < e && Math.abs(x[a]) < 1e-4) a++; while (e > a && Math.abs(x[e]) < 1e-4) e--;
      let s = 0; for (let i = a + 1; i < e; i++) s += Math.abs(x[i] - x[i - 1]);
      out[n] = { sek: +((e - a) / b.sampleRate).toFixed(2), hopp: Math.abs(x[a] - x[e]), medel: s / (e - a), tyst_i_borjan_ms: +(a / b.sampleRate * 1000).toFixed(1) };
    }
    return out;
  });
  for (const [n, s] of Object.entries(seams)) check(s.hopp < 8 * s.medel + 0.01, `sorlet ${n} slingar tätt: ${s.sek} s, hopp ${s.hopp.toFixed(4)} mot medelsteg ${s.medel.toFixed(4)}, AAC-tystnad ${s.tyst_i_borjan_ms} ms`);
  check(errors.length === 0, `inga konsolfel${errors.length ? ': ' + errors.join(' | ') : ''}`);
  console.log(`(${names} effekter spelade, ${files.length + MILJO.length} filer, ${([...files, ...MILJO].reduce((a, f) => a + fs.statSync(path.join(ROOT, 'audio', f)).size, 0) / 1048576).toFixed(2)} MB)`);
} finally {
  await browser.close();
  srv.close();
}
const ok = res.every(([o]) => o);
console.log(ok ? 'LJUDTEST GODKÄNT' : 'LJUDTEST UNDERKÄNT');
process.exit(ok ? 0 : 1);

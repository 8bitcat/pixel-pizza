// Speltest: spelar en hel dag i Pixel Pizza med riktiga klick (mus på dator, tryck på iPhone).
// Nytt spel → Spela → för varje gäst: deg, sås, ost, pålägg enligt menyn → ugnen → ta ut när
// pizzan är gyllene → tallrik eller kartong → klicka på gästen. Dagen får gå till stängning,
// sedan kollas att kvällsmenyn kommer, att kassan har ökat och att konsolen är tom.
//   node tools/play-test.mjs [--iphone] [--fart 2] [--servitor]
// --servitor: sparat läge med en anställd servitör; pizzorna ställs på passet och servitören bär ut dem.
// Spelets klocka kan snabbas upp med __pp.speed (allt i spelet går fortare, även ugnen och gästernas
// tålamod); klicken och väntandet sker som för en spelare.
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const PORT = 8971;
const URL = `http://127.0.0.1:${PORT}/index.html`;
const PHONE = process.argv.includes('--iphone');
const SPEED = process.argv.includes('--fart') ? +process.argv[process.argv.indexOf('--fart') + 1] : 2;
const MIN_SERVED = 3;
const WAITER = process.argv.includes('--servitor');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const errors = [];
const log = (...a) => console.log(...a);
const srv = await startServer(PORT);
const browser = await chromium.launch();
let ok = false;
try {
  const ctx = await browser.newContext(PHONE
    ? { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { try { if (!sessionStorage.getItem('pt')) { sessionStorage.setItem('pt', '1'); localStorage.removeItem('pixelpizza.save'); } localStorage.setItem('pixelpizza.lang', 'sv'); } catch { /* */ } });
  await page.goto(URL);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  if (WAITER) {
    // sparat läge: dag 5, en servitör anställd i går (spelets egna funktioner bygger sparfilen)
    await page.evaluate(async () => {
      window.__pp.G.persist = () => {};
      const m = await import('/js/state.js');
      const s = m.newGame();
      s.day = 5; s.phase = 'day'; s.cash = 900;
      s.staff.push({ id: 'st1', role: 'servitor', nameIx: 5, lookSeed: 991, speed: 3, friendly: 3, wage: 150, hiredDay: 4 });
      m.save(s);
    });
    await page.reload();
    await page.waitForFunction(() => window.__pp?.scene?.name === 'start');
  }
  await sleep(500);   // låt startskärmen rita sina knappar en gång

  // klick i spelpixlar → riktig mus/touch i fönstret
  async function tapGame(x, y) {
    const [cx, cy] = await page.evaluate(([gx, gy]) => window.__pp.toClient(gx, gy), [x, y]);
    if (PHONE) await page.touchscreen.tap(cx, cy); else await page.mouse.click(cx, cy);
  }
  const D = (fn, arg) => page.evaluate(([src, a]) => { const sc = window.__pp.scene; if (!sc || sc.name !== 'day') return undefined; return new Function('d', 'a', 'return ' + src)(sc._debug, a); }, [fn, arg]);
  async function until(src, arg, ms = 15000) {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) {
      const v = await page.evaluate(([s, a]) => { const sc = window.__pp.scene; if (!sc || sc.name !== 'day') return '__notday'; return new Function('d', 'a', 'return ' + s)(sc._debug, a); }, [src, arg]);
      if (v === '__notday') return false;
      if (v) return v;
      await sleep(40);
    }
    return false;
  }

  // startskärmen: Spela (knappen ligger på x 81–209, y 120–146 i spelpixlar)
  await tapGame(145, 133);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'day', null, { timeout: 5000 });
  const cash0 = await page.evaluate(() => window.__pp.G.save.cash);
  const day0 = await page.evaluate(() => window.__pp.G.save.day);
  log(`${WAITER ? 'Sparat läge med servitör' : 'Nytt spel'}, dag ${day0}, kassa ${cash0} kr. Klick med ${PHONE ? 'touch (iPhone 13 mini 812×375)' : 'mus (1280×720)'}, spelets fart ${SPEED}×.`);
  await page.evaluate((s) => { window.__pp.speed = s; }, SPEED);

  let served = 0, tries = 0;
  while (tries < 40) {
    const tm = await D('d.time()');
    if (tm === undefined || tm > 170) break;
    // står bagaren kvar med en pizza (gästen gick)? släng den i soptunnan
    if (await D('d.carrying()')) {
      const bin = await D('d.spot("sopor")');
      await tapGame(bin[0], bin[1]);
      await until('d.idle() && !d.carrying()');
      log('  slängde en pizza som ingen väntade på');
    }
    // gästen som har väntat längst (minst tålamod kvar) och vars pizza går att baka
    const pick = await D(`(() => {
      const ks = d.customers().filter((k) => k.state === 'sit').sort((a, b) => a.patience - b.patience);
      for (const k of ks) { const r = d.recipe(k.wish); const need = ['deg', r.sauce, r.cheese, ...r.tops].filter(Boolean); if (need.every((i) => d.stock[i] > 0) && k.patience > 12) return { k, r }; }
      return null; })()`);
    if (!pick) { await sleep(150); continue; }
    tries++;
    const { k, r } = pick;
    const t0 = Date.now();
    // deg
    let sp = await D('d.spot("deg")');
    await tapGame(sp[0], sp[1]);
    if (!await until('d.idle() && d.bench()')) { log('  deg kom inte på bänken'); continue; }
    // sås, ost, pålägg
    let fail = false;
    for (const ing of [r.sauce, r.cheese, ...r.tops].filter(Boolean)) {
      sp = await D('d.spot(a)', ing);
      await tapGame(sp[0], sp[1]);
      const okIng = await until('d.idle() && d.bench() && (d.bench().sauce === a || d.bench().cheese === a || d.bench().tops.includes(a))', ing);
      if (!okIng) { log(`  ${ing} kom inte på pizzan`); fail = true; break; }
    }
    if (fail) continue;
    // in i ugnen (bagaren hämtar pizzan på bänken och går till ugnen)
    sp = await D('d.spot("ugn")');
    await tapGame(sp[0], sp[1]);
    if (!await until('d.oven()[0]')) { log('  pizzan kom inte in i ugnen'); continue; }
    const ov = await D('d.oven()[0]');
    // vänta på gyllene och ta ut
    if (!await until('d.oven()[0] && d.oven()[0].stage === 3', null, 20000)) { log('  blev aldrig gyllene'); continue; }
    await tapGame(sp[0], sp[1]);
    const got = await until('d.idle() && d.carrying()');
    if (!got) { log('  fick inte ut pizzan'); continue; }
    // rätt gäst: samma pizza, helst samma (ta med/äta här)
    const target = await D(`(() => { const ks = d.customers().filter((c) => c.state === 'sit' && c.wish === a.wish); return ks.find((c) => c.id === a.id) || ks[0] || null; })()`, k);
    if (!target) { log('  gästen hann gå'); continue; }
    const vessel = target.take ? 'kartong' : 'tallrik';
    sp = await D('d.spot(a)', vessel);
    await tapGame(sp[0], sp[1]);
    const before = await D('({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })');
    let after;
    if (WAITER) {
      // med servitör: pizzan ställs på passet, servitören hämtar den och bär ut den
      if (!await until('d.idle() && !d.carrying() && d.passItems().some((x) => x !== null)')) { log('  pizzan kom inte till passet'); continue; }
      const seen = await until('d.waiter() && d.waiter().item', null, 15000);
      after = await until('d.res.guests > a.g && ({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })', before, 25000);
      if (after && !seen) log('  (servitören sågs inte bära pizzan)');
    } else {
      if (!await until('d.idle() && d.carrying() && d.carrying().on === a', vessel)) { log('  kunde inte packa pizzan'); continue; }
      sp = await D('d.customerSpot(a)', target.id);
      if (!sp) { log('  gästen hann gå'); continue; }
      await tapGame(sp[0], sp[1]);
      after = await until('d.res.guests > a.g && ({ g: d.res.guests, h: d.res.happy, rev: d.res.revenue, tips: d.res.tips })', before);
    }
    if (!after) { log(`  serveringen gick inte igenom (gäst ${target.id}: ${JSON.stringify(await D('d.customers().find((c) => c.id === a) || "borta"', target.id))})`); continue; }
    served++;
    const name = r.name;
    log(`  #${served} ${name} (${[r.sauce, r.cheese, ...r.tops].filter(Boolean).join(', ')}) → ${vessel}${WAITER ? ' → passet → servitören' : ''}, gyllene, ugnsfönster ${ov.okT}–${ov.burnT} s; betalt ${after.rev - before.rev} kr + dricks ${after.tips - before.tips} kr; nöjd: ${after.h > before.h ? 'ja' : 'nej'}; ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
  log(`Serverade rätt pizza till ${served} gäster. Låter dagen gå till stängning …`);
  await page.waitForFunction(() => window.__pp?.scene?.name === 'evening', null, { timeout: 240000 });
  const res = await page.evaluate(() => { const s = window.__pp.G.save; return { cash: s.cash, day: s.day, phase: s.phase, row: s.history[s.history.length - 1] }; });
  log(`Kvällen: dag ${res.row.day} – gäster ${res.row.guests}, nöjda ${res.row.happy}, gick hem ${res.row.left}, fel pizza ${res.row.wrong}`);
  log(`  intäkt ${res.row.revenue} + dricks ${res.row.tips} − hyra ${res.row.rent} − löner ${res.row.wages} (råvaror förbrukade ${res.row.used})`);
  log(`  kassa ${cash0} → ${res.cash} kr (${res.cash - cash0 >= 0 ? '+' : ''}${res.cash - cash0}); sparat läge: ${res.phase}, dag ${res.day}`);
  const checks = [
    [`minst ${MIN_SERVED} rätt serverade`, served >= MIN_SERVED],
    ['kvällsmenyn visas', true],
    ['kassan har ökat', res.cash > cash0],
    ['inga konsolfel', errors.length === 0],
  ];
  for (const [n, v] of checks) log(`${v ? 'OK  ' : 'FEL '} ${n}`);
  ok = checks.every(([, v]) => v);
  await ctx.close();
} catch (e) {
  console.log('Testet avbröts:', e.message);
} finally {
  await browser.close();
  srv.close();
}
if (errors.length) console.log('KONSOLFEL:\n' + errors.join('\n'));
console.log(ok ? 'SPELTEST GODKÄNT' : 'SPELTEST UNDERKÄNT');
process.exitCode = ok ? 0 : 1;

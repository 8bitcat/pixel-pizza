// Före- och efterbilder till omritningen (OMRITNING.md): varje skärm och scen i 844×390 (liggande iPhone, 3×).
//   node tools/omritning.mjs <fore|efter> [namn,namn…]  →  tools/out/omritning/<scen>-<fore|efter>.png
// Sex sidor körs samtidigt. Slumpen är fröad, så att samma gäster kommer i båda.
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools', 'out', 'omritning'); fs.mkdirSync(OUT, { recursive: true });
const [KIND = 'efter', ONLY] = process.argv.slice(2);
const PORT = +(process.env.PP_PORT || 8979);
const HIST = 's.history=[11,12,13].map((d)=>({day:d,stage:s.stage,guests:14,happy:12,left:2,wrong:0,revenue:1000,tips:90,used:380,rent:350,wages:0,profit:360,stars:4})); s.last=s.history[2];';
const MENY = 's.menu.push({id:"x4",name:"Diavola",sauce:"tomat",cheese:"mozzarella",tops:["salami","paprika","lok"],price:65},{id:"x5",name:"Kebabpizza",sauce:"tomat",cheese:"mozzarella",tops:["kebab","lok"],price:75});';
const FULLT = 'for (const k in s.stock) s.stock[k]=30;';
const ST2 = `s.day=14; s.phase="day"; s.stage=2; s.cash=3100; s.happyTotal=140; ${MENY}${FULLT} s.guide=false;`;
const STAFF = '["servitor","kassor","bagare"].forEach((role,i)=>s.staff.push({id:"st"+i,role,nameIx:5+i,lookSeed:991+i*37,speed:4,friendly:3,wage:170,hiredDay:12}));';
const ST3 = `s.day=31; s.phase="day"; s.stage=3; s.cash=8200; s.happyTotal=420; ${MENY}${FULLT} s.guide=false; ${STAFF}`;
const KV = 's.day=3; s.phase="evening"; s.cash=1240; s.happyTotal=17; s.stock.ananas=2; s.stock.deg=4; s.history=[{day:1,guests:9,happy:7,left:2,wrong:1,revenue:540,tips:38,used:230,rent:200,wages:0,profit:148},{day:2,guests:11,happy:10,left:0,wrong:0,revenue:655,tips:61,used:262,rent:200,wages:0,profit:254,stars:5}]; s.last=s.history[1]; s.verkstadSeen=true;';
const D = 'const d=__pp.scene._debug;';
const FYLL = `${D} d.calm(); d.setTime(80); d.forceCustomer(3,false); d.forceCustomer(4,false); d.forceCustomer(0,true); d.forceCustomer(1,false); d.forceOven(3,5); d.forceBench(4); d.place(170,121);`;
// namn: [sparfil, scen, val, kod i sidan, väntan ms, { kop: ägda köp, res: sidans tillägg }]
const S = {
  'start-ny': [null, 'start', {}, '', 2600],
  'start-inredd': ['s.day=8; s.phase="evening"; s.inred=["vaxter","lampor","bord","skylt"];', 'start', {}, `${D} d.closeDaily();`, 3200],
  'start-jul': ['s.day=8; s.phase="evening";', 'start', {}, `${D} d.closeDaily();`, 3000, { kop: ['vinter'] }],
  'start-meny': ['s.day=8; s.phase="evening";', 'start', {}, `${D} d.closeDaily(); d.openMeny();`, 400],
  'start-fler': ['s.day=8; s.phase="evening";', 'start', {}, `${D} d.closeDaily(); d.openMore();`, 900],
  'start-idag': ['s.day=8; s.phase="evening";', 'start', {}, `${D} d.openDaily();`, 400],
  'start-sprak': ['s.day=8; s.phase="evening";', 'start', {}, `${D} d.closeDaily(); d.openMeny(); __pp.scene.click({id:'langs'});`, 400],
  'halet-dag': [`s.day=2; s.phase="day"; s.guide=false; ${FULLT}`, 'day', {}, `${D} d.calm(); d.setTime(64); d.forceCustomer(2,true); d.forceCustomer(1,false); d.forceCustomer(0,false); d.forceBench(2,1); d.forceOven(1,5); d.place(170,121,'down');`, 2600],
  'halet-guide': ['s.day=2; s.phase="day";', 'day', {}, `${D} d.calm(); d.setTime(64); d.forceCustomer(2,true); d.forceCustomer(1,false); d.forceBench(2,1); d.place(150,121,'down');`, 1500],
  'halet-guld': [`s.day=4; s.phase="day"; s.guide=false; ${FULLT}`, 'day', {}, `${D} d.calm(); d.setTime(30); d.forceOven(2,5.4); d.forceCarry(1,'spade'); d.place(86,100,'right');`, 500, { kop: ['guldugn', 'starter'] }],
  'halet-brand': [`s.day=4; s.phase="day"; s.guide=false; ${FULLT}`, 'day', {}, `${D} d.calm(); d.setTime(30); d.forceOven(2,9); d.forceCustomer(1,false); d.forceCarry(0,'tallrik'); d.place(180,150,'down');`, 900],
  'kvarter-dag': [ST2 + 's.staff.push({id:"st1",role:"servitor",nameIx:5,lookSeed:991,speed:4,friendly:3,wage:170,hiredDay:12});', 'day', {}, FYLL, 2600],
  'kvarter-hemkorning': [ST2, 'day', {}, FYLL + 'd.phone(3,1); d.phone(0,2); d.forceCarry(3,"kartong"); d.mopedTap();', 900],
  'kvarter-guld': [ST2, 'day', {}, FYLL + 'd.vip("kritiker"); d.forceCarry(1,"kartong"); d.place(100,150,"down");', 3500, { kop: ['guldugn'] }],
  'trattoria-dag': [ST3, 'day', {}, FYLL + 'd.forceCustomer(2,false);', 2600],
  'dag-recept': [ST2, 'day', {}, FYLL + 'd.openCard(3);', 900],
  'dag-paus': [ST2, 'day', {}, FYLL + '__pp.scene.pause();', 500],
  'dag-stangt': [ST2, 'day', {}, `${D} d.calm(); d.finishNow();`, 1300],
  'kvall-dagen': [KV, 'evening', {}, '', 300],
  'kvall-grossist': [KV, 'evening', { tab: 'grossist' }, '', 300],
  'kvall-meny': [KV + MENY, 'evening', { tab: 'meny' }, '', 300],
  'kvall-lokal': [KV, 'evening', { tab: 'lokal' }, '', 300],
  'kvall-inredning': [KV + 's.inred=["lampor"];', 'evening', { tab: 'lokal' }, `${D} d.openInred();`, 300],
  'kvall-receptbok': [KV + MENY, 'evening', { tab: 'meny' }, `${D} d.openBok();`, 300],
  'kvall-erbjudande': [KV, 'evening', {}, `${D} d.openErbjud();`, 300],
  'kvall-anstall': [`s.day=12; s.phase="evening"; s.stage=2; s.cash=5200; s.happyTotal=120; s.verkstadSeen=true; ${HIST}`, 'evening', {}, `${D} d.openHire();`, 300],
  'kvall-personal': [ST3 + `s.phase="evening"; s.verkstadSeen=true; ${HIST}`, 'evening', {}, `${D} d.openHire();`, 300],
  'bygge-gatan': [ST2 + `s.phase="evening"; ${HIST}`, 'evening', {}, `${D} d.build('Kvarterspizzerian',1.9);`, 250],
  'bygge-klart': [ST2 + `s.phase="evening"; ${HIST}`, 'evening', {}, `${D} d.build('Kvarterspizzerian',4.6);`, 400],
  'designer': ['s.day=3; s.phase="evening"; s.stage=2; s.cash=900;', 'designer', { slot: 3 }, `const sc=__pp.scene; for (const id of ['salami','champinjoner','paprika']) sc.click({id:'top:'+id,data:id});`, 300],
  'designer-extra': ['s.day=3; s.phase="evening"; s.stage=2; s.cash=900;', 'designer', { slot: 3 }, `const sc=__pp.scene; sc.click({id:'page:gourmet'}); sc._debug.setTops(['tryffel','rucola','lingon']);`, 300, { kop: ['gourmet', 'vinter'] }],
  'designer-panel': ['s.day=3; s.phase="evening"; s.stage=2;', 'designer', { slot: 3 }, `const sc=__pp.scene; for (const id of ['kebab','ananas']) sc.click({id:'top:'+id,data:id}); sc._debug.runPanel();`, 300],
  'designer-tavling': ['s.day=3; s.phase="evening"; s.stage=2;', 'designer', { slot: 3 }, `const sc=__pp.scene; sc._debug.setTops(['salami','lok']); sc._debug.tavling();`, 300],
  'butik': [KV, 'evening', { tab: 'meny' }, `__pp.G.openShop('kvall');`, 400],
  'butik-alla': [KV, 'evening', { tab: 'meny' }, `__pp.G.openShop('kvall');`, 400, { kop: ['guldugn', 'gourmet'] }],
  'flerspelare': ['s.day=8; s.phase="evening";', 'flerspelare', {}, '', 500],
};
const srv = await startServer(PORT);
const browser = await chromium.launch();
const jobs = Object.entries(S).filter(([n]) => !ONLY || ONLY.split(',').some((o) => n.startsWith(o)));
const fel = []; let done = 0;
async function shoot([name, [save, scene, opts, code, ms, ex = {}]]) {
  const cx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  try {
    const p = await cx.newPage();
    p.on('pageerror', (e) => fel.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) fel.push(`${name}: ${m.text()}`); });
    await p.route(/8bitcat\.io|workers\.dev/, (r) => r.abort());
    await p.addInitScript((kop) => {
      let n = 12345; Math.random = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
      localStorage.setItem('pixelpizza.lang', 'sv');
      if (kop) localStorage.setItem('pixelpizza.kop', JSON.stringify({ own: Object.fromEntries(kop.map((k) => [k, true])), cash: 0 }));
    }, ex.kop || null);
    await p.goto(`http://127.0.0.1:${PORT}/index.html?testkop=1`);
    await p.waitForFunction(() => window.__pp?.scene);
    await p.evaluate(async ([src, scene, opts, code]) => {
      const m = await import('/js/state.js');
      if (src) { const s = m.newGame(); new Function('s', src)(s); __pp.G.save = s; }
      __pp.G.goto(scene, opts);
      await new Promise((r) => setTimeout(r, 120));
      new Function('__pp', code)(window.__pp);
    }, [save, scene, opts, code]);
    await p.waitForTimeout(ms);
    await p.screenshot({ path: path.join(OUT, `${name}-${KIND}.png`) });
    done++;
  } catch (e) { fel.push(`${name}: ${e.message.split('\n')[0]}`); }
  await cx.close();
}
await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await shoot(jobs.shift()); }));
await browser.close(); srv.close();
console.log(`${done} bilder (${KIND})`); if (fel.length) { console.log('FEL:\n' + fel.join('\n')); process.exitCode = 1; }

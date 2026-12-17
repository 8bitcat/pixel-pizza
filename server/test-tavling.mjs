// Veckans pizzatävling (src/tavling.js) i Node, utan nät.   node server/test-tavling.mjs
import { TavlingLogik, veckaAv, temaAv, veckanSlut, GRANS_TAVLING } from './src/tavling.js';
import { minneslager } from './src/minne.js';
import crypto from 'node:crypto';

let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };
let tid = Date.UTC(2026, 11, 16, 12);   // onsdag
const lager = minneslager();
const logik = new TavlingLogik(lager, { SPELNAMN: 'Pixel Pizza', STANDARDNAMN: 'Pizzaiolo' }, () => tid, async () => ({ status: 200 }));
const post = async (vag, d, ip = '1.2.3.4') => { const r = await logik.svara(new Request('https://x' + vag, { method: 'POST', headers: { 'cf-connecting-ip': ip }, body: JSON.stringify(d) })); return { status: r.status, ...(await r.json()) }; };
const hem = () => crypto.randomBytes(16).toString('hex');
async function spelare(namn) { const h = hem(), r = await post('/van/ny', { hemlig: h, namn, sprak: 'sv' }, 'ip-' + namn); return { kod: r.kod, hemlig: h }; }
const som = (s, d = {}) => ({ kod: s.kod, hemlig: s.hemlig, ...d });

const v = veckaAv(tid);
check(new Date(veckanSlut(v)).getUTCDay() === 1 && veckanSlut(v) > tid && veckanSlut(v) - tid <= 7 * 864e5, 'veckan slutar en måndag 00:00 UTC inom en vecka');
check(new Set([temaAv(v), temaAv(v + 1), temaAv(v + 2)]).size === 3, 'tre teman i tur och ordning');
const a = await spelare('Anna'), b = await spelare('Bo'), c = await spelare('Cia');
await post('/van/lagg', som(a, { van: b.kod }));
check((await post('/van/tavling/skicka', { kod: a.kod, hemlig: hem(), poang: 50 })).status === 403, 'fel hemlighet → 403');
check((await post('/van/tavling/skicka', som(a, { poang: 140 }))).fel === 'poang', 'poäng över 100 nekas');
let r = await post('/van/tavling/skicka', som(a, { poang: 61, pizza: { namn: 'Inferno‮', ing: ['nduja', 'Bad!', 'lok'] } }));
check(r.ok && r.poang === 61 && r.nytt && r.tema === temaAv(v), `skicka sparar 61 (${r.tema})`);
r = await post('/van/tavling/skicka', som(a, { poang: 40, pizza: { namn: 'Sämre' } }));
check(r.poang === 61 && !r.nytt, 'sämre poäng ersätter inte veckans bästa');
await post('/van/tavling/skicka', som(b, { poang: 77, pizza: { namn: 'Het', ing: ['salami'] } }));
await post('/van/tavling/skicka', som(c, { poang: 99, pizza: { namn: 'Främling' } }));
let l = await post('/van/tavling/lista', som(a));
check(l.ok && l.lista.length === 2 && l.lista[0].namn === 'Bo' && l.lista[1].jag && l.lista[1].pizza === 'Inferno', 'listan: jag + vänner, bäst först, inte främlingar');
check(JSON.stringify(l.lista[1].ing) === '["nduja","lok"]', 'trasiga ingrediens-id tas bort');
l = await post('/van/tavling/lista', som(c));
check(l.lista.length === 1 && l.lista[0].jag, 'utan vänner: bara jag');
// ny vecka: tom lista, och två veckor gamla rensas
tid += 7 * 864e5;
l = await post('/van/tavling/lista', som(a));
check(l.vecka === v + 1 && l.lista.length === 0 && l.tema === temaAv(v + 1), 'ny vecka: ny tävling');
tid += 7 * 864e5;
await post('/van/tavling/skicka', som(a, { poang: 10 }));
check(![...lager.map.keys()].some((k) => k.startsWith(`tv:${v}:`)), 'två veckor gamla poäng rensas');
let n = 0; for (let i = 0; i < GRANS_TAVLING[0] + 2; i++) if ((await post('/van/tavling/skicka', som(b, { poang: 5 }))).fel === 'manga') n++;
check(n >= 1, 'för många skick i timmen → manga');
check((await post('/van/lage', som(a))).ok, 'vänlogiken fungerar som förut bredvid tävlingen');
console.log(fel ? `\nTÄVLINGSTEST UNDERKÄNT (${fel})` : '\nTÄVLINGSTEST GODKÄNT');
process.exit(fel ? 1 : 0);

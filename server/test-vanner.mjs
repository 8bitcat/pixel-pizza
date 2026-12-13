// Vänner och rum (src/vanner.js, src/rum.js) i Node, utan nät: lagringen i minnet (src/minne.js), en låtsad klocka och
// en låtsad Apple som bara skriver upp pusharna. Rummet prövas med låtsade WebSockets.
//   node server/test-vanner.mjs
import { VanLogik, KOD_RE, INNE_MS, BORTA_MS, ONLINE_MS, GRANS_FRAGA, MAX_OPPNA } from './src/vanner.js';
import { minneslager } from './src/minne.js';
import { Rum, MAX_BESOK, MAXLANGD } from './src/rum.js';
import crypto from 'node:crypto';

let fel = 0;
const check = (ok, what) => { console.log((ok ? 'OK   ' : 'FEL  ') + what); if (!ok) fel++; };

let tid = Date.UTC(2026, 11, 13, 12);
const pushar = [];
const skicka = async (env, token, m) => { pushar.push({ token, ...m }); return token.startsWith('dead') ? { status: 410, glom: true } : { status: 200, glom: false }; };
const lager = minneslager();
const logik = new VanLogik(lager, { SPELNAMN: 'Pixel Pizza', STANDARDNAMN: 'Pizzaiolo' }, () => tid, skicka);
const post = async (vag, d, ip = '1.2.3.4') => {
  const r = await logik.svara(new Request('https://x' + vag, { method: 'POST', headers: { 'cf-connecting-ip': ip }, body: JSON.stringify(d) }));
  return { status: r.status, ...(await r.json()) };
};
const hem = () => crypto.randomBytes(16).toString('hex');
async function spelare(namn, sprak) {
  const h = hem(), r = await post('/van/ny', { hemlig: h, namn, sprak }, 'ip-' + encodeURIComponent(namn));
  return { kod: r.kod, hemlig: h, namn };
}
const som = (s, d = {}) => ({ kod: s.kod, hemlig: s.hemlig, ...d });
const tok = (c) => c.repeat(64);

// ---------- ny, lage
const anna = await spelare('Anna', 'sv'), bo = await spelare('Bo', 'en'), cia = await spelare('Cia', 'sv'), dan = await spelare('Dan\u202e<b>', 'sv-SE');
check(KOD_RE.test(anna.kod) && KOD_RE.test(bo.kod) && anna.kod !== bo.kod, `ny ger 8 teckens koder (${anna.kod}, ${bo.kod})`);
check((await post('/van/ny', { hemlig: 'kort' })).fel === 'hemlig', 'ny: trasig hemlighet nekas');
check((await post('/van/lage', { kod: anna.kod, hemlig: hem() })).status === 403, 'lage: fel hemlighet → 403');
let l = await post('/van/lage', som(dan));
check(l.ok && l.namn === 'Dan<b>' && (await lager.get('s:' + dan.kod)).sp === 'sv', `namnet rensas (${l.namn}), sv-SE → sv`);
check(!JSON.stringify([...lager.map.values()]).includes(anna.hemlig), 'hemligheten sparas inte i klartext');
for (const [s, c] of [[anna, 'a'], [bo, 'b'], [cia, 'c']]) await post('/van/token', som(s, { token: tok(c) }));

// ---------- lagg
check((await post('/van/lagg', som(anna, { van: anna.kod }))).fel === 'sig', 'lagg: sig själv nekas');
check((await post('/van/lagg', som(anna, { van: 'ABCDEFGH' }))).fel === 'okand', 'lagg: okänd kod');
check((await post('/van/lagg', som(anna, { van: 'x' }))).fel === 'kod', 'lagg: trasig kod');
let r = await post('/van/lagg', som(anna, { van: bo.kod.toLowerCase() }));
check(r.ok && r.van.kod === bo.kod && r.van.namn === 'Bo', 'lagg: vänner direkt (gemener går bra)');
l = await post('/van/lage', som(bo));
check(l.vanner.length === 1 && l.vanner[0].kod === anna.kod, 'lagg gäller åt båda hållen');

// ---------- fraga, neka, ömsesidig fråga
pushar.length = 0;
r = await post('/van/fraga', som(cia, { van: anna.kod }));
check(r.ok && r.skickad === true, 'fraga: förfrågan skickad');
check(pushar.length === 1 && pushar[0].token === tok('a') && pushar[0].body === 'Cia vill bli din vän i Pixel Pizza' && pushar[0].title === 'Pixel Pizza'
  && pushar[0].data.typ === 'fraga' && pushar[0].data.kod === cia.kod, `fraga: push på svenska med {typ:'fraga', kod} («${pushar[0]?.body}»)`);
await post('/van/fraga', som(cia, { van: anna.kod }));
check(pushar.length === 1, 'fraga igen: ingen ny push');
l = await post('/van/lage', som(anna));
check(l.fragor.length === 1 && l.fragor[0].kod === cia.kod && l.fragor[0].namn === 'Cia', 'lage visar inkommande förfrågan');
await post('/van/neka', som(anna, { van: cia.kod }));
l = await post('/van/lage', som(anna));
check(l.fragor.length === 0 && !l.vanner.some((v) => v.kod === cia.kod), 'neka tar bort förfrågan');
pushar.length = 0;
await post('/van/fraga', som(bo, { van: cia.kod }));
check(pushar[0]?.body === 'Bo vill bli din vän i Pixel Pizza', 'push på mottagarens språk (Cia = sv)');
await post('/van/fraga', som(cia, { van: dan.kod }));
pushar.length = 0;
r = await post('/van/fraga', som(dan, { van: cia.kod }));
check(r.ok && r.vanner === true && r.van.kod === cia.kod && pushar.length === 0, 'ömsesidig fråga → vänner direkt, ingen push');
l = await post('/van/lage', som(cia));
check(l.vanner.some((v) => v.kod === dan.kod) && l.fragor.length === 1 && l.fragor[0].kod === bo.kod, 'Cia: Dan är vän, Bos förfrågan står kvar');
r = await post('/van/fraga', som(cia, { van: bo.kod }));
check(r.vanner === true, 'Cia frågar Bo som redan frågat henne → vänner');
const egen = await spelare('Spam', 'en');
let senast;
for (let i = 0; i <= GRANS_FRAGA; i++) { const m = await spelare('M' + i, 'en'); senast = await post('/van/fraga', som(egen, { van: m.kod })); }
check(senast.fel === 'manga', `högst ${GRANS_FRAGA} förfrågningar per dygn`);
tid += 24 * 3600e3;
check((await post('/van/fraga', som(egen, { van: anna.kod }))).skickad, 'nästa dygn går det igen');
await post('/van/neka', som(anna, { van: egen.kod }));

// ---------- oppet, inne, oppna-listan
tid += 3600e3;                                          // alla har varit borta länge
const okand = await spelare('Ella', 'en');
await post('/van/lage', som(okand, { oppet: { stalle: 'Ellas Pizza', steg: 3, dag: 12 } }));
await post('/van/lage', som(bo, { oppet: { stalle: 'Bos Bageri', steg: 5, dag: 40 } }));
await post('/van/lage', som(cia, { oppet: null }));
l = await post('/van/lage', som(anna, { oppet: { stalle: 'Annas', steg: 1, dag: 2 } }));
check(l.oppna.length === 2 && l.oppna[0].kod === bo.kod && l.oppna[0].van === true && l.oppna[1].kod === okand.kod && l.oppna[1].van === false,
  'oppna: vänner först, sig själv och stängda utom');
check(JSON.stringify(l.oppna[0]) === JSON.stringify({ kod: bo.kod, namn: 'Bo', stalle: 'Bos Bageri', steg: 5, dag: 40, van: true }), 'oppna: rätt fält');
const bov = l.vanner.find((v) => v.kod === bo.kod);
check(bov.inne === true && bov.oppet.stalle === 'Bos Bageri', 'vanner: inne och oppet');
tid += INNE_MS + 1000;
l = await post('/van/lage', som(anna));
check(l.oppna.length === 0 && l.vanner.every((v) => !v.inne && v.oppet === null), 'efter 150 s utan lage: inte inne, inte i oppna');
const manga = [];
for (let i = 0; i < MAX_OPPNA + 5; i++) { const m = await spelare('O' + i, 'en'); manga.push(m); await post('/van/lage', som(m, { oppet: { stalle: 'x', steg: 1, dag: 1 } })); }
check((await post('/van/lage', som(anna))).oppna.length === MAX_OPPNA, `oppna: högst ${MAX_OPPNA}`);

// ---------- online-push
tid += ONLINE_MS;                                       // äldre online-pushar har gått ut
pushar.length = 0;
await post('/van/lage', som(cia));                       // Cia är inne (vän med Bo, Dan)
pushar.length = 0;
l = await post('/van/lage', som(bo));                    // Bo kommer efter en timme: vänner Anna (ute), Cia (inne)
check(pushar.length === 1 && pushar[0].token === tok('a') && pushar[0].body === 'Bo är online i Pixel Pizza' && pushar[0].data.typ === 'online' && pushar[0].data.kod === bo.kod,
  `online: push till Anna, inte till Cia som är inne («${pushar[0]?.body}»)`);
tid += 60e3; await post('/van/lage', som(bo));
check(pushar.length === 1, 'nästa lage inom 20 min: ingen push');
const tillAnna = () => pushar.filter((p) => p.token === tok('a')).length;
tid += BORTA_MS + 60e3; await post('/van/lage', som(bo));
check(tillAnna() === 1 && pushar.length === 2 && pushar[1].token === tok('c'), 'borta 21 min: push till Cia (nu ute), inte till Anna som fick en för < 3 h sedan');
tid += ONLINE_MS; await post('/van/lage', som(bo));
check(tillAnna() === 2, 'borta igen efter 3 h: push till Anna igen');
// objektet somnar (minnet töms), Bo fortsätter fråga var 60 s: «senast inne» i lagringen hindrar en falsk push
const logik2 = new VanLogik(lager, logik.env, () => tid, skicka), antal = pushar.length;
tid += 60e3;
const r2 = await logik2.svara(new Request('https://x/van/lage', { method: 'POST', body: JSON.stringify(som(bo)) }));
check((await r2.json()).ok && pushar.length === antal, 'efter omstart av objektet: ingen falsk online-push');
// engelska till Bo
tid += 3600e3; pushar.length = 0;
await post('/van/lage', som(anna));
check(pushar.some((p) => p.token === tok('b') && p.body === 'Anna is online in Pixel Pizza'), 'online-push på engelska till Bo');
// död pushkod tas bort
const fia = await spelare('Fia', 'sv');
await post('/van/token', som(fia, { token: 'dead' + 'd'.repeat(60) }));
await post('/van/lagg', som(fia, { van: anna.kod }));
tid += 3600e3; await post('/van/lage', som(anna));
check((await lager.get('s:' + fia.kod)).tok === null, 'död pushkod tas bort');

// ---------- rummets behörighet (Vanner-sidan)
const beh = (s, vard, h) => logik.rumBehorig({ kod: s.kod, hemlig: h || s.hemlig, vard, ip: '5.6.7.8' });
check((await beh(anna, anna.kod)).vard === true, 'rum: värden själv släpps in som värd');
const bb = await beh(bo, anna.kod);
check(bb.ok && bb.vard === false && bb.namn === 'Bo', 'rum: vän släpps in som besökare');
check((await beh(okand, anna.kod)).status === 403, 'rum: främling → 403');
check((await beh(bo, anna.kod, hem())).status === 403, 'rum: fel hemlighet → 403');
check((await beh(cia, anna.kod)).status === 403, 'rum: bara förfrågan (inte vän) → 403');

// ---------- ta, glom
await post('/van/ta', som(anna, { van: bo.kod }));
check((await post('/van/lage', som(bo))).vanner.every((v) => v.kod !== anna.kod) && (await beh(bo, anna.kod)).status === 403, 'ta: borta åt båda hållen, rummet stängt för Bo');
await post('/van/fraga', som(dan, { van: anna.kod }));
check((await post('/van/glom', som(dan))).ok && !(await lager.get('s:' + dan.kod)), 'glom: posten borta');
l = await post('/van/lage', som(anna));
check(l.fragor.every((f) => f.kod !== dan.kod) && (await post('/van/lage', som(cia))).vanner.every((v) => v.kod !== dan.kod), 'glom: borta ur vänlistor och förfrågningar');
check((await post('/van/lage', som(dan))).status === 403, 'glom: koden fungerar inte längre');

// ---------- rummet (låtsade WebSockets)
class FejkWs {
  constructor() { this.ut = []; this.att = null; this.stangd = null; }
  send(s) { if (this.stangd) throw new Error('stängd'); this.ut.push(JSON.parse(s)); }
  close(kod, varfor) { this.stangd = { kod, varfor }; }
  serializeAttachment(a) { this.att = structuredClone(a); }
  deserializeAttachment() { return structuredClone(this.att); }
  sista() { return this.ut[this.ut.length - 1]; }
}
globalThis.WebSocketPair = class { constructor() { this[0] = new FejkWs(); this[1] = new FejkWs(); } };
const socklar = [];
const state = { acceptWebSocket: (w) => socklar.push(w), getWebSockets: () => socklar.filter((w) => !w.stangd) };
const rum = new Rum(state);
rum.uppkopplad = () => ({ status: 101 });
const VK = 'AAAAAAAA', ga = async (kod, namn, vard) => {
  const res = await rum.fetch(new Request(`https://rum/in?kod=${kod}&namn=${namn}&vardkod=${VK}${vard ? '&vard=1' : ''}`));
  return { status: res.status, ws: socklar[socklar.length - 1], text: res.status === 101 ? '' : await res.text() };
};
let b1 = await ga('BBBBBBBB', 'Bo', false);
check(b1.status === 409 && b1.text.trim() === 'stangt', 'rum: besökare utan värd → 409 stangt');
const v = await ga(VK, 'Anna', true);
check(v.status === 101 && v.ws.sista().t === 'hej' && v.ws.sista().vard === VK, 'rum: värden kommer in och får hej');
b1 = await ga('BBBBBBBB', 'Bo', false);
check(b1.status === 101 && v.ws.sista().t === 'in' && v.ws.sista().kod === 'BBBBBBBB' && v.ws.sista().namn === 'Bo', 'rum: besökare in, värden får {t:in}');
check(b1.ws.sista().alla.length === 2, 'rum: besökaren får hej med alla');
const b2 = (await ga('CCCCCCCC', 'Cia', false)).ws;
rum.webSocketMessage(v.ws, '{"x":1}');
check(b1.ws.sista().x === 1 && b2.sista().x === 1, 'rum: värd → alla besökare oförändrat');
const fore = v.ws.ut.length;
rum.webSocketMessage(b1.ws, '{"y":2,"fran":"FEJK"}');
check(v.ws.ut.length === fore + 1 && v.ws.sista().y === 2 && v.ws.sista().fran === 'BBBBBBBB' && b2.sista().x === 1, 'rum: besökare → bara värden, med fran');
rum.webSocketMessage(b1.ws, '{"z":"' + 'a'.repeat(MAXLANGD) + '"}');
rum.webSocketMessage(b1.ws, 'inte json');
check(v.ws.ut.length === fore + 1, 'rum: för stort och icke-JSON släpps');
await ga('DDDDDDDD', 'D', false); await ga('EEEEEEEE', 'E', false);
const full = await ga('FFFFFFFF', 'F', false);
check(full.status === 409 && full.text.trim() === 'full', `rum: högst ${MAX_BESOK} besökare → 409 full`);
const b1ny = await ga('BBBBBBBB', 'Bo', false);
check(b1ny.status === 101 && b1.ws.stangd?.kod === 4000, 'rum: samma kod igen ersätter den gamla anslutningen');
rum.webSocketClose(b2, 1000);
check(v.ws.sista().t === 'ut' && v.ws.sista().kod === 'CCCCCCCC', 'rum: besökare går → {t:ut}');
rum.webSocketClose(v.ws, 1000);
check(b1ny.ws.ut.some((m) => m.t === 'stangt') && b1ny.ws.stangd?.kod === 1000, 'rum: värden går → besökarna får stangt och kopplas ner');
check(state.getWebSockets().length === 0, 'rum: tomt efteråt');

console.log(fel ? `VÄNTEST UNDERKÄNT (${fel})` : 'VÄNTEST GODKÄNT');
process.exit(fel ? 1 : 0);

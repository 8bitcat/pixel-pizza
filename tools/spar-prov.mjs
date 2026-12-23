// Sparfilsprovet (0.10.0): gamla sparfiler laddas utan att något går förlorat, och den som är utan pengar och råvaror kommer loss.
//   node tools/spar-prov.mjs
globalThis.localStorage = { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); }, removeItem(k) { delete this.d[k]; } };
globalThis.window = globalThis; const S = await import('../js/state.js'), D = await import('../js/data.js'), G = await import('../js/daily.js');
let fel = 0; const ok = (v, n) => { console.log((v ? '✓ ' : '✗ ') + n); if (!v) fel++; };
const gammal = (o) => { const s = JSON.parse(JSON.stringify(S.newGame())); delete s.utr; delete s.skuld; return Object.assign(s, o); };
const anst = (role, wage) => ({ id: role, role, nameIx: 1, lookSeed: 1, speed: 3, friendly: 3, wage, hiredDay: 3 });
const FALL = {
  'ny, dag 2': { day: 2, cash: 540, happyTotal: 8, phase: 'evening' },
  'Kvarteret med servitör och köpta platser': { day: 19, stage: 2, cash: 4100, happyTotal: 260, extraSlots: 3, inred: ['bord', 'skylt'], staff: [anst('servitor', 180)], gift: { last: '2026-12-10', n: 4 } },
  'Trattorian klar med allt': { day: 95, stage: 3, cash: 21000, happyTotal: 1800, extraSlots: 5, inred: ['vaxter', 'lampor', 'bord', 'skylt'], staff: [anst('servitor', 175), anst('kassor', 200), anst('bagare', 220)], recept: { t: {}, h: ['marinara', 'stagioni'] } },
  'Trattorian på minus': { day: 60, stage: 3, cash: -12370, happyTotal: 700, staff: [anst('servitor', 175), anst('kassor', 200), anst('bagare', 220)], stock: { deg: 0, tomat: 0, mozzarella: 0 } },
  'mycket gammal (utan v och fält)': { v: undefined, extraSlots: undefined, guide: undefined, staff: [], happyTotal: 60, cash: 1200, day: 9 },
};
for (const [n, o] of Object.entries(FALL)) {
  const f = gammal(o), fore = JSON.parse(JSON.stringify(f)); localStorage.setItem(S.SAVE_KEY, JSON.stringify(f)); const s = S.load();
  const samma = ['day', 'stage', 'happyTotal', 'extraSlots', 'inred', 'recept', 'menu', 'gift'].every((k) => fore[k] === undefined || JSON.stringify(s[k]) === JSON.stringify(fore[k]));
  ok(samma && s.cash === Math.max(0, fore.cash) && s.staff.length === fore.staff.length && s.staff.every((e, i) => e.wage <= fore.staff[i].wage), `${n}: allt kvar (kassa ${fore.cash} → ${s.cash}, löner ${fore.staff.map((e) => e.wage)} → ${s.staff.map((e) => e.wage)})`);
  ok(S.menuSlots(s) >= Math.min(12, S.stageOf(s).menuSlots + (fore.extraSlots || 0)), `${n}: menyplatserna kvar (${S.menuSlots(s)})`);
  ok(s.extraSlots >= 9 || S.slotPrice(s) <= (s.extraSlots < 2 ? 2500 : 5000), `${n}: nästa menyplats kostar inte mer än förut (${S.slotPrice(s)})`);
  S.save(s); const igen = S.load(); ok(JSON.stringify(igen) === JSON.stringify(s), `${n}: lönerna sänks bara en gång`);
}
// fast på noll: 25 dagar där bara det som finns i lagret kan säljas (20 gäster kommer, menypris + 10 % dricks)
{ const s = S.migrate(gammal(FALL['Trattorian på minus'])); let krita = 0, lagst = 1e9;
  for (let i = 0; i < 25; i++) { if (S.paKrita(s)) krita++; const st = { ...s.stock }; let r = 0, u = 0, g = 0;
    for (let k = 0; k < 18; k++) { const kan = s.menu.filter((p) => S.canBake(st, p)), m = kan[k % kan.length]; if (!m) break; for (const id of ['deg', m.sauce, m.cheese, ...m.tops]) if (id) st[id]--; r += S.notan(s, m.price); u += D.costOf(m); g++; }
    S.endDay(s, { guests: g, happy: g, left: 0, revenue: r, tips: Math.round(r * 0.1), used: u, stock: st }); lagst = Math.min(lagst, s.cash); S.restockAll(s, 20); if (process.argv.includes('--rad')) console.log(i, g, s.last.profit, s.cash, s.skuld); }
  ok(lagst >= 0 && s.cash > 0 && s.last.guests >= 15 && !s.skuld, `utan pengar och råvaror: loss efter ${krita} dagar på krita (kassa ${s.cash}, skuld ${s.skuld}, vinst ${s.last.profit})`);
}
// gåvan: en missad vecka nollar inte sviten
{ const s = S.newGame(); s.day = 5; s.gift = { last: '2026-12-01', n: 4 }; window.__ppToday = '2026-12-09'; ok(G.giftState(s).ready && G.giftState(s).n === 5, 'gåvan fortsätter på dag 5 efter en missad vecka'); }
// utrustningen: allt går att öppna och bygga ut, och priset sjunker aldrig
{ const s = S.newGame(); s.stage = 3; s.happyTotal = 1e4; s.cash = 1e9; s.staff = [anst('servitor', 1), anst('kassor', 1), anst('bagare', 1)]; let n = 0, stiger = true; for (const u of D.UTR) for (let i = 0, p = 0; i < 20; i++) { const q = S.utrPris(s, u); if (!S.kopUtr(s, u.id)) break; if (q < p) stiger = false; p = q; n++; } ok(n === S.UTR_ALLA && stiger && !S.utrForslag(s), `utrustningen: ${n} steg för ${1e9 - s.cash} kr`); }
console.log(fel ? `SPAR-PROV: ${fel} fel` : 'SPAR-PROV OK'); process.exit(fel ? 1 : 0);

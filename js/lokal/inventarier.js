// INVENTARIERNA: arbetsbänken med facken, borden, stolarna, gatuskylten och växterna. Måtten står i room.js.
import { Pix, SMALL, text, textW } from '../core/floor-pix.js';
import { TOPS, TOP_IX } from '../pizza-art.js';
import { F, LINJE, mix, mul, sak, platta, ror, klot, lov, mjuk } from '../rita.js';
import { FW, FH, ISL, WS, BINS, BENCH_FIELDS, SIGN, signLines, signW } from '../room.js';

const skugga = (P, cx, y, r) => { P.hl(cx - r + 1, y - 1, r * 2 - 1, LINJE, 0.2); P.hl(cx - r, y, r * 2 + 1, LINJE, 0.26); P.hl(cx - r + 2, y + 1, r * 2 - 3, LINJE, 0.2); };

// ---------- bänken ----------
// ett stålkantin med innehåll: rita(Q) fyller 0..w-1 × 0..7
function kantin(P, cx, w, fyll) {
  const x = cx - (w >> 1);
  P.darken(x, 121, w + 2, 1, 0.78);
  sak(P, x - 1, 109, w + 2, 12, (Q) => {
    platta(Q, 0, 0, w + 2, 12, F.stal, 1); Q.hl(1, 1, w, F.stal[3]);
    for (let j = 0; j < 7; j++) for (let i = 0; i < w; i++) { let c = fyll(i, j); if (j === 0) c = mul(c, 0.72); else if (i === w - 1 || j === 6) c = mul(c, 0.86); Q.px(1 + i, 2 + j, c); }
    Q.hl(1, 9, w, F.stal[0]); Q.hl(1, 10, w, F.stal[2]);
  });
}
const SAS = { tomat: F.tomat, vit: [0xffffff, 0xfaf0dc, 0xe6d4b4, 0xc8b08a, 0x9a8260], bbq: [0xd8764c, 0xa04428, 0x7a2e1e, 0x561e18, 0x3a1412] };
// såsen står i en låg rostfri gryta med slev
function gryta(P, cx, id) {
  const r = SAS[id];
  P.darken(cx - 4, 121, 11, 1, 0.78);
  sak(P, cx - 5, 109, 11, 12, (Q) => {
    ror(Q, 0, 3, 11, 9, F.stal); Q.px(0, 11, F.stal[3]); Q.px(10, 11, F.stal[4]);
    Q.hl(0, 9, 11, F.stal[2]); Q.hl(1, 7, 3, r[1]); Q.hl(1, 8, 2, r[2]);                 // en rand som runnit över kanten
    for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) {
      const q = ((x + 0.5 - 5.5) / 5.5) ** 2 + ((y + 0.5 - 3.5) / 3.5) ** 2;
      if (q > 1) continue;
      const i = ((x + 0.5 - 5.5) / 4.5) ** 2 + ((y + 0.5 - 3.8) / 2.6) ** 2;
      Q.px(x, y, i > 1 ? (y < 4 ? F.stal[0] : F.stal[1]) : y < 2 ? r[3] : i < 0.3 && x < 6 ? r[0] : x + y > 9 ? r[2] : r[1]);
    }
    Q.line(6, 4, 9, 0, F.ek[2]); Q.px(5, 4, F.ek[1]); Q.px(8, 0, F.ek[0]);
  });
}
// riven ost: korta strimlor i ett fast flätmönster
const riven = (c) => (x, y) => { const s = (x + y * 3) % 7, u = (x * 2 + y) % 5; return s === 0 ? c[3] : u < 2 ? c[0] : s < 4 ? c[1] : c[2]; };
const hog = (id) => {
  const tp = TOPS[TOP_IX[id]], pat = tp.big, pw = pat[0].length, ph = pat.length;
  return (x, y) => {
    const rad = Math.floor(y / ph), ox = (x + (rad & 1 ? 2 : 0)) % (pw + 1), ch = ox < pw ? pat[y % ph][ox] : '.';
    return ch !== '.' ? tp.pal[ch] : mix(tp.bin, tp.pal.c, 0.45);
  };
};
export function paintBench(stage) {
  const P = new Pix(FW, FH), { x0, x1, top, front, base } = ISL, W = x1 - x0, n = Math.min(3, stage);
  // skivan: 1 sliten lönn, 2 ljus ek, 3 grå marmor med mässingskant
  for (let y = top; y < front; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (n === 3) {
      const u = Math.abs((x * 0.35 + y * 1.4 + mjuk(x, y, 9, 14) * 16) % 23 - 11.5);
      c = u < 0.5 ? 0xd2c8c0 : u < 1.1 ? 0xe4dcd4 : 0xf4eee6;
      if (y === front - 1) c = F.massing[1]; else if (y === front - 2) c = 0xdcd2c8;
    } else {
      const rad = (y - top) >> 2, r = n === 1 ? [0xe2c496, 0xd2b080, 0xbc9868] : [0xf2d29a, 0xe6bf80, 0xcfa362], fog = (x + rad * 41) % 61;
      c = (y - top) % 4 === 3 || fog === 0 ? r[2] : (y - top) % 4 === 0 ? r[0] : (x + rad * 41) % 122 < 61 ? r[1] : mix(r[1], r[0], 0.5);
      if (y === front - 1) c = n === 1 ? 0xf0dcb4 : 0xffe8bc; else if (y === front - 2) c = r[2];
      if (n === 1 && ((x === 60 && y > 112) || (Math.abs(x - 158) < 3 && y === 119) || (x > 132 && x < 137 && y === 122 - (x & 1)))) c = 0x9a7c58;   // några knivhack
    }
    P.px(x, y, c);
  }
  P.hl(x0, top, W, n === 3 ? 0xffffff : n === 1 ? 0xf0d8ac : 0xffe4b0);
  P.hl(x0, top - 1, W, 0x5e3a2a);
  // mjölat bakbord: en ljus platta med ojämn kant och en liten mjölhög
  for (let y = top + 1; y < front - 2; y++) for (let x = WS.x - 26; x < WS.x + 26; x++) {
    const d = Math.hypot((x + 0.5 - WS.x) / 23, (y + 0.5 - WS.y) / 7) + (mjuk(x, y, 4, 4) - 0.5) * 0.34;
    if (d < 0.78) P.px(x, y, 0xfdf6e6, 0.78); else if (d < 1) P.px(x, y, 0xfdf6e6, 0.36);
  }
  P.hl(WS.x + 17, WS.y + 6, 6, 0xe6dcc8); P.hl(WS.x + 18, WS.y + 5, 5, 0xffffff); P.hl(WS.x + 19, WS.y + 4, 2, 0xffffff);
  // fronten: 1 rostfria luckor, 2 gröna trädörrar, 3 valnöt med mässing
  const r = n === 1 ? F.stal : n === 2 ? F.basil : F.valnot, k = n === 1 ? 1 : 0;
  P.rect(x0, front, W, base - front, r[2]); P.hl(x0, front, W, mul(r[4], 0.8)); P.hl(x0, front + 1, W, r[3]);
  for (let i = 0; i * 27 + 1 < W; i++) {
    const a = x0 + 1 + i * 27, w = Math.min(26, x1 - 1 - a);
    if (w < 8) { P.rect(a, front + 2, w, base - front - 4, r[3]); break; }
    platta(P, a, front + 2, w, 11, [r[1 - k], r[2 - k], r[3 - k], r[4 - k]], 1);
    P.hl(a + 3, front + 5, w - 6, r[3 - k]); P.vl(a + 3, front + 5, 6, r[3 - k]); P.hl(a + 4, front + 10, w - 7, r[1 - k]); P.vl(a + w - 4, front + 6, 5, r[1 - k]);
    const m = n === 1 ? F.stal : F.massing; P.hl(a + (w >> 1) - 3, front + 3, 7, m[0]); P.hl(a + (w >> 1) - 3, front + 4, 7, m[3]);
    P.vl(a + w, front + 2, 11, r[4]);
  }
  P.hl(x0, base - 3, W, r[4]); P.rect(x0, base - 2, W, 2, 0x33201e);
  P.vl(x0, top, base - top, mul(r[4], 0.8)); P.vl(x1 - 1, top, base - top, mul(r[4], 0.8));
  // handduken som hänger framför bakplatsen
  sak(P, 149, front, 11, 11, (Q) => {
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) { if (y === 10 && x % 2) continue; const a = (x >> 1) & 1, b = (y >> 1) & 1; let c = n === 1 ? (y === 7 || y === 8 ? F.majblå[1] : F.gradde[1]) : a && b ? F.tomat[2] : a || b ? 0xf0a090 : F.gradde[0]; if (x > 8) c = mul(c, 0.86); if (y === 0) c = mix(c, 0xffffff, 0.4); Q.px(x, y, c); }
  });
  // jäslådan: sex degbollar på mjöl
  P.darken(23, 122, 32, 1, 0.74);
  sak(P, 22, 109, 31, 12, (Q) => {
    platta(Q, 0, 0, 31, 12, F.ek, 1); Q.rect(2, 2, 27, 8, 0xe8d8b8); Q.hl(2, 2, 27, 0xb89c74); Q.vl(2, 2, 8, 0xcab48c);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const bx = 7 + i * 9 - (j ? 0 : 1), by = 4 + j * 4; Q.hl(bx - 2, by + 2, 6, 0xc4a87e); klot(Q, bx, by, 3.6, 2.4, [0xffffff, 0xfff4de, 0xf4e2c0, 0xdcc298, 0xb89c74]); }
  });
  for (const id of ['tomat', 'vit', 'bbq']) { const b = BINS.find((q) => q.id === id); if (!b.tom) gryta(P, b.x, id); }
  const ost = { mozzarella: [0xffffff, 0xfdf4de, 0xf2e2bc, 0xd8c294], cheddar: [0xffe89a, 0xfccc58, 0xf0aa38, 0xcc8026] };
  for (const id in ost) { const b = BINS.find((q) => q.id === id); if (!b.tom) kantin(P, b.x, 11, riven(ost[id])); }
  for (const b of BINS) if (TOP_IX[b.id] !== undefined && !b.tom) kantin(P, b.x, 9, hog(b.id));
  // tomma fack: diskade bleck på högkant under ett grått lock
  for (const f of BENCH_FIELDS) sak(P, f.x0 + 1, 110, f.x1 - f.x0 - 2, 11, (Q) => { const w = f.x1 - f.x0 - 2; platta(Q, 0, 0, w, 11, [0xd0c8bc, 0xb4aca0, 0x9a9288, 0x787068, 0x5c5450], 1); Q.box(1, 1, w - 2, 9, 0xa49c90); });
  return P.flush();
}

// ---------- bord och stolar ----------
export function paintTable(stage) {
  const P = new Pix(28, 22), n = Math.min(3, stage);
  if (n === 1) {
    // laminatbord med kromkant och pelarfot
    sak(P, 1, 2, 25, 19, (Q) => { ror(Q, 11, 8, 3, 9, F.stal); Q.rect(5, 17, 15, 2, F.stal[2]); Q.hl(5, 17, 15, F.stal[0]); Q.rect(0, 0, 25, 8, F.mynta[1]); Q.hl(0, 0, 25, F.mynta[0]); Q.hl(2, 2, 9, F.mynta[0]); Q.vl(24, 0, 7, F.mynta[2]); Q.hl(0, 6, 25, F.stal[0]); Q.hl(0, 7, 25, F.stal[2]); });
    return P.flush();
  }
  const [a, b, c] = n === 2 ? [F.tomat[2], 0xf2a090, F.gradde[0]] : [F.basil[2], 0xb4cc94, F.gradde[0]];
  sak(P, 1, 2, 25, 19, (Q) => {
    for (const lx of [2, 20]) { ror(Q, lx, 11, 3, 8, F.valnot); }
    for (let y = 0; y < 13; y++) for (let x = 0; x < 25; x++) {
      if (y === 12 && x % 4 > 1) continue;                 // uddkanten
      const topp = y < 7, i = ((x + 1) >> 2) & 1, j = (topp ? y >> 1 : (y - 7) >> 1) & 1;
      let k = i && j ? a : i || j ? b : c;
      if (!topp) k = mul(k, y === 7 ? 0.94 : 0.84); else if (y === 0) k = mix(k, 0xffffff, 0.45);
      if (x === 24) k = mul(k, 0.86);
      Q.px(x, y, k);
    }
  });
  return P.flush();
}
export function paintChair(stage) {
  const P = new Pix(16, 26), n = Math.min(3, stage);
  sak(P, 1, 1, 14, 24, (Q) => {
    if (n === 1) {        // blå plaststol på kromben
      for (const lx of [0, 12]) ror(Q, lx, 10, 2, 14, F.stal);
      Q.rect(1, 0, 12, 10, F.majblå[1]); Q.rect(0, 1, 14, 8, F.majblå[1]); Q.hl(1, 0, 12, F.majblå[0]); Q.vl(0, 1, 8, F.majblå[0]); Q.vl(13, 1, 8, F.majblå[2]); Q.hl(1, 9, 12, F.majblå[2]); Q.hl(4, 3, 6, F.majblå[3]);
      Q.rect(0, 13, 14, 4, F.majblå[1]); Q.hl(0, 13, 14, F.majblå[0]); Q.hl(0, 16, 14, F.majblå[3]);
    } else {              // trästol med spjälor; Trattorian har klädd sits
      const r = n === 2 ? F.ek : F.valnot;
      for (const lx of [0, 12]) { Q.vl(lx, 1, 23, r[1]); Q.vl(lx + 1, 1, 23, r[3]); }
      Q.rect(1, 0, 12, 3, r[1]); Q.hl(1, 0, 12, r[0]); Q.hl(2, 2, 10, r[3]); Q.hl(2, 7, 10, r[1]); Q.hl(2, 8, 10, r[3]);
      for (const sx of [4, 7, 9]) { Q.vl(sx, 3, 4, r[2]); }
      const s = n === 2 ? [0xf8dc98, 0xe8c070, 0xc89c50, 0xa07838] : F.tomat;
      Q.rect(0, 13, 14, 4, s[1]); Q.hl(0, 13, 14, s[0]); Q.hl(0, 16, 14, r[3]); if (n === 2) for (let i = 1; i < 14; i += 3) Q.vl(i, 14, 2, s[2]);
      Q.hl(2, 20, 10, r[3]);
    }
  });
  return P.flush();
}

// ---------- nedtill: skylten, moppen, växterna ----------
export function paintDecor(stage) {
  // trottoarprataren TA MED: högerkanten står still vid kön och bredden följer texten på alla språk
  const W = signW(), bx1 = SIGN.x + 10, bx0 = bx1 - W + 1, cx = (bx0 + bx1) >> 1, ox = bx0 - 4;
  const S = new Pix(W + 8, 22, ox, SIGN.y - 20), rader = signLines();
  skugga(S, cx, SIGN.y, (W >> 1) + 2);
  sak(S, bx0, SIGN.y - 18, W, 18, (Q) => {
    for (const lx of [1, W - 3]) { Q.vl(lx, 14, 4, F.ek[2]); Q.vl(lx + 1, 14, 4, F.ek[3]); }
    platta(Q, 0, 0, W, 15, F.ek, 1); Q.rect(1, 1, W - 2, 13, 0x203832); Q.hl(1, 1, W - 2, 0x142420);
  });
  if (rader.length === 1) text(S, SMALL, rader[0], cx - (textW(SMALL, rader[0]) >> 1), SIGN.y - 13, 0xffd85c);
  else { text(S, SMALL, rader[0], cx - (textW(SMALL, rader[0]) >> 1), SIGN.y - 16, 0xfff8ea); text(S, SMALL, rader[1], cx - (textW(SMALL, rader[1]) >> 1), SIGN.y - 10, 0xffd85c); }
  const ut = { sign: S.flush(), signAt: [ox, SIGN.y - 20], extra: [] };
  if (stage < 2) {
    // skurhinken med mopp
    const B = new Pix(20, 34, 186, 175);
    skugga(B, 196, 206, 8);
    sak(B, 189, 177, 15, 29, (Q) => {
      Q.line(8, 20, 12, 0, F.ek[1]); Q.line(9, 20, 13, 0, F.ek[3]);
      for (let i = 0; i < 9; i++) Q.vl(3 + i, 16 + (i % 3 === 1 ? 0 : 1), 5, i % 3 === 2 ? F.gradde[3] : F.gradde[i % 3]);
      ror(Q, 1, 20, 13, 9, [0xffee90, 0xf8d040, 0xdca824, 0xac7a1c]); Q.rect(0, 19, 15, 2, 0xf8d040); Q.hl(0, 19, 15, 0xfff4b0); Q.hl(1, 21, 13, 0xac7a1c); Q.hl(2, 28, 11, 0xac7a1c);
      Q.rect(4, 23, 5, 3, F.gradde[0]); Q.hl(5, 24, 3, F.majblå[1]);
    });
    ut.extra.push({ img: B.flush(), at: [186, 175], fy: 207 });
  } else if (stage === 2) {
    // citronträdet i lerkruka
    const T = new Pix(28, 40, 186, 168);
    skugga(T, 200, 206, 8);
    sak(T, 188, 169, 24, 37, (Q) => {
      ror(Q, 11, 16, 2, 14, F.valnot);
      lov(Q, [[12, 7, 7, 6.5], [5.5, 12, 5.5, 5], [18, 12, 5.5, 5], [12, 15, 7, 4.5]]);
      for (const [x, y] of [[7, 5], [14, 8], [3, 12], [10, 13], [19, 11], [16, 16]]) { Q.rect(x, y, 3, 3, F.massing[1]); Q.px(x, y, 0xfffac0); Q.px(x + 2, y + 2, F.massing[2]); }
      for (let y = 0; y < 8; y++) ror(Q, 6 + (y >> 2), 29 + y, 13 - (y >> 2) * 2, 1, F.tegel); Q.rect(5, 27, 15, 3, F.tegel[1]); Q.hl(5, 27, 15, F.tegel[0]); Q.hl(5, 29, 15, F.tegel[3]);
    });
    ut.extra.push({ img: T.flush(), at: [186, 168], fy: 207 });
  }
  if (stage >= 3) {
    // vimpelraden i rött, vitt och grönt från väggen till pelaren
    const G = new Pix(FW, 16, 0, 20), hang = (x) => 22 + Math.round(Math.sin((((x % 46) + 46) % 46) / 46 * Math.PI) * 3);
    for (let x = 0; x < 276; x++) G.px(x, hang(x), F.valnot[3]);
    for (let i = 0; i * 9 + 4 < 270; i++) { const x = i * 9 + 3, y = hang(x + 3) + 1, r = [F.basil, F.gradde, F.tomat][i % 3]; for (let j = 0; j < 5; j++) { const s = (j + 1) >> 1; G.hl(x + s, y + j, 7 - s * 2, j === 0 ? r[0] : r[i % 3 === 1 ? 1 : 2]); G.px(x + 6 - s, y + j, r[3]); } }
    ut.extra.push({ img: G.flush(), at: [0, 20], fy: 0 });
  }
  return ut;
}

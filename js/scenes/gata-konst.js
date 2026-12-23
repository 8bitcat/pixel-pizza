// GATANS MÅLNING: husraden i skymningen, trottoaren, bilarna, möblerna och inredningen. Måtten kommer från gata.js,
// som också sköter livet på gatan. Allt fast målas en gång och cachas.
import { Pix } from '../core/floor-pix.js';
import { cached, pizzaSprite } from '../pizza-art.js';
import { F, LINJE, mix, mul, hash, sak, platta, ror, klot, karta, lov } from '../rita.js';
import { ROOF0, CORN, BAND, WALL, CURB, ROAD0, ROAD1, HATCH, POLE, LAMP } from './gata.js';

const W = 384, H = 216;
// husen från vänster: färgramp, takets sort och höjd
const HUS = [
  { x0: 0, x1: 96, r: [0xf8d088, 0xe8b464, 0xcc9450, 0xa87040], tak: 'panna', t: 13 },
  { x0: 96, x1: 150, r: [0xa8d4b4, 0x84b89c, 0x649a84, 0x48786c], tak: 'skiffer', t: 18 },
  { x0: 150, x1: 236, r: [0xe08c60, 0xc4643e, 0xa24a34, 0x7a342c], tak: 'platt', t: 15 },
  { x0: 236, x1: 320, r: [0xa8bce4, 0x869ccc, 0x687cb0, 0x4c5e8e], tak: 'plat', t: 11 },
  { x0: 320, x1: 384, r: [0xf0b0a4, 0xd89088, 0xb87070, 0x945258], tak: 'panna', t: 16 },
];
const T = F.tomat, G = F.gradde, M = F.massing, B = F.basil, N = F.natt, J = [0x8a8696, 0x5c5a6e, 0x42405a, 0x2e2c44, 0x211e34];   // J = gjutjärn
const ring = (P, cx, cy, rx, ry, c, a) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (y >= WALL && ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, c, a); };

function himmel(P) {
  // skymningen i fem band, tätare mot taken, med några moln och stjärnor
  const S = [0x2c2a5c, 0x43366e, 0x66457c, 0x96587e, 0xcc7a74];
  for (let y = 0; y < CORN; y++) P.hl(0, y, W, S[Math.min(4, Math.floor(y / 5.4))]);
  for (const [x, y, l] of [[70, 9, 26], [84, 7, 12], [286, 6, 30], [296, 4, 14], [326, 14, 24]]) { P.hl(x, y, l, 0xb87088); P.hl(x + 3, y + 1, l - 8, 0x96587e); }
  for (const [x, y] of [[8, 3], [31, 7], [64, 2], [88, 4], [300, 1], [318, 9], [344, 3], [371, 6], [355, 12]]) P.px(x, y, 0xfff0d0);
}
function tak(P, h) {
  const { x0, x1, tak: sort, t } = h;
  for (let y = t; y < CORN; y++) for (let x = x0; x < x1; x++) {
    const v = y - t; let c;
    if (sort === 'panna') { const rad = Math.floor(v / 5), lx = (x + (rad & 1 ? 3 : 0)) % 6, ly = v % 5; c = ly === 4 ? 0x5e2a30 : lx === 5 ? 0x7a363a : lx < 2 && ly < 3 ? 0xc46a50 : 0xa85044; }
    else if (sort === 'skiffer') { const rad = Math.floor(v / 4), lx = (x + (rad & 1 ? 4 : 0)) % 8, ly = v % 4; c = ly === 3 || lx === 7 ? 0x3c3e58 : ly === 0 ? 0x7a80a0 : 0x5e6484; }
    else if (sort === 'plat') { const lx = (x - x0) % 10; c = lx === 0 ? 0xa8b4c8 : lx === 1 ? 0x56607c : 0x7a869e; }
    else c = v < 2 ? 0x8a6a68 : (v % 9 === 8) ? 0x4e3e50 : 0x5e4c5c;
    if (v === 0) c = mix(c, 0xffe0c0, 0.4);
    P.px(x, y, c);
  }
  P.vl(x1 - 1, t, CORN - t, 0x3a2838);
}
// ett fönster 14 × 20: karm, spröjs, bräda, och ett eget litet liv bakom rutan
function fonster(P, x, y, nr, h) {
  const tant = [1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1][nr % 14], liv = nr % 7;
  P.darken(x - 2, y + 22, 18, 2, 0.8);
  sak(P, x - 2, y - 2, 18, 24, (Q) => {
    Q.rect(0, 0, 18, 22, G[1]); Q.hl(0, 0, 18, G[0]); Q.vl(17, 1, 21, G[3]);
    const r = tant ? [0xfff2b0, 0xffd878, 0xf4b050] : [0x7c8cc0, 0x4c5a90, 0x36406e];
    for (let j = 0; j < 18; j++) for (let i = 0; i < 14; i++) Q.px(2 + i, 2 + j, tant ? (j < 7 ? r[0] : j < 13 ? r[1] : r[2]) : (i + j) % 17 < 3 ? r[0] : j < 9 ? r[1] : r[2]);
    Q.hl(2, 2, 14, tant ? 0xe0a050 : 0x2a3258);
    if (tant && liv === 0) { Q.vl(8, 2, 4, 0x7a4a34); Q.rect(6, 6, 5, 2, T[1]); Q.hl(6, 8, 5, 0xffffff); }                                       // taklampa
    if (tant && liv === 1) { for (const i of [2, 3, 13, 14, 15]) Q.vl(i, 2, 18, i % 2 ? T[2] : T[1]); }                                        // röda gardiner
    if (tant && liv === 4) { for (const i of [2, 3, 4, 14, 15]) Q.vl(i, 2, 18, i % 2 ? G[2] : G[0]); klot(Q, 9, 14, 2.6, 3, [B[0], B[1], B[2], B[3], B[4]]); Q.rect(7, 17, 5, 3, F.tegel[1]); }
    Q.vl(8, 2, 18, G[2]); Q.vl(9, 2, 18, G[3]); Q.hl(2, 10, 14, G[2]);
    if (tant && liv === 5) karta(Q, 5, 13, ['k..k...', 'kkkk..k', 'kgkg..k', 'kkkkk.k', '.kkkkkk', '.kkkkk.', '.kkkkk.'], { k: 0x5a3440, g: 0xfff2b0 });     // katten
    Q.rect(0, 20, 18, 2, F.sten[0]); Q.hl(0, 21, 18, F.sten[2]);
  }, true);
  if (h.r[0] === 0xf8d088 || h.r[0] === 0xf0b0a4) for (const sx of [x - 7, x + 16]) sak(P, sx, y - 1, 4, 21, (Q) => { const s = h.r[0] === 0xf8d088 ? B : F.majblå; Q.rect(0, 0, 4, 21, s[2]); Q.vl(0, 0, 21, s[1]); for (let j = 2; j < 20; j += 2) Q.hl(1, j, 2, s[3]); });   // fönsterluckor
  if (nr % 3 === 1) sak(P, x - 1, y + 17, 16, 5, (Q) => { platta(Q, 0, 2, 16, 3, F.tegel); for (let i = 0; i < 16; i++) Q.px(i, 1 + (i % 2), i % 3 ? B[1] : B[2]); for (let i = 1; i < 16; i += 3) { Q.px(i, 0, [T[1], M[1], 0xf0a0c0][i % 3]); Q.px(i + 1, 1, [T[2], M[2], 0xd87ca8][i % 3]); } });
}
function vagg(P, h) {
  const { x0, x1, r } = h, tegel = x0 === 150;
  for (let y = CORN + 4; y < WALL; y++) for (let x = x0; x < x1; x++) {
    let c = r[1];
    if (tegel) { const rad = Math.floor(y / 5), lx = (x + (rad & 1 ? 5 : 0)) % 10, k = hash(Math.floor((x + (rad & 1 ? 5 : 0)) / 10), rad, 5); c = y % 5 === 4 || lx === 9 ? 0x7c4438 : y % 5 === 0 ? mix(r[1], r[0], 0.6) : k < 0.3 ? mix(r[1], r[2], 0.6) : k > 0.88 ? mix(r[1], r[0], 0.35) : r[1]; }
    else if (x0 === 236 && y % 6 === 5) c = mix(r[1], r[2], 0.55);          // liggande panel
    else if (x0 === 96 && (y < BAND ? 0 : (y - BAND) % 9 === 8)) c = r[2];  // rusticerad bottenvåning
    if (y < CORN + 7) c = mix(c, r[3], 0.4);                                // skuggan under takfoten
    if (x === x0) c = r[0]; else if (x > x1 - 3) c = r[3];
    P.px(x, y, c);
  }
}
function list(P, y, r) { P.hl(0, y, W, r[0]); P.hl(0, y + 1, W, r[1]); P.hl(0, y + 2, W, r[2]); P.hl(0, y + 3, W, LINJE, 0.55); }

export function paintStreet() {
  return cached('gata-bg', () => {
    const P = new Pix(W, H);
    himmel(P);
    for (const h of HUS) tak(P, h);
    for (const [x, y] of [[24, 14], [128, 16], [252, 13], [350, 15]]) sak(P, x, y, 9, 15, (Q) => { platta(Q, 1, 2, 7, 13, F.tegel, 1); for (let j = 5; j < 14; j += 4) Q.hl(2, j, 5, F.tegel[3]); platta(Q, 0, 0, 9, 3, F.sten, 1); });
    list(P, CORN, G);
    HUS.forEach((h) => vagg(P, h));
    let nr = 0;
    for (const h of HUS) { const n = Math.max(1, Math.round((h.x1 - h.x0) / 30)), st = (h.x1 - h.x0) / n; for (let i = 0; i < n; i++) fonster(P, Math.round(h.x0 + st * i + st / 2 - 7), 52, nr++, h); }
    list(P, BAND, F.sten);
    kiosken(P); porten(P); luckan(P); tvatten(P); blomman(P);
    // sockeln
    P.rect(0, WALL - 3, W, 3, 0x5c4a54); P.hl(0, WALL - 3, W, 0x7c6870); P.hl(0, WALL - 1, W, 0x3a2c38);
    marken(P);
    markisen(P);
    return P.flush();
  });
}
function kiosken(P) {
  // blå skylt med vita stjärnor, jalusin nere och en målad pizzabit på plåten
  sak(P, 10, 86, 77, 8, (Q) => { platta(Q, 0, 0, 77, 8, F.majblå, 2); for (let i = 0; i < 8; i++) karta(Q, 5 + i * 9, 2, ['.a.', 'aaa', 'b.b'], { a: i % 2 ? M[1] : G[0], b: i % 2 ? M[2] : G[2] }); });
  sak(P, 12, 95, 73, WALL - 97, (Q) => {
    for (let y = 0; y < 31; y++) Q.hl(0, y, 73, [0xc4c4d0, 0xa8a8b8, 0x9696a8, 0x76768c][y % 4]);
    const pz = (x, y) => { const d = y - 4, bredd = 15 - d * 0.7; return d >= 0 && Math.abs(x - 36) < bredd && d < 22; };
    for (let y = 4; y < 27; y++) for (let x = 18; x < 55; x++) if (pz(x, y)) Q.px(x, y, y < 7 ? 0xc88048 : (y % 4 === 3 ? 0xe0ac50 : 0xf4c868));
    for (const [x, y] of [[29, 10], [39, 9], [35, 16], [42, 14]]) klot(Q, x, y, 2.6, 2.4, T);
    for (const [x, y, c] of [[8, 8, 0xf088b8], [10, 20, 0x78d0e0], [62, 9, 0x78d0e0], [60, 21, 0xf088b8]]) karta(Q, x, y, ['.a.a.', 'aaaaa', '.aaa.', '..a..'], { a: c });
    Q.rect(32, 28, 9, 2, 0x5e5e74);
  });
}
function porten(P) {
  sak(P, 109, 93, 26, 33, (Q) => {
    platta(Q, 0, 0, 26, 33, F.sten, 1); Q.rect(3, 3, 20, 30, B[4]);
    Q.rect(4, 4, 18, 7, 0xffd878); Q.hl(4, 4, 18, 0xfff2b0); Q.vl(10, 4, 7, B[3]); Q.vl(15, 4, 7, B[3]);
    for (const x of [4, 14]) { platta(Q, x, 12, 8, 21, B, 2); Q.box(x + 2, 14, 4, 7, B[3]); Q.box(x + 2, 24, 4, 6, B[3]); Q.px(x + 2, 14, B[1]); }
    Q.rect(12, 21, 1, 3, M[1]); Q.rect(14, 21, 1, 3, M[1]);
  });
  sak(P, 100, 97, 6, 7, (Q) => { platta(Q, 0, 0, 6, 7, F.majblå, 1); karta(Q, 2, 1, ['aa', 'aa', 'aa', 'aa', 'aa'], { a: G[0] }); });
  sak(P, 139, 95, 5, 8, (Q) => { Q.rect(0, 0, 5, 2, J[3]); Q.rect(1, 2, 3, 5, 0xfff2b0); Q.rect(0, 7, 5, 1, J[3]); });
  P.rect(137, 95, 9, 12, 0xffe090, 0.16);
}
function luckan(P) {
  const { x0, x1, y0, y1 } = HATCH, w = x1 - x0, h = y1 - y0;
  sak(P, x0 - 3, y0 - 3, w + 6, h + 5, (Q) => { platta(Q, 0, 0, w + 6, h + 5, F.valnot, 1); });
  // inne: varmt kakel, hyllan med kartonger och ugnen som glöder
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (x - x0) % 6, j = (y - y0) % 5; P.px(x, y, i === 5 || j === 4 ? 0xd8a460 : i === 0 || j === 0 ? 0xfff0c0 : 0xfadc98); }
  P.hl(x0, y0, w, 0xb87c40); P.vl(x0, y0, h, 0xd8a460);
  sak(P, x0 + 2, y0 + 8, 15, 2, (Q) => { Q.hl(0, 0, 15, F.ek[1]); Q.hl(0, 1, 15, F.ek[3]); });
  for (let i = 0; i < 3; i++) sak(P, x0 + 3, y0 + 6 - i * 2, 9, 2, (Q) => { Q.hl(0, 0, 9, F.ek[0]); Q.hl(0, 1, 9, i === 1 ? T[2] : F.ek[2]); });
  sak(P, x1 - 17, y0 + 6, 16, 14, (Q) => { platta(Q, 0, 0, 16, 14, F.mynta, 1); Q.rect(2, 4, 12, 6, 0x401810); Q.hl(3, 5, 10, 0xff8a38); Q.hl(3, 8, 10, 0xffc050); Q.hl(4, 7, 8, 0xe85c28); Q.px(3, 2, T[1]); Q.px(6, 2, M[1]); });
  // dörren: varm ek med ruta och mässing
  sak(P, 212, 92, 20, 34, (Q) => { platta(Q, 0, 0, 20, 34, F.valnot, 2); platta(Q, 2, 2, 16, 32, F.valnot, 1); Q.rect(4, 5, 12, 9, 0xffd878); Q.hl(4, 5, 12, 0xfff2b0); Q.vl(10, 5, 9, F.valnot[3]); Q.box(4, 17, 12, 13, F.valnot[3]); Q.hl(5, 30, 11, F.valnot[0]); Q.rect(15, 21, 2, 3, M[1]); Q.px(15, 21, M[0]); });
}
function tvatten(P) {
  sak(P, 242, 90, 74, 36, (Q) => {
    platta(Q, 0, 0, 74, 36, F.stal, 1); Q.rect(2, 9, 70, 25, 0xd4eaf4); Q.rect(2, 9, 70, 9, 0xecf8fc);
    platta(Q, 0, 0, 74, 9, F.majblå, 2);
    for (let i = 0; i < 5; i++) karta(Q, 9 + i * 12, 2, ['aa.aa', 'aaaaa', '.aaa.', '.aab.', '.aab.'], { a: i % 2 ? 0xf8b0b8 : G[0], b: i % 2 ? T[1] : G[2] });
    for (let m = 0; m < 4; m++) sakIn(Q, 5 + m * 17, 16, m);
    for (const a of [12, 47]) for (let i = 0; i < 14; i++) { const x = a + 14 - i; if (x < 72 && 10 + i < 34) Q.px(x, 10 + i, 0xffffff, 0.55); if (x + 3 < 72) Q.px(x + 3, 10 + i, 0xffffff, 0.3); }
    Q.vl(37, 9, 25, F.stal[2]); Q.vl(36, 9, 25, F.stal[0]);
  });
}
function sakIn(Q, x, y, m) {   // en tvättmaskin
  platta(Q, x, y, 14, 18, F.stal, 0); Q.rect(x + 1, y + 1, 12, 3, F.stal[1]); Q.rect(x + 2, y + 2, 4, 1, F.majblå[1]); Q.px(x + 10, y + 2, T[1]); Q.px(x + 12, y + 2, B[1]);
  klot(Q, x + 7, y + 11, 5.4, 5.4, [F.stal[1], F.stal[2], F.stal[2], F.stal[3], F.stal[3]]); klot(Q, x + 7, y + 11, 3.8, 3.8, F.majblå); Q.hl(x + 4, y + 12, 6, [T[1], M[1], B[1], 0xf0a0c0][m]); Q.hl(x + 5, y + 13, 5, [T[2], M[2], B[2], 0xd87ca8][m]); Q.px(x + 5, y + 9, 0xffffff);
}
function blomman(P) {
  // blomsterhandeln som har stängt: randig kappa, mörkt fönster med hinkar
  sak(P, 332, 94, 45, 32, (Q) => {
    platta(Q, 0, 0, 45, 32, F.valnot, 1); Q.rect(3, 6, 39, 23, N[2]); Q.rect(3, 6, 39, 8, N[1]); for (const a of [8, 26]) for (let i = 0; i < 16; i++) { Q.px(a + 14 - i, 7 + i, N[0]); Q.px(a + 15 - i, 7 + i, N[0]); }
    for (let i = 0; i < 4; i++) { const x = 5 + i * 9, f = [T, M, [0xf8c8dc, 0xf0a0c0, 0xd87ca8, 0xa85884, 0x7a3c60], F.majblå][i]; ror(Q, x + 1, 23, 6, 6, F.stal.map((c) => mul(c, 0.72))); lov(Q, [[x + 4, 20, 4, 3.4]], B.map((c) => mul(c, 0.8))); for (const [a, b] of [[1, 18], [4, 16], [6, 19]]) { Q.rect(x + a, b, 2, 2, mul(f[1], 0.9)); Q.px(x + a, b, f[0]); } }
    for (let i = 0; i < 45; i++) { const s = Math.floor(i / 5) & 1; Q.vl(i, 0, 4, s ? G[1] : [0xd87ca8, 0xd87ca8][0]); Q.px(i, 4, s ? G[3] : 0xa85884); if (i % 5 > 0 && i % 5 < 4) Q.px(i, 5, s ? G[3] : 0xa85884); }
  });
  ror(P, 322, CORN + 4, 3, WALL - CORN - 7, J); for (const y of [60, 100]) P.hl(321, y, 5, J[1]);
}
function marken(P) {
  // trottoaren: ljusa plattor, varmare där lampornas sken faller
  for (let y = WALL; y < CURB; y++) for (let x = 0; x < W; x++) {
    const ix = Math.floor(x / 24), iy = Math.floor((y - WALL) / 11), lx = x % 24, ly = (y - WALL) % 11, k = hash(ix, iy, 41);
    let c = lx === 23 || ly === 10 ? 0x6a6074 : lx === 0 || ly === 0 ? 0xa89ca4 : k < 0.3 ? 0x8c8290 : k > 0.86 ? 0x9c909a : 0x948894;
    P.px(x, y, y < WALL + 3 ? mul(c, 0.66) : y < WALL + 5 ? mul(c, 0.84) : c);
  }
  P.hl(0, CURB, W, 0xd0c4c4); P.hl(0, CURB + 1, W, 0x9a8c98);
  for (let x = 30; x < W; x += 32) P.vl(x, CURB, 2, 0x6a6074);
  for (let y = ROAD0; y < ROAD1; y++) for (let x = 0; x < W; x++) P.px(x, y, y < ROAD0 + 2 ? 0x35304a : y < ROAD0 + 4 ? 0x443e58 : 0x4c4660);
  for (let x = 6; x < W; x += 34) { P.rect(x, 178, 20, 2, 0xf0dca4); P.hl(x, 180, 20, 0x3e3850); }
  for (const [x, y, l] of [[40, 170, 14], [150, 189, 20], [262, 171, 12], [330, 188, 16], [210, 186, 8]]) { P.hl(x, y, l, 0x443e58); P.hl(x + 4, y + 1, l - 5, 0x443e58); }
  sak(P, 90, 184, 13, 5, (Q) => { klot(Q, 6.5, 2.5, 6.5, 2.5, [J[1], J[1], J[1], J[2], J[2]]); for (let i = 2; i < 11; i += 2) Q.vl(i, 1, 3, J[3]); });
  P.hl(0, ROAD1, W, 0x9a8c98); P.hl(0, ROAD1 + 1, W, 0xd0c4c4);
  for (let y = ROAD1 + 2; y < H; y++) for (let x = 0; x < W; x++) { const lx = x % 24, ly = (y - ROAD1 - 2) % 11; P.px(x, y, lx === 23 || ly === 10 ? 0x6a6074 : lx === 0 || ly === 0 ? 0xa89ca4 : hash(Math.floor(x / 24), Math.floor(y / 11), 43) < 0.3 ? 0x8c8290 : 0x948894); }
  // skenet: platta ringar
  for (const [cx, cy, rx, ry, c] of [[182, 134, 50, 13, 0xffb860], [279, 134, 46, 9, 0xd8f0ff], [LAMP.x, LAMP.y - 1, 40, 13, 0xffe49c], [122, 131, 20, 6, 0xffe09c]]) { ring(P, cx, cy, rx, ry, c, 0.16); ring(P, cx, cy, rx * 0.68, ry * 0.66, c, 0.2); ring(P, cx, cy, rx * 0.36, ry * 0.36, c, 0.22); }
}
function markisen(P) {
  P.darken(155, 96, 55, 3, 0.76);
  sak(P, 154, 84, 57, 13, (Q) => {
    for (let x = 0; x < 57; x++) {
      const s = Math.floor(x / 8), r = s & 1 ? G : T, k = x % 8;
      for (let y = 0; y < 9; y++) Q.px(x, y, y === 0 ? mix(r[0], 0xffffff, 0.3) : y < 6 ? (s & 1 ? r[0] : r[1]) : s & 1 ? r[1] : r[2]);
      const l = k === 0 || k === 7 ? 1 : k === 1 || k === 6 ? 2 : 3; for (let y = 9; y < 9 + l; y++) Q.px(x, y, y === 9 ? (s & 1 ? r[2] : r[3]) : s & 1 ? r[1] : r[2]);
    }
  });
}

// ---------- det som står på gatan ----------
export const paintLedge = () => cached('gata-hylla', () => { const P = new Pix(52, 8); P.rect(0, 0, 52, 6, LINJE); P.rect(1, 0, 50, 3, F.ek[1]); P.hl(0, 0, 52, F.ek[0]); P.rect(1, 3, 50, 2, F.ek[3]); P.rect(3, 6, 46, 2, LINJE, 0.35); return P.flush(); });
export const paintTable = () => cached('gata-bord', () => {
  const P = new Pix(30, 18);
  sak(P, 1, 1, 28, 16, (Q) => { ror(Q, 13, 7, 3, 7, J); Q.rect(7, 14, 15, 2, J[2]); Q.hl(7, 14, 15, J[0]); for (let y = 0; y < 8; y++) for (let x = 0; x < 28; x++) { const t = y < 5, i = (x >> 2) & 1, j = (t ? y >> 1 : 0) & 1; if (y === 7 && x % 4 > 1) continue; let c = i && j ? T[2] : i || j ? 0xf2a090 : G[0]; if (!t) c = mul(c, 0.82); Q.px(x, y, c); } });
  return P.flush();
});
export const paintChair = () => cached('gata-stol', () => {
  const P = new Pix(14, 22);
  sak(P, 1, 1, 12, 20, (Q) => { for (const x of [0, 11]) Q.vl(x, 1, 19, B[2]); Q.hl(1, 0, 10, B[0]); Q.hl(0, 1, 12, B[1]); for (const x of [2, 5, 6, 9]) Q.vl(x, 2, 6, B[2]); Q.hl(1, 7, 10, B[3]); Q.rect(0, 11, 12, 3, B[1]); Q.hl(0, 11, 12, B[0]); Q.hl(0, 13, 12, B[3]); });
  return P.flush();
});
export const paintLamp = () => cached('gata-lykta', () => {
  const P = new Pix(18, 100);
  P.hl(3, 98, 14, LINJE, 0.3); P.hl(4, 99, 11, LINJE, 0.3);
  sak(P, 2, 1, 13, 97, (Q) => {
    ror(Q, 5, 14, 3, 79, J); platta(Q, 3, 88, 7, 9, J, 1); platta(Q, 2, 94, 9, 3, J, 1); Q.hl(4, 60, 5, J[0]); Q.hl(4, 24, 5, J[0]);
    Q.px(6, 0, J[1]); Q.rect(4, 1, 5, 2, J[2]); Q.rect(2, 3, 9, 1, J[2]); Q.hl(2, 3, 9, J[0]); Q.rect(2, 4, 9, 8, 0xffe490); Q.rect(4, 5, 4, 5, 0xfffbe0); Q.vl(2, 4, 8, J[3]); Q.vl(10, 4, 8, J[3]); Q.vl(6, 4, 8, 0xe8b050); Q.rect(3, 12, 7, 2, J[2]);
  });
  return P.flush();
});
export const paintBoard = () => cached('gata-pratare', () => {
  const P = new Pix(18, 22);
  sak(P, 2, 1, 14, 20, (Q) => { for (const x of [1, 11]) Q.vl(x, 15, 5, F.ek[3]); platta(Q, 0, 0, 14, 17, F.ek, 1); Q.rect(1, 1, 12, 14, 0x203832); Q.hl(3, 3, 8, M[1]); klot(Q, 7, 8.5, 4, 2.8, [0xffeab0, 0xf8cc70, 0xe0a050, 0xc07c40, 0xa06030]); Q.px(5, 8, T[1]); Q.px(8, 7, T[1]); Q.px(7, 10, T[1]); Q.hl(4, 13, 6, G[1]); });
  return P.flush();
});
export const CAR_COL = [F.tomat, F.majblå, [0xffffff, 0xf8ecd4, 0xe0ccac, 0xb89c80, 0x8c7060], F.mynta, [0xffe88c, 0xf8c040, 0xdc9830, 0xa86c28, 0x74481e], F.basil, [0xf0c0d0, 0xdc90ac, 0xb86c8c, 0x8a4c6c, 0x603450]];
export function paintCar(ci, right) {
  return cached(`gata-bil${ci}${right ? 'h' : 'v'}`, () => {
    const r = CAR_COL[ci], bil = new Pix(46, 24);
    // ritas mot höger och speglas åt andra hållet: rundad småbil med krom, packräcke och takkant
    sak(bil, 1, 1, 44, 22, (Q) => {
      Q.hl(13, 0, 17, r[0]); Q.rect(11, 1, 21, 2, r[1]); Q.rect(9, 3, 26, 6, r[1]); Q.vl(9, 5, 4, r[2]);
      Q.rect(12, 3, 9, 6, 0x5a6c9c); Q.rect(23, 3, 9, 6, 0x5a6c9c); Q.vl(33, 5, 4, 0x5a6c9c); Q.hl(12, 3, 9, 0xa8c4ec); Q.hl(23, 3, 9, 0xa8c4ec); for (const a of [14, 26]) for (let i = 0; i < 5; i++) Q.px(a + 4 - i, 4 + i, 0xd8ecfc);
      Q.rect(2, 9, 40, 9, r[1]); Q.rect(1, 11, 42, 6, r[1]); Q.hl(3, 9, 38, r[0]); Q.hl(1, 14, 42, r[2]); Q.rect(1, 15, 42, 3, r[2]); Q.hl(2, 18, 40, r[3]);
      Q.vl(22, 9, 8, r[3]); Q.hl(24, 11, 3, F.stal[0]); Q.hl(1, 16, 42, F.stal[1]);
      Q.rect(41, 11, 3, 3, 0xfffbd0); Q.px(43, 13, 0xf8d058); Q.rect(0, 11, 2, 4, T[1]);
      for (const x of [10, 34]) { klot(Q, x, 17.5, 5.2, 4.6, [N[2], N[2], N[3], N[3], N[4]]); klot(Q, x, 17.5, 2.6, 2.4, F.stal); }
    });
    const c = bil.flush(); if (right) return c;
    const v = document.createElement('canvas'); v.width = 46; v.height = 24; const g = v.getContext('2d'); g.translate(46, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return v;
  });
}

// ---------- inredningen på gatan ----------
const bild = (key, w, h, rita) => cached('gata-' + key, () => { const P = new Pix(w, h); rita(P); return P.flush(); });
export function drawOlive(ctx, x, y) {
  ctx.drawImage(bild('oliv', 22, 38, (P) => { P.hl(3, 36, 16, LINJE, 0.3); P.hl(5, 37, 12, LINJE, 0.3); sak(P, 1, 1, 20, 35, (Q) => { ror(Q, 9, 14, 2, 14, F.valnot); lov(Q, [[10, 7, 7, 7], [5, 11, 5, 5], [15, 11, 5, 5], [10, 14, 6, 4]], [0xc8d898, 0x94b070, 0x6c8c5c, 0x4a6a4c, 0x344e40]); for (const [a, b] of [[7, 7], [13, 5], [4, 12], [15, 12], [10, 14]]) Q.px(a, b, 0x5a3c5c); for (let j = 0; j < 7; j++) ror(Q, 5 + (j >> 2), 28 + j, 10 - (j >> 2) * 2, 1, F.tegel); platta(Q, 4, 26, 12, 3, F.tegel, 1); }); }), x - 11, y - 36);
}
export function drawLantern(ctx, x, y, on) {
  if (on) { ctx.fillStyle = 'rgba(255,224,140,.18)'; ctx.fillRect(x - 6, y, 13, 11); ctx.fillRect(x - 4, y - 2, 9, 15); }
  ctx.drawImage(bild('vlykta' + on, 9, 14, (P) => { P.vl(4, 0, 3, J[1]); sak(P, 1, 3, 7, 10, (Q) => { Q.rect(1, 0, 5, 1, J[1]); Q.rect(0, 1, 7, 1, J[2]); Q.rect(1, 2, 5, 6, on ? 0xffdc78 : 0xb88c50); Q.rect(2, 3, 2, 4, on ? 0xfffbe0 : 0xd8b070); Q.vl(5, 2, 6, on ? 0xf0b050 : 0x906840); Q.rect(0, 8, 7, 1, J[1]); Q.rect(2, 9, 3, 1, J[3]); }); }), x - 4, y - 3);
}
export function drawNeon(ctx, x, y, tm) {   // neonskylten ut från väggen; övre vänstra hörnet x, y
  const av = Math.sin(tm * 23) > 0.96;
  if (!av) { ctx.fillStyle = 'rgba(255,120,180,.16)'; ctx.fillRect(x - 3, y - 2, 36, 20); ctx.fillRect(x - 2, y - 3, 34, 22); }
  ctx.drawImage(bild('neon' + av, 36, 18, (P) => {
    for (const j of [5, 12]) P.hl(0, j, 4, J[1]);
    P.rect(4, 0, 30, 18, LINJE); P.rect(3, 1, 32, 16, LINJE); P.rect(4, 1, 30, 16, 0x4c2440); const r = av ? 0x8a4a70 : 0xff78b8, l = av ? 0x8a6a50 : 0xffe490; P.box(5, 2, 28, 14, r); if (!av) { P.hl(6, 2, 26, 0xffc0dc); }
    let cx = 9; const L = { P: ['aaa', 'a.a', 'aaa', 'a..', 'a..'], I: ['a', 'a', 'a', 'a', 'a'], Z: ['aaa', '..a', '.a.', 'a..', 'aaa'], A: ['.a.', 'a.a', 'aaa', 'a.a', 'a.a'] };
    for (const b of 'PIZZA') { karta(P, cx, 6, L[b], { a: l }); cx += L[b][0].length + 1; }
  }), x - 4, y - 1);
}
// planteringslådan framför uteserveringen; vid POLE står också stolpen som håller ljusslingan
export function drawLada(ctx, px) {
  ctx.drawImage(bild('lada' + (px === POLE), 20, 64, (P) => {
    if (px === POLE) sak(P, 8, 3, 3, 52, (Q) => ror(Q, 0, 0, 3, 52, J));
    P.hl(2, 62, 17, LINJE, 0.3);
    sak(P, 1, 46, 18, 16, (Q) => { lov(Q, [[4, 5, 4, 4], [9, 4, 4.5, 4], [14, 5, 4, 4]]); for (const [a, b, r] of [[2, 3, T], [6, 1, M], [10, 3, T], [14, 2, [0xf8c8dc, 0xf0a0c0, 0xd87ca8]], [16, 5, M], [5, 6, [0xf8c8dc, 0xf0a0c0, 0xd87ca8]]]) { Q.rect(a, b, 2, 2, r[1]); Q.px(a, b, r[0]); } platta(Q, 0, 8, 18, 8, F.ek, 1); Q.hl(1, 11, 16, F.ek[3]); Q.hl(1, 12, 16, F.ek[0]); });
  }), px - 10, 96);
}
// julen (Säsongspizzor): granris på markisen, krans på dörren och skylten med pizzan i tomteluva
export function drawJul(ctx, tm) {
  ctx.drawImage(bild('jul', 86, 64, (P) => {
    const X = 152, Y = 74;   // bildens hörn på gatan
    for (let x = 0; x < 62; x++) { const b = Math.round(Math.sin((x % 15) / 15 * Math.PI) * 2); for (let j = 0; j < 4; j++) P.px(x, 9 + b + j, B[(x * 3 + j * 2) % 5 === 0 ? 1 : (x + j) % 3 ? 2 : 3]); P.px(x, 13 + b, B[4]); }
    sak(P, 216 - X, 106 - Y, 13, 13, (Q) => { for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { const d = Math.hypot(i - 6, j - 6); if (d < 6.4 && d > 2.8) Q.px(i, j, (i * 2 + j) % 5 === 0 ? B[1] : i + j < 11 ? B[2] : B[3]); } for (const [a, b] of [[1, 4], [9, 1], [11, 7], [3, 10]]) { Q.rect(a, b, 2, 2, T[1]); Q.px(a, b, T[0]); } karta(Q, 3, 9, ['aa.aa', 'abcba', 'b...b'], { a: T[1], b: T[2], c: T[3] }); });
    for (const x of [214, 231]) for (let y = 79; y < 83; y++) P.px(x - X, y - Y, y & 1 ? M[1] : M[3]);
    sak(P, 210 - X, 83 - Y, 26, 16, (Q) => { platta(Q, 0, 0, 26, 16, F.valnot, 1); Q.hl(1, 6, 24, F.valnot[3]); Q.hl(1, 11, 24, F.valnot[3]); Q.rect(0, 0, 26, 2, 0xffffff); for (const i of [3, 4, 11, 18, 19, 23]) Q.px(i, 2, 0xffffff); });
  }), 152, 74);
  const pz = pizzaSprite({ sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 }, 'M');
  ctx.drawImage(pz, 223 - (pz.width >> 1), 90);
  ctx.drawImage(bild('luva', 13, 8, (P) => sak(P, 1, 1, 11, 6, (Q) => karta(Q, 0, 0, ['...rrr.....', '..rrrrr....', '.arrrrrr...', 'wwwwwwwwrww', 'wwwwwwww.ww'], { a: T[0], r: T[2], w: G[0] }))), 217, 85);
  for (let i = 0; i < 8; i++) { const x = 155 + i * 7.5 | 0, on = Math.sin(tm * 2.4 - i * 0.9) > -0.3, c = ['#ec5a40', '#f8d058', '#fffbf0', '#5e94dc'][i % 4]; ctx.fillStyle = on ? c : '#5a3a3a'; ctx.fillRect(x, 86, 2, 2); if (on) { ctx.fillStyle = 'rgba(255,224,140,.3)'; ctx.fillRect(x - 1, 85, 4, 4); } }
}
// taklskylten PIXEL PIZZA: tomatröd emalj, gräddvita bokstäver i relief och glödlampor runt kanten
export function takskylt(titel, w3, bokstaver) {
  return cached('takskylt', () => {
    const w = w3 + 26, h = 39, P = new Pix(w, h + 6);
    for (const x of [18, w - 21]) { P.rect(x, h - 1, 4, 7, LINJE); P.vl(x + 1, h - 1, 6, J[0]); P.vl(x + 2, h - 1, 6, J[2]); }
    P.rect(1, 0, w - 2, h, LINJE); P.rect(0, 1, w, h - 2, LINJE);
    platta(P, 1, 1, w - 2, h - 2, M, 1); P.box(2, 2, w - 4, h - 4, M[2]); P.rect(4, 4, w - 8, h - 8, T[4]); P.rect(5, 5, w - 9, h - 9, T[2]); P.hl(5, 5, w - 9, T[3]);
    bokstaver(P);
    return P.flush();
  });
}

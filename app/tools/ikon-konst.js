// Appikonernas bilder, 64×64 spelpixlar, med spelets eget ritverktyg (js/rita.js). Används av ikon.mjs.
import { Pix, F, mix, mul, sak, klot, mjuk, karta } from '../../js/rita.js';

const N = 64;
// en pizza sedd snett uppifrån: kant med tjocklek, sås, ost med gyllene fläckar. tom(x, y) = biten som är borta
function pizza(P, cx, cy, rx, ry, tjock, tom = () => false) {
  const e = (x, y, k = 1) => ((x + 0.5 - cx) / (rx * k)) ** 2 + ((y + 0.5 - cy) / (ry * k)) ** 2;
  for (let y = Math.floor(cy - ry); y <= cy + ry + tjock; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (e(x, y) > 1 || tom(x, y)) { for (let j = 1; j <= tjock; j++) if (e(x, y - j) <= 1 && !tom(x, y - j)) { P.px(x, y, j > tjock - 1 ? 0x8a5030 : e(x, y - j, 0.84) < 1 ? 0xf0bc60 : 0xb87440); break; } continue; }
    const r = Math.sqrt(e(x, y)), a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry, l = -a * 0.55 - b * 0.8, v = Math.atan2(b, a);
    if (r > 0.84) { const buk = Math.sin(v * 11) * 0.12; P.px(x, y, r > 0.955 ? (l > 0.2 ? 0xe8a858 : 0xc47c40) : l + buk > 0.35 ? 0xffdc98 : l + buk > -0.35 ? 0xf0b468 : 0xd89450); if (mjuk(x, y, 7, 4) > 0.76) P.px(x, y, 0xb06a38); }
    else if (r > 0.77 + 0.035 * Math.sin(v * 9)) P.px(x, y, l > 0.1 ? F.tomat[1] : F.tomat[2]);
    else { const m = mjuk(x, y, 3, 5); P.px(x, y, m > 0.72 ? 0xf6c45c : m > 0.55 ? 0xffe08c : l > 0.3 ? 0xfff4c4 : l < -0.45 ? 0xfbd880 : 0xffeaa4); }
  }
}
function salami(P, x, y, s = 4.4) {
  for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
    const q = (i / s) ** 2 + (j / (s * 0.86)) ** 2; if (q > 1) { if ((i / s) ** 2 + ((j - 1) / (s * 0.86)) ** 2 <= 1) P.px(x + i, y + j, 0xd89040); continue; }
    P.px(x + i, y + j, q > 0.68 ? (i + j < 0 ? 0xd84848 : 0x982838) : i + j < -3 ? 0xf07060 : 0xcc3c40);
  }
  P.px(x - 1, y - 1, 0xffb0a0); P.px(x + 2, y, 0xf09088); P.px(x, y + 2, 0xf09088);
}
const BLAD = ['..aab', '.abbc', 'abbcc', 'bbcc.', '.c...'], BP = { a: F.basil[0], b: F.basil[1], c: F.basil[3] };
const vand = BLAD.map((r) => [...r].reverse().join(''));

// AppIcon: pizzan på den rutiga duken, en bit lyfts med dragande ost
export function pizzaIkon(fond = true) {
  const P = new Pix(N, N);
  if (fond) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = ((x + 4) >> 4) + ((y + 4) >> 4) & 1, kant = (x + 4) % 16 === 0 || (y + 4) % 16 === 0;
    P.px(x, y, c ? (kant ? F.tomat[1] : F.tomat[2]) : (kant ? F.gradde[0] : F.gradde[1]));
    if (((x - 33) / 29) ** 2 + ((y - 37) / 25.5) ** 2 < 1) P.px(x, y, mix(mul(c ? F.tomat[2] : F.gradde[1], 0.72), 0x7a2030, 0.35));
  }
  // biten: från mitten ned åt höger, 40 grader bred
  const V0 = 0.22, V1 = 1.12, mx = 29, my = 29;
  const bit = (x, y) => { const v = Math.atan2((y + 0.5 - my) / 0.9, x + 0.5 - mx); return v > V0 && v < V1; };
  sak(P, 0, 0, N, N, (S) => {
    pizza(S, mx, my, 26, 23.5, 4, bit);
    for (const [x, y] of [[20, 16], [37, 14], [14, 32], [26, 42], [30, 26]]) salami(S, x, y);
    karta(S, 27, 17, BLAD, BP); karta(S, 21, 24, vand, BP); karta(S, 17, 39, BLAD, BP); karta(S, 43, 21, vand, BP);
  });
  // osten som drar sig mellan pizzan och biten
  const ost = [0xfff4c4, 0xffdc80, 0xf0b850];
  for (const [x0, y0, x1, y1] of [[43, 32, 48, 37], [33, 38, 37, 45]]) for (let i = 0; i <= 8; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / 8), y = Math.round(y0 + ((y1 - y0) * i) / 8 + Math.sin((i / 8) * Math.PI) * 1.5); P.px(x, y, ost[0]); P.px(x, y + 1, ost[1]); P.px(x + 1, y + 1, ost[2]); }
  sak(P, 0, 0, N, N, (S) => {
    pizza(S, mx + 6, my + 6, 26, 23.5, 4, (x, y) => { const v = Math.atan2((y + 0.5 - my - 6) / 0.9, x + 0.5 - mx - 6); return !(v > V0 + 0.05 && v < V1 - 0.05); });
    salami(S, 49, 44, 4); karta(S, 41, 41, BLAD, BP);
  });
  return P;
}

// AppIcon-Bagare: pizzabagaren med en nygräddad pizza framför den glödande ugnen, samma sorts folk som i spelet
export function bagarIkon() {
  const P = new Pix(N, N), T = F.tegel;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const rad = Math.floor(y / 6), u = (x + (rad & 1) * 6) % 12, v = y % 6;
    P.px(x, y, v === 5 || u === 11 ? T[4] : v === 0 || u === 0 ? T[2] : v === 4 ? mix(T[3], T[4], 0.4) : T[3]);
  }
  // valvet: stenar runt glöden
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = x + 0.5 - 32, b = y + 0.5 - 32, r = Math.hypot(a, b * 1.02), v = Math.atan2(b, a); if (r > 30) continue;
    const sten = ((v + Math.PI) * 18) / Math.PI / 2, f = sten - Math.floor(sten);
    if (r > 29) P.px(x, y, T[4]); else if (r > 23) P.px(x, y, f < 0.08 ? F.sten[4] : r > 28 || f < 0.18 ? F.sten[0] : b > 4 || a > 12 ? F.sten[2] : F.sten[1]);
    else if (r > 22) P.px(x, y, 0x5c2624);
    else { const g = r + Math.sin(v * 9) * 1.2; P.px(x, y, g < 13 ? 0xfff0a8 : g < 17 ? 0xffcf58 : g < 20 ? 0xf89838 : 0xe06030); }
  }
  const G = 0xc84838, H = [0xffeed0, 0xfcdcb4, 0xf4c49c, 0xdc9c78, 0xa86454], M = [0xf4eee6, 0xd8ccc8, 0xb4a4a8, 0x8a7a86, 0x5e5062], V = [0xffffff, 0xfffbf0, 0xf2e6d0, 0xd4bc9c, 0xa88c70];
  sak(P, 0, 0, N, N, (S) => {   // kroppen: vit rock och röd halsduk
    for (let y = 40; y < 64; y++) { const w = Math.min(25, 14 + (y - 40) * 2); for (let x = 32 - w; x < 32 + w; x++) S.px(x, y, V[x < 32 - w + 3 ? 0 : x > 32 + w - 7 ? 3 : 1]); }
    S.rect(24, 39, 16, 4, F.tomat[2]); S.hl(24, 39, 16, F.tomat[1]); S.hl(25, 42, 14, F.tomat[3]); S.rect(29, 43, 6, 2, F.tomat[2]); S.rect(27, 45, 4, 2, F.tomat[1]); S.rect(33, 45, 4, 2, F.tomat[3]);
  });
  sak(P, 0, 0, N, N, (S) => {   // huvudet
    S.rect(16, 25, 3, 7, H[2]); S.rect(45, 25, 3, 7, H[3]); S.rect(17, 27, 2, 3, H[3]);
    for (let y = 15; y < 41; y++) for (let x = 18; x < 46; x++) { const a = Math.abs(x + 0.5 - 32) / 14, b = Math.abs(y + 0.5 - 27.5) / 13.5; if (a ** 3 + b ** 3 > 1) continue; const l = (x - 32) / 14 + (y - 28) / 20; S.px(x, y, H[l > 0.75 ? 3 : l < -0.75 ? 1 : 2]); }
    S.rect(18, 19, 3, 6, M[2]); S.rect(43, 19, 3, 6, M[3]);                                   // tinningarna
    for (const x of [24, 37]) { S.rect(x, 23, 4, 6, 0x2e1a24); S.rect(x, 23, 2, 2, 0xffffff); S.px(x + 3, 28, 0x7a4a44); S.rect(x - 1, 19, 6, 2, M[2]);
      S.hl(x - 1, 21, 6, G); S.hl(x - 1, 30, 6, G); S.vl(x - 3, 23, 6, G); S.vl(x + 6, 23, 6, G); S.px(x - 2, 22, G); S.px(x + 5, 22, G); S.px(x - 2, 29, G); S.px(x + 5, 29, G); }
    S.hl(31, 24, 3, G); S.hl(18, 24, 3, G); S.hl(44, 24, 2, G);
    S.rect(19, 30, 4, 3, 0xf49a84); S.rect(41, 30, 4, 3, 0xea8874);
    klot(S, 32.5, 30, 2.6, 2.4, H, 0); S.hl(31, 32, 3, H[3]);
    S.rect(27, 36, 11, 2, 0x8c2c38); S.rect(28, 38, 9, 1, 0xd05858); S.hl(29, 36, 7, 0xffffff);   // leendet
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const h = i < 3 ? 3 : i < 7 ? 4 : i < 9 ? 3 : 2, y = 33 + (i > 7 ? -(i - 7) : 0) + (i < 2 ? 0 : 0); for (let j = 0; j < h; j++) S.px(32 + (s < 0 ? -1 - i : i), y + j, M[j === 0 ? 0 : j === h - 1 ? 3 : s < 0 ? 1 : 2]); }
  });
  sak(P, 0, 0, N, N, (S) => {   // kockmössan
    klot(S, 22.5, 10, 8, 7, V); klot(S, 41.5, 10, 8, 7, V); klot(S, 32, 7.5, 9.5, 7, V);
    S.rect(19, 13, 26, 6, V[1]); S.rect(39, 13, 6, 6, V[2]); S.hl(19, 12, 26, V[3]); S.hl(19, 18, 26, V[3]); S.vl(27, 5, 7, V[3]); S.vl(37, 5, 7, V[3]); S.vl(19, 13, 5, V[0]);
  });
  sak(P, 0, 0, N, N, (S) => {   // pizzan och händerna
    pizza(S, 32, 53, 29, 9.5, 3);
    for (const [x, y] of [[15, 52], [25, 48], [37, 54], [48, 50], [26, 57]]) salami(S, x, y, 3.7);
    karta(S, 30, 48, BLAD, BP); karta(S, 18, 55, vand, BP); karta(S, 43, 55, BLAD, BP);
  });
  for (const x of [1, 56]) sak(P, x, 50, 7, 8, (S) => { S.rect(0, 1, 7, 6, H[2]); S.rect(1, 0, 5, 1, H[1]); S.hl(0, 1, 6, H[1]); S.hl(0, 6, 7, H[3]); S.vl(x < 9 ? 6 : 0, 2, 4, H[3]); S.hl(1, 3, 5, H[3]); S.hl(1, 5, 5, H[3]); });
  for (const [x, y, n] of [[13, 44, 5], [50, 43, 5]]) for (let i = 0; i < n; i++) P.rect(x + [0, 1, 1, 0, -1][i], y - i, 1, 1, 0xfff4dc);
  return P;
}

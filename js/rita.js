// RITVERKTYGET (omritningen, dec 2026): pizzerians färger och det som alla ritfiler delar.
// Ljuset kommer uppifrån vänster. Varje material är en ramp från ljus till mörk, ytorna är platta och konturen
// är en mörk ton av färgen innanför, aldrig svart. Ingen slumpprick får se ut som smuts på rena ytor.
import { Pix, mix, mul, hash } from './core/floor-pix.js';

export const LINJE = 0x2c1a20;
export const F = {
  tomat: [0xff9a78, 0xec5a40, 0xcc3a32, 0x982634, 0x68192a],
  basil: [0xb4dc70, 0x74b64c, 0x4a8e40, 0x2f6a3c, 0x1e4832],
  gradde: [0xfffbf0, 0xf8ecd4, 0xe6d2ae, 0xc6aa82, 0x9a7c5a],
  ek: [0xf6cc94, 0xdca666, 0xb67c46, 0x885632, 0x5e3822],
  valnot: [0xb88050, 0x925e38, 0x70442a, 0x502e20, 0x382018],
  tegel: [0xe8946a, 0xcc6a46, 0xaa4e38, 0x82382c, 0x5c2624],
  stal: [0xfbfdfc, 0xdae2e4, 0xaebac2, 0x7e8a96, 0x525c6a],
  massing: [0xfff4b0, 0xf8d058, 0xd8a034, 0xa27024, 0x6e481a],
  koppar: [0xffd0a0, 0xf09a60, 0xcc7040, 0x984a30, 0x683026],
  majblå: [0xa4d0f4, 0x5e94dc, 0x3c68b4, 0x2a4a88, 0x1e3260],
  mynta: [0xdcf4dc, 0xacdcc0, 0x7cb8a0, 0x548c80, 0x386460],
  sten: [0xf4ead8, 0xdacab0, 0xb6a288, 0x8a7662, 0x625046],
  natt: [0x5a5a86, 0x40406c, 0x2e2c54, 0x20203e, 0x16162c],
};
export { mix, mul, hash, Pix };

export const klart = (P, x, y) => { const i = ((y - P.oy) * P.w + (x - P.ox)) * 4; return x < P.ox || y < P.oy || x >= P.ox + P.w || y >= P.oy + P.h || P.d[i + 3] === 0; };
// konturen runt allt som är ritat i P (en bildpunkt, tonad efter grannen)
export function ram(P, styrka = 0.44) {
  const kopia = P.d.slice(), { w, h, d } = P;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (kopia[i + 3]) continue;
    const g = y + 1 < h && kopia[i + w * 4 + 3] ? i + w * 4 : y > 0 && kopia[i - w * 4 + 3] ? i - w * 4 : x + 1 < w && kopia[i + 7] ? i + 4 : x > 0 && kopia[i - 1] ? i - 4 : -1;
    if (g < 0) continue;
    const c = mix(mul((kopia[g] << 16) | (kopia[g + 1] << 8) | kopia[g + 2], styrka), LINJE, 0.45);
    d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
  }
  return P;
}
// ett föremål: ritas för sig i (0,0)–(w,h), får kontur och läggs på underlaget med övre vänstra hörnet i (x, y)
export function sak(P, x, y, w, h, rita, kontur = true) {
  const S = new Pix(w + 2, h + 2, -1, -1);
  rita(S);
  if (kontur) ram(S);
  for (let j = 0; j < S.h; j++) for (let i = 0; i < S.w; i++) { const k = (j * S.w + i) * 4; if (S.d[k + 3]) P.px(x - 1 + i, y - 1 + j, (S.d[k] << 16) | (S.d[k + 1] << 8) | S.d[k + 2]); }
}
// samma sak som egen bild (för det som ritas varje bildruta); bilden är w+2 × h+2
export function lös(w, h, rita, kontur = true) { const S = new Pix(w + 2, h + 2, -1, -1); rita(S); if (kontur) ram(S); return S.flush(); }
// stående rör: ljus reflex till vänster, skugga till höger
export function ror(P, x, y, w, h, r) {
  for (let i = 0; i < w; i++) {
    const k = w < 2 ? 0.4 : i / (w - 1);
    P.vl(x + i, y, h, k < 0.12 ? r[1] : k < 0.36 ? r[0] : k < 0.66 ? r[1] : k < 0.88 ? r[2] : r[3]);
  }
}
// platta med ljus över- och vänsterkant och mörk under- och högerkant
export function platta(P, x, y, w, h, r, n = 1) {
  P.rect(x, y, w, h, r[n]);
  P.hl(x, y, w, r[Math.max(0, n - 1)]); P.vl(x, y, h, r[Math.max(0, n - 1)]);
  P.hl(x, y + h - 1, w, r[n + 1]); P.vl(x + w - 1, y, h, r[n + 1]);
}
// rund form, skuggad som en kula i rampens toner
export function klot(P, cx, cy, rx, ry, r, topp = 0) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry, q = a * a + b * b;
    if (q > 1) continue;
    const l = -a * 0.55 - b * 0.7 + Math.sqrt(1 - q) * 0.45;
    P.px(x, y, r[Math.min(4, topp + (l > 0.72 ? 0 : l > 0.2 ? 1 : l > -0.3 ? 2 : 3))]);
  }
}
// bokstavskarta: rader av tecken → färger, '.' är tomt
export function karta(P, x, y, rader, pal) { rader.forEach((s, j) => { for (let i = 0; i < s.length; i++) if (s[i] !== '.') P.px(x + i, y + j, pal[s[i]]); }); }
// lövklump i tre toner, med ljusa bladspetsar i ett fast mönster
export function lov(P, klumpar, r = F.basil) {
  for (const [cx, cy, rx, ry] of klumpar) for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry;
    if (a * a + b * b > 1) continue;
    const l = -a * 0.5 - b * 0.75, blad = (x + y * 2) % 5 === 0 || (x * 2 - y + 90) % 7 === 0;
    P.px(x, y, l > 0.42 ? r[blad ? 0 : 1] : l > -0.2 ? r[blad ? 1 : 2] : r[blad ? 2 : 3]);
  }
}
// mjuk brusyta mellan 0 och 1 (ostens och degens fläckar): interpolerad hash
export function mjuk(x, y, s, stor) {
  const X = x / stor, Y = y / stor, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return (a + (b - a) * su) * (1 - sv) + (c + (d - c) * su) * sv;
}

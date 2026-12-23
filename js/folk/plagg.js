// KLÄDERNA och det man har på huvudet. Bålen ritas som en form (rader med vänster- och högerkant) och varje
// plagg lägger sina detaljer på den. P = pixelbufferten, T = tröjans ramp, A = accentens ramp.
export function balform(bredd, hojd) {
  const f = [];
  for (let y = 0; y < hojd; y++) { const smal = y === 0 ? 1 : 0; f.push([-(bredd >> 1) + smal, (bredd >> 1) - smal]); }
  return f;
}
// framifrån: krage, knappar, fickor. (cx, y) = bålens mitt och översta rad, b = bredd, h = höjd
const FRAM = {
  tee(P, cx, y, b, h, T, A, hud) { P.hl(cx - 1, y, 2, hud[2]); P.px(cx - 2, y, T[3]); P.px(cx + 1, y, T[3]); },
  stripes(P, cx, y, b, h, T, A, hud) { for (let j = 2; j < h - 1; j += 3) P.hl(cx - (b >> 1), y + j, b, A[2]); FRAM.tee(P, cx, y, b, h, T, A, hud); },
  hoodie(P, cx, y, b, h, T, A) {
    P.hl(cx - 3, y, 6, T[3]); P.hl(cx - 2, y + 1, 4, T[4]); P.vl(cx - 2, y + 2, 3, A[1]); P.vl(cx + 1, y + 2, 2, A[1]);
    P.hl(cx - 3, y + h - 4, 6, T[3]); P.px(cx - 3, y + h - 3, T[3]); P.px(cx + 2, y + h - 3, T[3]); P.hl(cx - (b >> 1), y + h - 1, b, T[3]);
  },
  jacket(P, cx, y, b, h, T, A) { P.rect(cx - 1, y, 3, h, A[2]); P.vl(cx + 1, y, h, A[3]); P.vl(cx - 2, y, h, T[1]); P.px(cx - 3, y + 1, T[0]); P.px(cx + 2, y + 1, T[3]); P.hl(cx - 4, y + h - 3, 2, T[4]); P.hl(cx + 2, y + h - 3, 2, T[4]); },
  sweater(P, cx, y, b, h, T, A) { for (let i = -(b >> 1); i < b >> 1; i++) { P.px(cx + i, y + 3 + (i & 1), A[2]); P.px(cx + i, y + 5 - (i & 1), A[1]); } P.hl(cx - 2, y, 4, T[3]); P.hl(cx - (b >> 1), y + h - 1, b, T[3]); },
  shirt(P, cx, y, b, h, T, A) { P.px(cx - 2, y, T[0]); P.px(cx + 1, y, T[0]); P.vl(cx, y + 1, h - 1, T[3]); P.rect(cx - 1, y, 2, 2, A[2]); P.px(cx - 1, y + 2, A[2]); P.px(cx, y + 2, A[3]); P.px(cx - 1, y + 3, A[3]); },
  vest(P, cx, y, b, h, T, A) { FRAM.shirt(P, cx, y, b, h, T, A); for (let j = 0; j < h; j++) { const k = Math.max(1, 3 - (j >> 1)); P.hl(cx - (b >> 1), y + j, (b >> 1) - k, A[2]); P.hl(cx + k, y + j, (b >> 1) - k, A[3]); } P.px(cx - 1, y + 6, 0xf8d058); },
  chef(P, cx, y, b, h, T, A) { P.hl(cx - 3, y, 6, A[2]); P.hl(cx - 2, y + 1, 4, A[3]); P.px(cx - 1, y + 2, A[2]); P.px(cx, y + 2, A[3]); for (let j = 4; j < h; j += 2) { P.px(cx - 2, y + j, A[2]); P.px(cx + 2, y + j, A[2]); } P.vl(cx + 1, y + 3, h - 3, T[3]); },
  turtleneck(P, cx, y, b, h, T, A) { P.hl(cx - 3, y - 1, 6, T[1]); P.hl(cx - 3, y, 6, T[3]); P.rect(cx + 1, y + 3, 2, 2, A[2]); },
  football(P, cx, y, b, h, T, A) { P.vl(cx - 3, y + 1, h - 1, A[2]); P.vl(cx + 2, y + 1, h - 1, A[2]); P.hl(cx - 1, y, 2, A[1]); P.vl(cx, y + 3, 4, A[0]); P.px(cx - 1, y + 4, A[0]); },
};
export function ritaBal(P, typ, cx, y, b, h, T, A, hud, vy) {
  const f = balform(b, h), n = f.length;
  f.forEach(([v, o], j) => {
    for (let i = v; i < o; i++) P.px(cx + i, y + j, T[i === v || (j === 0 && i < 0) ? 1 : i >= o - 2 || j === n - 1 ? 3 : 2]);
  });
  const rita = FRAM[typ] || FRAM.tee;
  if (vy === 'fram') rita(P, cx, y, b, h, T, A, hud);
  else if (typ === 'stripes') for (let j = 2; j < h - 1; j += 3) P.hl(cx - (b >> 1), y + j, b, A[2]);
  else if (typ === 'football' && vy === 'bak') { P.rect(cx - 1, y + 3, 2, 5, A[1]); P.hl(cx - 2, y + 3, 4, A[1]); }
  else if (typ === 'vest') P.rect(cx - (b >> 1), y + 1, b, h - 1, A[3]);
  else if (typ === 'hoodie' && vy === 'bak') { P.rect(cx - 3, y, 6, 3, T[3]); P.hl(cx - 2, y + 3, 4, T[4]); }
  else if (typ === 'chef') P.hl(cx - 3, y, 6, A[2]);
}
export const KORTARM = { tee: 1, stripes: 1, football: 1 };

// ---------- huvudbonader: (cx, y0) = huvudets mitt och översta rad ----------
export const HATT = {
  chef(P, cx, y, r, vy) {
    const x = vy === 'sida' ? cx - 1 : cx;
    for (const [dx, dy, s] of [[-4, -4, 3.6], [4, -4, 3.6], [0, -5, 4.4]]) for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const q = i * i + j * j; if (q > s * s) continue; P.px(x + dx + i, y + dy + j, r[q > (s - 1) * (s - 1) && i + j > 1 ? 3 : i + j < -s * 0.6 ? 0 : 1]); }
    P.rect(x - 6, y - 2, 12, 4, r[1]); P.hl(x - 6, y - 3, 12, r[3]); P.rect(x + 3, y - 2, 3, 4, r[2]); P.vl(x - 3, y - 6, 3, r[3]); P.vl(x + 2, y - 6, 3, r[3]); P.hl(x - 6, y + 1, 12, r[3]);
  },
  cap(P, cx, y, r, vy) {
    kupa(P, cx, y - 1, 7.5, 6, r); P.px(cx - 1, y - 2, r[0]);
    if (vy === 'fram') { P.rect(cx - 6, y + 4, 12, 1, r[1]); P.rect(cx - 7, y + 5, 14, 1, r[3]); P.rect(cx - 1, y + 1, 3, 2, 0xfff2d0); }
    else if (vy === 'sida') { P.rect(cx + 2, y + 4, 9, 1, r[1]); P.rect(cx + 3, y + 5, 8, 1, r[4]); }
    else { P.rect(cx - 2, y + 2, 4, 3, r[4]); P.hl(cx - 7, y + 4, 14, r[3]); }
  },
  beanie(P, cx, y, r) {
    kupa(P, cx, y - 2, 7.5, 7, r); for (let i = -5; i < 6; i += 3) P.vl(cx + i, y - 1, 3, r[3]);
    P.rect(cx - 8, y + 2, 16, 3, r[1]); P.hl(cx - 8, y + 4, 16, r[3]); for (let i = -7; i < 8; i += 2) P.vl(cx + i, y + 2, 3, r[2]);
    P.rect(cx - 2, y - 5, 4, 3, r[0]); P.px(cx + 1, y - 3, r[2]);
  },
  beret(P, cx, y) { const r = [0xf08a78, 0xd84a44, 0xb42c38, 0x84202e, 0x581826]; for (let j = 0; j < 5; j++) { const v = [5, 8, 9, 9, 7][j]; for (let i = -v; i < v - 1; i++) P.px(cx + i, y - 2 + j, r[j === 0 || (i < -3 && j < 3) ? 1 : j === 4 ? 4 : i > 4 ? 3 : 2]); } P.vl(cx, y - 4, 2, r[3]); },
  party(P, cx, y, r) { for (let j = 0; j < 10; j++) { const v = (j >> 1) + 1; for (let i = -v; i < v; i++) P.px(cx + i, y - 7 + j, (i + j * 2 + 40) % 5 < 2 ? 0xfff2d0 : r[i > v - 2 ? 3 : 2]); } P.rect(cx - 1, y - 9, 2, 2, 0xf8d058); },
};
function kupa(P, cx, y, rx, h, r) { for (let j = 0; j < h; j++) { const v = Math.round(rx * Math.sqrt(1 - ((h - 0.5 - j) / h) ** 2)); for (let i = -v; i < v; i++) P.px(cx + i, y + j, r[i < -v + 3 && j < h - 1 ? 1 : i > v - 4 ? 3 : 2]); } }

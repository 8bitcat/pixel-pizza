// UGNARNA: elugnen i Hålet i väggen (myntgrön emalj med krom), stenugnen i Kvarterspizzerian (tegelkupol),
// kopparkupolen i Trattorian och Guldugnens beslag. Elden, glöden och pizzorna ritas levande i dagen.
import { SMALL, text, textW } from '../core/floor-pix.js';
import { F, LINJE, mix, mul, hash, sak, platta, ror, klot } from '../rita.js';
import { EL, OV, archTop } from '../room.js';
import { inEll } from '../pizza-art.js';

export function elugn(P, guld) {
  const { x0, x1, top, door0, door1, bot, legs } = EL, W = x1 - x0, E = F.mynta, S = guld ? F.massing : F.stal;
  P.darken(x0 - 1, legs - 1, W + 4, 3, 0.74);
  // bordet under: stålben, en hylla med hopvikta kartonger och en låda tomatburkar
  sak(P, x0 + 1, bot, W - 2, legs - bot, (Q) => {
    for (const lx of [2, W - 7]) ror(Q, lx, 2, 3, legs - bot - 2, F.stal);
    platta(Q, 0, 0, W - 2, 3, F.stal);
    Q.hl(5, 13, W - 12, F.stal[1]); Q.hl(5, 14, W - 12, F.stal[3]);
    platta(Q, 8, 5, 20, 8, F.ek); for (let i = 0; i < 3; i++) Q.hl(9, 7 + i * 2, 18, F.ek[3]);
    platta(Q, 33, 6, 16, 7, F.tomat, 1); Q.rect(36, 8, 10, 3, F.gradde[0]); Q.hl(38, 9, 6, F.basil[2]);
  });
  sak(P, x0, top, W, bot - top, (Q) => {
    const H = bot - top;
    Q.rect(1, 0, W - 2, H, E[2]); Q.rect(0, 1, W, H - 2, E[2]);
    Q.hl(2, 0, W - 4, E[0]); Q.hl(1, 1, W - 2, E[1]); Q.vl(0, 2, H - 4, E[0]); Q.vl(1, 2, H - 3, E[1]);
    Q.vl(W - 1, 2, H - 3, E[3]); Q.vl(W - 2, 2, H - 3, E[3]); Q.hl(1, H - 1, W - 2, E[4]); Q.hl(1, H - 2, W - 2, E[3]);
    // panelen: två vred, temperaturmätaren, lampan och märket
    Q.rect(3, 3, W - 6, 7, F.gradde[1]); Q.hl(3, 3, W - 6, F.gradde[0]); Q.hl(3, 9, W - 6, F.gradde[3]);
    for (const kx of [6, 15]) { klot(Q, kx + 2.5, 6.5, 2.6, 2.6, S); Q.px(kx + 2, 5, LINJE); Q.px(kx + 2, 6, LINJE); }
    Q.rect(23, 5, 3, 3, F.tomat[3]); Q.rect(23, 5, 2, 2, F.tomat[0]);
    text(Q, SMALL, 'ELEKTRO', 29, 4, F.tomat[2]);
    // luckan: kromram, glaset (insidan ritas ovanpå) och handtaget
    const d = door0 - top, h = door1 - door0;
    platta(Q, 3, d, W - 6, h, S, 1);
    Q.rect(6, d + 2, W - 12, 17, S[3]); Q.rect(7, d + 3, W - 14, 15, 0x241410);
    Q.hl(9, d + h - 3, W - 18, S[0]); Q.hl(9, d + h - 2, W - 18, S[2]); Q.px(8, d + h - 3, S[3]); Q.px(W - 9, d + h - 3, S[3]);
    // ventilationen nedtill och två rostiga skruvar: den är gammal
    for (let i = 0; i < 6; i++) Q.hl(6 + i * 3, H - 4, 2, E[4]);
    for (const [a, b] of [[2, H - 5], [W - 4, 12], [W - 4, H - 5]]) { Q.px(a, b, 0xb87044); Q.px(a, b + 1, 0x8a5a48); }
    Q.vl(W - 8, H - 5, 3, 0xa87c5c); Q.px(W - 8, H - 2, 0x8a5a48);
  });
  // lappen med tejp: «slå på sidan om den stannar»
  sak(P, x1 - 17, top - 5, 12, 8, (Q) => { Q.rect(0, 0, 12, 8, 0xfff0a0); Q.hl(0, 0, 12, 0xfffce0); Q.hl(0, 7, 12, 0xdcc060); for (const [a, l] of [[2, 8], [4, 6]]) Q.hl(2, a, l, F.majblå[2]); });
}

const iValv = (x, y, g) => x >= OV.mx0 - g && x < OV.mx1 + g && y < OV.by && (y >= OV.mSpring || inEll(x, y, OV.cx, OV.mSpring, 22 + g, 8 + g));
const iMun = (x, y) => x >= OV.mx0 && x < OV.mx1 && y >= OV.mTop && y < OV.by && y >= archTop(x);

export function stenugn(P, koppar, guld) {
  const { cx, rx, ry, by } = OV, K = F.koppar, T = F.tegel;
  P.darken(cx - 47, OV.bot, 96, 3, 0.72);
  const inne = (x, y) => y < by && inEll(x, y, cx, by, rx, ry);
  // skorstenen
  sak(P, cx - 7, 21, 15, 9, (Q) => { ror(Q, 2, 0, 11, 9, koppar ? K : F.koppar); Q.hl(2, 3, 11, K[3]); platta(Q, 0, 6, 15, 3, K); });
  // kupolen: teglet ligger i ringar som följer rundningen, varje sten skuggas för sig
  for (let y = by - ry - 1; y < by; y++) for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
    if (!inne(x, y)) { if (inne(x + 1, y) || inne(x - 1, y) || inne(x, y + 1)) P.px(x, y, koppar ? 0x4a2224 : 0x44201f); continue; }
    const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - by) / ry, d = Math.hypot(a, b), v = Math.atan2(-b, a) / Math.PI;
    const l = -a * 0.6 - b * 0.55 + (1 - d) * 0.15, ton = l > 0.62 ? 0 : l > 0.24 ? 1 : l > -0.18 ? 2 : 3;
    let c;
    if (koppar) {
      // plåtar i koppar med nitar i skarvarna och en blank reflex
      const f = v * 9, skarv = f - Math.floor(f) < 0.05, band = d > 0.7 && d < 0.75;
      c = K[ton];
      if (Math.abs(a + 0.42 - b * 0.1) < 0.05 && d < 0.9) c = K[0];
      if (skarv || band) c = K[Math.min(4, ton + 1)];
      if (band && Math.floor(v * 45) % 3 === 0) c = K[0];
    } else {
      const ring = Math.floor(d * ry / 5.4), rf = d * ry / 5.4 - ring, n = Math.max(5, Math.round((ring + 1) * 3.4)), s = v * n + (ring & 1 ? 0.5 : 0), sf = s - Math.floor(s);
      const h = hash(Math.floor(s), ring, 41);
      if (rf < 0.2 || sf < 0.6 / (ring + 1.4)) c = mix(T[Math.min(4, ton + 2)], 0x3c1c20, 0.25);
      else { c = T[Math.min(4, ton + (h < 0.22 ? 1 : 0))]; if (h > 0.84) c = mix(c, T[0], 0.35); if (rf > 0.8) c = mix(c, 0xffe0c0, 0.16); }
    }
    if (d > 0.95) c = mul(c, 0.78);
    P.px(x, y, c);
  }
  // emaljskylten
  const namn = 'PIZZA', nw = textW(SMALL, namn);
  sak(P, cx - (nw >> 1) - 4, 29, nw + 8, 8, (Q) => { const R = guld ? F.massing : F.gradde; Q.rect(1, 0, nw + 6, 8, R[1]); Q.rect(0, 1, nw + 8, 6, R[1]); Q.hl(1, 0, nw + 6, R[0]); Q.hl(1, 7, nw + 6, R[3]); text(Q, SMALL, namn, 4, 2, F.tomat[3]); });
  // valvet: huggna stenar runt öppningen, glödande innerkant
  const B = guld ? F.massing : F.sten;
  for (let y = OV.mTop - 4; y < by; y++) for (let x = OV.mx0 - 5; x < OV.mx1 + 5; x++) {
    if (iMun(x, y) || !iValv(x, y, 4)) continue;
    if (!iValv(x, y, 3)) { P.px(x, y, 0x4a221e); continue; }
    const bage = y < OV.mSpring, s = bage ? (Math.atan2(OV.mSpring - y - 0.5, x + 0.5 - cx) / Math.PI) * 9 : 20 + (y - OV.mSpring) / 4, fog = s - Math.floor(s) < (bage ? 0.14 : 0.2);
    let c = fog ? B[3] : x < cx ? B[(Math.floor(s) & 1)] : B[1 + (Math.floor(s) & 1)];
    if (!iValv(x, y, 2) && !fog) c = x < cx ? B[0] : B[2];
    if (iValv(x, y, 1)) c = mix(c, 0xff9040, 0.42);
    P.px(x, y, c);
  }
  // inne i ugnen: svart valv, varm häll och veden som brinner till vänster
  for (let y = OV.mTop; y < by; y++) for (let x = OV.mx0; x < OV.mx1; x++) {
    if (!iMun(x, y)) continue;
    const hall = y >= 55, eld = Math.hypot((x - (cx - 14)) / 15, (y - 53) / 9);
    let c = hall ? (y === 55 ? 0x6e3018 : (x + (y % 4 < 2 ? 0 : 5)) % 10 === 0 ? 0x7c3a1c : 0x9a4c24) : y < 47 ? 0x1e0c0c : 0x34140e;
    if (eld < 0.45) c = mix(c, 0xf07a28, 0.5); else if (eld < 0.75) c = mix(c, 0xd85c1c, 0.34); else if (eld < 1) c = mix(c, 0xb04418, 0.2);
    P.px(x, y, c);
  }
  const fx = cx - 21;
  for (const [a, b, c2, d] of [[0, 56, 14, 52], [2, 52, 13, 56]]) { P.line(fx + a, b, fx + c2, d, 0x3a1a10); P.line(fx + a, b - 1, fx + c2, d - 1, 0x6e3a1e); }
  // avställningshyllan i sten
  sak(P, cx - 47, 62, 94, 6, (Q) => { Q.rect(0, 0, 94, 6, F.sten[1]); Q.hl(0, 0, 94, F.sten[0]); Q.hl(0, 1, 94, F.gradde[1]); Q.hl(0, 4, 94, F.sten[2]); Q.hl(0, 5, 94, F.sten[3]); for (const s of [22, 47, 71]) { Q.vl(s, 1, 4, F.sten[2]); Q.vl(s + 1, 1, 3, F.sten[0]); } });
  // sockeln: murat tegel och vedförrådet i en valvnisch
  const nisch = (x, y, g = 0) => x >= cx - 23 - g && x < cx + 23 + g && y < 92 && (y >= 78 || inEll(x, y, cx, 78, 23 + g, 6 + g));
  for (let y = OV.base + 1; y < OV.bot; y++) for (let x = cx - 45; x < cx + 45; x++) {
    const rad = Math.floor((y - OV.base - 1) / 5), ly = (y - OV.base - 1) % 5, u = x - cx + 45 + (rad & 1 ? 5 : 0), lx = u % 10, h = hash(Math.floor(u / 10), rad, 81), sk = x > cx + 26 ? 1 : 0;
    let c = ly === 4 || lx === 9 ? F.sten[3] : T[1 + sk + (h < 0.3 ? 1 : 0)];
    if (ly === 0 && lx < 9) c = mix(c, 0xffe0c0, 0.24); else if (ly === 3 && lx < 9) c = mul(c, 0.88);
    if (y === OV.base + 1) c = mul(c, 0.7);
    if (x === cx - 45 || x === cx + 44 || y === OV.bot - 1) c = 0x44201f;
    if (nisch(x, y)) c = y < 77 ? 0x20100f : 0x2c1613; else if (nisch(x, y, 2)) c = ((x + y) >> 1) & 1 ? T[2] : T[3]; else if (nisch(x, y, 3)) c = 0x44201f;
    P.px(x, y, c);
  }
  const ved = ['.kkkk.', 'kahhak', 'khrrhk', 'khrchd', 'kahhad', '.dddd.'], VP = { k: 0x7a4c2c, d: 0x4a2a1c, a: 0xd8a868, h: 0xf4d49c, r: 0xd09c60, c: 0xa87040 };
  for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const lx = cx - 26 + i * 6 + (r & 1 ? 3 : 0), ly = 86 - r * 5, k = hash(i, r, 91) < 0.3 ? 0.88 : 1; ved.forEach((s, j) => { for (let q = 0; q < 6; q++) if (s[q] !== '.' && nisch(lx + q, ly + j)) P.px(lx + q, ly + j, mul(VP[s[q]], k)); }); }
}

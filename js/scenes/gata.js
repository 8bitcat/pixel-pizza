// GATAN (startskärmen, 0.2.1): kvällsgatan snett uppifrån som i Pixelcity. Hålet i väggen är en lucka i en
// tegelfasad mellan en stängd kiosk och en tvättomat, med en pyttliten uteservering (två bistrobord) på
// trottoaren. Folk går förbi, ställer sig i kö vid luckan, får en kartong och går, eller sätter sig och äter.
// Bilar kör förbi på gatan. Bakgrunden målas en gång (Pix → canvas, cachas); allt som rör sig ritas per bildruta
// och sorteras på fötternas y, så att den som står längre fram skymmer den bakom.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { cached, boxSprite, tablePlate, pizzaSprite } from '../pizza-art.js';
import { owns } from '../kop.js';
import { drawPerson, makeLook } from '../core/people.js';
import { WALK_SEQ } from '../walker.js';

const W = 384, H = 216;
export const ROOF0 = 12, CORN = 40, BAND = 80, GF = 84, WALL = 128, CURB = 160, ROAD0 = 162, ROAD1 = 196;
export const HATCH = { x0: 160, x1: 204, y0: 96, y1: 116 };
const LEDGE = 116;                       // luckans hylla (överkanten)
const BAKER = { x: 182, y: 132 };        // bagaren står inne i hålet, syns från midjan och upp
const QUEUE = [[182, 137], [167, 139], [153, 139], [139, 139], [125, 139], [111, 139]];
const LANES = [154, 157];                // trottoarens gångfiler (fötterna)
export const TABLES = [{ x: 248, y: 146 }, { x: 290, y: 146 }];
const POLE = 322;                       // stolpen i blomlådan som håller ljusslingan
const LAMP = { x: 356, y: 159 };
const BOARD = { x: 140, y: 150 };        // trottoarpratare

// ---------- bakgrunden ----------
const facadeOf = (x) => (x < 96 ? 'A' : x < 150 ? 'B' : x < 236 ? 'C' : x < 320 ? 'D' : 'E');
const PLASTER = { A: [0xc89a5a, 0xb08448], B: [0x7a9488, 0x64807a], D: [0x7a88a8, 0x66748e], E: [0xc08a8a, 0xa87474] };

function brick(x, y) {
  const row = (y / 5) | 0, ly = y % 5, off = row & 1 ? 6 : 0, lx = (x + off) % 12, bx = ((x + off) / 12) | 0;
  if (ly === 4 || lx === 11) return 0x3e2a2c;
  let c = [0x8e3a26, 0x7e3220, 0x9a4028, 0x6e2a1c][(hash(bx, row, 81) * 4) | 0];
  if (ly === 0) c = mix(c, 0xffd0b0, 0.08);
  return c;
}
function plaster(f, x, y) {
  const [a, b] = PLASTER[f];
  let c = mix(a, b, (y - CORN) / 88 + (bayer(x, y) - 0.5) * 0.18);
  const n = hash(x >> 1, y >> 1, 31);
  if (n < 0.05) c = mul(c, 0.92); else if (n > 0.97) c = mix(c, 0xffffff, 0.12);
  return c;
}
function wallAt(x, y) { const f = facadeOf(x); return f === 'C' ? brick(x, y) : plaster(f, x, y); }

// ett fönster i övervåningen: tänt (gardiner, lampa) eller mörkt med spegling
function window1(P, x, y, w, h, seed) {
  const lit = hash(seed, 3, 7) < 0.62, warm = hash(seed, 4, 7) < 0.8;
  P.rect(x - 1, y - 1, w + 2, h + 2, 0x2a2026);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c;
    if (lit) { c = mix(warm ? 0xffd890 : 0xc8e0ff, warm ? 0xe89a48 : 0x8aa8d8, j / h + (bayer(x + i, y + j) - 0.5) * 0.2); }
    else { c = mix(0x232a44, 0x141a2e, j / h); if (i + j === 3 || i + j === 4) c = 0x3a4468; }
    P.px(x + i, y + j, c);
  }
  if (lit) {
    const cur = hash(seed, 5, 7);
    if (cur < 0.5) { const cc = cur < 0.25 ? 0xd85a4a : 0xe8dcc0; for (let j = 0; j < h; j++) { P.px(x, y + j, cc); P.px(x + 1, y + j, mul(cc, 0.85)); P.px(x + w - 1, y + j, cc); P.px(x + w - 2, y + j, mul(cc, 0.85)); } }
    if (hash(seed, 6, 7) < 0.4) { const sx = x + (w >> 1); P.vl(sx, y, 3, 0x3a2a20); P.rect(sx - 2, y + 3, 5, 2, 0xfff0c0); }   // taklampa
  }
  P.vl(x + (w >> 1), y, h, 0x2a2026); P.hl(x, y + (h >> 1) - 1, w, 0x2a2026);   // spröjs
  P.rect(x - 2, y + h + 1, w + 4, 2, 0xd8d0c0); P.hl(x - 2, y + h + 2, w + 4, 0x8a8478);   // fönsterbräda
  if (hash(seed, 8, 7) < 0.3) {                                                              // blomlåda
    P.rect(x - 1, y + h - 1, w + 2, 3, 0x6a3a22);
    for (let i = 0; i < w + 2; i += 2) P.px(x - 1 + i, y + h - 2, [0xd84a5a, 0xf0d040, 0x4a9a4a, 0xe07ad0][(hash(seed, i, 9) * 4) | 0]);
  }
}

function paintStreet() {
  return cached('gata-bg', () => {
    const P = new Pix(W, H);
    // himlen ovanför taken (kväll, några stjärnor)
    for (let y = 0; y < ROOF0 + 6; y++) for (let x = 0; x < W; x++) {
      let c = mix(0x10142e, 0x3a2a5a, y / (ROOF0 + 6) + (bayer(x, y) - 0.5) * 0.12);
      if (hash(x, y, 3) > 0.992) c = 0xfff6d8;
      P.px(x, y, c);
    }
    // taken sedda ovanifrån: tegel, plåt och papp, mörkare längre bort
    const ROOFS = [[0, 96, 'tegel', 12], [96, 150, 'skiffer', 16], [150, 236, 'papp', 14], [236, 320, 'plat', 10], [320, 384, 'tegel', 14]];
    for (const [x0, x1, kind, top] of ROOFS) {
      const y0 = ROOF0 + (top - 12);
      for (let y = y0; y < CORN; y++) for (let x = x0; x < x1; x++) {
        const k = (y - y0) / (CORN - y0);
        let c;
        if (kind === 'tegel') { const ly = (y - y0) % 4, lx = (x + (((y - y0) >> 2) & 1) * 3) % 6; c = ly === 3 ? 0x4a2018 : lx === 5 ? 0x5a2a1e : mix(0x7a3424, 0xa84a30, ly / 3); }
        else if (kind === 'skiffer') { const ly = (y - y0) % 3, lx = (x + (((y - y0) / 3 | 0) & 1) * 2) % 5; c = ly === 2 || lx === 4 ? 0x23262e : mix(0x3a4050, 0x4a5060, hash(x / 5 | 0, y / 3 | 0, 4)); }
        else if (kind === 'plat') { c = (x - x0) % 7 === 0 ? 0x8a9098 : (x - x0) % 7 === 1 ? 0x4a5058 : 0x6a7078; }
        else { c = mix(0x34323a, 0x2a282e, hash(x, y, 6)); if (hash(x, y, 7) < 0.05) c = 0x46444c; }
        c = mul(c, 0.55 + k * 0.45);
        P.px(x, y, c);
      }
      if (y0 > ROOF0) for (let y = ROOF0; y < y0; y++) for (let x = x0; x < x1; x++) P.px(x, y, mix(0x10142e, 0x3a2a5a, y / (ROOF0 + 6)));
    }
    // skorstenar och ventiler
    for (const [cx, cy] of [[24, 20], [128, 22], [262, 18], [350, 22]]) { P.rect(cx, cy, 8, 12, 0x6a3a2a); P.hl(cx, cy, 8, 0x9a5a40); P.rect(cx - 1, cy - 2, 10, 2, 0x3a2a26); }
    P.rect(300, 30, 10, 6, 0x8a9098); P.hl(300, 30, 10, 0xc0c8d0);
    // taklisten
    for (let x = 0; x < W; x++) { P.px(x, CORN, 0x1e1a22); P.px(x, CORN + 1, 0xb8b0a4); P.px(x, CORN + 2, 0x8a8478); P.px(x, CORN + 3, 0x4a4450); }
    // fasaderna
    for (let y = CORN + 4; y < WALL; y++) for (let x = 0; x < W; x++) P.px(x, y, wallAt(x, y));
    for (const xb of [96, 150, 236, 320]) { P.vl(xb, CORN + 4, WALL - CORN - 4, 0x2a2026); P.vl(xb + 1, CORN + 4, WALL - CORN - 4, mix(wallAt(xb + 1, 90), 0xffffff, 0.15)); }
    // övervåningens fönster
    let s = 1;
    for (const [x0, x1] of [[0, 96], [96, 150], [150, 236], [236, 320], [320, 384]]) {
      const n = Math.max(1, Math.round((x1 - x0) / 30)), step = (x1 - x0) / n;
      for (let i = 0; i < n; i++) window1(P, Math.round(x0 + step * i + step / 2 - 7), 52, 14, 20, s++);
    }
    // gördelbandet mellan våningarna
    for (let x = 0; x < W; x++) { P.px(x, BAND, 0xc8c0b0); P.px(x, BAND + 1, 0xa8a090); P.px(x, BAND + 2, 0x7a7468); P.px(x, BAND + 3, 0x3a3440); }

    // A: kiosken, nedfälld jalusi med klotter
    P.rect(10, 87, 76, 7, 0x1e2a3a); P.box(10, 87, 76, 7, 0x0e1420);
    for (let i = 0; i < 9; i++) P.rect(16 + i * 8, 89, 5, 3, i % 3 === 0 ? 0xf0c040 : 0x4a6a9a);
    for (let y = 95; y < WALL; y++) for (let x = 12; x < 84; x++) {
      let c = (y - 95) % 3 === 2 ? 0x5a5c64 : mix(0x9a9ca4, 0x7a7c84, (y - 95) / 33);
      P.px(x, y, c);
    }
    for (let i = 0; i < 70; i++) {                         // klottret: en taggad krumelur
      const t = i / 70, x = 22 + t * 48, y = 110 + Math.sin(t * 14) * 6 + Math.sin(t * 5) * 3;
      P.rect(x, y, 2, 2, t < 0.5 ? 0xe85aa8 : 0x5ad8e8);
    }
    P.box(11, 94, 74, WALL - 94, 0x2a2a32);
    // B: portuppgång med lykta och husnummer
    P.rect(110, 94, 24, 34, 0x2a1a14); P.rect(112, 96, 20, 32, 0x2e5a44); P.hl(112, 96, 20, 0x4a7a60);
    P.rect(114, 98, 16, 6, 0xffd890); P.vl(122, 98, 6, 0x2e5a44);
    P.rect(114, 107, 7, 19, 0x285038); P.rect(123, 107, 7, 19, 0x285038); P.px(121, 116, 0xd8b24a); P.px(123, 116, 0xd8b24a);
    P.rect(139, 96, 4, 5, 0xfff0b0); P.box(138, 95, 6, 7, 0x2a2026); P.ell(141, 100, 14, 16, 0xffe0a0, 0.18, 4);
    P.rect(100, 96, 7, 5, 0x2a4a8a); P.px(102, 98, 0xffffff); P.px(104, 98, 0xffffff);
    // C: hålet i väggen. Luckan (insidan: varmt kakel, ugnens glöd, kartonger på hyllan)
    const { x0: hx0, x1: hx1, y0: hy0, y1: hy1 } = HATCH;
    for (let y = hy0; y < hy1; y++) for (let x = hx0; x < hx1; x++) {
      const ly = (y - hy0) % 4, lx = (x - hx0) % 5;
      let c = ly === 3 || lx === 4 ? 0xc8b88a : 0xf4e8c4;
      c = mix(c, 0xffa050, 0.25 + 0.2 * (y - hy0) / (hy1 - hy0));
      const g = Math.hypot((x - 196) / 14, (y - 110) / 10);   // ugnens sken nere till höger
      if (g < 1) c = mix(c, 0xff6a2a, (1 - g) * 0.6);
      P.px(x, y, c);
    }
    P.rect(188, 103, 16, 10, 0x2a2a32); P.rect(190, 106, 12, 5, 0x3a1008); P.hl(190, 108, 12, 0xff7a2a); P.hl(188, 103, 16, 0x8a9098);  // ugnen
    P.rect(162, 99, 14, 2, 0x8a6a4a); for (let i = 0; i < 3; i++) P.rect(163 + i * 4, 96 - i, 4, 3 + i, 0xdcb478);          // hyllan + kartonger
    P.box(hx0 - 2, hy0 - 2, hx1 - hx0 + 4, hy1 - hy0 + 3, 0x2a1a14); P.box(hx0 - 1, hy0 - 1, hx1 - hx0 + 2, hy1 - hy0 + 2, 0x6a4a3a);
    // dörren bredvid
    P.rect(212, 92, 20, 36, 0x2a1a14); P.rect(214, 94, 16, 34, 0x5a3424); P.hl(214, 94, 16, 0x7a4a30);
    P.rect(216, 97, 12, 9, 0xf0b060); P.box(216, 97, 12, 9, 0x2a1a10); P.px(227, 114, 0xd8b24a); P.px(227, 115, 0xb8922a);
    // D: tvättomaten, kallt ljus och tre maskiner
    for (let y = 92; y < 125; y++) for (let x = 244; x < 314; x++) P.px(x, y, mix(0xe4f2ff, 0xa8c8e8, (y - 92) / 33 + (bayer(x, y) - 0.5) * 0.12));
    for (let i = 0; i < 4; i++) {
      const mx = 250 + i * 16;
      P.rect(mx, 106, 14, 18, 0xf4f6f8); P.hl(mx, 106, 14, 0xffffff); P.vl(mx + 13, 106, 18, 0xc8ccd0);
      for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const r = Math.hypot(i, j); if (r <= 5.2) P.px(mx + 7 + i, 116 + j, r > 3.6 ? 0x3a4a6a : j < 0 ? 0xa8c8e8 : 0x6a90c0); }
      P.px(mx + 5, 114, 0xffffff);
      P.rect(mx + 2, 108, 4, 2, 0x6a7a8a);
    }
    P.rect(244, 94, 70, 7, 0x2a4a8a); for (let i = 0; i < 5; i++) { const bx = 256 + i * 12; P.rect(bx, 96, 6, 3, 0xffffff); P.px(bx + 2, 95, 0xffffff); P.px(bx + 3, 95, 0xffffff); }  // skylt med skjortor
    P.box(242, 90, 74, 36, 0x2a2026); P.box(243, 91, 72, 34, 0x8a96a8); P.vl(279, 92, 33, 0x8a96a8);
    P.ell(279, 140, 50, 12, 0xc8e4ff, 0.12, 4);
    // E: stängd butik med mörkt skyltfönster, stuprör
    P.rect(332, 94, 44, 32, 0x2a2026);
    for (let y = 96; y < 124; y++) for (let x = 334; x < 374; x++) { let c = mix(0x1a2036, 0x10142a, (y - 96) / 28); if ((x - y + 400) % 23 < 2) c = 0x2a3456; P.px(x, y, c); }
    P.rect(334, 112, 40, 12, 0x2a2230); for (let i = 0; i < 4; i++) P.rect(338 + i * 9, 106 - (i & 1) * 3, 6, 6 + (i & 1) * 3, [0x6a4a8a, 0x8a6a3a, 0x3a6a5a, 0x8a3a3a][i]);
    P.vl(322, CORN + 4, WALL - CORN - 4, 0x5a5c66); P.vl(323, CORN + 4, WALL - CORN - 4, 0x8a8c96);
    // sockeln längs husen
    for (let x = 0; x < W; x++) { P.px(x, WALL - 2, mul(wallAt(x, WALL - 2), 0.6)); P.px(x, WALL - 1, 0x2a2630); }
    // trottoaren (plattor, slagskugga närmast husen)
    for (let y = WALL; y < CURB; y++) for (let x = 0; x < W; x++) {
      const lx = x % 16, ly = (y - WALL) % 10, tx = (x / 16) | 0, ty = ((y - WALL) / 10) | 0;
      let c = lx === 15 || ly === 9 ? 0x3e3c46 : mix(0x5e5c68, 0x54525e, hash(tx, ty, 41));
      if (hash(x, y, 42) < 0.03) c = mul(c, 0.88);
      if (y < WALL + 4) c = mul(c, 0.7 + (y - WALL) * 0.075);
      P.px(x, y, c);
    }
    // gatstenskanten och gatan
    for (let x = 0; x < W; x++) { P.px(x, CURB, 0xa8a4b0); P.px(x, CURB + 1, 0x6a6672); }
    for (let y = ROAD0; y < ROAD1; y++) for (let x = 0; x < W; x++) {
      let c = mix(0x2c2c36, 0x24242e, hash(x, y, 5));
      if (hash(x, y, 7) < 0.02) c = 0x3a3a46;
      if (y === ROAD0 + 1) c = 0x1c1c24;
      if (y >= 178 && y <= 179 && ((x / 10) | 0) % 2 === 0) c = 0xb8b090;   // mittlinjen
      P.px(x, y, c);
    }
    P.ell(96, 186, 6, 2, 0x4a4a58, 1, 1); P.ell(96, 186, 4, 1.4, 0x34343e, 1, 1);    // brunnslock
    for (let x = 0; x < W; x++) { P.px(x, ROAD1, 0x6a6672); P.px(x, ROAD1 + 1, 0xa8a4b0); }
    for (let y = ROAD1 + 2; y < H; y++) for (let x = 0; x < W; x++) {
      const lx = x % 16, ly = (y - ROAD1 - 2) % 10;
      P.px(x, y, lx === 15 || ly === 9 ? 0x3e3c46 : mix(0x5a5864, 0x504e5a, hash(x >> 4, (y - ROAD1) / 10 | 0, 43)));
    }
    // ljuset: luckans varma sken på trottoaren, uteserveringens slinga, lyktans pöl
    P.ell(182, 134, 44, 12, 0xffb060, 0.28, 5);
    P.ell(268, 144, 48, 12, 0xffd080, 0.14, 4);
    P.ell(LAMP.x, LAMP.y - 2, 38, 13, 0xffe8a0, 0.2, 5);
    P.ell(LAMP.x, 178, 30, 10, 0xffe8a0, 0.08, 3);
    // markisen över luckan: randig, sedd snett uppifrån, med tandad kappa
    for (let y = 85; y < 93; y++) for (let x = 154; x < 210; x++) {
      const k = (y - 85) / 8;
      let c = ((x - 154) / 7 | 0) & 1 ? 0xf4ece0 : 0xc8302a;
      P.px(x, y, mul(c, 0.68 + k * 0.32));
    }
    for (let x = 154; x < 210; x++) { const t = ((x - 154) % 7) < 4 ? 2 : 0, c = ((x - 154) / 7 | 0) & 1 ? 0xd8d0c4 : 0x9a2420; for (let y = 93; y < 94 + t; y++) P.px(x, y, c); }
    P.hl(153, 84, 58, 0x3a2a26);
    return P.flush();
  });
}

// luckans hylla (ritas framför bagaren) och ljusslingan
function paintLedge() {
  return cached('gata-hylla', () => {
    const P = new Pix(52, 8);
    P.rect(0, 0, 52, 3, 0xb8b0a4); P.hl(0, 0, 52, 0xe8e0d4); P.rect(0, 3, 52, 2, 0x7a7468); P.rect(2, 5, 48, 3, 0x2a2026, 0.4);
    return P.flush();
  });
}
const LIGHTS = (() => {
  const pts = [], a = [212, 92], b = [POLE, 98];
  for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 9)]); }
  return pts;
})();

function paintTable() {
  return cached('gata-bord', () => {
    const P = new Pix(30, 18);
    for (const lx of [3, 25]) { P.rect(lx, 6, 2, 11, 0x2a2a32); P.vl(lx, 6, 11, 0x6a6a78); }
    for (let y = 0; y < 7; y++) for (let x = 0; x < 30; x++) {
      let c = y < 5 ? mix(0xe8eef0, 0xc0ccd0, y / 5 + (bayer(x, y) - 0.5) * 0.15) : y === 5 ? 0x8a949a : 0x4a4a56;
      if (x === 0 || x === 29) c = 0x3a3a44;
      P.px(x, y, c);
    }
    P.hl(1, 0, 28, 0xffffff);
    return P.flush();
  });
}
function paintChair() {
  return cached('gata-stol', () => {
    const P = new Pix(14, 22);
    const a = 0x2a5a3a, hi = 0x4a8a5a, lo = 0x1a3a24;
    for (let x = 0; x < 14; x += 3) P.vl(x + 1, 0, 9, a);
    P.hl(0, 0, 14, hi); P.hl(0, 1, 14, a); P.hl(0, 8, 14, a);
    P.rect(0, 12, 14, 3, a); P.hl(0, 12, 14, hi); P.hl(0, 14, 14, lo);
    for (const lx of [1, 11]) P.rect(lx, 9, 2, 13, lo);
    return P.flush();
  });
}
function paintLamp() {
  return cached('gata-lykta', () => {
    const P = new Pix(18, 100);
    P.rect(7, 12, 3, 86, 0x2a2a32); P.vl(8, 12, 86, 0x4a4a56);
    P.rect(5, 95, 7, 5, 0x2a2a32);
    P.rect(2, 4, 13, 8, 0x3a3a44); P.rect(4, 8, 9, 4, 0xfff0b0); P.rect(1, 2, 15, 3, 0x2a2a32); P.px(8, 1, 0x2a2a32);
    return P.flush();
  });
}
function paintBoard() {
  return cached('gata-pratare', () => {
    const P = new Pix(18, 22);
    P.line(1, 21, 4, 0, 0x5a3a20); P.line(16, 21, 13, 0, 0x5a3a20);
    P.rect(3, 1, 12, 15, 0x23302a); P.box(3, 1, 12, 15, 0x8a5a34);
    for (let y = 4; y < 14; y += 3) for (let x = 5; x < 13; x++) if (hash(x, y, 2) < 0.7) P.px(x, y, y === 4 ? 0xf0c040 : 0xe8e4d8);
    P.ell(9, 13, 3, 1.6, 0xe0a040, 1, 1);
    return P.flush();
  });
}
const CAR_COL = [0xc8302a, 0x3a6ac0, 0xe8e4d8, 0x2a2a32, 0xf0b429, 0x46a35a, 0x8a8c96];
function paintCar(ci, right) {
  return cached(`gata-bil${ci}${right ? 'h' : 'v'}`, () => {
    const P = new Pix(46, 24);
    const c = CAR_COL[ci], dk = mul(c, 0.62), hi = mix(c, 0xffffff, 0.3);
    // taket sett snett uppifrån, rutorna, karossen, hjulen
    P.rect(12, 2, 22, 6, hi); P.hl(12, 2, 22, mix(c, 0xffffff, 0.5));
    for (let x = 10; x < 36; x++) for (let y = 8; y < 13; y++) P.px(x, y, (x === 22 || x === 23) ? dk : mix(0x3a4a6a, 0x8aa0c8, (y - 8) / 5));
    P.rect(2, 13, 42, 7, c); P.hl(2, 13, 42, hi); P.hl(2, 19, 42, dk); P.rect(4, 12, 6, 1, c); P.rect(36, 12, 6, 1, c);
    P.hl(22, 15, 2, dk);
    for (const wx of [10, 34]) { P.ell(wx, 20, 4, 3.5, 0x1a1a1e, 1, 1); P.rect(wx - 1, 19, 2, 2, 0x8a8c96); }
    const f = right ? 43 : 2, b = right ? 2 : 43;
    P.rect(f - (right ? 1 : 0), 14, 2, 2, 0xfff6c8); P.rect(b - (right ? 0 : 1), 14, 2, 2, 0xe02a2a);
    return P.flush();
  });
}

// ---------- livet på gatan ----------
const PIZZAS = [
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['skinka', 'ananas'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['champinjoner', 'paprika', 'lok'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: ['kebab', 'lok'], st: 3 },
  { sauce: 'tomat', cheese: 'mozzarella', tops: [], st: 3 },
];
const rnd = (a, b) => a + Math.random() * (b - a);
const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

// inredningen (s6, 0.7.4): inred() → lista med köpta id ('vaxter', 'lampor', 'bord', 'skylt'), ritas på gatan
const EXTRA_TABLE = { x: 108, y: 148 };
function drawOlive(ctx, x, y) {   // olivträd i terrakottakruka, fötterna (krukans botten) på y
  ctx.fillStyle = 'rgba(10,8,20,.3)'; ctx.fillRect(x - 6, y - 1, 12, 2);
  ctx.fillStyle = '#8a4428'; ctx.fillRect(x - 5, y - 8, 10, 8); ctx.fillStyle = '#b8603a'; ctx.fillRect(x - 5, y - 8, 10, 2); ctx.fillStyle = '#d8804a'; ctx.fillRect(x - 4, y - 8, 4, 1);
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 1, y - 20, 2, 12);
  ctx.fillStyle = '#2f5a34'; ctx.fillRect(x - 7, y - 30, 14, 11); ctx.fillRect(x - 5, y - 33, 10, 3);
  ctx.fillStyle = '#4a8a4a'; ctx.fillRect(x - 5, y - 31, 5, 4); ctx.fillRect(x + 1, y - 27, 4, 3);
  ctx.fillStyle = '#7ab86a'; ctx.fillRect(x - 4, y - 31, 2, 1);
}
function drawLantern(ctx, x, y, on) {   // vägglykta, toppen på y
  ctx.fillStyle = '#2a2a32'; ctx.fillRect(x - 4, y, 8, 1); ctx.fillRect(x, y - 3, 1, 3); ctx.fillRect(x - 3, y + 1, 7, 1); ctx.fillRect(x - 3, y + 9, 7, 2);
  ctx.fillStyle = on ? '#ffe08a' : '#c8a050'; ctx.fillRect(x - 2, y + 2, 5, 7); ctx.fillStyle = on ? '#fff6d0' : '#e0c080'; ctx.fillRect(x - 1, y + 3, 2, 3);
  ctx.fillStyle = '#2a2a32'; ctx.fillRect(x, y + 2, 1, 7);
  if (on) { ctx.fillStyle = 'rgba(255,220,140,.16)'; ctx.fillRect(x - 6, y - 1, 13, 14); }
}
function drawNeon(ctx, x, y, tm) {     // blad-skylt ut från väggen, övre vänstra hörnet x, y
  const flick = Math.sin(tm * 23) > 0.96 ? 0.35 : 1;
  ctx.fillStyle = '#2a2a32'; ctx.fillRect(x - 3, y + 5, 3, 1); ctx.fillRect(x - 3, y + 10, 3, 1);
  ctx.fillStyle = '#1e1622'; ctx.fillRect(x, y, 30, 16);
  ctx.globalAlpha = flick;
  ctx.fillStyle = 'rgba(255,90,176,.25)'; ctx.fillRect(x - 2, y - 2, 34, 20);
  ctx.fillStyle = '#ff5ab0'; ctx.fillRect(x + 1, y + 1, 28, 1); ctx.fillRect(x + 1, y + 14, 28, 1); ctx.fillRect(x + 1, y + 1, 1, 14); ctx.fillRect(x + 28, y + 1, 1, 14);
  // «PIZZA» i neon (3×5-bokstäver)
  const L = { P: ['111', '101', '111', '100', '100'], I: ['1', '1', '1', '1', '1'], Z: ['111', '001', '010', '100', '111'], A: ['010', '101', '111', '101', '101'] };
  let cx = x + 5;
  for (const ch of 'PIZZA') { const g = L[ch]; ctx.fillStyle = '#ffe08a'; g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') ctx.fillRect(cx + i, y + 5 + j, 1, 1); })); cx += g[0].length + 1; }
  ctx.globalAlpha = 1;
}

// p6 (0.8.2): Säsongspizzor – julskylten. En hängande träskylt över dörren med en pizza i tomteluva, granris med
// blinkande kulor längs markisen och en krans på dörren. Ljuset uppe till vänster, kontur i mörkare grannton.
const GRAN = ['#1e4a2a', '#2f6a3a', '#4a8a4a'];
function drawJul(ctx, tm) {
  const px = (x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };
  // granris längs markisens överkant, med kulor som blinkar i tur och ordning
  for (let x = 152; x < 212; x++) {
    const w = (x * 7) % 5;
    px(x, 83, GRAN[w < 2 ? 0 : 1]); px(x, 84, GRAN[w === 3 ? 2 : 1]); if (w !== 4) px(x, 85, GRAN[0]);
  }
  for (let i = 0; i < 8; i++) {
    const x = 155 + i * 7.5 | 0, on = Math.sin(tm * 2.4 - i * 0.9) > -0.3, c = ['#e8443a', '#ffd23f', '#fff8ec', '#4a9ae8'][i % 4];
    px(x, 86, on ? c : '#5a3a2a'); if (on) { ctx.fillStyle = 'rgba(255,220,140,.25)'; ctx.fillRect(x - 1, 85, 3, 3); }
  }
  // kransen på dörren (under dörrfönstret) med röd rosett
  const kx = 222, ky = 112;
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
    const r = Math.hypot(i, j);
    if (r > 4.4 || r < 2.2) continue;
    px(kx + i, ky + j, r > 3.7 ? GRAN[0] : (i + j) < 0 ? GRAN[2] : GRAN[1]);
  }
  for (const [i, j] of [[-3, -1], [2, -3], [3, 2], [-2, 3]]) px(kx + i, ky + j, '#e8443a');
  ctx.fillStyle = '#c8302a'; ctx.fillRect(kx - 2, ky + 3, 5, 2); px(kx - 2, ky + 5, '#8a1a1a'); px(kx + 2, ky + 5, '#8a1a1a'); px(kx, ky + 3, '#ff8a7a');
  // skylten: hänger i två kedjor från listen, snö på överkanten
  const x0 = 210, y0 = 82, w = 26, h = 15;
  ctx.fillStyle = '#2a2a32'; for (let y = 79; y < y0; y++) { if (y & 1) { px(x0 + 4, y, '#4a4a56'); px(x0 + w - 5, y, '#4a4a56'); } else { px(x0 + 4, y, '#2a2a32'); px(x0 + w - 5, y, '#2a2a32'); } }
  ctx.fillStyle = 'rgba(10,8,20,.35)'; ctx.fillRect(x0 + 1, y0 + h, w, 1);
  ctx.fillStyle = '#3a2214'; ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  ctx.fillStyle = '#a8743a'; ctx.fillRect(x0 + 1, y0 + 1, w - 2, 1); ctx.fillRect(x0 + 1, y0 + 1, 1, h - 2);
  ctx.fillStyle = '#6a4220'; for (const yy of [y0 + 6, y0 + 11]) ctx.fillRect(x0 + 2, yy, w - 4, 1);   // brädorna
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(x0 - 1, y0 - 1, w + 2, 2); ctx.fillStyle = '#d8e4f0'; ctx.fillRect(x0 - 1, y0 + 1, w + 2, 1);
  for (const sx of [3, 9, 15, 21]) px(x0 + sx, y0 + 2, '#fff8ec');
  // granruskor i hörnen
  for (const [gx, d] of [[x0 + 1, 1], [x0 + w - 2, -1]]) for (let k = 0; k < 4; k++) { px(gx + d * k, y0 + h - 2 - k, GRAN[1]); px(gx + d * k, y0 + h - 3 - k, GRAN[k & 1 ? 2 : 0]); px(gx + d * (k + 1), y0 + h - 2 - k, GRAN[0]); }
  px(x0 + 3, y0 + h - 4, '#e8443a'); px(x0 + w - 4, y0 + h - 4, '#e8443a');
  // pizzan i tomteluva
  const pz = pizzaSprite({ sauce: 'tomat', cheese: 'mozzarella', tops: ['salami'], st: 3 }, 'M');
  const pcx = x0 + (w >> 1), py = y0 + h - pz.height - 2;
  ctx.drawImage(pz, pcx - (pz.width >> 1), py);
  const hx = pcx - 4, hy = py - 4;   // luvan: röd kil åt höger, vit kant och tofs
  ctx.fillStyle = '#c8302a'; ctx.fillRect(hx + 1, hy + 1, 6, 2); ctx.fillRect(hx + 3, hy, 4, 1); ctx.fillStyle = '#e8443a'; ctx.fillRect(hx + 2, hy + 1, 2, 1);
  px(hx + 7, hy + 1, '#c8302a'); px(hx + 8, hy + 2, '#8a1a1a');
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(hx, hy + 3, 8, 1); px(hx + 9, hy + 3, '#fff8ec'); px(hx + 9, hy + 2, '#fff8ec');
}

export function makeStreet(bakerLook, inred = () => []) {
  let tm = 0, seq = 0, spawnT = 0.3, carT = rnd(2, 5), serveT = 0, serving = null;
  const peds = [], cars = [], queue = [];
  const seats = TABLES.flatMap((t) => [-1, 1].map((side) => ({ t, side, x: t.x + side * 7, y: t.y - 6, ax: t.x + side * 21, dir: 'down', who: null })));

  function add(p) { p.id = seq++; p.look = p.look || makeLook(); p.speed = p.speed || rnd(22, 30); peds.push(p); return p; }
  function exitPath(p, x, y) {
    const lane = LANES[(Math.random() * 2) | 0], toRight = Math.random() < 0.5;
    if (Math.random() < 0.2) return [[x, lane], [x + rnd(-30, 30), H + 44]];   // korsar gatan och försvinner nedåt
    return [[x, lane], [toRight ? W + 16 : -16, lane]];
  }
  function spawn(first) {
    const r = Math.random(), fromLeft = Math.random() < 0.5, lane = LANES[(Math.random() * 2) | 0];
    const sx = first ? rnd(20, 360) : fromLeft ? -14 : W + 14;
    if (r < 0.5 && queue.length < QUEUE.length) {         // vill ha pizza
      const p = add({ x: sx, y: lane, state: 'toq', path: [] });
      if (Math.random() < 0.25 && !first) { p.x = rnd(60, 300); p.y = H + 44; }   // kommer över gatan
      queue.push(p);
      return;
    }
    add({ x: sx, y: lane, state: 'pass', path: [[fromLeft ? W + 16 : -16, lane]] });
  }
  for (let i = 0; i < 4; i++) spawn(true);
  // en gäst sitter redan och äter när skärmen öppnas
  { const s = seats[1]; const p = add({ x: s.x, y: s.y, state: 'eat', eatT: 9, seat: s, pz: PIZZAS[0], dir: s.dir }); s.who = p; }

  function step(p, dt) {
    if (!p.path.length) return true;
    const [tx, ty] = p.path[0], dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), sp = p.speed * dt;
    if (d <= sp) { p.x = tx; p.y = ty; p.path.shift(); return !p.path.length; }
    p.x += dx / d * sp; p.y += dy / d * sp; p.dir = dirOf(dx, dy); p.moving = true;
    return false;
  }

  function update(dt) {
    tm += dt;
    spawnT -= dt;
    if (spawnT <= 0) { spawn(false); spawnT = rnd(1.4, 3.2); }
    carT -= dt;
    if (carT <= 0) {
      const right = Math.random() < 0.5;
      cars.push({ ci: (Math.random() * CAR_COL.length) | 0, right, x: right ? -50 : W + 50, y: right ? 193 : 177, v: rnd(48, 70) });
      carT = rnd(5, 11);
    }
    for (const c of cars) c.x += (c.right ? 1 : -1) * c.v * dt;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].x < -60 || cars[i].x > W + 60) cars.splice(i, 1);

    // kön: var och en går mot sin plats, den första beställer
    queue.forEach((p, i) => {
      const [qx, qy] = QUEUE[i];
      if (p.state === 'toq' || p.state === 'q') {
        if (Math.abs(p.x - qx) > 0.5 || Math.abs(p.y - qy) > 0.5) {
          // från gatan: gå först upp till trottoaren, sedan till platsen
          // från gatan: först upp på trottoaren; längs trottoaren i gångfilen, sist in till platsen
          if (p.y > CURB + 2) p.path = [[p.x, LANES[1]]];
          else if (Math.abs(p.x - qx) > 4 && Math.abs(p.y - qy) > 3) p.path = [[qx, p.y]];
          else p.path = [[qx, qy]];
          step(p, dt);
        } else { p.state = 'q'; p.dir = i === 0 ? 'up' : 'right'; p.moving = false; }
      }
    });
    const front = queue[0];
    if (front && front.state === 'q' && !serving) { serving = front; serveT = 0; front.state = 'order'; front.dir = 'up'; }
    if (serving) {
      serveT += dt;
      if (serveT > 3.6) {
        const p = serving; serving = null; queue.shift();
        p.pz = PIZZAS[(Math.random() * PIZZAS.length) | 0];
        const free = seats.filter((s) => !s.who);
        if (free.length && Math.random() < 0.55) {
          const s = free[(Math.random() * free.length) | 0]; s.who = p; p.seat = s; p.state = 'toseat';
          p.path = [[s.ax, LANES[0]], [s.ax, s.y], [s.x, s.y]];
        } else { p.state = 'leave'; p.box = (Math.random() * 9 | 0) + 1; p.path = exitPath(p, p.x, p.y); }
      }
    }
    for (const p of peds) {
      p.moving = false;
      if (p.state === 'pass' || p.state === 'leave') { if (step(p, dt)) p.gone = true; }
      else if (p.state === 'toseat') { if (step(p, dt)) { p.state = 'eat'; p.eatT = rnd(8, 14); p.dir = p.seat.dir; } }
      else if (p.state === 'eat') {
        p.eatT -= dt;
        if (p.eatT <= 0) {
          const s = p.seat; s.who = null; p.seat = null; p.state = 'leave';
          p.path = [[s.ax, s.y], ...exitPath(p, s.ax, LANES[0])];
        }
      }
    }
    for (let i = peds.length - 1; i >= 0; i--) if (peds[i].gone) peds.splice(i, 1);
  }

  function draw(ctx) {
    ctx.drawImage(paintStreet(), 0, 0);
    // bagaren i luckan: vänder sig mot ugnen, kommer tillbaka med kartongen
    const turned = serving && serveT > 0.5 && serveT < 2.0;
    const withBox = serving && serveT >= 2.0;
    ctx.save(); ctx.beginPath(); ctx.rect(HATCH.x0, HATCH.y0, HATCH.x1 - HATCH.x0, HATCH.y1 - HATCH.y0); ctx.clip();
    const bx = BAKER.x + (turned ? 6 : 0);
    drawPerson(ctx, bx, BAKER.y, bakerLook, turned ? 'up' : 'down', withBox ? 9 : Math.sin(tm * 2) > 0.94 ? 4 : 0);
    ctx.restore();
    ctx.drawImage(paintLedge(), HATCH.x0 - 4, LEDGE);
    if (withBox && serveT > 2.3) { const sp = boxSprite('P'); ctx.drawImage(sp, BAKER.x - (sp.width >> 1), LEDGE - sp.height + 1); }
    // ljusslingan (blinkar lite)
    ctx.fillStyle = '#1e1a22';
    for (let i = 0; i < LIGHTS.length - 1; i++) { const [ax, ay] = LIGHTS[i], [bx2, by] = LIGHTS[i + 1]; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(ax + (bx2 - ax) * k / 6), Math.round(ay + (by - ay) * k / 6), 1, 1); }
    LIGHTS.forEach(([lx, ly], i) => {
      const on = Math.sin(tm * 3 + i * 1.7) > -0.8;
      ctx.fillStyle = on ? ['#ffe08a', '#ff9a6a', '#fff2c8'][i % 3] : '#8a6a3a'; ctx.fillRect(lx, ly + 1, 1, 2);
      if (on) { ctx.fillStyle = 'rgba(255,220,140,.22)'; ctx.fillRect(lx - 1, ly, 3, 4); }
    });

    const list = [];
    const own = inred() || [];
    if (owns('vinter')) drawJul(ctx, tm);
    if (own.includes('skylt')) drawNeon(ctx, 208, 58, tm);
    if (own.includes('lampor')) { drawLantern(ctx, 154, 92, Math.sin(tm * 2.1) > -0.95); drawLantern(ctx, 210, 92, Math.sin(tm * 1.7 + 1) > -0.95); }
    if (own.includes('vaxter')) for (const ox of [232, 338]) list.push({ fy: 156, draw: () => drawOlive(ctx, ox, 156) });
    if (own.includes('bord')) {
      for (const side of [-1, 1]) list.push({ fy: EXTRA_TABLE.y - 6.5, draw: () => ctx.drawImage(paintChair(), EXTRA_TABLE.x + side * 7 - 7, EXTRA_TABLE.y - 26) });
      list.push({ fy: EXTRA_TABLE.y, draw: () => ctx.drawImage(paintTable(), EXTRA_TABLE.x - 15, EXTRA_TABLE.y - 17) });
    }
    list.push({ fy: LAMP.y, draw: () => ctx.drawImage(paintLamp(), LAMP.x - 9, LAMP.y - 99) });
    list.push({ fy: BOARD.y, draw: () => ctx.drawImage(paintBoard(), BOARD.x - 9, BOARD.y - 21) });
    // stolpen som håller slingan, och blomlådorna
    for (const px of [214, POLE]) list.push({ fy: 158, draw: () => {
      if (px === POLE) { ctx.fillStyle = '#2a2a32'; ctx.fillRect(px - 1, 97, 2, 54); ctx.fillStyle = '#4a4a56'; ctx.fillRect(px - 1, 97, 1, 54); }
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(px - 8, 151, 16, 7); ctx.fillStyle = '#7a5232'; ctx.fillRect(px - 8, 151, 16, 1);
      ctx.fillStyle = '#2f6a3a'; for (let i = 0; i < 8; i++) ctx.fillRect(px - 7 + i * 2, 147 - ((i * 5) % 3), 2, 4 + ((i * 5) % 3));
      ctx.fillStyle = '#e85a6a'; ctx.fillRect(px - 4, 147, 1, 1); ctx.fillRect(px + 3, 146, 1, 1);
    } });
    for (const s of seats) list.push({ fy: s.y - 0.5, draw: () => ctx.drawImage(paintChair(), s.x - 7, s.y - 20) });
    for (const t of TABLES) list.push({ fy: t.y, draw: () => {
      ctx.drawImage(paintTable(), t.x - 15, t.y - 17);
      for (const s of seats) if (s.t === t && s.who && s.who.state === 'eat') {
        const sp = tablePlate(s.who.pz, s.who.eatT < 3);
        ctx.drawImage(sp, s.x - (sp.width >> 1), t.y - 19);
      }
    } });
    for (const c of cars) list.push({ fy: c.y + 4, draw: () => {
      const sp = paintCar(c.ci, c.right), x = Math.round(c.x) - 23;
      ctx.fillStyle = 'rgba(10,8,20,.3)'; ctx.fillRect(x + 2, c.y - 2, 42, 4);
      ctx.drawImage(sp, x, c.y - 22);
    } });
    for (const p of peds) list.push({ fy: p.y, draw: () => {
      const seated = p.state === 'eat';
      const carry = !!p.box && p.state === 'leave';
      const ph = tm * 8.5 + p.id * 0.37;
      const frame = seated ? (Math.sin(tm * 1.3 + p.id) > -0.2 ? 6 : 5) : carry ? (p.moving ? [7, 9, 8, 9][Math.floor(ph) % 4] : 9) : p.moving ? WALK_SEQ[Math.floor(ph) % 4] : (Math.sin(tm * 1.7 + p.id) > 0.93 ? 4 : 0);
      const box = carry && (() => { const sp = boxSprite(p.box); ctx.drawImage(sp, Math.round(p.x) - (sp.width >> 1) + (p.dir === 'right' ? 6 : p.dir === 'left' ? -6 : 0), Math.round(p.y) - 12 - (sp.height - 1)); });
      if (box && p.dir === 'up') box();
      drawPerson(ctx, p.x, p.y, p.look, p.dir || 'down', frame);
      if (box && p.dir !== 'up') box();
    } });
    list.sort((a, b) => a.fy - b.fy).forEach((d) => d.draw());
  }
  return { update, draw, _debug: { peds, queue, seats, cars } };
}

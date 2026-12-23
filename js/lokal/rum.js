// RUMMET: väggar, golv, hyllor, pass och menytavla för de tre lokalerna.
// 1 Hålet i väggen: gulmålad puts med tegel som tittar fram, kakel med lagade plattor, schackrutig linoleum.
// 2 Kvarterspizzerian: vit puts, majolikabård, blankt vitt kakel, terrakottagolv, ockragul matsal.
// 3 Trattorian: olivgrönt kakel, mässingslist, ljust stengolv med röda rutor, tomatröd matsal.
import { Pix, SMALL, text, textW } from '../core/floor-pix.js';
import { pizzaSprite, perfect } from '../pizza-art.js';
import { F, LINJE, mix, mul, hash, sak, platta, ror, klot, karta, lov } from '../rita.js';
import { FW, FH, WALL_B, KX1, OV, PASS, ISL, MENU, TUBES, menuLayout } from '../room.js';
import { elugn, stenugn } from './ugn.js';
import { t } from '../i18n.js';

// ---------- väggarna ----------
const tegelsten = (x, y) => { const r = Math.floor(y / 5), u = x + (r & 1 ? 5 : 0), h = hash(Math.floor(u / 10), r, 3); return y % 5 === 4 || u % 10 === 9 ? 0xb8a088 : F.tegel[y % 5 === 0 ? 0 : h < 0.35 ? 2 : 1]; };
// hål i putsen (steg 1): oregelbundna ovaler där teglet syns
const HAL = [[84, 36, 11, 8], [184, 31, 13, 6], [30, 66, 0, 0]];
const kakel = (x, y, bw, bh, r, fog, x0 = 0) => {
  const ix = Math.floor((x - x0) / bw), lx = (x - x0) - ix * bw, iy = Math.floor(y / bh), ly = y - iy * bh;
  if (lx === bw - 1 || ly === bh - 1) return fog;
  if (ly === 0 || lx === 0) return r[0];
  if (ly === bh - 2 || lx === bw - 2) return r[2];
  return hash(ix, iy, 9) < 0.16 ? mix(r[1], r[2], 0.4) : r[1];
};
// majolikan: en blomma på 10 × 8 bildpunkter som upprepas
const MAJ = ['bbwwggwwbb', 'bwwgyygwwb', 'wwbgyygbww', 'wbbbggbbbw', 'wbbbggbbbw', 'wwbgyygbww', 'bwwgyygwwb', 'bbwwggwwbb'];
const MP = { b: F.majblå[2], w: F.gradde[0], g: F.massing[1], y: F.tomat[1] };
function koksvagg(n, x, y) {
  if (y >= 81) return n === 1 ? [F.sten[2], F.sten[3], 0x4e403c][y - 81] : [F.valnot[0], F.valnot[2], F.valnot[4]][y - 81];
  if (n === 1) {
    if (y >= 48) { const g = hash(Math.floor(x / 9), Math.floor((y - 48) / 7), 12); return kakel(x, y - 48, 9, 7, g < 0.05 ? F.mynta : g > 0.96 ? F.majblå : [0xfffaea, 0xf2e6c8, 0xdccaa2], 0xb8a684); }
    if (y >= 45) return [F.mynta[1], F.mynta[2], F.mynta[3]][y - 45];
    for (const [hx, hy, a, b] of HAL) {
      if (!a) continue;
      const d = Math.hypot((x - hx) / a, (y - hy) / b) + (hash(x >> 1, y >> 1, 8) - 0.5) * 0.24;
      if (d < 0.86) return tegelsten(x, y); if (d < 1) return y > hy ? 0xfaf0d0 : 0xb89a68;
    }
    return y < 25 ? 0xcdb27c : y < 40 ? 0xf0d69a : 0xe6c886;
  }
  if (n === 2) {
    if (y < 35) return y < 24 ? 0xe2d2b4 : 0xf8ecd2;
    if (y === 35 || y === 46) return F.valnot[1]; if (y === 36 || y === 45) return F.majblå[3];
    if (y < 45) return MP[MAJ[y - 37][x % 10]];
    const r = Math.floor((y - 47) / 5); return kakel(x + (r & 1 ? 5 : 0), y - 47, 10, 5, [0xffffff, 0xf8f4ec, 0xdcd8d0], 0xbcb4a8);
  }
  if (y < 31) return y < 24 ? 0xd8c09a : 0xf4e2c0;
  if (y < 34) return [F.massing[0], F.massing[2], F.massing[4]][y - 31];
  const r = Math.floor((y - 34) / 6), c = Math.floor((x + (r & 1 ? 4 : 0)) / 8), h = hash(c, r, 17);
  return kakel(x + (r & 1 ? 4 : 0), y - 34, 8, 6, h < 0.3 ? [0xa8cc90, 0x7aa870, 0x5a8a5c] : h < 0.62 ? [0x98c088, 0x6a9c68, 0x4c7e54] : [0x8cb488, 0x5e9064, 0x447450], 0x365c44);
}
function matsalsvagg(n, x, y) {
  if (n === 1) return y >= 80 ? [F.ek[1], F.ek[2], F.ek[3], F.ek[4]][y - 80] : ((x - KX1) % 12) < 6 ? 0xf4e2b8 : (x - KX1) % 12 === 6 || (x - KX1) % 12 === 11 ? 0xd2bc90 : 0xe2cea0;
  const puts = n === 2 ? [0xf8cc88, 0xecb46c, 0xd89a54] : [0xe88868, 0xd66a50, 0xb84e42], panel = n === 2 ? F.basil : F.valnot;
  if (y < 72) return y < 24 ? puts[2] : hash(x >> 3, y >> 2, 21) < 0.08 ? puts[0] : puts[1];
  if (y < 75) return [F.gradde[0], F.gradde[2], F.gradde[4]][y - 72];
  if (y >= 81) return [panel[2], panel[3], panel[4]][y - 81];
  const lx = (x - KX1) % 14; return lx === 0 ? panel[4] : lx === 1 ? panel[1] : y === 75 || y === 80 ? panel[4] : panel[3];
}

// ---------- golven ----------
function golv(n, x, y) {
  const v = y - WALL_B;
  if (n === 1) {
    const W = 20, H = 12, ix = Math.floor(x / W), iy = Math.floor(v / H), lx = x % W, ly = v % H, m = (ix + iy) & 1, h = hash(ix, iy, 5);
    const r = m ? [0xc4d0b0, 0xaebc9c, 0x94a486] : [0xf4ead0, 0xe6dabc, 0xcabc9c];
    if (lx === W - 1 || ly === H - 1) return r[2];
    if (lx === 0 || ly === 0) return r[0];
    if (h < 0.018 && lx + ly > W + 3) return lx + ly === W + 4 ? 0x7a6e5c : 0x9a8c74;    // ett avbrutet hörn
    if (h > 0.9 && ly > 3 && ly < 7 && lx > 4 && lx < 14 && (ly !== 4 || lx < 11)) return mix(r[1], r[2], 0.55);   // sliten fläck
    return r[1];
  }
  if (n === 2) {
    // stora fyrkantiga lerplattor med ljus fog, lugna nog att figurerna syns
    const W = 22, H = 13, iy = Math.floor(v / H), ix = Math.floor(x / W), lx = x % W, ly = v % H, h = hash(ix, iy, 5);
    if (lx === W - 1 || ly === H - 1) return 0xb87a58;
    const r = h < 0.25 ? [0xeeb488, 0xe09c70, 0xd08a60] : h < 0.75 ? [0xe8aa7e, 0xd89266, 0xc88058] : [0xe2a074, 0xd0885e, 0xc07850];
    return lx === 0 || ly === 0 ? r[0] : lx === W - 2 || ly === H - 2 ? r[2] : r[1];
  }
  const W = 24, H = 14, ix = Math.floor(x / W), iy = Math.floor(v / H), lx = x - ix * W, ly = v - iy * H, dx = Math.min(lx, W - lx), dy = Math.min(ly, H - ly), h = hash(ix, iy, 5);
  if (dx * 0.62 + dy < 2.7) return dx * 0.62 + dy < 1.9 ? (ly < 3 ? F.tomat[1] : F.tomat[2]) : F.tomat[3];   // den lilla röda rutan i hörnen
  if (lx === 0 || ly === 0) return 0xc0a684;
  if (lx === 1 || ly === 1) return 0xfffaec;
  if (Math.abs((lx - 5) * 0.5 + h * 9 - ly) < 0.5 && h > 0.45 && lx > 4 && lx < 18) return 0xe2ceac;   // ådring
  return h < 0.4 ? 0xf0e0c4 : 0xf6e9d0;
}

export function paintRoom(stage, menu, guld = false) {
  const P = new Pix(FW, FH), n = Math.min(3, stage);
  const bjalke = n === 1 ? F.sten : F.valnot;
  for (let x = 0; x < FW; x++) { P.px(x, 18, bjalke[1]); P.px(x, 19, bjalke[2]); P.px(x, 20, bjalke[2]); P.px(x, 21, bjalke[4]); }
  for (let y = 22; y < WALL_B; y++) for (let x = 0; x < FW; x++) P.px(x, y, x < KX1 ? koksvagg(n, x, y) : matsalsvagg(n, x, y));
  for (let y = WALL_B; y < FH; y++) for (let x = 0; x < FW; x++) { const c = golv(n, x, y); P.px(x, y, y < WALL_B + 2 ? mul(c, 0.72) : y < WALL_B + 4 ? mul(c, 0.86) : c); }
  // pelaren mellan köket och matsalen
  sak(P, KX1, 22, 10, 61, (Q) => { const r = n === 1 ? F.sten : F.gradde; ror(Q, 1, 0, 8, 61, r); platta(Q, 0, 0, 10, 4, r); platta(Q, 0, 56, 10, 5, r); Q.hl(1, 5, 8, r[3]); Q.hl(1, 54, 8, r[3]); });
  // slagskuggor på golvet
  P.darken(ISL.x0 + 2, ISL.base, ISL.x1 - ISL.x0 + 1, 2, 0.66); P.darken(ISL.x0 + 5, ISL.base + 2, ISL.x1 - ISL.x0 - 4, 1, 0.82);
  P.darken(PASS.x0, PASS.base, PASS.x1 - PASS.x0 + 2, 2, 0.72);
  hyllor(P, n);
  if (n === 1) { proppskap(P); elugn(P, guld); } else { spadar(P); stenugn(P, n === 3, guld); }
  passet(P, n);
  sopor(P);
  menytavla(P, n, menu);
  if (n === 1) for (const tb of TUBES) { P.vl(tb.x + 6, 18, 4, F.sten[4]); P.vl(tb.x + tb.w - 7, 18, 4, F.sten[4]); sak(P, tb.x, 22, tb.w, 3, (Q) => { Q.rect(0, 0, tb.w, 3, F.stal[1]); Q.hl(0, 2, tb.w, F.stal[3]); }); }
  P.box(0, 0, FW, FH, LINJE);
  const cv = P.flush(), c2 = cv.getContext('2d'), L = menuLayout(menu);
  if (L.cols === 1) menu.forEach((p, i) => c2.drawImage(pizzaSprite(perfect(p), 'M'), MENU.x + 4, MENU.y + 10 + i * L.pitch));   // två kolumner: ingen plats för bilderna
  return cv;
}

// ---------- hyllorna till vänster ----------
const burk = (P, x, y, r) => sak(P, x, y, 6, 8, (Q) => { ror(Q, 0, 0, 6, 8, r); Q.hl(0, 0, 6, F.stal[1]); Q.hl(0, 7, 6, F.stal[3]); Q.rect(1, 2, 4, 3, F.gradde[0]); Q.rect(2, 3, 2, 1, F.tomat[1]); });
const glas = (P, x, y, f, lock) => sak(P, x, y, 6, 8, (Q) => { Q.rect(0, 2, 6, 6, f[1]); Q.vl(1, 2, 5, f[0]); Q.vl(5, 2, 6, f[2]); Q.hl(0, 7, 6, f[2]); Q.px(1, 3, 0xffffff); Q.rect(0, 0, 6, 2, lock[1]); Q.hl(0, 0, 6, lock[0]); });
const flaska = (P, x, y, h, f, e, kork) => sak(P, x, y, 5, h, (Q) => { ror(Q, 0, 5, 5, h - 5, f); Q.px(0, 5, f[2]); Q.vl(2, 1, 5, f[1]); Q.vl(1, 4, 2, f[1]); Q.vl(3, 4, 2, f[2]); Q.px(2, 0, kork); if (e) { Q.rect(0, 8, 5, 3, F.gradde[0]); Q.rect(1, 9, 3, 1, e); } });
function hyllor(P, n) {
  for (const y of [34, 52]) {
    P.darken(3, y + 4, 48, 2, 0.84);
    sak(P, 2, y, 48, 3, (Q) => platta(Q, 0, 0, 48, 3, n === 1 ? F.stal : F.valnot, n === 1 ? 1 : 0));
    for (const bx of [7, 43]) sak(P, bx, y + 4, 2, 2, (Q) => Q.rect(0, 0, 2, 2, n === 1 ? F.stal[2] : F.massing[2]));
  }
  if (n === 1) {
    burk(P, 4, 26, F.tomat); burk(P, 12, 26, F.tomat); burk(P, 20, 26, F.majblå); flaska(P, 29, 22, 12, F.tomat, F.basil[2], F.gradde[0]);
    sak(P, 37, 26, 12, 8, (Q) => { platta(Q, 0, 0, 12, 8, F.koppar); Q.rect(1, 2, 5, 4, F.koppar[3]); Q.hl(2, 3, 3, F.koppar[4]); Q.hl(2, 5, 3, F.koppar[4]); Q.rect(8, 2, 2, 2, F.gradde[0]); Q.rect(8, 5, 2, 1, F.massing[1]); }); P.line(47, 25, 50, 21, F.stal[2]);
    glas(P, 4, 44, F.basil, F.massing); glas(P, 12, 44, F.tomat, F.stal); glas(P, 20, 44, F.gradde, F.majblå);
    sak(P, 30, 43, 17, 9, (Q) => { platta(Q, 0, 2, 17, 7, F.ek); Q.hl(1, 5, 15, F.ek[3]); for (let i = 0; i < 4; i++) klot(Q, 2.5 + i * 4, 2, 2.4, 2.4, F.tomat); });
    return;
  }
  flaska(P, 4, 21, 13, F.basil, F.tomat[2], F.ek[1]); flaska(P, 11, 21, 13, F.massing, F.basil[2], F.ek[2]); flaska(P, 18, 21, 13, [0x9a5a78, 0x7a3050, 0x5a2040, 0x401630], F.massing[1], F.ek[2]);
  if (n === 3) flaska(P, 25, 21, 13, F.basil, F.massing[2], F.tomat[1]); else glas(P, 25, 26, F.basil, F.massing);
  sak(P, 33, 25, 15, 9, (Q) => { klot(Q, 7.5, 5, 7.5, 5, F.ek); Q.rect(0, 5, 15, 4, F.ek[2]); for (let i = 0; i < 15; i += 2) Q.vl(i, 5, 4, F.ek[1]); Q.hl(1, 8, 13, F.ek[3]); klot(Q, 4, 3, 3, 3, F.tomat); klot(Q, 10, 3, 3, 3, F.tomat); Q.px(4, 0, F.basil[2]); Q.px(10, 0, F.basil[2]); });
  glas(P, 4, 44, F.tomat, F.massing); glas(P, 12, 44, F.gradde, F.tomat); burk(P, 20, 44, F.tomat); burk(P, 28, 44, F.tomat);
  sak(P, 36, 39, 13, 13, (Q) => { platta(Q, 3, 8, 8, 5, F.tegel); Q.hl(2, 7, 10, F.tegel[0]); lov(Q, [[4, 4, 4, 4], [9, 4, 4, 3.6], [6.5, 2.5, 3.5, 2.5]]); });
}
function spadar(P) {
  sak(P, 52, 23, 22, 3, (Q) => { platta(Q, 0, 0, 22, 3, F.valnot, 0); });
  P.darken(59, 27, 2, 20, 0.86); P.darken(64, 48, 2, 17, 0.84);
  sak(P, 53, 25, 10, 40, (Q) => { ror(Q, 4, 0, 2, 24, F.ek); for (let y = 22; y < 40; y++) { const s = y < 25 ? 25 - y : y > 38 ? 1 : 0; Q.rect(s, y, 10 - s * 2, 1, F.ek[1]); Q.px(s, y, F.ek[0]); Q.px(9 - s, y, F.ek[2]); } Q.hl(1, 39, 8, F.ek[3]); Q.vl(3, 27, 9, F.ek[0]); Q.vl(6, 28, 9, F.ek[2]); });
  sak(P, 65, 25, 10, 38, (Q) => { ror(Q, 4, 0, 2, 28, F.stal); klot(Q, 5, 32.5, 5, 5, F.stal); for (const [a, b] of [[3, 31], [5, 30], [7, 32], [3, 34], [5, 33], [6, 35]]) Q.px(a, b, F.stal[4]); });
}
// steg 1: proppskåpet och almanackan där spadarna hänger i steg 2
function proppskap(P) {
  P.vl(65, 48, 34, F.sten[4]); P.vl(66, 50, 32, F.sten[3]);
  sak(P, 57, 30, 16, 18, (Q) => { platta(Q, 0, 0, 16, 18, F.stal, 2); Q.rect(2, 3, 12, 7, F.stal[4]); for (let i = 0; i < 4; i++) { Q.rect(3 + i * 3, 4, 2, 5, F.gradde[1]); Q.rect(3 + i * 3, i === 2 ? 7 : 4, 2, 2, i === 2 ? F.tomat[1] : F.basil[1]); } Q.rect(3, 12, 10, 3, F.massing[1]); Q.px(8, 12, LINJE); Q.px(7, 13, LINJE); Q.px(8, 14, LINJE); });
  P.darken(59, 74, 15, 1, 0.8);
  sak(P, 58, 54, 14, 19, (Q) => { Q.rect(0, 0, 14, 19, F.gradde[0]); Q.vl(13, 0, 19, F.gradde[2]); Q.rect(0, 0, 14, 5, F.tomat[2]); Q.hl(0, 0, 14, F.tomat[0]); Q.rect(4, 2, 6, 1, F.gradde[0]); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const i = r === 2 && c === 1; Q.rect(2 + c * 3, 7 + r * 3, i ? 2 : 1, i ? 2 : 1, i ? F.tomat[1] : F.sten[3]); } });
}

// ---------- passet: värmelampor, tallrikar och kartonger ----------
function passet(P, n) {
  const { x0, x1, top, front, base, plates, boxes } = PASS, W = x1 - x0, H = base - top, fr = n === 1 ? F.stal : n === 2 ? F.basil : F.valnot;
  sak(P, x0, 31, W, 2, (Q) => { Q.hl(0, 0, W, F.stal[0]); Q.hl(0, 1, W, F.stal[2]); });
  for (const lx of [plates, boxes]) {
    P.vl(lx, 22, 25, LINJE);
    sak(P, lx - 5, 46, 11, 6, (Q) => { const r = n === 1 ? F.tomat : F.koppar; Q.rect(4, 0, 3, 1, r[1]); Q.rect(3, 1, 5, 1, r[1]); Q.rect(1, 2, 9, 2, r[1]); Q.rect(0, 4, 11, 1, r[2]); Q.vl(3, 1, 3, r[0]); Q.vl(9, 2, 2, r[3]); Q.rect(3, 5, 5, 1, 0xfff0a0); });
    for (let j = 0; j < 14; j++) for (let i = -4 - (j >> 1); i <= 4 + (j >> 1); i++) if ((i + j) & 1) P.px(lx + i, 53 + j, 0xffd890, 0.22);   // ljuskäglan
  }
  sak(P, x0, top, W, H, (Q) => {
    const d = front - top;
    Q.rect(0, 0, W, d, F.stal[1]); Q.hl(0, 0, W, F.stal[0]); Q.hl(2, 2, W - 6, 0xeef3f3); Q.hl(0, d - 1, W, F.stal[0]); Q.hl(0, d, W, F.stal[3]);
    Q.rect(0, d + 1, W, H - d - 1, fr[2]);
    for (const [a, w] of [[1, (W >> 1) - 2], [(W >> 1) + 1, (W >> 1) - 2]]) { Q.rect(a, d + 2, w, H - d - 5, fr[2]); Q.hl(a, d + 2, w, fr[1]); Q.vl(a, d + 2, H - d - 5, fr[1]); Q.hl(a, H - 4, w, fr[3]); Q.vl(a + w - 1, d + 2, H - d - 5, fr[3]); Q.box(a + 3, d + 5, w - 6, H - d - 11, fr[3]); }
    Q.rect((W >> 1) - 7, d + 5, 4, 2, F.massing[1]); Q.hl((W >> 1) - 7, d + 5, 4, F.massing[0]); Q.rect((W >> 1) + 4, d + 5, 4, 2, F.massing[1]); Q.hl((W >> 1) + 4, d + 5, 4, F.massing[0]);
    Q.rect(1, H - 2, W - 2, 2, fr[4]);
  });
  P.darken(plates - 8, top + 4, 19, 2, 0.84); P.darken(boxes - 11, top + 4, 25, 2, 0.84);
  // tallrikstraven
  sak(P, plates - 9, top - 9, 18, 13, (Q) => { for (let i = 5; i >= 0; i--) { const y = i * 2; Q.rect(1, y + 1, 16, 1, F.stal[1]); Q.hl(2, y + 2, 14, F.stal[2]); } Q.rect(2, 0, 14, 3, F.gradde[0]); Q.rect(0, 1, 18, 1, F.gradde[0]); Q.hl(5, 1, 8, F.stal[1]); Q.vl(17, 3, 9, F.stal[2]); });
  // kartongerna: fem i en lutande trave, tryck på den översta
  for (let i = 0; i < 5; i++) sak(P, boxes - 11 + [0, 1, -1, 1, 0][i], top - 1 - i * 4, 22, 4, (Q) => { Q.rect(0, 0, 22, 4, F.ek[1]); Q.hl(0, 0, 22, F.ek[0]); Q.hl(0, 3, 22, F.ek[2]); for (let k = 2; k < 20; k += 3) Q.hl(k, 2, 2, F.tomat[2]); });
  sak(P, boxes - 11, top - 23, 22, 6, (Q) => { Q.rect(0, 0, 22, 6, F.ek[0]); Q.hl(0, 0, 22, 0xffe4b8); Q.hl(0, 5, 22, F.ek[2]); klot(Q, 5.5, 3, 4, 2.4, F.massing, 1); Q.px(4, 2, F.tomat[1]); Q.px(6, 3, F.tomat[1]); Q.px(7, 2, F.tomat[1]); Q.hl(12, 1, 8, F.tomat[2]); Q.hl(12, 3, 6, F.tomat[2]); });
  // klockan som ringer in servitören
  sak(P, x0 + 24, top - 1, 7, 5, (Q) => { klot(Q, 3.5, 3.4, 3, 3.2, F.massing); Q.rect(0, 4, 7, 1, F.massing[3]); Q.px(3, 0, F.massing[0]); });
}
function sopor(P) {
  P.darken(3, 96, 19, 3, 0.74);
  sak(P, 4, 83, 15, 14, (Q) => { ror(Q, 0, 3, 15, 11, F.stal); Q.rect(1, 0, 13, 1, F.stal[1]); Q.rect(0, 1, 15, 2, F.stal[1]); Q.hl(1, 0, 12, F.stal[0]); Q.hl(0, 3, 15, F.stal[4]); Q.rect(0, 12, 15, 2, F.stal[4]); Q.rect(5, 12, 5, 2, F.stal[2]); karta(Q, 5, 6, ['.gg.', 'g..g', '.gg.'], { g: F.basil[2] }); });
}

// ---------- menytavlan ----------
function menytavla(P, n, menu) {
  const { x, y, w } = MENU, L = menuLayout(menu), h = L.h, pitch = L.pitch, r = n === 1 ? F.ek : F.valnot;
  if (n >= 2) for (let i = 0; i < 14; i++) { const vx = KX1 + 11 + i * 8; if (vx + 6 > FW) break; const f = [F.basil, F.gradde, F.tomat][i % 3]; for (let j = 0; j < 4; j++) P.hl(vx + j, 22 + j, 7 - j * 2, f[j ? 2 : 1]); }
  P.darken(x + 2, y + h, w, 3, 0.8);
  sak(P, x + 1, y + 1, w - 2, h - 2, (Q) => {
    const W = w - 2, H = h - 2;
    platta(Q, 0, 0, W, H, r); Q.box(1, 1, W - 2, H - 2, r[2]); Q.rect(2, 2, W - 4, H - 4, 0x203832); Q.box(2, 2, W - 4, H - 4, 0x142420); Q.hl(3, H - 4, W - 6, 0x2e4c42);
    for (const [a, b] of [[0, 0], [W - 2, 0], [0, H - 2], [W - 2, H - 2]]) { Q.rect(a, b, 2, 2, F.massing[2]); Q.px(a, b, F.massing[0]); }
    // utsuddad krita: några svaga svep, aldrig bakom siffrorna
    for (const [a, b, l] of [[8, H - 8, 26], [40, H - 6, 34], [W - 30, 6, 18]]) Q.hl(a, b, l, 0x294640);
  });
  const ttl = t('Meny'), mw = textW(SMALL, ttl), mx = x + (w >> 1) - (mw >> 1);
  text(P, SMALL, ttl, mx, y + 4, 0xffd85c);
  if (n >= 2) for (const fx of [mx - 14, mx + mw + 5]) [F.basil[1], F.gradde[0], F.tomat[1]].forEach((c, i) => P.rect(fx + i * 3, y + 4, 3, 5, c));
  else for (const [a, b] of [[mx - 20, mx - 5], [mx + mw + 4, mx + mw + 19]]) P.hl(a, y + 6, b - a, 0x8aa498);
  for (let xx = x + 6; xx < x + w - 6; xx += 3) P.hl(xx, y + 10, 2, 0x5a7a70);
  const cw = (w - 8) >> 1;
  menu.forEach((p, i) => {
    const tva = L.cols === 2, ry = y + 12 + (tva ? i % L.rows : i) * pitch, cx = tva ? x + 4 + ((i / L.rows) | 0) * cw : x + 14, num = String(i + 1);
    text(P, SMALL, num, cx + 2, ry, 0xffd85c);
    const nx = tva ? cx + 4 + textW(SMALL, num) : x + 22, max = tva ? cw - (nx - cx) - 2 : w - 50;
    let nm = p.name.toUpperCase();
    while (textW(SMALL, nm) > max && nm.length > 2) nm = nm.slice(0, -1);
    text(P, SMALL, nm, nx, ry, 0xfff8ea);
    if (!tva) { const pr = String(p.price); text(P, SMALL, pr, x + w - 6 - textW(SMALL, pr), ry, 0xffd85c); }
  });
}

// ugnens sken (stenugnen; ritas med fladdrande alfa): tre platta ringar, ingen gradient
export function ovenGlow() {
  const P = new Pix(FW, FH);
  const ring = (cx, cy, rx, ry, c, a) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, c, a); };
  ring(OV.cx, 64, 24, 3, 0xffb050, 0.4); ring(OV.cx, 101, 60, 9, 0xffa850, 0.1); ring(OV.cx, 101, 42, 6, 0xffb860, 0.12); ring(OV.cx - 10, 51, 18, 8, 0xff8a30, 0.14);
  return P.flush();
}

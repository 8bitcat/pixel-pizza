// PIZZERIANS FOLK (omritningen, dec 2026): spelets egna figurer, ritade i kod. Stort runt huvud, tydlig näsa,
// rosiga kinder och en liten rund kropp. Bilden är 24×40 och fötterna står på rad 38 mitt i bilden.
// bild: 0 står · 1/2 steg · 3 mellansteg · 4 andas · 5 sitter · 6 sitter och äter · 7/8 bär och går · 9 bär
import { Pix, mix, mul } from '../core/floor-pix.js';
import { ram } from '../rita.js';
import { ritaHar, ritaHang, FRISYR } from './har.js';
import { ritaBal, HATT, KORTARM } from './plagg.js';

export const BW = 24, BH = 40;
const tal = (h, annars) => (/^#[0-9a-f]{6}$/i.test(h || '') ? parseInt(h.slice(1), 16) : annars);
// fem toner: ljuset drar mot varmgult och skuggan mot vinrött
const toner = (c) => [mix(mul(c, 1.25), 0xfff4d0, 0.35), mix(mul(c, 1.1), 0xffeec0, 0.14), c, mix(mul(c, 0.78), 0x5a2440, 0.14), mix(mul(c, 0.56), 0x341830, 0.24)];
const hudtoner = (c) => [mix(c, 0xfff6dc, 0.45), mix(c, 0xffe8c0, 0.18), c, mix(mul(c, 0.84), 0xb0483c, 0.14), mix(mul(c, 0.62), 0x6a2438, 0.2)];
const SKALLE = [4, 2, 1, 1, 0, 0, 0, 0, 0, 0, 1, 2, 4];

function huvud(P, L, vy, cx, y, hud, har) {
  SKALLE.forEach((k, j) => {
    const fram = vy === 'sida' && j > 8 ? 1 : 0;
    for (let i = -7 + k + fram; i < 7 - k; i++) {
      const a = (i + 0.5) / 7, b = (j - 6) / 6.5;
      P.px(cx + i, y + j, hud[a * 0.6 + b * 0.75 > 0.62 ? 3 : a > 0.78 ? 3 : a * 0.6 + b * 0.5 < -0.28 ? 1 : 2]);
    }
  });
  if (vy === 'bak') return;
  const oga = mix(har[4], 0x20121c, 0.7), br = har[3];
  if (vy === 'fram') {
    // öron
    for (const s of [-8, 7]) { P.rect(cx + s, y + 6, 1, 3, hud[s < 0 ? 2 : 3]); }
    for (const [x, s] of [[cx - 5, -1], [cx + 3, 1]]) {
      P.rect(x, y + 6, 2, 3, oga); P.px(x, y + 6, 0xffffff); P.px(x + 1, y + 8, mix(oga, 0x8a5a4a, 0.6));
      P.hl(x - (s < 0 ? 1 : 0), y + 4, 3, br);
    }
    P.px(cx - 1, y + 8, hud[0]); P.px(cx, y + 8, hud[3]); P.hl(cx - 1, y + 9, 2, hud[3]);
    P.hl(cx - 2, y + 10, 4, 0x9a3440); P.px(cx - 3, y + 9, mix(hud[3], 0x9a3440, 0.6)); P.px(cx + 2, y + 9, mix(hud[3], 0x9a3440, 0.6)); P.hl(cx - 1, y + 11, 2, hud[1]);
    const kind = mix(hud[2], 0xf0605c, L.blush ? 0.5 : 0.24); P.hl(cx - 6, y + 9, 2, kind); P.hl(cx + 4, y + 9, 2, kind);
  } else {
    P.rect(cx + 7, y + 7, 1, 2, hud[2]); P.px(cx + 7, y + 8, hud[3]);           // näsan
    P.rect(cx + 3, y + 6, 2, 3, oga); P.px(cx + 3, y + 6, 0xffffff); P.hl(cx + 3, y + 4, 3, br);
    P.hl(cx + 4, y + 10, 2, 0x9a3440); P.hl(cx + 1, y + 9, 2, mix(hud[2], 0xf0605c, L.blush ? 0.5 : 0.24));
    P.rect(cx - 2, y + 6, 2, 3, hud[1]); P.px(cx - 1, y + 7, hud[4]); P.px(cx - 1, y + 8, hud[3]);
  }
}
function skagg(P, typ, vy, cx, y, r) {
  if (!typ || vy === 'bak') return;
  const s = vy === 'sida';
  if (typ === 'mustache') { if (s) P.rect(cx + 3, y + 9, 4, 1, r[3]); else { P.hl(cx - 3, y + 9, 6, r[2]); P.px(cx - 4, y + 10, r[3]); P.px(cx + 3, y + 10, r[3]); P.px(cx - 2, y + 9, r[1]); } return; }
  for (let j = 8; j < 13; j++) for (let i = -7 + SKALLE[j]; i < 7 - SKALLE[j]; i++) {
    if (s ? i < -2 || (j < 10 && i > 1) : j < 10 && i > -6 && i < 5) continue;
    if (j === 10 && (s ? i > 3 : i > -3 && i < 2)) continue;
    if (typ === 'stubble' ? (i + j) & 1 : true) P.px(cx + i, y + j, r[typ === 'stubble' ? 2 : i > 3 || j > 11 ? 3 : (i + j) % 3 ? 2 : 1]);
  }
  if (typ !== 'stubble' && !s) { P.hl(cx - 3, y + 9, 6, r[3]); P.px(cx - 2, y + 9, r[1]); }
}
function brillor(P, typ, vy, cx, y) {
  if (!typ || vy === 'bak') return;
  const c = typ === 'round' ? 0xa8642c : 0x3a2430, sol = typ === 'sun';
  for (const x of vy === 'fram' ? [cx - 6, cx + 2] : [cx + 2]) {
    P.hl(x + (typ === 'round' ? 1 : 0), y + 5, typ === 'round' ? 2 : 4, c); P.hl(x + (typ === 'round' ? 1 : 0), y + 9, typ === 'round' ? 2 : 4, c);
    P.vl(x, y + 6, 3, c); P.vl(x + 3, y + 6, 3, c);
    if (sol) { P.rect(x, y + 5, 4, 4, 0x3a2430); P.px(x + 1, y + 6, 0x9a7ab0); }
  }
  P.hl(cx - 2, y + 6, 4, c);
}
function lurar(P, L, vy, cx, y) {
  if (!L.phones) return;
  const r = toner(tal(L.phoneColor, 0x3a7bd5));
  for (let i = -6; i < 6; i++) P.px(cx + i, y - (Math.abs(i + 0.5) < 4 ? 3 : 2), r[i < 0 ? 1 : 3]);
  if (vy === 'sida') { P.rect(cx - 3, y + 5, 4, 5, r[2]); P.vl(cx - 3, y + 5, 5, r[1]); P.rect(cx - 1, y + 7, 1, 1, r[4]); }
  else for (const x of [cx - 9, cx + 7]) { P.rect(x, y - 1, 1, 6, r[3]); P.rect(x, y + 5, 2, 5, r[x < cx ? 2 : 3]); P.px(x, y + 5, r[1]); }
}

// ---------- hela figuren ----------
export function rita(L, dir, bild) {
  const P = new Pix(BW, BH), vy = dir === 'down' ? 'fram' : dir === 'up' ? 'bak' : 'sida';
  const barn = !!L.kid, stor = L.build === 6 && !barn;
  const hud = hudtoner(tal(L.skin, 0xe8b088)), har = toner(tal(L.hair, 0x6b4226)), T = toner(tal(L.shirt, 0xcc3a32)), A = toner(tal(L.accent, 0xfff2d0));
  const B = toner(tal(L.pants, 0x3f5f8f)), Sk = toner(tal(L.shoes, 0x6b3e1e)), V = toner(tal(L.bagColor, 0x4a8e40));
  const steg = bild === 1 || bild === 7 ? 1 : bild === 2 || bild === 8 ? -1 : 0, bar = bild >= 7 && bild <= 9, sitter = bild === 5 || bild === 6;
  const cx = 12, ben = barn ? 4 : 6, balH = barn ? 7 : 9, b = barn ? 8 : stor ? 12 : 10;
  const mark = 38, gung = bild === 3 || bild === 9 ? 0 : steg ? 1 : 0;
  const yB = mark - 1 - ben - balH + gung, yH = yB - 12 - (bild === 4 ? 1 : 0), yBen = yB + balH;
  const typ = L.top || 'tee', kort = KORTARM[typ], mossa = !!(L.hat && HATT[L.hat]);

  if (vy !== 'bak') ritaHang(P, L.style, har, vy, cx, yH);
  // ryggsäcken bakom kroppen
  if (L.bag === 'backpack' && vy === 'fram') { P.rect(cx - (b >> 1) - 1, yB + 1, b + 2, balH - 1, V[3]); }
  if (L.bag === 'backpack' && vy === 'sida') { P.rect(cx - 9, yB + 1, 5, balH - 1, V[2]); P.vl(cx - 9, yB + 2, balH - 3, V[1]); P.rect(cx - 9, yB + 5, 4, 1, V[4]); }

  // ----- benen -----
  const bara = L.bottom === 'shorts' ? 2 : L.bottom === 'skirt' ? 1 : 99;
  const skoFram = (x, y, v) => { P.rect(x, y - 1, 4, 2, Sk[2]); P.hl(x, y - 1, 3, Sk[1]); P.hl(x, y + 0, 4, Sk[3]); if (v) P.px(x + 3, y - 1, Sk[3]); };
  if (vy === 'sida') {
    const benSida = (sv, bort) => {
      const lyft = sv < 0 ? 1 : 0;
      for (let j = 0; j < mark - 1 - yBen - lyft; j++) { const x = cx - 2 + Math.round((sv * 3 * (j + 1)) / ben) , r = j >= bara ? hud : B; for (let i = 0; i < 4; i++) P.px(x + i, yBen + j, r[bort ? 4 : i === 0 ? 3 : i === 3 ? 1 : 2]); }
      const x = cx - 2 + sv * 3; P.rect(x, mark - 1 - lyft, 5, 2, Sk[bort ? 4 : 2]); if (!bort) { P.hl(x, mark - 1 - lyft, 4, Sk[1]); P.hl(x, mark - lyft, 5, Sk[3]); }
    };
    if (sitter) { P.rect(cx - 2, yBen, 7, 3, B[2]); P.hl(cx - 2, yBen, 7, B[1]); P.rect(cx + 2, yBen + 3, 3, mark - yBen - 4, bara < 99 ? hud[2] : B[3]); P.rect(cx + 2, mark - 1, 5, 2, Sk[2]); }
    else { benSida(-steg, true); benSida(steg, false); }
  } else for (const s of [-1, 1]) {
    const lyft = sitter ? 0 : steg === s ? 2 : 0, x = s < 0 ? cx - 4 - (stor ? 1 : 0) : cx + (stor ? 1 : 0);
    for (let j = 0; j < mark - 1 - yBen - lyft; j++) { const r = j >= bara ? hud : B; for (let i = 0; i < 4; i++) P.px(x + i, yBen + j, r[i === (s < 0 ? 3 : 0) ? 4 : s > 0 && i === 3 ? 3 : s < 0 && i === 0 ? 1 : 2]); }
    if (L.bottom === 'jeans' && lyft === 0) P.hl(x, mark - 2, 4, B[0]);
    if (sitter && vy === 'fram') { P.rect(x, yBen, 4, 3, B[1]); P.hl(x, yBen + 3, 4, B[4]); }
    skoFram(x, mark - lyft, s > 0);
  }
  if (L.bottom === 'skirt' && !(vy === 'sida' && sitter)) for (let j = 0; j < 4; j++) for (let i = -(b >> 1) - (j >> 1); i < (b >> 1) + (j >> 1); i++) P.px(cx + i, yBen - 1 + j, B[j === 3 ? 3 : (i + 30) % 3 === 0 ? 3 : i < -2 ? 1 : 2]);

  // ----- bålen och armarna -----
  const bs = vy === 'sida' ? (barn ? 6 : stor ? 10 : 8) : b;
  const arm = (x, y, l, bort, ljus) => { // hängande arm: ärm och hand
    const rr = bort ? [T[3], T[3], T[3], T[4], T[4]] : T;
    for (let j = 0; j < l; j++) { const r = kort && j > 2 ? hud : rr; for (let i = 0; i < 3; i++) if (!(j === 0 && i === (ljus ? 0 : 2))) P.px(x + i, y + j, r[i === 0 ? (ljus ? 1 : 4) : i === 2 ? (ljus ? 4 : 3) : 2]); }
    P.rect(x, y + l, 3, 2, hud[bort ? 3 : 2]); P.px(x, y + l, hud[1]); P.hl(x, y + l + 1, 3, hud[3]);
  };
  const al = barn ? 4 : 6;
  if (vy === 'sida') {
    const sv = bar || sitter ? 0 : -steg;
    if (bar) { P.rect(cx + 1, yB + 3, 7, 3, T[4]); P.rect(cx + 8, yB + 3, 2, 3, hud[3]); } else if (sv) arm(cx - 1 - sv * 4, yB + 1, al - 1, true, true);
    ritaBal(P, typ, cx, yB, bs, balH, T, A, hud, 'sida');
    if (L.apron) forklade(P, vy, cx, yB, bs, balH);
    if (bar || sitter) { const u = bild === 6 ? -2 : 0; P.rect(cx - 2, yB + 1, 3, 4, T[2]); P.vl(cx - 2, yB + 1, 5, T[1]); P.rect(cx - 1, yB + 4 + u, 7, 3, kort ? hud[2] : T[2]); P.hl(cx - 1, yB + 6 + u, 7, kort ? hud[3] : T[4]); P.rect(cx + 6, yB + 4 + u, 3, 3, hud[2]); P.hl(cx + 6, yB + 6 + u, 3, hud[3]); }
    else arm(cx - 1 + sv * 3, yB + 1, al, false, true);
  } else {
    const v = -(b >> 1) - 2, h = (b >> 1) - 1, sv = vy === 'bak' ? -steg : steg;
    if (!bar || vy === 'bak') { if (!sitter) { arm(cx + v, yB + 1 + (sv > 0 ? 1 : 0), al - (sv < 0 ? 1 : 0), false, true); arm(cx + h, yB + 1 + (sv < 0 ? 1 : 0), al - (sv > 0 ? 1 : 0), false, false); } }
    ritaBal(P, typ, cx, yB, b, balH, T, A, hud, vy);
    if (L.apron) forklade(P, vy, cx, yB, b, balH);
    if (vy === 'fram' && (bar || sitter)) for (const s of [-1, 1]) {
      // båda underarmarna fram: runt det man bär, eller vilande på bordet
      const x = s < 0 ? cx + v : cx + h;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) P.px(x + i, yB + 1 + j, (kort && j > 2 ? hud : T)[s < 0 ? (i === 0 ? 1 : i === 2 ? 4 : 2) : i === 0 ? 4 : i === 2 ? 3 : 2]);
      if (bild === 6 && s > 0) continue;
      const hx = s < 0 ? x + 1 : x - 1; P.rect(hx, yB + 5, 3, 2, kort ? hud[2] : T[2]); P.hl(hx, yB + 7, 3, kort ? hud[3] : T[4]); P.rect(s < 0 ? hx + 2 : hx - 1, yB + 5, 2, 3, hud[2]); P.hl(s < 0 ? hx + 2 : hx - 1, yB + 7, 2, hud[3]);
    }
  }
  if (L.bag === 'backpack' && vy === 'bak') { const w = b - 2; P.rect(cx - (w >> 1), yB, w, balH, V[2]); P.hl(cx - (w >> 1) + 1, yB, w - 2, V[1]); P.vl(cx - (w >> 1), yB + 1, balH - 1, V[1]); P.vl(cx + (w >> 1) - 1, yB + 1, balH - 1, V[3]); P.rect(cx - 3, yB + 4, 6, 4, V[3]); P.hl(cx - 3, yB + 4, 6, V[1]); }
  if (L.bag === 'backpack' && vy === 'fram') { P.vl(cx - (b >> 1) + 1, yB, balH - 3, V[2]); P.vl(cx + (b >> 1) - 2, yB, balH - 3, V[3]); }
  if (L.bag === 'shoulder' && !L.apron) { if (vy !== 'sida') for (let j = 0; j < balH; j++) P.px(cx - 4 + j, yB + j, V[4]); const x = vy === 'sida' ? cx - 4 : cx + (b >> 1) - 2; P.rect(x, yB + balH - 3, 5, 5, V[2]); P.hl(x, yB + balH - 3, 5, V[1]); P.hl(x, yB + balH - 1, 5, V[4]); }

  // ----- huvudet -----
  P.hl(cx - 2, yH + 12, 4, hud[4]);
  if (vy === 'bak') ritaHang(P, L.style, har, vy, cx, yH);
  huvud(P, L, vy, cx, yH, hud, har);
  skagg(P, barn ? null : L.beard, vy, cx, yH, har);
  if (vy === 'fram') slingor(P, L.style, har, cx, yH);
  ritaHar(P, L.style, har, vy, cx, yH, 13, mossa);
  brillor(P, L.glasses, vy, cx, yH);
  if (mossa) HATT[L.hat](P, cx, yH, L.hat === 'chef' ? [0xffffff, 0xfffbf0, 0xf0e2c8, 0xd0b898, 0xa08468] : toner(tal(L.cap, 0xcc3a32)), vy);
  lurar(P, L, vy, cx, yH);
  if (bild === 6 && vy === 'fram') { // biten på väg till munnen
    const x = cx + 3, y = yH + 10; P.rect(cx + (b >> 1) - 1, yB + 3, 3, 3, kort ? hud[2] : T[2]); P.rect(x + 3, y + 1, 3, 3, hud[2]); P.hl(x + 3, y + 3, 3, hud[3]);
    P.rect(x - 1, y, 5, 2, 0xf8c858); P.hl(x - 2, y, 2, 0xffe498); P.px(x + 1, y + 1, 0xcc3a32); P.vl(x + 4, y - 1, 4, 0xb87434);
  }
  ram(P);
  if (dir !== 'left') return P.flush();
  // vänster är höger i spegeln
  const d = P.d, ny = d.slice();
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) for (let k = 0; k < 4; k++) d[(y * BW + x) * 4 + k] = ny[(y * BW + BW - 1 - x) * 4 + k];
  return P.flush();
}
// långt hår framifrån: slingorna som ligger framför axlarna
function slingor(P, stil, r, cx, y) {
  const n = FRISYR[stil]?.slinga; if (!n) return;
  for (let j = 0; j < n; j++) for (const x of [cx - 8, cx + 5]) for (let i = 0; i < 3; i++) if (!(j === n - 1 && i === 1)) P.px(x + i, y + 13 + j, r[i === 0 ? 1 : i === 2 ? 3 : 2]);
}
function forklade(P, vy, cx, y, b, h) {
  const r = [0xffffff, 0xfffbf0, 0xf4e6cc, 0xd8c2a0, 0xb08c6c];
  if (vy === 'bak') { P.hl(cx - (b >> 1), y + 5, b, r[2]); P.rect(cx - 1, y + 5, 2, 3, r[1]); return; }
  const v = vy === 'sida' ? cx : cx - (b >> 1) + 1, w = vy === 'sida' ? b >> 1 : b - 2;
  if (vy === 'fram') { P.vl(cx - 3, y, 3, r[2]); P.vl(cx + 2, y, 3, r[3]); P.rect(cx - 3, y + 2, 6, 3, r[1]); }
  P.rect(v, y + 4, w, h - 1, r[1]); P.vl(v + w - 1, y + 4, h - 1, r[3]); P.hl(v, y + 4, w, r[3]); P.hl(v, y + h + 2, w, r[3]); if (vy === 'fram') { P.rect(cx - 2, y + 7, 4, 2, r[2]); P.hl(cx - 2, y + 7, 4, r[4]); }
}

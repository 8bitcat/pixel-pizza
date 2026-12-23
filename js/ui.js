// Gränssnittet ritat i canvas, i spelets eget formspråk: griffeltavla med träram, receptlappar,
// rutig duk, tomatröda knappar och mjöligt trä. Allt i spelpixlar (384×216), pixeltypsnitten
// från floor-pix.js. Knapparna registrerar en träffyta per bildruta (begin → btn → hit).
import { Pix, SMALL, BIG, textW, ctxText, mix, mul, css, hash } from './core/floor-pix.js';
import { grid, gset, outlined, gCanvas, cached } from './pizza-art.js';
import { F, LINJE, platta, sak, klot, karta, lös, mjuk } from './rita.js';

export const INK = '#2c1a20', PAPER = '#fbf0da', PAPER2 = '#ecdcbc';
export const TOMATO = '#cc3a32', TOMATO_DK = '#68192a', BASIL = '#4a8e40', BASIL_HI = '#74b64c', GOLD = '#ffd85c';
export const CHALK = '#fff8ea', CHALK_DIM = '#a4bcae';

// ---------- text ----------
export function txt(ctx, s, x, y, color, { font = SMALL, align = 'left', shadow = null, bold = false } = {}) {
  s = String(s);
  const w = textW(font, s) + (bold ? 1 : 0);
  let x0 = align === 'center' ? x - (w >> 1) : align === 'right' ? x - w : x;
  x0 = Math.round(x0); y = Math.round(y);
  if (shadow) { ctxText(ctx, font, s, x0 + 1, y + 1, shadow); if (bold) ctxText(ctx, font, s, x0 + 2, y + 1, shadow); }
  ctxText(ctx, font, s, x0, y, color);
  if (bold) ctxText(ctx, font, s, x0 + 1, y, color);
  return w;
}
export const tw = (s, font = SMALL) => textW(font, String(s));
// radbrytning på ord
export function wrap(s, maxW, font = SMALL) {
  const out = [];
  let line = '';
  for (const w of String(s).split(/\s+/)) {
    const cand = line ? line + ' ' + w : w;
    if (textW(font, cand) <= maxW || !line) line = cand; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  return out;
}
// kortar en text med "..." så att den får plats
export function fit(s, maxW, font = SMALL) {
  s = String(s);
  if (textW(font, s) <= maxW) return s;
  while (s.length > 1 && textW(font, s + '..') > maxW) s = s.slice(0, -1);
  return s + '..';
}

// ---------- träffytor ----------
let regions = [], pressed = null;
export const ui = {
  begin() { regions = []; },
  add(id, x, y, w, h, data) { regions.push({ id, x, y, w, h, data }); },
  hit(px, py) {
    for (let i = regions.length - 1; i >= 0; i--) { const r = regions[i]; if (px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h) return r; }
    return null;
  },
  press(id) { pressed = id; },
  release() { pressed = null; },
  get pressed() { return pressed; },
  all() { return regions.slice(); },   // testerna letar upp knappar med id (tools/kop-test.mjs)
};

// ---------- ikoner (ASCII-kartor + palett, kontur på) ----------
function mapIcon(key, rows, pal, outline = true) {
  return cached('ui|' + key, () => {
    const G = grid(rows[0].length, rows.length);
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') gset(G, x, y, pal[r[x]]); });
    return gCanvas(outline ? outlined(G) : G);
  });
}
// Små ikoner (5–9 bildpunkter) står i textraderna. De flesta har en stor syster (.stor, 9–13 bildpunkter) som knapparna
// tar när den får plats.
const liten = (key, rows, pal, kontur = true, stor = null) => { const c = mapIcon(key, rows, pal, kontur); if (stor && !c.stor) c.stor = () => cached('stor|' + key, stor); return c; };
const T = F.tomat, B = F.basil, M = F.massing, G = F.gradde, S = F.stal, BL = F.majblå, BRUN = 0x5a3428;
const ljudStor = (av) => () => lös(13, 11, (Q) => { Q.rect(0, 3, 3, 5, F.ek[2]); Q.vl(0, 3, 5, F.ek[1]); for (let i = 0; i < 4; i++) { Q.vl(3 + i, 3 - i, 5 + i * 2, i === 3 ? F.ek[3] : F.ek[1]); } if (av) for (let i = 0; i < 5; i++) { Q.px(8 + i, 3 + i, T[1]); Q.px(12 - i, 3 + i, T[1]); } else { Q.vl(8, 4, 3, BL[1]); Q.px(10, 2, BL[1]); Q.vl(11, 3, 5, BL[1]); Q.px(10, 8, BL[1]); } });
const folkStor = (av) => () => lös(13, 11, (Q) => { const f = av ? [0xc8bcb0, 0xa89c94, 0x887c78] : null; for (const [x, tr, har] of [[0, BL, F.valnot], [7, T, F.ek]]) { klot(Q, x + 3, 2.5, 2.4, 2.5, f ? [...f, f[2], f[2]] : [0xffe0c0, 0xf4c49c, 0xdca078, 0xc08860, 0xa07050]); Q.hl(x + 1, 0, 4, f ? f[2] : har[2]); Q.hl(x + 1, 1, 2, f ? f[2] : har[3]); Q.rect(x, 6, 6, 5, f ? f[1] : tr[1]); Q.hl(x + 1, 6, 4, f ? f[0] : tr[0]); Q.vl(x + 5, 7, 4, f ? f[2] : tr[2]); } if (av) for (let i = 0; i < 11; i++) { Q.px(1 + i, 10 - i, T[1]); Q.px(2 + i, 10 - i, T[2]); } });
export const ICONS = {
  get globe() { return liten('globe', ['.aab.', 'agbbc', 'abggc', 'bggbc', '.bcc.'], { a: BL[0], b: BL[1], c: BL[2], g: B[1] }, true, () => lös(11, 11, (Q) => { klot(Q, 5.5, 5.5, 5.5, 5.5, BL); karta(Q, 1, 1, ['..gg.....', '.ggGg.g..', 'gGGg..gg.', 'gGg....Gg', '.gG...gGg', '..G...GG.', '..g...G..'], { g: B[1], G: B[2] }); })); },
  get coin() { return liten('coin', ['.aab.', 'abbbc', 'abdbc', 'abbbc', '.bcc.'], { a: M[0], b: M[1], c: M[2], d: M[3] }, true, () => lös(11, 11, (Q) => { klot(Q, 5.5, 5.5, 5.5, 5.5, [M[1], M[1], M[2], M[3], M[4]]); klot(Q, 5.5, 5.5, 4, 4, [M[0], M[1], M[1], M[2], M[3]]); Q.vl(5, 3, 5, M[3]); Q.hl(4, 3, 3, M[3]); Q.hl(4, 7, 3, M[3]); Q.px(3, 2, 0xffffff); })); },
  get slice() { return mapIcon('slice', ['aaaaab', 'bcccdb', '.ctdc.', '.ccc..', '..tc..', '..c...'], { a: F.ek[0], b: F.ek[2], c: 0xffe49c, d: 0xf4c468, t: T[1] }); },
  get smile() { return mapIcon('smile', ['.aab.', 'akbkb', 'abbbc', 'bkkkc', '.bcc.'], { a: M[0], b: M[1], c: M[2], k: BRUN }); },
  get star() { return liten('star', ['..a..', '..a..', 'aabbb', '.bbb.', '.b.c.'], { a: M[0], b: M[1], c: M[2] }); },
  get starOff() { return mapIcon('star0', ['..a..', '..a..', 'aaaaa', '.aaa.', '.a.a.'], { a: 0x7a7268 }, false); },
  get lock() { return mapIcon('lock', ['.sst.', 's...t', 's...t', 'aabbb', 'abkbc', 'abkbc', 'bcccc'], { s: S[1], t: S[3], a: M[0], b: M[1], c: M[2], k: M[4] }); },
  get clock() { return liten('clock', ['.rrr.', 'rvkvr', 'rvkkr', 'rvvvr', '.rrr.'], { r: T[2], v: G[0], k: BRUN }, true, () => lös(11, 11, (Q) => { klot(Q, 5.5, 5.5, 5.5, 5.5, T); klot(Q, 5.5, 5.5, 4, 4, [G[0], G[0], G[0], G[1], G[2]]); Q.vl(5, 3, 3, BRUN); Q.hl(5, 5, 3, BRUN); })); },
  get check() { return mapIcon('check', ['....a', '...ab', 'a.ab.', 'baa..', '.b...'], { a: B[0], b: B[1] }); },
  get cross() { return mapIcon('cross', ['a...b', '.a.b.', '..b..', '.a.c.', 'b...c'], { a: T[0], b: T[1], c: T[2] }); },
  get person() { return liten('person', ['.hh.', '.aa.', 'bbbc', 'bbbc', '.dd.', '.dd.'], { h: F.valnot[2], a: 0xf4c49c, b: BL[1], c: BL[2], d: BL[4] }, true, folkStor(false)); },
  get dice() { return liten('dice', ['aaaab', 'akaab', 'aakab', 'aaakb', 'bbbbb'], { a: G[0], b: G[3], k: T[2] }, true, () => lös(11, 11, (Q) => { platta(Q, 0, 0, 11, 11, F.gradde, 1); for (const [x, y] of [[2, 2], [7, 2], [2, 7], [7, 7], [4, 4]]) { Q.rect(x, y, 2, 2, T[2]); Q.px(x, y, T[1]); } })); },
  get pen() { return liten('pen', ['....ra', '...ab.', '..abc.', '.abc..', 'kgc...'], { r: T[1], a: M[0], b: M[1], c: M[3], k: BRUN, g: G[1] }); },
  get plus() { return mapIcon('plus', ['.a.', 'aaa', '.a.'], { a: 0xfffbf0 }, false); },
  get minus() { return mapIcon('minus', ['aaa'], { a: 0xfffbf0 }, false); },
  get arrow() { return liten('arrow', ['a...', 'aa..', 'aaa.', 'aaaa', 'aaa.', 'aa..', 'a...'], { a: 0xfffbf0 }, false, () => lös(8, 11, (Q) => { for (let i = 0; i < 11; i++) { const l = Math.min(i, 10 - i) + 3; Q.hl(0, i, l, i > 7 ? G[2] : G[0]); } })); },
  get sound() { return liten('snd', ['...a.....', '..aa..b..', 'aaaa.b..b', 'aaaa.b..b', '..aa..b..', '...a.....'], { a: BRUN, b: BL[1] }, false, ljudStor(false)); },
  get crowd() { return liten('crowd', ['.aa...bb.', '.aa...bb.', '.........', 'aaaa.bbbb', 'aaaa.bbbb', 'aaaa.bbbb'], { a: BL[2], b: T[2] }, false, folkStor(false)); },
  get crowdOff() { return liten('crowdoff', ['.aa...bbc', '.aa...bc.', '......c..', 'aaaa.cbbb', 'aaaac.bbb', 'aaac.bbbb'], { a: 0x9a8e88, b: 0x9a8e88, c: T[1] }, false, folkStor(true)); },
  get soundOff() { return liten('sndoff', ['...a.....', '..aa.c.c.', 'aaaa..c..', 'aaaa..c..', '..aa.c.c.', '...a.....'], { a: BRUN, c: T[1] }, false, ljudStor(true)); },
  get gear() { return liten('gear', ['...a...', '.aaaaa.', '.aa.aa.', 'aa...aa', '.aa.aa.', '.aaaaa.', '...a...'], { a: BRUN }, false, () => lös(11, 11, (Q) => { for (const [x, y, w, h] of [[4, 0, 3, 11], [0, 4, 11, 3], [1, 1, 3, 3], [7, 1, 3, 3], [1, 7, 3, 3], [7, 7, 3, 3]]) Q.rect(x, y, w, h, S[2]); klot(Q, 5.5, 5.5, 3.9, 3.9, S); klot(Q, 5.5, 5.5, 1.9, 1.9, [BRUN, BRUN, BRUN, BRUN, BRUN]); })); },
  get trophy() { return liten('trophy', ['caaac', 'cabbc', '.abb.', '..c..', '.ccc.'], { a: M[0], b: M[1], c: M[2] }, true, () => lös(13, 11, (Q) => { Q.box(0, 1, 13, 5, M[2]); Q.rect(3, 0, 7, 5, M[1]); Q.vl(4, 1, 4, M[0]); Q.vl(9, 0, 5, M[2]); Q.hl(3, 0, 7, M[0]); Q.hl(4, 5, 5, M[1]); Q.hl(5, 6, 3, M[2]); Q.vl(6, 7, 1, M[2]); platta(Q, 3, 8, 7, 3, F.valnot, 0); })); },
  get book() { return liten('book', ['aaaab', 'acccb', 'acccb', 'aaaab', 'adddb', 'aaaab'], { a: T[1], b: G[0], c: M[1], d: T[3] }, true, () => lös(10, 12, (Q) => { Q.rect(0, 0, 10, 12, T[2]); Q.vl(0, 0, 12, T[3]); Q.hl(1, 0, 9, T[0]); Q.vl(1, 0, 11, T[1]); Q.rect(1, 10, 9, 1, G[0]); Q.rect(3, 3, 5, 4, G[0]); Q.rect(4, 4, 3, 2, M[1]); Q.px(5, 4, T[1]); })); },
  get left() { return liten('left', ['..a', '.aa', 'aaa', '.aa', '..a'], { a: BRUN }, false); },
  get right() { return liten('right', ['a..', 'aa.', 'aaa', 'aa.', 'a..'], { a: BRUN }, false); },
  get gift() { return liten('gift', ['.g.g.', 'aagab', 'ggggh', 'aagab', 'abgbb'], { a: T[1], b: T[2], g: M[1], h: M[2] }, true, () => lös(11, 11, (Q) => { platta(Q, 1, 5, 9, 6, T, 1); platta(Q, 0, 3, 11, 3, T, 1); Q.vl(5, 3, 8, M[1]); Q.vl(4, 3, 8, M[0]); Q.vl(6, 3, 8, M[2]); karta(Q, 2, 0, ['ab.ba..', 'a.b.b..', '.aab...'], { a: M[0], b: M[1] }); })); },
  get speaker() { return liten('spk', ['...a', '..aa', 'aaaa', 'aaaa', '..aa', '...a'], { a: 0xfffbf0 }); },
};
// grupp-ikoner (barn, studenter, familjer, pensionärer): små figurer 7×8
export function groupIcon(gid) {
  const maps = {
    barn: [['..a..', '.aaa.', '.bbb.', '.bbb.', '.c.c.'], { a: 0xeec3a0, b: 0xf0b429, c: 0x3f5f8f }],
    studenter: [['.dd..', '.aa..', 'bbbe.', 'bbbe.', '.cc..', '.cc..'], { a: 0xe0a97f, b: 0x8e5bd1, c: 0x2b2b30, d: 0x3b2619, e: 0x46a35a }],
    familjer: [['.a...a.', '.a..aaa', 'bbb.bbb', 'bbb.bbb', '.c...c.', '.c.....'], { a: 0xeec3a0, b: 0xd9433b, c: 0x2d3a5c }],
    pensionarer: [['.dd..', '.aa..', 'bbb..', 'bbbe.', '.cc.e', '.cc.e'], { a: 0xf6d7bf, b: 0x5f7f99, c: 0x6f7c8a, d: 0xe6e2da, e: 0x8a6a40 }],
  };
  const [rows, pal] = maps[gid];
  return mapIcon('grp-' + gid, rows, pal);
}
export function stars(ctx, x, y, n, max = 5) {
  for (let i = 0; i < max; i++) ctx.drawImage(i < n ? ICONS.star : ICONS.starOff, x + i * 7, y);
  return max * 7;
}

// ---------- ytor ----------
// Griffeltavlan: träram i två lister med mässingshörn, slät mörkgrön skiffer
export function chalkboard(w, h) {
  return cached(`tavla|${w}x${h}`, () => {
    const P = new Pix(w, h), E = F.ek;
    P.rect(0, 0, w, h, LINJE);
    platta(P, 1, 1, w - 2, h - 2, E, 1); P.box(2, 2, w - 4, h - 4, E[2]); P.box(3, 3, w - 6, h - 6, E[3]);
    // skarvar i ramen så att den ser snickrad ut
    for (let x = 40; x < w - 20; x += 64) { P.vl(x, 1, 3, E[3]); P.vl(x + 20, h - 4, 3, E[4]); }
    P.rect(4, 4, w - 8, h - 8, 0x203832); P.hl(4, 4, w - 8, 0x12221e); P.vl(4, 4, h - 8, 0x182c28); P.hl(5, h - 5, w - 10, 0x33554a); P.vl(w - 5, 5, h - 9, 0x2a463e);
    if (w > 60 && h > 60) for (let i = 0; i < 4; i++) { const x = 10 + ((hash(i, w, 3) * (w - 80)) | 0), y = 12 + ((hash(i, h, 4) * (h - 26)) | 0), l = 24 + ((hash(i, w, 5) * 30) | 0); P.hl(x, y, l, 0x243e37); P.hl(x + 5, y + 1, l - 3, 0x243e37); }
    if (w > 40 && h > 30) for (const [x, y] of [[0, 0], [w - 5, 0], [0, h - 5], [w - 5, h - 5]]) { P.rect(x, y, 5, 5, F.massing[4]); platta(P, x + (x ? 0 : 1), y + (y ? 0 : 1), 4, 4, F.massing, 1); P.px(x + 2, y + 2, F.massing[3]); }
    P.erase(0, 0, 1, 1); P.erase(w - 1, 0, 1, 1); P.erase(0, h - 1, 1, 1); P.erase(w - 1, h - 1, 1, 1);
    return P.flush();
  });
}
// Receptlappen: gräddvitt kort med röd rubriklinje, blå rader och en bit tejp
export function card(ctx, x, y, w, h, { tape = true, tint = 0xfbf6ea, line = true } = {}) {
  const img = cached(`kort|${w}x${h}|${tint}|${line}`, () => {
    const P = new Pix(w, h), bas = mix(tint, 0xfff4dc, 0.35);
    P.rect(0, 0, w, h, bas);
    if (line) { for (let yy = 17; yy < h - 3; yy += 8) P.hl(1, yy, w - 2, mix(bas, F.majblå[0], 0.42)); P.hl(1, 8, w - 2, F.tomat[0]); }
    P.hl(0, 0, w, 0xfffefa); P.vl(0, 0, h, 0xfffefa); P.vl(w - 1, 0, h, mul(bas, 0.84)); P.hl(0, h - 1, w, mul(bas, 0.76)); P.hl(1, h - 2, w - 2, mul(bas, 0.92));
    if (w > 24 && h > 24) { for (let i = 0; i < 5; i++) for (let j = 0; j < 5 - i; j++) P.erase(w - 1 - j, h - 1 - i, 1, 1); for (let i = 0; i < 5; i++) P.px(w - 5 + i, h - 1 - i, mul(bas, 0.7)); for (let i = 1; i < 5; i++) P.hl(w - 5, h - 1 - i, i, mul(bas, 0.88)); }   // vikt hörn
    return P.flush();
  });
  ctx.fillStyle = 'rgba(44,26,32,.3)'; ctx.fillRect(x + 1, y + h, w - 5, 2); ctx.fillRect(x + w, y + 2, 1, h - 6);
  ctx.drawImage(img, x, y);
  if (tape) { const tx = x + (w >> 1) - 7; ctx.fillStyle = 'rgba(255,232,160,.88)'; ctx.fillRect(tx, y - 2, 14, 5); ctx.fillStyle = 'rgba(255,250,224,.9)'; ctx.fillRect(tx, y - 2, 14, 1); ctx.fillStyle = 'rgba(204,166,92,.8)'; ctx.fillRect(tx, y + 2, 14, 1); }
}
// Rutig duk: tre rena toner, varje ruta med en ljus tråd upptill
export function cloth(w, h, a = F.tomat[2], b = F.gradde[0]) {
  return cached(`duk|${w}x${h}|${a}`, () => {
    const P = new Pix(w, h), m = mix(a, b, 0.55), farg = (i, j) => (i && j ? a : i || j ? m : b);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = farg((x >> 3) & 1, (y >> 3) & 1); if ((y & 7) === 0) c = mix(c, 0xffffff, 0.22); else if ((x & 7) === 7 || (y & 7) === 7) c = mul(c, 0.95); P.px(x, y, c); }
    return P.flush();
  });
}
// Bakbordet i designern: breda ekplankor med några kvistar och ett tunt mjölmoln
export function woodBench(w, h) {
  return cached(`bank|${w}x${h}`, () => {
    const P = new Pix(w, h), R = [0xf4d6a2, 0xe8c48a, 0xdcb478, 0xc29658];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const pl = Math.floor(y / 14), ly = y % 14, u = x + pl * 83, bit = Math.floor(u / 118), t = hash(bit, pl, 3);
      let c = ly === 0 ? R[0] : ly === 13 || u % 118 === 0 ? R[3] : t < 0.4 ? R[1] : mix(R[1], R[2], 0.6);
      const ad = (ly + Math.round(Math.sin((u % 118) * 0.05 + t * 9) * 2)) % 6;
      if (ad === 0 && ly > 1 && ly < 12 && hash(Math.floor(u / 26), y, 8) < 0.62) c = mix(c, R[3], 0.28);
      const kx = 30 + t * 60, d = Math.hypot((u % 118 - kx) / 4, (ly - 6.5) / 2.4); if (t > 0.72 && d < 1) c = d < 0.45 ? 0x9a6c3e : R[3];
      if (mjuk(x, y, 6, 22) > 0.74) c = mix(c, 0xfffaf0, mjuk(x, y, 6, 22) > 0.8 ? 0.5 : 0.24);
      P.px(x, y, c);
    }
    return P.flush();
  });
}
// Tegelväggen bakom tavlan: varma stenar med ljus överkant och tunn fog
export function brickWall(w, h, dim = 1) {
  return cached(`tegel|${w}x${h}|${dim}`, () => {
    const P = new Pix(w, h), R = F.tegel;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rad = Math.floor(y / 7), ly = y % 7, u = x + (rad & 1 ? 8 : 0), lx = u % 16, k = hash(Math.floor(u / 16), rad, 81), r = k < 0.24 ? 3 : 2;
      let c = ly === 6 || lx === 15 ? 0x4c2a2a : ly === 0 ? R[r - 1] : ly === 5 || lx === 14 ? mul(R[r], 0.86) : k > 0.9 ? mix(R[2], R[1], 0.55) : R[r];
      P.px(x, y, mul(c, dim));
    }
    return P.flush();
  });
}
// Liten mörk etikett med rundade hörn (namn, tips, tider): läsbar mot allt i köket
export function etikett(ctx, x, y, w, h, { bg = '#3a2228', kant = null, a = 0.92 } = {}) {
  const g = ctx.globalAlpha; ctx.globalAlpha = g * a;
  ctx.fillStyle = kant || INK; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
  ctx.fillStyle = bg; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.globalAlpha = g;
}

// ---------- knappar ----------
// style: 'tomato' (röd, huvudval), 'basil' (grön, bekräfta), 'paper' (lapp), 'chalk' (krita på tavlan),
// 'ghost' (avstängd). Returnerar true om knappen ritades nedtryckt.
export function btn(ctx, id, x, y, w, h, label, { style = 'tomato', font = BIG, disabled = false, icon = null, data = null, sel = false, sub = null } = {}) {
  const down = ui.pressed === id && !disabled;
  if (!disabled || style === 'chalk') ui.add(id, x, y, w, h, data);
  else ui.add('__disabled', x, y, w, h, { id });
  const o = down ? 1 : 0;
  if (style === 'chalk') {
    // kritad ram direkt på tavlan
    const col = disabled ? CHALK_DIM : sel ? GOLD : CHALK;
    ctx.fillStyle = col;
    for (let i = 1; i < w - 1; i++) { if (hash(x + i, y, 5) > 0.1) ctx.fillRect(x + i + o, y + o, 1, 1); if (hash(x + i, y + h, 5) > 0.1) ctx.fillRect(x + i + o, y + h - 1 + o, 1, 1); }
    for (let j = 1; j < h - 1; j++) { if (hash(x, y + j, 6) > 0.1) ctx.fillRect(x + o, y + j + o, 1, 1); if (hash(x + w, y + j, 6) > 0.1) ctx.fillRect(x + w - 1 + o, y + j + o, 1, 1); }
    if (sel) { ctx.fillStyle = 'rgba(255,210,63,.12)'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2); }
    drawLabel(ctx, x + o, y + o, w, h, label, col, null, font, icon, sub);
    return down;
  }
  const st = disabled ? (style === 'paper' ? 'pappav' : 'av') : sel ? (style === 'paper' ? 'vald' : 'morkvald') : style;
  ctx.drawImage(knapp(st, w, h, down), x, y);
  if (disabled && style !== 'paper') ctx.drawImage(ICONS.lock, x + w - 10, y + 2);
  const [text, tshadow] = KNAPP[st].text;
  drawLabel(ctx, x, y + (down ? 1 : -1), w, h, label, text, tshadow, font, icon, sub);
  return down;
}
// Knappens yta: [ljus, yta, undre yta, läpp, kant]. Läppen (3 punkter) försvinner när knappen trycks ner.
const KNAPP = {
  tomato: { r: [0xff9a78, 0xdc4638, 0xcc3a32, 0x8a2230, 0x4c1420], text: ['#fff8ea', '#7a1c28'] },
  basil: { r: [0xb4dc70, 0x58a044, 0x4a8e40, 0x2a6238, 0x163428], text: ['#fff8ea', '#1e4c30'] },
  paper: { r: [0xffffff, 0xfdf4e0, 0xf4e6c8, 0xc09a68, 0x54342a], text: ['#3a2226', null] },
  vald: { r: [0xfffbd8, 0xffe494, 0xf8d068, 0xb87c2c, 0x54342a], text: ['#4a2a1c', null] },
  pappav: { r: [0xe0d4c0, 0xd2c4ae, 0xc8b8a0, 0x9a8670, 0x6a564c], text: ['#80705e', null] },
  av: { r: [0xb8aca0, 0x988a80, 0x8c7e74, 0x645850, 0x3e3230], text: ['#fff8ea', '#5c504a'] },
  dark: { r: [0x4e786a, 0x2c4c42, 0x264238, 0x142822, 0x0c1a16], text: [CHALK, null] },
  morkvald: { r: [0xffe48c, 0x3e685a, 0x36594e, 0xa87424, 0x0c1a16], text: [GOLD, null] },
};
function knapp(st, w, h, ner) {
  return cached(`knapp|${st}|${w}x${h}|${ner}`, () => {
    const P = new Pix(w, h), [lj, yta, und, lapp, kant] = KNAPP[st].r, L = h > 14 ? 3 : 2, o = ner ? L - 1 : 0, H = h - o, l = ner ? 1 : L;
    P.rect(1, o, w - 2, H, kant); P.rect(0, o + 1, w, H - 2, kant);
    P.rect(1, o + 1, w - 2, H - 2, lapp);
    P.rect(1, o + 1, w - 2, H - 2 - l, yta); if (H > 18) P.rect(1, o + 1 + ((H - l) >> 1), w - 2, H - 2 - l - ((H - l) >> 1), und);
    P.hl(2, o + 1, w - 4, lj); P.px(1, o + 2, lj); P.vl(w - 2, o + 2, H - 3 - l, und);
    P.px(1, o + 1, kant); P.px(w - 2, o + 1, kant); P.px(1, o + H - 2, kant); P.px(w - 2, o + H - 2, kant);
    if (H > 18 && w > 30 && (st === 'tomato' || st === 'basil')) { P.hl(4, o + 3, 6, lj); P.px(3, o + 4, lj); }   // glansen i hörnet
    return P.flush();
  });
}
function drawLabel(ctx, x, y, w, h, label, color, shadow, font, icon, sub) {
  const lw = label ? tw(label, font) : 0;
  if (icon?.stor && h >= 20) { const st = icon.stor(); if (st.width + 4 + lw <= w - 6) icon = st; }
  const iw = icon ? icon.width + (icon.width > 9 ? 4 : 3) : 0;
  if (iw + lw > w - 4) (ui.over ||= new Set()).add(String(label));   // texten får inte plats (språkkollen läser ui.over)
  const fh = font === BIG ? 7 : 5;
  const totH = sub ? fh + 7 : fh;
  const ty = y + ((h - totH) >> 1) + (sub ? 0 : 0);
  let x0 = x + ((w - iw - lw) >> 1);
  if (icon) { ctx.drawImage(icon, x0, y + ((h - icon.height) >> 1)); x0 += iw; }
  if (label) txt(ctx, label, x0, ty, color, { font, shadow });
  if (sub) txt(ctx, sub, x + (w >> 1), ty + fh + 2, color, { font: SMALL, align: 'center' });
}
// Mätaren: rundad ränna med ljus överkant på fyllningen och kvartsstreck
export function meter(ctx, x, y, w, h, frac, { col = '#74b64c', bg = '#4a3038', full = '#f8d058' } = {}) {
  frac = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = INK; ctx.fillRect(x, y - 1, w, h + 2); ctx.fillRect(x - 1, y, w + 2, h);
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  const fw = Math.round(w * frac);
  ctx.fillStyle = frac >= 1 ? full : col; ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,230,.45)'; ctx.fillRect(x, y, fw, 1);
  if (h > 3) { ctx.fillStyle = 'rgba(60,20,30,.25)'; ctx.fillRect(x, y + h - 1, fw, 1); }
  ctx.fillStyle = 'rgba(44,26,32,.4)';
  for (let q = 1; q < 4; q++) ctx.fillRect(x + Math.round(w * q / 4), y, 1, h);
}
// halvmörk hinna över allt (bakom en dialog)
export function dim(ctx, a = 0.55) { ctx.fillStyle = `rgba(34,18,28,${a})`; ctx.fillRect(0, 0, 384, 216); }
export { css, SMALL, BIG };

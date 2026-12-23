// UTRUSTNINGSTAVLAN (0.10.0): femton saker i tio steg, åtta kort per sida. Öppnas från kvällens flikar Dagen och Lokalen.
// Ett låst kort säger vad som öppnar det. Ikonerna ritas en gång i spelets egna toner (rita.js).
import { ui, txt, btn, fit, card, chalkboard, dim, etikett, ICONS, GOLD, INK, CHALK, CHALK_DIM, BIG, SMALL } from '../ui.js';
import { cached } from '../pizza-art.js';
import { F, lös, platta, klot, ror, karta } from '../rita.js';
import { UTR, UTR_MAX, STAGES } from '../data.js';
import { utrNiva, utrLast, utrPris, utrFull, utrSumma, UTR_ALLA } from '../state.js';
import { t, kr } from '../i18n.js';

const T = F.tomat, M = F.massing, S = F.stal, G = F.gradde, B = F.basil, E = F.ek, V = F.valnot, BL = F.majblå, K = F.koppar;
const mossa = (Q, x, y, farg) => { klot(Q, x + 5, y + 2.5, 5, 2.5, farg); platta(Q, x + 1, y + 4, 9, 2, V, 2); };   // kursernas mössa
const RITA = {
  ugn: (Q) => { klot(Q, 7, 8, 7, 7, F.tegel); Q.rect(0, 11, 14, 3, F.tegel[3]); Q.hl(0, 11, 14, F.tegel[1]); Q.rect(4, 6, 6, 5, 0x401610); Q.rect(5, 8, 4, 3, 0xff8a28); Q.rect(6, 9, 2, 2, 0xffe880); },
  skor: (Q) => { for (const [x, y] of [[0, 2], [4, 7]]) { Q.rect(x, y, 4, 4, T[2]); Q.vl(x, y, 4, T[1]); Q.rect(x, y + 3, 9, 2, T[2]); Q.hl(x + 4, y + 3, 4, T[0]); Q.hl(x, y + 5, 10, G[0]); Q.px(x + 4, y + 2, G[0]); } },
  burk: (Q) => { platta(Q, 2, 3, 10, 11, BL, 0); Q.rect(3, 8, 8, 5, M[1]); Q.hl(3, 8, 8, M[0]); for (const [x, y] of [[4, 10], [7, 11], [9, 9]]) Q.px(x, y, M[3]); Q.hl(1, 2, 12, S[2]); klot(Q, 7, 1.5, 2, 2, M); },
  stolar: (Q) => { Q.vl(3, 0, 14, E[2]); Q.vl(2, 0, 14, E[1]); Q.hl(2, 1, 7, E[1]); Q.hl(2, 4, 7, E[2]); platta(Q, 2, 7, 10, 3, T, 1); Q.vl(11, 10, 4, E[3]); Q.vl(8, 0, 7, E[2]); },
  flygblad: (Q) => { platta(Q, 3, 0, 9, 11, G, 1); platta(Q, 1, 3, 9, 11, G, 0); Q.hl(3, 5, 5, T[1]); Q.hl(3, 7, 5, V[1]); Q.hl(3, 9, 4, V[1]); Q.rect(3, 11, 3, 2, B[1]); },
  moped: (Q) => { for (const x of [3, 11]) { klot(Q, x, 11, 2.8, 2.8, [S[3], S[3], S[4], S[4], S[4]]); Q.px(x, 11, S[0]); } Q.rect(3, 7, 8, 3, T[2]); Q.hl(3, 7, 8, T[1]); platta(Q, 0, 2, 5, 5, E, 1); Q.vl(10, 2, 6, T[2]); Q.hl(9, 2, 4, S[3]); },
  deg: (Q) => { platta(Q, 1, 7, 12, 7, K, 1); klot(Q, 7, 6, 6, 5, [0xfffaf0, 0xfcecd0, 0xf0d8b0, 0xd8b888, 0xc09c6c]); Q.px(5, 4, 0xd8b888); Q.px(8, 3, 0xd8b888); Q.hl(1, 9, 12, K[0]); },
  kaffe: (Q) => { platta(Q, 1, 4, 9, 8, G, 0); Q.hl(2, 4, 7, V[2]); Q.hl(2, 5, 7, V[3]); Q.vl(12, 5, 4, G[2]); Q.hl(10, 5, 2, G[1]); Q.hl(10, 9, 2, G[2]); Q.hl(0, 13, 12, G[3]); Q.vl(4, 0, 3, S[0]); Q.vl(7, 1, 2, S[0]); },
  telefon: (Q) => { platta(Q, 2, 6, 10, 8, T, 1); Q.rect(0, 2, 14, 3, T[2]); Q.hl(0, 2, 14, T[0]); Q.rect(0, 4, 4, 3, T[3]); Q.rect(10, 4, 4, 3, T[3]); klot(Q, 7, 10, 3, 3, G); Q.px(7, 10, V[2]); },
  lask: (Q) => { ror(Q, 3, 3, 8, 11, T); Q.hl(3, 2, 8, S[1]); Q.hl(3, 13, 8, S[3]); karta(Q, 3, 6, ['aa....aa', '.aaaaaa.', '..aaaa..'], { a: G[0] }); Q.vl(8, 0, 2, G[2]); },
  servkurs: (Q) => { mossa(Q, 1, 0, [S[4], S[4], S[4], S[4], S[4]]); platta(Q, 2, 7, 10, 7, G, 0); karta(Q, 4, 9, ['aa.aa', '.aba.', 'aa.aa'], { a: T[2], b: T[0] }); },
  glass: (Q) => { klot(Q, 5, 4, 3.4, 3.4, [0xfff0f0, 0xffc8d0, 0xf8a0b0, 0xd87c90, 0xb86078]); klot(Q, 9, 5, 3.2, 3.2, [0xffffff, 0xfff4d8, 0xf8e0b0, 0xe0c088, 0xc8a068]); for (let i = 0; i < 6; i++) Q.hl(3 + (i >> 1) + (i > 4 ? 1 : 0), 8 + i, 8 - i, i & 1 ? E[2] : E[1]); },
  kasskurs: (Q) => { platta(Q, 1, 7, 12, 7, S, 2); platta(Q, 3, 2, 8, 5, B, 1); Q.hl(4, 4, 6, G[0]); for (let i = 0; i < 4; i++) Q.px(3 + i * 2, 9, G[0]); Q.hl(3, 12, 8, M[1]); },
  bagkurs: (Q) => { klot(Q, 4, 4, 3.6, 3.6, G); klot(Q, 10, 4, 3.6, 3.6, G); klot(Q, 7, 3, 3.6, 3.4, G); Q.rect(3, 6, 8, 6, G[0]); Q.vl(10, 6, 6, G[2]); Q.hl(3, 11, 8, T[2]); Q.hl(3, 12, 8, G[2]); },
  stamkort: (Q) => { platta(Q, 0, 3, 14, 9, B, 1); Q.hl(1, 5, 12, B[3]); for (let i = 0; i < 4; i++) { Q.rect(2 + i * 3, 8, 2, 2, i < 3 ? M[1] : B[3]); } },
};
const ikon = (id) => cached('utr|' + id, () => lös(14, 14, RITA[id]));
const LIM = { servitor: 'Servitör', kassor: 'Kassör', bagare: 'Pizzabagare' };
export const PER_SIDA = 8;
export function utrVillkor(l) {
  if (l.lokal) return t('Låses upp i {0}', t(STAGES[l.lokal - 1].name));
  if (l.roll) return t('Anställ först: {0}', t(LIM[l.roll]));
  return t('Öppnas vid {0} nöjda gäster', l.nojda);
}
export function drawUtr(ctx, s, sida, nytt) {
  dim(ctx, 0.6); ui.add('utrblock', 0, 0, 384, 216);
  const x = 8, y = 20, w = 368, h = 193, sidor = Math.ceil(UTR.length / PER_SIDA);
  ctx.drawImage(chalkboard(w, h), x, y);
  const tw1 = txt(ctx, t('Utrustning'), x + 10, y + 8, GOLD, { font: BIG });
  txt(ctx, `${utrSumma(s)}/${UTR_ALLA}`, x + 18 + tw1, y + 10, CHALK_DIM);
  txt(ctx, kr(s.cash), x + w - 92, y + 9, GOLD, { font: BIG, align: 'right' });
  btn(ctx, 'utrsida:v', x + w - 86, y + 5, 22, 18, '', { style: 'paper', icon: ICONS.left, disabled: sida <= 0 });
  btn(ctx, 'utrsida:h', x + w - 60, y + 5, 22, 18, '', { style: 'paper', icon: ICONS.right, disabled: sida >= sidor - 1 });
  btn(ctx, 'closeov', x + w - 32, y + 5, 24, 18, '', { style: 'paper', icon: ICONS.cross });
  UTR.slice(sida * PER_SIDA, (sida + 1) * PER_SIDA).forEach((u, i) => {
    const cw = 172, ch = 37, cx = x + 9 + (i % 2) * 178, cy = y + 27 + (i >> 1) * 40, last = utrLast(s, u), n = utrNiva(s, u.id), full = utrFull(s, u), pris = utrPris(s, u);
    card(ctx, cx, cy, cw, ch, { tape: false, line: false, tint: full ? 0xe4f2dc : last ? 0xd8d0c4 : 0xfbf6ea });
    if (last) ctx.globalAlpha = 0.45;
    ctx.drawImage(ikon(u.id), cx + 5, cy + 6);
    ctx.globalAlpha = 1;
    const tx = cx + 25;
    txt(ctx, fit(t(u.name), last ? cw - 32 : 92, BIG), tx, cy + 4, last ? '#6a6050' : INK, { font: BIG });
    if (last) { ctx.drawImage(ICONS.lock, tx - 1, cy + 15); txt(ctx, fit(utrVillkor(last), cw - 40), tx + 9, cy + 17, '#7a1a22'); txt(ctx, fit(t(u.desc), cw - 32), tx, cy + 27, '#6a6050'); return; }
    for (let k = 0; k < UTR_MAX; k++) { ctx.fillStyle = INK; ctx.fillRect(tx + k * 7, cy + 15, 6, 5); ctx.fillStyle = k < n ? '#74b64c' : '#e6d2ae'; ctx.fillRect(tx + k * 7 + 1, cy + 16, 4, 3); }
    txt(ctx, fit(t(u.desc), cw - 32), tx, cy + 27, '#1d5a2c');
    if (full) { ctx.drawImage(ICONS.check, cx + cw - 14, cy + 6); return; }
    btn(ctx, 'utr:' + u.id, cx + cw - 53, cy + 3, 50, 20, kr(pris), { style: 'basil', font: BIG, disabled: s.cash < pris, data: u.id });
    if (nytt.includes(u.id)) { etikett(ctx, cx - 3, cy - 3, 9, 9, { bg: '#cc3a32', kant: '#7a1a1e', a: 1 }); txt(ctx, '!', cx + 1, cy - 1, '#fff8ec'); }
  });
}
export { ikon as utrIkon, SMALL, CHALK };

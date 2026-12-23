// SMÅSAKERNA som scenerna ritar varje bildruta: mopeden, ljuset på borden, locket på soptunnan, ugnens mätare,
// inredningens bilder, receptbokens uppslag och byggställningen. Allt målas en gång och cachas.
import { Pix } from '../core/floor-pix.js';
import { cached } from '../pizza-art.js';
import { F, LINJE, mix, sak, platta, ror, klot, karta, lov, lös } from '../rita.js';

const T = F.tomat, M = F.massing, G = F.gradde, S = F.stal, B = F.basil, J = [0x8a8696, 0x5c5a6e, 0x42405a, 0x2e2c44, 0x211e34];

// mopeden med pizzalådan baktill, nosen åt höger; rider = budet i hjälm
export function moped(rider) {
  return cached('moped' + rider, () => {
    const P = new Pix(34, 38, -1, -15);
    P.hl(2, 20, 27, LINJE, 0.3); P.hl(4, 21, 23, LINJE, 0.3);
    sak(P, 0, -13, 31, 34, (Q) => {
      for (const x of [6.5, 24.5]) { klot(Q, x, 29, 4.5, 4.5, J); klot(Q, x, 29, 2, 2, S); }
      Q.rect(6, 22, 16, 6, T[2]); Q.hl(7, 21, 13, T[1]); Q.hl(6, 22, 14, T[1]); Q.hl(8, 27, 14, T[3]); Q.rect(3, 24, 5, 3, T[2]); Q.hl(3, 24, 5, T[1]);   // karossen
      Q.rect(14, 26, 9, 2, S[2]); Q.hl(14, 26, 9, S[0]);                                  // fotplattan
      for (let i = 0; i < 11; i++) { Q.px(22 + (i >> 2), 15 + i, T[1]); Q.px(23 + (i >> 2), 15 + i, T[2]); Q.px(24 + (i >> 2), 15 + i, T[3]); }   // framskölden
      Q.hl(19, 14, 7, J[1]); Q.hl(19, 13, 3, J[3]); Q.rect(25, 16, 3, 3, 0xfff4b0); Q.px(27, 18, M[1]);
      Q.rect(9, 19, 11, 3, F.valnot[2]); Q.hl(9, 19, 11, F.valnot[0]);                    // sadeln
      platta(Q, 0, 11, 11, 11, F.ek, 1); Q.hl(1, 14, 9, F.ek[3]); klot(Q, 5.5, 18, 3, 2.4, [0xffeab0, 0xf8cc70, 0xe0a050, 0xc07c40, 0xa06030]); Q.px(4, 17, T[1]); Q.px(6, 18, T[1]);
      if (rider) {
        ror(Q, 12, 9, 7, 10, F.majblå); Q.rect(17, 11, 5, 2, F.majblå[2]); Q.rect(21, 12, 2, 2, 0xf4c49c); Q.rect(15, 18, 5, 5, F.majblå[4]);
        klot(Q, 15.5, 4.5, 4.5, 4.5, T); Q.rect(16, 4, 4, 3, 0xf4c49c); Q.px(18, 5, LINJE); Q.hl(12, 2, 8, G[0]);
      }
    });
    return P.flush();
  });
}
export const drawMoped = (ctx, x, y, rider) => ctx.drawImage(moped(rider), x - 1, y - 15);

// ljuset i den lilla lerskålen; f = flamman är hög eller låg
export function drawLjus(ctx, x, y, f) {
  ctx.drawImage(cached('ljus' + f, () => lös(5, 11, (Q) => { platta(Q, 0, 8, 5, 3, F.koppar, 1); Q.rect(1, 4, 3, 4, G[0]); Q.vl(3, 4, 4, G[2]); Q.rect(2, f ? 0 : 1, 1, f ? 4 : 3, 0xffb040); Q.px(2, f ? 2 : 3, 0xfffbd0); Q.px(f ? 1 : 3, 2, 0xffd860); })), x - 3, y - 11);
}
// locket på soptunnan när något slängs
export const drawLock = (ctx) => { ctx.fillStyle = '#2c1a20'; ctx.fillRect(5, 83, 13, 2); ctx.drawImage(cached('sopplock', () => lös(15, 4, (Q) => { Q.rect(1, 1, 13, 1, S[1]); Q.rect(0, 2, 15, 2, S[2]); Q.hl(1, 1, 11, S[0]); Q.hl(0, 3, 15, S[3]); Q.rect(6, 0, 3, 1, S[1]); })), 2, 74); };

// åskmolnet över en gäst som tröttnat
export const moln = () => cached('moln', () => lös(11, 6, (Q) => { klot(Q, 3, 3.6, 3, 2.4, J); klot(Q, 6, 2.6, 3, 2.6, J); klot(Q, 9, 3.8, 2.4, 2.2, J); Q.hl(1, 5, 9, J[2]); }));
export const hjarta = () => cached('hjarta', () => lös(5, 5, (Q) => karta(Q, 0, 0, ['ab.bb', 'abbbb', 'bbbbc', '.bbc.', '..c..'], { a: 0xffd0c0, b: T[1], c: T[2] })));

// guldpilen (guiden och kvällens tips), nedåt eller uppåt
export const pil = (upp) => cached('guidepil' + upp, () => {
  const c = lös(13, 14, (Q) => { for (let i = 0; i < 7; i++) Q.hl(i, 7 + i, 13 - i * 2, i < 3 ? M[1] : M[2]); Q.hl(0, 7, 13, M[0]); Q.rect(4, 0, 5, 8, M[1]); Q.vl(4, 0, 8, M[0]); Q.vl(8, 0, 7, M[2]); Q.hl(4, 0, 5, 0xfffbe0); });
  if (!upp) return c;
  const v = document.createElement('canvas'); v.width = c.width; v.height = c.height; const g = v.getContext('2d'); g.translate(0, c.height); g.scale(1, -1); g.drawImage(c, 0, 0); return v;
});

// inredningens bilder på korten, 18 × 20
export function inredBild(id) {
  return cached('inred|' + id, () => lös(16, 18, (Q) => {
    if (id === 'vaxter') { ror(Q, 7, 9, 2, 4, F.valnot); lov(Q, [[8, 4.5, 5, 4.5], [4, 6.5, 3.5, 3], [12, 6.5, 3.5, 3]]); platta(Q, 3, 12, 10, 2, F.tegel, 1); for (let j = 0; j < 4; j++) ror(Q, 4 + (j >> 1), 14 + j, 8 - (j >> 1) * 2, 1, F.tegel); }
    else if (id === 'lampor') { Q.rect(7, 0, 2, 2, J[1]); Q.hl(5, 2, 6, J[1]); Q.hl(3, 3, 10, J[2]); Q.rect(4, 4, 8, 10, 0xffdc78); Q.rect(5, 5, 3, 7, 0xfffbe0); Q.vl(4, 4, 10, J[2]); Q.vl(11, 4, 10, J[2]); Q.rect(3, 14, 10, 2, J[1]); Q.rect(6, 16, 4, 1, J[3]); }
    else if (id === 'bord') { ror(Q, 7, 8, 2, 8, J); Q.rect(3, 16, 10, 2, J[2]); Q.hl(3, 16, 10, J[0]); for (let y = 0; y < 7; y++) for (let x = 0; x < 16; x++) if (y < 6 || x % 4 < 2) { const a = (x >> 1) & 1, b = (y >> 1) & 1; Q.px(x, y + 2, a && b ? T[2] : a || b ? 0xf2a090 : G[0]); } }
    else { Q.rect(0, 3, 16, 12, 0x4c2440); Q.box(1, 4, 14, 10, 0xff78b8); Q.hl(1, 4, 14, 0xffc0dc); karta(Q, 4, 6, ['aaaaaaaa', '.acccca.', '..acca..', '...aa...'], { a: 0xffe490, c: T[1] }); }
  }));
}

// receptboken: läderpärm med mässingshörn och två krämvita sidor. L, R = sidornas vänsterkant inne i bilden
export function bokBild(w, h, L, R, py, pw, ph) {
  return cached(`bok|${w}`, () => {
    const P = new Pix(w, h), r = [0xc87048, 0xa0502e, 0x803a28, 0x5e2a24, 0x421e20];
    P.rect(1, 0, w - 2, h, LINJE); P.rect(0, 1, w, h - 2, LINJE); platta(P, 1, 1, w - 2, h - 2, r, 1); P.box(3, 3, w - 6, h - 6, r[2]); P.hl(4, 4, w - 8, r[0]);
    for (const [x, y] of [[1, 1], [w - 7, 1], [1, h - 7], [w - 7, h - 7]]) { platta(P, x, y, 6, 6, M, 1); P.px(x + 2, y + 2, M[3]); }
    P.rect(L - 1, py - 1, R + pw - L + 2, ph + 2, LINJE); P.rect(L, py, R + pw - L, ph, G[2]);
    for (const x of [L, R]) { P.rect(x, py, pw, ph, 0xfffaee); P.hl(x, py, pw, 0xffffff); P.hl(x, py + ph - 1, pw, G[2]); P.hl(x + 4, py + 11, pw - 8, T[0]); }
    P.vl(L + pw - 1, py, ph, G[1]); P.vl(R, py, ph, G[1]); const m = (L + pw + R) >> 1; P.vl(m - 1, py, ph, G[3]); P.vl(m, py, ph, G[4]); P.vl(m + 1, py, ph, G[3]);
    return P.flush();
  });
}

// byggställningen: stålrör, plankor och grönt nät. n = hur långt nätet nått
export function stallning(w, h) {
  return cached(`stallning|${w}`, () => { const P = new Pix(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.px(x, y, (x + y) % 4 === 0 || (x - y + 400) % 4 === 0 ? B[1] : B[2], (x + y) % 4 === 0 ? 0.62 : 0.42); return P.flush(); });
}
export const stolpe = (h) => cached('stolpe' + h, () => lös(3, h, (Q) => { ror(Q, 0, 0, 3, h, S); for (let y = 26; y < h; y += 30) { Q.hl(0, y, 3, M[1]); Q.hl(0, y + 1, 3, M[3]); } }));
export const planka = (w) => cached('planka' + w, () => lös(w, 3, (Q) => { Q.hl(0, 0, w, F.ek[0]); Q.hl(0, 1, w, F.ek[1]); Q.hl(0, 2, w, F.ek[3]); for (let x = 16; x < w; x += 24) Q.px(x, 1, F.ek[3]); }));

// den runda skärbrädan i designern, 126 × 40
export const skarbrada = () => cached('skarbrada', () => {
  const P = new Pix(128, 42);
  const ell = (cy, c) => { for (let y = 0; y < 36; y++) { const b = Math.round(Math.sqrt(1 - ((y - 17.5) / 18) ** 2) * 62); P.rect(64 - b, cy + y, b * 2, 1, typeof c === 'function' ? c(y) : c); } };
  ell(5, F.valnot[4]); ell(4, F.ek[4]); ell(3, F.ek[3]); ell(1, F.ek[3]);
  for (let y = 0; y < 34; y++) { const b = Math.round(Math.sqrt(1 - ((y - 16.5) / 17) ** 2) * 61); for (let x = -b; x < b; x++) { const pl = Math.floor((x + 200) / 25) % 3, k = Math.abs(((x + 200) % 25)) === 0; const d = Math.hypot(x / 61, (y - 16.5) / 17); P.px(64 + x, 1 + y, k ? F.ek[2] : d > 0.955 && y < 16 ? 0xffe4b8 : Math.abs(d - 0.84) < 0.022 ? F.ek[2] : [F.ek[1], mix(F.ek[1], F.ek[0], 0.35), mix(F.ek[1], F.ek[2], 0.22)][pl]); } }
  return P.flush();
});

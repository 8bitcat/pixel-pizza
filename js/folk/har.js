// FRISYRERNA. Varje frisyr beskrivs med hur långt håret går ned i var och en av huvudets fjorton kolumner:
// framifrån (fram), från sidan (sida, kolumn 0 = nacken, 13 = pannan) och bakifrån (bak). a–g = 10–16 rader.
// upp/ut = hur mycket håret bygger utanför skallen, hang = rader som faller ned över ryggen, yta = hårets struktur.
export const FRISYR = {
  short: { upp: 2, ut: 0, fram: '65433233344456', sida: 'bbb98776543333', bak: 11 },
  side: { upp: 2, ut: 0, fram: '76544433322256', sida: 'bba98776554433', bak: 10 },
  long: { upp: 2, ut: 1, fram: 'ga543322223359', sida: 'gggggc76543333', bak: 13, hang: 7, slinga: 5 },
  ponytail: { upp: 1, ut: 0, fram: '54332222233345', sida: '99887765443222', bak: 10, extra: 'svans' },
  bun: { upp: 1, ut: 0, fram: '54322223322345', sida: '99887765443222', bak: 10, extra: 'knut' },
  curly: { upp: 3, ut: 1, fram: '87545434545578', sida: 'aaaa9887654544', bak: 11, yta: 'lock' },
  afro: { upp: 4, ut: 2, fram: '98543333334589', sida: 'ccccca98654333', bak: 12, yta: 'lock' },
  spiky: { upp: 3, ut: 0, fram: '64354353453456', sida: 'aa998776543534', bak: 10, yta: 'tagg' },
  bald: { upp: 0, ut: 0, fram: '70000000000007', sida: '98877700000000', bak: 0, kal: true },
  mohawk: { upp: 4, ut: 0, fram: '00000455400000', sida: '87766555444433', bak: 11, kam: true },
  bob: { upp: 2, ut: 1, fram: 'dc4444333344cd', sida: 'ddddddd6554444', bak: 13 },
  buzz: { upp: 0, ut: 0, fram: '54322222222345', sida: '98876655433222', bak: 9, yta: 'stubb' },
};
const djup = (s, i) => parseInt(s[Math.max(0, Math.min(13, i))], 17);

// håret framför huvudet. vy: 'fram' | 'sida' | 'bak'; (cx, y0) = huvudets mitt och översta rad, hog = huvudets höjd
export function ritaHar(P, stil, r, vy, cx, y0, hog, mossa) {
  const S = FRISYR[stil] || FRISYR.short;
  if (S.kal && vy === 'bak') { for (let y = 6; y < 10; y++) for (let i = 0; i < 14; i++) if (i < 3 - (y > 8) || i > 10 + (y > 8)) P.px(cx - 7 + i, y0 + y, r[i < 7 ? 2 : 3]); return; }
  const upp = mossa ? 0 : S.upp, ut = S.ut, rx = 7 + ut, topp = y0 - upp, mitt = y0 + 6;
  for (let y = topp; y < y0 + 17; y++) for (let x = cx - rx; x < cx + rx; x++) {
    const i = x - cx + 7, a = (x + 0.5 - cx) / rx, b = y < mitt ? (mitt - y - 0.5) / (6 + upp) : 0;
    if (a * a * 0.96 + b * b > 1.02) continue;
    if (S.kam && vy !== 'sida' && Math.abs(x + 0.5 - cx) > 2) { if (y >= y0 + 2 && y < y0 + (vy === 'bak' ? 9 : 5) && (Math.abs(x + 0.5 - cx) > 5 || vy === 'bak')) P.px(x, y, r[3]); continue; }
    if (S.kam && vy === 'sida' && y >= y0 + 2) { if (y < y0 + djup(S.sida, i)) P.px(x, y, r[(x + y) & 1 ? 3 : 4]); continue; }
    let d = vy === 'bak' ? S.bak - (Math.abs(a) > 0.8 ? 1 : 0) : djup(S[vy], i);
    if (S.yta === 'tagg' && y < y0 && (x + y * 2 + 60) % 4 === 0) continue;
    if (S.yta === 'lock' && y === y0 + d - 1 && (x & 3) === 1) d -= 1;
    if (y >= y0 + Math.min(d, hog + 4)) continue;
    P.px(x, y, r[ton(S.yta, x, y, a, y - topp, d + upp, y0 + d - 1 === y)]);
  }
  if (S.extra === 'knut' && !mossa) boll(P, vy === 'sida' ? cx - 6 : cx, y0 - 3, 3.5, 3, r);
  if (S.extra === 'svans') {
    if (vy === 'sida') { for (let y = 0; y < 11; y++) for (let k = 0; k < (y > 8 ? 2 : 4); k++) P.px(cx - 11 + k + (y < 2 ? 2 : 0) + (y > 6 ? 1 : 0), y0 + 3 + y, r[k === 0 ? 1 : k < 2 ? 2 : 3]); P.rect(cx - 8, y0 + 4, 1, 2, 0xec5a40); }
    if (vy === 'bak') { for (let y = 0; y < 13; y++) for (let k = 0; k < (y > 10 ? 2 : 4); k++) P.px(cx - 2 + k + (y > 10 ? 1 : 0), y0 + 5 + y, r[k === 0 ? 1 : k === 3 ? 4 : 2]); P.rect(cx - 2, y0 + 4, 4, 1, 0xec5a40); }
  }
}
// hårets ton: glansband en bit ned, skugga åt höger och i spetsarna, strukturen ovanpå
function ton(yta, x, y, a, ned, langd, spets) {
  if (yta === 'lock') {
    // runda lockar: varje lock är 4×4, förskjuten varannan rad, med ljus prick uppe till vänster och skugga nere till höger
    const rad = Math.floor(ned / 3), u = (x + (rad & 1) * 2 + 40) & 3, v = ned % 3;
    const k = v === 0 && u === 1 ? 1 : (v === 2 && u > 1) || (v === 1 && u === 3) ? 3 : 2;
    return Math.min(4, Math.max(0, k + (a > 0.5 && k > 1 ? 1 : 0) - (ned < 5 && a < 0.1 && k < 3 ? 1 : 0)));
  }
  if (yta === 'stubb') return (x + y) & 1 ? 3 : 2;
  if (spets) return 3;
  const band = ned >= 2 + Math.abs(a) * 2 && ned < 4 + Math.abs(a) * 2;
  if (band && a < 0.45) return ned < 3 + Math.abs(a) * 2 && a < 0 ? 0 : 1;
  if (a > 0.72) return 3;
  return (x * 2 + (ned >> 2)) % 5 === 0 && ned > 3 ? 3 : 2;
}
function boll(P, cx, cy, rx, ry, r) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const a = (x + 0.5 - cx) / rx, b = (y + 0.5 - cy) / ry; if (a * a + b * b > 1) continue;
    P.px(x, y, r[a + b < -0.5 ? 1 : a + b < 0.4 ? 2 : 3]);
  }
}
// det som hänger bakom kroppen (ritas före bålen framifrån, efter den bakifrån)
export function ritaHang(P, stil, r, vy, cx, y0) {
  const S = FRISYR[stil]; if (!S?.hang) return;
  const b = vy === 'sida' ? [cx - 8, 6] : [cx - 7 - S.ut + 1, 14 + S.ut * 2 - 2];
  for (let y = 0; y < S.hang; y++) { const k = y > S.hang - 2 ? 1 : 0; for (let x = b[0] + k; x < b[0] + b[1] - k; x++) P.px(x, y0 + 12 + y, r[y === S.hang - 1 || x > b[0] + b[1] - 3 ? 4 : (x * 2 + (y >> 2)) % 5 === 0 ? 3 : x < b[0] + 3 ? 1 : 2]); }
}

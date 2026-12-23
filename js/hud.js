// Remsan överst (18 px): lokalens titel, dagen, nästa mål med mätare, kassan och klockan.
// Progressionen syns alltid – i serveringen och i kvällsmenyn.
import { txt, meter, ICONS, GOLD, CHALK, BIG, SMALL, fit } from './ui.js';
import { stageOf, stageReady, hireMeters, utrForslag, utrPris } from './state.js';
import { t, kr } from './i18n.js';
import { HUD_H } from './room.js';
import { Pix, F } from './rita.js';
import { cached } from './pizza-art.js';

// Nästa mål: { title, a: {icon, have, need, txt}, b: {...} }
export function nextGoal(s) {
  const st = stageReady(s), m = hireMeters(s);
  // först personalen i den lokal där man får anställa (servitören, sedan pizzabagaren), sedan nästa lokal (s2, 0.7.0)
  if (!m.locked && !m.full) return {
    title: m.role === 'bagare' ? t('Nästa: anställ en pizzabagare') : m.role === 'kassor' ? t('Nästa: anställ en kassör') : t('Nästa: anställ en servitör'),
    a: { icon: 'coin', have: m.cash, need: m.needCash, txt: `${Math.max(0, Math.round(m.cash))}/${m.needCash}` },
    b: { icon: 'slice', have: m.avg, need: m.needAvg, txt: `${m.avg.toFixed(1)}/${m.needAvg}` },
  };
  if (st) return {
    title: t('Nästa: {0}', t(st.stage.name)),
    a: { icon: 'smile', have: s.happyTotal, need: st.stage.needHappy, txt: `${s.happyTotal}/${st.stage.needHappy}` },
    b: { icon: 'coin', have: s.cash, need: st.stage.cost, txt: `${Math.max(0, Math.round(s.cash))}/${st.stage.cost}` },
  };
  const u = utrForslag(s);   // allt annat är klart: nästa steg i utrustningen (0.10.0)
  if (u) return { title: t('Nästa: {0}', t(u.name)), a: { icon: 'coin', have: s.cash, need: utrPris(s, u), txt: `${Math.max(0, Math.round(s.cash))}/${utrPris(s, u)}` }, b: null };
  return { title: t('Nästa: fler lokaler (i en uppdatering)'), a: null, b: null };
}
const smile = () => ICONS.smile;
// remsan: mörkt valnötsträ med ljus överkant och pizzeriaduken som bård
const remsa = () => cached('hud', () => {
  const P = new Pix(384, HUD_H);
  P.rect(0, 0, 384, HUD_H, 0x3e2228); P.hl(0, 0, 384, 0x6e4440); P.hl(0, 1, 384, 0x4c2c30); P.hl(0, HUD_H - 3, 384, 0x2c1a20);
  for (let x = 0; x < 384; x++) for (let y = 0; y < 2; y++) P.px(x, HUD_H - 2 + y, ((x >> 1) + y) & 1 ? F.tomat[1] : F.gradde[0]);
  return P.flush();
});
// cash: kassan som visas (dagen räknar upp den när gästerna betalar, 0.5.0); pause: ⏸-knappen längst till höger
// (dagen lägger själv tryckytan); bump: 0–1, kassan lyser grönt en stund efter en betalning
export function drawHud(ctx, s, { clock = null, clockCol = null, cash: shown = null, pause = false, pauseDown = false, bump = 0 } = {}) {
  ctx.drawImage(remsa(), 0, 0);
  const st = stageOf(s);
  txt(ctx, t(st.name), 4, 2, GOLD, { font: BIG, shadow: '#5a3a10' });
  txt(ctx, t('Dag {0}', s.day) + (clock ? '  ' + clock : ''), 4, 11, clockCol || CHALK);
  // mål
  const g = nextGoal(s), mx = 118;
  txt(ctx, fit(g.title, 180), mx, 2, '#f4dca0');
  let x = mx;
  for (const part of [g.a, g.b]) {
    if (!part) continue;
    const ic = part.icon === 'coin' ? ICONS.coin : part.icon === 'slice' ? ICONS.slice : smile();
    ctx.drawImage(ic, x, 9 + (ic.height < 7 ? 1 : 0));
    x += ic.width + 2;
    meter(ctx, x, 11, 34, 3, part.need ? part.have / part.need : 1);
    x += 37;
    txt(ctx, part.txt, x, 10, part.have >= part.need ? '#8ee03c' : CHALK);
    x += 56;
  }
  // kassan
  const val = shown ?? s.cash, right = pause ? 357 : 380;
  const cash = kr(val);
  const col = val < 0 ? '#ff6a6a' : bump > 0 ? '#8ee03c' : '#fff4c0';
  const lift = bump > 0.8 ? 2 : bump > 0.55 ? 1 : 0;   // kassan studsar när mynten landar (a1, 0.5.8)
  const w = txt(ctx, cash, right, 2 - lift, col, { font: BIG, align: 'right', shadow: '#3a2a10' });
  ctx.drawImage(ICONS.coin, right - w - 9, 2 - lift);
  if (pause) {
    // ⏸: två gräddvita staplar på en liten tomatröd knapp
    ctx.drawImage(cached('paus|' + pauseDown, () => {
      const P = new Pix(20, 15), o = pauseDown ? 1 : 0;
      P.rect(1, o, 18, 15 - o, 0x2c1a20); P.rect(0, 1 + o, 20, 13 - o, 0x2c1a20);
      P.rect(1, 1 + o, 18, 13 - o, F.tomat[3]); P.rect(1, 1 + o, 18, 11, F.tomat[2]); P.hl(2, 1 + o, 16, F.tomat[0]);
      for (const x of [6, 11]) { P.rect(x, 3 + o, 3, 7, F.gradde[0]); P.hl(x, 9 + o, 3, F.gradde[2]); }
      return P.flush();
    }), 361, 0);
  }
}
export { SMALL };

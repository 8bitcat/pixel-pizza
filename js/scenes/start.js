// STARTSKÄRMEN: kvällsgatan snett uppifrån (gata.js) – Hålet i väggen med lucka och pyttliten uteservering,
// folk som köar och äter, bilar. Neonskylten står på taket. Spela / Fortsätt och språkval (språktavlan, 15 språk).
import { BIG, SMALL, ctxText } from '../core/floor-pix.js';
import { ui, btn, txt, tw, wrap, fit, dim, chalkboard, ICONS, GOLD, INK, CHALK, CHALK_DIM } from '../ui.js';
import { makeStreet } from './gata.js';
import { BAKER_LOOK } from './day.js';
import { play, isMuted, setMuted, isSorl, setSorl, music } from '../sound.js';
import { t, kr, LANG, LANGS, setLang, langName } from '../i18n.js';
import { VERSION, WEB } from '../config.js';
import { dailyOn, dailyNews, giftState, giftAmount, claimGift, ensureDaily, questText, today } from '../daily.js';
let autoShown = '';   // dagens gåva öppnas av sig själv en gång per kalenderdag
const PRIVACY = WEB + 'privacy.html';

// «Fler spel från 8bitcat»: allt som är ute i App Store (samma lista som Santa Surfer, 2026-12-12), namnen i App
// Store på svenska och engelska och ikonerna i img/more/<id>.jpg (ligger i appen, så rutan fungerar utan nät).
// bara = visas bara på det språket.
const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },
  { id: '6841989640', sv: 'Momiji: Lär dig japanska', en: 'Momiji: Learn Japanese' },
  { id: '6840662887', sv: 'Strength Stretching', en: 'Strength Stretching' },
  { id: '6821125548', sv: 'Pixelskolan: Matte & läxor', bara: 'sv' },
  { id: '6842198520', sv: 'Elprisprognos: Elpris idag', bara: 'sv' },
];
// ikonerna förminskas en gång till 24×24 spelpixlar (mjukt), sedan förstoras de med heltal som allt annat
const ICON_PX = 24, iconCache = {};
function moreIcon(id) {
  if (iconCache[id] !== undefined) return iconCache[id];
  iconCache[id] = null;
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = ICON_PX; c.height = ICON_PX;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, ICON_PX, ICON_PX);
    iconCache[id] = c;
  };
  img.onerror = () => { iconCache[id] = false; };
  img.src = `img/more/${id}.jpg`;
  return null;
}
const storeUrl = (id) => `https://apps.apple.com/app/id${id}?pt=129555837&ct=pixelpizza-flerspel&mt=8`;

export function makeStart(G) {
  music('kvall');
  let tm = 0, confirmNew = 0, more = false, langs = false, meny = false, guideMsg = 0, daily = false, gotT = 0, got = 0;
  if (G.hasSave() && dailyNews(G.save) && autoShown !== today()) { autoShown = today(); daily = true; G.st8?.('gava_visad'); }
  // I DAG (0.6.0): dagens gåva i en svit på sju dagar och dagens tre uppdrag
  function drawDaily(ctx) {
    const sv = G.save;
    dim(ctx, 0.6);
    ui.add('dailyblock', 0, 0, 384, 216);
    const x = 12, y = 8, w = 360, h = 200;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Dagens gåva'), x + 10, y + 9, GOLD, { font: BIG });
    txt(ctx, t('Missa en dag så börjar gåvorna om'), x + 10, y + 20, CHALK_DIM);
    btn(ctx, 'closedaily', x + w - 30, y + 5, 26, 20, '', { style: 'paper', icon: ICONS.cross });
    const g = giftState(sv), bw = 44, gap = 4, gx = x + ((w - (7 * bw + 6 * gap)) >> 1), gy = y + 32;
    for (let i = 0; i < 7; i++) {
      const bx = gx + i * (bw + gap), cur = i === g.idx, past = i < g.idx || (cur && !g.ready), big = i === 6;
      ctx.fillStyle = past ? '#2e4a34' : big ? '#5a4416' : '#2a2a30'; ctx.fillRect(bx, gy, bw, 30);
      if (cur && g.ready && (tm * 3 | 0) % 2 === 0) { ctx.fillStyle = GOLD; ctx.fillRect(bx - 1, gy - 1, bw + 2, 1); ctx.fillRect(bx - 1, gy + 30, bw + 2, 1); ctx.fillRect(bx - 1, gy, 1, 30); ctx.fillRect(bx + bw, gy, 1, 30); }
      txt(ctx, t('Dag {0}', i + 1), bx + (bw >> 1), gy + 3, past ? '#8ee03c' : CHALK, { align: 'center' });
      ctx.drawImage(past ? ICONS.check : ICONS.gift, bx + (bw >> 1) - 2, gy + 11);
      txt(ctx, kr(giftAmount(sv, i)), bx + (bw >> 1), gy + 20, big ? GOLD : CHALK, { align: 'center' });
    }
    if (g.ready) btn(ctx, 'claim', 192 - 75, y + 68, 150, 24, t('Hämta {0}', kr(giftAmount(sv, g.idx))), { style: 'tomato', font: BIG, icon: ICONS.gift });
    else txt(ctx, t('Kom tillbaka i morgon för nästa gåva'), 192, y + 76, '#8ee03c', { align: 'center' });
    if (gotT > 0) txt(ctx, '+' + kr(got), 192, y + 80 - Math.round((1.6 - gotT) * 10), GOLD, { font: BIG, align: 'center', shadow: '#3a2a10' });
    ctx.fillStyle = 'rgba(236,232,220,.25)'; for (let xx = x + 10; xx < x + w - 10; xx += 2) ctx.fillRect(xx, y + 100, 1, 1);
    txt(ctx, t('Dagens uppdrag'), x + 10, y + 106, GOLD, { font: BIG });
    const d = ensureDaily(sv);
    (d?.q || []).forEach((q, i) => {
      const ry = y + 122 + i * 20;
      ctx.fillStyle = q.done ? '#2f8f46' : '#5a5660'; ctx.fillRect(x + 12, ry, 9, 9);
      if (q.done) ctx.drawImage(ICONS.check, x + 14, ry + 2);
      txt(ctx, fit(questText(q), 190), x + 26, ry + 2, q.done ? '#8ee03c' : CHALK);
      const pw = 70, px = x + 222, f = Math.min(1, q.have / q.need);
      ctx.fillStyle = '#17151a'; ctx.fillRect(px, ry + 2, pw, 5);
      ctx.fillStyle = q.done ? '#45b964' : GOLD; ctx.fillRect(px, ry + 2, Math.round(pw * f), 5);
      const nn = q.need > 1 ? `${q.have}/${q.need}` : '';
      if (nn) txt(ctx, nn, px + (pw >> 1), ry + 10, CHALK_DIM, { align: 'center' });
      txt(ctx, '+' + kr(q.reward), x + w - 12, ry + 2, q.done ? CHALK_DIM : GOLD, { align: 'right' });
    });
    txt(ctx, t('Belöningen hamnar i kassan direkt. Nya uppdrag i morgon.'), x + 10, y + h - 12, CHALK_DIM);
  }
  const street = makeStreet(BAKER_LOOK, () => G.save?.inred);   // s6: inredningen syns på gatan
  function drawMore(ctx) {
    dim(ctx, 0.6);
    ui.add('moreblock', 0, 0, 384, 216);   // inget under rutan går att trycka på
    const x = 12, y = 10, w = 360, h = 198;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Fler spel från 8bitcat'), x + 10, y + 9, GOLD, { font: BIG });
    txt(ctx, t('Tryck på ett spel för att öppna App Store'), x + 10, y + 20, CHALK_DIM);
    btn(ctx, 'closemore', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    const list = MORE.filter((g) => !g.bara || g.bara === LANG);
    list.forEach((g, i) => {
      const col = i % 4, row = (i / 4) | 0, cx = x + 10 + col * 86, cy = y + 32 + row * 40;
      const id = 'more:' + g.id;
      ui.add(id, cx, cy, 82, 36, g.id);
      const d = ui.pressed === id ? 1 : 0;
      ctx.fillStyle = 'rgba(236,232,220,.07)'; ctx.fillRect(cx + d, cy + d, 82, 36);
      const ic = moreIcon(g.id);
      ctx.fillStyle = INK; ctx.fillRect(cx + 2 + d, cy + 5 + d, ICON_PX + 2, ICON_PX + 2);
      if (ic) ctx.drawImage(ic, cx + 3 + d, cy + 6 + d);
      const name = g[LANG] || g.en;
      wrap(name, 50).slice(0, 3).forEach((l, j) => txt(ctx, l, cx + 30 + d, cy + 6 + j * 8 + d, CHALK));
    });
  }
  // språktavlan (1.1): alla 15 språk på egna namn, tre spalter. Ett tryck byter och laddar om.
  function drawLangs(ctx) {
    dim(ctx, 0.6);
    ui.add('langblock', 0, 0, 384, 216);
    const w = 252, h = 168, x = 192 - (w >> 1), y = 108 - (h >> 1);
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Språk'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closelangs', x + w - 22, y + 7, 14, 13, '', { style: 'paper', icon: ICONS.cross });
    LANGS.forEach(([id, namn], i) => {
      const col = i % 3, row = (i / 3) | 0;
      btn(ctx, 'lang:' + id, x + 10 + col * 79, y + 28 + row * 26, 74, 20, namn.toUpperCase(), { style: id === LANG ? 'basil' : 'paper', font: SMALL, sel: id === LANG });
    });
  }
  // ⚙ Meny (0.5.0, rapporten u1): ljud, sorl, språk, guiden igen, börja om och integritet samlade med text.
  // Knapparna är 27 spelpixlar höga (45 punkter) och ligger ovanför hemlinjen.
  function drawMeny(ctx) {
    dim(ctx, 0.6);
    ui.add('menyblock', 0, 0, 384, 216);
    const has = G.hasSave(), w = 236, h = has ? 172 : 118, x = 192 - (w >> 1), y = has ? 20 : 40;
    ctx.drawImage(chalkboard(w, h), x, y);
    txt(ctx, t('Meny'), x + 10, y + 9, GOLD, { font: BIG });
    btn(ctx, 'closemeny', x + w - 30, y + 5, 24, 20, '', { style: 'paper', icon: ICONS.cross });
    const bw = 104, bh = 27, c1 = x + 10, c2 = x + w - 10 - bw;
    let ry = y + 30;
    btn(ctx, 'ljud', c1, ry, bw, bh, isMuted() ? t('Ljud av') : t('Ljud på'), { style: 'paper', font: SMALL, icon: isMuted() ? ICONS.soundOff : ICONS.sound, sel: !isMuted() });
    btn(ctx, 'sorl', c2, ry, bw, bh, isSorl() ? t('Sorl på') : t('Sorl av'), { style: 'paper', font: SMALL, icon: isSorl() ? ICONS.crowd : ICONS.crowdOff, sel: isSorl() });
    ry += bh + 6;
    btn(ctx, 'langs', c1, ry, bw, bh, langName().toUpperCase(), { style: 'paper', font: SMALL, icon: ICONS.globe });
    btn(ctx, 'integritet', c2, ry, bw, bh, t('Integritet'), { style: 'paper', font: SMALL, icon: ICONS.lock });
    ry += bh + 6;
    if (has) {
      btn(ctx, 'guideigen', c1, ry, bw, bh, t('Visa guiden igen'), { style: 'paper', font: SMALL, sel: !!G.save?.guideAgain });
      btn(ctx, 'new', c2, ry, bw, bh, confirmNew > 0 ? t('Säker? Tryck igen') : t('Börja om'), { style: confirmNew > 0 ? 'tomato' : 'paper', font: SMALL });
      ry += bh + 6;
      if (guideMsg > 0 || G.save?.guideAgain) wrap(t('Guiden visas nästa gång du spelar.'), w - 20).slice(0, 2).forEach((l, j) => txt(ctx, l, x + 10, ry + j * 8, CHALK));
    }
    txt(ctx, VERSION, x + 10, y + h - 12, CHALK_DIM);
  }
  return {
    name: 'start',
    update(dt) { tm += dt; if (gotT > 0) gotT -= dt; street.update(Math.min(dt, 0.1)); if (confirmNew > 0) confirmNew -= dt; if (guideMsg > 0) guideMsg -= dt; },
    draw(ctx) {
      street.draw(ctx);
      // neonskylten på taket: PIXEL PIZZA (BIG i 3×, heltalsskala) – flimrar lite
      const flick = Math.sin(tm * 13) > 0.97 ? 0.4 : 1;
      const title = 'PIXEL PIZZA', w3 = tw(title, BIG) * 3, bx = 192 - (w3 >> 1) - 8, bw = w3 + 16;
      ctx.fillStyle = '#2a2a32'; for (const lx of [bx + 14, bx + bw - 16]) ctx.fillRect(lx, 36, 2, 6);   // stagen ner till taket
      ctx.fillStyle = '#17151a'; ctx.fillRect(bx, 4, bw, 33);
      ctx.fillStyle = '#3a3440'; ctx.fillRect(bx, 4, bw, 1); ctx.fillRect(bx, 36, bw, 1);
      ctx.globalAlpha = flick;
      txt(ctx, 'PIZZERIA TYCOON', 192, 7, '#8ad8ff', { align: 'center' });
      ctxText(ctx, BIG, title, 192 - (w3 >> 1) + 1, 16, '#5a1014', 3);
      ctxText(ctx, BIG, title, 192 - (w3 >> 1), 15, '#ff5a4a', 3);
      ctx.globalAlpha = 1;
      // knapparna
      const has = G.hasSave();
      // knapparna står på trottoaren framför pizzerian, så att skyltfönstret syns helt
      // Spela och Spela ihop är 27 spelpixlar höga (45 punkter) och slutar ovanför hemlinjen (0.5.0)
      btn(ctx, 'play', 60, 181, 136, 27, has ? t('Fortsätt') : t('Spela'), { style: 'tomato', font: BIG, icon: ICONS.arrow, sub: has ? t('Dag {0}', G.save?.day ?? 1) : null });
      btn(ctx, 'flerspelare', 204, 181, 104, 27, t('Spela ihop'), { style: 'basil', font: SMALL, icon: ICONS.person });
      btn(ctx, 'meny', 6, 6, 56, 20, t('Meny'), { style: 'paper', font: SMALL, icon: ICONS.gear });
      btn(ctx, 'more', 6, 30, 56, 20, t('Fler spel'), { style: 'paper', font: SMALL });
      btn(ctx, 'butik', 322, 6, 56, 20, t('Butik'), { style: 'paper', font: SMALL, icon: ICONS.coin });
      if (has && dailyOn(G.save)) {
        btn(ctx, 'daily', 322, 30, 56, 20, t('I dag'), { style: 'paper', font: SMALL, icon: ICONS.gift });
        if (dailyNews(G.save) && (tm * 2 | 0) % 2 === 0) { ctx.fillStyle = '#17151a'; ctx.fillRect(373, 27, 7, 7); ctx.fillStyle = '#d9433b'; ctx.fillRect(374, 28, 5, 5); }
      }
      if (meny) drawMeny(ctx);
      if (more) drawMore(ctx);
      if (langs) drawLangs(ctx);
      if (daily) drawDaily(ctx);
    },
    click(r) {
      if (daily) {
        if (r.id === 'closedaily') { daily = false; play('click'); }
        else if (r.id === 'claim') { const a = claimGift(G.save); if (a) { got = a; gotT = 1.6; play('buy'); G.persist(); G.st8?.('gava_' + G.save.gift.n); } }
        return;
      }
      if (langs) {
        if (r.id === 'closelangs') { langs = false; play('click'); }
        else if (r.id.startsWith('lang:')) { const l = r.id.slice(5); play('click'); if (l !== LANG) { G.st8?.('sprak_' + l); G.persist?.(); setLang(l); } else langs = false; }
        return;
      }
      if (more) {
        if (r.id === 'closemore') { more = false; play('click'); }
        else if (r.id.startsWith('more:')) { play('click'); G.st8?.('fler_spel_oppnad'); try { window.open(storeUrl(r.data), '_blank'); } catch { /* ok */ } }
        return;
      }
      if (meny) {
        if (r.id === 'closemeny') { meny = false; confirmNew = 0; play('click'); }
        else if (r.id === 'langs') { langs = true; play('click'); }
        else if (r.id === 'ljud') { setMuted(!isMuted()); play('click'); }
        else if (r.id === 'sorl') { setSorl(!isSorl()); play('click'); }
        else if (r.id === 'integritet') { play('click'); try { window.open(PRIVACY, '_blank'); } catch { /* ok */ } }
        else if (r.id === 'guideigen' && G.save) {
          // guiden kommer tillbaka nästa dag som spelas: receptkortet och de tre första gästerna, pilarna på
          G.save.guideAgain = !G.save.guideAgain; G.save.guideDone = !G.save.guideAgain; if (G.save.guideAgain) G.save.guide = true;
          G.persist(); guideMsg = G.save.guideAgain ? 4 : 0; play('click'); G.st8?.('guide_igen');
        }
        else if (r.id === 'new') {
          if (confirmNew > 0) { play('click'); G.newGame(); }
          else { confirmNew = 2.5; play('tap'); }
        }
        return;
      }
      if (r.id === 'daily') { daily = true; play('click'); G.st8?.('i_dag'); return; }
      if (r.id === 'meny') { meny = true; play('click'); G.st8?.('meny_start'); return; }
      if (r.id === 'more') { more = true; play('click'); G.st8?.('fler_spel'); return; }
      if (r.id === 'butik') { G.openShop?.('start'); return; }
      if (r.id === 'flerspelare') { play('click'); G.st8?.('flerspelare'); G.goto('flerspelare'); return; }
      if (r.id === 'play') { play('click'); G.startGame(); }
    },
    key(code) { if (daily) { if (code === 'Escape') daily = false; return; } if (langs) { if (code === 'Escape') langs = false; return; } if (meny) { if (code === 'Escape') meny = false; return; } if (more) { if (code === 'Escape') more = false; return; } if (code === 'Enter' || code === 'Space') G.startGame(); },
    _debug: { openDaily() { daily = true; }, closeDaily() { daily = false; }, get daily() { return daily; }, openMore() { more = true; }, closeMore() { more = false; }, openMeny() { meny = true; }, closeMeny() { meny = false; }, get meny() { return meny; }, muted: () => isMuted() },
  };
}

// LOKALEN: måtten som köket, matsalen och kundernas köer bygger på. Själva målningen ligger i js/lokal/:
// rum.js (väggar, golv, hyllor, pass, menytavla), ugn.js (elugnen, stenugnen, guldet) och inventarier.js (bänken,
// facken, bord, stolar, skylt och växter). Allt målas en gång per dag och lokalsteg (Pix → canvas).
import { SMALL, textW } from './core/floor-pix.js';
import { t } from './i18n.js';

export const FW = 384, FH = 216;
export const HUD_H = 18;
export const WALL_B = 84;                 // där bakväggen möter golvet
export const KX1 = 264;                   // köksväggen slutar här (pelaren 264–275)
// stenugnen (steg 2): mosaikkupol som i Pixelcity, flyttad 11 px åt höger
export const OV = { cx: 132, rx: 49, ry: 40, by: 62, mx0: 110, mx1: 154, mTop: 42, mSpring: 50, base: 68, bot: 94 };
// elugnen (steg 1): plåtlåda med glaslucka
export const EL = { x0: 100, x1: 164, top: 36, door0: 47, door1: 70, bot: 76, legs: 92 };
export const PASS = { x0: 196, x1: 252, top: 68, front: 74, base: 92, plates: 210, boxes: 237 };
export const ISL = { x0: 18, x1: 262, top: 108, front: 124, base: 140 };
export const WS = { x: 140, y: 115 };     // degens plats på bänken (pizzans mitt)
export const STAND_Y = 121;               // där bagaren står bakom bänken
// sakerna på bänken, från vänster: jäslådan, tre såser, två ostar, åtta pålägg.
// Påläggsbackarna sätts varje morgon (setBench): menyns pålägg först, resten fylls med de vanliga.
// Utan gourmetköpet blir det alltid de åtta vanliga i samma ordning som förut.
const FIXED_BINS = [
  { id: 'deg', x: 37 },
  { id: 'tomat', x: 62 }, { id: 'vit', x: 74 }, { id: 'bbq', x: 86 },
  { id: 'mozzarella', x: 100 }, { id: 'cheddar', x: 114 },
];
export const BINS = [];
// Tomma fack (0.5.2, rapporten u3): det som är slut på morgonen samlas i ett grått fält i slutet av sin del av
// bänken, så att facken som går att använda blir bredare. empty = id:n som ligger i fältet. Utan tomma fack står
// allt som förut. BENCH_FIELDS: [{ x0, x1, ids }] (dagen skriver «N tomma» i fältet).
export const BENCH_FIELDS = [];
const ZONES = [{ ids: ['tomat', 'vit', 'bbq', 'mozzarella', 'cheddar'], x0: 56, x1: 126 }, { ids: null, x0: 159, x1: 262 }];
export const FIELD_W = 30;
export function setBench(tops, empty = []) {
  BINS.length = 0; BENCH_FIELDS.length = 0;
  const tp = tops.slice(0, 8);
  BINS.push(FIXED_BINS[0]);
  ZONES.forEach((z, zi) => {
    const ids = z.ids || tp;
    const tomma = ids.filter((id) => empty.includes(id)), fulla = ids.filter((id) => !empty.includes(id));
    if (!tomma.length) {   // som förut
      if (zi === 0) BINS.push(...FIXED_BINS.slice(1)); else BINS.push(...tp.map((id, i) => ({ id, x: 168 + i * 12 })));
      return;
    }
    const fw = Math.max(FIELD_W, Math.min(44, textW(SMALL, t('{0} tomma', tomma.length)) + 6));
    const fx1 = z.x1, fx0 = fx1 - fw;
    const room = fx0 - 3 - z.x0, p = fulla.length ? Math.min(22, Math.floor(room / fulla.length)) : 0;
    const start = z.x0 + Math.floor((room - p * fulla.length) / 2) + (p >> 1);
    fulla.forEach((id, i) => BINS.push({ id, x: start + i * p }));
    tomma.forEach((id, i) => BINS.push({ id, x: fx0 + 4 + Math.round((fw - 8) * (tomma.length > 1 ? i / (tomma.length - 1) : 0.5)), tom: true }));
    BENCH_FIELDS.push({ x0: fx0, x1: fx1, ids: tomma });
  });
}
setBench(['skinka', 'ananas', 'champinjoner', 'kebab', 'salami', 'oliver', 'paprika', 'lok']);
export const AISLE_Y = 168;
// borden: övre raden i matsalen (bubbla ovanför), nedre raden under bänken (bubbla vid sidan)
export const TABLES_ALL = [{ x: 290, y: 146 }, { x: 342, y: 146 }, { x: 44, y: 208 }, { x: 128, y: 208 }, { x: 199, y: 208 }]   // det femte bordet: Trattorian (0.7.0)
  .map((tb, i) => ({ ...tb, i, sx: tb.x + 11, sy: tb.y - 8 }));
export const TAKE = [{ x: 296, y: 212 }, { x: 360, y: 212 }];   // TA MED-luckans kö
export const SIGN = { x: 244, y: 208 };
export const MENU = { x: 279, y: 24, w: 102, h: 52 };
// fler än fem pizzor (köpet «Fler menyplatser»): tätare rader och en lite längre tavla
// 8–12 pizzor (menyplatser köpta för spelpengar, 0.2.2): två kolumner, namnen kortas och priset står på receptkortet
export function menuLayout(menu) {
  const n = menu.length;
  if (n > 7) { const rows = Math.ceil(n / 2); return { cols: 2, rows, pitch: 7, h: Math.max(MENU.h, 14 + rows * 7) }; }
  return { cols: 1, rows: n, pitch: n > 5 ? 6 : 8, h: n > 5 ? 57 : MENU.h };
}

// steg 1: lysrören i taket (det som blinkar ritas levande i dagen)
export const TUBES = [{ x: 60, w: 64 }, { x: 150, w: 64 }, { x: 300, w: 64 }];
// glaset i elugnen (för klippning av det som ritas inne i ugnen)
export const EL_GLASS = { x0: EL.x0 + 7, y0: EL.door0 + 3, x1: EL.x1 - 7, y1: EL.door0 + 18 };
// stenugnens valv: översta raden i öppningen för en kolumn
export function archTop(x) {
  const dx = (x + 0.5 - OV.cx) / 22;
  return Math.abs(dx) >= 1 ? OV.mSpring : Math.ceil(OV.mSpring - 8 * Math.sqrt(1 - dx * dx));
}
// skyltens text: ett ord = en rad, annars första ordet överst och resten under
export function signLines() { const w = t('Ta med').toUpperCase().split(' '); return w.length > 1 ? [w[0], w.slice(1).join(' ')] : w; }
// skyltens bredd (udda, minst 21 som förut)
export function signW() { return (Math.max(21, ...signLines().map((l) => textW(SMALL, l) + 6))) | 1; }

export { paintRoom, ovenGlow } from './lokal/rum.js';
export { paintBench, paintTable, paintChair, paintDecor } from './lokal/inventarier.js';

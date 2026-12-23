// Pizzerians folk utåt: slumpa ett utseende, hämta en bild, ställ en figur på golvet.
// Fälten i utseendet skickas mellan spelare (Spela ihop) och fröna sparas för anställda, så ordningen i slumpen är fast.
import { rita } from './figur.js';

const HUD = ['#fcdcc0', '#f4c49c', '#e4a878', '#c88858', '#a4683e', '#7c4a2c', '#5c3624'];
const HAR = ['#33222a', '#2a1e2c', '#54301e', '#472a24', '#7e4a28', '#b0703a', '#e0ac54', '#f2d684', '#b8b0ac', '#ece6da', '#c04a2c', '#4c5cb0', '#d070a4', '#3c9a74'];
const TYG = ['#d8443a', '#4a80cc', '#54a050', '#f0b83c', '#9460bc', '#4a4664', '#f0e2c4', '#e8803c', '#38a094', '#c44a7c', '#6c8ca4', '#fdf0d8', '#8c3444', '#3a7258'];
const BYXA = ['#4c70a4', '#3a4674', '#443848', '#ac9068', '#788494', '#6e4c36', '#64783e', '#8c3a38'];
const SKO = ['#3c2c34', '#f4ece0', '#7c4828', '#cc4438', '#4a74bc', '#e4b04c', '#4c4450'];
const VASKA = ['#4a4664', '#cc4438', '#4a80cc', '#54a050', '#e4a83c', '#7c5438', '#9460bc'];
const KLIPP = ['short', 'short', 'side', 'long', 'long', 'ponytail', 'bun', 'curly', 'afro', 'spiky', 'bald', 'mohawk', 'bob', 'buzz'];
const TROJA = ['tee', 'tee', 'stripes', 'hoodie', 'hoodie', 'jacket', 'sweater'], NEDRE = ['jeans', 'jeans', 'pants', 'pants', 'shorts', 'skirt'];

export function makeLook(slump = Math.random) {
  const en = (l) => l[(slump() * l.length) | 0], u = {};
  u.kid = slump() < 0.18; u.style = en(KLIPP); if (u.kid && u.style === 'bald') u.style = 'short';
  const h = slump(); u.hat = h < 0.1 ? 'cap' : h < 0.17 ? 'beanie' : null;
  u.bag = slump() < (u.kid ? 0.4 : 0.2) ? 'backpack' : slump() < 0.15 ? 'shoulder' : null;
  const g = slump(); u.glasses = g < 0.12 ? 'square' : g < 0.22 ? 'round' : g < 0.26 ? 'sun' : false;
  u.skin = en(HUD); u.hair = en(HAR); u.top = en(TROJA); u.shirt = en(TYG); u.accent = en(TYG);
  if (u.accent === u.shirt) u.accent = u.shirt === '#fdf0d8' ? '#d8443a' : '#fdf0d8';
  u.bottom = en(NEDRE); u.pants = en(BYXA); u.shoes = en(SKO); u.cap = en(TYG);
  u.beard = !u.kid && !['long', 'bob', 'ponytail', 'bun'].includes(u.style) && slump() < 0.34 ? en(['full', 'mustache', 'mustache', 'stubble']) : false;
  u.phones = !u.hat && slump() < 0.09; u.phoneColor = en(VASKA); u.bagColor = en(VASKA);
  u.build = u.kid ? 4 : en([5, 5, 6]); u.blush = slump() < 0.4;
  return u;
}

// förnamnen på anställda och flerspelarnas bagarnamn; numret sparas, så lägg bara till sist
export const FIRST_NAMES = ('Alva Elsa Maja Ella Wilma Saga Nora Vera Liv Stina Ines Greta Oscar Liam Noah Hugo William Elias Ludvig Sixten Vincent Frans Kalle Bosse '
  + 'Ahmed Leila Yusuf Mira Kenji Aiko Mateo Sofia Ivan Olga Birgitta Gunnar Sven Agneta').split(' ');

const bilder = new WeakMap(), HALL = new Set(['down', 'up', 'left', 'right']), INGEN = {};
export function personSprite(look, dir = 'down', bild = 0) {
  const u = look && typeof look === 'object' ? look : INGEN, d = HALL.has(dir) ? dir : 'down', n = bild >= 0 && bild < 10 ? bild | 0 : 0;
  if (!bilder.has(u)) bilder.set(u, {});
  const m = bilder.get(u);
  return (m[d + n] ||= rita(u, d, n));
}
// huvudets översta rad i bilden (för små porträtt)
export const hjassa = (look) => (look?.kid ? 9 : look?.hat === 'chef' ? 1 : 6);
export function drawPerson(ctx, x, y, look, dir, bild) {
  x = Math.round(x); y = Math.round(y);
  const b = look?.kid ? 5 : 6;
  ctx.fillStyle = 'rgba(44,26,32,.28)';
  ctx.fillRect(x - b, y - 1, b * 2, 2); ctx.fillRect(x - b + 2, y + 1, b * 2 - 4, 1);
  ctx.drawImage(personSprite(look, dir, bild), x - 12, y - 39 - (bild === 5 || bild === 6 ? (look?.kid ? 6 : 3) : 0));   // på stolen: upp så att bålen syns över bordet
}

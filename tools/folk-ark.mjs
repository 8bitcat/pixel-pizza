// Provark över figurerna: frisyrer × vyer, plagg, gångcykel, personal.   node tools/folk-ark.mjs → tools/out/folk.png
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';
const PORT = +(process.env.PP_PORT || 8963), srv = await startServer(PORT), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1290 } });
p.on('pageerror', (e) => console.log('FEL', e.message));
await p.goto(`http://127.0.0.1:${PORT}/version.json`);
console.log(await p.evaluate(async () => {
  const F = await import('/js/folk/index.js'), H = await import('/js/folk/har.js');
  document.body.innerHTML = ''; document.body.style.margin = 0;
  const c = document.createElement('canvas'); c.width = 500; c.height = 430; c.style.cssText = 'width:1500px;image-rendering:pixelated'; document.body.append(c);
  const x = c.getContext('2d'); x.fillStyle = '#d8c8a8'; x.fillRect(0, 0, 500, 430);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ut = (l, d, f, i, j) => F.drawPerson(x, 14 + i * 26, 42 + j * 42, l, d, f);
  Object.keys(H.FRISYR).forEach((st, i) => { const l = { ...F.makeLook(r), kid: false, style: st, hat: null, bag: null, phones: false, glasses: false }; ['down', 'right', 'up'].forEach((d, j) => ut(l, d, 0, i, j)); });
  const T = ['tee', 'stripes', 'hoodie', 'jacket', 'sweater', 'shirt', 'vest', 'chef', 'turtleneck', 'football'];
  T.forEach((t, i) => { const l = { ...F.makeLook(r), kid: false, top: t, hat: null, bag: null }; if (t === 'shirt') l.apron = true; if (t === 'chef') { l.hat = 'chef'; l.shirt = '#fffaee'; l.accent = '#cc3a32'; } ut(l, 'down', 0, i, 3); ut(l, 'right', 0, i, 4); ut(l, 'up', 0, i, 5); });
  const B = { skin: '#f4c49c', hair: '#7e4a28', style: 'long', top: 'chef', shirt: '#fffaee', accent: '#cc3a32', hat: 'chef', pants: '#443848', shoes: '#3c2c34', build: 5, blush: true };
  [0, 1, 3, 2, 4, 5, 6, 7, 9, 8].forEach((f, i) => { ut(B, 'down', f, i, 6); ut(B, 'right', f, i, 7); i < 9 && ut(B, 'up', f, i + 10, 7); });
  ['cap', 'beanie', 'beret', 'party'].forEach((h, i) => ['down', 'right', 'up'].forEach((d, j) => ut({ ...F.makeLook(r), kid: i > 2, hat: h, bag: null, phones: false }, d, 0, 13 + i, j)));
  ['square', 'round', 'sun'].forEach((h, i) => ['down', 'right'].forEach((d, j) => ut({ ...F.makeLook(r), kid: false, hat: null, glasses: h, style: 'short', beard: ['full', 'mustache', 'stubble'][i] }, d, 0, 11 + i, j + 3)));
  ['backpack', 'shoulder'].forEach((h, i) => ['down', 'right', 'up'].forEach((d, j) => ut({ ...F.makeLook(r), kid: i > 0, hat: null, bag: h }, d, 0, 15 + i, j + 3)));
  for (let i = 0; i < 38; i++) ut(F.makeLook(r), 'down', [0, 0, 6, 9][i % 4], i % 19, 8 + ((i / 19) | 0));
  return 'ok';
}));
await p.screenshot({ path: 'tools/out/folk.png' }); await b.close(); srv.close();

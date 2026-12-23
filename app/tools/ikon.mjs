// Appikonerna och startbilden till Xcode-projektet, ritade i 64×64 med spelets ritverktyg (bilderna: ikon-konst.js)
// och förstorade med heltal (16×). Sparas som RGB-PNG utan alfakanal (Apple nekar ikoner med alfa).
//   node app/tools/ikon.mjs
//   - AppIcon.appiconset (pizzan) och AppIcon-Bagare.appiconset (bagaren, PPO-testets ikon)   1024×1024 RGB
//   - Splash.imageset/splash-2732x2732*.png   mörk startbild med pizzan i mitten
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const XC = path.join(APP, 'ios/App/App/Assets.xcassets'), OUT = path.join(APP, 'out');
fs.mkdirSync(OUT, { recursive: true });
// ritverktyget vill ha en canvas; här räcker pixelbufferten
globalThis.document = { createElement: () => ({ getContext: () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }) };
const { pizzaIkon, bagarIkon } = await import('./ikon-konst.js');

// ---------- RGB-PNG (färgtyp 2, ingen alfa) ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function pngRGB(w, h, rgba) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2]; }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// förstora med heltal på en enfärgad botten
function stor(d, sida, k, botten = [0, 0, 0]) {
  const o = Buffer.alloc(sida * sida * 4), m = (sida - 64 * k) >> 1;
  for (let y = 0; y < sida; y++) for (let x = 0; x < sida; x++) {
    const a = Math.floor((x - m) / k), b = Math.floor((y - m) / k), i = (b * 64 + a) * 4, j = (y * sida + x) * 4, inne = a >= 0 && b >= 0 && a < 64 && b < 64 && d[i + 3];
    for (let c = 0; c < 3; c++) o[j + c] = inne ? d[i + c] : botten[c];
  }
  return pngRGB(sida, sida, o);
}
const pizza = stor(pizzaIkon().d, 1024, 16);
fs.writeFileSync(path.join(XC, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), pizza);
fs.writeFileSync(path.join(OUT, 'ikon.png'), pizza);
fs.writeFileSync(path.join(XC, 'AppIcon-Bagare.appiconset', 'AppIcon-Bagare.png'), stor(bagarIkon().d, 1024, 16));
const start = stor(pizzaIkon(false).d, 2732, 14, [0x10, 0x0e, 0x15]);
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) fs.writeFileSync(path.join(XC, 'Splash.imageset', f), start);
console.log('✓ AppIcon, AppIcon-Bagare (1024×1024 RGB) och startbilden (2732×2732)');

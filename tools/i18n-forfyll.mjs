// Förfyller js/i18n/<id>.js med texter som har exakt samma svenska nyckel i Cafe Tycoon eller Burger Tycoon
// (samma ordval i tycoon-spelen). Skriver bara nycklar som saknas. Resten översätts för sig.
//   node tools/i18n-forfyll.mjs [--rapport]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EN } from '../js/i18n-en.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDS = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const KALLOR = ['cafe-tycoon', 'burger-tycoon'];
for (const id of IDS) {
  const ref = {}, refEn = {};
  for (const k of KALLOR) {
    const f = path.join(ROOT, '..', k, 'js/i18n', id + '.js');
    const fe = path.join(ROOT, '..', k, 'js/i18n-en.js');
    if (!fs.existsSync(f)) continue;
    const T = ((await import(pathToFileURL(f).href)).default || {}).t || {};
    const E = (await import(pathToFileURL(fe).href)).EN || {};
    for (const [s, v] of Object.entries(T)) if (!(s in ref)) { ref[s] = v; refEn[s] = E[s]; }
  }
  const ut = {};
  for (const k of Object.keys(EN)) if (ref[k] && refEn[k] === EN[k]) ut[k] = ref[k];   // samma svenska OCH samma engelska
  fs.mkdirSync(path.join(ROOT, 'js/i18n'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'tools/_forfyll', id + '.json'), JSON.stringify(ut, null, 1));
  console.log(id, Object.keys(ut).length, '/', Object.keys(EN).length);
}

// Bygger js/i18n/<id>.js av tools/_forfyll/<id>.json (samma texter som Cafe/Burger Tycoon, i18n-forfyll.mjs) och
// tools/_forfyll/<id>-rest.json (de texter som bara finns i Pixel Pizza). Ordningen följer i18n-en.js.
//   node tools/i18n-bygg.mjs [id …]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from '../js/i18n-en.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLA = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALLA;
const las = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
for (const id of ids) {
  const A = las(path.join(ROOT, 'tools/_forfyll', id + '.json')), B = las(path.join(ROOT, 'tools/_forfyll', id + '-rest.json'));
  const rader = [];
  for (const k of Object.keys(EN)) { const v = B[k] ?? A[k]; if (typeof v === 'string') rader.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`); }
  const ut = `// Pixel Pizza på ${id} (1.1). Nyckeln är den svenska texten i t('…'), se js/i18n.js. Byggd med tools/i18n-bygg.mjs.\nexport default {\n  t: {\n${rader.join('\n')}\n  },\n};\n`;
  fs.mkdirSync(path.join(ROOT, 'js/i18n'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'js/i18n', id + '.js'), ut);
  console.log(`${id}: ${rader.length} / ${Object.keys(EN).length}`);
}

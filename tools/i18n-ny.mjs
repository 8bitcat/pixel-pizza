// Lägger in nya texter på alla 15 språk i ett svep (0.5.0).
//   node tools/i18n-ny.mjs <fil.json> "kommentar i i18n-en.js"
// fil.json: { "Svensk text": { "en": "…", "de": "…", "fr": "…", "es": "…", "it": "…", "pt": "…", "nl": "…",
//                              "nb": "…", "da": "…", "fi": "…", "pl": "…", "tr": "…", "id": "…", "cs": "…" }, … }
// Engelskan läggs sist i js/i18n-en.js, de övriga i tools/_forfyll/<id>-rest.json. Sedan byggs js/i18n/<id>.js
// om (tools/i18n-bygg.mjs). En text som redan finns skrivs över. Kolla efteråt: node tools/i18n-sprak.mjs --utan-butik
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IDS = ['de', 'fr', 'es', 'it', 'pt', 'nl', 'nb', 'da', 'fi', 'pl', 'tr', 'id', 'cs'];
const [fil, kommentar = 'nya texter'] = process.argv.slice(2);
if (!fil) { console.log('använd: node tools/i18n-ny.mjs <fil.json> "kommentar"'); process.exit(1); }
const NY = JSON.parse(fs.readFileSync(fil, 'utf8'));
let fel = 0;
for (const [sv, tr] of Object.entries(NY)) for (const id of ['en', ...IDS]) if (typeof tr[id] !== 'string') { fel++; console.log(`saknas ${id}: ${sv}`); }
if (fel) process.exit(1);
// engelskan
const enF = path.join(ROOT, 'js/i18n-en.js');
let en = fs.readFileSync(enF, 'utf8');
const { EN } = await import('file:///' + enF.replace(/\\/g, '/') + '?' + Date.now());
const q = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const nya = [];
for (const [sv, tr] of Object.entries(NY)) {
  if (sv in EN) {
    // byt ut den gamla raden om den står ensam på en rad
    const re = new RegExp(`^(\\s*)${q(sv).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}: .*,$`, 'm');
    if (re.test(en)) { en = en.replace(re, `$1${q(sv)}: ${q(tr.en)},`); continue; }
  }
  nya.push(`  ${q(sv)}: ${q(tr.en)},`);
}
if (nya.length) {
  const i = en.lastIndexOf('};');
  en = en.slice(0, i) + `  // ${kommentar}\n` + nya.join('\n') + '\n' + en.slice(i);
}
fs.writeFileSync(enF, en);
// övriga språk
for (const id of IDS) {
  const f = path.join(ROOT, 'tools/_forfyll', id + '-rest.json');
  const R = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  for (const [sv, tr] of Object.entries(NY)) R[sv] = tr[id];
  fs.writeFileSync(f, JSON.stringify(R, null, 1) + '\n');
}
execFileSync(process.execPath, [path.join(ROOT, 'tools/i18n-bygg.mjs')], { cwd: ROOT, stdio: 'inherit' });
console.log(`✓ ${Object.keys(NY).length} texter på 15 språk`);

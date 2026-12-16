# HANDOVER – Pixel Pizza 1.1 (15 språk), pausad 2026-12-15 ~22:30 (tornet: flytt till C:)

Uppdraget: Kontrolltornet «Bygg om och skicka in», grundregel 0 (15 språk), hela vägen till TestFlight och inskick
(AFTER_APPROVAL, köpen i samma inskick). Läs BESLUT.md (rader 2026-12-15).

## Klart
- Språkmotorn (15 språk, js/i18n/<id>.js), språktavlan bakom jordgloben på startskärmen, tjeckiska tecken i typsnittet.
  Commit dc5df6b. Prov: `node tools/i18n-sprak.mjs` → SPRÅKEN GODKÄNDA, `node tools/sprak-skarm.mjs` → ALLA SPRÅK OK,
  `node tools/play-test.mjs` → SPELTEST GODKÄNT.
- Självuppdatering 0.4.0 (689acac, tagg v0.4.0) – kom ut först 16 dec tillsammans med 0.4.1.
- ASC: version 1.1 skapad (PREPARE_FOR_SUBMISSION). `asc-app.mjs info` och `version` körda: namn, undertitel,
  beskrivning, nyckelord, promo och Nytt i 1.1 på alla 15 språk. app/package.json appVersion = 1.1.
- asc-app.mjs väntar nu vid 429 (som asc-iap.mjs).

## Ljudfixen 16 dec (superprio)
- Självuppdatering **0.4.1 «Ljudet spelas nu på iPhone»** släppt och pushad (074f03c, taggarna v0.4.0 och v0.4.1 på GitHub).
  Obs: 0.4.0 var inte pushad förut (403, git stod på kontot carlpalsson). Pusha med 8bitcat-token:
  `git -c credential.helper= push https://x-access-token:$(gh auth token -u 8bitcat)@github.com/8bitcat/pixel-pizza.git main`.
- Prov: `node tools/ljud-test.mjs --status0` låtsas vara Capacitors filserver (status 0).
- Kvar: lyssna på telefonen (musik + effekter) efter två starter av appen. 1.1-bygget nedan får rättningen automatiskt.

## Ljudvalen 16 dec (Carl, ljudsidan)
- Självuppdatering **0.4.2 «Nya ljud»** släppt och pushad (2bb89fe, v0.4.2): musiken borta, restaurangsorl (restaurang-1/2,
  Carl OK) bara i Kvarterspizzerian, växer med gästerna, ~12 dB under effekterna. Sorlknapp under ljudknappen.
- Väntar på Carls OK: pizzeria-1/2 som lugn slinga i Hålet i väggen (CALM i js/sound.js). Se BESLUT.md.
- Prov: `node tools/ljud-test.mjs` (+ `--status0`) kontrollerar sorlet, nivåtaket och knappen.

## 1.1 inskickad 16 dec 17:42
- Bygge 4 VALID, TestFlight IN_BETA_TESTING och Carl INSTALLED. Inskick b91c6caa (1.1 + sex köp), AFTER_APPROVAL.
- Självuppdateringar ute: 0.4.2 «Nya ljud», 0.4.3 «Skylten och guideknappen på alla språk».
- Nästa: vänta på App Review (`node app/tools/asc-app.mjs inskick`). Vid avslag: läs skälet, rätta, kör `skicka` igen
  (det avslagna inskicket skickas om). Väntar på Carls OK: pizzeria-1/2 som lugn slinga i Hålet i väggen.

## (Gammalt) Inte klart – nästa steg i ordning, gjort 16 dec
1. **Bygget.** Byggkön: job-000168 (bygg:122) är PAUSAD → `node D:/GamesProjects/kontrolltorn/app/jobb/jobb.mjs fortsätt job-000168`,
   vänta på «din tur», sedan (MSYS_NO_PATHCONV=1):
   `node kontrolltorn/app/jobb/jobb.mjs kor bygg:122 -- wsl.exe -d Ubuntu -- bash /mnt/d/GamesProjects/pizzeria/ios-linux/bygg.sh pixelpizza 1.1 > pizzeria/bygge-1.1.log 2>&1`
   med en vakt var 5:e minut. Första försöket 21:5x dog direkt: WSL svarade «Wsl/Service/E_UNEXPECTED». Jag körde
   `wsl --shutdown` 22:2x när inget annat körde i WSL, och då fungerade WSL igen (WSL_OK).
2. Köpens namn på 13 nya språk: `node app/tools/asc-iap.mjs allt` (läser app/store/iap-sprak/, priserna rörs inte).
3. Butiksbilder per språk: `node tools/storebilder.mjs <id>` för de fr es it pt nl nb da fi pl tr id cs, sedan
   `node app/tools/asc-app.mjs bilder --sprak de-DE,fr-FR,…` (utan egna bilder visar App Store engelskans).
4. `asc-app.mjs granskning` (noterna nämner 15 språk), inskickskoll.py + APPLE-FEL.md, `asc-app.mjs bygge`,
   `asc-testflight.mjs --bundle io.eightbitcat.pixelpizza` (Carl ACCEPTED/INSTALLED), `asc-app.mjs skicka`.
5. Tornet: `node D:/GamesProjects/kontrolltorn/app/tools/klart.mjs --app 'Pizzeria Tycoon: Pixel Pizza' --typ regler --text '…'`
   och svar till appstore-oversikt-4e / App Store-läget.

# HANDOVER – Pixel Pizza, rapportvalen (38 st) från kontrolltornet-74, pausad 2026-12-17

Uppdraget: bygga Carls 38 val ur apprapporten (https://kingensdator.taildec823.ts.net/rapport/pizzeria/) i ordning,
committa per del, släppa (självuppdatering eller bygge + inskick), en rad i BESLUT.md och klart-notis per del.
Framsteg: `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport pizzeria --klar <ids> --nu <id> --hoppa p7`
→ nu **37/38 klara** (allt utom p1 del 2; p7 hoppas över, Carl: «inte nu»).

## Läget nu
- Spelet (självuppdatering, GitHub Pages): **0.8.2** ute. Senaste: 0.8.0 p4 «Saknas pengar?», 0.8.1 p5 Guldugnen,
  0.8.2 p6 Säsongspizzor. Allt pushat till 8bitcat/pixel-pizza (main), inget ocommittat.
- App Store: 1.1 READY_FOR_SALE. **1.2 bygge 6 (spel 0.7.7) WAITING_FOR_REVIEW** (reviewSubmission e751a17f…,
  AFTER_APPROVAL). TestFlight: bygge 6 IN_BETA_TESTING, Carl INSTALLED.
- Köp i granskning, inskickade för sig (appen är redan ute): **guldugn $2.99** och **vinter $1.99**, båda
  **APPROVED (koll 19 dec)** – syns nu i butiken (StoreKit svarar med dem; `ny: true` i js/kop.js, `finns()` i js/shop.js).
- 19 dec: tornet väckte p1. 1.2 står fortfarande WAITING_FOR_REVIEW, så PPO-testet kan inte skapas än.
- 20 dec 01:05: tornet väckte p1 igen. 1.2 fortfarande WAITING_FOR_REVIEW (inskickat 17 dec 14:53 UTC), inget
  PPO-test finns (`asc-ppo.mjs lista` tom). Testet skapas inte mot 1.1: variant B kräver ikonen AppIcon-Bagare,
  som bara finns i 1.2-bygget. p1 står som «pågår» i tornet (`--nu p1`). Tornet meddelar Apples beslut själv.

## Väntar på Apple – gör detta när du väcks
1. **När 1.2 är READY_FOR_SALE (p1 del 2, PPO-testet «Köket först»):**
   - `node app/tools/asc-ppo.mjs skapa` – test med två varianter (A ny första bild, B samma + ikonen AppIcon-Bagare),
     en-US + sv, 66 % trafik (en tredjedel var). Bilder: app/store/ppo/<sv|en>/{iphone69,iphone65,ipad}-1.png.
   - `node app/tools/asc-ppo.mjs skicka` (eget reviewSubmission). När godkänt: `node app/tools/asc-ppo.mjs starta`.
   - Sedan BESLUT-rad «p1 del 2», klart-notis (`node D:/GamesProjects/kontrolltorn/app/tools/klart.mjs --app 'Pizzeria Tycoon: Pixel Pizza' --typ annat --text "…"`)
     och framsteg med `--klar …,p6,p1` (alla 37 + p1).
   - Verktyget är otestat mot ett riktigt test (bara `lista` körd). Fel som 409/422: läs svaret, rätta och kör igen.
2. **Om 1.2 avvisas:** läs avvisningen, rätta, nytt bygge (byggkön, `ios-linux/bygg.sh pixelpizza <ver>`), TestFlight
   (`node app/tools/asc-testflight.mjs --bundle io.eightbitcat.pixelpizza`) och skicka in igen (`asc-app.mjs skicka`).
3. **Om guldugn/vinter avvisas:** läs anledningen (`node app/tools/asc-iap.mjs versioner`/`lista`), rätta, skicka
   med `node app/tools/asc-iap.mjs skicka guldugn|vinter`. Godkända köp syns i spelet utan släpp.

## Byggkön / grafikkortet
Inget jobb pågår och inget bakgrundsskal väntar.

## Öppna frågor till Carl
- Den gamla rapport-artefakten https://claude.ai/artifact/QCHveUzLe4Y1TV47cjyKVw (från före regeln «bara
  Tailscale-länk») ligger kvar privat. Raderas bara om Carl säger ja.

## Bevis
- BESLUT.md: en rad per del (u1 … p6), senaste 0.8.0–0.8.2.
- Prov som körts före varje släpp (alla gröna 17 dec): tools/kop-test, play-test (+ `--guldugn`, `--kvarter --guldugn`
  13/13 och 11/11 pizzor rätt fönster), guide-test, samspel-test, offline-test, menyplats-test, ljud-test,
  server/test-tavling, `node tools/i18n-sprak.mjs --utan-butik` → SPRÅKEN GODKÄNDA.
- Granskningsbild för köpen: app/store/iap/granskning.jpg (tools/iap-bild.mjs).
- Verktyg: app/tools/asc-iap.mjs (nytt: `skicka <köp>`), app/tools/asc-ppo.mjs (nytt), app/tools/asc-app.mjs.

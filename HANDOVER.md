# HANDOVER – Pixel Pizza, rapportvalen (38 st), avslutad session 2026-12-20 01:10

Uppdraget: bygga Carls 38 val ur apprapporten (https://kingensdator.taildec823.ts.net/rapport/pizzeria/) i ordning,
committa per del, släppa (självuppdatering eller bygge + inskick), en rad i BESLUT.md och klart-notis per del.
Framsteg: `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport pizzeria --klar <ids> --nu <id> --hoppa p7`
→ **37/38 klara**, p1 står som «pågår» (`--nu p1`, satt 20 dec). p7 hoppas över (Carl: «inte nu»).

## Läget nu
- Spelet (självuppdatering, GitHub Pages): **0.8.2** ute. Allt pushat till 8bitcat/pixel-pizza (main), inget ocommittat.
- App Store: 1.1 READY_FOR_SALE. **1.2 bygge 6 (spel 0.7.7) WAITING_FOR_REVIEW** sedan 17 dec 14:53 UTC
  (reviewSubmission e751a17f…, AFTER_APPROVAL). TestFlight: bygge 6 IN_BETA_TESTING, Carl INSTALLED.
- Köpen guldugn $2.99 och vinter $1.99: APPROVED (koll 19 dec), syns i butiken.
- 20 dec 01:05: koll igen – 1.2 fortfarande WAITING_FOR_REVIEW, inget PPO-test finns (`asc-ppo.mjs lista` tom).
  Testet skapas inte mot 1.1, eftersom variant B kräver ikonen AppIcon-Bagare som bara finns i 1.2-bygget.

## Klart
- Alla delar utom p1 del 2 (u1 … p6), se BESLUT.md. p1 del 1 (ny ikon som alternativ ikon, ny första bild,
  1.2 inskickad) är klar.

## Väntar på Apple – gör detta när du väcks
1. **När 1.2 är READY_FOR_SALE (p1 del 2, PPO-testet «Köket först»):**
   - `node app/tools/asc-ppo.mjs skapa` – test med två varianter (A ny första bild, B samma + ikonen AppIcon-Bagare),
     en-US + sv, 66 % trafik (en tredjedel var). Bilder: app/store/ppo/<sv|en>/{iphone69,iphone65,ipad}-1.png.
   - `node app/tools/asc-ppo.mjs skicka` (eget reviewSubmission). När godkänt: `node app/tools/asc-ppo.mjs starta`.
   - Sedan BESLUT-rad «p1 del 2», klart-notis (`node D:/GamesProjects/kontrolltorn/app/tools/klart.mjs --app 'Pizzeria Tycoon: Pixel Pizza' --typ annat --text "…"`)
     och framsteg `--klar p1` (38/38).
   - Verktyget är otestat mot ett riktigt test (bara `lista` körd). Fel som 409/422: läs svaret, rätta och kör igen.
2. **Om 1.2 avvisas:** läs avvisningen, rätta, nytt bygge (byggkön, `ios-linux/bygg.sh pixelpizza <ver>`), TestFlight
   (`node app/tools/asc-testflight.mjs --bundle io.eightbitcat.pixelpizza`) och skicka in igen (`asc-app.mjs skicka`).

## Byggkön / grafikkortet
Inget jobb pågår, inget bakgrundsskal, ingen egen vakt eller loop.

## Öppna frågor till Carl
- Den gamla rapport-artefakten https://claude.ai/artifact/QCHveUzLe4Y1TV47cjyKVw (från före regeln «bara
  Tailscale-länk») ligger kvar privat. Raderas bara om Carl säger ja.

## Bevis
- BESLUT.md: en rad per del (u1 … p6), senaste 0.8.0–0.8.2 och p1 del 1.
- Läget 20 dec: `node app/tools/asc-app.mjs inskick` (e751a17f WAITING_FOR_REVIEW), `node app/tools/asc-ppo.mjs lista` (tom).
- Prov före varje släpp (alla gröna 17 dec): tools/kop-test, play-test, guide-test, samspel-test, offline-test,
  menyplats-test, ljud-test, server/test-tavling, `node tools/i18n-sprak.mjs --utan-butik` → SPRÅKEN GODKÄNDA.
- Verktyg: app/tools/asc-iap.mjs, app/tools/asc-ppo.mjs, app/tools/asc-app.mjs.

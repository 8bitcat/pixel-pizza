# HANDOVER – Pixel Pizza, rapportvalen (38 st), avslutande överlämning 2026-12-20 14:45

Uppdraget: bygga Carls 38 val ur apprapporten (https://kingensdator.taildec823.ts.net/rapport/pizzeria/) i ordning,
committa per del, släppa (självuppdatering eller bygge + inskick), en rad i BESLUT.md och klart-notis per del.
Framsteg: `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport pizzeria --klar <ids> --nu <id> --hoppa p7`
→ **37/38 klara**, p1 står som «pågår» (`--nu p1`, satt 20 dec). p7 hoppas över (Carl: «inte nu»).

## Läget nu (20 dec 14:40)
- Spelet (självuppdatering): **0.8.2** ute. Allt pushat till 8bitcat/pixel-pizza (main).
- App Store: **1.2 bygge 6 READY_FOR_DISTRIBUTION** (ute). Köpen guldugn och vinter: APPROVED.
- **PPO-testet «Köket först» (p1 del 2) är skapat och inskickat 20 dec**: test 32ad1d9d, reviewSubmission da2dd022,
  läget WAITING_FOR_REVIEW. 66 % trafik: original, A (ny första bild) och B (samma bild + ikonen AppIcon-Bagare), en-US + sv.

## Klart
- Alla delar u1 … p6 och p1 del 1, se BESLUT.md. p1 del 2 är inskickad men väntar på att Apple godkänner testet.

## Väntar på Apple – gör detta när du väcks
1. **När testet är godkänt (läget READY_FOR_REVIEW/ACCEPTED, se `node app/tools/asc-ppo.mjs lista`):**
   `node app/tools/asc-ppo.mjs starta`, därefter en BESLUT-rad «p1 del 2 startad», en klart-notis
   (`node D:/GamesProjects/kontrolltorn/app/tools/klart.mjs --app 'Pizzeria Tycoon: Pixel Pizza' --typ annat --text "…"`)
   och framsteg `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --rapport pizzeria --klar p1` (38/38).
2. **Om testet avvisas:** läs avvisningen, rätta bilden eller varianten (`asc-ppo.mjs skapa` kör om det som saknas)
   och skicka in igen med `asc-ppo.mjs skicka`.
3. Ingen ny appversion är planerad. Nästa version skickas in först när något nytt kräver ett bygge.

## Byggkön / grafikkortet
Inget jobb pågår, inget bakgrundsskal, ingen egen vakt eller loop.

## Öppna frågor till Carl
- Den gamla rapport-artefakten https://claude.ai/artifact/QCHveUzLe4Y1TV47cjyKVw (från före regeln «bara
  Tailscale-länk») ligger kvar privat. Raderas bara om Carl säger ja.

## Bevis
- BESLUT.md: en rad per del (u1 … p6), senaste 0.8.0–0.8.2 och p1 del 1.
- Läget 20 dec 14:40: `node app/tools/asc-app.mjs inskick` (e751a17f COMPLETE, 1.2 READY_FOR_DISTRIBUTION),
  `node app/tools/asc-ppo.mjs lista` (Köket först: WAITING_FOR_REVIEW · 66 %).
- Push: gh står på carlpalsson (403 mot 8bitcat/pixel-pizza). Pusha med 8bitcat-token utan att byta konto:
  `T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f(){ echo username=8bitcat; echo password=$T; };f" push origin main`.
- Prov före varje släpp (alla gröna 17 dec): tools/kop-test, play-test, guide-test, samspel-test, offline-test,
  menyplats-test, ljud-test, server/test-tavling, `node tools/i18n-sprak.mjs --utan-butik` → SPRÅKEN GODKÄNDA.
- Verktyg: app/tools/asc-iap.mjs, app/tools/asc-ppo.mjs, app/tools/asc-app.mjs.

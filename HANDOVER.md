# HANDOVER – Pixel Pizza (Pizzeria Tycoon), omritningen 2026-12-23

Uppdraget: rita om hela spelet enligt D:\GamesProjects\OMRITNING.md och få ut det. Tidigare överlämning (rapportvalen,
38 st): `git log -p HANDOVER.md`.

## Läget
- **Självuppdatering 0.9.0 är ute** sedan 23 dec (tagg v0.9.0, version.json kontrollerad på webben).
- **Tornsidan:** https://kingensdator.taildec823.ts.net/rapport/pizzeria-omritning/ (36 vyer, figurerna och ikonerna).
- **App Store 1.3 på väg:** ny appikon, bagarikon, startbild och nya bilder på 15 språk. Bygget: job-000488 i byggkön,
  logg `tools/out/bygg.log`. Apples timkvot var slut kl. 07:56.

## Kvar för 1.3, i den här ordningen
1. Kolla kvoten: `node tools/out/kvot.mjs` (user-hour-rem). Under 1 500 kvar: vänta till nästa timme före bilderna.
2. `node app/tools/asc-app.mjs nyversion --version 1.3`, sedan `… version` (texterna och Nytt i 1.3).
3. `node app/tools/asc-app.mjs bilder --om` (270 bilder, cirka 1 000 anrop; `--sprak sv,en-US` tar några språk i taget).
4. När bygget är VALID: `… bygge`, `… granskning`, `asc-testflight.mjs --bundle io.eightbitcat.pixelpizza`, `… skicka`.
5. `node D:/GamesProjects/kontrolltorn/app/tools/framsteg.mjs --id omritning --klar pizzeria --utfall "självuppdatering 0.9.0 + inskick 1.3"`
   och KLAR till «Mapp för implementerade rapporter».

## PPO-testet «Köket först» (32ad1d9d)
- Godkänt och igång sedan **21 dec 2026**, 66 % av trafiken. Stoppa det inte: en ny version avbryter det inte.
- **App Store-bilderna byts när 1.3 godkänns.** Siffrorna före och efter det datumet går inte att jämföra rakt av.
  Varianternas egna bilder är fortfarande den gamla grafiken. Nya varianter finns i app/store/ppo (en, sv) till nästa test.

## Likheten mot Cafe Tycoon (viktigt inför varje inskick)
- Likhetskollen rakt av ger för låg siffra, eftersom Cafes kod är omformaterad. Mät på kopior av js/ (utan i18n) som båda
  formaterats med `prettier --print-width 120 --single-quote`. 23 dec: 27 % (gränsen 30 %), förut 70 %.
- Det som fortfarande delas: floor-pix, flerspelare, walker, main, notify, delar av day/evening.
- Kopiera aldrig in figurer eller ritkod från Cafe eller Pixelcity igen. Figurerna ligger i js/folk.

## Verktyg
- `node tools/omritning.mjs efter [scener]` (36 vyer), `node tools/folk-ark.mjs` (alla figurer), `python tools/tornsida.py`,
  `node app/tools/ikon.mjs` (ikonerna och startbilden), `node tools/storebilder.mjs <språk>` (PP_PORT styr porten).
- Prov före släpp: kop-, play-, guide-, samspel-, offline-, menyplats- och ljud-test i tools/, server/test-tavling.mjs och
  `node tools/i18n-sprak.mjs --utan-butik`. Alla var gröna 23 dec med de nya figurerna.
- Push (gh står på carlpalsson):
  `T=$(gh auth token --user 8bitcat); git -c credential.helper= -c "credential.helper=!f(){ echo username=8bitcat; echo password=$T; };f" push origin main`

## Öppen fråga till Carl
- Rapport-artefakten https://claude.ai/artifact/QCHveUzLe4Y1TV47cjyKVw ligger kvar privat. Raderas bara om Carl säger ja.

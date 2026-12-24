# HANDOVER – Pixel Pizza (Pizzeria Tycoon), omritningen 2026-12-23

Uppdraget: rita om hela spelet enligt D:\GamesProjects\OMRITNING.md och få ut det. Tidigare överlämning (rapportvalen,
38 st): `git log -p HANDOVER.md`.

## 24 december: 1.3 är godkänd och 0.10.0 är släppt
- App Store 1.3 är ute. Butiksbilderna byttes därför 24 dec (viktigt för siffrorna i PPO-testet).
- Självuppdatering 0.10.0 (balansen, köpskyddet, stats8 version 2) är ute, tagg v0.10.0. `balans` ligger i `main`.
- App Privacy och integritetssidan säger att köp och korta felmeddelanden mäts.

## Läget
- **Självuppdatering 0.9.0 är ute** sedan 23 dec (tagg v0.9.0, version.json kontrollerad på webben).
- **Tornsidan:** https://kingensdator.taildec823.ts.net/rapport/pizzeria-omritning/ (36 vyer, figurerna och ikonerna).
- **App Store 1.3 bygge 7 är inskickad** 23 dec 10:14: inskick 2bf50175, WAITING_FOR_REVIEW, AFTER_APPROVAL. Ny appikon,
  bagarikon, startbild och nya bilder på 15 språk (45 bildset bekräftade av Apple). TestFlight: IN_BETA_TESTING, Carl INSTALLED.
- Inget jobb pågår, inga vakter eller bakgrundsskal.

## Balansen (0.10.0, gren `balans`, ej släppt)
- Klar och provad 23 dec. Vad som ändrades står i BESLUT.md. Medan 1.3 granskas går den inte ut som självuppdatering.
- Släpp när 1.3 är godkänd: slå ihop `balans` till `main`, sedan `node tools/slapp.mjs 0.10.0 "Utrustningen"`.
- Prov: `node tools/spar-prov.mjs` (gamla sparfiler, fast på noll) och `node tools/balans-prov.mjs start --sta` (riktiga tryck, tider).

## Nästa steg
- Medan 1.3 granskas: ingen självuppdatering. Nya ändringar byggs som 1.3 bygge 8 till TestFlight.
- När 1.3 är godkänd: skriv in datumet här under PPO-testet (då byttes App Store-bilderna). Den släpps av sig själv.
- Avslag: läs D:\GamesProjects\APPLE-FEL.md. Vid 4.3 skickas inget in igen förrän Carl har sett en plan.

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

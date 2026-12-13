# Beslut (rekommenderade val enligt rules/appstore.md, «Fråga aldrig Carl om inskick»)

- 2026-12-13 · Hålet i väggen är alltid solo; anställning från Kvarterspizzerian (Carl i chatten).
- 2026-12-13 · Bygget görs hemma med xtool i WSL, inte i Codemagic (Carl, 402 BILLING_NOT_ENABLED).
- 2026-12-13 · Köp i 1.0 (val B): Startpaket $1.99, Gourmetpålägg $2.99, Fler menyplatser $1.99, kassapåsar $1.99/$3.99/$9.99. Samma prisnivåer som Santa Surfer och tycoon-spelen.
- 2026-12-13 · «Dubbel intäkt när appen är stängd» är struken i 1.0, eftersom spelet inte har någon sådan intäkt än. Inget köp ger personal i Hålet.
- 2026-12-13 · Notiser lokalt och från pixelpizza.8bitcat.io (Cloudflares gratisnivå), aldrig 21–08.
- 2026-12-13 · AI-ljud (Stable Audio Open + ACE-Step) via KO.md; syntljuden ligger kvar som reserv.
- 2026-12-13 · Granskningsfilmen spelades in med Playwright i telefonformat, utan Carl (som för ScamBlocker).
- 2026-12-13 · Bygge 1 och 2 skickas inte in. Inskick görs med bygge 3 (med ljuden), köpen i samma reviewSubmission, AFTER_APPROVAL.
- 2026-12-13 · Butiksbilderna: bild 6 är butiken (ersätter provpanelen), bild 4 visar fliken Butiken i kvällsmenyn.
- 2026-12-13 · Granskningsnoterna punkt 7: ljud och musik är gjorda med lokal AI (Stable Audio Open och ACE-Step), inga upphovsrättsskyddade verk.
- 2026-12-13 · Push gjorde den gamla App Store-profilen ogiltig; nya profiler får datum och klockslag i namnet, så att namnet inte krockar.
- 2026-12-13 · Bygge 3 (VALID) kopplat till 1.0 och finns i TestFlight-gruppen Intern (alla byggen). iPad är kvar (UIDeviceFamily [1, 2]); iPad 13"-bilderna finns.
- 2026-12-13 · Inskickat 1.0 med bygge 3 och de sex köpen i samma reviewSubmission (3b7dbeb0-2d07-4073-91fb-9f4f4297f313), AFTER_APPROVAL, Kina avstängd.
- 2026-12-13 · TestFlight: Carls inbjudan stod som INVITED (inte accepterad); ny inbjudan skickad via betaTesterInvitations.
- 2026-12-13 · Startskärmen (Carl: «snett uppifrån som Pixelcity … pyttliten uteservering … folk köar och sätter sig och äter»): ny gata i js/scenes/gata.js – fem hus, Hålet är en lucka med bagaren i, två bistrobord med två platser vardera bakom borden (sittande i profil ser inte ut att sitta), kö på upp till sex vid luckan, folk som går förbi eller korsar gatan, bilar. Neonskylten står på taket; Butik-knappen flyttad till övre högra hörnet.
- 2026-12-13 · Guiden (Carl: «en guide som visar vad kunder vill ha … klicka på pizzan i menyn … för alla tre pizzor»): dag 1 börjar med receptkortet, sedan tre gäster i tur och ordning (pizza 1 äter här, 2 tar med, 3 äter här). Klockan och tålamodet står still tills de tre är serverade; «Hoppa över guiden» finns. Pilarna + rutan «Gästen vill ha …» med bockar är på de tre första dagarna, sedan knappen Guide på/av. Menytavlan öppnar receptkortet när som helst och pausar dagen. Statistik: guide_klar / guide_hoppad.
- 2026-12-13 · Testerna (play-test, offline-test) kör med ?ingenguide=1; guiden har ett eget test, tools/guide-test.mjs (följer bara pilarna och ska få tre nöjda gäster).

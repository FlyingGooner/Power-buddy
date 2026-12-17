# Power buddy (arbetsnamn) – specifikation

Utkast 2026-11-28. Struktur som Task buddy (Stress-control).

## Grund (som de andra apparna)
Byggs från Task buddy och följer `STANDARD.md`/`STIL.md`: samma flikmeny längst ned, Bakåt (`nav.js`), kort i Inställningar, välkomstruta, `i18n.js` + `i18n-en.js`, tema ljust/mörkt/system, Hjälp byggd från `docs/MANUAL.md`/`MANUAL.en.md`, installera-knapp, startskydd, felruta (aldrig blank skärm), kortet Data med krypterad backup-fil (`backup.js` från `template/`, oförändrad) – här bara inställningar och program, Alla mina appar (Power buddy läggs till i alla appar samtidigt), Ladda ner (HTML) via `tools/build-single.mjs`, version i `version.js`.

## Idé
Visa elpriset (spotpris) i Sveriges elområden SE1–SE4: idag, imorgon och bakåt i tiden. Svara snabbt på frågorna "när är det billigt idag?" och "hur har priset varit den här veckan/månaden?".

## Mål
- Öppna appen och se direkt dagens pris nu, dagens lägsta/högsta och när det är billigast.
- Imorgon visas när priserna finns (ca kl. 13–14).
- Vecko- och månadsvy bakåt i tiden: medelpris per dag, lägsta/högsta, jämförelse med föregående period.
- Eget elområde (förval SE3), kan bytas när som helst. Alla fyra zoner syns på Idag.
- Välj visning: spotpris eller "ungefärligt totalpris" (spotpris + eget påslag + elskatt + moms, värden i Inställningar).
- Svenska och engelska, ljust och mörkt tema, fungerar offline med det som redan hämtats.

## Icke-mål
- Ingen styrning av apparater, ingen inloggning, inga elbolags- eller nätbolagsdata.
- Ingen egen förbrukning (kanske senare, se Framtida idéer).
- Inga prognoser.

## Begrepp
- **Elområde**: SE1 Luleå, SE2 Sundsvall, SE3 Stockholm, SE4 Malmö.
- **Period**: kvart (från 2025-10-01) eller timme (tidigare). Appen klarar båda och visar timmedel om man vill.
- **Pris**: lagras i öre/kWh utan moms, som heltal ×100 (hundradels öre) för att undvika avrundningsfel.

## Vad användaren anger
Krävs (välkomstrutan, 3 steg): språk, elområde (postnummer eller välj själv) och **Hur debiteras din el?** (beslut 2026-11-28): Månadssnitt / Per kvart / Per timme / Fast pris, **inget förval** (Klar avstängd tills något valts; ändrat 2026-11-28) – sparas i `pb.settings.billing` (`'quarter'|'hour'|'month'|'fixed'`), ingår i backupen, ändras under Inställningar → Allmänt → Elområde och debitering. Appen frågar bara elområde och debitering.
Frivilligt (Inställningar):
- **Program** – det appen planerar. Per program: namn, hur länge det går (15-minuterssteg), startfönster (när du kan trycka på start), vilka dagar (förval alla), effekt i kW (frivilligt, ger besparing i kronor). Exempel: Disk 2 h, start 18–23; Ladda bil 4 h, start 18–23, 7 kW.
- **Pris**: påslag, elskatt, moms – bara för totalpris.
Inget annat frågas (ingen förbrukning, inget elavtal, ingen adress).

## Startskärmen: Planen (1 sekund)

> **Borttagen 2026-12-16** på användarens begäran: programmen, planen och bakåttestet finns inte längre. Dag visar priset nu och grafen. Avsnittet nedan är historik.
Öppna appen → läs → stäng. Överst, stor text, en rad per program, inget annat behövs:
- **Disk fr. 22:45**
- **Ladda bil fr. 23:15**
Tider alltid i kvartar (:00, :15, :30, :45), kort format "fr. 22:45" (engelska "from 22:45").
Tryck på raden → detaljer (snitt, % mot nu, kronor, kurva). Under raderna: priset nu i mindre text.

**Regeln "tidigast bra tid"** (`goodStart()` i `store.js`):
1. Programmet har ett *startfönster* = när du kan trycka på start (t.ex. Disk 18:00–23:00), inte när maskinen får gå. Tider mitt i natten föreslås aldrig om de inte ligger i fönstret.
2. För varje möjlig start (kvartar) i fönstret räknas snittpriset över programmets längd (även in i natten).
3. Bästa snittet = B. Appen visar den **tidigaste** start vars snitt ≤ B + marginal (förval 10 %, minst 2 öre/kWh; ändras i Inställningar).
4. Är det bra redan nu: "**Disk nu**" i gult. Är fönstret passerat: morgondagens tid med "imorgon".
5. Saknas nattens priser (före ca 13–15): tid av kända priser med liten markering "prel.".
6. Debitering (2026-11-28): **Per timme** → planen räknar på timsnitt och visar bara hela timmar ("Disk fr. 23:00"). **Månadssnitt** eller **Fast pris** → planen visas ändå, med en liten rad "Med ditt avtal sparar du inte på att flytta. Det kan löna sig att byta till kvartspris." Påslag/elskatt/moms behövs inte för planen.

Program: namn, längd (15-minuterssteg), startfönster från–till, dagar (förval alla), kW (frivilligt). Förinställt (2026-11-28): Hushållsel 2 h 18–23 med exempel "disk, tvätt, torktumlare, dusch", Ladda bil 4 h 18–23, 7 kW (laddboxen tar över efter start). Äldre förval Disk + Tvätt slås ihop till Hushållsel om båda är oförändrade. Program kan ha korta exempel (`note`).

## Skärmar (bara mobil, 390 px)
Flikar: **Idag**, **Vecka**, **Månad**, **Inställningar**.

1. **Idag**
   - Stor siffra: priset nu (öre/kWh), färgad billig/medel/dyr jämfört med dagens medel.
   - Stapeldiagram för dygnet (kvart eller timme), markering för "nu".
   - Lägst, högst, medel. "Billigaste 3 timmarna i följd: 02–05" (längden går att välja: 1–6 h).
   - Växla Idag/Imorgon; Imorgon är grå med texten "Kommer ca kl. 13" tills priserna finns.
   - Tryck på en stapel → lager med tid och pris (Bakåt stänger).
   - **Dashboard (2026-11-28)**, uppifrån: Planen, priset nu + dagens kurva i mitt område, sedan **Alla zoner**: 2×2-rutor SE1–SE4 med pris nu (stort), dagens snitt, lägst–högst, färg billig/medel/dyr mot zonens eget snitt (2026-12-17: ingen fyllning i rutan – färgad pil ▼/●/▲ och % mot snittet under priset), eget område markerat. Tryck på en ruta → zonens dagskurva som lager (Bakåt stänger) med "Gör till mitt område". Under rutorna ett linjediagram med alla fyra zonernas dygn (fyra linjer, legend). Ersätter "Jämför med område", som är struken.
2. **Vecka**
   - Mån–sön, en stapel per dag (medelpris), min–max som tunn linje. Pilar ‹ › byter vecka, svep fungerar också.
   - Summering: veckans medel, jämfört med förra veckan (+/− %).
   - Tryck på en dag → dagsvy för den dagen (lager).
3. **Månad**
   - Kalenderrutnät, varje dag färgad efter medelpris, med medelpriset i liten text. Pilar byter månad.
   - Summering: månadens medel, lägsta och högsta dag, jämfört med förra månaden och samma månad förra året.
   - Tryck på en dag → dagsvy (lager).
4. **Inställningar** (kort som i de andra apparna)
   - Allmänt: Språk, Tema, Elområde och debitering, Upplösning (kvart/timme). ("Jämför med område" struken 2026-11-28 – dashboarden på Idag ersätter den.)
   - Pris: Visa spotpris/totalpris, påslag (öre/kWh), elskatt (förval aktuell nivå, kan ändras), moms på/av.
   - Data: Rensa sparade priser, Backup (U5, bara inställningar), Radera all data sist.
   - Hjälp, Alla mina appar (STANDARD 8), Ladda ner (HTML), version.

### Elområde via postnummer
- I välkomstrutan och under Inställningar → Elområde: fält "Postnummer" + knapp, eller välj SE1–SE4 direkt (alltid möjligt, och val gjort själv vinner).
- Uppslag helt lokalt: tabell `data/zones.js` (vanligt skript) med postnummerprefix (3 siffror, undantag på 5 siffror nära gränserna) → zon. Inget anrop.
- Svaret visas som förslag: "Postnummer 853 xx ligger troligen i SE2 (Sundsvall). Stämmer det?" med Ja / Välj själv. Nära en gräns: "Ligger nära gränsen mellan SE2 och SE3 – kolla elområdet på din elräkning."
- Postnumret sparas inte, bara vald zon.
- Gränserna följer elnätet, inte postnummer, så tabellen kan ha fel nära gränserna. Byggs och kontrolleras med ett skript i `tools/` mot öppen källa (t.ex. Svenska kraftnäts karta + kommunlistor); källa och datum anges i `docs/DATA.md`.

## Datamodell
`localStorage`, prefix `pb.`:
- `pb.settings` – `{ zone, billing, res, mode, markup, tax, vat, lang, theme, programs: [{ id, name, minutes, from, to }] }` (programmen ingår i backupen).
- `pb.prices.<zone>.<YYYY-MM>` – en månad per nyckel: `{ "DD": [p0, p1, …] }`, heltal (hundradels öre/kWh, utan moms), 24 eller 96 värden per dag. Ca 96 × 31 tal ≈ 15 kB per månad och område, så några års historik ryms.
- `pb.meta` – när varje dag hämtades (för att veta om dagen är komplett).
- Prisdata är en cache: den exporteras inte och kan alltid hämtas igen. Bara inställningarna går till backup-filen.
- Gräns: äldsta månaderna rensas om lagringen blir full (fel fångas, aldrig blank skärm).

## Datakälla och uppdatering
> **Beslut 2026-11-28 (efter säkerhetsgranskning): Action-varianten gäller.** U7 (direktanrop från appen) och CORS-frågan är strukna – appen anropar aldrig API:et. GitHub Action `prices.yml` (som budget-buddys `rates.yml`) hämtar priserna och committar dem till `data/prices/SEx/ÅÅÅÅ-MM.json` (heltal, samma format som cachen). Körs ca 13:30, 15:00 och 18:00 svensk tid (GitHub kan försena körningar), en commit bara om något ändrats. Appen läser bara filer från sin egen sida: `connect-src 'self'`, inget nätverksundantag, inget CORS-problem, ingen tredje part ser användarens IP. Datafilerna ligger inte i `ASSETS`; service workern hämtar dem nätet först, cache som reserv. Ingen versionshöjning för nya priser. Historik från 2022-11 hämtas en gång med `tools/backfill.mjs`. Skriptet validerar svaret innan det skrivs; vid fel ingen commit.
- Filerna valideras igen i appen (`validateMonth()` i `store.js`): bara heltal i rätt intervall, 23/24/25 eller 92/96/100 per dag; fel format → dagen räknas som saknad. API-svaret tolkas bara av `tools/fetch-prices.mjs` (`parseDay()`).
- Data finns från 2022-11-01.
- När appen hämtar månadsfiler från `data/prices/` (egen sida):
  - vid start och när appen visas igen: idag, och imorgon om klockan är efter 13 och dagen saknas;
  - vecka/månad: bara de dagar som visas och saknas, högst 4 anrop åt gången;
  - vid byte av område; Idag: alla fyra zoners innevarande månad (rutorna).
- Inga anrop i bakgrunden och inga upprepade försök i loop (högst ett försök per månadsfil och 5 minuter). En komplett tidigare månad hämtas aldrig igen.
- Offline: visa det som finns, med texten "Senast uppdaterad …".

### Säker data från API:et (Action-skriptet `tools/fetch-prices.mjs`)
1. Fast URL med HTTPS, byggd bara av datum + zon ur `ZONES`; `fetch` med `AbortSignal.timeout(15000)` och `redirect: 'error'`. Svaret läses med `res.text()`; > 100 kB eller annan `Content-Type` än JSON avvisas före `JSON.parse`.
2. Strikt validering per dag: lista; 92/96/100 eller 23/24/25 poster; `SEK_per_kWh` ändligt tal inom −2…30 kr/kWh; `time_start` rätt datum, i följd utan luckor/dubbletter, `time_end` = start + 15/60 min.
3. Bara tal skrivs: skriptet bygger egna heltalslistor. Ingen text från API:et hamnar i repot eller appen.
4. Historiska dagar som redan är kompletta skrivs aldrig över; avvikelse loggas som varning i stället.
5. Rimlighetskontroll: dagens medel > 10 × senaste 30 dagarnas medel eller alla fyra zoner identiska flera dagar (bara senaste veckan; historiskt händer det på riktigt) → ingen commit, Action misslyckas (syns som rött kryss + mejl från GitHub).
6. Action: `permissions: contents: write` och inget annat, inga hemligheter, actions låsta på commit-hash, commit bara av `data/prices/`.
7. Appen validerar filerna igen (`validate()` i `store.js`), ritar med `textContent`/SVG, CSP `connect-src 'self'`. Trasig fil → den månaden visas som saknad, aldrig blank skärm.
8. Valfritt senare: jämför stickprov mot ENTSO-E (nyckel som GitHub-hemlighet, aldrig i appen).

### Källhänvisning
- Text "Elpriser tillhandahålls av Elpriset just nu.se" med länk, liten text under diagrammet på Idag och i Hjälp/Om. Ingen bild från deras server (CSP); en eventuell märkesbild läggs lokalt i repot om de tillåter det.
- Kontrollera deras villkor (API-sidan) innan release och skriv i `docs/DATA.md` vad som gäller och datum.

### Integritet och säkerhet
- Inga personuppgifter skickas; URL:en innehåller bara datum och elområde.
- Ingen nyckel, inget konto.
- Rendering med `textContent`/`el()`, aldrig HTML från API:et.

## PWA-krav
Som de andra apparna: `sw.js` cachar appens filer (`pb-`). Prisfilerna i `data/prices/` ligger inte i `ASSETS`: service workern hämtar dem nätet först med cache (`pb-data`) som reserv, och appen sparar dem validerade i `localStorage`. Installerbar, fungerar offline.

## Design
Mobil först, STIL.md. Nyckelfärg klar gul `#ffcc00` (2026-11-28); `--primary` ljust `#ffcc00` med mörk text `#2b2200`, mörkt tema `#ffd84d`. Gul text på vit bakgrund går inte att läsa, så gult används för ytor och knappar, inte för text. Färgskala billig–dyr: grön–gul–röd, men också med text/ikon så att färgblinda kan läsa den. Diagram ritas med SVG i `el()`, inget bibliotek.

## Acceptanskriterier
- Idag visar rätt pris för aktuell kvart/timme i valt område, även vid byte till och från sommartid.
- Imorgon visas efter att priserna publicerats, annars ett tydligt meddelande.
- Vecka och Månad visar korrekta medel/min/max och hämtar bara saknade dagar.
- Offline: inga fel, sparade data visas.
- Bakåt fungerar för flikar och lager (`nav.js`-test).
- Tester använder aldrig nätet (fejkat API som i Football, not soccer `ui-before.js`).

## Framtida idéer
- Påminnelse "billigt nu" (kräver notiser, troligen inte möjligt utan server).
- Egen förbrukning (inmatad eller importerad CSV) → kostnad per månad.
- **Uppdaterad på Dag (2026-12-12):** under datumraden (bara idag) står när priserna senast hämtades, "Uppdaterad HH:MM" (med datum om det inte var idag, " · offline" utan nät). Samma tid som "Senast uppdaterad" under Inställningar.
- **Månad med i morgon (2026-12-14):** när morgondagens priser har kommit visas dess stapel (samma färgstyrka som övriga dagar sedan 0.1.270, "I morgon" i titeln) och räknas in i Lägst, Högst, Månadens snitt och jämförelserna. Förut bara till och med idag (2026-12-05). Sista dagen i månaden syns morgondagen i nästa månad, dit pilen då går (2026-12-15).
- **Dag: pilen till imorgon (2026-12-15):** när morgondagens priser finns går pilen framåt (och svep) från Idag till Imorgon, och pilen ser då ut som pilen bakåt. Innan priserna kommit är den grå och avstängd. Längre fram än imorgon går det inte. Samma på Månad: sista dagen i månaden går pilen till nästa månad när morgondagens priser finns.

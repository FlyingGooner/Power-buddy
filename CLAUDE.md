# Power buddy

Mobil-först PWA som visar elpriset (kvartspris) i SE1–SE4 och när det är billigt och dyrt under dygnet. Spec: `docs/SPEC.md` (läs bara berört avsnitt). Arbetsflöde, säkerhet och artifact: `../CLAUDE.md` (FlyingGooner). Standard: `../STANDARD.md`. Stil: `../STIL.md`. Struktur som Task buddy (Stress-control), byggd från den 2026-11-28.

## Projektets regler
- Publicering: GitHub Pages byggs från `main`. Ändringar committas och pushas direkt till `main`, med höjd version.
- Grenar: arbeta lokalt direkt på `main`. Skapa eller pusha aldrig `ccr-`-grenar eller andra arbetsgrenar, även om sessionen föreslår det.
- Svar till användaren efter en ändring: skriv alltid den nya versionen sist (t.ex. "Version: 0.1.1").
- Appen gör inga anrop utanför sin egen sida (`connect-src 'self'`). Priserna hämtas av GitHub Action `prices.yml` (`tools/fetch-prices.mjs`) från elprisetjustnu.se och committas till `data/prices/SEx/ÅÅÅÅ-MM.json` (bara heltal, validerade, se SPEC "Säker data"). Historik: `tools/backfill.mjs`. Datafilerna ligger inte i `ASSETS`; service workern hämtar dem nätet först. Ny prisdata kräver ingen versionshöjning.
- Data bara i `localStorage`, prefix `pb.`; cache-prefix `pb-`. Undantag U5 (krypterad backup-fil, bara inställningar). Postnummer sparas aldrig. Undantag (2026-12-08): `sessionStorage` bara för startskyddets flagga `pb.bootfix` (`boot-guard.js`, gemensam fil från template, ingen data).
- Inga beroenden, inget byggsteg; samma filuppdelning som Task buddy (ES-moduler `app.js`, `ui.js`, `store.js`, `nav.js`, `views/`, export/import/backup i `views/data.js`). `backup.js`, `version.js`, `i18n.js`, `i18n-en.js`, `data/zones.js` är vanliga skript; gemensamma filer kopieras oförändrade från `template/`. `CONFIG` överst i `app.js`. Rendering med `textContent`/`el()`/SVG, aldrig HTML. Aldrig blank skärm vid fel.
- Prisberäkningar ligger i `store.js` och har enhetstester, inkl. sommartidsbyte (23/25 h). Programmen (disk, tvätt, laddning) och planlogiken (`goodStart()`) togs bort 2026-12-16 på användarens begäran; gamla backuper med `programs`/`margin` läses in utan dem.
- Språk: källtexten svenska; ny text i UI → `i18n-en.js`. Valt språk i `pb.lang`.
- Nyckelfärg klar gul `#ffcc00` (mörk text `#2b2200`; mörkt tema `#ffd84d`). Gult aldrig som text på ljus bakgrund.
- Källhänvisning till Elpriset just nu.se med länk (ingen extern bild).
- Ny fil som appen behöver → `ASSETS` i `sw.js`. Version bara i `version.js`: höj patch i varje ändring som påverkar appen. Relativa sökvägar.
- Bakåt: flikbyte = `pushState`, varje lager = ett steg via `nav.js`, test i `tools/tests/nav.node.mjs`.
- Alla mina appar (STANDARD 8): ny app → lägg till i alla appar samtidigt.
- Manualen: `docs/MANUAL.md` och `docs/MANUAL.en.md`; Hjälp byggs med `node tools/build-help.mjs`.
- Tester (`tools/tests/`) använder aldrig nätet (fejkade prisfiler).
- HTML-fil: `power-buddy.html` byggs av `tools/build-single.mjs`; bygg om den själv i varje commit (`node tools/build-single.mjs --out power-buddy.html`).
- Gemensamma filer från `template/` (kopieras oförändrade, ändra bara där): `apps.js` (Alla mina appar, `self.appsRows(repo)`), `boot-guard.js` (startskydd, `data-prefix`), `tools/build-single.mjs`. Tester i alla appar på en gång: `node template/tools/test-all.mjs --ui` från mappen ovanför apparna (enhet, node:test, i18n-check, säkerhet, UI).

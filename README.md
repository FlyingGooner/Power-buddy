# Power buddy

Elpriset (kvartspris) i SE1–SE4 och när det är bäst att starta disk, tvätt och laddning. Mobil-först PWA, inget konto, ingen server.

**Öppna:** https://flyinggooner.github.io/Power-buddy/ · **En fil:** [power-buddy.html](power-buddy.html)

- **Planen** överst: "Disk fr. 22:45" – tidigaste bra start i ditt startfönster (`goodStart()` i `store.js`).
- Idag/Imorgon med diagram per kvart, Vecka och Månad bakåt i tiden, jämför två områden, bara elpriset eller med skatt och påslag.
- Priserna hämtas av GitHub Action `prices.yml` från Elpriset just nu.se och sparas i `data/prices/`. Appen läser bara från sin egen sida (`connect-src 'self'`).
- Svenska och engelska, ljust och mörkt tema, fungerar offline med det som redan hämtats. Krypterad backup av inställningar och program.

Elpriser tillhandahålls av [Elpriset just nu.se](https://www.elprisetjustnu.se).

## Utveckling
Inga beroenden, inget byggsteg. Spec: `docs/SPEC.md`, data: `docs/DATA.md`, regler: `CLAUDE.md`.
- Enhet: `node tools/node-unit.mjs tools/tests/unit.test.js`, `node --test tools/tests/nav.node.mjs tools/tests/fetch.node.mjs`
- UI: `node ../FlyingGooner/template/tools/ui-run.js $PWD power-buddy.html`
- Hjälp: `node tools/build-help.mjs` · En fil: `node tools/build-single.mjs --out power-buddy.html`

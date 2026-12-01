# Power buddy – data

## I telefonen (localStorage, prefix `pb.`)
| Nyckel | Innehåll | Backup |
|---|---|---|
| `pb.settings` | `{ version, zone, billing, res, graph, fixed, mode, markup, tax, vat, margin, theme, run, programs: [{ id, name, minutes, from, to, days, kw?, note? }], backup }` – se `validate()` och `EXPORT_SCHEMA` i `store.js` | Ja (krypterad, U5) |
| `pb.prices.<SEx>.<ÅÅÅÅ-MM>` | `{ "DD": [p0, p1, …] }`, heltal i hundradels öre/kWh utan moms, 24/96 värden (23/25 resp. 92/100 vid sommartidsbyte) | Nej – cache, hämtas igen |
| `pb.meta` | när varje månad senast hämtades (för "Senast uppdaterad") | Nej |
| `pb.lang`, `pb.pwd`, `pb.install` | språk, backup-koden, installera-raden | Nej |

Postnumret sparas aldrig. Full lagring → de äldsta prismånaderna tas bort. Radera all data tar bort alla `pb.`-nycklar och inget annat.

## På appens sida (`data/prices/SEx/ÅÅÅÅ-MM.json`)
Samma format som cachen, en dag per rad. Skrivs bara av GitHub Action `prices.yml` (`tools/fetch-prices.mjs`, historik `tools/backfill.mjs`). Appen läser filerna med `connect-src 'self'` och validerar dem igen (`validateMonth()`); trasig fil → månaden räknas som saknad.

Kontroller i `fetch-prices.mjs` (SPEC "Säker data"): fast HTTPS-URL av datum + zon ur `ZONES`, `redirect: 'error'`, `Content-Type` JSON, ≤ 100 kB; 23/24/25 eller 92/96/100 perioder i följd utan luckor, `time_end` = start + 15/60 min, `SEK_per_kWh` −2…30; bara egna heltalslistor skrivs; kompletta dagar skrivs aldrig över (varning); rimlighetskontroll: dagens medel > 10 × de senaste 30 dagarnas medel (minst 50 öre som referens, annars falsklarm när priset ligger nära noll) eller alla fyra zoner identiska tre dagar i följd → inget skrivs, Action blir röd.

## Källa och villkor
- Priser: [Elpriset just nu.se](https://www.elprisetjustnu.se) (`/api/v1/prices/ÅÅÅÅ/MM-DD_SEx.json`). Källhänvisning med länk på Idag, Vecka, Månad och i Hjälp. Ingen bild från deras server.
- **Ej kontrollerat (2026-11-28):** deras villkor för API:et – läs API-sidan och skriv här vad som gäller och datum innan release. Molnsessionen där appen byggdes nådde inte sidan.
- Skripten är testade med fejkade svar (`tools/tests/fetch.node.mjs`). **Riktig hämtning fungerar:** Action körde 2026-11-28 16:39 och committade 28–29 nov för SE1–SE4 (96 kvartar per dag, alla validerade). Historik: Actions → Hämta elpriser → Run workflow med backfill = true (från/till för en kort provkörning).

## Postnummer → elområde (`data/zones.js`)
Ungefärlig tabell (3-siffriga prefix, gränsnära serier markerade), handgjord 2026-11-28 ur länens postnummerserier och Svenska kraftnäts områdeskarta. Kontrollerad 2026-12-01 mot elpris24.se:s tabell "Postnummer som börjar på": alla 740 treställiga serier som de kopplar säkert till ett område stämmer (test i `unit.test.js`). Serierna de lämnar öppna (31–33, 38–39, 48–49, 51, 57, 79, 81–82, 91–93, 99) korsar en gräns och har varning i appen. Nära en gräns visar appen en varning, och val gjort själv vinner alltid.

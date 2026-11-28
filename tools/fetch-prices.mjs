// fetch-prices.mjs – körs av GitHub Action prices.yml (inte av appen). Hämtar dagens och morgondagens elpriser för SE1–SE4 från
// Elpriset just nu.se, validerar dem strikt och skriver data/prices/SEx/ÅÅÅÅ-MM.json (bara heltal, hundradels öre/kWh utan moms).
// Regler (SPEC "Säker data"): fast HTTPS-URL av datum + zon ur ZONES, inga omdirigeringar, ≤ 100 kB, JSON; 23/24/25 eller 92/96/100 perioder i följd,
// SEK_per_kWh −2…30; bara tal skrivs; kompletta historiska dagar skrivs aldrig över; rimlighetskontroll; vid fel skrivs inget och skriptet avslutas med kod 1.
//   node tools/fetch-prices.mjs                 → idag och imorgon (svensk tid)
//   node tools/fetch-prices.mjs --days 2026-11-20,2026-11-21 [--out katalog]
process.env.TZ = 'Europe/Stockholm';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ZONES, dayStart, dayMinutes, expectedLens, validateMonth, completeDay, addDays, dateKey, validDate, FIRST_DAY } from '../store.js';

export const HOST = 'www.elprisetjustnu.se', MAX_BYTES = 100000, SEK_MIN = -2, SEK_MAX = 30;
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_OUT = join(ROOT, 'data', 'prices');

export function apiUrl(key, zone) {
  if (!validDate(key) || !ZONES.includes(zone)) throw new Error(`Ogiltigt datum eller zon: ${key} ${zone}`);
  return `https://${HOST}/api/v1/prices/${key.slice(0, 4)}/${key.slice(5, 7)}-${key.slice(8)}_${zone}.json`;
}
// Svaret (redan JSON-tolkat) → heltalslista. Kastar Error vid minsta avvikelse.
export function parseDay(key, data) {
  if (!Array.isArray(data)) throw new Error(`${key}: svaret är ingen lista`);
  if (!expectedLens(key).includes(data.length)) throw new Error(`${key}: ${data.length} perioder, väntade ${expectedLens(key).join(' eller ')}`);
  const min = data.length >= 92 ? 15 : 60, t0 = dayStart(key), dst = dayMinutes(key) !== 1440;   // 23 h (sommartid) eller 25 h (vintertid)
  return data.map((e, i) => {
    if (e === null || typeof e !== 'object' || Array.isArray(e)) throw new Error(`${key}[${i}]: inte ett objekt`);
    const v = e.SEK_per_kWh;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < SEK_MIN || v > SEK_MAX) throw new Error(`${key}[${i}]: SEK_per_kWh utanför ${SEK_MIN}…${SEK_MAX}`);
    if (typeof e.time_start !== 'string' || typeof e.time_end !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?([+-]\d\d:\d\d|Z)$/.test(e.time_start) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?([+-]\d\d:\d\d|Z)$/.test(e.time_end)) throw new Error(`${key}[${i}]: fel tidsformat`);
    const ts = Date.parse(e.time_start), te = Date.parse(e.time_end);
    if (ts !== t0 + i * min * 60000) throw new Error(`${key}[${i}]: time_start ${e.time_start} är inte i följd`);
    // Dagar med tidsbyte: källan har ibland time_end en timme fel för perioden vid bytet (t.ex. 2023-10-29). time_start är redan
    // kontrollerad i följd och styr allt, så på de dagarna godtas time_end en timme för sent eller för tidigt (men alltid efter start).
    const okEnd = te === ts + min * 60000 || (dst && (te === ts + (min + 60) * 60000 || (te === ts + (min - 60) * 60000 && te > ts)));
    if (!okEnd) throw new Error(`${key}[${i}]: time_end ${e.time_end} är inte start + ${min} min`);
    if (!e.time_start.startsWith(dateKey(new Date(ts)))) throw new Error(`${key}[${i}]: fel tidszon i time_start`);
    return Math.round(v * 10000);   // SEK/kWh → hundradels öre/kWh
  });
}
// En dag från API:et → { status: 'ok', prices } | { status: 'missing' } (404, t.ex. imorgon före publicering). Annat fel → Error.
export async function fetchDay(key, zone, { fetchFn = globalThis.fetch } = {}) {
  const url = apiUrl(key, zone);
  const r = await fetchFn(url, { redirect: 'error', headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
  if (r.status === 404) return { status: 'missing' };
  if (!r.ok) throw new Error(`${zone} ${key}: HTTP ${r.status}`);
  if (r.redirected || (r.url && new URL(r.url).host !== HOST)) throw new Error(`${zone} ${key}: omdirigerad`);
  const ct = r.headers?.get?.('content-type') || '';
  if (!/^application\/json\b/i.test(ct)) throw new Error(`${zone} ${key}: Content-Type ${ct || 'saknas'}`);
  const cl = Number(r.headers?.get?.('content-length') || 0);
  if (cl > MAX_BYTES) throw new Error(`${zone} ${key}: svaret är större än ${MAX_BYTES} byte`);
  const text = await r.text();
  if (Buffer.byteLength(text) > MAX_BYTES) throw new Error(`${zone} ${key}: svaret är större än ${MAX_BYTES} byte`);
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(`${zone} ${key}: trasig JSON`); }
  return { status: 'ok', prices: parseDay(key, json) };
}

/* ---------- Filer ---------- */
export const monthFile = (out, zone, ym) => join(out, zone, `${ym}.json`);
export function readMonth(out, zone, ym) {
  const f = monthFile(out, zone, ym);
  if (!existsSync(f)) return {};
  try { return validateMonth(JSON.parse(readFileSync(f, 'utf8')), ym); } catch { return {}; }
}
// En dag per rad (läsbara diffar), dagarna i ordning. Bara tal.
export function formatMonth(m) {
  const keys = Object.keys(m).sort();
  return keys.length ? `{\n${keys.map((d) => `${JSON.stringify(d)}:[${m[d].map((p) => String(Math.trunc(p))).join(',')}]`).join(',\n')}\n}\n` : '{}\n';
}
export function writeMonth(out, zone, ym, m) {
  const f = monthFile(out, zone, ym);
  mkdirSync(dirname(f), { recursive: true });
  const text = formatMonth(m);
  if (existsSync(f) && readFileSync(f, 'utf8') === text) return false;
  writeFileSync(f, text, 'utf8');
  return true;
}
// Lägg in en dag. En komplett dag skrivs aldrig över (avvikelse → varning). → true om dagen ändrades.
export function mergeDay(month, key, prices, warn = console.warn) {
  const dd = key.slice(8), old = month[dd];
  if (completeDay(key, old)) {
    if (old.length !== prices.length || old.some((p, i) => p !== prices[i])) warn(`Varning: ${key} skiljer sig från sparad komplett dag – den sparade behålls.`);
    return false;
  }
  month[dd] = prices;
  return true;
}

/* ---------- Rimlighetskontroll (regel 5) ---------- */
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
// get(zone, key) → lista eller null (sparat + nytt). fresh = [[zone, key]] som skrivs nu. Kastar Error om något ser fel ut.
// recent: bara dagar från och med detta datum prövas mot "alla zoner identiska" (historiskt händer det på riktigt, t.ex. nov. 2022).
export function sanity(fresh, get, recent = null) {
  for (const [zone, key] of fresh) {
    const hist = [];
    for (let i = 1; i <= 30; i++) { const a = get(zone, addDays(key, -i)); if (a) hist.push(mean(a)); }
    if (hist.length >= 5) {
      const ref = Math.max(Math.abs(mean(hist)), 5000);   // minst 50 öre: nära noll ger annars falsklarm (SE1/SE2 sommartid)
      const m = mean(get(zone, key));
      if (Math.abs(m) > 10 * ref) throw new Error(`Rimlighetskontroll: ${zone} ${key} medel ${Math.round(m / 100)} öre är mer än 10 × de senaste 30 dagarnas medel (${Math.round(ref / 100)} öre)`);
    }
  }
  const same = (key) => { const a = ZONES.map((z) => get(z, key)); return a.every(Boolean) && a.every((x) => x.length === a[0].length && x.every((p, i) => p === a[0][i])); };
  for (const key of new Set(fresh.map((f) => f[1]))) {
    if (recent && key < recent) continue;
    if (same(key) && same(addDays(key, -1)) && same(addDays(key, -2))) throw new Error(`Rimlighetskontroll: alla fyra zoner identiska tre dagar i följd (t.o.m. ${key})`);
  }
}

/* ---------- Körning: hämta dagar, kontrollera allt, skriv först sist ---------- */
export async function run(days, { out = DEFAULT_OUT, fetchFn = globalThis.fetch, log = console.log, warn = console.warn, delay = 0 } = {}) {
  const months = new Map();   // "zone|ym" → månad (läst från fil, ändras i minnet)
  const month = (zone, ym) => { const k = `${zone}|${ym}`; if (!months.has(k)) months.set(k, readMonth(out, zone, ym)); return months.get(k); };
  const get = (zone, key) => month(zone, key.slice(0, 7))[key.slice(8)] || null;
  const fresh = [], touched = new Set();
  for (const key of days) {
    if (!validDate(key) || key < FIRST_DAY) throw new Error(`Ogiltigt datum: ${key}`);
    for (const zone of ZONES) {
      if (completeDay(key, get(zone, key))) continue;   // en komplett dag hämtas aldrig igen
      const r = await fetchDay(key, zone, { fetchFn });
      if (delay) await new Promise((res) => setTimeout(res, delay));
      if (r.status === 'missing') { log(`${zone} ${key}: inte publicerad än`); continue; }
      if (mergeDay(month(zone, key.slice(0, 7)), key, r.prices, warn)) { fresh.push([zone, key]); touched.add(`${zone}|${key.slice(0, 7)}`); }
    }
  }
  sanity(fresh, get, addDays(dateKey(new Date()), -7));
  let written = 0;
  for (const k of touched) { const [zone, ym] = k.split('|'); if (writeMonth(out, zone, ym, months.get(k))) written++; }
  log(`${fresh.length} nya dagar, ${written} filer skrivna`);
  return { fresh, written };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const today = dateKey(new Date());
  const days = (arg('--days') || `${today},${addDays(today, 1)}`).split(',').map((s) => s.trim()).filter(Boolean);
  run(days, { out: arg('--out') ? resolve(arg('--out')) : DEFAULT_OUT }).catch((e) => { console.error('FEL:', e.message, '– inget skrevs.'); process.exit(1); });
}

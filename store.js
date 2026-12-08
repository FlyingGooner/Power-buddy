// Power buddy – datamodell, prisberäkningar och planlogik (goodStart). ES-modul; bara localStorage (prefix pb.). Se CLAUDE.md och docs/DATA.md.
// Inställningar: defaults() → validate(raw) (opålitligt → giltigt, kastar aldrig) → load()/save().
// Priser: heltal i hundradels öre/kWh utan moms, en månad per nyckel pb.prices.<zon>.<ÅÅÅÅ-MM> = { "DD": [p0, p1, …] } (24/96 värden, 23/25 resp. 92/100 vid sommartidsbyte).
// Tider: appen räknar i enhetens lokala tid (Sverige). Ett dygns period i = dygnets start + i × 15 (eller 60) minuter i verklig tid, så 23/25-timmarsdygn blir rätt.
export const KEY = 'pb.settings', META_KEY = 'pb.meta', PRICE_PREFIX = 'pb.prices.';
export const EXPORT_APP = 'power-buddy', EXPORT_FORMAT = 1, VERSION = 1;
export const MAX_IMPORT_CHARS = 200000;
export const ZONES = ['SE1', 'SE2', 'SE3', 'SE4'];
export const ZONE_NAMES = { SE1: 'Luleå', SE2: 'Sundsvall', SE3: 'Stockholm', SE4: 'Malmö' };
export const FIRST_DAY = '2022-11-01';
export const LIM = { programs: 10, name: 30, note: 60 };
export const P_MIN = -20000, P_MAX = 300000;   // −2 … 30 kr/kWh i hundradels öre (samma gräns som tools/fetch-prices.mjs)
export const DAY_LENS = [23, 24, 25, 92, 96, 100];
export const BILLING = ['quarter', 'hour', 'month', 'fixed'];   // hur elen debiteras (välkomstrutan, Inställningar)
export const TAX_DEFAULT = 36;   // elskatt öre/kWh utan moms (2026, kan ändras i Inställningar)
const Q = 900000, H = 3600000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/, TIME_RE = /^([01]\d|2[0-3]):(00|15|30|45)$/, ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export function cleanText(v, max = 60) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]/g, '').trim().slice(0, max);
}
const p2 = (n) => String(n).padStart(2, '0');
export const dateKey = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); }
export function shiftMonth(m, n) { const d = parseKey(m + '-01'); d.setMonth(d.getMonth() + n); return dateKey(d).slice(0, 7); }
export function validDate(k) { return typeof k === 'string' && DATE_RE.test(k) && dateKey(parseKey(k)) === k; }
export const validYm = (m) => typeof m === 'string' && YM_RE.test(m);
// Veckan börjar måndag. weekday: 0 = måndag … 6 = söndag.
export const weekday = (k) => (parseKey(k).getDay() + 6) % 7;
export const weekStart = (k) => addDays(k, -weekday(k));
export function monthDays(m) {
  const first = m + '-01', d = parseKey(first), len = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return { lead: weekday(first), days: Array.from({ length: len }, (_, i) => addDays(first, i)) };
}
// ISO-veckonummer (för rubriken i Vecka).
export function weekNo(k) {
  const d = parseKey(k); d.setDate(d.getDate() + 3 - weekday(k));
  const jan4 = new Date(d.getFullYear(), 0, 4, 12);
  return 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
}
// Dygnets början i verklig tid (lokal midnatt) och längd i minuter (1380/1440/1500).
export function dayStart(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 0, 0, 0, 0).getTime(); }
export const dayMinutes = (k) => Math.round((dayStart(addDays(k, 1)) - dayStart(k)) / 60000);
export const expectedLens = (k) => { const m = dayMinutes(k); return [m / 60, m / 15]; };
// Klockslag "HH:MM" en viss dag → tidpunkt (ms).
export function wallTime(k, hm) { const [y, mo, d] = k.split('-').map(Number), [h, mi] = hm.split(':').map(Number); return new Date(y, mo - 1, d, h, mi, 0, 0).getTime(); }
export const hhmm = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export const quarterFloor = (ms) => Math.floor(ms / Q) * Q;

/* ---------- Prisdata: validering (filerna från GitHub Action och cachen) ---------- */
export function validDayArr(a) {
  return Array.isArray(a) && DAY_LENS.includes(a.length) && a.every((p) => Number.isInteger(p) && p >= P_MIN && p <= P_MAX);
}
// En månadsfil { "DD": [...] } → bara giltiga dagar i just den månaden. Fel format → {} (månaden räknas som saknad).
export function validateMonth(raw, ym) {
  const out = {};
  if (!isObj(raw) || !validYm(ym)) return out;
  for (const [dd, arr] of Object.entries(raw)) {
    if (!/^(0[1-9]|[12]\d|3[01])$/.test(dd) || !validDate(`${ym}-${dd}`) || !validDayArr(arr)) continue;
    out[dd] = arr.slice();
  }
  return out;
}
// En dag är komplett när antalet perioder stämmer med dygnets längd (23/24/25 timmar eller 92/96/100 kvartar).
export const completeDay = (k, a) => validDayArr(a) && expectedLens(k).includes(a.length);

// Dygnets perioder: [{ t, p, min }] (min = 15 eller 60).
export function slotsOf(k, a) {
  if (!validDayArr(a)) return [];
  const min = a.length >= 92 ? 15 : 60, t0 = dayStart(k);
  return a.map((p, i) => ({ t: t0 + i * min * 60000, p, min }));
}
// Alltid kvartar (timpris → fyra lika kvartar). Används av planen.
export function quarters(k, a) {
  const out = [];
  for (const s of slotsOf(k, a)) for (let j = 0; j < s.min / 15; j++) out.push({ t: s.t + j * Q, p: s.p, min: 15 });
  return out;
}
// Timmedel (Upplösning: timme). Sommartidsbytet sker på hel timme, så fyra kvartar i följd = en timme.
export function hourly(k, a) {
  const q = quarters(k, a), out = [];
  for (let i = 0; i + 3 < q.length; i += 4) out.push({ t: q[i].t, p: Math.round((q[i].p + q[i + 1].p + q[i + 2].p + q[i + 3].p) / 4), min: 60 });
  return out;
}
export const bySetting = (k, a, res) => (res === 'h' ? hourly(k, a) : slotsOf(k, a));

// Visat pris (hundradels öre/kWh): spotpris, eller ungefärligt totalpris = (spot + påslag + elskatt) × moms.
export function shown(p, st) {
  if (!st || st.mode !== 'total') return p;
  const v = p + Math.round(st.markup * 100) + Math.round(st.tax * 100);
  return Math.round(st.vat ? v * 1.25 : v);
}
// Ungefärlig kostnad (2026-12-08): kWh × visat pris (hundradels öre/kWh) → hela kronor. Fast pris ersätter elpriset.
export function monthCost(kwh, meanP, st) {
  if (!kwh || meanP == null) return null;
  const p = st && st.billing === 'fixed' && st.fixed != null ? shown(Math.round(st.fixed * 100), st) : shown(meanP, st);
  return Math.round(kwh * p / 10000);
}
// Öre/kWh som text, heltal (en decimal under 10 öre).
export function ore(p) {
  const v = p / 100;
  if (Math.abs(v) < 9.95 && Math.round(v) !== v) return v.toFixed(1).replace('.', ',').replace('-', '−');
  return String(Math.round(v)).replace('-', '−');
}
export function stats(vals) {
  if (!vals.length) return null;
  let min = Infinity, max = -Infinity, sum = 0, minI = 0, maxI = 0;
  vals.forEach((v, i) => { sum += v; if (v < min) { min = v; minI = i; } if (v > max) { max = v; maxI = i; } });
  return { min, max, mean: Math.round(sum / vals.length), minI, maxI, n: vals.length };
}
// Billig/medel/dyr jämfört med ett medel (±10 %, minst 2 öre).
// Över/under snittet med marginal (2026-11-29): band 0 = hård gräns exakt vid snittet (lika räknas som under);
// band > 0 = inom band % (minst 2 öre) är 'mid' (normalt, neutral färg).
// Fast 10 % (2026-11-29): utrett mot ett års riktiga priser i SE1, SE3 och SE4 – 10 % ger ca 9 röda och 10 gröna timmar per dag,
// 4 h grönt i följd 97 % av dagarna och tydligare besparing än 0 %; valet 5–15 % gjorde nästan ingen skillnad, så inställningen togs bort.
export const BAND = 10;
export function bandLevel(p, mean, band = BAND) {
  if (!band) return p > mean ? 'high' : 'low';
  const thr = Math.abs(mean) * band / 100;   // 2026-12-07: inget golv på 2 öre – alltid färger
  return p >= mean + thr ? 'high' : p <= mean - thr ? 'low' : 'mid';
}
export function level(p, mean) {
  const d = Math.abs(mean) * 0.1;
  return p <= mean - d ? 'low' : p >= mean + d ? 'high' : 'mid';
}
// Billigaste n timmar i följd: slots med jämn längd. → { from, to (ms), mean } eller null.
export function cheapestRun(slots, hours) {
  if (!slots.length) return null;
  const n = Math.round(hours * 60 / slots[0].min);
  if (n < 1 || n > slots.length) return null;
  let best = null, sum = 0;
  for (let i = 0; i < slots.length; i++) {
    sum += slots[i].p;
    if (i >= n) sum -= slots[i - n].p;
    if (i >= n - 1 && (!best || sum < best.sum)) best = { sum, i: i - n + 1 };
  }
  return { from: slots[best.i].t, to: slots[best.i + n - 1].t + slots[0].min * 60000, mean: Math.round(best.sum / n), i: best.i, n };
}
export const pct = (a, b) => (b ? Math.round(((a - b) / Math.abs(b)) * 100) : null);

/* ---------- Planen: tidigast bra start (SPEC "Startskärmen: Planen") ----------
   prog = { minutes, from, to, days }, tl = kvartar [{ t, p }] (igår/idag/imorgon, sorterade), now = ms.
   Startfönster = när man kan trycka på start (from–to, till ingår; from > to = över midnatt). För varje kvart i fönstret räknas
   snittpriset över programmets längd. Bästa snittet B; den tidigaste start vars snitt ≤ B + marginal (opt.margin %, minst opt.minOre öre).
   Passerat fönster → nästa dags fönster. Saknade priser: snitt av de kända kvartarna och prel = true.
   opt.hour (debitering per timme): priset = timmens snitt och bara hela timmar föreslås ("Disk fr. 23:00").
   → { start, end, avg, best, now, tomorrow, prel, nowAvg } eller { nodata: true, start? } eller null (inga dagar). */
export function hourAverage(tl) {
  const by = new Map();
  for (const s of tl) { const h = Math.floor(s.t / H) * H, b = by.get(h) || [0, 0]; b[0] += s.p; b[1]++; by.set(h, b); }
  return tl.map((s) => { const b = by.get(Math.floor(s.t / H) * H); return { t: s.t, p: b[0] / b[1] }; });
}
export function goodStart(prog, tl, now, opt = {}) {
  const margin = opt.margin ?? 10, floor = (opt.minOre ?? 2) * 100, step = opt.hour ? H : Q;
  const n = Math.max(1, Math.round(prog.minutes / 15)), price = new Map((opt.hour ? hourAverage(tl) : tl).map((s) => [s.t, s.p]));
  const nowQ = Math.floor(now / step) * step, today = dateKey(new Date(now));
  const days = Array.isArray(prog.days) && prog.days.length ? prog.days : [0, 1, 2, 3, 4, 5, 6];
  const avgAt = (t) => { let s = 0, k = 0; for (let j = 0; j < n; j++) { const p = price.get(t + j * Q); if (p != null) { s += p; k++; } } return k ? { avg: s / k, k } : null; };
  let firstMissing = null;
  for (const d of [addDays(today, -1), today, addDays(today, 1), addDays(today, 2)]) {
    if (!days.includes(weekday(d))) continue;
    const from = wallTime(d, prog.from), to = wallTime(prog.from <= prog.to ? d : addDays(d, 1), prog.to);
    const cands = [];
    for (let t = Math.ceil(Math.max(from, nowQ) / step) * step; t <= to; t += step) cands.push(t);
    if (!cands.length) continue;   // fönstret har passerat
    const rows = cands.map((t) => ({ t, a: avgAt(t) })).filter((r) => r.a);
    if (!rows.length) { firstMissing ??= cands[0]; if (d > today) break; continue; }
    const best = Math.min(...rows.map((r) => r.a.avg)), thr = best + Math.max(Math.abs(best) * margin / 100, floor);
    const pick = rows.find((r) => r.a.avg <= thr + 1e-9 && (opt.at == null || r.t === opt.at));
    if (!pick) return null;   // bara med opt.at: den tiden duger inte för programmet
    const na = avgAt(nowQ);
    return { start: pick.t, end: pick.t + n * Q, avg: Math.round(pick.a.avg), best: Math.round(best), now: pick.t === nowQ,
      tomorrow: dateKey(new Date(pick.t)) > today, prel: rows.length < cands.length || rows.some((r) => r.a.k < n),
      nowAvg: na && na.k === n ? Math.round(na.avg) : null };
  }
  return firstMissing != null ? { nodata: true, start: firstMissing, tomorrow: dateKey(new Date(firstMissing)) > today } : null;
}
// Hela planen. Kan alla program (med priser) starta vid samma tid och ändå ligga inom marginalen, används den
// tidigaste sådana tiden för alla (common). Annars får varje program sin egen tid.
export function planAll(progs, tl, now, opt = {}) {
  const rs = progs.map((p) => goodStart(p, tl, now, opt)), real = (r) => r && !r.nodata;
  const starts = [...new Set(rs.filter(real).map((r) => r.start))].sort((a, b) => a - b);
  if (rs.filter(real).length >= 2 && starts.length > 1) {
    for (const T of starts) {
      const at = progs.map((p, i) => (real(rs[i]) ? goodStart(p, tl, now, { ...opt, at: T }) : rs[i]));
      if (at.every((r, i) => !real(rs[i]) || r)) return { results: at, common: T };
    }
  }
  return { results: rs, common: rs.filter(real).length >= 2 && starts.length === 1 ? starts[0] : null };
}
// Bakåttest (historik): för varje dag och program, jämför att starta när startfönstret öppnar (t.ex. 18:00) med planens tid.
// tlFor(k) → tidslinje runt dagen k (kvartar, visade priser). Bara dagar där båda tiderna har kompletta priser räknas.
// → { pct, kr (null om någon effekt saknas), n (antal körningar), per: [{ id, pct, kr, n }] }
export function backtest(progs, tlFor, days, opt = {}) {
  let A = 0, B = 0, kr = 0, krOk = true, n = 0;
  const per = progs.map((p) => {
    const kw = kwOf(p), e = (kw || 1) * p.minutes / 60, wd = Array.isArray(p.days) && p.days.length ? p.days : [0, 1, 2, 3, 4, 5, 6];
    let a = 0, b = 0, k2 = 0, m = 0;
    for (const k of days) {
      if (!wd.includes(weekday(k))) continue;
      const now = wallTime(k, p.from), r = goodStart(p, tlFor(k), now, opt);
      if (!r || r.nodata || r.prel || r.nowAvg == null || r.tomorrow) continue;
      a += r.avg * e; b += r.nowAvg * e; m++; if (kw) k2 += ((r.nowAvg - r.avg) / 10000) * kw * (p.minutes / 60);
    }
    A += a; B += b; n += m; if (kw) kr += k2; else if (m) krOk = false;
    return { id: p.id, n: m, pct: b > 0 ? Math.round((1 - a / b) * 100) : null, kr: kw && m ? k2 : null };
  });
  return { pct: B > 0 && n ? Math.round((1 - A / B) * 100) : null, kr: krOk && n ? kr : null, n, per };
}
// Billig period från start: när priset vänder uppåt efter nattens botten. Botten = lägsta timsnittet inom 12 h från start;
// slutet = första kvarten efter botten där timsnittet (4 kvartar framåt) och kvarten själv ligger mer än 10 % (minst 2 öre) över botten.
// → slut (ms) eller null om priserna tar slut innan.
export function cheapUntil(tl, start, margin = 10) {
  const price = new Map(tl.map((s) => [s.t, s.p]));
  const hr = (t) => { let a = 0; for (let j = 0; j < 4; j++) { const p = price.get(t + j * Q); if (p == null) return null; a += p; } return a / 4; };
  if (hr(start) == null) return null;
  let lo = Infinity, tLo = start;
  for (let t = start; t < start + 12 * H; t += Q) { const h = hr(t); if (h == null) break; if (h < lo) { lo = h; tLo = t; } }
  const thr = lo + Math.max(Math.abs(lo) * margin / 100, 200);
  for (let t = tLo + Q; t < start + 24 * H; t += Q) { const h = hr(t); if (h == null) return null; if (h > thr && price.get(t) > thr) return t; }
  return null;
}
// Besparing i kronor om programmet startas vid start i stället för nu: (nu − snitt) × kW × timmar.
// Förvalsprogrammen utan angiven effekt räknas med en typisk effekt (kW) så att kronor kan visas.
export const KW_GUESS = { hushall: 1.5, disk: 0.6, tvatt: 0.8, bil: 7 };
export const kwOf = (prog) => prog.kw || KW_GUESS[prog.id] || null;
export const savingKr = (prog, r) => (prog.kw && r && r.nowAvg != null ? ((r.nowAvg - r.avg) / 10000) * prog.kw * (prog.minutes / 60) : null);

/* ---------- Inställningar och program ---------- */
const okTime = (v) => typeof v === 'string' && TIME_RE.test(v);
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function defaultPrograms() {
  return [
    { id: 'hushall', name: 'Hushållsel', note: 'disk, tvätt, torktumlare, dusch', minutes: 120, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6] },
    { id: 'bil', name: 'Ladda bil', minutes: 240, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6], kw: 7 },
  ];
}
// 2026-11-28: förvalen Disk + Tvätt blev ett program, Hushållsel. Bara om båda är oförändrade förval byts de ut (egna ändringar behålls).
const OLD = { disk: '{"id":"disk","name":"Disk","minutes":120,"from":"18:00","to":"23:00","days":[0,1,2,3,4,5,6]}', tvatt: '{"id":"tvatt","name":"Tvätt","minutes":120,"from":"07:00","to":"22:00","days":[0,1,2,3,4,5,6]}' };
export function mergeOldDefaults(progs) {
  const i = progs.findIndex((p) => p.id === 'disk'), j = progs.findIndex((p) => p.id === 'tvatt');
  if (i < 0 || j < 0 || JSON.stringify(progs[i]) !== OLD.disk || JSON.stringify(progs[j]) !== OLD.tvatt || progs.some((p) => p.id === 'hushall')) return progs;
  const out = progs.filter((p) => p.id !== 'tvatt');
  out[out.findIndex((p) => p.id === 'disk')] = defaultPrograms()[0];
  return out;
}
export function defaults() {
  return { version: VERSION, zone: 'SE3', billing: 'quarter', res: 'q', graph: 'h', fixed: null, mode: 'spot', markup: 0, tax: TAX_DEFAULT, vat: true, margin: 10, theme: 'system', run: 3,
    programs: defaultPrograms(), backup: { remind: 'off' } };
}
const num = (v, lo, hi, dec = 1) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 10 ** dec) / 10 ** dec : null);
export function cleanProgram(p) {
  if (!isObj(p) || typeof p.id !== 'string' || !ID_RE.test(p.id) || BAD_KEYS.has(p.id)) return null;
  const name = cleanText(p.name, LIM.name);
  if (!name || !Number.isInteger(p.minutes) || p.minutes < 15 || p.minutes > 1440 || p.minutes % 15 || !okTime(p.from) || !okTime(p.to)) return null;
  const days = Array.isArray(p.days) ? [...new Set(p.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : [];
  const out = { id: p.id, name, minutes: p.minutes, from: p.from, to: p.to, days: days.length ? days : [0, 1, 2, 3, 4, 5, 6] };
  const kw = num(p.kw, 0.1, 50); if (kw != null) out.kw = kw;
  const note = cleanText(p.note, LIM.note); if (note) out.note = note;
  return out;
}
// Opålitligt objekt → giltiga inställningar. Ogiltiga delar ersätts med förval, inget kastas.
export function validate(raw) {
  const s = defaults();
  if (!isObj(raw)) return s;
  if (ZONES.includes(raw.zone)) s.zone = raw.zone;
  if (BILLING.includes(raw.billing)) s.billing = raw.billing;
  if (raw.res === 'h' || raw.res === 'q') s.res = raw.res;
  if (raw.graph === 'h' || raw.graph === 'q') s.graph = raw.graph;   // Grafen på Dag: timpris (förval) eller kvartspris (2026-12-01)
  if (raw.mode === 'total' || raw.mode === 'spot') s.mode = raw.mode;
  const mk = num(raw.markup, -100, 500); if (mk != null) s.markup = mk;
  const fx = num(raw.fixed, 0, 1000); if (fx != null) s.fixed = fx;   // fast pris öre/kWh (2026-12-01)
  const tx = num(raw.tax, 0, 200); if (tx != null) s.tax = tx;
  if (typeof raw.vat === 'boolean') s.vat = raw.vat;
  const kw = num(raw.kwh, 1, 20000, 0); if (kw != null) s.kwh = kw;   // förbrukning kWh per månad (2026-12-08), valfri
  const mg = num(raw.margin, 0, 50, 0); if (mg != null) s.margin = mg;
  if (['system', 'light', 'dark'].includes(raw.theme)) s.theme = raw.theme;
  if (Number.isInteger(raw.run) && raw.run >= 1 && raw.run <= 6) s.run = raw.run;
  if (Array.isArray(raw.programs)) {
    const seen = new Set();
    s.programs = raw.programs.map(cleanProgram).filter((p) => p && !seen.has(p.id) && seen.add(p.id)).slice(0, LIM.programs);
    s.programs = mergeOldDefaults(s.programs);
  }
  if (isObj(raw.backup)) {
    if (['week', 'month', 'off'].includes(raw.backup.remind)) s.backup.remind = raw.backup.remind;
    if (validDate(raw.backup.last)) s.backup.last = raw.backup.last;
    if (validDate(raw.backup.asked)) s.backup.asked = raw.backup.asked;
  }
  return s;
}

/* ---------- Lagring ---------- */
let failed = false, onSaveError = null;
export const loadFailed = () => failed;
export const setSaveErrorHandler = (fn) => { onSaveError = fn; };
export const hasSettings = () => { try { return localStorage.getItem(KEY) != null; } catch { return false; } };
export function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return defaults(); }
  if (raw == null) return defaults();
  try { return validate(JSON.parse(raw)); } catch { failed = true; try { localStorage.setItem(KEY + '.broken', raw); } catch { /* full */ } return defaults(); }
}
export function save(st) {
  try { localStorage.setItem(KEY, JSON.stringify(st)); return true; } catch { if (onSaveError) onSaveError(); return false; }
}
export const STORAGE_QUOTA = 5000000;
export function storageUsed() {
  let n = 0;
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch { /* blocked */ }
  return n;
}
// Alla appens nycklar (pb.*) – Radera all data tar bara bort dessa.
export function ownKeys(prefix = 'pb.') {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(prefix)) out.push(k); } } catch { /* blocked */ }
  return out;
}

/* ---------- Priscache (localStorage) ---------- */
const mem = new Map();
const pkey = (zone, ym) => `${PRICE_PREFIX}${zone}.${ym}`;
export function getMonth(zone, ym) {
  if (!ZONES.includes(zone) || !validYm(ym)) return {};
  const k = pkey(zone, ym);
  if (mem.has(k)) return mem.get(k);
  let m = {};
  try { const raw = localStorage.getItem(k); if (raw) m = validateMonth(JSON.parse(raw), ym); } catch { m = {}; }
  mem.set(k, m);
  return m;
}
export function dayPrices(zone, k) {
  if (!validDate(k)) return null;
  return getMonth(zone, k.slice(0, 7))[k.slice(8)] || null;
}
// Sparar en månad. Full lagring → de äldsta prismånaderna (utom den här) tas bort och ett nytt försök görs.
export function putMonth(zone, ym, data) {
  const k = pkey(zone, ym), merged = { ...getMonth(zone, ym), ...validateMonth(data, ym) };
  mem.set(k, merged);
  const text = JSON.stringify(merged);
  for (let tries = 0; tries < 40; tries++) {
    try { localStorage.setItem(k, text); return true; } catch {
      const old = ownKeys(PRICE_PREFIX).filter((x) => x !== k).sort((a, b) => a.slice(-7).localeCompare(b.slice(-7)));
      if (!old.length) return false;
      try { localStorage.removeItem(old[0]); } catch { return false; }
      mem.delete(old[0]);
    }
  }
  return false;
}
export function clearPrices() {
  for (const k of ownKeys(PRICE_PREFIX)) try { localStorage.removeItem(k); } catch { /* blocked */ }
  mem.clear();
  try { localStorage.removeItem(META_KEY); } catch { /* blocked */ }
}
export function getMeta() { try { const m = JSON.parse(localStorage.getItem(META_KEY) || '{}'); return isObj(m) ? m : {}; } catch { return {}; } }
function setMeta(zone, ym, t) {
  const m = getMeta(); m[`${zone}.${ym}`] = t;
  try { localStorage.setItem(META_KEY, JSON.stringify(m)); } catch { /* full: only the "Senast uppdaterad" text is lost */ }
}
export function lastUpdated(zone) {
  let t = 0; for (const [k, v] of Object.entries(getMeta())) if (k.startsWith(zone + '.') && Number.isFinite(v) && v > t) t = v;
  return t || null;
}
// Behöver månaden hämtas? Gamla kompletta månader aldrig igen; innevarande när idag saknas, eller imorgon efter kl. 13.
export function needMonth(zone, ym, today, hour) {
  const m = getMonth(zone, ym), cur = today.slice(0, 7), tomorrow = addDays(today, 1);
  if (ym > tomorrow.slice(0, 7) || ym < FIRST_DAY.slice(0, 7)) return false;
  const days = monthDays(ym).days.filter((d) => d >= FIRST_DAY);
  if (ym < cur) return days.some((d) => !completeDay(d, m[d.slice(8)]));
  const want = days.filter((d) => d <= today || (d === tomorrow && hour >= 13));
  return want.some((d) => !completeDay(d, m[d.slice(8)]));
}
export const priceUrl = (zone, ym) => (ZONES.includes(zone) && validYm(ym) ? `data/prices/${zone}/${ym}.json` : null);
const tried = new Map();
// Hämtar en månadsfil från appens egen sida (connect-src 'self'). Högst ett försök per månad och 5 minuter. → 'ok' | 'skip' | 'error'.
export async function loadMonth(zone, ym, { fetchFn = globalThis.fetch, now = Date.now(), force = false } = {}) {
  const url = priceUrl(zone, ym), k = `${zone}.${ym}`;
  if (!url || typeof fetchFn !== 'function') return 'error';
  if (!force && tried.has(k) && now - tried.get(k) < 300000) return 'skip';
  tried.set(k, now);
  try {
    const r = await fetchFn(url, { cache: 'no-cache', redirect: 'error', credentials: 'omit' });
    if (r.status === 404) { setMeta(zone, ym, now); return 'ok'; }   // ingen fil än för månaden
    if (!r.ok) return 'error';
    const text = await r.text();
    if (text.length > 1000000) return 'error';
    putMonth(zone, ym, JSON.parse(text));
    setMeta(zone, ym, now);
    return 'ok';
  } catch { return 'error'; }
}
export const forgetTries = () => tried.clear();

/* ---------- Elområde via postnummer (data/zones.js, helt lokalt) ---------- */
// table = { ranges: [[från3, till3, zon, gräns?]], exact: { "12345": [zon, gräns?] } }. → { zone, near } eller null.
export function lookupZone(code, table) {
  const d = String(code ?? '').replace(/\s+/g, '');
  if (!/^\d{5}$/.test(d) || !table) return null;
  const ex = isObj(table.exact) && Object.hasOwn(table.exact, d) ? table.exact[d] : null;
  if (Array.isArray(ex) && ZONES.includes(ex[0])) return { zone: ex[0], near: ZONES.includes(ex[1]) ? ex[1] : null };
  const p = Number(d.slice(0, 3));
  for (const r of Array.isArray(table.ranges) ? table.ranges : []) {
    if (Array.isArray(r) && p >= r[0] && p <= r[1] && ZONES.includes(r[2])) return { zone: r[2], near: ZONES.includes(r[3]) ? r[3] : null };
  }
  return null;
}

/* ---------- Export/import (U5): bara inställningar och program ---------- */
export function importText(text) {
  if (typeof text !== 'string' || !text.trim()) return { error: 'Klistra in en exporterad text först.' };
  if (text.length > MAX_IMPORT_CHARS) return { error: 'Texten är för lång.' };
  let env;
  try { env = JSON.parse(text.replace(/^﻿/, '')); } catch { return { error: 'Texten är inte en giltig export (trasig JSON). Kopiera hela texten igen.' }; }
  if (!isObj(env) || env.app !== EXPORT_APP) return { error: 'Texten kommer inte från Power buddy.' };
  if (env.format !== EXPORT_FORMAT) return { error: 'Okänt exportformat – uppdatera appen och försök igen.' };
  if (!isObj(env.data)) return { error: 'Exporten saknar data.' };
  const data = validate(env.data);
  const raw = Array.isArray(env.data.programs) ? env.data.programs.length : 0;
  return { data, programs: data.programs.length, skipped: Math.max(0, raw - data.programs.length),
    exported: typeof env.exported === 'string' && DATE_RE.test(env.exported) ? env.exported : '' };
}
export const EXPORT_README = 'Backup från Power buddy: bara inställningar och program (priserna hämtas igen). Ändra bara inom "data". Ogiltiga delar ersätts med förval vid import. Tider: HH:MM i kvartar. id: A–Z a–z 0–9 _ -, högst 40 tecken.';
export const EXPORT_SCHEMA = {
  version: `tal, ${VERSION}`,
  zone: `elområde: ${ZONES.join(' | ')}`, billing: `hur elen debiteras: ${BILLING.map((b) => `"${b}"`).join(' | ')} (förval "quarter")`,
  res: '"q" (kvart) | "h" (timme)', graph: 'grafen på Dag: "h" timpris | "q" kvartspris', fixed: 'fast pris öre/kWh 0–1000 eller null (bara med billing "fixed")', mode: '"spot" | "total"', markup: 'påslag öre/kWh utan moms', tax: 'elskatt öre/kWh utan moms', vat: 'moms 25 % på totalpris: true | false',
  kwh: 'valfri: förbrukning kWh per månad, heltal 1–20 000 (ger ungefärlig kostnad i Månad)',
  margin: 'marginal för "tidigast bra tid", procent 0–50', theme: '"system" | "light" | "dark"', run: 'billigaste timmar i följd, 1–6',
  programs: `lista { id, name ≤ ${LIM.name}, minutes (15–1440, kvartar), from: "HH:MM", to: "HH:MM", days: [0 = mån … 6 = sön], kw?: 0,1–50, note?: text ≤ ${LIM.note} (exempel) }, ≤ ${LIM.programs}`,
  backup: '{ remind: "week" | "month" | "off", last?: datum, asked?: datum }',
};
export const EXPORT_EXAMPLE = { version: VERSION, zone: 'SE3', programs: [{ id: 'disk', name: 'Disk', minutes: 120, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6] }] };
export function exportText(st, today) {
  const J = JSON.stringify;
  return `{\n "app": ${J(EXPORT_APP)},\n "format": ${EXPORT_FORMAT},\n "exported": ${J(today)},\n "appVersion": ${J(globalThis.APP_VERSION ?? null)},\n` +
    ` "readme": ${J(EXPORT_README)},\n "schema": ${J(EXPORT_SCHEMA, null, 1).replace(/\n/g, '\n ')},\n "example": ${J(EXPORT_EXAMPLE)},\n "data": ${J(st)}\n}\n`;
}

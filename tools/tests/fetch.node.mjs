// Node-tester (node:test) för tools/fetch-prices.mjs och backfill.mjs med fejkade svar – inget nät.
// Kör: node --test tools/tests/fetch.node.mjs
process.env.TZ = 'Europe/Stockholm';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const F = await import('../fetch-prices.mjs');
const { backfill } = await import('../backfill.mjs');
const { dayStart, dayMinutes } = await import('../../store.js');

const iso = (ms) => { const d = new Date(ms), off = -d.getTimezoneOffset(), p = (n) => String(Math.abs(n)).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00${off >= 0 ? '+' : '-'}${p(Math.floor(Math.abs(off) / 60))}:${p(Math.abs(off) % 60)}`; };
// Ett API-svar som Elpriset just nu.se: [{ SEK_per_kWh, EUR_per_kWh, EXR, time_start, time_end }]
function apiDay(key, { min = 15, price = (i) => 0.5 + (i % 7) / 100, zone = 'SE3' } = {}) {
  const n = dayMinutes(key) / min, t0 = dayStart(key), z = { SE1: 0.3, SE2: 0.31, SE3: 0, SE4: 0.2 }[zone] || 0;
  return Array.from({ length: n }, (_, i) => ({ SEK_per_kWh: price(i) + z, EUR_per_kWh: 0.04, EXR: 11.2, time_start: iso(t0 + i * min * 60000), time_end: iso(t0 + (i + 1) * min * 60000) }));
}
const resp = (status, body, headers = { 'content-type': 'application/json; charset=utf-8' }) => ({ status, ok: status >= 200 && status < 300, url: 'https://www.elprisetjustnu.se/x',
  redirected: false, headers: { get: (k) => headers[k.toLowerCase()] ?? null }, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) });
// Fejkat API: (url) → svar. days: { 'ÅÅÅÅ-MM-DD': fn(zone) → body | status }
function fakeApi(days, log = []) {
  return async (url, opt) => {
    log.push(url);
    assert.equal(opt.redirect, 'error', 'omdirigeringar ska vara avstängda');
    const m = /^https:\/\/www\.elprisetjustnu\.se\/api\/v1\/prices\/(\d{4})\/(\d\d)-(\d\d)_(SE[1-4])\.json$/.exec(url);
    assert.ok(m, 'fast URL: ' + url);
    const f = days[`${m[1]}-${m[2]}-${m[3]}`];
    if (!f) return resp(404, '');
    const b = f(m[4]);
    return typeof b === 'number' ? resp(b, '') : b?.status ? b : resp(200, b);
  };
}
const tmp = () => mkdtempSync(join(tmpdir(), 'pb-'));
const quiet = { log: () => {}, warn: () => {} };

test('URL: bara datum + zon ur ZONES', () => {
  assert.equal(F.apiUrl('2026-11-20', 'SE3'), 'https://www.elprisetjustnu.se/api/v1/prices/2026/11-20_SE3.json');
  assert.throws(() => F.apiUrl('2026-11-20', 'SE5')); assert.throws(() => F.apiUrl('2026-11-20/../x', 'SE3'));
});
test('parseDay: 96 kvartar → heltal i hundradels öre', () => {
  const p = F.parseDay('2026-11-20', apiDay('2026-11-20', { price: () => 0.84321 }));
  assert.equal(p.length, 96); assert.equal(p[0], 8432);
});
test('parseDay: sommartid 92, vintertid 100, gamla timpriser 23/24/25', () => {
  assert.equal(F.parseDay('2026-03-29', apiDay('2026-03-29')).length, 92);
  assert.equal(F.parseDay('2026-10-25', apiDay('2026-10-25')).length, 100);
  assert.equal(F.parseDay('2024-10-27', apiDay('2024-10-27', { min: 60 })).length, 25);
  assert.equal(F.parseDay('2024-03-31', apiDay('2024-03-31', { min: 60 })).length, 23);
  assert.throws(() => F.parseDay('2026-03-29', apiDay('2026-11-20')), /perioder/);
});
test('parseDay: fel värden, luckor, dubbletter och text avvisas', () => {
  const ok = () => apiDay('2026-11-20');
  const bad = (fn, re) => { const d = ok(); fn(d); assert.throws(() => F.parseDay('2026-11-20', d), re); };
  bad((d) => { d[3].SEK_per_kWh = 31; }, /utanför/);
  bad((d) => { d[3].SEK_per_kWh = -2.5; }, /utanför/);
  bad((d) => { d[3].SEK_per_kWh = '0.5'; }, /utanför/);
  bad((d) => { d[3].SEK_per_kWh = NaN; }, /utanför/);
  bad((d) => { d[5].time_start = d[4].time_start; }, /i följd/);
  bad((d) => { d[5].time_end = d[7].time_start; }, /time_end/);
  // 2023-10-29 (vintertid): källan har time_end en timme för sent på perioden före bytet – godtas bara den dagen.
  { const k = '2023-10-29', d = apiDay(k, { min: 60 }); const i = d.findIndex((e) => /T02:/.test(e.time_start));
    d[i].time_end = d[i + 2].time_start; assert.equal(F.parseDay(k, d).length, d.length);
    d[i].time_end = d[i + 3].time_start; assert.throws(() => F.parseDay(k, d), /time_end/); d[i].time_end = d[i + 2].time_start; }
  // Sommartid (23 h) med kvartar: time_end en timme fel godtas också, men aldrig före eller lika med start.
  { const k = '2026-03-29', d = apiDay(k); const i = 7;
    d[i].time_end = iso(Date.parse(d[i].time_end) + 3600000); assert.equal(F.parseDay(k, d).length, 92);
    d[i].time_end = d[i].time_start; assert.throws(() => F.parseDay(k, d), /time_end/);
    const n = apiDay('2026-11-20'); n[7].time_end = iso(Date.parse(n[7].time_end) + 3600000); assert.throws(() => F.parseDay('2026-11-20', n), /time_end/, 'vanlig dag: strikt');
  }
  bad((d) => { d[0].time_start = '<script>'; }, /tidsformat/);
  bad((d) => { d[2] = null; }, /objekt/);
  assert.throws(() => F.parseDay('2026-11-20', { a: 1 }), /lista/);
  assert.equal(F.parseDay('2026-11-20', apiDay('2026-11-20', { price: () => -1.99 }))[0], -19900, 'negativt pris går');
});
test('fetchDay: 404 = inte publicerad; fel Content-Type, för stort och omdirigering avvisas', async () => {
  const day = apiDay('2026-11-21');
  assert.equal((await F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(404, '') })).status, 'missing');
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(200, day, { 'content-type': 'text/html' }) }), /Content-Type/);
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(200, 'x'.repeat(100001)) }), /större/);
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(200, day, { 'content-type': 'application/json', 'content-length': '200000' }) }), /större/);
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => ({ ...resp(200, day), url: 'https://evil.example/x' }) }), /omdirigerad/);
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(500, '') }), /HTTP 500/);
  await assert.rejects(F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(200, '{trasig') }), /JSON/);
  assert.equal((await F.fetchDay('2026-11-21', 'SE3', { fetchFn: async () => resp(200, day) })).prices.length, 96);
});
test('run: skriver bara tal per månad, imorgon saknas utan fel, komplett dag hämtas inte igen', async () => {
  const out = tmp(), log = [];
  const api = fakeApi({ '2026-11-20': (z) => apiDay('2026-11-20', { zone: z }) }, log);
  const r = await F.run(['2026-11-20', '2026-11-21'], { out, fetchFn: api, ...quiet });
  assert.equal(r.fresh.length, 4); assert.equal(log.length, 8);
  const text = readFileSync(join(out, 'SE3', '2026-11.json'), 'utf8');
  assert.match(text, /^\{\n"20":\[[-\d,]+\]\n\}\n$/, 'bara siffror');
  assert.equal(JSON.parse(text)['20'].length, 96);
  log.length = 0;
  const r2 = await F.run(['2026-11-20'], { out, fetchFn: api, ...quiet });
  assert.equal(log.length, 0, 'ingen hämtning av kompletta dagar'); assert.equal(r2.written, 0);
});
test('run: fel i ett svar → inget skrivs alls', async () => {
  const out = tmp();
  const api = fakeApi({ '2026-11-20': (z) => (z === 'SE4' ? [{ SEK_per_kWh: 1 }] : apiDay('2026-11-20', { zone: z })) });
  await assert.rejects(F.run(['2026-11-20'], { out, fetchFn: api, ...quiet }), /perioder/);
  assert.equal(existsSync(join(out, 'SE1', '2026-11.json')), false);
});
test('mergeDay: komplett historisk dag skrivs aldrig över (varning i stället)', () => {
  const m = { '20': Array(96).fill(5) }, warns = [];
  assert.equal(F.mergeDay(m, '2026-11-20', Array(96).fill(6), (w) => warns.push(w)), false);
  assert.equal(m['20'][0], 5); assert.equal(warns.length, 1);
  const p = { '20': Array(40).fill(5) };
  assert.equal(F.mergeDay(p, '2026-11-20', Array(96).fill(6)), true, 'ofullständig dag ersätts');
});
test('rimlighet: medel > 10 × senaste 30 dagarna → fel, inget skrivs', async () => {
  const out = tmp();
  for (const z of ['SE1', 'SE2', 'SE3', 'SE4']) { mkdirSync(join(out, z), { recursive: true }); const m = {}; for (let d = 1; d <= 19; d++) m[String(d).padStart(2, '0')] = Array(96).fill(6000 + d * 10 + z.charCodeAt(2)); writeFileSync(join(out, z, '2026-11.json'), JSON.stringify(m)); }
  const api = fakeApi({ '2026-11-20': (z) => apiDay('2026-11-20', { zone: z, price: () => (z === 'SE2' ? 9 : 0.6) }) });
  await assert.rejects(F.run(['2026-11-20'], { out, fetchFn: api, ...quiet }), /10 ×/);
  assert.equal(JSON.parse(readFileSync(join(out, 'SE3', '2026-11.json'), 'utf8'))['20'], undefined);
});
test('rimlighet: alla fyra zoner identiska tre dagar i följd → fel', () => {
  const same = Array(96).fill(5000), get = () => same;
  assert.throws(() => F.sanity([['SE1', '2026-11-20']], get), /identiska/);
  const diff = (z, k) => (z === 'SE4' && k === '2026-11-19' ? Array(96).fill(5100) : same);
  assert.doesNotThrow(() => F.sanity([['SE1', '2026-11-20']], diff));
  assert.doesNotThrow(() => F.sanity([['SE1', '2026-11-20']], get, '2026-11-25'), 'historiska dagar får vara lika i alla zoner');
});
test('backfill: månad för månad, hoppar över kompletta dagar, timpriser före 2025-10', async () => {
  const out = tmp(), log = [];
  const days = {}; for (const k of ['2025-09-29', '2025-09-30', '2025-10-01']) days[k] = (z) => apiDay(k, { zone: z, min: k < '2025-10-01' ? 60 : 15, price: (i) => 0.4 + ((i * 7 + k.charCodeAt(9)) % 11) / 50 });
  const n = await backfill({ from: '2025-09-29', to: '2025-10-01', out, delay: 0, fetchFn: fakeApi(days, log), ...quiet });
  assert.equal(n, 12);
  assert.equal(JSON.parse(readFileSync(join(out, 'SE2', '2025-09.json'), 'utf8'))['30'].length, 24);
  assert.equal(JSON.parse(readFileSync(join(out, 'SE2', '2025-10.json'), 'utf8'))['01'].length, 96);
  log.length = 0;
  assert.equal(await backfill({ from: '2025-09-29', to: '2025-10-01', out, delay: 0, fetchFn: fakeApi(days, log), ...quiet }), 0);
  assert.equal(log.length, 0);
  await assert.rejects(backfill({ from: '2021-01-01', to: '2021-02-01', out, delay: 0, fetchFn: fakeApi({}), ...quiet }), /intervall/);
});

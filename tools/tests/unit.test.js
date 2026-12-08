// Enhetstester för store.js (ES-modul) i Node: node tools/node-unit.mjs tools/tests/unit.test.js. Samma T-API som Task buddy.
// Tiden räknas i Europe/Stockholm (sätts här, före första Date). Inget nät: priserna är påhittade listor.
process.env.TZ = 'Europe/Stockholm';
const S = await import('../../store.js');
const { goodStart, quarters, hourly, slotsOf, dayStart, dayMinutes, expectedLens, validateMonth, validDayArr, completeDay, cheapestRun, stats, level, shown, ore,
  monthCost, validate, defaults, cleanProgram, lookupZone, importText, exportText, needMonth, putMonth, getMonth, dayPrices, loadMonth, clearPrices, priceUrl, wallTime, hhmm, weekNo, monthDays, savingKr } = S;

const mem = new Map();
globalThis.localStorage ??= { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k),
  key: (i) => [...mem.keys()][i] ?? null, get length() { return mem.size; } };
const at = (k, hm) => wallTime(k, hm);
// Tidslinje av kvartar för dagarna, pris = fn(dag, kvartsindex).
const tl = (days, fn) => days.flatMap((k) => quarters(k, Array.from({ length: dayMinutes(k) / 15 }, (_, i) => fn(k, i))));
const prog = (from, to, minutes = 120, days) => ({ minutes, from, to, days: days || [0, 1, 2, 3, 4, 5, 6] });

T.test('dygnets längd: 23 h vid sommartid, 25 h vid vintertid, annars 24', () => {
  T.eq([dayMinutes('2026-03-29'), dayMinutes('2026-10-25'), dayMinutes('2026-11-20')], [1380, 1500, 1440]);
  T.eq(expectedLens('2026-03-29'), [23, 92]); T.eq(expectedLens('2026-10-25'), [25, 100]);
});
T.test('kvartarnas klockslag vid sommartid: efter 01:45 kommer 03:00', () => {
  const q = quarters('2026-03-29', Array(92).fill(100));
  T.eq([hhmm(q[7].t), hhmm(q[8].t), hhmm(q[91].t)], ['01:45', '03:00', '23:45']);
});
T.test('kvartarnas klockslag vid vintertid: 02:00–02:45 två gånger', () => {
  const q = quarters('2026-10-25', Array(100).fill(100));
  T.eq([8, 11, 12, 15, 16, 99].map((i) => hhmm(q[i].t)), ['02:00', '02:45', '02:00', '02:45', '03:00', '23:45']);
  T.eq(q[12].t - q[11].t, 900000, 'verklig tid i följd');
});
T.test('timpris blir fyra kvartar; kvartar blir timmedel (även 25 h)', () => {
  const q = quarters('2026-11-20', Array.from({ length: 24 }, (_, h) => h * 100));
  T.eq([q.length, q[5].p, hhmm(q[5].t)], [96, 100, '01:15']);
  const h = hourly('2026-10-25', Array.from({ length: 100 }, (_, i) => i));
  T.eq([h.length, h[0].p, h[24].p], [25, 2, 98]);
  T.eq(slotsOf('2026-11-20', Array(24).fill(1))[1].min, 60);
});
T.test('validering av prisfiler: bara heltal i rätt intervall och rätt antal', () => {
  T.ok(validDayArr(Array(96).fill(0)) && validDayArr(Array(23).fill(-20000)) && !validDayArr(Array(95).fill(0)));
  T.ok(!validDayArr([...Array(95).fill(0), 1.5]) && !validDayArr([...Array(95).fill(0), '1']) && !validDayArr([...Array(95).fill(0), 300001]));
  const m = validateMonth({ '01': Array(96).fill(5), '31': Array(96).fill(5), '02': 'x', '__proto__': [1], 'ab': [], '03': Array(24).fill(1) }, '2026-11');
  T.eq(Object.keys(m).sort(), ['01', '03']);
  T.eq(validateMonth('<script>', '2026-11'), {}); T.eq(validateMonth({ '01': Array(96).fill(1) }, '2026-13'), {});
  T.ok(completeDay('2026-03-29', Array(92).fill(1)) && !completeDay('2026-03-29', Array(96).fill(1)) && completeDay('2026-10-25', Array(25).fill(1)));
});

T.test('förval: Hushållsel + Ladda bil; gamla oförändrade Disk + Tvätt slås ihop, ändrade behålls', () => {
  T.eq(defaults().programs.map((p) => p.id).join(), 'hushall,bil');
  const old = [{ id: 'disk', name: 'Disk', minutes: 120, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6] }, { id: 'tvatt', name: 'Tvätt', minutes: 120, from: '07:00', to: '22:00', days: [0, 1, 2, 3, 4, 5, 6] }, { id: 'bil', name: 'Ladda bil', minutes: 240, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6], kw: 7 }];
  T.eq(validate({ zone: 'SE3', programs: old }).programs.map((p) => p.id).join(), 'hushall,bil');
  T.eq(validate({ zone: 'SE3', programs: [{ ...old[0], kw: 1 }, old[1]] }).programs.map((p) => p.id).join(), 'disk,tvatt', 'ändrad disk behålls');
  T.eq(cleanProgram({ ...old[0], note: '  dusch <b> ' }).note, 'dusch <b>');
});
T.test('cheapUntil: billigt från 22 tills priset stiger på morgonen; slut på priser → null', () => {
  const line = tl(['2026-11-20', '2026-11-21'], (k, i) => (k === '2026-11-20' ? (i >= 88 ? 8000 : 15000) : i < 24 ? 7000 : 14000));
  T.eq(hhmm(S.cheapUntil(line, at('2026-11-20', '22:00'))), '06:00', 'när priset stiger och håller i sig');
  T.eq(S.cheapUntil(line.filter((s) => s.t < at('2026-11-21', '03:00')), at('2026-11-20', '22:00')), null);
});
/* ---------- backtest (historik) ---------- */
T.test('backtest: dyrt när fönstret öppnar, billigt senare → besparing; dag utan priser hoppas över', () => {
  const days = ['2026-11-16', '2026-11-17', '2026-11-18'];
  const line = tl(['2026-11-15', ...days, '2026-11-19'], (k, i) => (k === '2026-11-18' ? null : i >= 88 ? 5000 : 10000));
  const t = line.filter((s) => s.p != null);
  const r = S.backtest([{ id: 'disk', minutes: 60, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6] }], () => t, days, { margin: 10 });
  T.eq(r.per[0].n, 2, 'dagen utan priser räknas inte'); T.eq(r.pct, 50); T.ok(Math.abs(r.kr - 2 * 0.5 * 0.6) < 1e-9, 'kr med typisk effekt för disk');
  T.eq(S.backtest([{ id: 'x', minutes: 60, from: '18:00', to: '23:00' }], () => t, days).kr, null, 'okänd effekt: inga kronor');
});
/* ---------- goodStart (Planen) ---------- */
const flat = (k, i) => 5000;
T.test('planen: tidigast bra tid inom marginalen, inte den absolut billigaste', () => {
  // Disk 18–23, 2 h. Dyrt före 20, 21:00 lite dyrare än det billigaste (22:00).
  const t = tl(['2026-11-20', '2026-11-21'], (k, i) => (k === '2026-11-20' && i >= 84 && i < 92 ? 4000 : k === '2026-11-20' && i >= 80 ? 4200 : 9000));
  const r = goodStart(prog('18:00', '23:00'), t, at('2026-11-20', '10:00'));
  T.eq(hhmm(r.start), '20:00', '20:00 (snitt 41) ligger inom 10 % av bästa (40 kl. 21:00)'); T.eq([r.now, r.tomorrow, r.prel], [false, false, false]);
  T.ok(r.avg <= r.best * 1.1 + 1, 'inom 10 %');
  const strict = goodStart(prog('18:00', '23:00'), t, at('2026-11-20', '10:00'), { margin: 0, minOre: 0 });
  T.eq(hhmm(strict.start), '21:00');
});
T.test('planen: förslag utanför startfönstret ges aldrig, även om natten är billigast', () => {
  const t = tl(['2026-11-20', '2026-11-21'], (k, i) => (k === '2026-11-21' && i < 24 ? 100 : 8000));
  const r = goodStart(prog('18:00', '23:00'), t, at('2026-11-20', '12:00'));
  T.ok(r.start >= at('2026-11-20', '18:00') && r.start <= at('2026-11-20', '23:00'), hhmm(r.start));
  T.eq(hhmm(r.start), '23:00', 'senaste start i fönstret – går längst in i natten');
});
T.test('planen: "nu" när den aktuella kvarten är bra', () => {
  const t = tl(['2026-11-20', '2026-11-21'], flat);
  const r = goodStart(prog('18:00', '23:00'), t, at('2026-11-20', '19:07'));
  T.eq([hhmm(r.start), r.now], ['19:00', true]);
});
T.test('planen: passerat fönster → imorgon', () => {
  const t = tl(['2026-11-20', '2026-11-21', '2026-11-22'], flat);
  const r = goodStart(prog('07:00', '22:00'), t, at('2026-11-20', '22:30'));
  T.eq([r.tomorrow, hhmm(r.start)], [true, '07:00']);
});
T.test('planen: fönster över midnatt (22–02) gäller även efter midnatt', () => {
  const t = tl(['2026-11-20', '2026-11-21'], (k, i) => (k === '2026-11-21' && i >= 4 && i < 12 ? 1000 : 6000));
  const r1 = goodStart(prog('22:00', '02:00', 60), t, at('2026-11-20', '20:00'));
  T.eq([hhmm(r1.start), r1.tomorrow], ['01:00', true]);
  const r2 = goodStart(prog('22:00', '02:00', 60), t, at('2026-11-21', '00:20'));
  T.eq([hhmm(r2.start), r2.tomorrow, r2.now], ['01:00', false, false]);
});
T.test('planen: saknade nattpriser → kända priser och prel.', () => {
  const t = tl(['2026-11-20'], (k, i) => (i >= 88 ? 2000 : 7000));   // imorgon saknas
  const r = goodStart(prog('18:00', '23:00'), t, at('2026-11-20', '11:00'));
  T.ok(r.prel); T.eq(hhmm(r.start), '22:00');
});
T.test('planen: inga priser alls → nodata; inga dagar → null', () => {
  T.eq(goodStart(prog('18:00', '23:00'), [], at('2026-11-20', '11:00')).nodata, true);
  T.eq(goodStart(prog('18:00', '23:00', 120, [6]), tl(['2026-11-20'], flat), at('2026-11-18', '11:00')), null, 'bara söndag, onsdag idag');
  T.eq(goodStart({ ...prog('18:00', '23:00'), days: [] }, tl(['2026-11-20'], flat), at('2026-11-20', '11:00')).now, false, 'tom lista = alla dagar');
});
T.test('planen: bara valda dagar (lördag) – hoppar över fredag', () => {
  const t = tl(['2026-11-20', '2026-11-21'], flat);   // fre, lör
  const r = goodStart(prog('09:00', '12:00', 60, [5]), t, at('2026-11-20', '08:00'));
  T.eq([dayStart('2026-11-21') <= r.start, hhmm(r.start), r.tomorrow], [true, '09:00', true]);
});
T.test('planen vid sommartid: 2 h över 02:00–03:00 som inte finns', () => {
  // 2026-03-29: billigt 01:00–01:45 och 03:00–03:45 (kvart 4–11 i verklig tid).
  const t = tl(['2026-03-28', '2026-03-29'], (k, i) => (k === '2026-03-29' && i >= 4 && i < 12 ? 500 : 9000));
  const r = goodStart(prog('23:00', '04:00'), t, at('2026-03-28', '20:00'));
  T.eq([hhmm(r.start), (r.end - r.start) / 60000, hhmm(r.end)], ['01:00', 120, '04:00']);
});
T.test('planen vid vintertid: 25-timmarsdygnet, 02:00 finns två gånger', () => {
  const t = tl(['2026-10-24', '2026-10-25'], (k, i) => (k === '2026-10-25' && i >= 12 && i < 16 ? 500 : 9000));   // andra 02:00–02:45
  const r = goodStart(prog('00:00', '05:00', 60), t, at('2026-10-24', '23:00'), { margin: 0, minOre: 0 });
  T.eq([hhmm(r.start), r.start - dayStart('2026-10-25')], ['02:00', 3 * 3600000], 'andra 02:00 = 3 h efter midnatt');
});
T.test('besparing i kronor och prisvisning', () => {
  T.eq(savingKr({ minutes: 240, kw: 7 }, { avg: 3000, nowAvg: 8000 }), 14);
  T.eq(savingKr({ minutes: 240 }, { avg: 3000, nowAvg: 8000 }), null);
  T.eq(S.kwOf({ id: 'disk', minutes: 120 }), 0.6); T.eq(S.kwOf({ id: 'x', minutes: 60 }), null); T.eq(S.kwOf({ id: 'disk', kw: 2 }), 2);
  const st = { mode: 'total', markup: 5, tax: 36, vat: true };
  T.eq(shown(4000, st), Math.round((4000 + 500 + 3600) * 1.25)); T.eq(shown(4000, { mode: 'spot' }), 4000);
  T.eq([ore(8432), ore(-150), ore(520), ore(1000)], ['84', '−1,5', '5,2', '10']);
});
T.test('statistik, nivå och billigaste timmar i följd', () => {
  const sl = slotsOf('2026-11-20', Array.from({ length: 24 }, (_, h) => (h >= 2 && h < 5 ? 100 : 1000)));
  T.eq(cheapestRun(sl, 3).i, 2); T.eq(hhmm(cheapestRun(sl, 3).to), '05:00');
  T.eq(stats([3, 1, 2]), { min: 1, max: 3, mean: 2, minI: 1, maxI: 0, n: 3 });
  T.eq([level(500, 1000), level(1000, 1000), level(2000, 1000), level(150, 100)], ['low', 'mid', 'high', 'high']);
});
T.test('vecka och månad: ISO-vecka och kalender', () => {
  T.eq([weekNo('2026-11-20'), weekNo('2026-01-01'), weekNo('2027-01-01')], [47, 1, 53]);
  T.eq(monthDays('2026-11').lead, 6); T.eq(monthDays('2026-02').days.length, 28);
});

T.test('planen vid timpris: timsnitt och bara hela timmar', () => {
  // 21:45 är billigaste kvarten, men timmen 22:00 är billigast i snitt.
  const t = tl(['2026-11-20', '2026-11-21'], (k, i) => (k !== '2026-11-20' ? 9000 : i === 87 ? 100 : i >= 88 && i < 92 ? 3000 : 9000));
  const q = goodStart(prog('18:00', '23:00', 15), t, at('2026-11-20', '10:00'), { margin: 0, minOre: 0 });
  T.eq(hhmm(q.start), '21:45', 'kvartspris');
  const h = goodStart(prog('18:00', '23:00', 60), t, at('2026-11-20', '10:00'), { hour: true, margin: 0, minOre: 0 });
  T.eq(hhmm(h.start), '22:00', 'timpris');
  const n = goodStart(prog('18:15', '23:00', 60), tl(['2026-11-20', '2026-11-21'], flat), at('2026-11-20', '19:20'), { hour: true });
  T.eq([hhmm(n.start), n.now], ['19:00', true], 'nu = innevarande timme');
  const f = goodStart(prog('18:15', '23:00', 60), tl(['2026-11-20', '2026-11-21'], flat), at('2026-11-20', '10:00'), { hour: true });
  T.eq(hhmm(f.start), '19:00', 'fönster från 18:15 → första hela timme 19:00');
});

/* ---------- Inställningar ---------- */
T.test('validering av inställningar: ogiltigt → förval, program rensas', () => {
  const s = validate({ zone: 'SE9', billing: 'yearly', res: 'x', mode: 'total', markup: 1e9, tax: 40, vat: 'ja', margin: 15, theme: 'dark', run: 9,
    programs: [{ id: 'a', name: ' Disk‮ ', minutes: 125, from: '18:00', to: '23:00' }, { id: 'b', name: 'Bil', minutes: 240, from: '18:00', to: '23:15', days: [9, 1, 1], kw: 7.25 },
      { id: 'b', name: 'Dubblett', minutes: 60, from: '18:00', to: '19:00' }, { id: '__proto__', name: 'x', minutes: 60, from: '18:00', to: '19:00' }, { id: 'c', name: 'Fel tid', minutes: 60, from: '18:10', to: '19:00' }] });
  T.eq([s.zone, s.billing, s.res, s.mode, s.markup, s.tax, s.vat, s.margin, s.theme, s.run], ['SE3', 'quarter', 'q', 'total', 0, 40, true, 15, 'dark', 3]);
  T.eq([validate({}).graph, validate({ graph: 'q' }).graph, validate({ graph: 'x' }).graph], ['h', 'q', 'h'], 'grafen: timpris som förval');
  T.eq([validate({}).fixed, validate({ fixed: 89.5 }).fixed, validate({ fixed: -1 }).fixed, validate({ fixed: 'x' }).fixed], [null, 89.5, null, null], 'fast pris');
  T.eq(s.programs, [{ id: 'b', name: 'Bil', minutes: 240, from: '18:00', to: '23:15', days: [1], kw: 7.3 }]);
  T.eq(validate(null), defaults()); T.eq(validate({ billing: 'hour' }).billing, 'hour'); T.eq(defaults().programs.map((p) => p.name), ['Hushållsel', 'Ladda bil']);
  T.eq(cleanProgram({ id: 'x', name: 'A', minutes: 15, from: '22:00', to: '02:00' }).days.length, 7);
});
T.test('export/import: bara inställningar, kuvert kontrolleras', () => {
  const st = defaults(); st.zone = 'SE2';
  const r = importText(exportText(st, '2026-11-20'));
  T.eq([r.data.zone, r.programs, r.exported], ['SE2', 2, '2026-11-20']);
  T.ok(importText('{"app":"stress-kontroll","format":1,"data":{}}').error && importText('{').error && importText('').error);
  T.ok(!exportText(st, '2026-11-20').includes('pb.prices'));
});

/* ---------- Postnummer ---------- */
T.test('postnummer → elområde, med varning nära gränsen', () => {
  const tab = { ranges: [[100, 199, 'SE3'], [820, 829, 'SE2', 'SE3'], [940, 999, 'SE1']], exact: { '82999': ['SE3'] } };
  T.eq(lookupZone('114 55', tab), { zone: 'SE3', near: null });
  T.eq(lookupZone('82141', tab), { zone: 'SE2', near: 'SE3' });
  T.eq(lookupZone('82999', tab), { zone: 'SE3', near: null });
  T.eq([lookupZone('1234', tab), lookupZone('abcde', tab), lookupZone('30000', tab)], [null, null, null]);
});
// 2026-12-01: data/zones.js mot den allmänna indelningen: tvåställiga serier som hör till ett enda elområde.
// Serier som saknas där (31–33, 38–39, 48–49, 51, 57, 79, 81–82, 91–93, 99) korsar en gräns – där visar appen en varning.
T.test('postnummer: data/zones.js stämmer med entydiga serier', async () => {
  const fs = await import('node:fs'), vm = await import('node:vm'), ctx = { self: {} };
  vm.runInNewContext(fs.readFileSync(new URL('../../data/zones.js', import.meta.url), 'utf8'), ctx);
  const F = { SE1: [[94, 98]], SE2: [[83, 90]], SE3: [[10, 19], [40, 47], [50, 50], [52, 56], [58, 78], [80, 80]], SE4: [[20, 30], [34, 37]] };
  const bad = [];
  for (const [z, rs] of Object.entries(F)) for (const [a, b] of rs) for (let t = a; t <= b; t++) for (let d = 0; d < 10; d++) {
    const r = lookupZone(`${t * 10 + d}50`, ctx.self.PB_ZONES);
    if (r && r.zone !== z) bad.push(`${t * 10 + d}xx: ${r.zone}, väntat ${z}`);
  }
  T.eq(bad, []);
  // Serier som korsar en gräns och som används: appen varnar alltid där (2026-12-01).
  const quiet = [];
  for (const t of [31, 33, 38, 39, 51, 57, 79, 81, 82, 91, 92, 93]) for (let d = 0; d < 10; d++) {
    const r = lookupZone(`${t * 10 + d}50`, ctx.self.PB_ZONES);
    if (r && !r.near) quiet.push(`${t * 10 + d}xx`);
  }
  T.eq(quiet, []);
  // Orter (stickprov): Varberg SE3 (inte SE4), Falkenberg SE4, Skellefteå SE2 – de två sista nära en gräns.
  T.eq(['43230', '31130', '93131'].map((p) => lookupZone(p, ctx.self.PB_ZONES).zone), ['SE3', 'SE4', 'SE2']);
});

/* ---------- Priscache och hämtning (fejkad fetch) ---------- */
const res = (status, body) => ({ status, ok: status >= 200 && status < 300, text: async () => body });
T.test('priscache: sparas per månad, sammanfogas, rensas', () => {
  clearPrices();
  putMonth('SE3', '2026-11', { '19': Array(96).fill(1) }); putMonth('SE3', '2026-11', { '20': Array(96).fill(2), '99': [1] });
  T.eq(Object.keys(getMonth('SE3', '2026-11')).sort(), ['19', '20']);
  T.eq(dayPrices('SE3', '2026-11-20')[0], 2); T.eq(dayPrices('SE4', '2026-11-20'), null);
  clearPrices(); T.eq(dayPrices('SE3', '2026-11-20'), null);
});
T.test('hämtning: bara egen sida, zon ur ZONES, giltig data sparas, fel ändrar inget', async () => {
  clearPrices();
  T.eq([priceUrl('SE3', '2026-11'), priceUrl('SE9', '2026-11'), priceUrl('SE3', '../x')], ['data/prices/SE3/2026-11.json', null, null]);
  const urls = [];
  const ok = (u) => { urls.push(u); return res(200, JSON.stringify({ '20': Array(96).fill(7) })); };
  T.eq(await loadMonth('SE3', '2026-11', { fetchFn: ok, now: 1 }), 'ok');
  T.eq(await loadMonth('SE3', '2026-11', { fetchFn: ok, now: 2 }), 'skip', 'högst ett försök per 5 min');
  T.eq(urls, ['data/prices/SE3/2026-11.json']);
  T.eq(await loadMonth('SE4', '2026-11', { fetchFn: () => res(200, 'inte json'), now: 1 }), 'error');
  T.eq(await loadMonth('SE1', '2026-11', { fetchFn: () => { throw new Error('offline'); }, now: 1 }), 'error');
  T.eq([dayPrices('SE3', '2026-11-20')[0], dayPrices('SE4', '2026-11-20')], [7, null]);
});
T.test('needMonth: kompletta gamla månader hämtas aldrig igen; imorgon först efter kl. 13', () => {
  clearPrices();
  const full = {}; for (const k of monthDays('2026-10').days) full[k.slice(8)] = Array(dayMinutes(k) / 15).fill(1);
  putMonth('SE3', '2026-10', full);
  T.eq(needMonth('SE3', '2026-10', '2026-11-20', 14), false);
  const nov = {}; for (const k of monthDays('2026-11').days.filter((d) => d <= '2026-11-20')) nov[k.slice(8)] = Array(96).fill(1);
  putMonth('SE3', '2026-11', nov);
  T.eq([needMonth('SE3', '2026-11', '2026-11-20', 10), needMonth('SE3', '2026-11', '2026-11-20', 14)], [false, true]);
  T.eq([needMonth('SE3', '2026-12', '2026-11-20', 14), needMonth('SE3', '2022-10', '2026-11-20', 14)], [false, false]);
  T.eq(needMonth('SE3', '2026-12', '2026-11-30', 14), true, 'imorgon i nästa månad');
});

T.test('marginal runt snittet: fast 10 % (bandLevel med 0 = hård gräns), inget öre-golv (2026-12-07)', () => {
  T.eq([S.bandLevel(12100, 12000, 0), S.bandLevel(12000, 12000, 0), S.bandLevel(11900, 12000, 0)], ['high', 'low', 'low']);
  T.eq([S.bandLevel(13200, 12000, 10), S.bandLevel(13100, 12000, 10), S.bandLevel(10900, 12000, 10), S.bandLevel(10800, 12000, 10)], ['high', 'mid', 'mid', 'low']);
  T.eq([S.bandLevel(500, 300, 10), S.bandLevel(400, 300, 10)], ['high', 'high']);   // inget golv: 400 är 33 % över 300
  T.eq(S.BAND, 10, 'fast 10 %'); T.eq(S.bandLevel(13300, 12000), 'high'); T.eq(S.validate({ band: 0 }).band, undefined, 'ingen inställning');
});
T.test('förbrukning och ungefärlig kostnad (2026-12-08)', () => {
  T.eq(validate({ kwh: 1500 }).kwh, 1500);
  T.eq(validate({ kwh: 0 }).kwh, undefined); T.eq(validate({ kwh: 'x' }).kwh, undefined); T.eq(validate({ kwh: 99999 }).kwh, undefined);
  T.eq(monthCost(1000, 5000, { mode: 'spot' }), 500, '1000 kWh × 50 öre = 500 kr');
  T.eq(monthCost(1000, 5000, { mode: 'total', markup: 5, tax: 40, vat: true }), Math.round(1000 * Math.round((5000 + 500 + 4000) * 1.25) / 10000));
  T.eq(monthCost(1000, 5000, { mode: 'spot', billing: 'fixed', fixed: 80 }), 800, 'fast pris');
  T.eq(monthCost(null, 5000, {}), null); T.eq(monthCost(1000, null, {}), null);
});

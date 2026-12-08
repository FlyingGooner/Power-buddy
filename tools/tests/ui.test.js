// UI-flöden (T-API) i single-HTML-bygget med tools/tests/ui-seed.json. "Idag" = today.txt kl. 10:00, priserna från ui-before.js (fejkat, inget nät).
// Kör: node ../template/tools/ui-run.js $PWD power-buddy.html
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const stored = () => JSON.parse(localStorage.getItem('pb.settings'));
const tab = async (v) => { q(`.tabbar [data-view="${v}"]`).click(); await T.wait(150); };
const change = (e, v) => { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
const back = async () => { history.back(); await T.real(200); };

T.test('startar i Idag: en rad per program i planen, priset nu, diagram', async () => {
  await T.until(() => qa('.strip .sc').length >= 2, 'priserna hämtade');
  T.ok(/^v\d+\.\d+\.\d+$/.test(q('#version').textContent), 'version');
  T.ok(!q('.tl3'), 'ingen tidslinje på Dag');
  T.ok(q('.graph-card .g-strip') && q('.g-head-now') && /Lägst/.test(q('.g-lohi').textContent) && qa('main .card:not(.tm-card)').length === 1, 'bara grafkortet: pris nu, graf, lägst/högst');
  T.ok(qa('.g-strip .sc').every((x) => /lvl-(low|high|norm|flat)/.test(x.className)), 'grönt, rött eller grått (marginal)');
  T.ok(!q('.source'), 'ingen källhänvisning på Dag (den står under Inst.)');
  T.ok(self.__fetchLog.every((u) => /^data\/prices\/SE[1-4]\/\d{4}-\d\d\.json$/.test(u)), 'bara egna prisfiler: ' + self.__fetchLog.join(','));
});
T.test('Dag: överst priset nu med % mot snittet, bara tal under grafen', async () => {
  await tab('today');
  T.ok(/^(Timpris|Kvartspris) ?\d\d:\d\d–\d\d:\d\d\d+([▲▼] \d+ %)?$/.test(q('.g-head-now').textContent), q('.g-head-now').textContent);   // 2026-12-08: Timpris/Kvartspris i stället för Aktuellt pris
  T.ok(/g-(over|under|near|flat)/.test(q('.g-head-now').className), 'priset nu färgat som stapeln');
  T.ok(q('.g-legend .lg-lo') && q('.g-legend .lg-hi'), 'färgerna förklaras längst ner');
  T.ok(!/Över snittet|Under snittet/.test(q('.g-head').textContent), 'inga rader Över/Under snittet (grafen visar det)');
  T.ok(!q('.g-lohi .funit') && !q('.g-lohi .g-avg .g-vs'), 'Lägst/Snitt/Högst: tal, % bara på lägst och högst');
  T.ok(!q('.g-tm'), 'inga Imorgon-rader');
  T.eq(qa('.g-lohi .g-stat').map((x) => x.querySelector('.g-stat-l').textContent.split(' ')[0]), ['Lägst', 'Dagens', 'Högst'], 'Lägst, Snitt och Högst under grafen');
});
T.test('remsa 24 h och raden om imorgon (före kl. 13: kommer ca kl. 13)', () => {
  T.ok(q('.sc.now') && qa('.sc').length >= 23 && qa('.sc').every((x) => /lvl-(low|norm|high|flat)/.test(x.className)), 'idag, ett dygn');
  T.ok(q('[data-act="tday"][data-id="1"]').disabled, 'ingen pil framåt från idag');
  T.ok(q('.tm-wait') && /priser kommer ca 14/.test(q('.tm-wait').textContent) && !q('.tm-card:not(.tm-wait)'), 'före kl. 13: Imorgon säger när priserna kommer');
});
T.test('Dag: bakåt till igår och tidigare, rubriken tillbaka till idag', async () => {
  q('[data-act="tday"][data-id="-1"]').click(); await T.wait(300);
  T.ok(/^Igår · /.test(q('.day-title').textContent), q('.day-title').textContent);
  q('[data-act="tday"][data-id="-1"]').click(); await T.wait(300);
  T.ok(!/Igår|Idag/.test(q('.day-title').textContent));
  await T.until(() => qa('.sc').length >= 23, 'den dagens priser');
  q('.day-title').click(); await T.wait(300);
  T.ok(/^Idag · /.test(q('.day-title').textContent));
});
T.test('Alla zoner: fyra rutor, eget område markerat, ruta → zonens dygn, Gör till mitt område', async () => {
  await tab('zones');
  await T.until(() => qa('.zone-tile .zt-now').filter((x) => x.textContent !== '–').length === 4, 'alla zoner hämtade');
  T.eq(qa('.zone-tile').map((x) => x.dataset.id), ['SE1', 'SE2', 'SE3', 'SE4']);
  T.eq(q('.zone-tile.me').dataset.id, 'SE3');
  T.eq(qa('.chart .zline').length, 4, 'linjediagram');
  q('.zone-tile[data-id="SE4"]').click(); await T.wait();
  T.ok(/SE4/.test(q('.add-title').textContent) && q('.graph-card .g-strip'), 'zonens dygn som Dag');
  await back();
  T.ok(q('.zone-grid'), 'Bakåt stänger');
  q('.zone-tile[data-id="SE1"]').click(); await T.wait();
  [...qa('button')].find((b) => b.textContent === 'Gör till mitt område').click(); await T.wait(300);
  T.eq(stored().zone, 'SE1'); T.eq(q('.zone-tile.me').dataset.id, 'SE1');
  q('.zone-tile[data-id="SE3"]').click(); await T.wait();
  [...qa('button')].find((b) => b.textContent === 'Gör till mitt område').click(); await T.wait(300);
  T.eq(stored().zone, 'SE3');
  await tab('today');
});
T.test('Debitering: timpris ger hela timmar, fast pris ger raden om att inte spara', async () => {
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  change(q('select[data-act="billing"]'), 'hour'); await T.wait();
  T.eq(stored().billing, 'hour');
  await tab('today');
  T.ok(/^Timpris ?\d\d:00–\d\d:00/.test(q('.g-head-now').textContent), q('.g-head-now').textContent);
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  change(q('select[data-act="billing"]'), 'fixed'); await T.wait();
  await tab('today');
  T.ok(/^Timpris ?\d\d:00–\d\d:00/.test(q('.g-head-now').textContent), q('.g-head-now').textContent);
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  change(q('select[data-act="billing"]'), 'quarter'); await T.wait();
  await tab('today');
});
T.test('Månad: dagar färgade efter medel, tryck → dagsvy', async () => {
  await tab('month');
  await T.until(() => qa('.month-graph .sc.lvl-low, .month-graph .sc.lvl-high, .month-graph .sc.lvl-norm').length >= 15, 'månadens priser');
  T.ok(/Månadens snitt/.test(q('.month-graph').textContent) && q('.month-graph .g-lo .g-vs') && q('.month-graph .g-hi .g-vs') && !q('.month-graph .sc.lvl-mid'), 'två färger, Lägst · Månadens snitt · Högst med %');
  (q('.month-graph .sc.lvl-high') || q('.month-graph .sc.lvl-norm')).click(); await T.wait(300);
  T.ok(q('.add-title'));
  await back();
  T.ok(q('.month-graph'));
});
T.test('Program: lägg till, ändra, ta bort med Ångra', async () => {
  await tab('settings');
  q('details[data-sec="g-prog"]').open = true; await T.wait();
  q('[data-act="padd"]').click(); await T.wait();
  change(q('#pe-name'), 'Torktumlare'); await T.wait();
  change(q('select[data-act="pmin"]'), '90'); await T.wait();
  change(q('select[data-act="pfrom"]'), '22:00'); change(q('select[data-act="pto"]'), '01:00'); await T.wait();
  const p = stored().programs.at(-1);
  T.eq([p.name, p.minutes, p.from, p.to], ['Torktumlare', 90, '22:00', '01:00']);
  T.ok(/över midnatt/.test(q('#app').textContent));
  q('[data-act="pdel"]').click(); await T.wait(300);
  T.eq(stored().programs.length, 2);
  q('#snack-action').click(); await T.wait();
  T.eq(stored().programs.length, 3, 'Ångra');
});
T.test('Elområde via postnummer: förslag, Ja sparar bara zonen', async () => {
  await tab('settings');
  q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  // 2026-12-08: uppslag medan man skriver; förslaget markeras bland områdesknapparna.
  const pc = q('.pc-in'); pc.value = '853 50'; pc.dispatchEvent(new Event('input', { bubbles: true })); await T.wait();
  T.ok(/Troligen SE2/.test(q('.pc-out').textContent), q('.pc-out').textContent);
  T.ok(q('.zone-btn.hint[data-z="SE2"]'), 'förslaget markerat');
  q('.zone-btn.hint').click(); await T.wait(300);
  T.eq(stored().zone, 'SE2');
  T.ok(!Object.keys(localStorage).filter((k) => !k.startsWith('pb.prices.')).some((k) => /853 ?50/.test(localStorage.getItem(k))), 'postnumret sparas inte');
  q('.zone-btn[data-z="SE3"]').click(); await T.wait(200);
  T.eq(stored().zone, 'SE3');
});
T.test('Totalpris: påslag, elskatt och moms', async () => {
  await tab('settings'); q('details[data-sec="g-price"]').open = true; await T.wait();
  change(q('select[data-act="mode"]'), 'total'); await T.wait();
  T.eq(stored().mode, 'total'); T.ok(q('input[data-act="tax"]'));
  await tab('today');
  T.ok(/skatt och påslag/.test(q('.g-unit').textContent), q('.g-unit').textContent);
});
T.test('Radera all data: alla pb.-nycklar bort, välkomstrutan visas', async () => {
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="data"]').open = true; await T.wait();
  q('details[data-sec="data-more"]').open = true; await T.wait();
  q('[data-act="wipe"]').click(); await T.wait();
  q('#cd-ok').click(); await T.wait(300);
  T.eq(Object.keys(localStorage).filter((k) => k.startsWith('pb.') && k !== 'pb.pwd'), []);
  T.ok(q('dialog.welcome[open]'), 'välkomstrutan');
  T.ok(/Steg 1 av 2/.test(q('.welcome').textContent));
  q('.welcome .zone-btn').click(); await T.wait();
  T.ok(/Steg 2 av 2/.test(q('.welcome').textContent) && !q('.welcome input[name="bill"]:checked') && [...qa('.welcome button')].find((b) => b.textContent === 'Klar').disabled, 'debitering: inget förval, Klar avstängd');
  q('.welcome input[value="quarter"]').click(); await T.wait();
  [...qa('.welcome button')].find((b) => b.textContent === 'Klar').click(); await T.wait(300);
  T.eq([stored().zone, stored().billing], ['SE1', 'quarter']);
  T.ok(!q('dialog.welcome[open]'));
});

T.test('fliken Dag går tillbaka till idag, Månad till denna månad', async () => {
  const q = (s) => document.querySelector(s);
  q('.tabbar [data-view="today"]').click(); await T.wait(200);
  q('[data-act="tday"][data-id="-1"]').click(); await T.wait(200);
  T.ok(!/^Idag/.test(q('.day-title').textContent), 'en annan dag');
  q('.tabbar [data-view="today"]').click(); await T.wait(200);
  T.ok(/^Idag/.test(q('.day-title').textContent), 'tillbaka till idag');
  q('.tabbar [data-view="month"]').click(); await T.wait(200);
  const t0 = document.querySelector('main').textContent;
  q('[data-act="month"][data-id="-1"]').click(); await T.wait(200);
  T.ok(document.querySelector('main').textContent !== t0, 'förra månaden');
  q('.tabbar [data-view="month"]').click(); await T.wait(200);
  T.eq(document.querySelector('main').textContent, t0, 'tillbaka till denna månad');
});

T.test('källhänvisning med länk under Inst.', async () => {
  document.querySelector('.tabbar [data-view="settings"]').click(); await T.wait(200);
  const a = document.querySelector('.source a');
  T.ok(a && a.href.startsWith('https://www.elprisetjustnu.se'), 'länk till Elpriset just nu');
  document.querySelector('.tabbar [data-view="today"]').click(); await T.wait(200);
});
T.test('Månad → År: en stapel per månad, tryck → månaden; förbrukning ger kostnad (2026-12-08)', async () => {
  await tab('month');
  q('[data-act="mview"]').click(); await T.wait(300);
  await T.until(() => qa('.y-strip .sc').length === 12, 'tolv månader');
  T.ok(q('.y-strip .sc[data-act="ymonth"]'), 'månader med priser är tryckbara');
  qa('.y-strip .sc[data-act="ymonth"]').pop().click(); await T.wait(300);
  T.ok(q('.m-strip'), 'tillbaka i Månad');
  await tab('settings'); change(q('input[data-act="kwh"]'), '1500'); await T.wait();
  T.eq(stored().kwh, 1500);
  await tab('month'); await T.wait(300);
  await T.until(() => q('.cost-row'), 'kostnadsrad i Månad');
  T.ok(/Med 1500 kWh: ca [\d\s ]+ kr/.test(q('.cost-row').textContent), q('.cost-row').textContent);
  await tab('settings'); change(q('input[data-act="kwh"]'), ''); await T.wait();
  T.eq(stored().kwh, undefined);
  await tab('today');
});

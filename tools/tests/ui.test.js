// UI-flöden (T-API) i single-HTML-bygget med tools/tests/ui-seed.json. "Idag" = today.txt kl. 10:00, priserna från ui-before.js (fejkat, inget nät).
// Kör: node ../FlyingGooner/template/tools/ui-run.js $PWD power-buddy.html
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const stored = () => JSON.parse(localStorage.getItem('pb.settings'));
const tab = async (v) => { q(`.tabbar [data-view="${v}"]`).click(); await T.wait(150); };
const change = (e, v) => { if (e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
const back = async () => { history.back(); await T.real(200); };

T.test('startar i Idag: en rad per program i planen, priset nu, diagram', async () => {
  await T.until(() => qa('.strip .sc').length >= 2, 'priserna hämtade');
  T.ok(/^v\d+\.\d+\.\d+$/.test(q('#version').textContent), 'version');
  const common = q('.plan[data-common]'), rows = qa('[data-plan]').map((x) => x.dataset.plan);
  if (common) T.ok(/^\d\d:(00|15|30|45)$/.test(common.dataset.common) && /Billigast|Nu/.test(common.textContent) && !rows.length, 'gemensam tid: bara perioden, inga programrader');
  else T.ok(rows.length === 2 && rows.every((r) => /^(Hushållsel|Ladda bil) (nu|(imorgon )?fr\. \d\d:(00|15|30|45))$/.test(r)), rows.join(' | '));
  T.ok((q('.now-p') && /öre\/kWh/.test(q('.now-line-txt').textContent)) || (q('.tl3') && /öre\/kWh/.test(q('.tl-top').textContent)), 'priset nu');
  T.ok(!q('.source'), 'ingen källhänvisning på Dag (den står under Inst.)');
  T.ok(self.__fetchLog.every((u) => /^data\/prices\/SE[1-4]\/\d{4}-\d\d\.json$/.test(u)), 'bara egna prisfiler: ' + self.__fetchLog.join(','));
});
T.test('planen före kl. 13: nattens priser saknas → prel.', () => {
  T.ok(qa('.plan .prel').length >= 1 || /prel\./.test(q('.plan').textContent));
});
T.test('tryck på en rad → detaljer, Bakåt stänger', async () => {
  const row = q('[data-act="prog"][data-id="bil"]');
  if (row) { row.click(); await T.wait();
    T.ok(/Snitt/.test(q('#app').textContent) && /Sparar|Mot att starta nu|nu/.test(q('#app').textContent));
    await back(); }
  T.ok(q('.plan'), 'tillbaka i planen');
});
T.test('remsa 24 h och raden om imorgon (före kl. 13: kommer ca kl. 13)', () => {
  T.ok(q('.sc.now') && qa('.sc').length >= 23 && qa('.sc').every((x) => /lvl-(low|mid|high)/.test(x.className)), 'idag, ett dygn');
  T.ok(q('[data-act="tday"][data-id="1"]').disabled, 'ingen pil till imorgon före kl. 13');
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
  T.ok(/SE4/.test(q('.add-title').textContent) && q('.chart'));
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
  const c = q('.plan[data-common]');
  T.ok(c ? /:00$/.test(c.dataset.common) : qa('[data-plan]').every((x) => /(nu|:00)$/.test(x.dataset.plan)), c ? c.dataset.common : qa('[data-plan]').map((x) => x.dataset.plan).join(' | '));
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  change(q('select[data-act="billing"]'), 'fixed'); await T.wait();
  await tab('today');
  T.ok(/sparar du inte på att flytta/.test(q('.plan').textContent));
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="zone"]').open = true; await T.wait();
  change(q('select[data-act="billing"]'), 'quarter'); await T.wait();
  await tab('today');
});
T.test('Månad: dagar färgade efter medel, tryck → dagsvy', async () => {
  await tab('month');
  await T.until(() => qa('.cal-cell.lvl-low, .cal-cell.lvl-mid, .cal-cell.lvl-high').length >= 15, 'månadens priser');
  T.ok(/Månadens medel/.test(q('.sum').textContent));
  q('.cal-cell.lvl-high').click(); await T.wait(300);
  T.ok(q('.add-title'));
  await back();
  T.ok(q('.cal-grid'));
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
  q('.pc-in').value = '853 50'; q('.zone-pick .weigh-save').click(); await T.wait();
  T.ok(/troligen i SE2/.test(q('.pc-out').textContent));
  [...qa('.pc-out button')].find((b) => b.textContent === 'Ja').click(); await T.wait(300);
  T.eq(stored().zone, 'SE2');
  T.ok(!Object.keys(localStorage).filter((k) => !k.startsWith('pb.prices.')).some((k) => /853/.test(localStorage.getItem(k))), 'postnumret sparas inte');
  q('.zone-btn:nth-child(3)').click(); await T.wait(200);
  T.eq(stored().zone, 'SE3');
});
T.test('Totalpris: påslag, elskatt och moms', async () => {
  await tab('settings'); q('details[data-sec="g-price"]').open = true; await T.wait();
  change(q('select[data-act="mode"]'), 'total'); await T.wait();
  T.eq(stored().mode, 'total'); T.ok(q('input[data-act="tax"]'));
  await tab('today');
  T.ok(/skatt och påslag/.test((q('.now-line-txt') || q('.tl-top')).textContent));
});
T.test('Radera all data: alla pb.-nycklar bort, välkomstrutan visas', async () => {
  await tab('settings'); q('details[data-sec="g-app"]').open = true; q('details[data-sec="data"]').open = true; await T.wait();
  q('details[data-sec="data-more"]').open = true; await T.wait();
  q('[data-act="wipe"]').click(); await T.wait();
  q('#cd-ok').click(); await T.wait(300);
  T.eq(Object.keys(localStorage).filter((k) => k.startsWith('pb.') && k !== 'pb.pwd'), []);
  T.ok(q('dialog.welcome[open]'), 'välkomstrutan');
  q('.welcome .seg[lang="sv"]').click(); await T.wait();
  T.ok(/Steg 2 av 3/.test(q('.welcome').textContent));
  q('.welcome .zone-btn').click(); await T.wait();
  T.ok(/Steg 3 av 3/.test(q('.welcome').textContent) && !q('.welcome input[name="bill"]:checked') && [...qa('.welcome button')].find((b) => b.textContent === 'Klar').disabled, 'debitering: inget förval, Klar avstängd');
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

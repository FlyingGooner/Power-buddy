// backfill.mjs – hämtar historiken en gång (från 2022-11-01) med samma kontroller som fetch-prices.mjs. Körs av Action prices.yml
// (workflow_dispatch med backfill = true) eller för hand. Månad för månad; dagar som redan är kompletta hoppas över, så en ny körning fortsätter där den slutade.
// Vid fel: inget mer skrivs och kod 1 (Action committar då inget).
//   node tools/backfill.mjs [--from 2022-11-01] [--to ÅÅÅÅ-MM-DD] [--delay 250] [--out katalog]
process.env.TZ = 'Europe/Stockholm';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { run, DEFAULT_OUT } from './fetch-prices.mjs';
import { addDays, dateKey, validDate, FIRST_DAY, monthDays } from '../store.js';

export async function backfill({ from = FIRST_DAY, to = addDays(dateKey(new Date()), -1), out = DEFAULT_OUT, delay = 250, fetchFn, log = console.log, warn = console.warn } = {}) {
  if (!validDate(from) || !validDate(to) || from < FIRST_DAY || from > to) throw new Error(`Ogiltigt intervall: ${from} – ${to}`);
  let ym = from.slice(0, 7), total = 0;
  while (ym <= to.slice(0, 7)) {
    const days = monthDays(ym).days.filter((d) => d >= from && d <= to);
    const r = await run(days, { out, delay, fetchFn, log: () => {}, warn });
    total += r.fresh.length;
    log(`${ym}: ${r.fresh.length} nya dagar`);
    const [y, m] = ym.split('-').map(Number);
    ym = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  }
  log(`Klart: ${total} nya dagar`);
  return total;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
  const opt = { out: arg('--out') ? resolve(arg('--out')) : DEFAULT_OUT };
  if (arg('--from')) opt.from = arg('--from');
  if (arg('--to')) opt.to = arg('--to');
  if (arg('--delay')) opt.delay = Math.max(100, Number(arg('--delay')) || 250);
  backfill(opt).catch((e) => { console.error('FEL:', e.message); process.exit(1); });
}

// Vy: Vecka – mån–sön, en stapel per dag (medelpris) med min–max som tunn linje. ‹ › och svep byter vecka. Tryck på en dag → dagsvy.
import { addDays, weekStart, weekNo, stats, pct, ZONE_NAMES } from '../store.js';
import { S, el, today, shortDate, ore } from '../ui.js';
import { daySlots, unit, source } from './today.js';
import { weekChart } from './chart.js';

const WD = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];
// Medel för en följd av dagar: medel av dagarnas medel (dagar utan priser hoppas över).
export function periodStats(keys, zone = S.st.zone) {
  const per = keys.map((k) => ({ k, s: stats(daySlots(k, zone).map((x) => x.p)) }));
  const have = per.filter((d) => d.s);
  return { per, mean: have.length ? Math.round(have.reduce((a, d) => a + d.s.mean, 0) / have.length) : null, n: have.length };
}
export const weekKeys = (mon) => Array.from({ length: 7 }, (_, i) => addDays(mon, i));
const diff = (a, b) => { const d = pct(a, b); return d == null ? '' : ` (${d > 0 ? '+' : ''}${d} %)`; };

export function viewWeek() {
  const mon = S.week || weekStart(today()), cur = weekStart(today()), keys = weekKeys(mon);
  const w = periodStats(keys), prev = periodStats(weekKeys(addDays(mon, -7)));
  const days = w.per.map((d, i) => ({ k: d.k, s: d.s, label: WD[i] }));
  const cmp = S.st.compare ? periodStats(keys, S.st.compare) : null;
  return [
    el('div', { class: 'cal-nav' },
      el('button', { class: 'icon sm', 'data-act': 'week', 'data-id': '-1', 'aria-label': 'Förra veckan', text: '‹' }),
      el('button', { class: 'cal-month link', 'data-act': 'week', 'data-id': '0', text: `Vecka ${weekNo(mon)}${mon !== cur ? ' ↺' : ''}` }),
      el('button', { class: 'icon sm', 'data-act': 'week', 'data-id': '1', 'aria-label': 'Nästa vecka', text: '›', disabled: mon >= cur }),
      el('span', { class: 'muted small cal-range', text: `${shortDate(keys[0])}–${shortDate(keys[6])}` })),
    el('section', { class: 'card day swipe' }, weekChart(days) || el('p', { class: 'muted', text: 'Inga priser för den här veckan' }),
      el('p', { class: 'muted small center', text: `Medelpris per dag, linjen = lägst–högst · ${unit()}` })),
    el('section', { class: 'card sum' },
      el('ul', { class: 'day-list' }, w.per.map((d, i) => el('li', {}, el('button', { class: 'day-row', 'data-act': 'day', 'data-k': d.k },
        el('span', { text: `${WD[i]} ${shortDate(d.k)}` }),
        el('span', { class: 'muted small', text: d.s ? `${ore(d.s.min)}–${ore(d.s.max)}` : '' }),
        el('b', { text: d.s ? ore(d.s.mean) : '–' }))))),
      el('dl', { class: 'read-meta' },
        el('dt', { text: 'Veckans medel' }), el('dd', { text: w.mean != null ? `${ore(w.mean)} ${unit()}` : '–' }),
        el('dt', { text: 'Förra veckan' }), el('dd', { text: prev.mean != null ? `${ore(prev.mean)}${w.mean != null ? diff(w.mean, prev.mean) : ''}` : '–' }),
        cmp && cmp.mean != null ? [el('dt', { text: `${S.st.compare} ${ZONE_NAMES[S.st.compare]}` }), el('dd', { text: `${ore(cmp.mean)}${w.mean != null ? diff(cmp.mean, w.mean) : ''}` })] : null)),
    source(),
  ];
}

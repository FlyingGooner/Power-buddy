// Vy: Månad – kalenderrutnät, varje dag färgad efter medelpriset (med siffran i liten text). ‹ › och svep byter månad.
import { monthDays, shiftMonth, level, pct, shown, stats } from '../store.js';
import { S, el, today, monthName, shortDate, ore, timeline } from '../ui.js';
import { unit, daySlots } from './today.js';

// Medel för en följd av dagar: medel av dagarnas medel (dagar utan priser hoppas över).
function periodStats(keys, zone = S.st.zone) {
  const per = keys.map((k) => ({ k, s: stats(daySlots(k, zone).map((x) => x.p)) }));
  const have = per.filter((d) => d.s);
  return { per, mean: have.length ? Math.round(have.reduce((a, d) => a + d.s.mean, 0) / have.length) : null, n: have.length };
}
const WD = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];
const diff = (a, b) => { const d = pct(a, b); return d == null ? '' : ` (${d > 0 ? '+' : ''}${d} %)`; };
export function viewMonth() {
  const ym = S.month || today().slice(0, 7), cur = today().slice(0, 7), { lead, days } = monthDays(ym);
  const m = periodStats(days), prev = periodStats(monthDays(shiftMonth(ym, -1)).days), yr = periodStats(monthDays(shiftMonth(ym, -12)).days);
  const have = m.per.filter((d) => d.s), lo = have.length ? have.reduce((a, d) => (d.s.mean < a.s.mean ? d : a)) : null, hi = have.length ? have.reduce((a, d) => (d.s.mean > a.s.mean ? d : a)) : null;
  return [
    el('div', { class: 'cal-nav' },
      el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '-1', 'aria-label': 'Förra månaden', text: '‹' }),
      el('button', { class: 'cal-month link', 'data-act': 'month', 'data-id': '0', text: monthName(ym) + (ym !== cur ? ' ↺' : '') }),
      el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '1', 'aria-label': 'Nästa månad', text: '›', disabled: ym >= cur })),
    el('section', { class: 'card swipe' },
      el('div', { class: 'cal-grid' }, WD.map((w) => el('span', { class: 'cal-wd', text: w })),
        Array.from({ length: lead }, () => el('span', { class: 'cal-cell empty' })),
        m.per.map((d) => el('button', { class: `cal-cell${d.s ? ' lvl-' + level(d.s.mean, m.mean) : ' none'}${d.k === today() ? ' today' : ''}`, 'data-act': 'day', 'data-k': d.k, 'aria-label': `${shortDate(d.k)}${d.s ? ', medel ' + ore(d.s.mean) : ''}` },
          el('span', { class: 'cal-n', text: String(Number(d.k.slice(8))) }), el('span', { class: 'cal-p', text: d.s ? ore(d.s.mean) : '' })))),
      el('p', { class: 'muted small center legend' }, el('span', { class: 'lg lvl-low', text: '▼ lägre' }), el('span', { class: 'lg lvl-mid', text: '● normalt' }), el('span', { class: 'lg lvl-high', text: '▲ högre' }))),
    el('section', { class: 'card sum' },
      el('div', { class: 'stats' },
        el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: lo ? ore(lo.s.mean) : '–' }), el('span', { text: lo ? `Lägst ${shortDate(lo.k)}` : 'Lägst' })),
        el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: m.mean != null ? ore(m.mean) : '–' }), el('span', { text: 'Månadens medel' })),
        el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: hi ? ore(hi.s.mean) : '–' }), el('span', { text: hi ? `Högst ${shortDate(hi.k)}` : 'Högst' }))),
      el('p', { class: 'muted small center', text: unit() }),
      el('dl', { class: 'read-meta cmp' },
        el('dt', { text: 'Förra månaden' }), el('dd', { text: prev.mean != null ? `${ore(prev.mean)}${m.mean != null ? diff(m.mean, prev.mean) : ''}` : '–' }),
        el('dt', { text: 'Samma månad i fjol' }), el('dd', { text: yr.mean != null ? `${ore(yr.mean)}${m.mean != null ? diff(m.mean, yr.mean) : ''}` : '–' }))),
  ];
}


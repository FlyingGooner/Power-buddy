// Vy: Månad – kalenderrutnät, varje dag färgad efter medelpriset (med siffran i liten text). ‹ › och svep byter månad.
import { monthDays, shiftMonth, level, pct, ZONE_NAMES } from '../store.js';
import { S, el, today, monthName, shortDate, ore } from '../ui.js';
import { unit, source } from './today.js';
import { periodStats } from './week.js';

const WD = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];
const diff = (a, b) => { const d = pct(a, b); return d == null ? '' : ` (${d > 0 ? '+' : ''}${d} %)`; };
export function viewMonth() {
  const ym = S.month || today().slice(0, 7), cur = today().slice(0, 7), { lead, days } = monthDays(ym);
  const m = periodStats(days), prev = periodStats(monthDays(shiftMonth(ym, -1)).days), yr = periodStats(monthDays(shiftMonth(ym, -12)).days);
  const have = m.per.filter((d) => d.s), lo = have.length ? have.reduce((a, d) => (d.s.mean < a.s.mean ? d : a)) : null, hi = have.length ? have.reduce((a, d) => (d.s.mean > a.s.mean ? d : a)) : null;
  const cmp = S.st.compare ? periodStats(days, S.st.compare) : null;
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
      el('p', { class: 'muted small center legend' }, el('span', { class: 'lg lvl-low', text: '▼ billig' }), el('span', { class: 'lg lvl-mid', text: '● medel' }), el('span', { class: 'lg lvl-high', text: '▲ dyr' }))),
    el('section', { class: 'card sum' }, el('dl', { class: 'read-meta' },
      el('dt', { text: 'Månadens medel' }), el('dd', { text: m.mean != null ? `${ore(m.mean)} ${unit()}` : '–' }),
      lo ? [el('dt', { text: 'Lägsta dag' }), el('dd', { text: `${shortDate(lo.k)}: ${ore(lo.s.mean)}` })] : null,
      hi ? [el('dt', { text: 'Högsta dag' }), el('dd', { text: `${shortDate(hi.k)}: ${ore(hi.s.mean)}` })] : null,
      el('dt', { text: 'Förra månaden' }), el('dd', { text: prev.mean != null ? `${ore(prev.mean)}${m.mean != null ? diff(m.mean, prev.mean) : ''}` : '–' }),
      el('dt', { text: 'Samma månad i fjol' }), el('dd', { text: yr.mean != null ? `${ore(yr.mean)}${m.mean != null ? diff(m.mean, yr.mean) : ''}` : '–' }),
      cmp && cmp.mean != null ? [el('dt', { text: `${S.st.compare} ${ZONE_NAMES[S.st.compare]}` }), el('dd', { text: `${ore(cmp.mean)}${m.mean != null ? diff(cmp.mean, m.mean) : ''}` })] : null)),
    source(),
  ];
}

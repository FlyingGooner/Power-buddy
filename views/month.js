// Vy: Månad – kalenderrutnät, varje dag grön under månadens snitt och röd över (2026-11-29, som Dag) (med siffran i liten text). ‹ › och svep byter månad.
import { bandLevel, monthDays, shiftMonth, level, pct, shown, stats, parseKey } from '../store.js';
import { S, el, today, monthName, shortDate, ore, timeline } from '../ui.js';
import { unit, daySlots, legend, lyRow, lastYear } from './today.js';
import { BAND } from '../store.js';

// Medel för en följd av dagar: medel av dagarnas medel (dagar utan priser hoppas över).
function periodStats(keys, zone = S.st.zone) {
  const per = keys.map((k) => ({ k, s: stats(daySlots(k, zone).map((x) => x.p)) }));
  const have = per.filter((d) => d.s);
  return { per, mean: have.length ? Math.round(have.reduce((a, d) => a + d.s.mean, 0) / have.length) : null, n: have.length };
}
const WD = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];
// Jämförelse (2026-11-29): "Mot oktober" / "Mot november 2025", värdet och ▲/▼ % som etikett (som Lägst/Högst).
const monName = (ym, year = false) => parseKey(ym + '-01').toLocaleDateString(self.I18N?.locale?.() || 'sv-SE', year ? { month: 'long', year: 'numeric' } : { month: 'long' });
const cmpDd = (other, cur) => {
  if (other == null) return el('dd', { text: '–' });
  const d = cur != null ? pct(cur, other) : null;
  return el('dd', { class: 'cmp-dd' }, el('span', { text: ore(other) }),
    d ? el('span', { class: 'g-vs ' + (d > 0 ? 'g-vs-up' : 'g-vs-down'), text: d > 0 ? `▲ ${d} %` : `▼ ${-d} %` }) : null);
};
const mStat = (cls, d, lbl, mean = null) => {
  const p = d ? d.s.mean : null, pc = p != null && mean ? Math.round((p / mean - 1) * 100) : 0;
  return el('div', { class: 'g-stat ' + cls }, el('span', { class: 'g-stat-l', text: lbl }), el('b', { text: p != null ? ore(p) : '–' }),
    mean && pc ? el('span', { class: 'g-vs ' + (pc > 0 ? 'g-vs-up' : 'g-vs-down'), text: pc > 0 ? `▲ ${pc} %` : `▼ ${-pc} %` }) : null);
};
// Månadens snitt mot samma dagar förra året (bara dagar med priser i båda), t.ex. 1–2 december mot 1–2 december 2025.
function lyMonth(m) {
  const pairs = m.per.filter((d) => d.s).map((d) => [d.s.mean, stats(daySlots(lastYear(d.k)).map((x) => x.p))]).filter(([, s]) => s);
  if (!pairs.length) return null;
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  return lyRow(`Mot samma dagar ${lastYear(m.per[0].k).slice(0, 4)}`, avg(pairs.map((p) => p[0])), avg(pairs.map((p) => p[1].mean)));
}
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
        m.per.map((d) => el('button', { class: `cal-cell${d.s ? ' lvl-' + ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(d.s.mean, m.mean)] : ' none'}${d.k === today() ? ' today' : ''}`, 'data-act': 'day', 'data-k': d.k, 'aria-label': `${shortDate(d.k)}${d.s ? ', medel ' + ore(d.s.mean) : ''}` },
          el('span', { class: 'cal-n', text: String(Number(d.k.slice(8))) }), el('span', { class: 'cal-p', text: d.s ? ore(d.s.mean) : '' })))),
      lyMonth(m),   // 2026-12-02: som raden under Dags grafer – samma dagar förra året
      el('div', { class: 'm-legend' }, el('p', { class: 'zl-what', text: 'Färg = dagens snitt mot månadens snitt' }), legend(BAND))),   // som Dag och Sverige (2026-11-30)
    el('section', { class: 'card sum' },
      // Som Dag (2026-11-29): Lägst · Månadens snitt · Högst, färgade, med % mot snittet under lägst och högst.
      el('div', { class: 'g-lohi g-3' }, mStat('g-lo', lo, lo ? `Lägst ${shortDate(lo.k)}` : 'Lägst', m.mean), mStat('g-avg', m.mean != null ? { s: { mean: m.mean } } : null, 'Månadens snitt'), mStat('g-hi', hi, hi ? `Högst ${shortDate(hi.k)}` : 'Högst', m.mean)),
      el('p', { class: 'muted small center', text: unit() }),
      el('dl', { class: 'read-meta cmp' },
        el('dt', { text: `Mot ${monName(shiftMonth(ym, -1))}` }), cmpDd(prev.mean, m.mean),
        el('dt', { text: `Mot ${monName(shiftMonth(ym, -12), true)}` }), cmpDd(yr.mean, m.mean))),
  ];
}


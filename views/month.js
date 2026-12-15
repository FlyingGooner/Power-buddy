// Vy: Månad – kalenderrutnät, varje dag grön under månadens snitt och röd över (2026-11-29, som Dag) (med siffran i liten text). ‹ › och svep byter månad.
import { bandLevel, monthDays, shiftMonth, level, pct, shown, stats, parseKey, monthCost, addDays } from '../store.js';
import { S, el, today, monthName, shortDate, ore, timeline } from '../ui.js';
import { unit, daySlots, legend, lyRow, lastYear } from './today.js';
import { BAND } from '../store.js';

// Sista dagen med kända priser: i morgon om dess priser finns, annars idag.
const tomorrow = () => addDays(today(), 1);
export const lastKey = (zone = S.st.zone) => (daySlots(tomorrow(), zone).length ? tomorrow() : today());
// Medel för en följd av dagar: medel av dagarnas medel (dagar utan priser hoppas över).
function periodStats(keys, zone = S.st.zone) {
  // Till och med i morgon när morgondagens priser har kommit (2026-12-14; förut bara till och med idag, 2026-12-05).
  const last = lastKey(zone);
  const per = keys.map((k) => ({ k, s: k <= last ? stats(daySlots(k, zone).map((x) => x.p)) : null }));
  const have = per.filter((d) => d.s);
  return { per, mean: have.length ? Math.round(have.reduce((a, d) => a + d.s.mean, 0) / have.length) : null, n: have.length };
}
// Jämförelse (2026-11-29): "Mot oktober" / "Mot november 2025", värdet och ▲/▼ % som etikett (som Lägst/Högst).
const mStat = (cls, d, lbl, mean = null) => {
  const p = d ? d.s.mean : null, pc = p != null && mean ? Math.round((p / mean - 1) * 100) : 0;
  return el('div', { class: 'g-stat ' + cls }, el('span', { class: 'g-stat-l', text: lbl }), el('b', { text: p != null ? ore(p) : '–' }),
    mean && pc ? el('span', { class: 'g-vs ' + (pc > 0 ? 'g-vs-up' : 'g-vs-down'), text: pc > 0 ? `▲ ${pc} %` : `▼ ${-pc} %` }) : null);
};
// Månadens snitt hittills mot samma dagar samma månad förra året (2026-12-02), t.ex. 1–3 december mot 1–3 december 2025.
function lyMonth(m) {
  const pairs = m.per.filter((d) => d.s).map((d) => [d.s.mean, stats(daySlots(lastYear(d.k)).map((x) => x.p))]).filter(([, s]) => s);
  if (!pairs.length) return null;
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  return lyRow(`Mot samma period ${lastYear(m.per[0].k).slice(0, 4)}`, avg(pairs.map((p) => p[0])), avg(pairs.map((p) => p[1].mean)));
}
// Mot förra månaden (2026-12-10): innevarande månad mot samma dagnummer förra månaden, annars hela förra månaden.
function lmMonth(m, ym) {
  const pym = shiftMonth(ym, -1), n = m.per.filter((d) => d.s).length, full = ym < today().slice(0, 7);
  const days = monthDays(pym).days.filter((k) => full || Number(k.slice(8)) <= Number(m.per.filter((d) => d.s).pop().k.slice(8)));
  const pm = periodStats(days);
  if (!n || pm.mean == null) return null;
  return lyRow(`Mot ${monthName(pym).replace(/\s+\d{4}$/, '')}`, m.mean, pm.mean);
}
// Månad som Dag (2026-12-02): ett kort med Lägst · Månadens snitt · Högst, en stapel per dag (färg mot månadens snitt) och raderna mot förra månaden och samma dagar förra året.
// Kostnad (2026-12-08): med förbrukning ifylld – förbrukningen × månadens snitt (med skatt och påslag om det är valt).
function costRow(mean) {
  const kr = monthCost(S.st.kwh, mean, S.st);
  if (kr == null) return null;
  return el('p', { class: 'cost-row' }, el('span', { text: `Med ${S.st.kwh} kWh: ` }), el('b', { text: `ca ${kr.toLocaleString('sv-SE')} kr` }),
    el('span', { class: 'muted small', text: S.st.mode === 'total' || S.st.billing === 'fixed' ? ' utan nätavgift' : ' bara elpriset, utan skatt och avgifter' }));
}
export function viewMonth() {
  const ym = S.month || today().slice(0, 7), cur = today().slice(0, 7), { days } = monthDays(ym);
  const m = periodStats(days);
  const have = m.per.filter((d) => d.s), lo = have.length ? have.reduce((a, d) => (d.s.mean < a.s.mean ? d : a)) : null, hi = have.length ? have.reduce((a, d) => (d.s.mean > a.s.mean ? d : a)) : null;
  const nav = el('div', { class: 'cal-nav' },
    el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '-1', 'aria-label': 'Förra månaden', text: '‹' }),
    el('button', { class: 'cal-month link', 'data-act': 'month', 'data-id': '0', text: monthName(ym) + (ym !== cur ? ' ↺' : '') }),
    el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '1', 'aria-label': 'Nästa månad', text: '›', disabled: ym >= lastKey().slice(0, 7) }));   // nästa månad när morgondagens priser hör dit (2026-12-15)
  if (!have.length) return [nav, el('section', { class: 'card graph-card swipe' }, el('p', { class: 'muted', text: 'Inga priser för den här månaden' }))];
  const a = lo.s.mean, b = hi.s.mean;
  const tn = today().startsWith(ym) ? Number(today().slice(8)) : 99;   // dagens siffra; grannsiffrorna döljs så de inte krockar
  const cells = m.per.map((d) => {
    const n = Number(d.k.slice(8)), bar = el('span', { class: 'sc-bar' });
    if (d.s) bar.style.height = `${(b > a ? Math.min(100, Math.max(5, 15 + 85 * (d.s.mean - a) / (b - a))) : 60).toFixed(0)}%`;
    else bar.style.height = '0';
    return el('div', { class: `sc ${d.s ? 'lvl-' + ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(d.s.mean, m.mean)] : 'none'}${d.k === today() ? ' now' : ''}${d.k > today() && d.s ? ' tm' : ''}`, 'data-act': d.s ? 'day' : null, 'data-k': d.k, title: d.s ? `${d.k > today() ? 'I morgon · ' : ''}${shortDate(d.k)} · ${ore(d.s.mean)} öre/kWh` : shortDate(d.k) },
      bar, el('span', { class: 'sc-h', text: d.k === today() || ((n === 1 || n % 5 === 0) && Math.abs(n - tn) > 1) ? String(n) : '' }));
  });
  return [nav,
    el('section', { class: 'card graph-card swipe month-graph' },
      el('div', { class: 'g-lohi g-3' }, mStat('g-lo', lo, `Lägst ${shortDate(lo.k)}`, m.mean), mStat('g-avg', { s: { mean: m.mean } }, 'Månadens snitt'), mStat('g-hi', hi, `Högst ${shortDate(hi.k)}`, m.mean)),
      el('div', { class: 'strip g-strip m-strip', role: 'img', 'aria-label': have.map((d) => `${shortDate(d.k)} ${ore(d.s.mean)}`).join(', ') }, cells),
      lmMonth(m, ym), lyMonth(m), costRow(m.mean)),
    el('div', { class: 'g-foot' }, legend(BAND), el('p', { class: 'g-unit muted small', text: `${unit()} · stapel = dagens snitt` })),
  ];
}

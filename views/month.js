// Vy: Månad – kalenderrutnät, varje dag grön under månadens snitt och röd över (2026-11-29, som Dag) (med siffran i liten text). ‹ › och svep byter månad.
import { bandLevel, monthDays, shiftMonth, level, pct, shown, stats, parseKey, monthCost } from '../store.js';
import { S, el, today, monthName, shortDate, ore, timeline } from '../ui.js';
import { unit, daySlots, legend, lyRow, lastYear } from './today.js';
import { BAND } from '../store.js';

// Medel för en följd av dagar: medel av dagarnas medel (dagar utan priser hoppas över).
function periodStats(keys, zone = S.st.zone) {
  // Bara till och med idag (2026-12-05): morgondagens priser räknas inte in i månaden fast de finns.
  const per = keys.map((k) => ({ k, s: k <= today() ? stats(daySlots(k, zone).map((x) => x.p)) : null }));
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
// Månad som Dag (2026-12-02): ett kort med Lägst · Månadens snitt · Högst, en stapel per dag (färg mot månadens snitt) och raderna mot förra månaden och samma dagar förra året.
// Kostnad (2026-12-08): med förbrukning ifylld – förbrukningen × månadens snitt (med skatt och påslag om det är valt).
function costRow(mean) {
  const kr = monthCost(S.st.kwh, mean, S.st);
  if (kr == null) return null;
  return el('p', { class: 'cost-row' }, el('span', { text: `Med ${S.st.kwh} kWh: ` }), el('b', { text: `ca ${kr.toLocaleString('sv-SE')} kr` }),
    el('span', { class: 'muted small', text: S.st.mode === 'total' || S.st.billing === 'fixed' ? ' utan nätavgift' : ' bara elpriset, utan skatt och avgifter' }));
}
const modeBtn = () => el('button', { class: 'chip m-mode', 'data-act': 'mview', text: S.mview === 'year' ? 'Månad' : 'År' });
// År (2026-12-08): en stapel per månad (månadens snitt, färg mot årets snitt), tryck → månaden. Bara till och med idag.
function viewYear() {
  const cy = Number(today().slice(0, 4)), y = S.year || cy, cur = today().slice(0, 7);
  const ms = Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).map((ym) => ({ ym, s: ym <= cur ? periodStats(monthDays(ym).days) : { mean: null, n: 0 } }));
  const have = ms.filter((m) => m.s.mean != null);
  const nav = el('div', { class: 'cal-nav' },
    el('button', { class: 'icon sm', 'data-act': 'year', 'data-id': '-1', 'aria-label': 'Förra året', text: '‹' }),
    el('button', { class: 'cal-month link', 'data-act': 'year', 'data-id': '0', text: String(y) + (y !== cy ? ' ↺' : '') }),
    el('button', { class: 'icon sm', 'data-act': 'year', 'data-id': '1', 'aria-label': 'Nästa år', text: '›', disabled: y >= cy }), modeBtn());
  if (!have.length) return [nav, el('section', { class: 'card graph-card' }, el('p', { class: 'muted', text: 'Inga priser för det här året' }))];
  const mean = Math.round(have.reduce((a, m) => a + m.s.mean, 0) / have.length);
  const lo = have.reduce((a, m) => (m.s.mean < a.s.mean ? m : a)), hi = have.reduce((a, m) => (m.s.mean > a.s.mean ? m : a)), a = lo.s.mean, b = hi.s.mean;
  const MN = (ym) => monthName(ym).split(' ')[0];
  const cells = ms.map((m) => {
    const bar = el('span', { class: 'sc-bar' });
    bar.style.height = m.s.mean != null ? `${(b > a ? Math.min(100, Math.max(5, 15 + 85 * (m.s.mean - a) / (b - a))) : 60).toFixed(0)}%` : '0';
    return el('div', { class: `sc ${m.s.mean != null ? 'lvl-' + ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(m.s.mean, mean)] : 'none'}${m.ym === cur ? ' now' : ''}`,
      'data-act': m.s.mean != null ? 'ymonth' : null, 'data-id': m.ym, title: m.s.mean != null ? `${MN(m.ym)} · ${ore(m.s.mean)}` : MN(m.ym) },
      bar, el('span', { class: 'sc-h', text: MN(m.ym).slice(0, 1).toUpperCase() }));
  });
  const yStat = (cls, m, lbl) => el('div', { class: 'g-stat ' + cls }, el('span', { class: 'g-stat-l', text: lbl }), el('b', { text: ore(m) }));
  const costs = S.st.kwh ? have.map((m) => monthCost(S.st.kwh, m.s.mean, S.st)) : [];
  return [nav,
    el('section', { class: 'card graph-card y-graph' },
      el('div', { class: 'g-lohi g-3' }, yStat('g-lo', a, `Lägst ${MN(lo.ym)}`), yStat('g-avg', mean, 'Årets snitt'), yStat('g-hi', b, `Högst ${MN(hi.ym)}`)),
      el('div', { class: 'strip g-strip y-strip', role: 'img', 'aria-label': have.map((m) => `${MN(m.ym)} ${ore(m.s.mean)}`).join(', ') }, cells),
      costs.length ? el('p', { class: 'cost-row' }, el('span', { text: `Med ${S.st.kwh} kWh/mån: ` }), el('b', { text: `ca ${costs.reduce((x, c) => x + c, 0).toLocaleString('sv-SE')} kr` }),
        el('span', { class: 'muted small', text: ` för ${costs.length} ${costs.length === 1 ? 'månad' : 'månader'}` })) : null),
    el('div', { class: 'g-foot' }, legend(BAND), el('p', { class: 'g-unit muted small', text: `${unit()} · stapel = månadens snitt, tryck för månaden` })),
  ];
}
export function viewMonth() {
  if (S.mview === 'year') return viewYear();
  const ym = S.month || today().slice(0, 7), cur = today().slice(0, 7), { days } = monthDays(ym);
  const m = periodStats(days);
  const have = m.per.filter((d) => d.s), lo = have.length ? have.reduce((a, d) => (d.s.mean < a.s.mean ? d : a)) : null, hi = have.length ? have.reduce((a, d) => (d.s.mean > a.s.mean ? d : a)) : null;
  const nav = el('div', { class: 'cal-nav' },
    el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '-1', 'aria-label': 'Förra månaden', text: '‹' }),
    el('button', { class: 'cal-month link', 'data-act': 'month', 'data-id': '0', text: monthName(ym) + (ym !== cur ? ' ↺' : '') }),
    el('button', { class: 'icon sm', 'data-act': 'month', 'data-id': '1', 'aria-label': 'Nästa månad', text: '›', disabled: ym >= cur }), modeBtn());
  if (!have.length) return [nav, el('section', { class: 'card graph-card swipe' }, el('p', { class: 'muted', text: 'Inga priser för den här månaden' }))];
  const a = lo.s.mean, b = hi.s.mean;
  const tn = today().startsWith(ym) ? Number(today().slice(8)) : 99;   // dagens siffra; grannsiffrorna döljs så de inte krockar
  const cells = m.per.map((d) => {
    const n = Number(d.k.slice(8)), bar = el('span', { class: 'sc-bar' });
    if (d.s) bar.style.height = `${(b > a ? Math.min(100, Math.max(5, 15 + 85 * (d.s.mean - a) / (b - a))) : 60).toFixed(0)}%`;
    else bar.style.height = '0';
    return el('div', { class: `sc ${d.s ? 'lvl-' + ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(d.s.mean, m.mean)] : 'none'}${d.k === today() ? ' now' : ''}`, 'data-act': d.s ? 'day' : null, 'data-k': d.k, title: d.s ? `${shortDate(d.k)} · ${ore(d.s.mean)} öre/kWh` : shortDate(d.k) },
      bar, el('span', { class: 'sc-h', text: d.k === today() || ((n === 1 || n % 5 === 0) && Math.abs(n - tn) > 1) ? String(n) : '' }));
  });
  return [nav,
    el('section', { class: 'card graph-card swipe month-graph' },
      el('div', { class: 'g-lohi g-3' }, mStat('g-lo', lo, `Lägst ${shortDate(lo.k)}`, m.mean), mStat('g-avg', { s: { mean: m.mean } }, 'Månadens snitt'), mStat('g-hi', hi, `Högst ${shortDate(hi.k)}`, m.mean)),
      el('div', { class: 'strip g-strip m-strip', role: 'img', 'aria-label': have.map((d) => `${shortDate(d.k)} ${ore(d.s.mean)}`).join(', ') }, cells),
      lyMonth(m), costRow(m.mean)),
    el('div', { class: 'g-foot' }, legend(BAND), el('p', { class: 'g-unit muted small', text: `${unit()} · stapel = dagens snitt` })),
  ];
}

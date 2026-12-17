// Vy: Idag (dashboard) – priset nu och dygnets diagram i mitt område, alla zoner (2×2-rutor + linjediagram).
// Lager: dagsvy (från Vecka/Månad), en stapel och en zons dygn (S.zone). Rendering: el()/svg(), aldrig HTML.
import { BAND, bandLevel, addDays, FIRST_DAY, shown, stats, level, cheapestRun, bySetting, dayPrices, hhmm, ZONE_NAMES, ZONES, lastUpdated, pct, dayStart } from '../store.js';
import { S, el, today, longDate, ore, dfmt } from '../ui.js';
import { dayChart, zonesChart } from './chart.js';

const LVL = { low: '▼ lägre', mid: '● normalt', norm: '● normalt', high: '▲ högre', flat: '● jämnt' };   // jämfört med dygnets snitt (2026-11-28: inte billigt/dyrt)
// 2026-12-07: avstängt (FLAT = 0) – användaren vill alltid ha färger. Tidigare: Jämnt pris när skillnaden mellan dygnets lägsta och högsta timme under 10 öre/kWh – då spelar det ingen roll när man startar.
const FLAT = 0, FLAT_TXT = 'Jämnt pris hela dagen – det spelar ingen roll när du startar.';
const hourly = (sl) => { const H = 3600000, by = new Map(); for (const x of sl) { const h = Math.floor(x.t / H) * H; const a = by.get(h) || [0, 0]; a[0] += x.p; a[1]++; by.set(h, a); } return [...by].map(([, [s2, n]]) => s2 / n); };
const isFlat = (sl) => { const h = hourly(sl); return h.length > 0 && Math.max(...h) - Math.min(...h) < FLAT; };
export const unit = () => (S.st.mode === 'total' ? 'öre/kWh, med skatt och påslag' : 'öre/kWh, utan skatt och avgifter');
// Visade perioder för en dag (spot eller totalpris, kvart eller timme).
export function daySlots(k, zone = S.st.zone) {
  const a = dayPrices(zone, k);
  return a ? bySetting(k, a, S.st.res).map((s) => ({ ...s, p: shown(s.p, S.st) })) : [];
}
export const lastYear = (k) => { const y = `${+k.slice(0, 4) - 1}${k.slice(4)}`; return y.endsWith('-02-29') ? y.slice(0, 8) + '28' : y; };   // 29 feb → 28 feb
let dayK = null;   // dagen som visas i Dag (null = idag)

function curOf(sl, now) { return sl.find((x) => now >= x.t && now < x.t + x.min * 60000); }
function zoneTiles(now) {
  const k = today();
  return el('section', { class: 'zones' },
    el('div', { class: 'zone-grid' }, ZONES.map((z) => {
      // Samma marginal och färger som Dag (2026-11-29).
      const sl = daySlots(k, z), s = stats(sl.map((x) => x.p)), c = curOf(sl, now), lv = c && s ? (isFlat(sl) ? 'flat' : ({ low: 'low', mid: 'norm', high: 'high' })[bandLevel(c.p, s.mean)]) : null, me = z === S.st.zone;
      return el('button', { class: `zone-tile zl-${z}${lv ? ' lvl-' + lv : ''}${me ? ' me' : ''}`, 'data-act': 'zone', 'data-id': z, 'aria-label': `${z} ${ZONE_NAMES[z]}${me ? ', mitt område' : ''}${lv ? ', ' + LVL[lv] : ''}` },
        el('span', { class: 'zt-head' }, el('b', { class: `zl zl-${z}`, text: z }), me ? el('span', { text: 'mitt' }) : null),
        el('span', { class: 'zt-now', text: c ? ore(c.p) : '–' }),
        // 2026-12-17: rutan är neutral (användaren ogillade den fyllda färgen) – nivån visas som färgad pil och % mot zonens snitt.
        lv ? el('span', { class: 'zt-lvl', 'data-no-tr': '', text: `${{ low: '▼', high: '▲' }[lv] || '●'} ${(p => (p > 0 ? '+' : p < 0 ? '−' : '±') + Math.abs(p))(pct(c.p, s.mean))} %` }) : el('span', { class: 'zt-lvl', text: 'Priser saknas' }),
        s ? el('span', { class: 'zt-sub', text: `Snitt ${ore(s.mean)} · ${ore(s.min)}–${ore(s.max)}` }) : null);
    })),
    el('div', { class: 'zone-legend' }, el('p', { class: 'zl-what', text: 'Pilen = priset nu mot zonens snitt' }), legend(BAND)),   // färgförklaringen direkt under rutorna
    zoneLines(k, now));
}
function zoneLines(k, now) {
  const series = ZONES.map((z) => ({ zone: z, slots: daySlots(k, z) })).filter((x) => x.slots.length);
  if (!series.length) return null;
  return el('div', { class: 'card day zone-lines' }, zonesChart(series, { t0: dayStart(k), t1: dayStart(addDays(k, 1)), now, me: S.st.zone }),
    // omg. 3 (2026-12-05): ingen förklaringsrad – zonnamnen står vid linjernas slut.
    el('p', { class: 'muted small center', text: `Dagens pris i alla zoner · ${unit()}` }));
}
// Priset nu som en egen ruta överst: stort tal, nivå som etikett, område.
function nowLine(now) {
  const k = today(), sl = daySlots(k), cur = sl.find((s) => now >= s.t && now < s.t + s.min * 60000);
  const chip = el('span', { class: 'zone-chip', text: S.st.zone, title: ZONE_NAMES[S.st.zone] });
  if (!cur) return el('section', { class: 'card now-card' }, el('div', { class: 'now-top' }, el('span', { class: 'now-lbl', text: 'Nu' }), chip), el('p', { class: 'now-line-txt muted', text: 'Priset nu saknas' }));
  const s = stats(sl.map((x) => x.p)), lv = isFlat(sl) ? 'flat' : level(cur.p, s.mean), end = cur.t + cur.min * 60000;
  return el('section', { class: `card now-card now-${lv}` },
    el('div', { class: 'now-top' }, el('span', { class: 'now-lbl', text: `Nu ${hhmm(cur.t)}–${hhmm(end)}` }), chip),
    el('p', { class: 'now-line-txt' },
      el('b', { class: 'now-p', text: ore(cur.p) }), el('span', { class: 'now-u', text: ` ${unit()} ` }),
      el('span', { class: `lvl-badge lvl-${lv}`, text: LVL[lv] })));
}
// Dygnets block: diagram, lägst/högst/medel och billigaste timmarna i följd. Används av Idag och dagsvyn.
export function dayBlock(k, now, zone = S.st.zone) {
  const sl = daySlots(k, zone), mine = zone === S.st.zone;
  if (!sl.length) {
    const tomorrow = k === addDays(today(), 1);
    return el('section', { class: 'card day-empty' }, el('p', { class: 'muted', text: tomorrow ? 'Kommer ca kl. 13' : 'Inga priser för den här dagen' }),
      tomorrow ? el('p', { class: 'muted small', text: 'Morgondagens priser publiceras efter middag och hämtas när du öppnar appen.' }) : null);
  }
  const s = stats(sl.map((x) => x.p)), run = cheapestRun(sl, S.st.run);
  const per = sl[0].min === 15 ? 'kvart' : 'timme';
  return el('section', { class: 'card day' },
    dayChart(sl, { k, now, act: mine ? 'bar' : null, band: run ? [run.from, run.to] : null, sel: S.bar?.k === k ? S.bar.i : null, label: `Pris per ${per}` }),
    el('div', { class: 'stats' },
      el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: ore(s.min) }), el('span', { text: `Lägst ${hhmm(sl[s.minI].t)}` })),
      el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: ore(s.mean) }), el('span', { text: 'Medel' })),
      el('div', { class: 'stat' }, el('span', { class: 'stat-n', text: ore(s.max) }), el('span', { text: `Högst ${hhmm(sl[s.maxI].t)}` }))),
    el('p', { class: 'muted small center', text: `${unit()} · per ${per}` }),
    run ? el('div', { class: 'run-row' },
      el('label', { class: 'run-sel' }, el('span', { class: 'sr-only', text: 'Antal timmar' }),
        el('select', { 'data-act': 'run', 'aria-label': 'Antal timmar' }, [1, 2, 3, 4, 5, 6].map((h) => el('option', { value: h, selected: h === S.st.run, text: `${h} h` })))),
      el('span', { text: `Billigaste ${S.st.run === 1 ? 'timmen' : S.st.run + ' timmarna i följd'}: ${hhmm(run.from)}–${hhmm(run.to)} (${ore(run.mean)})` })) : null);
}
export function source() {
  const a = Object.assign(el('a', { class: 'link-inline', target: '_blank', rel: 'noopener', text: 'Elpriset just nu.se' }), { href: 'https://www.elprisetjustnu.se' });
  return el('p', { class: 'source muted small' }, el('span', { text: 'Elpriser tillhandahålls av ' }), a);
}
export function updated() {
  const t = lastUpdated(S.st.zone);
  const txt = t ? `Senast uppdaterad ${dfmt(new Date(t), { day: 'numeric', month: 'short' }, self.I18N?.locale?.() || 'sv-SE')} ${hhmm(t)}` : 'Inte uppdaterad än';
  return el('p', { class: 'muted small center', text: txt + (navigator.onLine ? '' : ' · offline') });
}

// Fast pris (2026-12-01, förenklat): en rad – ditt pris mot månadens rörliga snitt hittills (enkelt snitt, förbrukningen okänd).
function fixedCard(k0) {
  const st = S.st, fx = st.fixed;
  if (fx == null) return el('p', { class: 'fx-line muted small', text: 'Fast pris: fyll i ditt pris under Inställningar → Pris för att jämföra.' });
  const f = st.mode === 'total' ? Math.round((fx * 100 + Math.round(st.tax * 100)) * (st.vat ? 1.25 : 1)) : fx * 100;
  let sum = 0, n = 0; for (let d = k0.slice(0, 8) + '01'; d <= k0; d = addDays(d, 1)) for (const x of daySlots(d)) { sum += x.p; n++; }
  if (!n) return null;
  const m = sum / n, d = Math.round((f / m - 1) * 100), lv = d < 0 ? 'down' : d > 0 ? 'up' : 'mid';
  return el('p', { class: 'fx-line' }, el('span', { text: `Fast ${ore(f)} · rörligt ${MON[Number(k0.slice(5, 7)) - 1]} ${ore(m)}` }),
    el('span', { class: 'g-vs g-vs-' + lv, text: d < 0 ? `fast ${-d} % billigare` : d > 0 ? `fast ${d} % dyrare` : 'lika' }));
}
// 2026-12-15: framåt till imorgon när morgondagens priser finns.
export const maxDayOff = () => (daySlots(addDays(today(), 1)).length ? 1 : 0);
export function viewToday() {
  const now = Date.now(), k0 = today();
  const mx = maxDayOff(), off = Math.max(-3650, Math.min(mx, S.dayOff || 0)), k = addDays(k0, off), other = off !== 0;
  if (off !== S.dayOff) S.dayOff = off;
  dayK = other ? k : null;
  const name = off === 0 ? 'Idag' : off === 1 ? 'Imorgon' : off === -1 ? 'Igår' : null;
  const nav = el('div', { class: 'day-nav' },
    el('button', { class: 'icon sm', 'data-act': 'tday', 'data-id': '-1', 'aria-label': 'Dagen före', text: '‹', disabled: k <= FIRST_DAY }),
    el('button', { class: 'day-title', 'data-act': 'tday', 'data-id': '0', text: name ? `${name} · ${longDate(k)}` : longDate(k), title: off ? 'Tillbaka till idag' : '', 'data-m3-dir': off > 0 ? 'back' : off < 0 ? 'fwd' : null }),
    el('button', { class: 'icon sm', 'data-act': 'tday', 'data-id': '1', 'aria-label': 'Dagen efter', text: '›', disabled: off >= mx }));   // framåt till idag, och till imorgon när priserna finns (2026-12-15)
  const flatDay = isFlat(daySlots(k));
  const pc = flatDay ? el('section', { class: 'card plan flat-card' }, el('p', { class: 'flat-big', text: '😌 Jämnt pris' }), el('p', { class: 'muted', text: FLAT_TXT }))
    : other ? dayCard(k) : null, tl3 = pc && pc.querySelector('.tl3');
  if (tl3) pc.prepend(el('div', { class: 'tl-top' }, el('span', { class: 'muted small', text: unit(), title: pc.dataset.prel ? 'Preliminär – alla priser för natten är inte publicerade än (ca kl. 13)' : '' }, pc.dataset.prel ? el('span', { class: 'prel', text: ' prel.' }) : null), el('span', { class: 'zone-chip', text: S.st.zone, title: ZONE_NAMES[S.st.zone] })));
  // Idag (2026-11-29): priset nu, grafen och när du ska använda elen resten av dagen. Ingen tidslinje.
  // Idag: priset nu och grafen i samma kort (2026-11-29).
  const both = () => { const sc = stripCard(now, k), nc = nowLine(now); sc.querySelector('.strip-h')?.remove(); sc.prepend(...nc.childNodes); sc.classList.add('now-strip', 'now-card'); return sc; };
  // Idag: dagens kort och, när morgondagens priser finns (ca kl. 13), Imorgon under. Färgförklaringen bara en gång, längst ner (2026-11-30).
  // Dagen efter som dragspel under varje dag (2026-11-30): under Igår står Idag, under Idag Imorgon (när priserna finns).
  const kn = addDays(k, 1), nOff = off + 1, nName = nOff === 0 ? 'Idag' : nOff === 1 ? 'Imorgon' : nOff === -1 ? 'Igår' : null;
  const tm = daySlots(kn).length > 0;
  const nextTitle = nOff === 1 ? 'Morgondagens snitt' : nOff === 0 ? 'Dagens snitt' : 'Nästa dags snitt';   // rubrik + ▲/▼ % mot dagen ovanför (2026-11-30)
  // Varning om priserna inte uppdaterats (2026-11-30): bara när idag saknas (2026-12-08: inte längre för morgondagen). Bara online.
  let stale = null;
  if (!other && navigator.onLine && !daySlots(k0).length) {
    let last = null; for (let i = 1; i <= 14 && !last; i++) { const d = addDays(k0, 1 - i); if (daySlots(d).length) last = d; }
    stale = el('section', { class: 'card stale-card' }, el('p', { text: last ? `Priserna har inte uppdaterats – senaste priserna gäller ${longDate(last)}.` : 'Priserna har inte uppdaterats.' }),
      el('p', { class: 'muted small', text: 'Hämtningen sker automatiskt flera gånger om dagen. Prova igen om en stund.' }));
  }
  // 2026-12-12: när priserna senast hämtades, en liten rad under datumraden (bara idag; offline syns också).
  // 2026-12-16: "Uppdaterad …" står inte längre under datumet (syntes knappt) – tiden finns längst ner i Inställningar (updated()).
  const out = [nav, stale, graphCard(now, k, !other, !tm), tm ? graphCard(now, kn, nOff === 0, true, { tm: nextTitle, open: false, prev: hoursOf(k) }) : nOff === 1 ? el('section', { class: 'card tm-card tm-wait' }, el('p', { class: 'muted small', text: new Date().getHours() < 14 ? 'Morgondagens priser kommer ca 14.00' : 'Morgondagens priser visas här när de finns' })) : null];   // idag före ca kl. 14: när morgondagens priser kommer
  if (!other && S.st.billing === 'fixed') out.push(fixedCard(k0));
  // Färgförklaringen och enheten under korten – de gäller för båda (2026-11-30). Inte vid jämn dag utan dagen efter.
  out.push(el('div', { class: 'g-foot' }, isFlat(daySlots(k)) && !tm ? null : legend(BAND), el('p', { class: 'g-unit muted small', text: `${unit()} · 60m = timmens snitt` })));   // 2026-11-30
  dayK = null;
  return out;
}

// Annan dag än idag: dygnets billigaste och dyraste 3 timmar i följd, i tidsordning (2026-11-28).
function dayCard(k) {
  const H = 3600000, by = new Map();
  for (const x of daySlots(k)) { const h = Math.floor(x.t / H) * H; const a = by.get(h) || [0, 0]; a[0] += x.p; a[1]++; by.set(h, a); }
  const hrs = [...by].sort((a, b) => a[0] - b[0]).map(([t, [s2, n]]) => ({ t, p: s2 / n }));
  if (hrs.length < 6) return null;
  // Samma indelning som staplarna: hela den gröna perioden runt dygnets lägsta timme och hela den röda runt den högsta.
  const mean = hrs.reduce((a, x) => a + x.p, 0) / hrs.length;
  const run = (lv, pick) => {
    const k = hrs.indexOf(hrs.reduce((a, b) => (pick(b.p, a.p) ? b : a)));
    let a = k, b = k;
    while (a > 0 && level(hrs[a - 1].p, mean) === lv) a--;
    while (b < hrs.length - 1 && level(hrs[b + 1].p, mean) === lv) b++;
    const part = hrs.slice(a, b + 1);
    return { t: hrs[a].t, e: hrs[b].t + H, p: part.reduce((x, y) => x + y.p, 0) / part.length };
  };
  const lo = run('low', (x, y) => x < y), hi = run('high', (x, y) => x > y);
  const icon = (t) => { const h = new Date(t).getHours(); return h >= 6 && h < 18 ? '☀️' : '🌙'; };
  const lbl = (w) => `${icon(w.t)} ${hhmm(w.t)}–${hhmm(w.e)}`;
  const step = (cls, w, chg) => el('li', { class: 'tl-step ' + cls },
    el('span', { class: 'tl-lbl', text: lbl(w) }), el('span', { class: 'tl-dot', 'aria-hidden': 'true' }),
    el('span', { class: 'tl-p' }, el('b', { text: ore(w.p) }), el('span', { class: 'funit', text: ' öre' })),
    el('span', { class: 'tl-chg', text: chg }));
  const up = lo.p > 0 ? Math.round((hi.p / lo.p - 1) * 100) : 0;
  const a = step('tl-low tl-now', lo, '▼ lägst'), b = step('tl-high', hi, up > 0 ? `▲ ${up} %` : '▲ högst');
  const loFirst = lo.t < hi.t;
  return el('section', { class: 'card plan' }, el('div', { class: 'day-tl' },
    el('ol', { class: 'tl3 tl2' + (loFirst ? ' tl2-up' : ''), 'aria-label': 'Dygnets billiga och dyra period, öre/kWh' }, loFirst ? [a, b] : [b, a])));
}

const hi0 = (h) => Math.max(...h.map((x) => x.p)), lo0 = (h) => Math.min(...h.map((x) => x.p));
// Dag (2026-11-29): aktuellt pris enligt debiteringen, låg graf (grönt under dygnets snitt, rött över), lägst och högst under.
const MON = ['jan', 'feb', 'mars', 'apr', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec'];
function priceNow(now) {   // [etikett med vilken period priset gäller, pris] – 2026-11-30: timmens snitt (som grafen), utom månadssnitt
  const b = S.st.billing, sl = daySlots(today()), cur = sl.find((x) => now >= x.t && now < x.t + x.min * 60000);
  if (b !== 'month' && S.st.graph === 'q' && cur && cur.min === 15) return [`Kvartspris ${hhmm(cur.t)}–${hhmm(cur.t + 15 * 60000)}`, cur.p];   // Grafen = Kvartspris (2026-12-01)
  if (b !== 'month') { const H = 3600000, h = Math.floor(now / H) * H, a = sl.filter((x) => x.t >= h && x.t < h + H); return a.length ? [`Timpris ${hhmm(h)}–${hhmm(h + H)}`, a.reduce((s2, x) => s2 + x.p, 0) / a.length] : null; }
  if (b === 'month') {
    const k0 = today(), a = []; for (let d = k0.slice(0, 8) + '01'; d <= k0; d = addDays(d, 1)) a.push(...daySlots(d).filter((x) => x.t <= now));
    return a.length ? [`Månadssnitt 1–${Number(k0.slice(8))} ${MON[Number(k0.slice(5, 7)) - 1]}`, a.reduce((s2, x) => s2 + x.p, 0) / a.length] : null;
  }
  return null;
}
// Rubrik över grafen (2026-11-29): aktuellt pris (bara idag) och Över snittet = timmar i följd över dygnets snitt (de röda staplarna).
const hoursOf = (k) => { const H = 3600000, by = new Map(); for (const x of daySlots(k)) { const h = Math.floor(x.t / H) * H; const a = by.get(h) || [0, 0]; a[0] += x.p; a[1]++; by.set(h, a); } return [...by].sort((a, b) => a[0] - b[0]).map(([t, [s2, n]]) => ({ t, p: s2 / n })); };
const runsOver = (hours, mean) => { const H = 3600000, runs = []; let r = null; for (const x of hours) { if (bandLevel(x.p, mean) === 'high') { if (!r) runs.push(r = { a: x.t, b: x.t + H }); else r.b = x.t + H; } else r = null; } return runs; };
const hh2 = (t) => String(new Date(t).getHours()).padStart(2, '0');
const joinOch = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} och ${a[a.length - 1]}`);
const runsText = (runs) => joinOch(runs.map((x) => `${hh2(x.a)}–${hh2(x.b)}`));
const peakRow = (lbl, val, cls = '') => el('p', { class: 'g-head-peak ' + cls }, el('span', { class: 'g-head-l', text: lbl }), el('b', { text: val }));
function useHead(hours, mean, flat, pn) {
  const hh = (t) => String(new Date(t).getHours()).padStart(2, '0'), H = 3600000;
  const runs = []; let r = null;
  for (const x of hours) { if (x.p > mean) { if (!r) runs.push(r = { a: x.t, b: x.t + H }); else r.b = x.t + H; } else r = null; }
  const join = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} och ${a[a.length - 1]}`);
  // Neutralt: inom marginalen runt snittet (förval 0 = bara exakt snittet) = vanlig färg och grå etikett.
  const near = pn && bandLevel(pn[1], mean) === 'mid';   // inom ±10 % av snittet
  const nowCls = flat ? 'g-flat' : near ? 'g-near' : pn && pn[1] > mean ? 'g-over' : 'g-under';   // normalt = blått
  // Hur mycket över/under dygnets snitt priset nu ligger (2026-11-29).
  const dm = pn && mean > 0 ? Math.round((pn[1] / mean - 1) * 100) : 0;
  const vsMean = pn && !flat && dm !== 0 ? el('span', { class: 'g-vs ' + (near ? 'g-vs-mid' : dm > 0 ? 'g-vs-up' : 'g-vs-down'), text: dm > 0 ? `▲ ${dm} %` : `▼ ${-dm} %` }) : null;
  const now = pn ? el('p', { class: 'g-head-now ' + nowCls }, (() => { const m = /^(.*) (\d\d:\d\d–\d\d:\d\d)$/.exec(pn[0]);   // 2026-12-01: tiden på egen rad under etiketten
    return el('span', { class: 'g-head-l' }, m ? m[1] : pn[0], m ? el('span', { class: 'g-head-t', text: m[2] }) : null, S.st.mode === 'total' ? el('span', { class: 'g-head-t g-head-tx', text: 'med skatt och påslag' }) : null); })(), el('b', { text: ore(pn[1]) }), vsMean) : null;
  const peaks = flat ? el('p', { class: 'g-head-peak flat', text: 'Jämnt pris hela dagen' })
    : runs.length ? el('p', { class: 'g-head-peak' }, el('span', { class: 'g-head-l', text: 'Över snittet' }), el('b', { text: join(runs.map((x) => `${hh(x.a)}–${hh(x.b)}`)) })) : null;
  // Billigare igen: bara idag och när timmen nu ligger över snittet – slutet på den perioden (om den slutar idag).
  // Under snittet (2026-11-29): nästa period under dagens snitt, över midnatt när morgondagens priser finns.
  // Nu över snittet → "21–05" (eller "från 21:00" om priserna tar slut). Nu under → "till 05:00" (eller "till minst 00:00").
  let again = null;
  if (pn && !flat) {
    const H = 3600000, nowH = Math.floor(Date.now() / H) * H;
    const all = [...hours, ...hoursOf(addDays(today(), 1))].filter((x) => x.t >= nowH), endAll = all.length ? all[all.length - 1].t + H : nowH;
    const lv = (x) => bandLevel(x.p, mean), over = (x) => lv(x) !== 'low', cur = all[0], hasTm = hoursOf(addDays(today(), 1)).length > 0;   // Under snittet = 'low'
    let txt = null;
    if (cur && over(cur)) {
      const a = all.find((x) => !over(x));
      if (a) { const b = all.find((x) => x.t > a.t && over(x)); txt = b ? `${hh2(a.t)}–${hh2(b.t)}` : hasTm ? `från ${hhmm(a.t)}, hela natten` : `från ${hhmm(a.t)}`; }
    } else if (cur) {
      const b = all.find((x) => over(x)); txt = b ? `till ${hhmm(b.t)}` : hasTm ? 'hela natten' : `till minst ${hhmm(endAll)}`;
    }
    if (txt) again = el('p', { class: 'g-head-peak g-again' }, el('span', { class: 'g-head-l', text: 'Under snittet' }), el('b', { text: txt }));
  }
  // Idag visas inte Över snittet (grafen visar det) – bara Under snittet, som säger när det blir billigt igen.
  // 2026-11-30: raderna Över/Under snittet borttagna – grafen visar samma sak. Kvar: aktuellt pris (idag) och Jämnt pris (jämn dag).
  return now || flat ? el('div', { class: 'g-head' }, now, flat ? peaks : null) : null;
}
// Förklaring av färgerna (2026-11-29): grönt under, blått normalt (inom marginalen), rött över dagens snitt.
export const legend = (band) => el('p', { class: 'g-legend' }, band
  ? [el('span', { class: 'lg-lo', text: `▼ −${band} %` }), el('span', { class: 'lg-norm', text: `● ±${band} %` }), el('span', { class: 'lg-hi', text: `▲ +${band} %` }), el('span', { class: 'lg-vs', text: 'mot snittet' })]   // 2026-11-30: kortare, "mot snittet" på egen rad under
  : [el('span', { class: 'lg-lo', text: '▼ under snittet' }), el('span', { class: 'lg-hi', text: '▲ över snittet' })]);
function graphCard(now, k, isToday, withLegend = true, tmo = null) {   // tmo = { tm: rubrik, open } för Imorgon som dragspel (2026-11-30)
  const H = 3600000, sl = daySlots(k), by = new Map();
  for (const x of sl) { const h = Math.floor(x.t / H) * H; const a = by.get(h) || [0, 0]; a[0] += x.p; a[1]++; by.set(h, a); }
  const Q = S.st.graph === 'q' && sl.length > 30;   // Inställningar → Pris → Grafen: kvart = fyra staplar per timme (2026-12-01)
  const hours = [...by].sort((a, b) => a[0] - b[0]).map(([t, [s2, n]]) => ({ t, p: s2 / n }));
  const pn = isToday ? priceNow(now) : null;
  const top = null;
  if (hours.length < 2) return el('section', { class: 'card graph-card swipe' }, top, el('p', { class: 'muted', text: 'Inga priser för den här dagen' }));
  const mean = hours.reduce((s2, x) => s2 + x.p, 0) / hours.length, lo = lo0(hours), hi = hi0(hours), flat = hi - lo < FLAT, nowH = Math.floor(now / H) * H;
  const qs = Q ? sl : null, qlo = Q ? lo0(qs) : lo, qhi = Q ? hi0(qs) : hi;   // kvartsläget: höjd och lägst/högst efter kvartarna
  const hgt = (p, a, b) => (b > a ? Math.min(100, Math.max(5, 15 + 85 * (p - a) / (b - a))) : 60);
  const lvOf = (p) => (flat ? 'flat' : ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(p, mean)]);
  // Stapeln "nu" = timmens snitt = Aktuellt pris (2026-11-30).
  const cells = hours.map((x) => { const h = new Date(x.t).getHours(), isNow = isToday && x.t === nowH, xp = x.p,
    pc = hi > lo ? Math.min(100, Math.max(5, 15 + 85 * (xp - lo) / (hi - lo))) : 60;
    let b;
    if (Q) {   // fyra kvartsstaplar i timmens cell; markeringen "nu" ramar in hela timmen
      const four = qs.filter((q) => q.t >= x.t && q.t < x.t + H), mx = Math.max(...four.map((q) => hgt(q.p, qlo, qhi)));
      b = el('span', { class: 'sc-qs' }, four.map((q) => { const e = el('span', { class: 'sc-bar sc-q b-' + lvOf(q.p) + (isToday && q.t + 15 * 60000 <= now ? ' q-past' : '') }); e.style.height = `${(100 * hgt(q.p, qlo, qhi) / mx).toFixed(0)}%`; return e; }));
      b.style.height = `${mx.toFixed(0)}%`;
    } else { b = el('span', { class: 'sc-bar' }); b.style.height = `${pc.toFixed(0)}%`; }
    return el('div', { class: `sc ${flat ? 'lvl-flat' : 'lvl-' + ({ low: 'low', high: 'high', mid: 'norm' })[bandLevel(xp, mean)]}${isNow ? ' now' : ''}${isToday && x.t < nowH ? ' past' : ''}`, title: `${hhmm(x.t)} · ${ore(xp)} öre/kWh` },
      b, el('span', { class: 'sc-h', text: h % 3 === 0 ? String(h).padStart(2, '0') : '' /* 2026-12-01: var tredje timme, inget "nu" (markeringen visar det) */ })); });
  const xLo = Q ? qs.find((x) => x.p === qlo) : hours.find((x) => x.p === lo), xHi = Q ? qs.find((x) => x.p === qhi) : hours.find((x) => x.p === hi);
  // Under grafen: aktuellt pris (enligt debiteringen, bara idag), lägst och högst – etikett över, tal stort.
  // Lägst · Snitt · Högst (2026-11-29): snittet i mitten, det allt jämförs mot; lägst och högst med % mot snittet.
  const vs = (p) => { const d = mean > 0 ? Math.round((p / mean - 1) * 100) : 0; return flat || !d ? null : el('span', { class: 'g-vs ' + (d > 0 ? 'g-vs-up' : 'g-vs-down'), text: d > 0 ? `▲ ${d} %` : `▼ ${-d} %` }); };
  // Samma upplägg i alla tre: etikett, och talet med % överst och öre/kWh under till höger (snittet: tom plats för % så att talen står i linje).
  // 2026-11-29 förenklat: bara etikett och tal (färgen visar under/över snittet, enheten står en gång längst ner).
  const stat = (cls, p, lbl, pct) => el('div', { class: 'g-stat ' + cls }, el('span', { class: 'g-stat-l', text: lbl }), el('b', { text: ore(p) }), pct ? vs(p) : null);   // % mot snittet under talet
  const strip = el('div', { class: 'strip g-strip' + (Q ? ' q' : '') + (tmo && !tmo.open ? ' g-strip-sm' : ''), role: 'img', 'aria-label': hours.map((x) => `${hhmm(x.t)} ${ore(x.p)}`).join(', ') }, cells);
  // Dagen efter i mindre form: rubrik, halv graf och en rad Lägst · Snitt · Högst.
  // Dagen efter mot dagen ovanför (2026-11-30): snitt mot snitt, samma ±10 % som färgerna – visas vid Snitt (▲ 67 %), talet i samma färg.
  let vsPrev = null;
  if (tmo && tmo.prev && tmo.prev.length) {
    const pm = tmo.prev.reduce((a, x) => a + x.p, 0) / tmo.prev.length, d = pm > 0 ? Math.round((mean / pm - 1) * 100) : 0, lv = bandLevel(mean, pm);
    vsPrev = { cls: lv === 'high' ? 'up' : lv === 'low' ? 'down' : 'mid', text: d > 0 ? `▲ ${d} %` : d < 0 ? `▼ ${-d} %` : '±0 %' };   // 2026-12-01: samma ±10 % som färgförklaringen: rött över, grönt under, blått ungefär lika   // snittet blått, bara procenten i färg (2026-11-30)
  }
  // Snittets skillnad mot dagen ovanför står direkt efter rubriken (2026-11-30): "Kommande dag ▼ 29 %".
  const shut = tmo && !S.tmOpen;   // 2026-12-02: dagen efter hopfälld, rubriken fäller ut Lägst · Snitt · Högst och grafen
  const tmHead = tmo ? el('button', { type: 'button', class: 'tm-head' + (vsPrev ? ` tm-bub tm-${vsPrev.cls}` : ''), 'data-act': 'tmtog', 'aria-expanded': String(!shut) },   // 2026-12-01: bubbla som aktuellt pris
    el('span', { text: tmo.tm }), el('span', { class: 'tm-r' }, el('b', { class: 'tm-mean', text: ore(mean) }), vsPrev ? el('span', { class: 'g-vs tm-hvs g-vs-' + vsPrev.cls, text: vsPrev.text }) : null, el('span', { class: 'tm-chev', 'aria-hidden': 'true', text: shut ? '▾' : '▴' }))) : null;   // 2026-11-30: alltid den mindre formen, inte utfällbar
  if (shut) return el('section', { class: 'card graph-card tm-card tm-shut' }, tmHead);
  if (tmo && !tmo.open) {
    // Lägst/Högst med % mot den dagens snitt, som på dagens kort (2026-11-30).
    const pctEl = (p) => { const d = mean > 0 ? Math.round((p / mean - 1) * 100) : 0; return flat || !d ? null : el('span', { class: 'g-vs tm-vs g-vs-' + (d > 0 ? 'up' : 'down'), text: d > 0 ? `▲ ${d} %` : `▼ ${-d} %` }); };
    const sm = (cls, lbl, p) => el('span', { class: 'tm-s ' + cls }, `${lbl} `, el('b', { text: ore(p) }), pctEl(p));
    return el('section', { class: 'card graph-card tm-card' }, tmHead,
      el('p', { class: 'tm-sum' + (flat ? ' g-flat' : '') }, sm('g-lo', `Lägst ${hhmm(xLo.t)}`, xLo.p), el('span', { class: 'tm-s g-avg' }, 'Snitt ', el('b', { text: ore(mean) })), sm('g-hi', `Högst ${hhmm(xHi.t)}`, xHi.p)), strip,
      lyLine(k, mean));
  }
  return el('section', { class: 'card graph-card swipe' + (tmo ? ' tm-card' : '') }, tmHead || useHead(hours, mean, flat, pn),   // 2026-11-30: siffrorna ovanför grafen
    el('div', { class: 'g-lohi g-3' + (flat ? ' g-flat' : '') },
      stat('g-lo', xLo.p, `Lägst ${hhmm(xLo.t)}`, true), stat('g-avg', mean, 'Dagens snitt'), stat('g-hi', xHi.p, `Högst ${hhmm(xHi.t)}`, true)),
    strip,
    lyLine(k, mean));
}
// En rad under grafen (2026-12-02): dagens snitt mot samma dag förra året, samma ±10 % som färgerna.
function lyLine(k, mean) {
  const ly = hoursOf(lastYear(k));
  if (ly.length < 2) return null;
  return lyRow(`Mot samma dag ${lastYear(k).slice(0, 4)}`, mean, ly.reduce((a, x) => a + x.p, 0) / ly.length);
}
// Raden "Mot …  ▲ 12 %" (Dag och Månad): rött/grönt/blått med samma marginal som färgerna.
export function lyRow(text, mean, pm) {
  const d = pm > 0 ? Math.round((mean / pm - 1) * 100) : 0, lv = bandLevel(mean, pm), cls = lv === 'high' ? 'up' : lv === 'low' ? 'down' : 'mid';
  return el('p', { class: 'g-ly muted small' }, el('span', { text }), el('span', { class: 'g-vs g-vs-' + cls, text: d > 0 ? `▲ ${d} %` : d < 0 ? `▼ ${-d} %` : '±0 %' }));
}
function stripCard(now, k) {
  // Ett dygn i taget (idag eller imorgon, ‹ › och svep). En stapel per timme, höjd efter pris, färg mot dygnets snitt.
  const H = 3600000, k0 = today(), sl = daySlots(k);
  const by = new Map();
  for (const x of sl) { const h = Math.floor(x.t / H) * H; const a = by.get(h) || [0, 0]; a[0] += x.p; a[1]++; by.set(h, a); }
  const hours = [...by].sort((a, b) => a[0] - b[0]).map(([t, [s2, n]]) => ({ t, p: s2 / n }));
  const nav = el('p', { class: 'strip-h', text: 'Pris per timme' });
  if (hours.length < 2) return el('section', { class: 'card strip-card swipe' }, nav, el('p', { class: 'muted', text: 'Inga priser för den här dagen' }));
  const flat = hi0(hours) - lo0(hours) < FLAT;
  const mean = hours.reduce((s, x) => s + x.p, 0) / hours.length, nowH = Math.floor(now / H) * H;
  const lo = Math.min(...hours.map((x) => x.p)), hi = Math.max(...hours.map((x) => x.p)), iLo = hours.findIndex((x) => x.p === lo), iHi = hours.findIndex((x) => x.p === hi), iNow = hours.findIndex((x) => x.t === nowH);
  const cells = hours.map((x, i) => { const h = new Date(x.t).getHours(), lv = flat ? 'flat' : level(x.p, mean), pc = hi > lo ? 20 + 80 * (x.p - lo) / (hi - lo) : 60;
    return el('div', { class: `sc lvl-${lv}${i === iNow ? ' now' : ''}${k === k0 && x.t < nowH ? ' past' : ''}`, title: `${hhmm(x.t)} · ${ore(x.p)} öre/kWh` },
      i === iNow || ((i === iLo || i === iHi) && (iNow < 0 || Math.abs(i - iNow) > 1)) ? (() => { const l = el('span', { class: 'sc-p', text: ore(x.p) }); l.style.bottom = `calc(${pc.toFixed(0)}% + 3px)`; return l; })() : null,
      (() => { const b = el('span', { class: 'sc-bar' }); b.style.height = `${pc.toFixed(0)}%`; return b; })(),
      el('span', { class: 'sc-h', text: i === iNow ? 'nu' : h % 6 === 0 && (iNow < 0 || Math.abs(i - iNow) > 1) ? String(h).padStart(2, '0') : '' })); });
  return el('section', { class: 'card strip-card swipe' }, nav,
    el('div', { class: 'strip', role: 'img', 'aria-label': hours.map((x) => `${hhmm(x.t)} ${ore(x.p)}`).join(', ') }, cells),
    flat ? null : el('p', { class: 'legend strip-legend' }, el('span', { class: 'lg lvl-low', text: LVL.low }), el('span', { class: 'lg lvl-mid', text: LVL.mid }), el('span', { class: 'lg lvl-high', text: LVL.high })));
}

// Vy: Sverige (tidigare Zoner, 2026-11-29) – alla fyra elområden idag: rutor och linjediagram.
export function viewZones() {
  const now = Date.now();
  return [el('h1', { class: 'view-title', text: 'Sverige idag' }), zoneTiles(now)];
}

/* ---------- Lager ---------- */
const head = (title, act) => el('div', { class: 'add-top' }, el('button', { class: 'icon sm', 'data-act': act, 'aria-label': 'Tillbaka', text: '←' }), el('h2', { class: 'add-title', text: title }));
// En zon (2026-12-03): samma vy som Dag, fast för zonen (S.st.zone byts bara under ritningen, sparas aldrig), med "Gör till mitt område".
export function asZone(fn) {
  const mine = S.st.zone; S.st.zone = S.zone;
  try { return fn(); } finally { S.st.zone = mine; }
}
export function viewZone() {
  const z = S.zone, me = z === S.st.zone;
  return [el('div', { class: 'add-top zone-top' }, el('button', { class: 'icon sm', 'data-act': 'zoneclose', 'aria-label': 'Tillbaka', text: '←' }), el('h2', { class: `add-title zl zl-${z}`, text: `${z} · ${ZONE_NAMES[z]}` }),
      me ? el('span', { class: 'muted small', text: 'mitt område' }) : el('button', { class: 'btn-text', 'data-act': 'zonemine', 'data-id': z, text: 'Gör till mitt område' })),
    asZone(viewToday)];
}
// Dagsvy (från Vecka och Månad).
export function viewDay(k) {
  return [head(longDate(k), 'dayclose'), dayBlock(k, Date.now())];
}
// En stapel: tid och pris.
export function viewBar() {
  const { k, i } = S.bar, sl = daySlots(k), s = sl[i];
  if (!s) return [head('Pris', 'barclose')];
  const st = stats(sl.map((x) => x.p)), lv = level(s.p, st.mean), end = s.t + s.min * 60000;
  return [head(longDate(k), 'barclose'),
    el('section', { class: 'card bar-card' },
      el('p', { class: 'bar-time', text: `${hhmm(s.t)}–${hhmm(end)}` }),
      el('p', {}, el('span', { class: 'big-n', text: ore(s.p) }), el('span', { text: ` ${unit()}` })),
      el('p', { class: `lvl-txt lvl-${lv}`, text: LVL[lv] }),
      el('p', { class: 'muted', text: `Dygnets medel ${ore(st.mean)} (${(pct(s.p, st.mean) ?? 0) > 0 ? '+' : ''}${pct(s.p, st.mean) ?? 0} %)` }),
      el('div', { class: 'save-row' }, el('button', { class: 'btn-filled pill', 'data-act': 'barclose', text: 'Stäng' })))];
}

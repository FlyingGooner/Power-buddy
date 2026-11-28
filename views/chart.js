// Diagram med SVG via svg() – inget bibliotek, ingen HTML. Staplar färgade billig/medel/dyr mot dygnets medel (plus text i lagret, så färgblinda kan läsa).
import { level, stats, hhmm } from '../store.js';
import { svg } from '../ui.js';

const W = 360, H = 150, PAD_B = 18, PAD_T = 6;
// slots = [{ t, p, min }] (visade priser). opts: { k, now, band: [från, till] ms, act: 'bar' }.
export function dayChart(slots, opts = {}) {
  const st = stats(slots.map((s) => s.p));
  if (!st) return null;
  const lo = Math.min(0, st.min), hi = Math.max(st.max, lo + 100), span = hi - lo;
  const y = (v) => PAD_T + (H - PAD_B - PAD_T) * (1 - (v - lo) / span);
  const bw = W / slots.length, zero = y(0);
  const t0 = slots[0].t, t1 = slots[slots.length - 1].t + slots[slots.length - 1].min * 60000, x = (t) => ((t - t0) / (t1 - t0)) * W;
  const kids = [];
  if (opts.band) kids.push(svg('rect', { class: 'band', x: x(Math.max(t0, opts.band[0])), y: 0, width: Math.max(2, x(Math.min(t1, opts.band[1])) - x(Math.max(t0, opts.band[0]))), height: H - PAD_B }));
  slots.forEach((s, i) => {
    const top = Math.min(y(s.p), zero), h = Math.max(1, Math.abs(y(s.p) - zero));
    const cur = opts.now != null && opts.now >= s.t && opts.now < s.t + s.min * 60000;
    kids.push(svg('rect', { class: `bar lvl-${level(s.p, st.mean)}${cur ? ' cur' : ''}${opts.sel === i ? ' sel' : ''}`, x: i * bw + (bw > 4 ? 0.6 : 0.15), y: top, width: Math.max(0.6, bw - (bw > 4 ? 1.2 : 0.3)), height: h }));
  });
  kids.push(svg('line', { class: 'axis', x1: 0, x2: W, y1: zero, y2: zero }));
  if (opts.now != null && opts.now >= t0 && opts.now < t1) kids.push(svg('line', { class: 'now-line', x1: x(opts.now), x2: x(opts.now), y1: 0, y2: H - PAD_B }));
  // Klockslag under: var 6:e timme (och sista).
  for (const s of slots) {
    const d = new Date(s.t);
    if (d.getMinutes() === 0 && d.getHours() % 6 === 0 && x(s.t) < W - 20) kids.push(svg('text', { class: 'tick', x: x(s.t) + 1, y: H - 4, text: hhmm(s.t).slice(0, 2) }));
  }
  // Tryckytor: en genomskinlig rektangel per stapel i hela höjden.
  if (opts.act) slots.forEach((s, i) => kids.push(svg('rect', { class: 'hit', x: i * bw, y: 0, width: bw, height: H, 'data-act': opts.act, 'data-k': opts.k, 'data-i': i })));
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.label || 'Pris per period' }, kids);
}
// Vecka: en stapel per dag (medel) och en tunn linje min–max. days = [{ k, s: stats | null, label }].
export function weekChart(days, act = 'day') {
  const all = days.filter((d) => d.s);
  if (!all.length) return null;
  const lo = Math.min(0, ...all.map((d) => d.s.min)), hi = Math.max(lo + 100, ...all.map((d) => d.s.max)), span = hi - lo;
  const y = (v) => PAD_T + (H - PAD_B - PAD_T) * (1 - (v - lo) / span);
  const bw = W / days.length, zero = y(0), mean = Math.round(all.reduce((a, d) => a + d.s.mean, 0) / all.length);
  const kids = [];
  days.forEach((d, i) => {
    const cx = i * bw + bw / 2;
    if (d.s) {
      kids.push(svg('line', { class: 'range', x1: cx, x2: cx, y1: y(d.s.max), y2: y(d.s.min) }));
      kids.push(svg('rect', { class: `bar lvl-${level(d.s.mean, mean)}`, x: cx - bw * 0.28, y: Math.min(y(d.s.mean), zero), width: bw * 0.56, height: Math.max(1, Math.abs(y(d.s.mean) - zero)) }));
    }
    kids.push(svg('text', { class: 'tick mid', x: cx, y: H - 4, text: d.label }));
    kids.push(svg('rect', { class: 'hit', x: i * bw, y: 0, width: bw, height: H, 'data-act': act, 'data-k': d.k }));
  });
  kids.push(svg('line', { class: 'axis', x1: 0, x2: W, y1: zero, y2: zero }));
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Medelpris per dag' }, kids);
}
// Alla zoner i samma graf: en linje per zon (eget område tjockare). series = [{ zone, slots }], t0–t1 = dygnet.
export function zonesChart(series, { t0, t1, now, me } = {}) {
  const all = series.flatMap((x) => x.slots.map((s) => s.p));
  const lo = Math.min(0, ...all), hi = Math.max(lo + 100, ...all), span = hi - lo;
  const y = (v) => PAD_T + (H - PAD_B - PAD_T) * (1 - (v - lo) / span), x = (t) => ((t - t0) / (t1 - t0)) * W;
  const kids = [svg('line', { class: 'axis', x1: 0, x2: W, y1: y(0), y2: y(0) })];
  for (const s of series) {
    const pts = s.slots.map((p) => `${x(p.t + p.min * 30000).toFixed(1)},${y(p.p).toFixed(1)}`).join(' ');
    kids.push(svg('polyline', { class: `zline zl-${s.zone}${s.zone === me ? ' me' : ''}`, points: pts }));
  }
  if (now != null && now >= t0 && now < t1) kids.push(svg('line', { class: 'now-line', x1: x(now), x2: x(now), y1: 0, y2: H - PAD_B }));
  for (let h = 0; h < 24; h += 6) kids.push(svg('text', { class: 'tick', x: x(t0 + h * 3600000) + 1, y: H - 4, text: String(h).padStart(2, '0') }));
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Dagens pris i alla zoner' }, kids);
}

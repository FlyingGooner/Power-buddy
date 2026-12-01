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
  // Glapp minst ~1 px (2026-12-01): 0,3 px ritades ojämnt – vissa glapp syntes, andra smälte ihop.
  const bw = W / slots.length, zero = y(0), gap = Math.min(1.2, bw * 0.28);
  const t0 = slots[0].t, t1 = slots[slots.length - 1].t + slots[slots.length - 1].min * 60000, x = (t) => ((t - t0) / (t1 - t0)) * W;
  const kids = [];
  if (opts.band) kids.push(svg('rect', { class: 'band', x: x(Math.max(t0, opts.band[0])), y: 0, width: Math.max(2, x(Math.min(t1, opts.band[1])) - x(Math.max(t0, opts.band[0]))), height: H - PAD_B }));
  slots.forEach((s, i) => {
    const top = Math.min(y(s.p), zero), h = Math.max(1, Math.abs(y(s.p) - zero));
    const cur = opts.now != null && opts.now >= s.t && opts.now < s.t + s.min * 60000;
    kids.push(svg('rect', { class: `bar lvl-${level(s.p, st.mean)}${cur ? ' cur' : ''}${opts.sel === i ? ' sel' : ''}`, x: i * bw + gap / 2, y: top, width: bw - gap, height: h }));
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
export function zonesChart(series, { t0, t1, now, me } = {}) {
  // Namnen står vid linjernas slut (2026-11-29): linjer som slutar nästan på samma höjd får ett gemensamt namn, t.ex. "SE1·SE2",
  // så att det syns att en linje är två zoner (SE1 och SE2 har ofta samma pris).
  const LW = 46, PW = W - LW;
  const all = series.flatMap((x) => x.slots.map((s) => s.p));
  const lo = Math.min(0, ...all), hi = Math.max(lo + 100, ...all), span = hi - lo;
  const y = (v) => PAD_T + (H - PAD_B - PAD_T) * (1 - (v - lo) / span), x = (t) => ((t - t0) / (t1 - t0)) * PW;
  const kids = [svg('line', { class: 'axis', x1: 0, x2: PW, y1: y(0), y2: y(0) })];
  for (const s of series) {
    const pts = s.slots.map((p) => `${x(p.t + p.min * 30000).toFixed(1)},${y(p.p).toFixed(1)}`).join(' ');
    kids.push(svg('polyline', { class: `zline zl-${s.zone}${s.zone === me ? ' me' : ''}`, points: pts }));
  }
  const ends = series.filter((s) => s.slots.length).map((s) => ({ zone: s.zone, y: y(s.slots[s.slots.length - 1].p) })).sort((a, b) => a.y - b.y);
  const groups = [];
  for (const e of ends) { const g = groups[groups.length - 1]; if (g && e.y - g.y1 < 11) { g.z.push(e.zone); g.y1 = e.y; g.ys.push(e.y); } else groups.push({ z: [e.zone], y1: e.y, ys: [e.y] }); }
  let prev = -99;
  for (const g of groups) {
    let ty = g.ys.reduce((a, b) => a + b, 0) / g.ys.length + 3.5; ty = Math.max(ty, prev + 11); prev = ty;
    kids.push(svg('text', { class: 'zend', x: PW + 4, y: ty }, g.z.map((z, k) => svg('tspan', { class: `zl-${z}${z === me ? ' me' : ''}`, text: (k ? '·' : '') + z }))));
  }
  if (now != null && now >= t0 && now < t1) kids.push(svg('line', { class: 'now-line', x1: x(now), x2: x(now), y1: 0, y2: H - PAD_B }));
  for (let h = 0; h < 24; h += 6) kids.push(svg('text', { class: 'tick', x: x(t0 + h * 3600000) + 1, y: H - 4, text: String(h).padStart(2, '0') }));
  return svg('svg', { class: 'chart', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Dagens pris i alla zoner' }, kids);
}

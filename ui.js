// Delat UI-tillstånd och hjälpare för app.js och views/*.js. Rendering bara via el()/svg() (Trusted Types).
import { load, dateKey, parseKey, addDays, hhmm, ore, dayPrices, quarters, ZONES } from './store.js';
// 2026-12-16 (snabbare): toLocaleDateString med inställningar bygger en ny Intl-formaterare vid varje anrop (ca 20× långsammare).
// dfmt återanvänder en formaterare per språk och inställningar.
const fmts = new Map();
export const dfmt = (d, o, l = 'sv-SE') => { const k = l + JSON.stringify(o); let f = fmts.get(k); if (!f) fmts.set(k, (f = new Intl.DateTimeFormat(l, o))); return f.format(d); };

export const today = () => dateKey(new Date());
export const S = {
  st: load(),      // inställningar och program (pb.settings)
  dayOff: 0,       // Dag: 0 = idag, 1 = imorgon, -1 = igår …
  week: null,      // Vecka: måndagen som visas
  month: null,     // Månad: 'ÅÅÅÅ-MM'
  day: null,       // dagsvy (lager): 'ÅÅÅÅ-MM-DD'
  bar: null,       // stapel (lager): { k, i }
  prog: null,      // program i planen (lager): id
  zone: null,      // en zons dygn (lager, från rutorna på Idag): 'SE1'…'SE4'
  pedit: null,     // redigera program (lager, Inställningar): id
  showPwd: false,
  installPrompt: null,
};
export const setOpen = new Set();   // Inställningar: öppna sektioner
const loc = () => self.I18N?.locale?.() || 'sv-SE';
export const longDate = (k) => dfmt(parseKey(k), { weekday: 'long', day: 'numeric', month: 'long' }, loc());
export const shortDate = (k) => dfmt(parseKey(k), { day: 'numeric', month: 'short' }, loc());
export const monthName = (ym) => dfmt(parseKey(ym + '-01'), { month: 'long', year: 'numeric' }, loc());
export const timeOf = hhmm;
export { ore };
// Tidslinje för planen: igår, idag, imorgon (kvartar) i valt område.
export function timeline(zone, k = today()) {
  const out = [];
  for (const d of [addDays(k, -1), k, addDays(k, 1), addDays(k, 2)]) { const a = dayPrices(zone, d); if (a) out.push(...quarters(d, a)); }
  return out;
}
export const zoneOk = (z) => ZONES.includes(z);

/* ---------- DOM (textContent + setAttribute – Trusted Types) ---------- */
const UNSAFE = /^(on|style$|href$|src$|srcset$|action$|formaction$|xlink:href$)/i;
export function el(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className = v;
    else if (k === 'value' && (tag === 'input' || tag === 'textarea')) n.value = v;
    else if (UNSAFE.test(k)) throw new Error('el: unsafe attribute ' + k);
    else n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
}
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, props = {}, ...children) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'text') n.textContent = v;
    else if (UNSAFE.test(k)) throw new Error('svg: unsafe attribute ' + k);
    else n.setAttribute(k, String(v));
  }
  for (const c of children.flat(Infinity)) if (c != null && c !== false) n.append(c);
  return n;
}

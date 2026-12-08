// Power buddy – elpriset i SE1–SE4 och när det är bäst att starta disk, tvätt och laddning. Se CLAUDE.md och docs/SPEC.md.
// Hämtar bara prisfiler från sin egen sida (connect-src 'self'); inställningar i localStorage (pb.). Vyer i views/*.js, delat tillstånd i ui.js,
// Bakåt-logik i nav.js. Samma struktur som Task buddy. Rendering: el()/svg()/textContent – aldrig innerHTML.
import { BILLING, save, loadFailed, setSaveErrorHandler, uid, cleanProgram, cleanText, LIM, ZONES, ZONE_NAMES, needMonth, loadMonth, addDays, shiftMonth, monthDays, clearPrices, forgetTries, validDate } from './store.js';
import { today, S, setOpen } from './ui.js';
import { topLayer, layerDepth, closeTop } from './nav.js';
import { viewToday, viewDay, viewBar, viewProg, viewZone, viewZones, lastYear, asZone } from './views/today.js';
import { viewMonth } from './views/month.js';
import { viewSettings, viewProgEdit } from './views/settings.js';
import { initData, saveBackup, maybeAskBackup, readBackup, openImport, rememberPassword, copyPassword, ownPassword, applyTheme } from './views/data.js';

const CONFIG = { startView: 'today', maxFetch: 4 };
document.getElementById('version').textContent = 'v' + self.APP_VERSION;
const app = document.getElementById('app');
const tabbar = document.querySelector('.tabbar');

/* ---------- Statusrad – bara fasta texter ---------- */
const SAVE_MSG = 'Ändringen sparades inte – lagringen är full eller blockerad. Rensa sparade priser under Inställningar → Data.';
setSaveErrorHandler(() => status(SAVE_MSG, true));
function persist() { if (!save(S.st)) status(SAVE_MSG, true); }
function status(text, isError = false) {
  const s = document.getElementById('status');
  s.textContent = text; s.classList.toggle('error', isError);
}
const LOAD_MSG = 'De sparade inställningarna gick inte att läsa – förvalen används. En kopia finns kvar i webbläsaren.';
function updateOnline() {
  if (loadFailed()) { status(LOAD_MSG, true); return; }
  status(navigator.onLine ? '' : 'Offline – sparade priser visas.');
}
addEventListener('online', () => { updateOnline(); forgetTries(); refresh(); });
addEventListener('offline', () => { updateOnline(); render(); });

/* ---------- Snackbar ---------- */
let snackTimer = null;
function snackbar(text, actionText, action, ms = 5000) {
  const bar = document.getElementById('snackbar'), btn = document.getElementById('snack-action');
  document.getElementById('snack-text').textContent = text;
  btn.hidden = !actionText; btn.textContent = actionText || '';
  btn.onclick = () => { bar.hidden = true; if (action) action(); };
  bar.hidden = false;
  clearTimeout(snackTimer);
  if (ms) snackTimer = setTimeout(() => { bar.hidden = true; }, ms);
}
function withUndo(label, change) {
  const before = JSON.stringify(S.st);
  change(); persist(); render();
  snackbar(label, 'Ångra', () => { S.st = JSON.parse(before); persist(); render(); });
}

/* ---------- Router ---------- */
const VIEWS = {
  today: () => (S.bar ? viewBar() : S.prog ? viewProg() : viewToday()),
  zones: () => (S.zone ? (S.bar ? asZone(viewBar) : viewZone()) : viewZones()),
  month: () => (S.bar ? viewBar() : S.day ? viewDay(S.day) : viewMonth()),
  settings: () => (S.pedit ? viewProgEdit() : viewSettings()),
};
let view = CONFIG.startView;
function render() {
  try {
    app.dataset.view = view;
    app.replaceChildren(...[VIEWS[view]()].flat(Infinity).filter(Boolean));
  } catch (e) {   // aldrig blank skärm: felruta med väg vidare
    app.replaceChildren(errorBox(e));
  }
  for (const t of tabbar.querySelectorAll('[data-view]')) {
    const on = t.dataset.view === view;
    t.classList.toggle('on', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  }
  const tog = document.getElementById('res-tog');   // 15m/60m bredvid versionen, bara på Dag (2026-12-01)
  if (tog) { tog.hidden = view !== 'today'; for (const b of tog.querySelectorAll('[data-g]')) { const on = b.dataset.g === (S.st.graph === 'q' ? 'q' : 'h'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); } }
  const zb = document.getElementById('zone-btn');   // elområdet i toppen, tryck = nästa (2026-12-05)
  if (zb) { const z = view === 'zones' && S.zone ? S.zone : S.st.zone; zb.textContent = z; zb.className = `zone-btn zl-${z}`; zb.title = ZONE_NAMES[z]; }
  syncHistory();
}
document.getElementById('zone-btn')?.addEventListener('click', () => {
  const next = (z) => ZONES[(ZONES.indexOf(z) + 1) % ZONES.length];
  if (view === 'zones' && S.zone) { S.zone = next(S.zone); render(); refresh(); return; }   // zonsidan: bläddra bland zonerna
  S.setZone(next(S.st.zone));
});
document.getElementById('res-tog')?.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-g]'); if (!b) return;
  S.st.graph = b.dataset.g === 'q' ? 'q' : 'h'; persist(); render();
});
function errorBox(e) {
  const box = document.createElement('section'); box.className = 'card err-box';
  const h = document.createElement('h2'); h.textContent = 'Något gick fel';
  const p = document.createElement('p'); p.textContent = 'Vyn kunde inte visas. Prova att rensa sparade priser, eller gå till Inställningar.';
  const d = document.createElement('p'); d.className = 'muted small'; d.textContent = String(e?.message || e).slice(0, 200);
  const b = document.createElement('button'); b.className = 'btn-filled pill'; b.textContent = 'Rensa sparade priser'; b.dataset.act = 'pclearnow';
  const s = document.createElement('button'); s.className = 'btn-text'; s.textContent = 'Inställningar'; s.dataset.act = 'gosettings';
  box.append(h, p, d, b, s);
  return box;
}
/* ---------- Bakåt: flikar och lager i historiken, popstate stänger det översta (som Task buddy) ---------- */
let histDepth = 0, navTimer = 0, pendingView = null, ownNav = false;
function syncHistory() {
  if (ownNav) return;
  const d = layerDepth(S);
  if (d > histDepth) { for (let i = histDepth + 1; i <= d; i++) history.pushState({ app: 1, layer: topLayer(S), depth: i }, '', location.hash); histDepth = d; }
  else if (d < histDepth) {
    const k = histDepth - d; histDepth = d; ownNav = true;
    S.navPending = true; clearTimeout(navTimer);
    navTimer = setTimeout(() => { S.navPending = false; }, 400);
    history.go(-k);
  }
}
function closeLayers() { S.day = null; S.bar = null; S.prog = null; S.zone = null; S.pedit = null; S.showPwd = false; }
function go(v, push = true) {
  if (!Object.hasOwn(VIEWS, v)) v = CONFIG.startView;
  if (push && ownNav) { pendingView = v; return; }
  if (push) histDepth = Math.min(histDepth, layerDepth(S));
  if (view === 'settings' && v !== 'settings') setOpen.clear();
  view = v;
  if (location.hash !== '#' + v) {
    if (push) history.pushState({ app: 1, depth: histDepth }, '', '#' + v); else history.replaceState({ app: 1, depth: histDepth }, '', '#' + v);
  }
  render(); scrollTo(0, 0); refresh();
}
addEventListener('popstate', (e) => {
  S.navPending = false; clearTimeout(navTimer);
  const target = e.state?.depth ?? 0;
  if (ownNav) {
    ownNav = false; histDepth = target;
    if (pendingView) { const v = pendingView; pendingView = null; go(v); } else syncHistory();
    return;
  }
  if (layerDepth(S) > target) {
    while (layerDepth(S) > target && closeTop(S));
    histDepth = layerDepth(S); render(); return;
  }
  histDepth = target;
  const v = location.hash.slice(1);
  if (Object.hasOwn(VIEWS, v) && v !== view) { closeLayers(); go(v, false); }
  else syncHistory();
});
tabbar.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-view]');
  if (!t) return;
  const v = t.dataset.view;
  if (v === 'today') S.dayOff = 0; else if (v === 'month') S.month = null;   // fliken tar dig alltid till idag / denna månad
  ev.preventDefault(); closeLayers(); go(v);
});

/* ---------- Prisdata: hämta saknade månader från egen sida (högst 4 anrop åt gången, aldrig i loop) ---------- */
function visibleDays() {
  const k = today();
  if (S.day) return [S.day];
  if (view === 'month' && S.mview === 'year') { const y = S.year || Number(k.slice(0, 4)); return Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`).filter((m) => m <= k.slice(0, 7)).flatMap((m) => monthDays(m).days); }
  if (view === 'month') { const ym = S.month || k.slice(0, 7); return [ym, shiftMonth(ym, -1), shiftMonth(ym, -12)].flatMap((m) => monthDays(m).days); }
  const d = addDays(k, S.dayOff || 0);
  return [addDays(d, -1), d, addDays(d, 1), addDays(k, 1), lastYear(d)];   // + samma dag förra året
}
let fetching = false;
let again = false;
async function refresh() {
  if (fetching) { again = true; return; }   // 2026-12-08: en ny vy under hämtning hämtas efteråt
  const k = today(), hour = new Date().getHours();
  const months = [...new Set(visibleDays().map((d) => d.slice(0, 7)))];
  const zones = view === 'zones' ? [S.st.zone, ...ZONES.filter((z) => z !== S.st.zone)] : [S.st.zone];   // Zoner: alla fyra
  const todo = [];
  for (const z of zones) for (const m of months) if (needMonth(z, m, k, hour)) todo.push([z, m]);
  if (!todo.length) return;
  fetching = true;
  let changed = false;
  try {
    const res = await Promise.all(todo.slice(0, CONFIG.maxFetch).map(([z, m]) => loadMonth(z, m)));
    changed = res.includes('ok');
    if (res.includes('error') && !navigator.onLine) updateOnline();
  } finally { fetching = false; }
  if (again) { again = false; refresh(); }
  if (changed && !document.activeElement?.matches?.('input, textarea, select')) render();
  if (changed && todo.length > CONFIG.maxFetch) refresh();   // resten (varje månad försöks högst en gång per 5 min)
}
S.setZone = (z) => {
  if (!ZONES.includes(z)) return;
  S.st.zone = z;
  persist(); render(); refresh();
  snackbar(`Elområde ${z}`, null, null, 2500);
};

/* ---------- Klick: en hanterare, data-act på elementet ---------- */
const program = () => S.st.programs.find((x) => x.id === S.pedit);
app.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-act]');
  if (!t || (S.navPending && ev.isTrusted)) return;
  if (t.tagName === 'INPUT' || t.tagName === 'SELECT') return;   // fält hanteras av change
  const { act, id } = t.dataset;
  switch (act) {
    case 'tmtog': S.tmOpen = !S.tmOpen; break;
    case 'tday': S.dayOff = id === '0' ? 0 : Math.min(0, S.dayOff + Number(id)); break;   // Dag: pilar och svep, bakåt hur långt som helst, framåt till idag (imorgon står under idag)
    case 'bar': { const i = Number(t.dataset.i), k = t.dataset.k; if (!validDate(k) || !Number.isInteger(i)) return; S.bar = { k, i }; break; }
    case 'barclose': S.bar = null; break;
    case 'prog': S.prog = id; break;
    case 'progclose': S.prog = null; break;
    case 'zone': if (!ZONES.includes(id)) return; S.zone = id; S.dayOff = 0; render(); scrollTo(0, 0); return;
    case 'zoneclose': S.zone = null; break;
    case 'zonemine': if (!ZONES.includes(id)) return; S.zone = null; S.setZone(id); scrollTo(0, 0); return;
    case 'day': if (!validDate(t.dataset.k)) return; S.day = t.dataset.k; render(); scrollTo(0, 0); refresh(); return;
    case 'dayclose': S.day = null; break;
    case 'mview': S.mview = S.mview === 'year' ? null : 'year'; S.year = null; render(); refresh(); return;   // 2026-12-08: Månad/År
    case 'year': { const cy = Number(today().slice(0, 4)); S.year = id === '0' ? cy : Math.min(cy, (S.year || cy) + Number(id)); render(); refresh(); return; }
    case 'ymonth': if (!/^\d{4}-\d\d$/.test(id || '')) return; S.mview = null; S.month = id; render(); refresh(); return;
    case 'month': { const cur = today().slice(0, 7); S.month = id === '0' ? cur : shiftMonth(S.month || cur, Number(id)); if (S.month > cur) S.month = cur; render(); refresh(); return; }
    case 'pedit': {   // från Inställningar, eller från planens lager (då byts flik)
      if (!S.st.programs.some((x) => x.id === id)) return;
      if (view !== 'settings') { closeLayers(); go('settings'); }
      S.pedit = id; render(); scrollTo(0, 0); return;
    }
    case 'peditclose': S.pedit = null; break;
    case 'padd': {
      if (S.st.programs.length >= LIM.programs) { snackbar(`Högst ${LIM.programs} program`, null, null, 3000); return; }
      const p = { id: uid(), name: 'Nytt program', minutes: 60, from: '18:00', to: '23:00', days: [0, 1, 2, 3, 4, 5, 6] };
      S.st.programs.push(p); persist(); S.pedit = p.id; render(); scrollTo(0, 0); document.getElementById('pe-name')?.select(); return;
    }
    case 'pdel': {
      const p = S.st.programs.find((x) => x.id === id); if (!p) return;
      S.pedit = null;
      withUndo(`${p.name} togs bort`, () => { S.st.programs = S.st.programs.filter((x) => x !== p); });
      return;
    }
    case 'pclear': case 'pclearnow':
      clearPrices(); forgetTries();
      snackbar('Sparade priser rensade – hämtas igen', null, null, 3000);
      if (act === 'pclearnow') { render(); refresh(); return; }
      refresh(); break;
    case 'gosettings': closeLayers(); go('settings'); return;
    case 'install':
      if (S.installPrompt) { S.installPrompt.prompt(); S.installPrompt.userChoice.finally(() => { S.installPrompt = null; render(); }); }
      return;
    case 'wipe': document.getElementById('confirm-dialog').showModal(); return;
    case 'import': openImport(document.getElementById('import-text').value); return;
    case 'backupsave': saveBackup(); return;
    case 'pwdset': rememberPassword(); return;
    case 'pwdcopy': copyPassword(); return;
    case 'pwdown': ownPassword(); return;
    case 'pwdshow': S.showPwd = !S.showPwd; break;
    default: return;
  }
  render();
});
app.addEventListener('toggle', (ev) => {
  const d = ev.target;
  if (d instanceof HTMLDetailsElement && d.dataset.sec) { if (d.open) setOpen.add(d.dataset.sec); else setOpen.delete(d.dataset.sec); }
}, true);
// Fält sparas när de ändras. Ogiltigt → det gamla värdet tillbaka.
const numVal = (v) => { const n = Number(String(v).replace(',', '.').replace('−', '-')); return v !== '' && Number.isFinite(n) ? n : null; };
app.addEventListener('change', (ev) => {
  const t = ev.target, st = S.st, p = program();
  const setP = (patch) => {   // program: ändra, validera, spara
    if (!p) return;
    const next = cleanProgram({ ...p, ...patch });
    if (!next) { document.getElementById('pe-error').textContent = 'Ogiltigt värde.'; render(); return; }
    Object.keys(p).forEach((k) => delete p[k]); Object.assign(p, next); persist(); render();
  };
  switch (t.dataset.act) {
    case 'importfile': readBackup(t); return;
    case 'run': { const v = Number(t.value); if (v >= 1 && v <= 6) { st.run = v; persist(); render(); } return; }
    case 'graph': st.graph = t.value === 'q' ? 'q' : 'h'; break;
    case 'mode': st.mode = t.value === 'total' ? 'total' : 'spot'; break;
    case 'fixed': { const v = numVal(t.value); st.fixed = v != null && v >= 0 && v <= 1000 ? Math.round(v * 10) / 10 : null; break; }
    case 'markup': { const v = numVal(t.value); if (v != null && v >= -100 && v <= 500) st.markup = Math.round(v * 10) / 10; break; }
    case 'tax': { const v = numVal(t.value); if (v != null && v >= 0 && v <= 200) st.tax = Math.round(v * 10) / 10; break; }
    case 'vat': st.vat = t.checked; break;
    case 'kwh': { const v = numVal(t.value); if (v == null || t.value.trim() === '') delete st.kwh; else if (v >= 1 && v <= 20000) st.kwh = Math.round(v); break; }
    case 'margin': { const v = Number(t.value); if (v >= 0 && v <= 50) st.margin = v; break; }
    case 'billing': if (BILLING.includes(t.value)) st.billing = t.value; break;
    case 'res': st.res = t.value === 'h' ? 'h' : 'q'; break;
    case 'theme': st.theme = ['light', 'dark'].includes(t.value) ? t.value : 'system'; applyTheme(); break;
    case 'lang': self.I18N.setLang(t.value); return;
    case 'bkremind': if (['week', 'month', 'off'].includes(t.value)) { st.backup.remind = t.value; st.backup.asked = null; } break;
    case 'pname': { const v = cleanText(t.value, LIM.name); if (v) setP({ name: v }); else t.value = p?.name || ''; return; }
    case 'pmin': setP({ minutes: Number(t.value) }); return;
    case 'pfrom': setP({ from: t.value }); return;
    case 'pto': setP({ to: t.value }); return;
    case 'pday': {
      if (!p) return;
      const i = Number(t.dataset.i), days = new Set(p.days);
      if (t.checked) days.add(i); else days.delete(i);
      if (!days.size) { t.checked = true; document.getElementById('pe-error').textContent = 'Minst en dag.'; return; }
      setP({ days: [...days] }); return;
    }
    case 'pnote': { const v = cleanText(t.value, LIM.note); setP({ note: v || undefined }); return; }
    case 'pkw': { const v = numVal(t.value); if (t.value === '') { setP({ kw: undefined }); return; } if (v != null && v > 0 && v <= 50) setP({ kw: v }); else { document.getElementById('pe-error').textContent = 'kW: 0,1–50.'; } return; }
    default: return;
  }
  persist(); render();
});

/* ---------- Svep: i Månad byter månad var som helst ovanför menyn; i menyn byter flik ---------- */
(() => {
  let t0 = null;
  const skip = (n) => !n?.closest || n.closest('nav, dialog, input, select, textarea, [contenteditable], .no-swipe');
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; t0 = e.touches.length === 1 && !skip(e.target) && (view === 'month' || (view === 'today' && !S.prog) || (view === 'zones' && S.zone)) ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!t0 || S.day || S.bar) { t0 = null; return; }
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y; t0 = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const act = view === 'month' ? (S.mview === 'year' ? 'year' : 'month') : view === 'today' || (view === 'zones' && S.zone) ? 'tday' : null;   // zonsidan som Dag (2026-12-05)
    if (act) app.querySelector(`[data-act="${act}"][data-id="${dx < 0 ? 1 : -1}"]`)?.click();
  });
})();
(function navSwipe(nav) {
  let t0 = null;
  nav.addEventListener('touchstart', (e) => { const t = e.touches[0]; t0 = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
  nav.addEventListener('touchend', (e) => {
    if (!t0) return;
    const t = e.changedTouches[0], dx = t.clientX - t0.x, dy = t.clientY - t0.y; t0 = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    const items = [...nav.querySelectorAll('.tab')];
    items[items.findIndex((x) => x.matches('.on')) + (dx > 0 ? 1 : -1)]?.click();
  }, { passive: true });
})(tabbar);

/* ---------- Installera, visas igen, service worker ---------- */
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installPrompt = e; if (view === 'settings') render(); });
let filePick = false;
app.addEventListener('click', (ev) => { if (ev.target.id === 'import-file') filePick = true; }, true);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (filePick) { filePick = false; return; }
  if (!document.activeElement?.matches?.('input, textarea, select')) render();
  refresh();
  setTimeout(maybeAskBackup, 300);
});
// Planen och "nu" följer klockan: ny kvart → rita om (bara när inget fält har fokus).
// Omritning exakt på kvartsslaget (:00, :15, :30, :45) så att "Nu" och priset byter direkt; vänta om man skriver eller har en dialog öppen.
const idle = () => document.visibilityState === 'visible' && !document.activeElement?.matches?.('input, textarea, select') && !document.querySelector('dialog[open]');
(function quarterTick() {
  const Q = 15 * 60000, wait = Q - (Date.now() % Q) + 500;   // +0,5 s så att nya kvarten säkert har börjat
  setTimeout(() => { if (idle()) render(); quarterTick(); }, wait);
})();
setInterval(() => { if (idle()) render(); }, 60000);   // reserv: om något väntat (fält, dialog) eller telefonen sovit

applyTheme();
updateOnline();
go((performance.getEntriesByType('navigation')[0]?.type === 'reload') ? location.hash.slice(1) : 'today', false);   // 2026-12-01: ny start → alltid vänstra fliken; bara omladdning (språkbyte, ny version) behåller fliken
initData({ persist, render, status, snackbar, view: () => view, refresh });
setTimeout(maybeAskBackup, 800);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register(window.trustedTypes ? trustedTypes.createPolicy('sw', { createScriptURL: (u) => (u === 'sw.js' ? u : '') }).createScriptURL('sw.js') : 'sw.js', { updateViaCache: 'none' }).catch(() => { /* appen fungerar ändå */ });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) snackbar('Ny version finns', 'Ladda om', () => location.reload(), 0); });
}

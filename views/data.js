// Power buddy – export/import, backup-fil och backup-påminnelse (U5, bara inställningar och program). ES-modul, samma mönster som Task buddy/views/data.js.
// app.js anropar initData() med sina hjälpfunktioner så att modulen aldrig importerar app.js (bygget stöder inte cirkulära importer).
import { defaults, save, addDays, exportText, importText, MAX_IMPORT_CHARS, ownKeys, clearPrices, hasSettings, lookupZone, ZONES, ZONE_NAMES } from '../store.js';
import { today, S, shortDate, el } from '../ui.js';
const { lang, setLang, chosen: langChosen, LANGS } = self.I18N;

let persist, render, status, snackbar, currentView, refresh;
const errText = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
const $ = (id) => document.getElementById(id);

/* ---------- Export/import (U5) ---------- */
let pendingImport = null;
export function startImport(text) {
  const r = importText(text);
  errText('import-error', '');
  if (r.error) { importError(r.error); return; }
  pendingImport = r.data;
  $('imp-sum').textContent = `${r.programs} program` + (r.exported ? `. Exporterad ${r.exported}.` : '.') + (r.skipped ? ` ${r.skipped} ogiltiga hoppas över.` : '');
  $('import-dialog').showModal();
}
const BACKUP_MSG = {
  saved: 'Backup-filen sparades',
  busy: 'Ett sparfönster är redan öppet',
  declined: 'Ingen fil sparades',
  fallback: 'Backup-filen laddas ner',
  error: 'Kunde inte spara filen',
  nocrypto: 'Den här webbläsaren kan inte kryptera – ingen fil sparades',
};
/* ---------- Remembered backup password (optional) ----------
   Kept only on this device under pb.pwd – never in pb.settings, so never inside a backup file. The data in localStorage is
   plain anyway; the password protects the file once it leaves the device. Radera all data forgets it too. */
const PWD_KEY = 'pb.pwd', SLUG = 'power-buddy';
// 2026-11-15: koden skapas av appen (generatePassword: 16 tecken, kryptografisk slump) och sparas på enheten. Egen kod går att välja (ownPassword), med samma krav.
export function savedPassword() {
  try { let p = localStorage.getItem(PWD_KEY); if (!p) { p = Backup.generatePassword(); localStorage.setItem(PWD_KEY, p); } return p; } catch { return ''; }
}
// Byta kod (2026-11-15): fråga först – gamla backup-filer öppnas bara med den gamla koden. Efteråt: spara en ny backup.
function sureNewCode() {
  const d = document.getElementById('newcode-dialog');
  if (!d || typeof d.showModal !== 'function') return Promise.resolve('ok');
  return new Promise((res) => { d.addEventListener('close', () => res(d.returnValue === 'ok' || d.returnValue === 'save' ? d.returnValue : ''), { once: true }); d.returnValue = ''; d.showModal(); });
}
const afterNewCode = (msg, how) => how === 'save' ? saveBackup() : snackbar(msg + ' Spara en ny backup nu.', 'Spara backup', () => saveBackup(), 10000);
export async function rememberPassword() {
  const how = await sureNewCode(); if (!how) return;
  const p = Backup.generatePassword();
  try { localStorage.setItem(PWD_KEY, p); } catch { snackbar('Kunde inte spara koden', null, null, 3000); return; }
  S.showPwd = true; render();
  afterNewCode('Ny kod skapad.', how);
}
// Egen kod (2026-11-15): samma krav som den skapade (checkPassword: 16+ tecken, stor och liten bokstav, siffra, specialtecken).
export async function ownPassword() {
  const how = await sureNewCode(); if (!how) return;
  const wait = Backup.askPassword('export');   // sets the dialog texts synchronously; ours replace them
  const set = (id, t) => { const n = document.getElementById(id); if (n) n.textContent = t; };
  set('pw-title', 'Välj egen kod'); set('pw-text', 'Koden låser dina backup-filer och sparas på den här enheten.'); set('pw-ok', 'Spara kod');
  const a = await wait; if (!a) return;
  try { localStorage.setItem(PWD_KEY, a.pwd); } catch { snackbar('Kunde inte spara koden', null, null, 3000); return; }
  S.showPwd = false; render();
  afterNewCode('Din egen kod är sparad.', how);
}
export function copyPassword() {
  const p = savedPassword();
  if (!p || !navigator.clipboard) { snackbar('Kunde inte kopiera – tryck Visa och skriv av koden', null, null, 4000); return; }
  navigator.clipboard.writeText(p).then(() => snackbar('Koden är kopierad', null, null, 3000), () => snackbar('Kunde inte kopiera – tryck Visa och skriv av koden', null, null, 4000));
}
// On by default: the password typed in the backup dialog (save or read) is kept, so the question never comes again.
// Off (pb.pwdoff = 1): forgets it and asks every time, as before.
const OFF_KEY = 'pb.pwdoff';
export function rememberOn() { return true; }   // koden sparas alltid (2026-11-15)
export function setRemember(on) {
  try { if (on) localStorage.removeItem(OFF_KEY); else { localStorage.setItem(OFF_KEY, '1'); localStorage.removeItem(PWD_KEY); } } catch { /* blocked */ }
  render();
}
// En backup som lästs in med en annan kod: den koden används sedan (en kod att hålla reda på, t.ex. på en ny telefon).
function keep(pwd) {
  if (!pwd || pwd === savedPassword()) return;
  try { localStorage.setItem(PWD_KEY, pwd); } catch { return; }
  render(); snackbar('Koden från filen används nu för nya backuper.', null, null, 4000);
}
let busy = false;
export async function saveBackup() {
  const pwd = savedPassword();
  let r;
  if (pwd) {   // one tap: encrypt with the remembered password, no dialog
    if (busy) return; busy = true;
    try {
      snackbar('Krypterar backup…', null, null, 2000);
      r = await Backup.save({ slug: SLUG, today: today(), text: await Backup.encrypt(exportText(S.st, today()), pwd, SLUG) });
    } catch (e) { r = 'error'; if (!Backup.lastError) Backup.note(e); } finally { busy = false; }
  } else if (!rememberOn()) r = await Backup.saveWithPassword({ slug: SLUG, today: today(), text: exportText(S.st, today()) });
  else {   // first time: the usual dialog, then the password is kept
    if (busy) return; busy = true;
    try {
      const a = await Backup.askPassword('export', async (p) => ({ env: await Backup.encrypt(exportText(S.st, today()), p, SLUG) }));
      if (!a) r = 'cancelled';
      else { keep(a.pwd); r = await Backup.save({ slug: SLUG, today: today(), text: a.value.env }); if (r === 'saved' || r === 'fallback') snackbar('Backup sparad. Lösenordet är sparat på enheten – nästa gång räcker ett tryck.', null, null, 5000); }
    } catch (e) { r = 'error'; if (!Backup.lastError) Backup.note(e); } finally { busy = false; }
    if (r === 'saved' || r === 'fallback') { S.st.backup.last = today(); S.st.backup.asked = null; persist(); if (currentView() === 'settings') render(); return; }
  }
  if (r === 'saved' || r === 'fallback') {
    S.st.backup.last = today(); S.st.backup.asked = null; persist();
    if (currentView() === 'settings') render();
  }
  if (BACKUP_MSG[r]) snackbar(BACKUP_MSG[r] + (r === 'error' && Backup.lastError ? ` (${Backup.lastError})` : ''), null, null, r === 'error' ? 8000 : 4000);
}
/* ---------- Backup-påminnelse ---------- */
// Förfallen när det gått en vecka/månad sedan senaste backup (eller sedan första posten). "Inte nu" frågar igen om 3 dagar.
// Visas högst en gång per session, aldrig utan data och aldrig när ett lager eller en dialog är öppen.
let backupAsked = false;
export const hasData = () => true;   // inställningar och program finns alltid
function backupDue() {
  const b = S.st.backup, days = b.remind === 'week' ? 7 : b.remind === 'month' ? 30 : 0;
  if (!days || !hasData()) return false;
  if (!b.last) { b.last = today(); persist(); return false; }   // räknas från första start
  if (addDays(b.last, days) > today()) return false;
  return !(b.asked && addDays(b.asked, 3) > today());
}
export function maybeAskBackup() {
  if (backupAsked || S.day || S.bar || S.prog || S.pedit || document.querySelector('dialog[open]') || !backupDue()) return;
  backupAsked = true;
  const last = S.st.backup.last;
  $('bk-sum').textContent = last
    ? `Senaste backup: ${shortDate(last)}. Spara en ny så att du inte tappar din data.`
    : 'Du har inte sparat någon backup än. Spara en så att du inte tappar din data.';
  $('backup-dialog').showModal();
}
// The error is scrolled into view (in an artifact the page can be taller than the screen).
function importError(msg) {
  errText('import-error', msg);
  try { $('import-error')?.scrollIntoView({ block: 'center' }); } catch { /* old browser */ }
}
export async function readBackup(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  // Read before the field is cleared: some mobile browsers drop access to the chosen file when the input is reset.
  let r;
  try { r = await Backup.read(file, MAX_IMPORT_CHARS); } catch { r = { error: 'Kunde inte läsa filen.' }; }
  input.value = '';
  if (r.error) { importError(r.error); return; }
  openImport(r.text);
}
// Encrypted backup: an envelope asks for the password, then the same checks as plain text.
export async function openImport(text) {
  const pwd = savedPassword();   // the remembered password first; another password → the usual question
  if (pwd && Backup.isEncrypted(text)) {
    let t; try { t = await Backup.decrypt(text, pwd, SLUG, MAX_IMPORT_CHARS); } catch { t = null; }
    if (t && typeof t.text === 'string') { startImport(t.text); noteUnlocked(); return; }
  }
  if (rememberOn() && Backup.isEncrypted(text)) {   // ask, and keep the password that opened the file
    const wait = Backup.askPassword('import', (p) => Backup.decrypt(text, p, SLUG, MAX_IMPORT_CHARS));
    if (pwd) noteWrongSaved();
    const a = await wait;
    if (!a) return;
    if (a.value?.error) { importError(a.value.error); return; }
    keep(a.pwd); startImport(a.value.text); return;
  }
  const r = await Backup.openText(text, SLUG, MAX_IMPORT_CHARS);
  if (r.cancelled) return;
  if (r.error) { importError(r.error); return; }
  startImport(r.text);
}

/* ---------- Välkommen (2 steg): språk, sedan elområde via postnummer eller val ----------
   Visas tills ett elområde är valt (pb.settings finns). Postnumret sparas aldrig – bara vald zon. Koden till backup-filerna skapas automatiskt. */
let welcomeDlg = null;
function autoPassword() { if (!savedPassword() && rememberOn()) try { localStorage.setItem(PWD_KEY, Backup.generatePassword()); } catch { /* blocked */ } }
// Postnummerrutan (välkomstrutan och Inställningar → Elområde). onPick(zone) när användaren bekräftar.
export function zonePicker(onPick, current = null) {
  const out = el('div', { class: 'pc-out', role: 'status' });
  const inp = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'postal-code', maxlength: 6, placeholder: 't.ex. 853 50', 'aria-label': 'Postnummer', class: 'pc-in' });
  const look = () => {
    const r = lookupZone(inp.value, self.PB_ZONES);
    if (!r) { out.replaceChildren(el('p', { class: 'import-error small', text: 'Skriv fem siffror, t.ex. 853 50.' })); return; }
    const pc = inp.value.replace(/\s+/g, '').slice(0, 3);
    out.replaceChildren(...[el('p', { text: `Postnummer ${pc} xx ligger troligen i ${r.zone} (${ZONE_NAMES[r.zone]}). Stämmer det?` }),
      r.near ? el('p', { class: 'muted small', text: `Ligger nära gränsen mellan ${[r.zone, r.near].sort().join(' och ')} – kolla elområdet på din elräkning.` }) : null,
      el('div', { class: 'pc-actions' },
        Object.assign(el('button', { type: 'button', class: 'btn-text', text: 'Välj själv' }), { onclick: () => { out.replaceChildren(); zones.querySelector('button')?.focus(); } }),
        Object.assign(el('button', { type: 'button', class: 'btn-filled pill', text: 'Ja' }), { onclick: () => { inp.value = ''; onPick(r.zone); } }))].filter(Boolean));
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); look(); } });
  const zones = el('div', { class: 'zone-btns', role: 'group', 'aria-label': 'Elområde' }, ZONES.map((z) =>
    Object.assign(el('button', { type: 'button', class: 'zone-btn' + (z === current ? ' on' : ''), 'aria-pressed': String(z === current) }, el('b', { text: z }), el('span', { text: ZONE_NAMES[z] })), { onclick: () => onPick(z) })));
  return el('div', { class: 'zone-pick' },
    el('div', { class: 'pick-row' }, inp, Object.assign(el('button', { type: 'button', class: 'weigh-save', text: 'Sök' }), { onclick: look })),
    out, el('p', { class: 'muted small', text: 'Eller välj själv:' }), zones,
    el('p', { class: 'muted small', text: 'Postnumret sparas inte och skickas ingenstans – uppslaget görs i appen.' }));
}
function fillWelcome() {
  const step = !langChosen() ? 1 : S.wstep === 3 ? 3 : 2;
  const err = el('p', { class: 'import-error small', role: 'alert' });
  const file = el('input', { type: 'file', accept: '.txt,.json' });
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; if (!f) return;
    let r; try { r = await Backup.read(f, MAX_IMPORT_CHARS); } catch { r = { error: 'Kunde inte läsa filen.' }; }
    file.value = ''; err.textContent = r.error || '';
    if (!r.error) { setLang(lang(), false); openImport(r.text); }
  });
  const cur = lang();
  const segs = el('div', { class: 'segs', role: 'group', 'aria-label': 'Språk' }, Object.entries(LANGS).map(([k, name]) => {
    const b = el('button', { type: 'button', class: 'seg' + (k === cur ? ' on' : ''), lang: k, 'aria-pressed': String(k === cur), text: name, 'data-no-tr': '' });
    b.addEventListener('click', () => { setLang(k); fillWelcome(); });   // byter språket laddas sidan om och rutan visar steg 2
    return b;
  }));
  welcomeDlg.replaceChildren(...[
    el('h2', { id: 'wl-title', text: 'Välkommen!' }),
    el('p', { class: 'muted small', text: `Steg ${step} av 3` }),
    step === 1 ? [el('p', { text: 'Välj språk.' }), segs] : step === 3 ? billingStep() : [
      el('p', { text: 'Vilket elområde bor du i? Skriv ditt postnummer, eller välj själv.' }),
      zonePicker((z) => { S.st.zone = z; S.wstep = 3; fillWelcome(); }, null),
      el('p', { class: 'muted small', text: 'Har du använt appen förut? Läs in din backup-fil för att få tillbaka inställningar och program.' }),
      el('div', { class: 'welcome-actions' }, el('label', { class: 'btn-file' }, 'Jag har en backup-fil', file))],
    err].flat().filter(Boolean));
}
// Steg 3: hur elen debiteras. Inget förval (beslut 2026-11-28) – Klar går först när något är valt.
const BILL = [['month', 'Månadssnitt', 'Rörligt månadspris – det vanligaste avtalet.'], ['quarter', 'Per kvart', 'Rörligt pris per kvart (kvartspris).'],
  ['hour', 'Per timme', 'Rörligt pris per timme – planen visar hela timmar.'], ['fixed', 'Fast pris', 'Bundet pris.']];
function billingStep() {
  let pick = null;
  const opts = el('div', { class: 'bill-opts', role: 'radiogroup', 'aria-label': 'Hur debiteras din el?' }, BILL.map(([v, name, hint]) => {
    const inp = el('input', { type: 'radio', name: 'bill', value: v, checked: v === pick });
    inp.addEventListener('change', () => { pick = v; done.disabled = false; });
    return el('label', { class: 'bill-opt' }, inp, el('span', {}, el('b', { text: name }), el('small', { class: 'muted', text: hint })));
  }));
  const done = Object.assign(el('button', { type: 'button', class: 'btn-filled pill', text: 'Klar', disabled: true }), { onclick: () => {
    if (!pick) return;
    S.st.billing = pick; S.wstep = null; persist(); welcomeDlg.close(); render(); refresh();
  } });
  const back = Object.assign(el('button', { type: 'button', class: 'btn-text', text: 'Tillbaka' }), { onclick: () => { S.wstep = 2; fillWelcome(); } });
  return [el('p', { text: `Elområde: ${S.st.zone} ${ZONE_NAMES[S.st.zone]}` }), el('p', { text: 'Hur debiteras din el?' }), opts,
    el('p', { class: 'muted small', text: 'Står på elräkningen eller i avtalet. Vet du inte: de flesta har Månadssnitt. Kan ändras under Inställningar.' }),
    el('div', { class: 'dlg-actions' }, back, done)];
}
export function welcomeCheck() {
  autoPassword();
  if (hasSettings() || welcomeDlg?.open || typeof HTMLDialogElement !== 'function') return;
  const other = document.querySelector('dialog[open]');
  if (other) { other.addEventListener('close', () => setTimeout(welcomeCheck, 0), { once: true }); return; }
  if (!welcomeDlg) {
    welcomeDlg = el('dialog', { class: 'welcome', 'aria-labelledby': 'wl-title' });
    welcomeDlg.addEventListener('cancel', (e) => e.preventDefault());   // inte Esc/Bakåt: språk och elområde först
    document.body.append(welcomeDlg);
  }
  fillWelcome();
  welcomeDlg.showModal();
}
function closeWelcome() { if (welcomeDlg?.open) welcomeDlg.close(); }
// Point 2: the user is told when the remembered password opened the file, and when it did not fit.
function noteUnlocked() { const s = document.getElementById('imp-sum'); if (s && document.getElementById('import-dialog')?.open) s.textContent += ' Backupen låstes upp med det sparade lösenordet.'; }
function noteWrongSaved() { const n = document.getElementById('pw-text'); if (n) n.textContent = 'Det sparade lösenordet passade inte till den här filen. Skriv lösenordet du valde när du sparade den.'; }

// Visa lösenord: ett fält räcker (som i KeePass) – Upprepa döljs och följer det första. Görs här, backup.js är delad.
function oneFieldWhenShown() {
  const $id = (id) => document.getElementById(id);
  const dlg = $id('pw-dialog'), show = $id('pw-show'), p1 = $id('pw-1'), p2 = $id('pw-2'), row = $id('pw-2-row'), gen = $id('pw-gen');
  if (!dlg || !show || !p1 || !p2 || !row) return;
  let one = false;   // true while Upprepa is hidden by us (only when saving – reading never shows it)
  const apply = () => {
    if (show.checked && !row.hidden) { one = true; row.hidden = true; p2.value = p1.value; }
    else if (!show.checked && one) { one = false; row.hidden = false; }
  };
  // Sparas lösenordet (Kom ihåg på): påminn om att inte återanvända ett lösenord – det ligger i klartext på enheten.
  const warn = () => { const w = $id('pw-warn'); if (w && !row.hidden && rememberOn() && !w.textContent.includes('annanstans')) w.textContent += (w.textContent ? ' ' : '') + 'Använd ett nytt lösenord som du inte har någon annanstans – det sparas på den här enheten.'; };
  new MutationObserver(() => { if (dlg.open) { one = false; warn(); } }).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  show.addEventListener('change', apply);
  gen?.addEventListener('click', () => setTimeout(apply, 0));   // the generator ticks Visa itself
  p1.addEventListener('input', () => { if (one) p2.value = p1.value; });
}
export function initData(ctx) {
  ({ persist, render, status, snackbar, view: currentView, refresh } = ctx);
  $('bk-ok').addEventListener('click', () => { saveBackup(); });
  $('bk-later').addEventListener('click', () => { S.st.backup.asked = today(); persist(); });
  $('imp-ok').addEventListener('click', () => {
    const next = pendingImport;
    pendingImport = null;
    if (!next) return;
    if (!save(next)) { status('Kunde inte spara – lagringen är full eller blockerad. Inget ändrades.', true); return; }
    const before = S.st;
    S.st = next; S.day = S.bar = S.prog = S.pedit = null;
    applyTheme(); render(); closeWelcome(); refresh();
    snackbar('Inställningarna är inlästa', 'Ångra', () => { S.st = before; persist(); applyTheme(); render(); });
  });
  // Radera all data: alla pb.-nycklar (inställningar, priser, kod, språk) och inget annat.
  $('cd-ok').addEventListener('click', () => {
    for (const k of ownKeys('pb.')) try { localStorage.removeItem(k); } catch { /* blocked */ }
    clearPrices();
    S.st = defaults(); S.day = S.bar = S.prog = S.pedit = null;
    applyTheme(); render();
    snackbar('All data är raderad', null, null, 3000);
    setTimeout(welcomeCheck, 0);
  });
  oneFieldWhenShown();
  welcomeCheck();
}
// Tema: system / ljust / mörkt (data-theme på <html>).
export function applyTheme() {
  const t = S.st.theme;
  if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
}

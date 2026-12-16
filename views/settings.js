// Vy: Inställningar – hopfällbara grupper (som Task buddy): Program, Pris, Allmänt (språk, tema, elområde, data, hjälp, alla mina appar).
// Lager: redigera ett program (S.pedit).
import { stats, addDays, storageUsed, STORAGE_QUOTA, ZONE_NAMES, BILLING, LIM, ownKeys, PRICE_PREFIX, TAX_DEFAULT } from '../store.js';
import { S, setOpen, el, today, shortDate, ore } from '../ui.js';
import { hasData, savedPassword, zonePicker } from './data.js';
import { durText, source, updated, daySlots } from './today.js';

const WD = ['mån', 'tis', 'ons', 'tor', 'fre', 'lör', 'sön'];
const TIMES = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`);
const LENS = Array.from({ length: 48 }, (_, i) => (i + 1) * 15);
export const daysText = (d) => (d.length === 7 ? 'alla dagar' : d.length === 5 && d.every((x) => x < 5) ? 'vardagar' : d.length === 2 && d[0] === 5 && d[1] === 6 ? 'helger' : d.map((x) => WD[x]).join(', '));

// In-app manual: <template id="help-tpl"> i index.html (byggd från docs/MANUAL.md), klonas – tolkas aldrig som HTML-text.
function helpCard() {
  const frag = document.importNode((document.getElementById(self.I18N.lang() === 'en' ? 'help-tpl-en' : 'help-tpl') || document.getElementById('help-tpl')).content, true);
  const sec = frag.querySelector('.help');
  const wrap = el('details', { class: 'card set-sec help help-wrap', 'data-sec': 'help', open: setOpen.has('help') },
    el('summary', { class: 'help-title' }, el('span', { class: 'set-title', text: 'Hjälp och manual' }), el('span', { class: 'set-hint', text: 'Så funkar appen' })));
  if (sec) { sec.querySelector('h2')?.remove(); wrap.append(...sec.childNodes); }
  return wrap;
}
// Alla mina appar (STANDARD 8). el() släpper inte igenom href, så de fasta adresserna sätts med Object.assign (aldrig data).
function appsList() {
  return el('div', { class: 'dl-src' }, self.appsRows('Power-buddy'),
  el('p', { class: 'small', text: 'Spara som app: Android (Chrome) – tryck ⋮ och välj Installera app. iPhone (Safari) – tryck Dela och välj Lägg till på hemskärmen.' }),
  el('p', { class: 'muted small', text: 'Ladda ner (HTML) ger hela appen i en enda fil. Priserna hämtas från appens sida, så filen visar bara priser den redan har sparat när den öppnas utan nät.' }));
}
function pwdBox() {
  const p = savedPassword();
  return el('div', { class: 'pwd-card' },
    el('div', { class: 'pwd-head' }, el('span', { text: '🔑 Din kod' }),
      el('button', { class: 'link', 'data-act': 'pwdshow', 'aria-pressed': S.showPwd ? 'true' : 'false', text: S.showPwd ? 'Dölj' : 'Visa' }),
      el('button', { class: 'link', 'data-act': 'pwdcopy', text: 'Kopiera' }),
      el('button', { class: 'link', 'data-act': 'pwdset', text: 'Ny kod' })),
    S.showPwd && p ? el('p', { class: 'pwd-show', text: p }) : null,
    el('p', { class: 'muted small pwd-note', text: 'Backupen låses med koden. Spara den i din lösenordshanterare.' }));
}
const sel = (act, label, opts, val) => el('label', { class: 'goal-row' }, el('span', { text: label }),
  el('select', { 'data-act': act, 'aria-label': label }, opts.map(([v, l]) => el('option', { value: v, selected: String(v) === String(val), text: l }))));
const numIn = (act, label, val, step = '0.1') => el('label', { class: 'goal-row' }, el('span', { text: label }),
  el('input', { type: 'number', inputmode: 'decimal', step, value: String(val), 'data-act': act, 'aria-label': label, class: 'num-in' }));

export const BILLING_NAMES = { quarter: 'Per kvart', hour: 'Per timme', month: 'Månadssnitt', fixed: 'Fast pris' };
export const billingSel = () => sel('billing', 'Hur debiteras din el?', BILLING.map((b) => [b, BILLING_NAMES[b]]), S.st.billing);
// Profilhuvud (Design v6, mönster från Instagram): appens ikon i en ring och tre tal – snitt och lägsta idag i ditt område, antal program.
function profile() {
  const sl = daySlots(today()), s = stats(sl.map((x) => x.p)), st = S.st;
  const ico = self.Glass ? self.Glass.icon('bolt') : null;
  return el('section', { class: 'g-profile', 'aria-label': 'Översikt' },
    el('div', { class: 'g-avatar', 'aria-hidden': 'true' }, el('span', {}, ico || '⚡')),
    el('div', { class: 'g-pstats' },
      el('div', {}, el('b', { text: s ? ore(s.mean) : '–', 'data-no-tr': '' }), el('span', { text: 'snitt idag' })),
      el('div', {}, el('b', { text: s ? ore(s.min) : '–', 'data-no-tr': '' }), el('span', { text: 'lägst idag' })),
      el('div', {}, el('b', { text: String(st.programs.length), 'data-no-tr': '' }), el('span', { text: 'program' }))),
    el('p', { class: 'g-pname' }, el('b', { text: 'Power buddy' }), el('span', { text: `${st.zone} ${ZONE_NAMES[st.zone]} · öre/kWh` })));
}
export function viewSettings() {
  const st = S.st;
  const sec = (id, title, hint, ...kids) => el('details', { class: 'card set-sec', 'data-sec': id, open: setOpen.has(id) },
    el('summary', {}, el('span', { class: 'set-title', text: title }), hint ? el('span', { class: 'set-hint', text: hint }) : null),
    el('div', { class: 'set-body' }, kids));
  const group = (id, title, hint, ...kids) => el('details', { class: 'set-group-wrap', 'data-sec': 'g-' + id, open: setOpen.has('g-' + id) },
    el('summary', { class: 'set-group' }, el('span', { class: 'set-gtitle', text: title }), el('span', { class: 'set-hint', text: hint })), kids);
  const last = st.backup.last, old = !last || addDays(last, 30) <= today();
  const used = storageUsed(), mb = (n) => (n / 1e6).toLocaleString('sv-SE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const priceMonths = ownKeys(PRICE_PREFIX).length;
  let installed = false;
  try { installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { /* old browser */ }
  return [
    el('h1', { class: 'view-title', text: 'Inställningar' }),
    profile(),
    group('prog', 'Program', st.programs.length ? st.programs.map((p) => p.name).join(', ') : 'Inga',
      el('section', { class: 'card set-sec' }, el('div', { class: 'set-body' },
        el('p', { class: 'muted small', text: 'Det appen planerar. Startfönstret är när du kan trycka på start – inte när maskinen får gå.' }),
        st.programs.length ? el('ul', { class: 'prog-list' }, st.programs.map((p) => el('li', {}, el('button', { class: 'prog-row', 'data-act': 'pedit', 'data-id': p.id },
          el('b', { text: p.name }), el('span', { class: 'muted small', text: `${durText(p.minutes)} · start ${p.from}–${p.to} · ${daysText(p.days)}${p.kw ? ` · ${String(p.kw).replace('.', ',')} kW` : ''}` }))))) : null,
        st.programs.length < LIM.programs ? el('button', { class: 'link', 'data-act': 'padd', text: '+ Nytt program' }) : null))),
    group('price', 'Pris', `${BILLING_NAMES[st.billing]} · ${st.mode === 'total' ? 'med skatt och påslag' : 'bara elpriset'}`,
      el('section', { class: 'card set-sec' }, el('div', { class: 'set-body' },
        billingSel(),   // 2026-12-01: flyttad hit från Allmänt → Elområde
        st.billing === 'fixed' ? [numIn('fixed', 'Ditt fasta pris (öre/kWh)', st.fixed ?? ''), el('p', { class: 'muted small', text: 'Elpriset i ditt avtal, utan elskatt och nätavgift. Jämförs med det rörliga priset på Dag.' })] : null,
        numIn('kwh', 'Förbrukning per månad (kWh, valfritt)', st.kwh ?? '', '1'),
        el('p', { class: 'muted small', text: 'Står på elräkningen. Ger en ungefärlig kostnad per månad under Månad: förbrukningen × månadens snittpris.' }),
        sel('mode', 'Visa', [['spot', 'Bara elpriset'], ['total', 'Med skatt och påslag (ungefär)']], st.mode),
        sel('graph', 'Grafen', [['h', 'Timpris (snitt)'], ['q', 'Kvartspris']], st.graph),
        el('p', { class: 'muted small', text: 'Bara elpriset = priset på elbörsen, utan skatt, moms och påslag. Med skatt och påslag = elpriset + ditt påslag + elskatt, med moms om du vill. Nätavgiften ingår inte.' }),
        st.mode === 'total' ? [
          numIn('markup', 'Påslag (öre/kWh)', st.markup),
          numIn('tax', 'Elskatt (öre/kWh)', st.tax),
          el('p', { class: 'muted small', text: `Förval ${TAX_DEFAULT} öre/kWh (2026, utan moms). Vissa kommuner i norr har lägre skatt.` }),
          el('label', { class: 'check' }, el('input', { type: 'checkbox', 'data-act': 'vat', checked: st.vat }), 'Moms 25 %')] : null))),
    group('app', 'Allmänt', `${S.st.zone} ${ZONE_NAMES[S.st.zone]} · ${self.I18N.LANGS[self.I18N.lang()]}`,   // omg. 5 (2026-12-05): dina val i stället för en innehållslista
      sec('zone', 'Elområde', `${st.zone} ${ZONE_NAMES[st.zone]}`,
        zonePicker((z) => { S.setZone(z); }, st.zone),
        sel('res', 'Upplösning', [['q', 'Kvart'], ['h', 'Timme']], st.res)),
      sec('lang', 'Språk och tema', self.I18N.LANGS[self.I18N.lang()],
        el('label', { class: 'goal-row' }, el('span', { text: 'Språk' }),
          el('select', { 'data-act': 'lang', 'aria-label': 'Språk' },
            Object.entries(self.I18N.LANGS).map(([v, l]) => el('option', { value: v, selected: self.I18N.lang() === v, text: l, 'data-no-tr': '' })))),
        sel('theme', 'Tema', [['system', 'Som telefonen'], ['light', 'Ljust'], ['dark', 'Mörkt']], st.theme),
        el('label', { class: 'goal-row' }, el('span', { text: 'Genomskinligt glas' }),
          el('input', { type: 'checkbox', role: 'switch', 'data-act': 'glass', checked: self.Glass ? self.Glass.on : true, 'aria-label': 'Genomskinligt glas' })),
        el('p', { class: 'muted small', text: 'Av = menyraden och rutorna blir helt täckande. Stängs också av när telefonen har Minska genomskinlighet på.' })),
      sec('data', 'Data', 'Backup, priser, radera',
        installed ? null : el('p', { class: 'small bk-warn', text: 'Appen är inte installerad. På iPhone kan Safari rensa datan för sidor du inte besökt på ett tag – lägg appen på hemskärmen och spara backup ibland.' }),
        el('p', { class: 'bk-status' + (old && hasData() ? ' bk-old' : '') }, last ? `Senaste backup: ${shortDate(last)}` : 'Ingen backup sparad än',
          el('small', { text: 'Backupen innehåller bara inställningar och program – priserna hämtas igen.' })),
        el('div', { class: 'data-actions' },
          el('button', { class: 'btn-file btn-filled', 'data-act': 'backupsave', text: 'Spara backup-fil' }),
          el('label', { class: 'btn-file' }, 'Läs in backup-fil', el('input', { type: 'file', id: 'import-file', accept: '.txt,.json', 'data-act': 'importfile' }))),
        pwdBox(),
        el('p', { class: 'import-error small', id: 'import-error', role: 'alert' }),
        el('div', { class: 'csv-row' }, el('button', { class: 'link', 'data-act': 'pclear', disabled: !priceMonths, text: 'Rensa sparade priser' }),
          el('p', { class: 'muted small', text: `${priceMonths} månader sparade · ${mb(used)} MB av cirka ${mb(STORAGE_QUOTA)} MB` })),
        el('details', { class: 'data-more', 'data-sec': 'data-more', open: setOpen.has('data-more') }, el('summary', { text: 'Fler val' }),
          el('details', { class: 'data-text' }, el('summary', { text: 'Klistra in text' }),
            el('label', { class: 'data-box' }, el('span', { class: 'small', text: 'Importera (ersätter inställningarna)' }),
              el('textarea', { id: 'import-text', rows: 3, autocomplete: 'off', spellcheck: 'false', placeholder: self.I18N.tr('Klistra in innehållet i en backup-fil') })),
            el('button', { class: 'link', 'data-act': 'import', text: 'Importera' })),
          sel('bkremind', 'Påminn om backup', [['week', 'Varje vecka'], ['month', 'Varje månad'], ['off', 'Aldrig']], st.backup.remind),
          el('button', { class: 'link pwd-own', 'data-act': 'pwdown', text: 'Välj egen kod' }),
          el('p', { class: 'muted small', text: 'Inställningarna finns bara i den här webbläsaren. Läs in backup-filen på en annan enhet för att flytta dem.' }),
          el('button', { class: 'link danger', 'data-act': 'wipe', text: 'Radera all data' }))),
      S.installPrompt ? el('section', { class: 'card' }, el('button', { class: 'primary', 'data-act': 'install', text: 'Installera appen' })) : null,
      sec('apps', 'Alla mina appar', 'Öppna, ladda ner, GitHub', appsList()),
      helpCard()),
    source(), updated(),
    el('p', { class: 'muted small center', text: `Power buddy v${self.APP_VERSION} · inget konto, skickar inget om dig` }),
  ];
}

// Lager: redigera ett program. Ändringar sparas direkt när fältet lämnas.
export function viewProgEdit() {
  const p = S.st.programs.find((x) => x.id === S.pedit);
  if (!p) return [el('p', { class: 'muted', text: 'Programmet finns inte längre.' }), el('button', { class: 'link', 'data-act': 'peditclose', text: 'Tillbaka' })];
  return [
    el('div', { class: 'add-top' }, el('button', { class: 'icon sm', 'data-act': 'peditclose', 'aria-label': 'Tillbaka', text: '←' }), el('h2', { class: 'add-title', text: 'Program' })),
    el('section', { class: 'card prog-edit' },
      el('label', { class: 'field' }, el('span', { text: 'Namn' }), el('input', { type: 'text', id: 'pe-name', maxlength: LIM.name, value: p.name, 'data-act': 'pname', autocomplete: 'off' })),
      el('label', { class: 'field' }, el('span', { text: 'Exempel (frivilligt)' }), el('input', { type: 'text', maxlength: LIM.note, value: p.note || '', 'data-act': 'pnote', placeholder: 't.ex. disk, tvätt, dusch', autocomplete: 'off', 'data-no-tr': '' })),
      el('label', { class: 'field' }, el('span', { text: 'Hur länge det går' }),
        el('select', { 'data-act': 'pmin' }, LENS.map((m) => el('option', { value: m, selected: m === p.minutes, text: durText(m) })))),
      el('div', { class: 'two' },
        el('label', { class: 'field' }, el('span', { text: 'Start tidigast' }), el('select', { 'data-act': 'pfrom' }, TIMES.map((t) => el('option', { value: t, selected: t === p.from, text: t })))),
        el('label', { class: 'field' }, el('span', { text: 'Start senast' }), el('select', { 'data-act': 'pto' }, TIMES.map((t) => el('option', { value: t, selected: t === p.to, text: t }))))),
      p.from > p.to ? el('p', { class: 'muted small', text: 'Fönstret går över midnatt.' }) : null,
      el('fieldset', { class: 'days' }, el('legend', { class: 'small', text: 'Dagar' }),
        WD.map((w, i) => el('label', { class: 'day-chip' + (p.days.includes(i) ? ' on' : '') }, el('input', { type: 'checkbox', 'data-act': 'pday', 'data-i': i, checked: p.days.includes(i) }), el('span', { text: w })))),
      el('label', { class: 'field' }, el('span', { text: 'Effekt i kW (frivilligt, ger besparing i kronor)' }),
        el('input', { type: 'number', inputmode: 'decimal', step: '0.1', min: '0', max: '50', value: p.kw != null ? String(p.kw) : '', 'data-act': 'pkw', placeholder: 't.ex. 7' })),
      el('p', { class: 'import-error small', id: 'pe-error', role: 'alert' }),
      el('div', { class: 'save-row' },
        el('button', { class: 'btn-text danger', 'data-act': 'pdel', 'data-id': p.id, text: 'Ta bort' }),
        el('button', { class: 'btn-filled pill', 'data-act': 'peditclose', text: 'Klar' }))),
  ];
}

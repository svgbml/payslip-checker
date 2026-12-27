'use strict';
// The screen. kit.js supplies $, el, t, num, download, readText, onFiles, seal, recall and remember.
const blank = () => ({
  job: { birth: '', wage: '', period: 'month', from: '', to: '', payDate: '', credit: true, student: false, bbl: false, holidayPct: '8', holidayMode: 'reserve', yearWage: '', quarterWage: '', quarterTax: '' },
  shifts: [{ date: '', start: '', end: '', pause: '' }], rules: [], lines: [],
  slip: { hours: '', base: '', extra: '', holiday: '', taxable: '', tax: '', net: '', special: '', specialPct: '' },
});
const newRule = () => ({ day: 'sun', start: '00:00', end: '00:00', pct: '' }), newLine = () => ({ name: '', kind: 'gross', amount: '' });
const DAYS = ['week', 'sat', 'sun', 'hol', 'all'], KINDS = ['gross', 'before', 'untaxed', 'after'];
let data = blank(), result = null, touched = false, message = null, opened = new Set();

const euro = (n) => (n < 0 ? '−' : '') + '€\u00a0' + Math.abs(n).toLocaleString(lang === 'nl' ? 'nl-NL' : 'en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const showDate = (s) => new Date(s).toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const time = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const pct = (n) => num(n, 3) + '%';
const link = (key) => el('a', { href: Rules.sources[key].url, target: '_blank', rel: 'noreferrer' }, Rules.sources[key].name);

// ---------- input ----------
// Wages and shifts are private, so the first thing that is typed already closes the internet connection.
function changed() { touched = true; seal(); $('update').hidden = true; renderResult(); }
function field(from, key, label, props = {}) {
  const input = el('input', { value: from[key], autocomplete: 'off', ...props, oninput() { from[key] = input.value; changed(); } });
  if (!props.type) input.inputMode = 'decimal';
  return label === null ? input : el('label', {}, el('span', {}, label), input);
}
function choice(from, key, label, options, prefix, after) {
  const input = el('select', { onchange() { from[key] = input.value; changed(); after?.(); } }, ...options.map((o) => el('option', { value: o }, t(prefix + o))));
  input.value = from[key];
  return label === null ? input : el('label', {}, el('span', {}, label), input);
}
const tick = (from, key, label) => el('label', { className: 'check' }, el('input', { type: 'checkbox', checked: from[key], onchange(e) { from[key] = e.target.checked; changed(); renderJob(); } }), el('span', {}, label));
const named = (input, name) => { input.setAttribute('aria-label', name); return input; };
const remove = (list, item, draw) => el('button', { type: 'button', className: 'x', title: t('remove'), ariaLabel: t('remove'), onclick() { list.splice(list.indexOf(item), 1); changed(); draw(); } }, '×');

function renderJob() {
  const j = data.job;
  $('job').replaceChildren(...[field(j, 'wage', t('wage')), field(j, 'birth', t('birth'), { type: 'date' }), choice(j, 'period', t('period'), ['month', 'four', 'week'], 'period_'),
    field(j, 'payDate', t('payDate'), { type: 'date' }), field(j, 'from', t('from'), { type: 'date' }), field(j, 'to', t('to'), { type: 'date' }),
    field(j, 'holidayPct', t('holidayPct')), choice(j, 'holidayMode', t('holidayMode'), ['reserve', 'paid'], 'mode_'),
    el('div', { className: 'checks' }, tick(j, 'credit', t('credit')), tick(j, 'student', t('student')), tick(j, 'bbl', t('bbl'))),
    ...(j.student ? [field(j, 'quarterWage', t('quarterWage')), field(j, 'quarterTax', t('quarterTax'))] : [])]);
}
function renderShifts() {
  $('shifts').replaceChildren(...data.shifts.map((s) => el('tr', {},
    el('td', {}, named(field(s, 'date', null, { type: 'date' }), t('date'))), el('td', {}, named(field(s, 'start', null, { type: 'time' }), t('start'))),
    el('td', {}, named(field(s, 'end', null, { type: 'time' }), t('end'))), el('td', {}, named(field(s, 'pause', null, { placeholder: '0', size: 3 }), t('pause'))),
    el('td', { className: 'n worked' }), el('td', {}, remove(data.shifts, s, renderShifts)))));
  renderResult();
}
function renderExtras() {
  $('extraRules').replaceChildren(...data.rules.map((r) => el('div', { className: 'line' }, named(choice(r, 'day', null, DAYS, 'day_'), t('day')),
    named(field(r, 'start', null, { type: 'time' }), t('start')), named(field(r, 'end', null, { type: 'time' }), t('end')),
    el('label', { className: 'unit' }, named(field(r, 'pct', null, { size: 4 }), t('percent')), '%'), remove(data.rules, r, renderExtras))));
  $('extraLines').replaceChildren(...data.lines.map((l) => el('div', { className: 'line' }, named(field(l, 'name', null, { type: 'text', placeholder: t('lineName') }), t('lineName')),
    named(choice(l, 'kind', null, KINDS, 'kind_'), t('kind')), el('label', { className: 'unit' }, '€', named(field(l, 'amount', null, { size: 7 }), t('amount'))), remove(data.lines, l, renderExtras))));
}
// The rows keep their input boxes, so that typing is not interrupted when the amounts change.
function renderRows() {
  $('rows').replaceChildren(...['hours', 'base', 'extra', 'holiday', 'taxable', 'tax', 'net'].map((key) => {
    const how = el('div', { className: 'how', id: `how-${key}`, hidden: !opened.has(key) });
    const button = el('button', { type: 'button', className: 'why', ariaExpanded: String(opened.has(key)), onclick() {
      if (!opened.delete(key)) opened.add(key);
      how.hidden = !opened.has(key);
      button.ariaExpanded = String(!how.hidden);
    } }, t(key === 'holiday' ? 'row_holiday_' + data.job.holidayMode : 'row_' + key));
    button.setAttribute('aria-controls', how.id);
    return el('tr', { id: `row-${key}` }, el('th', { scope: 'row' }, button, how), el('td', { className: 'n own' }), el('td', { className: 'n given' }, named(field(data.slip, key, null, { placeholder: '…' }), t('onSlipOf', { what: button.textContent })), el('small', {})));
  }));
  $('special').replaceChildren(field(data.slip, 'special', t('special')), field(data.slip, 'specialPct', t('specialPct')), field(data.job, 'yearWage', t('yearWage')));
}

// ---------- result ----------
function explain({ key, how, expected }) {
  const lines = [], x = how;
  if (key === 'hours') lines.push(t('how_hours'));
  if (key === 'base') lines.push(t('how_base', { hours: num(result.minutes / 60), rate: euro(x.rate) }));
  if (key === 'extra') lines.push(...Object.entries(x.per).map(([p, m]) => t('how_extra', { hours: num(m / 60), pct: pct(+p) })), t('how_break'));
  if (key === 'holiday') lines.push(t('how_holiday', { pct: pct(x.pct), gross: euro(x.gross) }), link('holiday'));
  if (key === 'taxable') lines.push(t('how_taxable', { gross: euro(x.gross), holiday: euro(x.holiday), before: euro(x.before) }));
  if (key === 'tax' && expected !== null) {
    lines.push(t(x.onSlip ? 'how_tax_slip' : 'how_tax_own'));
    if (x.factor === 4) lines.push(t('how_student', { before: euro(x.before), wage: euro(x.wage), paid: euro(x.paid) }), link('student'), link('handbook'));
    lines.push(t('how_year', { wage: euro(x.wage + x.before), factor: x.factor, year: euro(x.year) }), t('how_tax', { full: euro(x.full), general: euro(x.general), work: euro(x.work), factor: x.factor, tax: euro(x.tax) }));
    if (x.special) lines.push(t('how_special', { special: euro(x.special), pct: pct(x.specialPct), tax: euro(x.onSpecial) }));
    lines.push(...x.sources.map(link));
  }
  if (key === 'net') lines.push(t('how_net', { untaxed: euro(x.untaxed), after: euro(x.after) }));
  return lines;
}
const finding = (f) => t('find_' + f.key, Object.fromEntries(Object.entries(f.vars).map(([k, v]) => [k, k === 'date' ? showDate(v) : ['pct', 'given', 'guess'].includes(k) || (k === 'min' && f.key === 'holidayLow') ? pct(v)
  : ['rate', 'min', 'short', 'own', 'net', 'off'].includes(k) ? euro(v) : v])));
function verdict() {
  const row = Object.fromEntries(result.rows.map((r) => [r.key, r]));
  if (!result.minutes) return [t('v_empty'), t('v_emptyText')];
  if (row.net.state === 'none') return [row.net.expected === null ? t('v_noTax') : t('v_expect', { net: euro(row.net.expected) }), t('v_fill')];
  const off = result.rows.filter((r) => (r.state === 'less' || r.state === 'more') && r.key !== 'net').map((r) => t(r.key === 'holiday' ? 'row_holiday_' + data.job.holidayMode : 'row_' + r.key).toLowerCase());
  const list = off.length ? t('v_where', { list: off.join(', ') }) + (off.length > 1 && row.hours.state !== 'ok' && row.hours.state !== 'none' ? ' ' + t('v_hours') : '') : t('v_noWhere');
  if (row.net.state === 'ok') return [t('v_ok'), off.length ? list : t('v_okText')];
  return [t(row.net.state === 'less' ? 'v_less' : 'v_more', { diff: euro(Math.abs(row.net.diff)) }), list];
}
function renderResult() {
  result = Calc.check(data);
  document.querySelectorAll('#shifts tr').forEach((tr, i) => { tr.querySelector('.worked').textContent = result.shifts[i] ? time(result.shifts[i].worked) : ''; });
  const [head, reason] = verdict();
  $('verdict').textContent = head;
  $('reason').textContent = reason;
  for (const r of result.rows) {
    const tr = document.getElementById(`row-${r.key}`), show = r.key === 'hours' ? (n) => num(n) : euro;
    if (!tr) continue;
    tr.className = result.minutes ? r.state : 'none';
    tr.querySelector('.own').textContent = r.expected === null ? '?' : result.minutes ? show(r.expected) : '';
    tr.querySelector('small').textContent = !result.minutes || r.state === 'none' ? '' : r.state === 'ok' ? t('same') : t(r.state, { diff: show(Math.abs(r.diff)) });
    tr.querySelector('.how').replaceChildren(...explain(r).map((x) => el('p', {}, x)));
  }
  $('findings').replaceChildren(...result.findings.map((f) => el('li', { className: f.level }, el('b', {}, t('level_' + f.level)), ' ', finding(f), ...(f.source ? [' ', link(f.source)] : []))));
  $('findings').previousElementSibling.hidden = !result.findings.length;
  $('report').disabled = !result.minutes;
  $('save').disabled = $('clear').disabled = !touched;
  $('status').textContent = message ? t(...message) : '';
}
function render() { // called at the start and after a change of language
  if (touched) $('update').hidden = true; // an update loads the page again, which would lose what was typed
  $('sources').replaceChildren(...Object.keys(Rules.sources).map((k) => el('li', {}, link(k))));
  renderJob();
  renderExtras();
  renderRows();
  renderShifts();
}

// ---------- files ----------
// Takes over only the fields this program knows, as text or as yes/no.
function load(from) {
  const copy = (shape, x) => Object.fromEntries(Object.entries(shape).map(([k, v]) => [k, typeof v === 'boolean' ? x?.[k] === true : String(x?.[k] ?? v).slice(0, 200)]));
  const list = (x, shape) => (Array.isArray(x) ? x.slice(0, 1000).map((y) => copy(shape, y)) : []);
  const pick = (options, x) => (options.includes(x) ? x : options[0]), b = blank();
  data = { job: copy(b.job, from.job), shifts: list(from.shifts, b.shifts[0]), rules: list(from.rules, newRule()), lines: list(from.lines, newLine()), slip: copy(b.slip, from.slip) };
  data.job.period = pick(['month', 'four', 'week'], data.job.period);
  data.job.holidayMode = pick(['reserve', 'paid'], data.job.holidayMode);
  data.rules.forEach((r) => { r.day = pick(DAYS, r.day); });
  data.lines.forEach((l) => { l.kind = pick(KINDS, l.kind); });
  touched = true;
}
function addShifts(text, name) {
  const { shifts, bad } = Calc.readShifts(text);
  if (shifts.length) {
    data.shifts = [...data.shifts.filter((s) => s.date || s.start || s.end), ...shifts];
    touched = true;
  }
  message = [bad.length ? 'readSome' : shifts.length ? 'readAll' : 'readNone', { n: shifts.length, bad: bad.length, first: bad[0] ?? '', name }];
  render();
  return bad;
}
$('example').onclick = () => { load(Example); message = ['exampleOpen']; render(); };
$('addShift').onclick = () => { data.shifts.push(blank().shifts[0]); renderShifts(); $('shifts').lastElementChild.querySelector('input').focus(); };
$('addRule').onclick = () => { data.rules.push(newRule()); renderExtras(); };
$('addLine').onclick = () => { data.lines.push(newLine()); renderExtras(); };
$('pasteAdd').onclick = () => { seal(); $('paste').value = addShifts($('paste').value, '').join('\n'); }; // what was not understood stays
$('save').onclick = () => download(`${t('outFile')}-${data.job.from || data.job.payDate || 'x'}.json`, JSON.stringify({ tool: TOOL.id, ...data }, null, 1), 'application/json');
$('report').onclick = () => {
  const cell = (r, n) => (n === null ? '-' : r.key === 'hours' ? num(n) : euro(n));
  const lines = [t('app'), ...(data.job.from && data.job.to ? [`${showDate(data.job.from)} - ${showDate(data.job.to)}`] : []), '', ...verdict(), '',
    ...result.rows.map((r) => `${t(r.key === 'holiday' ? 'row_holiday_' + data.job.holidayMode : 'row_' + r.key)}: ${t('expected')} ${cell(r, r.expected)}, ${t('onSlip')} ${cell(r, r.given)}`), '',
    ...result.findings.map((f) => `${t('level_' + f.level)} ${finding(f)}${f.source ? ` ${Rules.sources[f.source].url}` : ''}`), '', t('shiftTitle'),
    ...data.shifts.flatMap((s, i) => (result.shifts[i] ? [`${s.date} ${s.start}-${s.end}, ${t('pause')} ${s.pause || 0}: ${time(result.shifts[i].worked)}`] : [])), '', t('reportEnd')];
  download(t('reportFile'), '\uFEFF' + lines.join('\r\n'), 'text/plain');
};
onFiles(async ([file]) => {
  const text = await readText(file);
  if (!text.trimStart().startsWith('{')) return addShifts(text, file.name);
  try {
    const x = JSON.parse(text);
    if (x.tool !== TOOL.id) throw new Error('other file');
    load(x);
    message = ['opened', { name: file.name }];
  } catch { message = ['bad', { name: file.name }]; }
  render();
});
addEventListener('beforeunload', (e) => { if (touched && message?.[0] !== 'exampleOpen' && !leaving) e.preventDefault(); });
let leaving = false; // Clear asks for no second confirmation
$('clear').addEventListener('click', () => { leaving = true; }, true);
start();

'use strict';
// The calculation, without anything from the screen, so that test.js can run it. Amounts are in euros, times in minutes.
const Calc = {
  cents: (n) => Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-6) / 100,
  // Money as people type it: '1.234,56', '1234.56', '€ 1.234'. Three digits after a separator are thousands, never decimals.
  money(s) {
    s = String(s ?? '').replace(/[€\s\u00a0]/g, '');
    return /^-?\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, '')) : Kit.number(s);
  },

  // ---------- dates ----------
  isDate: (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s),
  addDays: (s, n) => new Date(Date.parse(s) + n * 864e5).toISOString().slice(0, 10),
  weekday: (s) => (new Date(s).getUTCDay() + 6) % 7, // 0 is Monday
  age(birth, date) {
    const years = date.slice(0, 4) - birth.slice(0, 4);
    return date.slice(5) < birth.slice(5) ? years - 1 : years;
  },
  easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 19 * l) / 433), month = Math.floor((h + l - 7 * m + 90) / 25), day = (h + l - 7 * m + 33 * month + 19) % 32;
    return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  },
  // New Year, Easter, King's Day, Ascension, Whitsun and Christmas. Good Friday and 5 May differ per employer and are left out.
  isHoliday(date) {
    const y = Number(date.slice(0, 4)), easter = Calc.easter(y);
    const king = Calc.weekday(`${y}-04-27`) === 6 ? `${y}-04-26` : `${y}-04-27`;
    return [`${y}-01-01`, king, `${y}-12-25`, `${y}-12-26`, ...[0, 1, 39, 49, 50].map((n) => Calc.addDays(easter, n))].includes(date);
  },
  time: (s) => { const m = /^(\d{1,2})[:.](\d\d)$/.exec(s ?? ''); return m && m[1] < 25 && m[2] < 60 && m[1] * 60 + +m[2] <= 1440 ? m[1] * 60 + +m[2] : null; },

  // ---------- shifts ----------
  // Reads lines such as '3-11-2026 17:00-21:30 15'. The last number is the break in minutes; 0:30 also works.
  readShifts(text) {
    const shifts = [], bad = [];
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      let date = null;
      const rest = line.replace(/(\d{4})-(\d\d?)-(\d\d?)|(\d\d?)[-/.](\d\d?)[-/.](\d{4})/, (_, y1, m1, d1, d2, m2, y2) => {
        date = [y1 ?? y2, (m1 ?? m2).padStart(2, '0'), (d1 ?? d2).padStart(2, '0')].join('-');
        return ' ';
      });
      const times = [...rest.matchAll(/(?<![\d:.])\d{1,2}[:.]\d\d(?![\d])/g)].map((m) => m[0]);
      const numbers = rest.replace(/\d{1,2}[:.]\d\d(:\d\d)?/g, ' ').match(/\d+/g) ?? [];
      const [start, end] = times.map(Calc.time);
      if (!date || !Calc.isDate(date) || start == null || end == null || start === end) { if (/\d/.test(line)) bad.push(line.trim()); continue; }
      const write = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
      shifts.push({ date, start: write(start), end: write(end), pause: String(times[2] ? Calc.time(times[2]) ?? 0 : numbers.at(-1) ?? 0) });
    }
    return { shifts, bad };
  },
  // Start and end in minutes from midnight on the date of the shift; an end before the start is on the next day.
  span(s) {
    const a = Calc.time(s.start), b = Calc.time(s.end), pause = s.pause === '' ? 0 : Kit.number(s.pause);
    if (!Calc.isDate(s.date) || a === null || b === null || a === b || pause === null || pause < 0) return null;
    const end = b < a ? b + 1440 : b;
    return pause < end - a ? { start: a, end, pause, worked: end - a - pause } : null;
  },
  // Percentage on top of the wage at one minute. Where rules overlap, the highest one counts.
  extraAt(rules, date, minute) {
    const day = Calc.weekday(date), holiday = Calc.isHoliday(date);
    let best = 0;
    for (const r of rules) {
      const on = { all: true, week: day < 5, sat: day === 5, sun: day === 6, hol: holiday }[r.day];
      const inside = r.start === r.end || (r.start < r.end ? minute >= r.start && minute < r.end : minute >= r.start || minute < r.end);
      if (on && inside && r.pct > best) best = r.pct;
    }
    return best;
  },
  // Minutes worked per percentage. The break is taken out of the middle of the shift.
  extras(rules, s, span) {
    const pauseFrom = Math.floor((span.start + span.end - span.pause) / 2), per = {}, next = Calc.addDays(s.date, 1);
    for (let m = span.start; m < span.end; m++) {
      if (m >= pauseFrom && m < pauseFrom + span.pause) continue;
      const pct = m < 1440 ? Calc.extraAt(rules, s.date, m) : Calc.extraAt(rules, next, m - 1440);
      if (pct) per[pct] = (per[pct] ?? 0) + 1;
    }
    return per;
  },
  minimum(birth, date, bbl) {
    const set = Rules.minimum.find((x) => date >= x.from && date <= x.until);
    if (!set) return null;
    const age = Calc.age(birth, date);
    return { age, amount: age < 15 ? null : set[bbl ? 'bbl' : 'general'][Math.min(age, 21) - 15], from: set.from, source: bbl ? set.bblSource : set.source };
  },

  // ---------- payroll tax ----------
  // Follows the order and rounding of the calculation rules of the tax authority (see Rules.sources.method).
  yearTax(rules, wage) {
    let from = 0, base = 0;
    for (const [to, pct] of rules.brackets) {
      const tax = (Math.min(wage, to) - from) * pct / 100 + base;
      if (wage <= to) return Math.floor(tax + 1e-6);
      base = Math.floor(tax + 1e-6);
      from = to;
    }
  },
  generalCredit: ({ general: g }, wage) => Math.ceil(Math.max(0, g.max - Math.max(0, wage - g.from) * g.pct / 100) - 1e-6),
  workCredit({ work }, wage) {
    const i = work.findLastIndex(([from]) => wage >= from), [from, base, pct] = work[i];
    const amount = base + (wage - from) * pct / 100;
    return Math.ceil(Math.max(0, i + 1 < work.length ? Math.min(amount, work[i + 1][1]) : amount) - 1e-6);
  },
  // factor: periods in a year (12, 13, 52, or 4 for a quarter).
  periodTax(rules, wage, factor, credit) {
    const year = Math.floor(Math.max(0, wage) * factor / Rules.step + 1e-9) * Rules.step;
    const full = Calc.yearTax(rules, year), general = credit ? Calc.generalCredit(rules, year) : 0, work = credit ? Calc.workCredit(rules, year) : 0;
    return { year, full, general, work, tax: Calc.cents(Math.max(0, full - general - work) / factor) };
  },
  // The percentage for holiday allowance, bonuses and similar pay, from the wage of a whole year.
  // The published tables for 2025 and 2027 follow from the rates of those years in this way (test.js compares them); 2026 is worked out the same way.
  specialRate(rules, wage, credit) {
    const bracket = rules.brackets.find(([to]) => wage <= to)[1];
    if (!credit) return bracket;
    if (Calc.yearTax(rules, wage) < Calc.generalCredit(rules, wage) + Calc.workCredit(rules, wage) - 1) return 0; // no tax yet at this wage
    const { work, general: g } = rules, [, two, three, four] = work, end = four[0] + four[1] / -four[2] * 100;
    const w = wage <= two[0] * 1.08 ? work[0][2] : wage <= three[0] / 1.08 ? two[2] : wage <= four[0] ? three[2] : wage <= end * 1.08 ? four[2] : 0;
    const zero = rules.brackets[1][0];
    // The table rounds both parts to two decimals.
    return Calc.cents(bracket - Calc.cents(w) + (wage > g.from && wage <= zero ? Calc.cents(g.pct + w) - Calc.cents(w) : 0));
  },

  // ---------- everything together ----------
  // d: the texts from the form (see blank in app.js). Returns lines to compare and findings to show.
  check(d) {
    const { cents, money } = Calc, n = Kit.number;
    const rate = n(d.job.wage) ?? 0, slip = Object.fromEntries(Object.entries(d.slip).map(([k, v]) => [k, k === 'hours' || k === 'specialPct' ? n(v) : money(v)]));
    const rules = d.rules.map((r) => ({ day: r.day, start: Calc.time(r.start) ?? 0, end: Calc.time(r.end) ?? 0, pct: n(r.pct) ?? 0 }));
    const findings = [], add = (level, key, vars = {}, source = null) => findings.push({ level, key, vars, source });

    // hours and wage
    let minutes = 0, skipped = 0;
    const per = {}, spans = [], low = new Map();
    const shifts = d.shifts.map((s) => {
      const span = Calc.span(s);
      if (!span) { if (s.date || s.start || s.end) skipped++; return null; }
      minutes += span.worked;
      const extra = Calc.extras(rules, s, span);
      for (const [p, m] of Object.entries(extra)) per[p] = (per[p] ?? 0) + m;
      const day = Date.parse(s.date) / 6e4;
      spans.push([day + span.start, day + span.end, s.date]);
      if (Calc.isDate(d.job.birth) && rate > 0) {
        const min = Calc.minimum(d.job.birth, s.date, d.job.bbl);
        const key = !min ? 'unknown' : min.amount === null ? 'young' : min.amount > rate ? `low${min.amount}` : `ok${min.amount}`;
        const seen = low.get(key) ?? { min, minutes: 0, first: s.date };
        seen.minutes += span.worked;
        if (s.date < seen.first) seen.first = s.date;
        low.set(key, seen);
      }
      return { worked: span.worked, extra };
    });
    const base = cents(minutes / 60 * rate);
    const extra = cents(Object.entries(per).reduce((t, [p, m]) => t + m / 60 * rate * p / 100, 0));
    const lines = d.lines.map((l) => ({ ...l, amount: money(l.amount) ?? 0 })), sum = (kind) => cents(lines.filter((l) => l.kind === kind).reduce((t, l) => t + l.amount, 0));
    const gross = cents(base + extra + sum('gross')), holidayPct = n(d.job.holidayPct) ?? Rules.holidayPct;
    const holiday = cents(gross * holidayPct / 100);
    const taxable = cents(gross + (d.job.holidayMode === 'paid' ? holiday : 0) - sum('before'));

    // tax
    const year = Calc.isDate(d.job.payDate) ? d.job.payDate.slice(0, 4) : null, tax = Rules.tax[year] ?? null;
    const old = Calc.isDate(d.job.birth) && year && Calc.age(d.job.birth, d.job.payDate) >= Rules.pensionAge;
    const factor = d.job.student ? 4 : { month: 12, four: 13, week: 52 }[d.job.period];
    const special = Math.max(0, slip.special ?? 0), yearWage = money(d.job.yearWage);
    const guess = tax && !old && yearWage !== null ? Calc.specialRate(tax, yearWage, d.job.credit) : null;
    const specialPct = slip.specialPct ?? guess;
    const taxOn = (wage) => {
      if (!tax || old || (special && specialPct === null)) return null;
      const before = d.job.student ? money(d.job.quarterWage) ?? 0 : 0, paid = d.job.student ? money(d.job.quarterTax) ?? 0 : 0;
      const table = Calc.periodTax(tax, Math.max(0, wage - special) + before, factor, d.job.credit);
      const onSpecial = Math.floor(special * (specialPct ?? 0) + 1e-6) / 100;
      return { ...table, wage: cents(Math.max(0, wage - special)), before, paid, factor, special, specialPct, onSpecial, total: cents(Math.max(0, table.tax - paid) + onSpecial) };
    };
    const ownTax = taxOn(taxable), slipTax = taxOn(slip.taxable ?? taxable);
    const net = (wage, t) => cents(wage - t + sum('untaxed') - sum('after'));
    const ownNet = ownTax ? net(taxable, ownTax.total) : null;

    // compare
    const row = (key, expected, given, room, how) => {
      const diff = expected === null || given === null || given === undefined ? null : cents(given - expected);
      return { key, expected, given: given ?? null, diff, how, state: diff === null ? 'none' : Math.abs(diff) <= room + 1e-9 ? 'ok' : diff < 0 ? 'less' : 'more' };
    };
    const rows = [
      row('hours', cents(minutes / 60), slip.hours, 0.02, {}), row('base', base, slip.base, 0.05, { rate }), row('extra', extra, slip.extra, 0.05, { per }),
      row('holiday', holiday, slip.holiday, 0.05, { pct: holidayPct, gross }), row('taxable', taxable, slip.taxable, 0.1, { gross, holiday: d.job.holidayMode === 'paid' ? holiday : 0, before: sum('before') }),
      row('tax', slipTax?.total ?? null, slip.tax, 0.1, { ...slipTax, onSlip: slip.taxable !== null, sources: tax?.sources ?? [] }), row('net', ownNet, slip.net, 0.1, { untaxed: sum('untaxed'), after: sum('after') }),
    ];

    // findings
    for (const [key, x] of [...low].sort()) {
      if (key.startsWith('low')) add('bad', 'minLow', { rate, min: x.min.amount, age: x.min.age, date: x.first, short: cents((x.min.amount - rate) * x.minutes / 60) }, x.min.source);
      else if (key.startsWith('ok')) add('ok', 'minOk', { min: x.min.amount, age: x.min.age, date: x.first }, x.min.source);
      else add('note', key === 'young' ? 'minYoung' : 'minUnknown', { date: x.first });
    }
    if (minutes && !Calc.isDate(d.job.birth)) add('note', 'minBirth');
    if (holidayPct < Rules.holidayPct) add('bad', 'holidayLow', { pct: holidayPct, min: Rules.holidayPct }, 'holiday');
    if (!year) add('note', 'taxDate'); else if (!tax) add('note', 'taxYear', { year }); else if (old) add('note', 'taxOld');
    if (tax && special && specialPct === null) add('note', 'specialMissing');
    if (special && guess !== null && slip.specialPct !== null) add(Math.abs(guess - slip.specialPct) < 0.015 ? 'ok' : 'note', Math.abs(guess - slip.specialPct) < 0.015 ? 'specialOk' : 'specialOff', { given: slip.specialPct, guess }, 'special');
    if (slip.taxable !== null && slip.tax !== null && slip.net !== null) {
      const own = net(slip.taxable, slip.tax), off = cents(slip.net - own);
      add(Math.abs(off) <= 0.02 ? 'ok' : 'bad', Math.abs(off) <= 0.02 ? 'sumOk' : 'sumOff', { own, net: slip.net, off: Math.abs(off) });
    }
    if (skipped) add('note', 'skipped', { n: skipped });
    if (Calc.isDate(d.job.from) && Calc.isDate(d.job.to)) {
      const out = spans.filter(([, , date]) => date < d.job.from || date > d.job.to).length;
      if (out) add('note', 'outside', { n: out });
    }
    spans.sort((a, b) => a[0] - b[0]);
    const clash = spans.find((s, i) => i && s[0] < spans[i - 1][1]);
    if (clash) add('note', 'overlap', { date: clash[2] });
    const order = { bad: 0, note: 1, ok: 2 };
    findings.sort((a, b) => order[a.level] - order[b.level]);
    return { shifts, minutes, rows, findings, net: ownNet };
  },
};
globalThis.Calc = Calc;

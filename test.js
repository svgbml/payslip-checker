// node --test    (only invented data)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const TOOL = require('./tool.js');
for (const f of ['kit-text', 'kit', 'rules', 'calc', 'example', 'text']) require(`./${f}.js`);
const read = (f) => fs.readFileSync(`${__dirname}/${f}`, 'utf8');

// ---------- the calculation ----------

// The figures of 2025, only to compare with documents of the tax authority from January 2025.
const TAX_2025 = { brackets: [[38441, 35.82], [76817, 37.48], [Infinity, 49.5]], general: { max: 3068, from: 28406, pct: 6.337 },
  work: [[0, 0, 8.053], [12169, 980, 30.03], [26288, 5220, 2.258], [43071, 5599, -6.51]] };
const form = (over = {}) => { const d = structuredClone({ job: Example.job, rules: Example.rules, shifts: Example.shifts, lines: Example.lines, slip: Example.slip }); for (const k in over) d[k] = Array.isArray(over[k]) ? over[k] : { ...d[k], ...over[k] }; return d; };
const rows = (d) => Object.fromEntries(Calc.check(d).rows.map((r) => [r.key, r]));
const keys = (d) => Calc.check(d).findings.map((f) => f.key);

test('tax credits: each part starts where the one before it ends', () => {
  for (const x of [TAX_2025, Rules.tax[2026], Rules.tax[2027]]) {
    x.work.forEach(([from, base], i) => { if (i) { const [f, b, p] = x.work[i - 1]; assert.ok(Math.abs(b + (from - f) * p / 100 - base) < 1, `${from}`); } });
    assert.ok(Math.abs(x.general.max - (x.brackets[1][0] - x.general.from) * x.general.pct / 100) < 1);
  }
});

test('brackets: the fixed amounts of the calculation rules of 2025', () => {
  assert.equal(Calc.yearTax(TAX_2025, 38441), 13769);
  assert.equal(Calc.yearTax(TAX_2025, 76817), 28152);
});

test('special rate: the rows of the official table of 2025', () => {
  const table = [[0, 0, 0], [11050, 35.82, -8.05], [13144, 35.82, -30.03], [24342, 35.82, -2.26], [28407, 35.82, 4.08], [38442, 37.48, 4.08], [43072, 37.48, 12.85], [76818, 49.5, 6.51], [139405, 49.5, 0]];
  for (const [wage, standard, extra] of table) assert.ok(Math.abs(Calc.specialRate(TAX_2025, wage, true) - (standard + extra)) < 0.011, `${wage}: ${Calc.specialRate(TAX_2025, wage, true)}`);
  table.slice(1).forEach(([wage], i) => assert.ok(Math.abs(Calc.specialRate(TAX_2025, wage - 10, true) - (table[i][1] + table[i][2])) < 0.011, `just below ${wage}`));
  assert.equal(Calc.specialRate(TAX_2025, 5000, false), 35.82);
});

// Rows of the official tables: period wage, tax without credits, tax with credits.
// 2026: the tables of the tax authority as hosted by salaris-informatie.nl. 2027: the table as copied by nettokompas.nl/witte-tabel-2027.
const TABLES = [
  [2026, 12, [[4.5, 1.58, 0], [499.5, 178.5, 0], [945, 337.83, 0], [949.5, 339.42, 0.75], [981, 350.67, 9.42], [999, 357.08, 13.83], [1003.5, 358.75, 14.17], [1066.5, 381.25, 17.08], [1201.5, 429.5, 23.5], [1350, 482.58, 30.5],
    [1498.5, 535.67, 37.58], [1651.5, 590.33, 44.75], [1800, 643.5, 51.92], [1930.5, 690.08, 58], [2502, 894.42, 187.83], [2650.5, 947.5, 247.5], [3001.5, 1073, 388.58], [3501, 1256.25, 594.08], [4000.5, 1443.83, 820.92],
    [4500, 1631.42, 1073], [5998.5, 2194.25, 1829.17], [7002, 2626.92, 2361.58], [8001, 3121.42, 2921.17], [9999, 4110.42, 4040.25]]],
  [2026, 13, [[4.16, 1.46, 0], [502.62, 179.62, 0], [872.31, 311.85, 0], [876.47, 313.31, 0.69], [922.16, 329.62, 12.77], [1001.08, 357.85, 16.54], [1200.47, 429.15, 26], [1449.7, 518.23, 37.85], [1599.24, 571.69, 44.92], [1782, 637, 53.54]]],
  [2027, 12, [[1498.5, 537, 47.58], [1998, 716, 75.25], [2385, 854.75, 138.33], [2502, 896.67, 178], [3001.5, 1075.67, 374.58], [3501, 1259.58, 580.83], [4000.5, 1449.42, 794.58], [4500, 1639.33, 1048.67], [4999.5, 1829.25, 1302.75],
    [5998.5, 2209.08, 1811], [7002, 2621.25, 2335.25], [8001, 3115.75, 2894.75], [9999, 4104.75, 4013.83]]],
];
test('payroll tax: rows of the official tables of 2026 and 2027, to the cent', () => {
  for (const [year, factor, list] of TABLES) for (const [wage, without, withCredit] of list) {
    assert.deepEqual([false, true].map((c) => Calc.periodTax(Rules.tax[year], wage, factor, c).tax), [without, withCredit], `${year}, ${factor} periods, ${wage}`);
  }
});

test('special rate: the rows of the table of 2027, as copied by nettokompas.nl/bijzonder-tarief-2027', () => {
  const table = [[11478, 27.57], [13434, 5.54], [24876, 33.97], [30911, 40.31], [39338, 42.49], [47785, 50.87], [80820, 56.01], [147680, 49.5]];
  table.forEach(([wage, pct], i) => {
    assert.ok(Math.abs(Calc.specialRate(Rules.tax[2027], wage, true) - pct) < 0.011, `${wage}: ${Calc.specialRate(Rules.tax[2027], wage, true)}`);
    if (i) assert.ok(Math.abs(Calc.specialRate(Rules.tax[2027], wage - 5, true) - table[i - 1][1]) < 0.011, `below ${wage}`);
  });
  assert.equal(Calc.specialRate(Rules.tax[2027], 11400, true), 0);
});

test('payroll tax: worked out by hand for € 2.500 a month in 2026', () => {
  // 30.000 becomes 29.970 (555 x 54). Tax 10.714; general credit 3.115 - 234 x 6,398% = 3.101; labour credit 5.300 + 4.125 x 1,95% = 5.381.
  assert.deepEqual(Calc.periodTax(Rules.tax[2026], 2500, 12, true), { year: 29970, full: 10714, general: 3101, work: 5381, tax: 186 });
  assert.equal(Calc.periodTax(Rules.tax[2026], 2500, 12, false).tax, 892.83);
  assert.equal(Calc.periodTax(Rules.tax[2026], 700, 12, true).tax, 0);
  assert.equal(Calc.periodTax(Rules.tax[2026], 0, 52, true).tax, 0);
});

test('minimum wage: birthday, 1 July and bbl', () => {
  const min = (birth, date, bbl) => Calc.minimum(birth, date, bbl)?.amount;
  assert.equal(min('2006-11-17', '2026-11-16'), 8.99);
  assert.equal(min('2006-11-17', '2026-11-17'), 11.99);
  assert.equal(min('2000-01-01', '2026-06-30'), 14.71);
  assert.equal(min('2007-05-05', '2026-08-01', true), 7.87);
  assert.equal(min('2007-05-05', '2027-01-01', true), 11.47);
  assert.equal(min('2013-01-01', '2027-01-02'), null);
  assert.equal(Calc.minimum('2000-01-01', '2027-07-01'), null);
});

test('shifts: over midnight, breaks and supplements', () => {
  const night = { date: '2026-11-07', start: '20:00', end: '04:00', pause: '60' }, span = Calc.span(night); // Saturday into Sunday
  assert.equal(span.worked, 420);
  const day = (d, pct) => ({ day: d, start: 0, end: 0, pct });
  assert.deepEqual(Calc.extras([day('sat', 25), day('sun', 50)], night, span), { 25: 210, 50: 210 }); // the break runs from 23:30 to 0:30
  assert.deepEqual(Calc.extras([day('all', 10), { day: 'all', start: 1320, end: 360, pct: 40 }], night, span), { 10: 120, 40: 300 });
  assert.equal(Calc.span({ date: '2026-11-07', start: '20:00', end: '20:00', pause: '' }), null);
  assert.equal(Calc.span({ date: '2026-11-07', start: '20:00', end: '21:00', pause: '60' }), null);
});

test('public holidays', () => {
  assert.deepEqual([2025, 2026, 2027].map(Calc.easter), ['2025-04-20', '2026-04-05', '2027-03-28']);
  assert.ok(['2026-04-06', '2026-04-27', '2025-04-26', '2026-05-14', '2026-05-25', '2027-01-01'].every(Calc.isHoliday));
  assert.ok(!['2025-04-27', '2026-05-05', '2026-04-03'].some(Calc.isHoliday));
});

test('pasted shifts in several notations', () => {
  const { shifts, bad } = Calc.readShifts('datum;begin;eind;pauze\n3-11-2026 16:00-21:30 30\n2026-11-04;09:00;17:00;0:45\n05.11.2026 8.30 12.00\n6/11/2026,22:00:00,02:00:00,15\n31-02-2026 10:00 12:00\n');
  assert.deepEqual(shifts.map((s) => Object.values(s).join(' ')), ['2026-11-03 16:00 21:30 30', '2026-11-04 09:00 17:00 45', '2026-11-05 08:30 12:00 0', '2026-11-06 22:00 02:00 15']);
  assert.equal(bad.length, 1);
});

test('amounts as people type them', () => {
  assert.deepEqual(['1.234,56', '1234.56', '€ 1.234', '991,80', '', 'x'].map(Calc.money), [1234.56, 1234.56, 1234, 991.8, null, null]);
});

test('the example: a forgotten Sunday shift and a birthday', () => {
  const r = rows(form());
  assert.deepEqual([r.hours.state, r.base.state, r.extra.state, r.holiday.state, r.taxable.state, r.tax.state, r.net.state], ['less', 'less', 'less', 'less', 'less', 'ok', 'less']);
  assert.ok(Math.abs(r.hours.diff + 5.5) < 1e-9);
  assert.ok(keys(form()).includes('minLow') && keys(form()).includes('minOk') && keys(form()).includes('sumOk'));
});

test('without the forgotten shift everything on the example payslip is correct', () => {
  const d = form();
  d.shifts.pop();
  for (const r of Object.values(rows(d))) assert.equal(r.state, 'ok', `${r.key}: ${r.expected} and ${r.given}`);
});

test('student scheme: the quarter is one period', () => {
  const slip = { taxable: '1.500' };
  const month = rows(form({ slip })).tax.expected, quarter = rows(form({ slip, job: { student: true } })).tax.expected;
  assert.ok(month > 0 && quarter === 0);
  const later = rows(form({ slip, job: { student: true, quarterWage: '6000', quarterTax: '100' } })).tax.expected;
  assert.equal(later, Calc.cents(Calc.periodTax(Rules.tax[2026], 7500, 4, true).tax - 100));
});

test('special rate on the payslip, unknown years and a payslip that does not add up', () => {
  assert.equal(rows(form({ slip: { taxable: '2000', special: '1000', specialPct: '10' } })).tax.expected, Calc.cents(Calc.periodTax(Rules.tax[2026], 1000, 12, true).tax + 100));
  assert.ok(keys(form({ slip: { special: '100' } })).includes('specialMissing'));
  assert.ok(keys(form({ job: { payDate: '2028-01-10' } })).includes('taxYear'));
  assert.equal(rows(form({ job: { payDate: '2028-01-10' } })).net.expected, null);
  assert.ok(keys(form({ slip: { net: '1.000,00' } })).includes('sumOff'));
  assert.ok(keys(form({ job: { holidayPct: '7' } })).includes('holidayLow'));
});

test('every source that is named exists', () => {
  for (const x of Rules.minimum) assert.ok(Rules.sources[x.source] && Rules.sources[x.bblSource]);
  for (const x of Object.values(Rules.tax)) for (const k of x.sources) assert.ok(Rules.sources[k], k);
});

// ---------- the same in every tool: keep these ----------

test('tables: separators, quotes and numbers', () => {
  assert.deepEqual(Kit.parseCsv('\uFEFFa;b\r\n"x;1";"say ""hi"""\r\n\r\n'), [['a', 'b'], ['x;1', 'say "hi"']]);
  assert.deepEqual(Kit.parseCsv('a,b\n1,\n'), [['a', 'b'], ['1', '']]);
  assert.deepEqual(['12,4', '1.234,5', '1,234.5', '1.234.567', '-0.5', '1e-3', 'A1', '', '1,2,3'].map(Kit.number), [12.4, 1234.5, 1234.5, 1234567, -0.5, 0.001, null, null, null]);
  assert.equal(Kit.toCsv([['a;b', 1.5, '=1+1', '-3', null]], 'nl'), `\uFEFF"a;b";1,5;'=1+1;-3;\r\n`);
  assert.ok(Kit.isNewer('1.10.0', '1.9.3') && !Kit.isNewer('1.0.0', '1.0.0') && !Kit.isNewer('0.9.9', '1.0.0'));
});

test('Dutch and English have the same texts, and every text that is used exists', () => {
  const gaps = (s) => [...JSON.stringify(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const T of [TEXT, KIT_TEXT]) {
    assert.deepEqual(Object.keys(T.nl).sort(), Object.keys(T.en).sort());
    for (const k of Object.keys(T.nl)) {
      assert.deepEqual(gaps(T.nl[k]), gaps(T.en[k]), k);
      assert.equal(Array.isArray(T.nl[k]) && T.nl[k].length, Array.isArray(T.en[k]) && T.en[k].length, k);
    }
  }
  const source = read('index.html') + read('app.js') + read('kit.js');
  for (const [, k] of source.matchAll(/(?:data-t="|\bt\(')(\w+)["']/g)) if (!k.endsWith('_')) assert.ok(k in TEXT.nl || k in KIT_TEXT.nl, k);
});

test('every element that the code asks for is on the page', () => {
  const html = read('index.html');
  for (const [, id] of (read('app.js') + read('kit.js')).matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(html.includes(`id="${id}"`), id);
});

test('the build is one file that loads nothing from elsewhere', () => {
  execFileSync(process.execPath, [`${__dirname}/build.js`]);
  const html = read(`dist/${TOOL.file}`);
  assert.match(html, /Content-Security-Policy" content="default-src 'none'/);
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="(?!data:)|@import/);
});

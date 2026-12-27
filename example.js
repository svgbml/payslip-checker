'use strict';
// Invented data for the example button. Never put real data here: it ends up in a public repository.
globalThis.Example = {
  job: { birth: '2006-11-17', wage: '11,40', period: 'month', from: '2026-11-01', to: '2026-11-30', payDate: '2026-11-27', credit: true, student: false, bbl: false,
    holidayPct: '8', holidayMode: 'reserve', yearWage: '', quarterWage: '', quarterTax: '' },
  rules: [{ day: 'week', start: '20:00', end: '00:00', pct: '25' }, { day: 'sat', start: '18:00', end: '00:00', pct: '25' }, { day: 'sun', start: '00:00', end: '00:00', pct: '50' }],
  shifts: [['03', '16:00', '21:30', '30'], ['06', '15:00', '21:00', '30'], ['07', '10:00', '18:30', '30'], ['08', '11:00', '17:00', '30'], ['10', '16:00', '21:30', '30'], ['13', '15:00', '21:00', '30'],
    ['14', '10:00', '18:30', '30'], ['17', '16:00', '21:30', '30'], ['20', '15:00', '21:00', '30'], ['21', '10:00', '18:30', '30'], ['22', '11:00', '17:00', '30'], ['24', '16:00', '21:30', '30'],
    ['27', '15:00', '21:00', '30'], ['28', '10:00', '18:30', '30'], ['29', '11:00', '17:00', '30']].map(([d, start, end, pause]) => ({ date: `2026-11-${d}`, start, end, pause })),
  lines: [{ name: 'Reiskosten', kind: 'untaxed', amount: '48,00' }],
  // The payslip misses the shift of Sunday 29 November.
  slip: { hours: '85', base: '969,00', extra: '96,90', holiday: '85,27', taxable: '1.065,90', tax: '16,83', net: '1.097,07', special: '', specialPct: '' },
};

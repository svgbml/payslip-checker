'use strict';
// Every figure that changes per year, with the page it was read from. A new year is added here and nowhere else.
// Checked on 27 December 2026. Amounts are for employees below state pension age (AOW) who live in the Netherlands.
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/';
const Rules = {
  sources: {
    wml2026: { name: 'Rijksoverheid, Bedragen minimumloon 2026', url: 'https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2026' },
    wml2027: { name: 'Rijksoverheid, Bedragen minimumloon 2027', url: 'https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2027' },
    bbl2026: { name: 'Rijksoverheid, Bedragen minimumloon bbl 2026', url: 'https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon-bbl-opleiding/bedragen-minimumloon-bbl-2026' },
    bbl2027: { name: 'Rijksoverheid, Hoger minimumjeugdloon vanaf 2027', url: 'https://www.rijksoverheid.nl/actueel/nieuws/2026/04/17/hoger-minimumjeugdloon-vanaf-2027' },
    holiday: { name: 'Rijksoverheid, Hoe hoog is mijn vakantiegeld?', url: 'https://www.rijksoverheid.nl/onderwerpen/vakantiedagen-en-vakantiegeld/vraag-en-antwoord/hoe-hoog-is-mijn-vakantiegeld' },
    brackets2026: { name: 'Grant Thornton, Loonheffingen in 2026: de cijfers', url: 'https://www.grantthornton.nl/insights/human-capital-services/loonheffingen-in-2026-de-cijfers/' },
    credits2026: { name: 'Belastingdienst, Heffingskortingen 2026', url: BD + 'fisin/fisin2026/heffingskortingen' },
    tax2027: { name: 'Belastingdienst, Voorlopige aanslag: tarieven en heffingskortingen', url: BD + 'nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen' },
    work2027: { name: 'Belastingdienst, Tabel arbeidskorting 2027', url: BD + 'bldcontentnl/belastingdienst/prive/inkomstenbelasting/heffingskortingen_boxen_tarieven/heffingskortingen/arbeidskorting/tabel-arbeidskorting-2027' },
    method: { name: 'Belastingdienst, Rekenvoorschriften loonadministratie (januari 2025)', url: 'https://download.belastingdienst.nl/belastingdienst/docs/rekenvoorschriften_voor_geautomatiseerde_loonadministratie_lh991z52fd.pdf' },
    special: { name: 'Belastingdienst, Witte tabel bijzondere beloningen 2025', url: 'https://download.belastingdienst.nl/belastingdienst/dl/rekenhulpen/loonheffing/2025/v01/pdf/wit_bb_nl_std_20250101.pdf' },
    handbook: { name: 'Belastingdienst, Handboek Loonheffingen 2026, paragraaf 5.1.8', url: 'https://download.belastingdienst.nl/belastingdienst/docs/handboek-loonheffingen-lh0221t63fd.pdf' },
    student: { name: 'Staatscourant 2007, 140: artikel 64 Uitvoeringsregeling loonbelasting 2001', url: 'https://zoek.officielebekendmakingen.nl/stcrt-2007-140-p27-SC81560.html' },
  },
  // Gross minimum wage per hour. general/bbl: ages 15, 16, 17, 18, 19, 20 and 21 or older. until: the last day the amounts are known for.
  minimum: [
    { from: '2026-01-01', until: '2026-06-30', source: 'wml2026', bblSource: 'bbl2026', general: [4.41, 5.07, 5.81, 7.36, 8.83, 11.77, 14.71], bbl: [4.41, 5.07, 5.81, 6.69, 7.72, 9.05, 14.71] },
    { from: '2026-07-01', until: '2026-12-31', source: 'wml2026', bblSource: 'bbl2026', general: [4.50, 5.17, 5.92, 7.50, 8.99, 11.99, 14.99], bbl: [4.50, 5.17, 5.92, 6.82, 7.87, 9.22, 14.99] },
    // From 2027 there is no separate scale for bbl any more. The amounts normally change again on 1 July.
    { from: '2027-01-01', until: '2027-06-30', source: 'wml2027', bblSource: 'bbl2027', general: [4.59, 6.12, 7.65, 9.56, 11.47, 13.38, 15.29], bbl: [4.59, 6.12, 7.65, 9.56, 11.47, 13.38, 15.29] },
  ],
  // The year in which the wage is paid decides. brackets: [upper limit, percentage]. general: the general tax credit.
  // work: the labour tax credit as [from, amount at that point, percentage above it]; it ends at zero.
  tax: {
    2026: { sources: ['brackets2026', 'credits2026', 'method'], brackets: [[38883, 35.75], [78426, 37.56], [Infinity, 49.5]],
      general: { max: 3115, from: 29736, pct: 6.398 }, work: [[0, 0, 8.324], [11965, 996, 31.009], [25845, 5300, 1.95], [45592, 5685, -6.51]] },
    2027: { sources: ['tax2027', 'work2027', 'method'], brackets: [[39337, 35.84], [80819, 38.02], [Infinity, 49.5]],
      general: { max: 3164, from: 30910, pct: 6.34 }, work: [[0, 0, 8.273], [12438, 1029, 30.297], [26865, 5400, 1.869], [47784, 5791, -6.51]] },
  },
  step: 54,           // yearly wages are rounded down to a multiple of this before the tax is worked out
  holidayPct: 8,      // minimum holiday allowance
  pensionAge: 67,     // from here on other tax rates apply, which this program does not have
};
globalThis.Rules = Rules;

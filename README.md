# Loonstrookcheck

Berekent uit je gewerkte diensten wat je loon zou moeten zijn en vergelijkt dat per regel met je loonstrook. Voor werknemers in Nederland met een uurloon.

*English: works out your expected pay from your shifts and compares it with your Dutch payslip. Use the English button at the top.*

<!-- screenshots:start -->
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/overview-dark.png"><img src="docs/screenshots/overview.png" alt="Het voorbeeld in Loonstrookcheck" width="1200"></picture>
<!-- screenshots:end -->

## Gebruiken

1. Download `Payslip-Checker.html` bij [Releases](../../releases/latest).
2. Dubbelklik op het bestand. Het opent in je browser.
3. Vul je uurloon en diensten in en neem de bedragen van je loonstrook over in de roze kolom.

Installeren is niet nodig. De knop *Voorbeeld* laat een verzonnen loonstrook met een vergeten dienst zien.

## Wat het kan

- Uren, basisloon, toeslagen, vakantiegeld, loonheffing en nettoloon narekenen, met de berekening erbij
- Diensten over middernacht, pauzes, en toeslagen per dag en tijd, ook op feestdagen
- Diensten plakken of uit een CSV-bestand halen
- Controleren op het minimumloon voor je leeftijd op de dag van de dienst, ook bij een verjaardag midden in de periode
- Loonheffing per maand, vier weken of week, met of zonder loonheffingskorting, en met de studenten- en scholierenregeling
- Bijzonder tarief controleren aan de hand van je jaarloon
- Een overzicht opslaan om naar je werkgever te sturen

## Regels en bronnen

Alle bedragen staan met hun bron in [`rules.js`](rules.js), opgezocht op 27 december 2026.

| Regel | Geldig | Bron |
| --- | --- | --- |
| Minimumloon | 1 januari 2026 t/m 30 juni 2027 | Rijksoverheid, [2026](https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2026) en [2027](https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon/bedragen-minimumloon-2027) |
| Minimumloon bbl | 2026; vanaf 2027 geen aparte bedragen meer | Rijksoverheid, [2026](https://www.rijksoverheid.nl/onderwerpen/minimumloon/bedragen-minimumloon-bbl-opleiding/bedragen-minimumloon-bbl-2026) en [2027](https://www.rijksoverheid.nl/actueel/nieuws/2026/04/17/hoger-minimumjeugdloon-vanaf-2027) |
| Vakantiegeld, minimaal 8% | doorlopend | [Rijksoverheid](https://www.rijksoverheid.nl/onderwerpen/vakantiedagen-en-vakantiegeld/vraag-en-antwoord/hoe-hoog-is-mijn-vakantiegeld) |
| Belastingschijven | 2026 | [Grant Thornton](https://www.grantthornton.nl/insights/human-capital-services/loonheffingen-in-2026-de-cijfers/) |
| Heffingskortingen | 2026 | [Belastingdienst](https://www.belastingdienst.nl/wps/wcm/connect/fisin/fisin2026/heffingskortingen) |
| Belastingschijven en heffingskortingen | 2027 | [Belastingdienst](https://www.belastingdienst.nl/wps/wcm/connect/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen) |
| Rekenwijze loonheffing | januari 2025 | [Belastingdienst](https://download.belastingdienst.nl/belastingdienst/docs/rekenvoorschriften_voor_geautomatiseerde_loonadministratie_lh991z52fd.pdf) |

Het minimumloon verandert normaal op 1 januari en 1 juli en de belasting op 1 januari. Voor data waarvan de bedragen ontbreken, zegt het programma dat en rekent het dat deel niet uit.

## Internet en updates

Je gegevens blijven op je eigen computer. Zodra je iets invult of een bestand opent, blokkeert de browser elke verbinding. Het programma onthoudt niets; met *Bewaren* maak je zelf een bestand. Het kijkt hoogstens één keer per dag bij GitHub of er een nieuwe versie is; uitzetten kan bij *Uitleg*. Met *Bijwerken* vervangt het zichzelf in Chrome en Edge. In andere browsers download je zo het nieuwe bestand.

## Waar je op moet letten

- Een cao kan een hoger loon, andere toeslagen of andere regels geven. Die vul je zelf in.
- De loonheffing volgt de rekenregels van januari 2025. De tests vergelijken de uitkomst op de cent met 34 regels uit de [maandtabel](https://www.salaris-informatie.nl/images/stories/loonheffing/loonheffingen2026/nederland-wit/lhtabel-2026-nederland-wit-maand.pdf) en [vierwekentabel](https://www.salaris-informatie.nl/images/stories/loonheffing/loonheffingen2026/nederland-wit/lhtabel-2026-nederland-wit-vierweken.pdf) van 2026 en 13 regels uit de [maandtabel van 2027](https://nettokompas.nl/witte-tabel-2027/), zoals andere websites die overnemen. De week- en kwartaaltabel zijn niet vergeleken.
- Het bijzondere tarief is afgeleid van de gewone tarieven. De tests vergelijken dat met de [officiële tabel van 2025](https://download.belastingdienst.nl/belastingdienst/dl/rekenhulpen/loonheffing/2025/v01/pdf/wit_bb_nl_std_20250101.pdf) en de [tabel van 2027](https://nettokompas.nl/bijzonder-tarief-2027/), niet met die van 2026.
- Bij de studenten- en scholierenregeling is aangenomen dat de belasting over het hele kwartaal tot nu toe wordt berekend, min wat al is ingehouden.
- Alleen voor werknemers onder de AOW-leeftijd die in Nederland wonen.
- Getest in Chromium met verzonnen gegevens, niet met een echte loonstrook. Firefox en Safari zijn niet getest.

## Voor ontwikkelaars

Eén HTML-bestand met JavaScript, omdat een loonstrook zo op je eigen apparaat blijft en er niets geïnstalleerd hoeft te worden. Er zijn geen dependencies. `rules.js` bevat de bedragen per jaar, `calc.js` het rekenwerk, `app.js` de interface, `text.js` de teksten en `example.js` het verzonnen voorbeeld. De bestanden die met `kit` beginnen zijn in elke tool uit [tool-starter](https://github.com/svgbml/tool-starter) hetzelfde.

```
node --test       # tests
node build.js     # maakt dist/Payslip-Checker.html
node look.js      # opent het programma in een browser en maakt schermafbeeldingen (heeft Playwright nodig)
```

Nieuwe bedragen: voeg ze met hun bron toe in `rules.js`. Nieuwe versie uitbrengen: verhoog `version` in `tool.js` en start bij *Actions* de workflow *Release*. De updater werkt alleen als de repository openbaar is.

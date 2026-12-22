import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { baueDaten } from './baue-daten.ts';

const ARTEN = `deutsch,englisch,wissenschaftlich,gruppe,deutsch_alt,englisch_alt,wissenschaftlich_alt
Graugans,Greylag Goose,Anser anser,Gänse & Schwäne,,,
Eisvogel,Common Kingfisher,Alcedo atthis,"Wiedehopf, Eisvogel & Spint",,Kingfisher|River Kingfisher,
`;
const TAXA = `name,rang,eltern,deutsch
Anseriformes,Ordnung,,Gänsevögel
Anatidae,Familie,Anseriformes,Entenvögel
Anser,Gattung,Anatidae,Feldgänse
Coraciiformes,Ordnung,,Rackenvögel
Alcedinidae,Familie,Coraciiformes,Eisvögel
Alcedo,Gattung,Alcedinidae,
`;

describe('baueDaten', () => {
  it('liest Arten und Taxa', () => {
    const { arten, taxa } = baueDaten(ARTEN, TAXA);
    expect(arten[1]).toEqual({
      deutsch: 'Eisvogel',
      englisch: 'Common Kingfisher',
      wissenschaftlich: 'Alcedo atthis',
      gruppe: 'Wiedehopf, Eisvogel & Spint',
      deutschAlt: [],
      englischAlt: ['Kingfisher', 'River Kingfisher'],
      wissenschaftlichAlt: [],
    });
    expect(taxa[0]).toEqual({ name: 'Anseriformes', rang: 'Ordnung', eltern: null, deutsch: 'Gänsevögel' });
    expect(taxa[5]?.deutsch).toBeNull();
  });

  it('verträgt BOM und Windows-Zeilenenden', () => {
    expect(baueDaten('\uFEFF' + ARTEN.replaceAll('\n', '\r\n'), TAXA)).toEqual(baueDaten(ARTEN, TAXA));
  });

  it.each([
    ['leeres Pflichtfeld', ARTEN.replace('Greylag Goose', ''), TAXA, 'arten.csv, Zeile 2: „englisch“ ist leer'],
    ['doppelter deutscher Name', ARTEN.replace('Eisvogel,', 'Graugans,'), TAXA, 'Zeile 3: deutsch „Graugans“ kommt doppelt vor'],
    ['doppelter wissenschaftlicher Name', ARTEN.replace('Alcedo atthis', 'Anser anser'), TAXA, 'Zeile 3: wissenschaftlich „Anser anser“ kommt doppelt vor'],
    ['unbekannte Spalte', ARTEN.replace('gruppe', 'grupe'), TAXA, 'unbekannte Spalte „grupe“'],
    ['fehlende Spalte', ARTEN.replace('gruppe', 'grupe'), TAXA, 'Spalte „gruppe“ fehlt'],
    ['falsche Feldzahl', ARTEN.replace('Schwäne,,,', 'Schwäne,,'), TAXA, 'Zeile 2: 6 statt 7 Felder'],
    ['offenes Anführungszeichen', ARTEN.replace('Spint"', 'Spint'), TAXA, 'Zeile 3: Anführungszeichen nicht geschlossen'],
    ['fehlende Gattung', ARTEN, TAXA.replace('Anser,', 'Branta,'), 'Zeile 2: Gattung „Anser“ fehlt in taxonomie.csv'],
    ['unbekannter Rang', ARTEN, TAXA.replace('Anser,Gattung', 'Anser,Gatung'), 'Zeile 4: unbekannter Rang „Gatung“'],
    ['fehlende Eltern', ARTEN, TAXA.replace('Gattung,Anatidae', 'Gattung,'), 'Zeile 4: „eltern“ fehlt'],
    ['unbekannte Eltern', ARTEN, TAXA.replace('Gattung,Anatidae', 'Gattung,Anatide'), 'Eltern-Taxon „Anatide“ gibt es nicht'],
    ['verdrehte Ränge', ARTEN, TAXA.replace('Familie,Anseriformes', 'Familie,Anser'), 'Zeile 3: Familie kann nicht unter „Anser“ (Gattung) stehen'],
    ['doppeltes Taxon', ARTEN, TAXA + 'Alcedo,Gattung,Alcedinidae,\n', 'Zeile 8: name „Alcedo“ kommt doppelt vor'],
  ])('meldet: %s', (_, arten, taxa, meldung) => {
    expect(() => baueDaten(arten, taxa)).toThrow(meldung);
  });

  it('nennt alle Fehler auf einmal', () => {
    const arten = ARTEN.replace('Greylag Goose', '').replace('Common Kingfisher', '');
    expect(() => baueDaten(arten, TAXA)).toThrow(/Zeile 2[^]*Zeile 3/);
  });

  it('akzeptiert die echten Dateien', () => {
    const lies = (datei: string) => readFileSync(new URL(`../../data/${datei}`, import.meta.url), 'utf8');
    const { arten, taxa } = baueDaten(lies('arten.csv'), lies('taxonomie.csv'));
    expect(arten.length).toBeGreaterThan(200);
    expect(taxa.length).toBeGreaterThan(200);
  });
});

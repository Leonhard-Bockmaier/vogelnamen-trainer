export interface CsvTabelle {
  kopf: string[];
  zeilen: { nr: number; felder: string[] }[];
}

/** Komma-getrennt, Anführungszeichen für Felder mit Komma, ein Datensatz pro Zeile. */
export function leseCsv(text: string): CsvTabelle {
  const zeilen = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((zeile, i) => ({ nr: i + 1, zeile }))
    .filter(({ zeile }) => zeile.trim() !== '')
    .map(({ nr, zeile }) => ({ nr, felder: leseZeile(zeile, nr) }));
  const kopf = zeilen.shift()?.felder ?? [];
  return { kopf, zeilen };
}

function leseZeile(zeile: string, nr: number): string[] {
  const felder: string[] = [];
  let feld = '';
  let inAnfuehrung = false;
  for (let i = 0; i < zeile.length; i++) {
    const z = zeile[i];
    if (inAnfuehrung) {
      if (z !== '"') feld += z;
      else if (zeile[i + 1] === '"') feld += zeile[i++];
      else inAnfuehrung = false;
    } else if (z === '"') {
      inAnfuehrung = true;
    } else if (z === ',') {
      felder.push(feld.trim());
      feld = '';
    } else {
      feld += z;
    }
  }
  if (inAnfuehrung) throw new Error(`Zeile ${nr}: Anführungszeichen nicht geschlossen`);
  felder.push(feld.trim());
  return felder;
}

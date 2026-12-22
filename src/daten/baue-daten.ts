import { leseCsv } from './csv.ts';
import { RAENGE, type Art, type Daten, type Rang, type Taxon } from './typen.ts';

const ARTEN_SPALTEN = {
  pflicht: ['deutsch', 'englisch', 'wissenschaftlich', 'gruppe'],
  optional: ['deutsch_alt', 'englisch_alt', 'wissenschaftlich_alt'],
};
const TAXA_SPALTEN = { pflicht: ['name', 'rang'], optional: ['eltern', 'deutsch'] };

type Zeile = { ort: string; wert: (spalte: string) => string };

/** Liest und prüft beide CSV-Dateien. Wirft einen Fehler, der alle Probleme auf einmal nennt. */
export function baueDaten(artenCsv: string, taxonomieCsv: string): Daten {
  const fehler: string[] = [];
  const artZeilen = leseTabelle('arten.csv', artenCsv, ARTEN_SPALTEN, fehler);
  const taxonZeilen = leseTabelle('taxonomie.csv', taxonomieCsv, TAXA_SPALTEN, fehler);

  pruefeEindeutig(artZeilen, 'deutsch', fehler);
  pruefeEindeutig(artZeilen, 'wissenschaftlich', fehler);
  pruefeEindeutig(taxonZeilen, 'name', fehler);

  const taxa = leseTaxa(taxonZeilen, fehler);
  const gattungen = new Set(taxa.filter((t) => t.rang === 'Gattung').map((t) => t.name));
  const arten = artZeilen.map(({ ort, wert }): Art => {
    const wissenschaftlich = wert('wissenschaftlich');
    const gattung = wissenschaftlich.split(' ')[0] ?? '';
    if (gattung && !gattungen.has(gattung))
      fehler.push(`${ort}: Gattung „${gattung}“ fehlt in taxonomie.csv`);
    return {
      deutsch: wert('deutsch'),
      englisch: wert('englisch'),
      wissenschaftlich,
      gruppe: wert('gruppe'),
      deutschAlt: liste(wert('deutsch_alt')),
      englischAlt: liste(wert('englisch_alt')),
      wissenschaftlichAlt: liste(wert('wissenschaftlich_alt')),
    };
  });

  if (fehler.length) throw new Error(`Fehler in den Artendaten:\n- ${fehler.join('\n- ')}`);
  return { arten, taxa };
}

function leseTaxa(zeilen: Zeile[], fehler: string[]): Taxon[] {
  const rangVon = new Map(zeilen.map(({ wert }) => [wert('name'), wert('rang')]));
  const hoehe = (rang: string | undefined) => RAENGE.indexOf(rang as Rang);
  return zeilen.map(({ ort, wert }) => {
    const rang = wert('rang');
    const eltern = wert('eltern');
    if (rang && hoehe(rang) < 0) {
      fehler.push(`${ort}: unbekannter Rang „${rang}“`);
    } else if (!eltern) {
      if (rang && rang !== 'Ordnung') fehler.push(`${ort}: „eltern“ fehlt (nur Ordnungen haben keine)`);
    } else if (!rangVon.has(eltern)) {
      fehler.push(`${ort}: Eltern-Taxon „${eltern}“ gibt es nicht`);
    } else if (rang && hoehe(rangVon.get(eltern)) >= hoehe(rang)) {
      fehler.push(`${ort}: ${rang} kann nicht unter „${eltern}“ (${rangVon.get(eltern)}) stehen`);
    }
    return { name: wert('name'), rang: rang as Rang, eltern: eltern || null, deutsch: wert('deutsch') || null };
  });
}

function leseTabelle(
  datei: string,
  text: string,
  spalten: { pflicht: string[]; optional: string[] },
  fehler: string[],
): Zeile[] {
  let tabelle;
  try {
    tabelle = leseCsv(text);
  } catch (e) {
    fehler.push(`${datei}, ${(e as Error).message}`);
    return [];
  }
  const { kopf, zeilen } = tabelle;
  const bekannt = [...spalten.pflicht, ...spalten.optional];
  const kopfFehler = [
    ...kopf.filter((s) => !bekannt.includes(s)).map((s) => `${datei}: unbekannte Spalte „${s}“`),
    ...kopf.filter((s, i) => kopf.indexOf(s) !== i).map((s) => `${datei}: Spalte „${s}“ doppelt`),
    ...spalten.pflicht.filter((s) => !kopf.includes(s)).map((s) => `${datei}: Spalte „${s}“ fehlt`),
  ];
  if (kopfFehler.length) {
    fehler.push(...kopfFehler);
    return [];
  }
  return zeilen.flatMap(({ nr, felder }) => {
    const ort = `${datei}, Zeile ${nr}`;
    if (felder.length !== kopf.length) {
      fehler.push(`${ort}: ${felder.length} statt ${kopf.length} Felder`);
      return [];
    }
    const wert = (spalte: string) => felder[kopf.indexOf(spalte)] ?? '';
    for (const s of spalten.pflicht) if (!wert(s)) fehler.push(`${ort}: „${s}“ ist leer`);
    return [{ ort, wert }];
  });
}

function pruefeEindeutig(zeilen: Zeile[], spalte: string, fehler: string[]) {
  const gesehen = new Set<string>();
  for (const { ort, wert } of zeilen) {
    const w = wert(spalte);
    if (w && gesehen.has(w)) fehler.push(`${ort}: ${spalte} „${w}“ kommt doppelt vor`);
    gesehen.add(w);
  }
}

const liste = (s: string) => s.split('|').map((t) => t.trim()).filter(Boolean);

export type Ergebnis = 'richtig' | 'fast' | 'falsch';

/** Groß-/Kleinschreibung, Leerzeichen, Binde- und Apostrophzeichen sowie ß/ss spielen keine Rolle. */
export const normalisiere = (s: string) =>
  s.normalize('NFC').toLowerCase().replace(/ß/g, 'ss').replace(/[\s\-‐‑–'’‘`´]/g, '');

/**
 * Prüft eine getippte Antwort. Kleine Tippfehler ergeben „fast“, außer die Eingabe
 * passt besser zu einer der `falschen` Antworten (Buntspecht / Blutspecht).
 */
export function pruefeAntwort(eingabe: string, loesungen: string[], falsche: string[]): Ergebnis {
  const e = normalisiere(eingabe);
  if (!e) return 'falsch';
  const richtige = loesungen.map(normalisiere);
  if (richtige.includes(e)) return 'richtig';
  const treffer = richtige.map((r) => ({ abstand: levenshtein(e, r), toleranz: toleranz(r) }));
  const passend = treffer.filter((t) => t.abstand <= t.toleranz).map((t) => t.abstand);
  if (!passend.length) return 'falsch';
  const abstand = Math.min(...passend);
  return falsche.some((f) => levenshtein(e, normalisiere(f)) < abstand) ? 'falsch' : 'fast';
}

const toleranz = (wort: string) => (wort.length < 5 ? 0 : wort.length < 9 ? 1 : 2);

export function levenshtein(a: string, b: string): number {
  let zeile = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const neu = [i];
    for (let j = 1; j <= b.length; j++)
      neu.push(Math.min(zeile[j]! + 1, neu[j - 1]! + 1, zeile[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    zeile = neu;
  }
  return zeile[b.length]!;
}

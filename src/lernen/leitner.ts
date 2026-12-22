import type { Ergebnis } from './antwort.ts';

export type Fach = 1 | 2 | 3 | 4 | 5;

export interface Stand {
  fach: Fach;
  /** Lokales Datum JJJJ-MM-TT, ab dem die Karte wieder fällig ist */
  faellig: string;
  /** Beim letzten ersten Versuch einer Sitzung falsch beantwortet */
  problem: boolean;
}

/** Karten-ID → Stand; fehlende Karten sind neu. */
export type Fortschritt = Readonly<Record<string, Stand>>;

const TAGE: Record<Fach, number> = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 21 };

export function datum(d: Date, plusTage = 0): string {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + plusTage);
  const zwei = (n: number) => String(n).padStart(2, '0');
  return `${t.getFullYear()}-${zwei(t.getMonth() + 1)}-${zwei(t.getDate())}`;
}

export const istFaellig = (stand: Stand, jetzt: Date) => stand.faellig <= datum(jetzt);

/** `wiederholung`: Karte kam in dieser Sitzung schon dran; sie bleibt dann ein Problemfall. */
export function bewerte(alt: Stand | undefined, ergebnis: Ergebnis, jetzt: Date, wiederholung = false): Stand {
  const bisher = alt?.fach ?? 1;
  const fach = ergebnis === 'falsch' ? 1 : ergebnis === 'fast' ? bisher : (Math.min(bisher + 1, 5) as Fach);
  return {
    fach,
    faellig: datum(jetzt, TAGE[fach]),
    problem: ergebnis === 'falsch' || (wiederholung && (alt?.problem ?? false)),
  };
}

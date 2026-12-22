import type { Ergebnis } from './antwort.ts';
import type { Karte } from './karten.ts';
import { bewerte, istFaellig, type Fortschritt, type Stand } from './leitner.ts';
import { mische, type Zufall } from './zufall.ts';

export type Modus = 'tippen' | 'auswahl' | 'aufdecken';

/** Leere Liste = automatisch: Multiple Choice bis Fach 2, danach Eintippen. */
export function waehleModus(modi: Modus[], stand: Stand | undefined, zufall: Zufall): Modus {
  if (modi.length) return modi[Math.floor(zufall() * modi.length)]!;
  return (stand?.fach ?? 1) >= 3 ? 'tippen' : 'auswahl';
}

export interface Sitzung {
  /** Die erste Karte ist an der Reihe */
  offen: readonly Karte[];
  gesamt: number;
  /** Ergebnis des jeweils ersten Versuchs, nach Karten-ID */
  ersteVersuche: Readonly<Record<string, Ergebnis>>;
  /** Freies Üben lässt den Fortschritt unberührt */
  frei: boolean;
}

export interface SitzungsOptionen {
  /** null = alle fälligen */
  laenge: number | null;
  maxNeu: number;
  nurProblemfaelle: boolean;
}

/** Fällige Karten zuerst (am längsten überfällige vorn), dann neue. */
export function starteSitzung(
  karten: Karte[],
  fortschritt: Fortschritt,
  { laenge, maxNeu, nurProblemfaelle }: SitzungsOptionen,
  jetzt: Date,
  zufall: Zufall,
): Sitzung {
  const gemischt = mische(karten, zufall);
  const faellig = gemischt
    .flatMap((karte) => {
      const stand = fortschritt[karte.id];
      return stand && istFaellig(stand, jetzt) && (!nurProblemfaelle || stand.problem) ? [{ karte, stand }] : [];
    })
    .sort((a, b) => (a.stand.faellig < b.stand.faellig ? -1 : a.stand.faellig > b.stand.faellig ? 1 : 0))
    .map((k) => k.karte);
  const neue = nurProblemfaelle ? [] : gemischt.filter((k) => !fortschritt[k.id]).slice(0, maxNeu);
  return neueSitzung([...faellig, ...neue].slice(0, laenge ?? undefined), false);
}

/** Alle Karten ohne Rücksicht auf Fälligkeit; auch für „Fehler nochmal üben“. */
export const uebeFrei = (karten: Karte[], zufall: Zufall) => neueSitzung(mische(karten, zufall), true);

const neueSitzung = (offen: Karte[], frei: boolean): Sitzung => ({ offen, gesamt: offen.length, ersteVersuche: {}, frei });

/** So viele andere Karten liegen zwischen einem Fehler und der Wiederholung. */
const ABSTAND = 4;

/** Wertet die aktuelle Karte. Falsche Karten kommen später in der Sitzung wieder, bis sie sitzen. */
export function beantworte(
  sitzung: Sitzung,
  fortschritt: Fortschritt,
  ergebnis: Ergebnis,
  jetzt: Date,
): { sitzung: Sitzung; fortschritt: Fortschritt } {
  const [karte, ...rest] = sitzung.offen;
  if (!karte) throw new Error('Die Sitzung ist schon zu Ende');
  const wiederholung = karte.id in sitzung.ersteVersuche;
  return {
    sitzung: {
      ...sitzung,
      offen: ergebnis === 'falsch' ? [...rest.slice(0, ABSTAND), karte, ...rest.slice(ABSTAND)] : rest,
      ersteVersuche: wiederholung ? sitzung.ersteVersuche : { ...sitzung.ersteVersuche, [karte.id]: ergebnis },
    },
    fortschritt: sitzung.frei
      ? fortschritt
      : { ...fortschritt, [karte.id]: bewerte(fortschritt[karte.id], ergebnis, jetzt, wiederholung) },
  };
}

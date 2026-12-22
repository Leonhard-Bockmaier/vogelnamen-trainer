import type { Baum } from './daten/baum.ts';
import { RAENGE, type Daten, type Rang } from './daten/typen.ts';
import type { Auswahl } from './lernen/auswahl.ts';
import { RICHTUNGEN, type Richtung } from './lernen/karten.ts';
import type { Fortschritt, Stand } from './lernen/leitner.ts';
import type { Modus } from './lernen/sitzung.ts';

export const STUFEN = ['aus', 'mitlesen', 'mitlernen'] as const;
export type Stufe = (typeof STUFEN)[number];
export const MODI: readonly Modus[] = ['auswahl', 'tippen', 'aufdecken'];
export const LAENGEN = [10, 20, 50, null] as const;

export interface Einstellungen {
  richtungen: Richtung[];
  /** Leer = automatisch */
  modi: Modus[];
  auswahl: Auswahl;
  stufe: Stufe;
  /** Abgefragte Ebenen beim Mitlernen */
  raenge: Rang[];
  laenge: number | null;
  maxNeu: number;
  nurProblemfaelle: boolean;
}

export const STANDARD: Einstellungen = {
  richtungen: ['de-en', 'de-wiss'],
  modi: [],
  auswahl: { ansicht: 'taxonomie', taxa: [] },
  stufe: 'mitlesen',
  raenge: ['Ordnung', 'Familie'],
  laenge: 20,
  maxNeu: 10,
  nurProblemfaelle: false,
};

const FORTSCHRITT = 'vogelnamen.fortschritt';
const EINSTELLUNGEN = 'vogelnamen.einstellungen';

export type Ablage = Pick<Storage, 'getItem' | 'setItem'>;

const istObjekt = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

function istStand(x: unknown): x is Stand {
  return (
    istObjekt(x) &&
    [1, 2, 3, 4, 5].includes(x.fach as number) &&
    typeof x.faellig === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(x.faellig) &&
    typeof x.problem === 'boolean'
  );
}

function lies(ablage: Ablage, schluessel: string): unknown {
  const text = ablage.getItem(schluessel);
  if (text === null) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // Unlesbares nicht stillschweigend überschreiben
    ablage.setItem(`${schluessel}.defekt`, text);
    return undefined;
  }
}

const gueltigeKarten = (karten: Record<string, unknown>): Fortschritt =>
  Object.fromEntries(Object.entries(karten).filter((e): e is [string, Stand] => istStand(e[1])));

export function ladeFortschritt(ablage: Ablage): Fortschritt {
  const roh = lies(ablage, FORTSCHRITT);
  return istObjekt(roh) && istObjekt(roh.karten) ? gueltigeKarten(roh.karten) : {};
}

export const ersetzeFortschritt = (ablage: Ablage, karten: Fortschritt) =>
  ablage.setItem(FORTSCHRITT, JSON.stringify({ version: 1, karten }));

/** Schreibt nur diese eine Karte, damit ein zweiter Tab nichts verliert. Gibt den neuen Stand zurück. */
export function speichereKarte(ablage: Ablage, id: string, stand: Stand): Fortschritt {
  const karten = { ...ladeFortschritt(ablage), [id]: stand };
  ersetzeFortschritt(ablage, karten);
  return karten;
}

const APP = 'vogelnamen-trainer';

export const exportiere = (karten: Fortschritt, jetzt: Date) =>
  JSON.stringify({ app: APP, version: 1, exportiert: jetzt.toISOString(), karten }, null, 1);

/** Liest eine Sicherung. Wirft einen Fehler mit verständlicher Meldung, wenn die Datei nicht passt. */
export function importiere(text: string): { fortschritt: Fortschritt; ungueltig: number } {
  let roh: unknown;
  try {
    roh = JSON.parse(text);
  } catch {
    roh = undefined;
  }
  if (!istObjekt(roh) || roh.app !== APP || !istObjekt(roh.karten))
    throw new Error('Das ist keine Sicherung des Vogelnamen-Trainers.');
  if (roh.version !== 1) throw new Error('Diese Sicherung stammt aus einer neueren Version der App.');
  const fortschritt = gueltigeKarten(roh.karten);
  const anzahl = Object.keys(fortschritt).length;
  if (!anzahl) throw new Error('Die Sicherung enthält keinen Lernstand.');
  return { fortschritt, ungueltig: Object.keys(roh.karten).length - anzahl };
}

/** Ungültige oder veraltete Werte (z. B. umbenannte Taxa) fallen weg bzw. auf den Standard zurück. */
export function ladeEinstellungen(ablage: Ablage, daten: Daten): Einstellungen {
  const roh = lies(ablage, EINSTELLUNGEN);
  if (!istObjekt(roh)) return STANDARD;
  const aus = <T>(wert: unknown, erlaubt: readonly T[], sonst: T[]): T[] =>
    Array.isArray(wert) ? erlaubt.filter((e) => wert.includes(e)) : sonst;
  const eines = <T>(wert: unknown, erlaubt: readonly T[], sonst: T): T =>
    erlaubt.includes(wert as T) ? (wert as T) : sonst;
  const a = istObjekt(roh.auswahl) ? roh.auswahl : {};
  return {
    richtungen: aus(roh.richtungen, RICHTUNGEN, STANDARD.richtungen),
    modi: aus(roh.modi, MODI, STANDARD.modi),
    auswahl:
      a.ansicht === 'lerngruppen'
        ? { ansicht: 'lerngruppen', gruppen: aus(a.gruppen, [...new Set(daten.arten.map((x) => x.gruppe))], []) }
        : { ansicht: 'taxonomie', taxa: aus(a.taxa, daten.taxa.map((t) => t.name), []) },
    stufe: eines(roh.stufe, STUFEN, STANDARD.stufe),
    raenge: aus(roh.raenge, RAENGE, STANDARD.raenge),
    laenge: eines<number | null>(roh.laenge, LAENGEN, STANDARD.laenge),
    maxNeu: Number.isInteger(roh.maxNeu) && (roh.maxNeu as number) >= 0 ? (roh.maxNeu as number) : STANDARD.maxNeu,
    nurProblemfaelle: roh.nurProblemfaelle === true,
  };
}

export const speichereEinstellungen = (ablage: Ablage, e: Einstellungen) =>
  ablage.setItem(EINSTELLUNGEN, JSON.stringify(e));

/** Alles, was die Screens brauchen. */
export interface Kontext {
  daten: Daten;
  baum: Baum;
  einstellungen: Einstellungen;
  fortschritt: Fortschritt;
  merkeKarte(id: string, stand: Stand): void;
  ersetzeFortschritt(karten: Fortschritt): void;
  merkeEinstellungen(e: Einstellungen): void;
}

import type { Karte, Richtung } from '../lernen/karten.ts';
import type { Modus } from '../lernen/sitzung.ts';
import type { Stufe } from '../speicher.ts';

export const RICHTUNG: Record<Richtung, string> = {
  'de-en': 'Deutsch → Englisch',
  'de-wiss': 'Deutsch → Wissenschaftlich',
  'en-de': 'Englisch → Deutsch',
  'wiss-de': 'Wissenschaftlich → Deutsch',
};
export const MODUS: Record<Modus, string> = {
  auswahl: 'Multiple Choice',
  tippen: 'Eintippen',
  aufdecken: 'Aufdecken',
};
export const STUFE: Record<Stufe, string> = { aus: 'Aus', mitlesen: 'Mitlesen', mitlernen: 'Mitlernen' };

const ZIEL: Record<Richtung, string> = {
  'de-en': 'auf Englisch',
  'de-wiss': 'wissenschaftlich',
  'en-de': 'auf Deutsch',
  'wiss-de': 'auf Deutsch',
};

export interface Frage {
  /** Der Name, um den es geht */
  begriff: string;
  begriffKursiv: boolean;
  auftrag: string;
  antwortKursiv: boolean;
}

export function frage(karte: Karte): Frage {
  if (karte.typ === 'name') {
    const { art, richtung } = karte;
    return {
      begriff: richtung === 'en-de' ? art.englisch : richtung === 'wiss-de' ? art.wissenschaftlich : art.deutsch,
      begriffKursiv: richtung === 'wiss-de',
      auftrag: `Wie heißt diese Art ${ZIEL[richtung]}?`,
      antwortKursiv: richtung === 'de-wiss',
    };
  }
  // Alle Rangbezeichnungen sind weiblich (auch die Tribus)
  const { taxon } = karte;
  if (karte.typ === 'zuordnung')
    return {
      begriff: karte.art.deutsch,
      begriffKursiv: false,
      auftrag: `Zu welcher ${taxon.rang} gehört diese Art?`,
      antwortKursiv: false,
    };
  const gattung = taxon.rang === 'Gattung';
  const nachDeutsch = karte.richtung === 'wiss-de';
  return {
    begriff: nachDeutsch ? taxon.name : taxon.deutsch!,
    begriffKursiv: nachDeutsch && gattung,
    auftrag: `Wie heißt diese ${taxon.rang} ${ZIEL[karte.richtung]}?`,
    antwortKursiv: !nachDeutsch && gattung,
  };
}

import { taxonAufRang, verwandtschaft, type Baum } from '../daten/baum.ts';
import type { Art, Daten, Rang, Taxon } from '../daten/typen.ts';
import { mische, type Zufall } from './zufall.ts';

export const RICHTUNGEN = ['de-en', 'de-wiss', 'en-de', 'wiss-de'] as const;
export type Richtung = (typeof RICHTUNGEN)[number];

export type Karte =
  /** Name einer Art übersetzen */
  | { typ: 'name'; id: string; art: Art; richtung: Richtung }
  /** Art einem Taxon zuordnen: „Zu welcher Familie gehört …?“ */
  | { typ: 'zuordnung'; id: string; art: Art; taxon: Taxon }
  /** Name eines Taxons übersetzen */
  | { typ: 'taxon'; id: string; taxon: Taxon; richtung: 'wiss-de' | 'de-wiss' };

/** An dieser ID hängt der Lernfortschritt. */
export const kartenId = (art: Art, richtung: Richtung) => `art:${art.deutsch}:${richtung}`;

const OPTIONEN = 4;

/** `raenge` nur beim Mitlernen füllen, sonst leer lassen. */
export function baueKarten(daten: Daten, baum: Baum, arten: Art[], richtungen: Richtung[], raenge: Rang[]): Karte[] {
  const karten: Karte[] = [];
  for (const art of arten)
    for (const richtung of richtungen) karten.push({ typ: 'name', id: kartenId(art, richtung), art, richtung });

  const taxa = new Set<Taxon>();
  for (const rang of raenge) {
    // Bei zu wenigen Taxa verrät sich die Antwort (z. B. nur eine Unterordnung)
    const lohnt = daten.taxa.filter((t) => t.rang === rang).length >= OPTIONEN;
    for (const art of arten) {
      const taxon = taxonAufRang(baum.strang(art), rang);
      if (!taxon) continue;
      taxa.add(taxon);
      if (lohnt) karten.push({ typ: 'zuordnung', id: `art:${art.deutsch}:${rang}`, art, taxon });
    }
  }
  for (const taxon of taxa) {
    if (!taxon.deutsch) continue;
    for (const richtung of ['wiss-de', 'de-wiss'] as const)
      karten.push({ typ: 'taxon', id: `taxon:${taxon.name}:${richtung}`, taxon, richtung });
  }
  return karten;
}

/** Akzeptierte Antworten; die erste ist die Hauptantwort. */
export function loesungen(karte: Karte): string[] {
  if (karte.typ === 'name') return namenDerArt(karte.art, karte.richtung);
  if (karte.typ === 'taxon') return [namenDesTaxons(karte.taxon, karte.richtung)!];
  const { deutsch, name } = karte.taxon;
  return deutsch ? [deutsch, name] : [name];
}

function namenDerArt(art: Art, richtung: Richtung): string[] {
  if (richtung === 'de-en') return [art.englisch, ...art.englischAlt];
  if (richtung === 'de-wiss') return [art.wissenschaftlich, ...art.wissenschaftlichAlt];
  return [art.deutsch, ...art.deutschAlt];
}

const namenDesTaxons = (t: Taxon, richtung: 'wiss-de' | 'de-wiss') => (richtung === 'wiss-de' ? t.deutsch : t.name);

/** Antworten, die zu anderen Arten bzw. Taxa gehören und daher nie als Tippfehler durchgehen. */
export function falscheAntworten(karte: Karte, daten: Daten): string[] {
  const richtig = new Set(loesungen(karte));
  const alle =
    karte.typ === 'name'
      ? daten.arten.flatMap((a) => namenDerArt(a, karte.richtung))
      : karte.typ === 'taxon'
        ? daten.taxa.map((t) => namenDesTaxons(t, karte.richtung))
        : daten.taxa.flatMap((t) => [t.deutsch, t.name]);
  return alle.filter((n): n is string => n !== null && !richtig.has(n));
}

/** Vier gemischte Optionen: die Hauptantwort und die nächsten Verwandten als Ablenker. */
export function optionen(karte: Karte, daten: Daten, baum: Baum, zufall: Zufall): string[] {
  const kandidaten =
    karte.typ === 'name'
      ? daten.arten.map((a) => ({
          text: namenDerArt(a, karte.richtung)[0]!,
          naehe: verwandtschaft(baum.strang(a), baum.strang(karte.art)),
        }))
      : daten.taxa.map((t) => ({
          text: karte.typ === 'taxon' ? namenDesTaxons(t, karte.richtung) : (t.deutsch ?? t.name),
          // Gleicher Rang zuerst, andere nur als Notbehelf
          naehe: verwandtschaft(baum.pfad(t.name), baum.pfad(karte.taxon.name)) + (t.rang === karte.taxon.rang ? 10 : 0),
        }));
  const richtig = loesungen(karte);
  const texte = mische(kandidaten, zufall)
    .sort((a, b) => b.naehe - a.naehe)
    .map((k) => k.text)
    .filter((t): t is string => t !== null && !richtig.includes(t));
  return mische([richtig[0]!, ...[...new Set(texte)].slice(0, OPTIONEN - 1)], zufall);
}

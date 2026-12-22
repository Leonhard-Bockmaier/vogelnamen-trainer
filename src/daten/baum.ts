import { RAENGE, type Art, type Daten, type Rang, type Taxon } from './typen.ts';

/** Taxonomischer Baum mit den Arten als Blättern. */
export interface Baum {
  taxon(name: string): Taxon;
  /** Taxa von der Ordnung bis zum genannten Taxon einschließlich */
  pfad(name: string): Taxon[];
  /** Taxa einer Art von der Ordnung bis zur Gattung */
  strang(art: Art): Taxon[];
  /** Direkte Untertaxa; ohne Namen die Ordnungen */
  kinder(name?: string): Taxon[];
  artenIn(name: string): Art[];
}

export function baueBaum({ arten, taxa }: Daten): Baum {
  const nachName = new Map(taxa.map((t) => [t.name, t]));
  const kinder = new Map<string | undefined, Taxon[]>();
  for (const t of taxa) {
    const eltern = t.eltern ?? undefined;
    kinder.set(eltern, [...(kinder.get(eltern) ?? []), t]);
  }
  const taxon = (name: string) => {
    const t = nachName.get(name);
    if (!t) throw new Error(`Unbekanntes Taxon „${name}“`);
    return t;
  };
  const pfad = (name: string): Taxon[] => {
    const t = taxon(name);
    return t.eltern ? [...pfad(t.eltern), t] : [t];
  };
  const pfade = new Map(taxa.map((t) => [t.name, pfad(t.name)]));
  const strang = (art: Art) => pfade.get(art.wissenschaftlich.split(' ')[0]!) ?? [];
  const artenIn = new Map<string, Art[]>(taxa.map((t) => [t.name, []]));
  for (const art of arten) for (const t of strang(art)) artenIn.get(t.name)!.push(art);

  return {
    taxon,
    pfad: (name) => pfade.get(name) ?? pfad(name),
    strang,
    kinder: (name) => kinder.get(name) ?? [],
    artenIn: (name) => artenIn.get(name) ?? [],
  };
}

export const taxonAufRang = (strang: Taxon[], rang: Rang) => strang.find((t) => t.rang === rang);

/**
 * Wie eng zwei Stränge verwandt sind: Rang des tiefsten gemeinsamen Taxons,
 * 0 = nichts gemeinsam, 6 = gleiche Gattung.
 */
export function verwandtschaft(a: Taxon[], b: Taxon[]): number {
  let naehe = 0;
  for (let i = 0; i < a.length && a[i] === b[i]; i++) naehe = RAENGE.indexOf(a[i]!.rang) + 1;
  return naehe;
}

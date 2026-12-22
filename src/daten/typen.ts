/** Von oben nach unten geordnet. */
export const RAENGE = ['Ordnung', 'Unterordnung', 'Familie', 'Unterfamilie', 'Tribus', 'Gattung'] as const;
export type Rang = (typeof RAENGE)[number];

export interface Art {
  /** Zugleich die Identität der Art, an der der Lernfortschritt hängt */
  deutsch: string;
  englisch: string;
  wissenschaftlich: string;
  gruppe: string;
  deutschAlt: string[];
  englischAlt: string[];
  wissenschaftlichAlt: string[];
}

export interface Taxon {
  /** Wissenschaftlicher Name, eindeutig */
  name: string;
  rang: Rang;
  /** Name des nächsthöheren Taxons; null bei Ordnungen */
  eltern: string | null;
  deutsch: string | null;
}

export interface Daten {
  arten: Art[];
  taxa: Taxon[];
}

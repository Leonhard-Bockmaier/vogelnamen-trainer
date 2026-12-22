import { describe, expect, it } from 'vitest';
import { RAENGE } from '../daten/typen.ts';
import { baueKarten, loesungen, optionen, RICHTUNGEN, type Karte } from './karten.ts';
import { art, baum, daten, zufallMit } from './testdaten.ts';

const alle = baueKarten(daten, baum, daten.arten, [...RICHTUNGEN], [...RAENGE]);
const karte = (id: string) => alle.find((k) => k.id === id) as Karte;

describe('baueKarten', () => {
  it('erzeugt ohne Ränge nur Namenskarten', () => {
    const karten = baueKarten(daten, baum, [art('Graugans')], ['de-en', 'de-wiss'], []);
    expect(karten.map((k) => k.id)).toEqual(['art:Graugans:de-en', 'art:Graugans:de-wiss']);
  });

  it('erzeugt beim Mitlernen Zuordnungs- und Taxonkarten', () => {
    const karten = baueKarten(daten, baum, [art('Graugans'), art('Stockente')], [], ['Familie']);
    expect(karten.map((k) => k.id)).toEqual([
      'art:Graugans:Familie', 'art:Stockente:Familie', 'taxon:Anatidae:wiss-de', 'taxon:Anatidae:de-wiss',
    ]);
  });

  it('lässt fehlende Ebenen und fehlende deutsche Namen aus', () => {
    expect(karte('art:Mauersegler:Tribus')).toBeUndefined();
    expect(karte('taxon:Larus:wiss-de')).toBeUndefined();
  });

  it('fragt nicht nach der einzigen Unterordnung', () => {
    expect(karte('art:Kohlmeise:Unterordnung')).toBeUndefined();
    expect(karte('taxon:Passeri:wiss-de')).toBeDefined();
  });

  it('vergibt eindeutige IDs', () => {
    expect(new Set(alle.map((k) => k.id)).size).toBe(alle.length);
  });

  it('deutsche Taxonnamen sind je Rang eindeutig, sonst wäre die Frage mehrdeutig', () => {
    const schluessel = daten.taxa.filter((t) => t.deutsch).map((t) => `${t.rang} ${t.deutsch}`);
    expect(new Set(schluessel).size).toBe(schluessel.length);
  });
});

describe('loesungen', () => {
  it('nimmt Alternativnamen an', () => {
    expect(loesungen(karte('art:Habicht:de-wiss'))).toEqual(['Astur gentilis', 'Accipiter gentilis']);
  });
  it('nimmt bei Zuordnungen beide Sprachen an', () => {
    expect(loesungen(karte('art:Graugans:Familie'))).toEqual(['Entenvögel', 'Anatidae']);
  });
});

describe('optionen', () => {
  it('liefert für jede Karte vier verschiedene mit genau einer richtigen', () => {
    for (const k of alle) {
      const o = optionen(k, daten, baum, zufallMit(1));
      expect(new Set(o).size, k.id).toBe(4);
      expect(o.filter((x) => loesungen(k).includes(x)), k.id).toEqual([loesungen(k)[0]]);
    }
  });

  it('nimmt die nächsten Verwandten', () => {
    for (let saat = 0; saat < 20; saat++) {
      const o = optionen(karte('art:Silbermöwe:en-de'), daten, baum, zufallMit(saat));
      expect(o.every((n) => art(n).wissenschaftlich.startsWith('Larus '))).toBe(true);
    }
  });

  it('bleibt bei Taxa auf demselben Rang', () => {
    const familien = daten.taxa.filter((t) => t.rang === 'Familie').map((t) => t.deutsch);
    const o = optionen(karte('art:Graugans:Familie'), daten, baum, zufallMit(3));
    expect(o.every((n) => familien.includes(n))).toBe(true);
  });
});

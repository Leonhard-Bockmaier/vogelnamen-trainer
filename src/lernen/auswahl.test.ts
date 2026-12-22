import { describe, expect, it } from 'vitest';
import { verwandtschaft } from '../daten/baum.ts';
import { gewaehlteArten, schalteUm, zustand } from './auswahl.ts';
import { art, baum, daten } from './testdaten.ts';

const namen = (taxa: string[]) =>
  gewaehlteArten(daten.arten, baum, { ansicht: 'taxonomie', taxa }).map((a) => a.deutsch);

describe('Baum', () => {
  it('liefert den Strang einer Art', () => {
    expect(baum.strang(art('Graugans')).map((t) => t.name)).toEqual([
      'Anseriformes', 'Anatidae', 'Anserinae', 'Anserini', 'Anser',
    ]);
  });

  it('misst Verwandtschaft am tiefsten gemeinsamen Rang', () => {
    const naehe = (a: string, b: string) => verwandtschaft(baum.strang(art(a)), baum.strang(art(b)));
    expect(naehe('Graugans', 'Blässgans')).toBe(6);
    expect(naehe('Graugans', 'Kanadagans')).toBe(5);
    expect(naehe('Graugans', 'Stockente')).toBe(3);
    expect(naehe('Graugans', 'Kohlmeise')).toBe(0);
  });
});

describe('Auswahl', () => {
  it('ohne Auswahl sind alle Arten dabei', () => {
    expect(namen([])).toHaveLength(daten.arten.length);
  });

  it('kombiniert verschiedene Ebenen', () => {
    const gewaehlt = namen(['Anatidae', 'Larus']);
    expect(gewaehlt).toEqual(expect.arrayContaining(['Graugans', 'Stockente', 'Silbermöwe']));
    expect(gewaehlt).not.toContain('Lachmöwe');
  });

  it('filtert nach Lerngruppen', () => {
    const arten = gewaehlteArten(daten.arten, baum, { ansicht: 'lerngruppen', gruppen: ['Meisen'] });
    expect(arten.map((a) => a.deutsch)).toContain('Bartmeise');
    expect(arten.every((a) => a.gruppe === 'Meisen')).toBe(true);
  });

  it('zeigt volle, teilweise und leere Taxa', () => {
    expect(zustand(baum, ['Larinae'], 'Larus')).toBe('voll');
    expect(zustand(baum, ['Larinae'], 'Laridae')).toBe('teilweise');
    expect(zustand(baum, ['Larinae'], 'Sterninae')).toBe('leer');
  });

  it('wählt ein einzelnes Untertaxon wieder ab', () => {
    const taxa = schalteUm(baum, ['Laridae'], 'Larus');
    expect(namen(taxa)).toEqual(namen(['Laridae']).filter((n) => !baum.artenIn('Larus').includes(art(n))));
    expect(zustand(baum, taxa, 'Laridae')).toBe('teilweise');
  });

  it('fasst vollständige Untertaxa zusammen und ist umkehrbar', () => {
    const ohne = schalteUm(baum, ['Laridae'], 'Larus');
    expect(schalteUm(baum, ohne, 'Larus')).toEqual(['Laridae']);
  });

  it('ersetzt gewählte Untertaxa durch das Obertaxon', () => {
    expect(schalteUm(baum, ['Larus', 'Sterna'], 'Laridae')).toEqual(['Laridae']);
  });

  it('umschalten kehrt für jedes Taxon den Zustand um', () => {
    for (const { name } of daten.taxa) {
      const an = schalteUm(baum, [], name);
      expect(zustand(baum, an, name)).toBe('voll');
      expect(schalteUm(baum, an, name).some((t) => baum.pfad(t).some((u) => u.name === name))).toBe(false);
      expect(zustand(baum, schalteUm(baum, an, name), name)).toBe('leer');
    }
  });
});

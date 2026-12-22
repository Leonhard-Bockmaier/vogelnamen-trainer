import { describe, expect, it } from 'vitest';
import { baueKarten } from './karten.ts';
import { bewerte, datum, istFaellig, type Fach, type Fortschritt, type Stand } from './leitner.ts';
import { beantworte, starteSitzung, uebeFrei, waehleModus } from './sitzung.ts';
import { baum, daten, zufallMit } from './testdaten.ts';

const heute = new Date(2026, 11, 22, 23, 30);
const stand = (fach: Fach, faellig = '2026-12-22', problem = false): Stand => ({ fach, faellig, problem });

describe('Leitner', () => {
  it.each([
    [undefined, 2, '2026-12-23'],
    [1, 2, '2026-12-23'],
    [2, 3, '2026-12-25'],
    [3, 4, '2026-12-29'],
    [4, 5, '2027-01-12'],
    [5, 5, '2027-01-12'],
  ] as const)('richtig aus Fach %s', (fach, neu, faellig) => {
    expect(bewerte(fach && stand(fach), 'richtig', heute)).toEqual(stand(neu, faellig));
  });

  it('falsch führt zurück in Fach 1', () => {
    expect(bewerte(stand(4), 'falsch', heute)).toEqual(stand(1, '2026-12-22', true));
  });

  it('fast richtig bleibt im Fach', () => {
    expect(bewerte(stand(3), 'fast', heute)).toEqual(stand(3, '2026-12-25'));
  });

  it('zählt Kalendertage, auch über die Zeitumstellung', () => {
    expect(datum(new Date(2026, 2, 28, 23, 59), 1)).toBe('2026-03-29');
    expect(istFaellig(stand(2, '2026-12-23'), heute)).toBe(false);
    expect(istFaellig(stand(2, '2026-12-23'), new Date(2026, 11, 23, 0, 1))).toBe(true);
  });
});

describe('Sitzung', () => {
  const karten = baueKarten(daten, baum, daten.arten.slice(0, 30), ['de-en'], []);
  const id = (i: number) => karten[i]!.id;
  const optionen = { laenge: 20, maxNeu: 10, nurProblemfaelle: false };
  const ids = (f: Fortschritt, o = {}) =>
    starteSitzung(karten, f, { ...optionen, ...o }, heute, zufallMit(1)).offen.map((k) => k.id);

  it('führt neue Karten dosiert ein', () => {
    expect(ids({})).toHaveLength(10);
  });

  it('nimmt fällige vor neuen, überfällige zuerst, künftige gar nicht', () => {
    const f = { [id(0)]: stand(2), [id(1)]: stand(3, '2026-12-01'), [id(2)]: stand(2, '2026-12-23') };
    const s = ids(f);
    expect(s.slice(0, 2)).toEqual([id(1), id(0)]);
    expect(s).toHaveLength(12);
    expect(s).not.toContain(id(2));
  });

  it('hält die Länge ein; null bedeutet alle fälligen', () => {
    const f = Object.fromEntries(karten.map((k) => [k.id, stand(1)]));
    expect(ids(f, { laenge: 10 })).toHaveLength(10);
    expect(ids(f, { laenge: null })).toHaveLength(30);
  });

  it('beschränkt sich auf Problemfälle', () => {
    expect(ids({ [id(0)]: stand(1), [id(1)]: stand(1, '2026-12-22', true) }, { nurProblemfaelle: true })).toEqual([id(1)]);
  });

  it('bringt falsche Karten nach vier anderen wieder', () => {
    const start = starteSitzung(karten, {}, optionen, heute, zufallMit(1));
    const karte = start.offen[0]!;
    let z = beantworte(start, {}, 'falsch', heute);
    expect(z.sitzung.offen.indexOf(karte)).toBe(4);
    for (let i = 0; i < 5; i++) z = beantworte(z.sitzung, z.fortschritt, 'richtig', heute);
    expect(z.sitzung.offen).toHaveLength(5);
    expect(z.sitzung.ersteVersuche[karte.id]).toBe('falsch');
    // Aufgestiegen, aber weiter Problemfall, bis sie auf Anhieb sitzt
    expect(z.fortschritt[karte.id]).toEqual(stand(2, '2026-12-23', true));
    expect(bewerte(z.fortschritt[karte.id], 'richtig', new Date(2026, 11, 23)).problem).toBe(false);
  });

  it('wiederholt auch die letzte Karte', () => {
    const s = beantworte(uebeFrei(karten.slice(0, 1), zufallMit(1)), {}, 'falsch', heute).sitzung;
    expect(s.offen).toHaveLength(1);
  });

  it('lässt beim freien Üben den Fortschritt unverändert', () => {
    const f = { [id(0)]: stand(5) };
    const s = uebeFrei(karten, zufallMit(1));
    expect(s.offen).toHaveLength(30);
    expect(beantworte(s, f, 'falsch', heute).fortschritt).toBe(f);
  });
});

describe('waehleModus', () => {
  it('automatisch: erst Auswahl, ab Fach 3 tippen', () => {
    const modus = (s?: Stand) => waehleModus([], s, Math.random);
    expect([modus(), modus(stand(2)), modus(stand(3))]).toEqual(['auswahl', 'auswahl', 'tippen']);
  });
  it('sonst einer der gewählten', () => {
    expect(waehleModus(['aufdecken'], stand(5), Math.random)).toBe('aufdecken');
  });
});

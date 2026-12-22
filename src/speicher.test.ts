import { describe, expect, it } from 'vitest';
import { daten } from './lernen/testdaten.ts';
import { exportiere, importiere, ladeEinstellungen, ladeFortschritt, speichereEinstellungen, speichereKarte, STANDARD, type Ablage } from './speicher.ts';

function ablage(inhalt: Record<string, string> = {}): Ablage & { inhalt: Record<string, string> } {
  return { inhalt, getItem: (k) => inhalt[k] ?? null, setItem: (k, v) => void (inhalt[k] = v) };
}
const stand = { fach: 2, faellig: '2026-12-23', problem: false } as const;

describe('Fortschritt', () => {
  it('übersteht Speichern und Laden', () => {
    const a = ablage();
    speichereKarte(a, 'art:Uhu:de-en', stand);
    speichereKarte(a, 'art:Star:de-en', stand);
    expect(ladeFortschritt(a)).toEqual({ 'art:Uhu:de-en': stand, 'art:Star:de-en': stand });
  });

  it('lässt ungültige Karten weg', () => {
    const karten = { gut: stand, schlecht: { ...stand, fach: 9 }, leer: null };
    const a = ablage({ 'vogelnamen.fortschritt': JSON.stringify({ version: 1, karten }) });
    expect(ladeFortschritt(a)).toEqual({ gut: stand });
  });

  it('hebt unlesbare Daten auf', () => {
    const a = ablage({ 'vogelnamen.fortschritt': '{kaputt' });
    expect(ladeFortschritt(a)).toEqual({});
    expect(a.inhalt['vogelnamen.fortschritt.defekt']).toBe('{kaputt');
  });
});

describe('Sicherung', () => {
  it('übersteht Export und Import', () => {
    const karten = { 'art:Uhu:de-en': stand };
    expect(importiere(exportiere(karten, new Date()))).toEqual({ fortschritt: karten, ungueltig: 0 });
  });

  it('zählt unlesbare Karten', () => {
    const text = JSON.stringify({ app: 'vogelnamen-trainer', version: 1, karten: { gut: stand, schlecht: 1 } });
    expect(importiere(text)).toEqual({ fortschritt: { gut: stand }, ungueltig: 1 });
  });

  it.each([
    ['kein JSON', 'keine Sicherung'],
    ['[]', 'keine Sicherung'],
    ['{"app":"vogelnamen-trainer","version":2,"karten":{}}', 'neueren Version'],
    ['{"app":"vogelnamen-trainer","version":1,"karten":{}}', 'keinen Lernstand'],
  ])('lehnt ab: %s', (text, meldung) => {
    expect(() => importiere(text)).toThrow(meldung);
  });
});

describe('Einstellungen', () => {
  it('beginnt mit dem Standard', () => {
    expect(ladeEinstellungen(ablage(), daten)).toEqual(STANDARD);
  });

  it('übersteht Speichern und Laden', () => {
    const a = ablage();
    const auswahl = { ansicht: 'lerngruppen' as const, gruppen: ['Meisen'] };
    const e = { ...STANDARD, laenge: null, modi: ['tippen' as const], auswahl };
    speichereEinstellungen(a, e);
    expect(ladeEinstellungen(a, daten)).toEqual(e);
  });

  it('entfernt Taxa, die es nicht mehr gibt', () => {
    const a = ablage();
    speichereEinstellungen(a, { ...STANDARD, auswahl: { ansicht: 'taxonomie', taxa: ['Bubulcus', 'Larus'] } });
    expect(ladeEinstellungen(a, daten).auswahl).toEqual({ ansicht: 'taxonomie', taxa: ['Larus'] });
  });
});

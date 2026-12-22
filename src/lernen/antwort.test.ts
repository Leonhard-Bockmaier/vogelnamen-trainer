import { describe, expect, it } from 'vitest';
import { levenshtein, pruefeAntwort } from './antwort.ts';
import { baueKarten, falscheAntworten, loesungen, RICHTUNGEN } from './karten.ts';
import { baum, daten } from './testdaten.ts';
import { RAENGE } from '../daten/typen.ts';

describe('pruefeAntwort', () => {
  it.each([
    ['temmincks stint', ["Temminck's Stint"], 'richtig'],
    ['Temminck’s Stint', ["Temminck's Stint"], 'richtig'],
    ['eurasian eagle owl', ['Eurasian Eagle-Owl'], 'richtig'],
    ['Bläßgans', ['Blässgans'], 'richtig'],
    ['Goosander', ['Common Merganser', 'Goosander'], 'richtig'],
    ['Common Mergansr', ['Common Merganser', 'Goosander'], 'fast'],
    ['Gosander', ['Common Merganser', 'Goosander'], 'fast'],
    ['Rof', ['Ruff'], 'falsch'],
    ['Mute Swan', ['Whooper Swan'], 'falsch'],
    ['  ', ['Ruff'], 'falsch'],
  ])('%s', (eingabe, richtige, erwartet) => {
    expect(pruefeAntwort(eingabe, richtige, [])).toBe(erwartet);
  });

  it('wertet eine andere Art nicht als Tippfehler', () => {
    expect(levenshtein('blutspecht', 'buntspecht')).toBe(2);
    expect(pruefeAntwort('Blutspecht', ['Buntspecht'], ['Blutspecht'])).toBe('falsch');
    expect(pruefeAntwort('Buntspechd', ['Buntspecht'], ['Blutspecht'])).toBe('fast');
  });

  it('erkennt bei allen echten Karten richtige und fremde Antworten', () => {
    // Je Kartenart genügt eine Stichprobe: alle Paare wären Millionen Vergleiche
    const karten = baueKarten(daten, baum, daten.arten, [...RICHTUNGEN], [...RAENGE]).filter((_, i) => i % 7 === 0);
    for (const karte of karten) {
      const falsche = falscheAntworten(karte, daten);
      for (const l of loesungen(karte)) expect(pruefeAntwort(l, loesungen(karte), falsche)).toBe('richtig');
      for (const f of falsche.filter((_, i) => i % 5 === 0))
        expect(pruefeAntwort(f, loesungen(karte), falsche), `${karte.id}: ${f}`).toBe('falsch');
    }
  });
});

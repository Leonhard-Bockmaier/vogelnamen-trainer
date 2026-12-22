// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { baueKarten, loesungen, type Karte } from '../lernen/karten.ts';
import { uebeFrei, type Sitzung } from '../lernen/sitzung.ts';
import { art, baum, daten, zufallMit } from '../lernen/testdaten.ts';
import { exportiere, STANDARD, type Einstellungen, type Kontext } from '../speicher.ts';
import { artenliste } from './artenliste.ts';
import { einstellungenScreen } from './einstellungen.ts';
import { ergebnisScreen } from './ergebnis.ts';
import { startScreen } from './start.ts';
import { trainingScreen } from './training.ts';

function kontext(e: Partial<Einstellungen> = {}): Kontext {
  const k: Kontext = {
    daten,
    baum,
    einstellungen: { ...STANDARD, ...e },
    fortschritt: {},
    merkeKarte: (id, stand) => void (k.fortschritt = { ...k.fortschritt, [id]: stand }),
    ersetzeFortschritt: (karten) => void (k.fortschritt = karten),
    merkeEinstellungen: (neu) => void (k.einstellungen = neu),
  };
  return k;
}

const text = () => document.body.textContent ?? '';
const alle = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
const knopf = (name: string) => alle('button').find((b) => b.textContent!.startsWith(name)) as HTMLButtonElement;
const haken = (name: string) => document.querySelector<HTMLInputElement>(`[data-fokus="haken:${name}"]`)!;
const taste = (key: string) => (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

beforeEach(() => document.body.replaceChildren());

describe('Startscreen', () => {
  function oeffne(k = kontext()) {
    const gestartet: Sitzung[] = [];
    document.body.append(startScreen(k, (s) => gestartet.push(s), () => {}));
    return { k, gestartet };
  }

  it('startet eine Sitzung mit zehn neuen Karten', () => {
    const { gestartet } = oeffne();
    knopf('Training starten (10)').click();
    expect(gestartet[0]?.gesamt).toBe(10);
  });

  it('wählt im Baum auf mehreren Ebenen und zeigt Teilauswahl', () => {
    const { k } = oeffne();
    haken('Anseriformes').click();
    for (const t of ['Charadriiformes', 'Laridae', 'Larinae'])
      document.querySelector<HTMLElement>(`[data-fokus="klapper:${t}"]`)!.click();
    haken('Larus').click();
    expect(k.einstellungen.auswahl).toEqual({ ansicht: 'taxonomie', taxa: ['Anseriformes', 'Larus'] });
    expect(haken('Laridae').indeterminate).toBe(true);
    expect(haken('Larus').checked).toBe(true);
    const anzahl = baum.artenIn('Anseriformes').length + baum.artenIn('Larus').length;
    expect(text()).toContain(`${anzahl} Arten ausgewählt`);
    knopf('Auswahl aufheben').click();
    expect(text()).toContain(`${daten.arten.length} Arten ausgewählt`);
  });

  it('wechselt zu den Lerngruppen', () => {
    const { k } = oeffne();
    knopf('Lerngruppen').click();
    document.querySelector<HTMLElement>('[data-fokus="gruppe:Meisen"]')!.click();
    expect(k.einstellungen.auswahl).toEqual({ ansicht: 'lerngruppen', gruppen: ['Meisen'] });
  });

  it('zeigt die Ebenen erst beim Mitlernen und behält die Artenauswahl', () => {
    const { k } = oeffne();
    haken('Strigiformes').click();
    expect(knopf('Tribus')).toBeUndefined();
    knopf('Mitlernen').click();
    knopf('Tribus').click();
    expect(k.einstellungen.raenge).toEqual(['Ordnung', 'Familie', 'Tribus']);
    expect(haken('Strigiformes').checked).toBe(true);
  });

  it('sperrt den Start ohne Karten', () => {
    oeffne(kontext({ richtungen: [] }));
    expect(knopf('Training starten').disabled).toBe(true);
    expect(text()).toContain('mindestens eine Richtung');
  });
});

describe('Training', () => {
  const karten = baueKarten(daten, baum, [art('Buntspecht'), art('Uhu')], ['de-en'], []);
  function oeffne(k: Kontext, sitzung: Partial<Sitzung> = {}) {
    const enden: Sitzung[] = [];
    const ende = new AbortController();
    const start = { ...uebeFrei(karten, zufallMit(1)), offen: karten, frei: false, ...sitzung };
    document.body.append(trainingScreen(k, start, ende.signal, (s) => {
      enden.push(s);
      ende.abort();
    }));
    return enden;
  }
  const optionNr = (k: Karte, richtig: boolean) =>
    String(alle('.optionenliste button').findIndex((b) => loesungen(k).includes(b.lastChild!.textContent!) === richtig) + 1);

  it('läuft per Tastatur durch Multiple Choice und wiederholt Fehler', () => {
    const k = kontext();
    const enden = oeffne(k);
    taste(optionNr(karten[0]!, false));
    expect(text()).toContain('Leider falsch');
    expect(text()).toContain('Dendrocopos major');
    expect(text()).toContain('Spechtvögel');
    expect(document.activeElement).toBe(knopf('Weiter'));
    taste('1'); // darf nicht doppelt werten
    knopf('Weiter').click();
    expect(document.querySelector('h1')!.textContent).toBe('Uhu');
    taste(optionNr(karten[1]!, true));
    knopf('Weiter').click();
    expect(document.querySelector('h1')!.textContent).toBe('Buntspecht');
    taste(optionNr(karten[0]!, true));
    knopf('Weiter').click();
    expect(enden[0]?.ersteVersuche).toEqual({ [karten[0]!.id]: 'falsch', [karten[1]!.id]: 'richtig' });
    expect(k.fortschritt[karten[0]!.id]).toMatchObject({ fach: 2, problem: true });
  });

  it('prüft getippte Antworten', () => {
    const k = kontext({ modi: ['tippen'], stufe: 'aus' });
    oeffne(k);
    const feld = document.querySelector('input')!;
    feld.value = 'great spoted woodpecker';
    document.querySelector('form')!.requestSubmit();
    expect(text()).toContain('Fast richtig');
    expect(text()).toContain('Deine Antwort: great spoted woodpecker');
    expect(document.querySelector('.strang')).toBeNull();
    expect(k.fortschritt[karten[0]!.id]?.fach).toBe(1);
  });

  it('deckt mit der Leertaste auf und lässt sich selbst bewerten', () => {
    const k = kontext({ modi: ['aufdecken'] });
    oeffne(k);
    expect(text()).not.toContain('Great Spotted Woodpecker');
    taste(' ');
    expect(text()).toContain('Great Spotted Woodpecker');
    taste('2');
    expect(document.querySelector('h1')!.textContent).toBe('Uhu');
    expect(k.fortschritt[karten[0]!.id]?.fach).toBe(2);
  });

  it('ändert beim freien Üben nichts und lässt sich beenden', () => {
    const k = kontext();
    const enden = oeffne(k, { frei: true });
    taste('1');
    knopf('Beenden').click();
    expect(k.fortschritt).toEqual({});
    expect(Object.keys(enden[0]!.ersteVersuche)).toHaveLength(1);
  });

  it('zeigt jede Kartenart in jedem Modus', () => {
    const viele = baueKarten(daten, baum, [art('Graugans')], ['de-en', 'de-wiss', 'en-de', 'wiss-de'], ['Ordnung', 'Tribus', 'Gattung']);
    for (const karte of viele)
      for (const modus of ['auswahl', 'tippen', 'aufdecken'] as const) {
        document.body.replaceChildren();
        oeffne(kontext({ modi: [modus] }), { offen: [karte], gesamt: 1 });
        expect(text(), karte.id).not.toMatch(/undefined|null|\[object/);
        if (modus === 'aufdecken') taste('Enter');
        if (modus === 'tippen') document.querySelector('form')!.requestSubmit();
        if (modus === 'auswahl') taste('1');
        expect(text(), karte.id).toContain(loesungen(karte)[0]);
        expect(text(), karte.id).not.toMatch(/undefined|null|\[object/);
      }
  });
});

describe('Ergebnis', () => {
  it('zeigt Quote und Fehler und übt nur die Fehler', () => {
    const karten = baueKarten(daten, baum, [art('Buntspecht'), art('Uhu'), art('Star')], ['de-wiss'], []);
    const [a, b, c] = karten.map((k) => k.id) as [string, string, string];
    const geuebt: Karte[][] = [];
    const sitzung: Sitzung = { offen: [], gesamt: 3, frei: false, ersteVersuche: { [a]: 'falsch', [b]: 'fast', [c]: 'richtig' } };
    document.body.append(ergebnisScreen(sitzung, karten, (k) => geuebt.push(k), () => {}));
    expect(text()).toContain('67 % – 2 von 3');
    expect(text()).toContain('Buntspecht → Dendrocopos major');
    knopf('Fehler nochmal üben').click();
    expect(geuebt[0]).toEqual([karten[0]]);
  });
});

describe('Artenliste', () => {
  const sichtbar = () => alle('.arten > li').filter((l) => !l.hidden).map((l) => l.querySelector('strong')!.textContent);
  const suche = (wert: string) => {
    const feld = document.querySelector<HTMLInputElement>('input[type=search]')!;
    feld.value = wert;
    feld.dispatchEvent(new Event('input'));
  };

  it('zeigt alle Arten und findet Namen, Alternativen und Taxa', () => {
    document.body.append(artenliste(kontext(), () => {}));
    expect(sichtbar()).toHaveLength(daten.arten.length);
    suche('goosander');
    expect(sichtbar()).toEqual(['Gänsesäger']);
    suche('strigidae');
    expect(sichtbar()).toEqual(['Uhu', 'Waldkauz', 'Waldohreule', 'Sumpfohreule']);
    suche('gibtsnicht');
    expect(text()).toContain('0 Arten');
  });

  it('filtert nach Gruppen, ohne die Sitzungsoptionen zu ändern', () => {
    const k = kontext();
    document.body.append(artenliste(k, () => {}));
    haken('Strigiformes').click();
    expect(sichtbar()).toHaveLength(4);
    expect(k.einstellungen).toEqual(STANDARD);
  });

  it('zeigt den Lernstand je Richtung', () => {
    const k = kontext();
    k.merkeKarte('art:Uhu:de-en', { fach: 3, faellig: '2026-12-25', problem: false });
    document.body.append(artenliste(k, () => {}));
    const uhu = alle('.arten > li').find((l) => l.querySelector('strong')!.textContent === 'Uhu')!;
    expect(uhu.querySelectorAll('.punkte .fach-3')).toHaveLength(1);
    expect(uhu.textContent).toContain('Deutsch → Englisch: Fach 3');
    expect(uhu.textContent).toContain('Deutsch → Wissenschaftlich: neu');
  });
});

describe('Einstellungen', () => {
  const alt = { 'art:Uhu:de-en': { fach: 3, faellig: '2026-12-25', problem: false } } as const;
  const neu = { 'art:Star:de-en': { fach: 5, faellig: '2027-01-12', problem: false } } as const;
  function oeffne(fortschritt: Kontext['fortschritt']) {
    const k = kontext();
    k.fortschritt = fortschritt;
    document.body.append(einstellungenScreen(k, () => {}));
    return k;
  }
  async function lade(inhalt: string) {
    const feld = document.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(feld, 'files', { value: [new File([inhalt], 's.json')] });
    feld.dispatchEvent(new Event('change'));
    await new Promise((r) => setTimeout(r, 10));
  }

  it('löscht erst nach Rückfrage', () => {
    const k = oeffne(alt);
    knopf('Lernstand zurücksetzen').click();
    expect(k.fortschritt).toEqual(alt);
    knopf('Abbrechen').click();
    expect(knopf('Endgültig löschen')).toBeUndefined();
    knopf('Lernstand zurücksetzen').click();
    knopf('Endgültig löschen').click();
    expect(k.fortschritt).toEqual({});
  });

  it('ersetzt vorhandenen Lernstand erst nach Rückfrage', async () => {
    const k = oeffne(alt);
    await lade(exportiere(neu, new Date()));
    expect(k.fortschritt).toEqual(alt);
    knopf('Ersetzen').click();
    expect(k.fortschritt).toEqual(neu);
  });

  it('lädt ohne Rückfrage, wenn noch nichts gelernt ist', async () => {
    const k = oeffne({});
    await lade(exportiere(neu, new Date()));
    expect(k.fortschritt).toEqual(neu);
    expect(text()).toContain('1 Karte geladen');
  });

  it('lehnt fremde Dateien ab', async () => {
    const k = oeffne(alt);
    await lade('{"foo": 1}');
    expect(text()).toContain('keine Sicherung');
    expect(k.fortschritt).toEqual(alt);
  });

  it('ändert die Zahl neuer Karten und stellt den Standard wieder her', () => {
    const k = oeffne(alt);
    knopf('20').click();
    expect(k.einstellungen.maxNeu).toBe(20);
    knopf('Alle Optionen auf Standard').click();
    expect(k.einstellungen).toEqual(STANDARD);
    expect(k.fortschritt).toEqual(alt);
  });
});

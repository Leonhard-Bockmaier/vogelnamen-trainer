import { RAENGE } from '../daten/typen.ts';
import { gewaehlteArten } from '../lernen/auswahl.ts';
import { baueKarten, RICHTUNGEN } from '../lernen/karten.ts';
import { istFaellig } from '../lernen/leitner.ts';
import { starteSitzung, uebeFrei, type Sitzung } from '../lernen/sitzung.ts';
import { LAENGEN, MODI, STUFEN, type Einstellungen, type Kontext } from '../speicher.ts';
import { balken, h } from './dom.ts';
import { gruppenwahl } from './gruppenwahl.ts';
import { MODUS, RICHTUNG, STUFE } from './texte.ts';

export type Ziel = 'artenliste' | 'einstellungen';

export function startScreen(kontext: Kontext, starte: (s: Sitzung) => void, oeffne: (z: Ziel) => void): HTMLElement {
  const { daten, baum } = kontext;
  const uebersicht = h('section', { className: 'uebersicht' });
  const optionen = h('div', { className: 'optionen' });

  function zeichneUebersicht() {
    const { fortschritt, einstellungen } = kontext;
    const { richtungen, stufe, raenge, auswahl, nurProblemfaelle } = einstellungen;
    const arten = gewaehlteArten(daten.arten, baum, auswahl);
    const karten = baueKarten(daten, baum, arten, richtungen, stufe === 'mitlernen' ? raenge : []);
    const jetzt = new Date();
    const staende = karten.map((k) => fortschritt[k.id]);
    const faellig = staende.filter((s) => s && istFaellig(s, jetzt)).length;
    const sicher = staende.filter((s) => s?.fach === 5).length;
    const neu = staende.filter((s) => !s).length;
    const lernend = karten.length - neu - sicher;
    const sitzung = starteSitzung(karten, fortschritt, einstellungen, jetzt, Math.random);

    let hinweis = `${arten.length} Arten ausgewählt. Frei üben ändert deinen Lernstand nicht.`;
    if (!karten.length) hinweis = 'Keine Karten: bitte mindestens eine Richtung wählen.';
    else if (!sitzung.gesamt)
      hinweis = nurProblemfaelle ? 'Gerade sind keine Problemfälle fällig.' : 'Für heute ist alles geschafft.';

    uebersicht.replaceChildren(
      h('p', { className: 'faellig' }, h('strong', {}, String(faellig)), faellig === 1 ? ' Karte heute fällig' : ' Karten heute fällig'),
      balken(
        [{ klasse: 'sicher', wert: sicher }, { klasse: 'lernend', wert: lernend }, { klasse: 'neu', wert: neu }],
        `${sicher} sicher, ${lernend} lernend, ${neu} neu`,
      ),
      h(
        'p',
        { className: 'legende' },
        h('span', { className: 'sicher' }, `${sicher} sicher`),
        h('span', { className: 'lernend' }, `${lernend} lernend`),
        h('span', { className: 'neu' }, `${neu} neu`),
      ),
      h('button', {
        type: 'button',
        className: 'haupt',
        disabled: sitzung.gesamt === 0,
        textContent: sitzung.gesamt ? `Training starten (${sitzung.gesamt})` : 'Training starten',
        onclick: () => starte(sitzung),
      }),
      h('button', {
        type: 'button',
        className: 'neben',
        disabled: karten.length === 0,
        textContent: `Frei üben (${karten.length})`,
        onclick: () => starte(uebeFrei(karten, Math.random)),
      }),
      h('p', { className: 'leise', attr: { role: 'status' } }, hinweis),
    );
  }

  const aendere = (teil: Partial<Einstellungen>) => {
    kontext.merkeEinstellungen({ ...kontext.einstellungen, ...teil });
    zeichneUebersicht();
  };
  const wahl = gruppenwahl(kontext, (auswahl) => aendere({ auswahl }));

  const chip = (text: string, an: boolean, teil: Partial<Einstellungen>) =>
    h('button', {
      type: 'button',
      textContent: text,
      onclick: () => {
        aendere(teil);
        zeichneOptionen();
      },
      attr: { 'data-fokus': `chip:${text}`, 'aria-pressed': String(an) },
    });
  const umgeschaltet = <T>(liste: readonly T[], wert: T, reihenfolge: readonly T[]) =>
    reihenfolge.filter((x) => (x === wert) !== liste.includes(x));
  const block = (titel: string, ...inhalt: (HTMLElement | false)[]) => h('fieldset', {}, h('legend', {}, titel), ...inhalt);
  const chips = (...c: HTMLElement[]) => h('div', { className: 'chips' }, ...c);

  function zeichneOptionen() {
    const e = kontext.einstellungen;
    const fokus = optionen.contains(document.activeElement) ? document.activeElement?.getAttribute('data-fokus') : null;
    optionen.replaceChildren(
      block(
        'Richtungen',
        chips(...RICHTUNGEN.map((r) => chip(RICHTUNG[r], e.richtungen.includes(r), { richtungen: umgeschaltet(e.richtungen, r, RICHTUNGEN) }))),
      ),
      block(
        'Antwortmodus',
        chips(
          chip('Automatisch', e.modi.length === 0, { modi: [] }),
          ...MODI.map((m) => chip(MODUS[m], e.modi.includes(m), { modi: umgeschaltet(e.modi, m, MODI) })),
        ),
      ),
      block(
        'Taxonomie',
        chips(...STUFEN.map((s) => chip(STUFE[s], e.stufe === s, { stufe: s }))),
        e.stufe === 'mitlernen' && h('p', { className: 'leise' }, 'Abgefragte Ebenen:'),
        e.stufe === 'mitlernen' &&
          chips(...RAENGE.map((r) => chip(r, e.raenge.includes(r), { raenge: umgeschaltet(e.raenge, r, RAENGE) }))),
      ),
      block(
        'Länge',
        chips(...LAENGEN.map((l) => chip(l === null ? 'Alle fälligen' : String(l), e.laenge === l, { laenge: l }))),
        chips(chip('Nur Problemfälle', e.nurProblemfaelle, { nurProblemfaelle: !e.nurProblemfaelle })),
      ),
      block('Arten', wahl),
    );
    if (fokus) optionen.querySelector<HTMLElement>(`[data-fokus="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }

  zeichneUebersicht();
  zeichneOptionen();
  return h(
    'div',
    { className: 'start' },
    h('h1', {}, 'Vogelnamen-Trainer'),
    uebersicht,
    h('details', {}, h('summary', {}, 'Sitzungsoptionen'), optionen),
    h(
      'nav',
      {},
      h('button', { type: 'button', textContent: 'Artenliste', onclick: () => oeffne('artenliste') }),
      h('button', { type: 'button', textContent: 'Einstellungen', onclick: () => oeffne('einstellungen') }),
    ),
  );
}

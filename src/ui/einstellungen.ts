import { exportiere, importiere, STANDARD, type Kontext } from '../speicher.ts';
import { datum } from '../lernen/leitner.ts';
import { h } from './dom.ts';

const NEUE_KARTEN = [5, 10, 20, 50];

export function einstellungenScreen(kontext: Kontext, zurueck: () => void): HTMLElement {
  const wurzel = h('div', { className: 'einstellungen' });
  const kartenText = (n: number) => (n === 1 ? '1 Karte' : `${n} Karten`);
  const anzahl = () => Object.keys(kontext.fortschritt).length;

  /** Neu zeichnen, optional mit einer Meldung oder Rückfrage im Abschnitt Lernstand. */
  function zeichne(meldung?: HTMLElement) {
    const dateifeld = h('input', {
      type: 'file',
      accept: '.json,application/json',
      hidden: true,
      onchange: async () => {
        const datei = dateifeld.files?.[0];
        if (datei) pruefeImport(await datei.text());
      },
    });
    const { maxNeu } = kontext.einstellungen;
    wurzel.replaceChildren(
      h('button', { type: 'button', className: 'schlicht', textContent: '← Zurück', onclick: zurueck }),
      h('h1', {}, 'Einstellungen'),
      h(
        'fieldset',
        {},
        h('legend', {}, 'Neue Karten pro Sitzung'),
        h(
          'div',
          { className: 'chips' },
          ...NEUE_KARTEN.map((n) =>
            h('button', {
              type: 'button',
              textContent: String(n),
              onclick: () => {
                kontext.merkeEinstellungen({ ...kontext.einstellungen, maxNeu: n });
                zeichne();
                wurzel.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
              },
              attr: { 'aria-pressed': String(n === maxNeu) },
            }),
          ),
        ),
      ),
      h('h2', {}, 'Sitzungsoptionen'),
      h('p', { className: 'leise' }, 'Richtungen, Antwortmodus, Taxonomie, Länge und Arten stellst du auf der Startseite ein. Die App merkt sich deine letzte Wahl.'),
      h('button', {
        type: 'button',
        className: 'neben',
        textContent: 'Alle Optionen auf Standard setzen',
        onclick: () => {
          kontext.merkeEinstellungen(STANDARD);
          zeichne(hinweis('Alle Optionen stehen wieder auf Standard. Dein Lernstand ist unverändert.'));
        },
      }),
      h('h2', {}, 'Lernstand'),
      h('p', { className: 'leise' }, `${kartenText(anzahl())} mit Lernstand. Er liegt nur in diesem Browser. Mit einer Sicherung überträgst du ihn auf ein anderes Gerät.`),
      h('button', { type: 'button', className: 'neben', textContent: 'Sicherung speichern', disabled: anzahl() === 0, onclick: speichereDatei }),
      h('button', { type: 'button', className: 'neben', textContent: 'Sicherung laden', onclick: () => dateifeld.click() }),
      h('button', {
        type: 'button',
        className: 'neben gefahr',
        textContent: 'Lernstand zurücksetzen',
        disabled: anzahl() === 0,
        onclick: () =>
          frage(`Den Lernstand von ${kartenText(anzahl())} endgültig löschen?`, 'Endgültig löschen', () => {
            kontext.ersetzeFortschritt({});
            zeichne(hinweis('Der Lernstand ist gelöscht.'));
          }),
      }),
      dateifeld,
      ...(meldung ? [meldung] : []),
    );
    meldung?.scrollIntoView?.({ block: 'nearest' });
  }

  const hinweis = (text: string) => h('p', { className: 'meldung', attr: { role: 'status' } }, text);

  function frage(text: string, ja: string, aktion: () => void) {
    const abbrechen = h('button', { type: 'button', textContent: 'Abbrechen', onclick: () => zeichne() });
    zeichne(
      h(
        'div',
        { className: 'meldung', attr: { role: 'alert' } },
        h('p', {}, text),
        h('div', { className: 'bewertung' }, abbrechen, h('button', { type: 'button', className: 'gefahr', textContent: ja, onclick: aktion })),
      ),
    );
    abbrechen.focus();
  }

  function speichereDatei() {
    const jetzt = new Date();
    const url = URL.createObjectURL(new Blob([exportiere(kontext.fortschritt, jetzt)], { type: 'application/json' }));
    h('a', { href: url, download: `vogelnamen-${datum(jetzt)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  function pruefeImport(text: string) {
    let geladen;
    try {
      geladen = importiere(text);
    } catch (e) {
      return zeichne(hinweis((e as Error).message));
    }
    const { fortschritt, ungueltig } = geladen;
    const neu = kartenText(Object.keys(fortschritt).length);
    const rest = ungueltig ? ` ${kartenText(ungueltig)} in der Datei nicht lesbar und nicht dabei.` : '';
    const uebernimm = () => {
      kontext.ersetzeFortschritt(fortschritt);
      zeichne(hinweis(`${neu} geladen.${rest}`));
    };
    if (!anzahl()) uebernimm();
    else frage(`Die Sicherung enthält ${neu}.${rest} Sie ersetzt deinen jetzigen Lernstand (${kartenText(anzahl())}).`, 'Ersetzen', uebernimm);
  }

  zeichne();
  return wurzel;
}

import { pruefeAntwort, type Ergebnis } from '../lernen/antwort.ts';
import { falscheAntworten, loesungen, optionen, type Karte } from '../lernen/karten.ts';
import { beantworte, waehleModus, type Modus, type Sitzung } from '../lernen/sitzung.ts';
import type { Kontext } from '../speicher.ts';
import { balken, h, strangListe, taxonName, wissenschaftlich } from './dom.ts';
import { frage } from './texte.ts';

const RUECKMELDUNG: Record<Ergebnis, string> = { richtig: '✓ Richtig', fast: '≈ Fast richtig', falsch: '✗ Leider falsch' };

/** `signal` beendet die Tastatursteuerung, wenn der Screen verlassen wird. */
export function trainingScreen(kontext: Kontext, start: Sitzung, signal: AbortSignal, fertig: (s: Sitzung) => void): HTMLElement {
  const { daten, baum } = kontext;
  let sitzung = start;
  /** Tastenkürzel, je nach Zustand der Karte */
  let tasten: Record<string, () => void> = {};
  const wurzel = h('div', { className: 'training' });

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      // Fokussierte Knöpfe reagieren selbst auf Enter und Leertaste
      if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return;
      const aktion = tasten[e.key];
      if (!aktion) return;
      e.preventDefault();
      aktion();
    },
    { signal },
  );

  function werte(karte: Karte, ergebnis: Ergebnis) {
    const neu = beantworte(sitzung, kontext.fortschritt, ergebnis, new Date());
    sitzung = neu.sitzung;
    const stand = neu.fortschritt[karte.id];
    if (!sitzung.frei && stand) kontext.merkeKarte(karte.id, stand);
  }

  const weiter = () => (sitzung.offen.length ? zeichne() : fertig(sitzung));

  function kopf() {
    const erledigt = sitzung.gesamt - sitzung.offen.length;
    return h(
      'header',
      {},
      h('button', { type: 'button', className: 'schlicht', textContent: 'Beenden', onclick: () => fertig(sitzung) }),
      balken(
        [{ klasse: 'sicher', wert: erledigt }, { klasse: 'neu', wert: sitzung.offen.length }],
        `${erledigt} von ${sitzung.gesamt} geschafft`,
      ),
      h('span', { className: 'zaehler' }, `${erledigt}/${sitzung.gesamt}`),
    );
  }

  function aufloesung(karte: Karte): HTMLElement {
    const mitStrang = kontext.einstellungen.stufe !== 'aus';
    if (karte.typ === 'taxon') {
      const { taxon } = karte;
      return h(
        'div',
        {},
        h('p', { className: 'namen' }, h('strong', {}, taxon.deutsch), taxonName(taxon)),
        mitStrang && strangListe(baum.pfad(taxon.name), taxon),
      );
    }
    const { art } = karte;
    const taxon = karte.typ === 'zuordnung' ? karte.taxon : undefined;
    const auch = karte.typ === 'name' ? loesungen(karte).slice(1) : [];
    return h(
      'div',
      {},
      taxon ? h('p', {}, `${taxon.rang}: `, taxon.deutsch && h('strong', {}, taxon.deutsch), taxon.deutsch && ' · ', taxonName(taxon)) : null,
      h('p', { className: 'namen' }, h('strong', {}, art.deutsch), h('span', { lang: 'en' }, art.englisch), wissenschaftlich(art.wissenschaftlich)),
      auch.length > 0 && h('p', { className: 'leise' }, `Auch richtig: ${auch.join(', ')}`),
      mitStrang && strangListe(baum.strang(art), taxon),
    );
  }

  function zeichne() {
    const karte = sitzung.offen[0]!;
    const modus = waehleModus(kontext.einstellungen.modi, kontext.fortschritt[karte.id], Math.random);
    const f = frage(karte);
    const bereich = h('div', { className: 'antwort' });
    tasten = {};
    wurzel.replaceChildren(
      kopf(),
      h(
        'section',
        { className: 'karte' },
        h('p', { className: 'auftrag' }, f.auftrag),
        h('h1', {}, f.begriffKursiv ? wissenschaftlich(f.begriff) : f.begriff),
        karte.typ === 'name' && h('p', { className: 'leise' }, karte.art.gruppe),
      ),
      bereich,
    );
    BEREICH[modus](karte, bereich, f.antwortKursiv);
    window.scrollTo(0, 0);
  }

  function zeigeRueckmeldung(karte: Karte, bereich: HTMLElement, ergebnis: Ergebnis, eingabe?: string) {
    tasten = { Enter: weiter };
    const knopf = h('button', { type: 'button', className: 'haupt', textContent: 'Weiter', onclick: weiter });
    bereich.append(
      h(
        'div',
        { className: `rueckmeldung ${ergebnis}`, attr: { role: 'status' } },
        h('p', { className: 'urteil' }, RUECKMELDUNG[ergebnis]),
        eingabe !== undefined && ergebnis !== 'richtig' && h('p', { className: 'leise' }, `Deine Antwort: ${eingabe.trim() || '–'}`),
        aufloesung(karte),
      ),
      knopf,
    );
    wurzel.querySelector('header')!.replaceWith(kopf());
    knopf.focus();
  }

  const BEREICH: Record<Modus, (karte: Karte, bereich: HTMLElement, kursiv: boolean) => void> = {
    auswahl(karte, bereich, kursiv) {
      const richtig = loesungen(karte)[0]!;
      const knoepfe = optionen(karte, daten, baum, Math.random).map((text, i) => {
        const waehle = () => {
          const ergebnis = text === richtig ? 'richtig' : 'falsch';
          for (const k of knoepfe) {
            k.knopf.disabled = true;
            if (k.text === richtig) k.knopf.classList.add('richtig');
          }
          if (ergebnis === 'falsch') knopf.classList.add('falsch');
          werte(karte, ergebnis);
          zeigeRueckmeldung(karte, bereich, ergebnis);
        };
        const knopf = h(
          'button',
          { type: 'button', onclick: waehle },
          h('kbd', {}, String(i + 1)),
          kursiv ? wissenschaftlich(text) : h('span', {}, text),
        );
        tasten[String(i + 1)] = waehle;
        return { knopf, text };
      });
      bereich.append(h('div', { className: 'optionenliste' }, ...knoepfe.map((k) => k.knopf)));
    },

    tippen(karte, bereich) {
      const feld = h('input', {
        type: 'text',
        placeholder: 'Deine Antwort',
        spellcheck: false,
        attr: { 'aria-label': 'Deine Antwort', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', enterkeyhint: 'done' },
      });
      const formular = h(
        'form',
        {
          onsubmit: (e: SubmitEvent) => {
            e.preventDefault();
            const ergebnis = pruefeAntwort(feld.value, loesungen(karte), falscheAntworten(karte, daten));
            werte(karte, ergebnis);
            formular.remove();
            zeigeRueckmeldung(karte, bereich, ergebnis, feld.value);
          },
        },
        feld,
        h('button', { type: 'submit', className: 'haupt', textContent: 'Prüfen' }),
      );
      bereich.append(formular);
      feld.focus();
    },

    aufdecken(karte, bereich) {
      const bewerten = (ergebnis: Ergebnis) => () => {
        werte(karte, ergebnis);
        weiter();
      };
      const decke = () => {
        tasten = { '1': bewerten('falsch'), '2': bewerten('richtig') };
        bereich.replaceChildren(
          h('div', { className: 'rueckmeldung', attr: { role: 'status' } }, aufloesung(karte)),
          h(
            'div',
            { className: 'bewertung' },
            h('button', { type: 'button', className: 'falsch', onclick: bewerten('falsch') }, h('kbd', {}, '1'), 'Nicht gewusst'),
            h('button', { type: 'button', className: 'richtig', onclick: bewerten('richtig') }, h('kbd', {}, '2'), 'Gewusst'),
          ),
        );
      };
      tasten = { ' ': decke, Enter: decke };
      bereich.append(h('button', { type: 'button', className: 'haupt', textContent: 'Aufdecken', onclick: decke }));
    },
  };

  zeichne();
  return wurzel;
}

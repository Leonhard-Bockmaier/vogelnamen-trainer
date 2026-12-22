import type { Art } from '../daten/typen.ts';
import { normalisiere } from '../lernen/antwort.ts';
import { gewaehlteArten } from '../lernen/auswahl.ts';
import { kartenId, RICHTUNGEN, type Richtung } from '../lernen/karten.ts';
import { STANDARD, type Kontext } from '../speicher.ts';
import { h, strangListe, wissenschaftlich } from './dom.ts';
import { gruppenwahl } from './gruppenwahl.ts';
import { RICHTUNG } from './texte.ts';

export function artenliste(kontext: Kontext, zurueck: () => void): HTMLElement {
  const { daten, baum, fortschritt } = kontext;

  const fach = (art: Art, r: Richtung) => fortschritt[kartenId(art, r)]?.fach;
  const fachText = (art: Art, r: Richtung) => {
    const f = fach(art, r);
    return `${RICHTUNG[r]}: ${f ? `Fach ${f}` : 'neu'}`;
  };

  // Jede Zeile entsteht einmal; Suche und Filter blenden nur aus
  const zeilen = daten.arten.map((art) => {
    const strang = baum.strang(art);
    const namen = [
      art.deutsch, art.englisch, art.wissenschaftlich,
      ...art.deutschAlt, ...art.englischAlt, ...art.wissenschaftlichAlt,
      ...strang.flatMap((t) => [t.name, t.deutsch ?? '']),
    ];
    const auch = [...art.deutschAlt, ...art.englischAlt, ...art.wissenschaftlichAlt];
    const punkte = h(
      'span',
      { className: 'punkte', attr: { role: 'img', 'aria-label': RICHTUNGEN.map((r) => fachText(art, r)).join(', ') } },
      ...RICHTUNGEN.map((r) => h('span', { className: `fach-${fach(art, r) ?? 0}`, title: fachText(art, r) })),
    );
    const el = h(
      'li',
      {},
      h(
        'details',
        {},
        h(
          'summary',
          {},
          h('span', { className: 'namen' }, h('strong', {}, art.deutsch), h('span', { lang: 'en' }, art.englisch), wissenschaftlich(art.wissenschaftlich)),
          punkte,
        ),
        auch.length > 0 && h('p', { className: 'leise' }, `Auch: ${auch.join(', ')}`),
        h('ul', { className: 'faecher leise' }, ...RICHTUNGEN.map((r) => h('li', {}, fachText(art, r)))),
        strangListe(strang),
      ),
    );
    return { art, el, suchtexte: namen.filter(Boolean).map(normalisiere) };
  });

  let auswahl = STANDARD.auswahl;
  const anzahl = h('p', { className: 'leise', attr: { role: 'status' } });
  const suche = h('input', {
    type: 'search',
    placeholder: 'Name, Familie, Gattung …',
    spellcheck: false,
    oninput: filtere,
    attr: { 'aria-label': 'Arten suchen', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off' },
  });

  function filtere() {
    const begriff = normalisiere(suche.value);
    const erlaubt = new Set(gewaehlteArten(daten.arten, baum, auswahl));
    let sichtbar = 0;
    for (const { art, el, suchtexte } of zeilen) {
      el.hidden = !erlaubt.has(art) || !suchtexte.some((t) => t.includes(begriff));
      if (!el.hidden) sichtbar++;
    }
    anzahl.textContent = sichtbar === 1 ? '1 Art' : `${sichtbar} Arten`;
  }

  // Der Filter gilt nur hier, die Sitzungsoptionen bleiben unberührt
  const filterKontext = { ...kontext, einstellungen: { ...kontext.einstellungen, auswahl } };
  const wahl = gruppenwahl(filterKontext, (neu) => {
    auswahl = neu;
    filtere();
  });

  filtere();
  return h(
    'div',
    { className: 'artenliste' },
    h('button', { type: 'button', className: 'schlicht', textContent: '← Zurück', onclick: zurueck }),
    h('h1', {}, 'Artenliste'),
    suche,
    h('details', { className: 'filter' }, h('summary', {}, 'Nach Gruppen filtern'), wahl),
    h(
      'p',
      { className: 'punkte-legende leise' },
      'Lernstand je Richtung: ',
      ...[0, 1, 2, 3, 4, 5].map((f) =>
        h('span', {}, h('span', { className: 'punkte' }, h('span', { className: `fach-${f}` })), f ? ` ${f}` : ' neu'),
      ),
    ),
    anzahl,
    h('ul', { className: 'arten' }, ...zeilen.map((z) => z.el)),
  );
}

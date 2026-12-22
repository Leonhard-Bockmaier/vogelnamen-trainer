import { loesungen, type Karte } from '../lernen/karten.ts';
import type { Sitzung } from '../lernen/sitzung.ts';
import { h, wissenschaftlich } from './dom.ts';
import { frage } from './texte.ts';

export function ergebnisScreen(
  sitzung: Sitzung,
  karten: readonly Karte[],
  uebe: (k: Karte[]) => void,
  zumStart: () => void,
): HTMLElement {
  const versuche = Object.values(sitzung.ersteVersuche);
  const richtig = versuche.filter((e) => e !== 'falsch').length;
  const fehler = karten.filter((k) => sitzung.ersteVersuche[k.id] === 'falsch');
  const zeile = (k: Karte) => {
    const f = frage(k);
    const antwort = loesungen(k)[0]!;
    return h(
      'li',
      {},
      h('span', { className: 'leise' }, f.auftrag),
      h(
        'span',
        {},
        f.begriffKursiv ? wissenschaftlich(f.begriff) : f.begriff,
        ' → ',
        h('strong', {}, f.antwortKursiv ? wissenschaftlich(antwort) : antwort),
      ),
    );
  };
  return h(
    'div',
    { className: 'ergebnis' },
    h('h1', {}, fehler.length ? 'Ergebnis' : 'Fehlerfrei!'),
    h(
      'p',
      { className: 'quote' },
      h('strong', {}, `${Math.round((richtig / versuche.length) * 100)} %`),
      ` – ${richtig} von ${versuche.length} auf Anhieb richtig`,
    ),
    sitzung.frei && h('p', { className: 'leise' }, 'Freies Üben: Dein Lernstand ist unverändert.'),
    fehler.length > 0 && h('h2', {}, 'Nochmal ansehen'),
    fehler.length > 0 && h('ul', { className: 'fehlerliste' }, ...fehler.map(zeile)),
    fehler.length > 0 &&
      h('button', { type: 'button', className: 'haupt', textContent: 'Fehler nochmal üben', onclick: () => uebe(fehler) }),
    h('button', { type: 'button', className: fehler.length ? 'neben' : 'haupt', textContent: 'Zur Startseite', onclick: zumStart }),
  );
}

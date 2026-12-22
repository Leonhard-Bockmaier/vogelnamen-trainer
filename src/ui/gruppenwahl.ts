import type { Taxon } from '../daten/typen.ts';
import { schalteUm, zustand, type Auswahl } from '../lernen/auswahl.ts';
import type { Kontext } from '../speicher.ts';
import { h, taxonName } from './dom.ts';

/** Auswahl nach Taxonomie (aufklappbarer Baum) oder Lerngruppen. */
export function gruppenwahl({ daten, baum, einstellungen }: Kontext, geaendert: (a: Auswahl) => void): HTMLElement {
  let auswahl = einstellungen.auswahl;
  const aufgeklappt = new Set<string>();
  const wurzel = h('div', { className: 'gruppenwahl' });

  const setze = (neu: Auswahl) => {
    auswahl = neu;
    geaendert(neu);
    zeichne();
  };

  const beschriftung = (haken: HTMLElement, name: HTMLElement, anzahl: number) =>
    h('label', {}, haken, name, h('span', { className: 'anzahl' }, String(anzahl)));

  function taxonZeile(t: Taxon, gewaehlt: string[]): HTMLElement {
    const kinder = baum.kinder(t.name);
    const offen = aufgeklappt.has(t.name);
    const z = zustand(baum, gewaehlt, t.name);
    const haken = h('input', {
      type: 'checkbox',
      checked: z === 'voll',
      indeterminate: z === 'teilweise',
      onchange: () => setze({ ansicht: 'taxonomie', taxa: schalteUm(baum, gewaehlt, t.name) }),
      attr: { 'data-fokus': `haken:${t.name}` },
    });
    const klapper = h('button', {
      type: 'button',
      className: 'klapper',
      onclick: () => {
        if (!aufgeklappt.delete(t.name)) aufgeklappt.add(t.name);
        zeichne();
      },
      attr: {
        'data-fokus': `klapper:${t.name}`,
        'aria-expanded': String(offen),
        'aria-label': `Untergruppen von ${t.deutsch ?? t.name}`,
      },
    });
    const name = h('span', { className: 'name' }, t.deutsch && `${t.deutsch} `, h('small', {}, taxonName(t), ` · ${t.rang}`));
    return h(
      'li',
      {},
      h(
        'div',
        { className: 'zeile' },
        kinder.length ? klapper : h('span', { className: 'klapper-leer' }),
        beschriftung(haken, name, baum.artenIn(t.name).length),
      ),
      offen && h('ul', {}, ...kinder.map((k) => taxonZeile(k, gewaehlt))),
    );
  }

  function gruppenZeile(gruppe: string, gewaehlt: string[]): HTMLElement {
    const an = gewaehlt.includes(gruppe);
    const haken = h('input', {
      type: 'checkbox',
      checked: an,
      onchange: () =>
        setze({ ansicht: 'lerngruppen', gruppen: an ? gewaehlt.filter((g) => g !== gruppe) : [...gewaehlt, gruppe] }),
      attr: { 'data-fokus': `gruppe:${gruppe}` },
    });
    const anzahl = daten.arten.filter((a) => a.gruppe === gruppe).length;
    return h('li', {}, h('div', { className: 'zeile' }, beschriftung(haken, h('span', { className: 'name' }, gruppe), anzahl)));
  }

  const leere = (ansicht: Auswahl['ansicht']): Auswahl =>
    ansicht === 'taxonomie' ? { ansicht, taxa: [] } : { ansicht, gruppen: [] };

  function zeilen(): HTMLElement[] {
    const a = auswahl;
    if (a.ansicht === 'taxonomie') return baum.kinder().map((t) => taxonZeile(t, a.taxa));
    return [...new Set(daten.arten.map((x) => x.gruppe))].map((g) => gruppenZeile(g, a.gruppen));
  }

  function zeichne() {
    // Fokus und Rollposition überstehen das Neuzeichnen
    const fokus = wurzel.contains(document.activeElement) ? document.activeElement?.getAttribute('data-fokus') : null;
    const rollen = wurzel.querySelector('.baum')?.scrollTop ?? 0;
    const leer = (auswahl.ansicht === 'taxonomie' ? auswahl.taxa : auswahl.gruppen).length === 0;
    const reiter = (ansicht: Auswahl['ansicht'], text: string) =>
      h('button', {
        type: 'button',
        textContent: text,
        onclick: () => {
          if (auswahl.ansicht !== ansicht) setze(leere(ansicht));
        },
        attr: { 'data-fokus': `ansicht:${ansicht}`, 'aria-pressed': String(auswahl.ansicht === ansicht) },
      });
    const liste = h('ul', { className: 'baum' }, ...zeilen());
    wurzel.replaceChildren(
      h('div', { className: 'chips' }, reiter('taxonomie', 'Taxonomie'), reiter('lerngruppen', 'Lerngruppen')),
      liste,
      leer
        ? h('p', { className: 'leise' }, 'Nichts angehakt: alle Arten sind dabei.')
        : h('button', {
            type: 'button',
            className: 'schlicht',
            textContent: 'Auswahl aufheben',
            onclick: () => setze(leere(auswahl.ansicht)),
          }),
    );
    liste.scrollTop = rollen;
    if (fokus) wurzel.querySelector<HTMLElement>(`[data-fokus="${CSS.escape(fokus)}"]`)?.focus({ preventScroll: true });
  }

  zeichne();
  return wurzel;
}

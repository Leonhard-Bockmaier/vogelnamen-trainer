import type { Taxon } from '../daten/typen.ts';

type Kind = Node | string | null | false;
type Eigenschaften<T> = Partial<Omit<T, 'style'>> & { attr?: Record<string, string> };

/** Kleiner Element-Baukasten. Texte landen immer als Textknoten im DOM. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  eigenschaften: Eigenschaften<HTMLElementTagNameMap[K]> = {},
  ...kinder: Kind[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  const { attr, ...rest } = eigenschaften;
  Object.assign(el, rest);
  for (const [k, v] of Object.entries(attr ?? {})) el.setAttribute(k, v);
  el.append(...kinder.filter((k): k is Node | string => k !== null && k !== false));
  return el;
}

/** Arten und Gattungen stehen kursiv, höhere Taxa gerade. */
export const wissenschaftlich = (name: string, kursiv = true) =>
  h(kursiv ? 'i' : 'span', { lang: 'la', translate: false }, name);

export const taxonName = (t: Taxon) => wissenschaftlich(t.name, t.rang === 'Gattung');

export function strangListe(strang: Taxon[], hervor?: Taxon): HTMLElement {
  return h(
    'ol',
    { className: 'strang', attr: { 'aria-label': 'Taxonomie' } },
    ...strang.map((t) =>
      h(
        'li',
        { className: t === hervor ? 'hervor' : '' },
        h('span', { className: 'rang' }, t.rang),
        h('span', {}, taxonName(t), t.deutsch && ` · ${t.deutsch}`),
      ),
    ),
  );
}

export const balken = (anteile: { klasse: string; wert: number }[], beschriftung: string) =>
  h(
    'div',
    { className: 'balken', attr: { role: 'img', 'aria-label': beschriftung } },
    ...anteile.map(({ klasse, wert }) => {
      const teil = h('span', { className: klasse });
      teil.style.flexGrow = String(wert);
      return teil;
    }),
  );

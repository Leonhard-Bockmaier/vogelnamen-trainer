import type { Baum } from '../daten/baum.ts';
import type { Art } from '../daten/typen.ts';

/** Leere Auswahl = alle Arten. */
export type Auswahl =
  | { ansicht: 'taxonomie'; taxa: string[] }
  | { ansicht: 'lerngruppen'; gruppen: string[] };

export type Zustand = 'voll' | 'teilweise' | 'leer';

export function gewaehlteArten(arten: Art[], baum: Baum, auswahl: Auswahl): Art[] {
  if (auswahl.ansicht === 'lerngruppen')
    return auswahl.gruppen.length ? arten.filter((a) => auswahl.gruppen.includes(a.gruppe)) : arten;
  return auswahl.taxa.length
    ? arten.filter((a) => baum.strang(a).some((t) => auswahl.taxa.includes(t.name)))
    : arten;
}

export function zustand(baum: Baum, taxa: string[], name: string): Zustand {
  if (baum.pfad(name).some((t) => taxa.includes(t.name))) return 'voll';
  return taxa.some((t) => baum.pfad(t).some((u) => u.name === name)) ? 'teilweise' : 'leer';
}

/**
 * Wählt ein Taxon an oder ab. Die Liste bleibt dabei so kurz wie möglich: Sind alle
 * Untertaxa gewählt, steht dort das Obertaxon; wird eines davon abgewählt, bleiben die übrigen.
 */
export function schalteUm(baum: Baum, taxa: string[], name: string): string[] {
  const pfad = baum.pfad(name).map((t) => t.name);
  const gewaehlt = pfad.findIndex((n) => taxa.includes(n));
  if (gewaehlt >= 0) {
    const geschwister = pfad.slice(gewaehlt, -1).flatMap((n) =>
      baum.kinder(n).map((k) => k.name).filter((k) => !pfad.includes(k)),
    );
    return [...taxa.filter((t) => t !== pfad[gewaehlt]), ...geschwister];
  }
  let neu = [...taxa.filter((t) => !baum.pfad(t).some((u) => u.name === name)), name];
  for (const eltern of pfad.slice(0, -1).reverse()) {
    const kinder = baum.kinder(eltern).map((k) => k.name);
    if (!kinder.every((k) => neu.includes(k))) break;
    neu = [...neu.filter((t) => !kinder.includes(t)), eltern];
  }
  return neu;
}

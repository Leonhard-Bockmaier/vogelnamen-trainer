/** Liefert Werte in [0, 1) wie Math.random; in Tests austauschbar. */
export type Zufall = () => number;

/** Fisher-Yates; verändert die Eingabe nicht. */
export function mische<T>(liste: readonly T[], zufall: Zufall): T[] {
  const neu = [...liste];
  for (let i = neu.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [neu[i], neu[j]] = [neu[j]!, neu[i]!];
  }
  return neu;
}

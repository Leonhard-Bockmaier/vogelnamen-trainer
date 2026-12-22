import artenCsv from '../../data/arten.csv?raw';
import taxonomieCsv from '../../data/taxonomie.csv?raw';
import { baueBaum } from '../daten/baum.ts';
import { baueDaten } from '../daten/baue-daten.ts';

/** Die echten Daten: Tests laufen gegen das, was die App auch bekommt. */
export const daten = baueDaten(artenCsv, taxonomieCsv);
export const baum = baueBaum(daten);
export const art = (deutsch: string) => daten.arten.find((a) => a.deutsch === deutsch)!;

/** Reproduzierbarer Zufall (mulberry32) */
export function zufallMit(saat: number) {
  return () => {
    saat = (saat + 0x6d2b79f5) | 0;
    let t = Math.imul(saat ^ (saat >>> 15), 1 | saat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

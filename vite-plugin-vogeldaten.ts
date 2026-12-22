import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { baueDaten } from './src/daten/baue-daten.ts';

const pfad = (datei: string) => fileURLToPath(new URL(`./data/${datei}`, import.meta.url));
const ID = 'virtual:vogeldaten';

/** Prüft die CSV-Dateien beim Build und stellt sie als Modul `virtual:vogeldaten` bereit. */
export function vogeldaten(): Plugin {
  const arten = pfad('arten.csv');
  const taxonomie = pfad('taxonomie.csv');
  return {
    name: 'vogeldaten',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return;
      // Änderungen an den Dateien laden die Seite im Dev-Server neu
      this.addWatchFile(arten);
      this.addWatchFile(taxonomie);
      const daten = baueDaten(readFileSync(arten, 'utf8'), readFileSync(taxonomie, 'utf8'));
      return `export default ${JSON.stringify(daten)}`;
    },
  };
}

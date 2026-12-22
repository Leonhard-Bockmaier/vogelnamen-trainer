import daten from 'virtual:vogeldaten';
import { baueBaum } from './daten/baum.ts';
import { uebeFrei, type Sitzung } from './lernen/sitzung.ts';
import {
  ersetzeFortschritt,
  ladeEinstellungen,
  ladeFortschritt,
  speichereEinstellungen,
  speichereKarte,
  STANDARD,
  type Kontext,
} from './speicher.ts';
import './style.css';
import { h } from './ui/dom.ts';
import { artenliste } from './ui/artenliste.ts';
import { einstellungenScreen } from './ui/einstellungen.ts';
import { ergebnisScreen } from './ui/ergebnis.ts';
import { startScreen } from './ui/start.ts';
import { trainingScreen } from './ui/training.ts';

const app = document.querySelector<HTMLElement>('#app')!;
const warnung = h(
  'p',
  { className: 'warnung', hidden: true, attr: { role: 'alert' } },
  'Der Browser lässt kein Speichern zu. Dein Lernstand geht beim Schließen verloren.',
);
app.before(warnung);

/** Ist der Speicher voll oder gesperrt, läuft die App weiter und warnt. */
function versuche<T>(aktion: () => T, sonst: T): T {
  try {
    return aktion();
  } catch {
    warnung.hidden = false;
    return sonst;
  }
}

const kontext: Kontext = {
  daten,
  baum: baueBaum(daten),
  einstellungen: versuche(() => ladeEinstellungen(localStorage, daten), STANDARD),
  fortschritt: versuche(() => ladeFortschritt(localStorage), {}),
  merkeKarte(id, stand) {
    kontext.fortschritt = versuche(() => speichereKarte(localStorage, id, stand), { ...kontext.fortschritt, [id]: stand });
  },
  ersetzeFortschritt(karten) {
    kontext.fortschritt = karten;
    versuche(() => ersetzeFortschritt(localStorage, karten), undefined);
  },
  merkeEinstellungen(e) {
    kontext.einstellungen = e;
    versuche(() => speichereEinstellungen(localStorage, e), undefined);
  },
};

let screen = new AbortController();
function zeige(baue: (signal: AbortSignal) => HTMLElement) {
  screen.abort();
  screen = new AbortController();
  app.replaceChildren(baue(screen.signal));
  window.scrollTo(0, 0);
}

function zeigeStart() {
  const tag = new Date().toDateString();
  zeige((signal) => {
    // Über Nacht offen gelassen: beim Zurückkehren neu zählen
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!document.hidden && tag !== new Date().toDateString()) zeigeStart();
      },
      { signal },
    );
    return startScreen(kontext, zeigeTraining, (ziel) =>
      zeige(() => (ziel === 'artenliste' ? artenliste : einstellungenScreen)(kontext, zeigeStart)),
    );
  });
}

function zeigeTraining(sitzung: Sitzung) {
  zeige((signal) =>
    trainingScreen(kontext, sitzung, signal, (ende) => {
      if (!Object.keys(ende.ersteVersuche).length) return zeigeStart();
      zeige(() => ergebnisScreen(ende, sitzung.offen, (fehler) => zeigeTraining(uebeFrei(fehler, Math.random)), zeigeStart));
    }),
  );
  // Die erste Karte wurde gebaut, bevor sie im Dokument hing
  app.querySelector('input')?.focus();
}

zeigeStart();

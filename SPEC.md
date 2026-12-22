# Vogelnamen-Trainer – Spezifikation

Persönliche Lern-App, um für bereits bekannte Vogelarten den **englischen** und den **wissenschaftlichen** Namen zu lernen (und umgekehrt).

## Rahmen

- **Plattform:** Web-App als PWA – im Browser nutzbar, auf dem Handy installierbar, funktioniert offline.
- **Kein Server, kein Login.** Lernfortschritt liegt lokal im Gerät (`localStorage`), mit Export/Import als JSON-Datei zur Sicherung bzw. Übertragung auf ein anderes Gerät.
- **Nur Namen**, keine Bilder/Rufe. Das Datenmodell lässt Platz für spätere Medien (z. B. Spalte `bild` / `ruf`).
- **Technik:** Vite + TypeScript, ohne UI-Framework; `vite-plugin-pwa` für Offline/Installierbarkeit.

## Artendaten

Quelle der Wahrheit ist [`data/arten.csv`](data/arten.csv) (UTF-8, Komma-getrennt, Felder mit Komma in Anführungszeichen).

| Spalte | Pflicht | Beschreibung |
|---|---|---|
| `deutsch` | ja | Deutscher Name, wie er abgefragt wird |
| `englisch` | ja | Englischer Name (IOC World Bird List) |
| `wissenschaftlich` | ja | Wissenschaftlicher Name (IOC) |
| `gruppe` | ja | Lerngruppe für Filter und Multiple-Choice-Ablenker |
| `deutsch_alt` | nein | Weitere akzeptierte deutsche Namen, getrennt mit `\|` |
| `englisch_alt` | nein | Weitere akzeptierte englische Namen (z. B. britische Varianten, Kurzformen) |
| `wissenschaftlich_alt` | nein | Ältere/alternative Gattungszuordnungen (z. B. `Anas querquedula`) |

**Neue Art hinzufügen:** eine Zeile in `arten.csv` ergänzen, App neu bauen bzw. Dev-Server neu laden. Beim Build wird die Datei validiert (Pflichtfelder, doppelte deutsche/wissenschaftliche Namen, unbekannte Spalten) – Fehler brechen den Build mit klarer Meldung ab.

**Identität einer Art** = deutscher Name. Daran hängt der Lernfortschritt; wer einen deutschen Namen umbenennt, verliert dessen Fortschritt (bewusst einfach gehalten).

## Lernen

### Abfragerichtungen

Jede Art ergibt bis zu vier Karten, einzeln an-/abwählbar:

1. Deutsch → Englisch
2. Deutsch → Wissenschaftlich
3. Englisch → Deutsch
4. Wissenschaftlich → Deutsch

Standard: 1 und 2 aktiv.

### Antwortmodi

Alle drei wählbar, kombinierbar:

- **Eintippen** – Prüfung ignoriert Groß-/Kleinschreibung, Bindestriche/Leerzeichen und Apostrophe. Alternativnamen zählen als richtig. Bei kleinem Tippfehler (Levenshtein-Abstand ≤ 2, je nach Wortlänge) gilt die Antwort als *fast richtig*: korrekte Schreibweise wird angezeigt, Karte zählt als richtig, aber ohne Aufstieg.
- **Multiple Choice** – 4 Optionen; Ablenker bevorzugt aus derselben Gruppe (Möwen gegen Möwen), sonst aus beliebigen Gruppen.
- **Aufdecken & selbst bewerten** – Karte umdrehen, dann „Gewusst“ / „Nicht gewusst“.
- **Automatisch** (Standard) – neue Karten per Multiple Choice, ab Fach 3 per Eintippen; Aufdecken nur bei expliziter Wahl.

### Wiederholungssystem (Leitner)

Jede Karte (Art × Richtung) liegt in einem von 5 Fächern:

| Fach | Wieder fällig nach |
|---|---|
| 1 | sofort (gleiche Sitzung) |
| 2 | 1 Tag |
| 3 | 3 Tagen |
| 4 | 7 Tagen |
| 5 | 21 Tagen („sicher“) |

- Richtig → ein Fach hoch. Falsch → zurück in Fach 1 und erscheint in der Sitzung nochmal.
- Neue Karten werden dosiert eingeführt (Standard: max. 10 neue pro Sitzung).

### Sitzung

- Standardlänge 20 Karten (einstellbar: 10 / 20 / 50 / alle fälligen).
- Reihenfolge: fällige Karten zuerst, dann neue.
- **Filter:** nach Gruppen und „nur Problemfälle“ (Karten, die zuletzt falsch beantwortet wurden).
- **Freies Üben:** Gruppe auswählen und ohne Rücksicht auf Fälligkeit durchgehen; verändert die Fächer nicht.

## Screens

1. **Start** – Fällige Karten heute, Fortschrittsbalken (neu / lernend / sicher), großer „Training starten“-Button, darunter einklappbar die Sitzungsoptionen (Richtungen, Modus, Gruppen, Länge).
2. **Training** – Fortschritt oben (z. B. 7/20), große Karte in der Mitte mit Frage und Gruppen-Hinweis, Antwortbereich darunter. Nach der Antwort: Rückmeldung (grün/rot/gelb für *fast richtig*) mit allen drei Namen der Art, dann „Weiter“ (Enter).
3. **Ergebnis** – Trefferquote, Liste der falschen Antworten, „Fehler nochmal üben“.
4. **Artenliste** – alle Arten mit drei Namen, Suchfeld, Gruppenfilter, Fach pro Richtung als kleine Punkte.
5. **Einstellungen** – Standardoptionen, Export/Import des Fortschritts, Fortschritt zurücksetzen.

## Design

- **Stil:** ruhig, naturnah, viel Weißraum. Eine Karte pro Bildschirm, keine Ablenkung.
- **Farben:** Moos-/Waldgrün als Akzent, warmes Off-White als Hintergrund, Erdton für Sekundäres; Rückmeldung grün (richtig), rot (falsch), Bernstein (fast richtig). Dark Mode folgt der Systemeinstellung.
- **Typografie:** Systemschrift; wissenschaftliche Namen immer *kursiv* (wie in der Fachliteratur).
- **Mobil zuerst:** Antwortbuttons im Daumenbereich, Eingabefeld mit deaktivierter Autokorrektur, große Touch-Flächen.
- **Tastatur am Desktop:** Enter = prüfen/weiter, 1–4 = Multiple-Choice-Option, Leertaste = aufdecken.

## Bewusst nicht enthalten (vorerst)

- Bilder, Rufe
- Synchronisation zwischen Geräten (nur Export/Import)
- Arten in der App anlegen/bearbeiten
- Mehrere Benutzer

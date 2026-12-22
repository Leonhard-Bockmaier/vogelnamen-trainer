# Vogelnamen-Trainer – Spezifikation

Persönliche Lern-App, um für bereits bekannte Vogelarten den **englischen** und den **wissenschaftlichen** Namen zu lernen (und umgekehrt). Optional lernt oder liest man die Taxonomie mit, von der Ordnung bis zur Gattung.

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
| `gruppe` | ja | Lerngruppe: praktische Einteilung zum Filtern, unabhängig von der Taxonomie |
| `deutsch_alt` | nein | Weitere akzeptierte deutsche Namen, getrennt mit `\|` |
| `englisch_alt` | nein | Weitere akzeptierte englische Namen (z. B. britische Varianten, Kurzformen) |
| `wissenschaftlich_alt` | nein | Ältere/alternative Gattungszuordnungen (z. B. `Anas querquedula`) |

**Neue Art hinzufügen:** eine Zeile in `arten.csv` ergänzen, App neu bauen bzw. Dev-Server neu laden. Beim Build wird die Datei validiert (Pflichtfelder, doppelte deutsche/wissenschaftliche Namen, unbekannte Spalten) – Fehler brechen den Build mit klarer Meldung ab.

Dazu muss die Gattung (erstes Wort von `wissenschaftlich`) in `taxonomie.csv` stehen; bei einer neuen Gattung kommt dort eine Zeile hinzu.

**Identität einer Art** = deutscher Name. Daran hängt der Lernfortschritt; wer einen deutschen Namen umbenennt, verliert dessen Fortschritt (bewusst einfach gehalten).

## Taxonomie

[`data/taxonomie.csv`](data/taxonomie.csv) enthält den Baum oberhalb der Art, ein Taxon pro Zeile:

| Spalte | Pflicht | Beschreibung |
|---|---|---|
| `name` | ja | Wissenschaftlicher Name, eindeutig |
| `rang` | ja | `Ordnung`, `Unterordnung`, `Familie`, `Unterfamilie`, `Tribus` oder `Gattung` |
| `eltern` | außer bei Ordnungen | `name` des nächsthöheren Taxons |
| `deutsch` | nein | Deutscher Name; fehlt er, zeigt die App nur den wissenschaftlichen |

- Der Strang einer Art ergibt sich aus ihrer Gattung. In `arten.csv` steht dazu nichts.
- Ordnung, Familie und Gattung hat jede Art. Unterordnung, Unterfamilie und Tribus sind optional; fehlt eine Ebene, hängt das Taxon direkt an der nächsthöheren.
- **Validierung beim Build:** jede Gattung aus `arten.csv` vorhanden, alle `eltern` vorhanden, Ränge steigen nach oben an, keine doppelten Namen.
- **Quellen:** Artnamen, Gattung, Familie und Ordnung nach IOC World Bird List (Stand 15.2). Unterordnung, Unterfamilien, Triben und deutsche Namen aus den Taxoboxen der deutschen Wikipedia. Die App selbst fragt nie online ab.
- **Neu erzeugen** (selten nötig): `python3 scripts/taxonomie_holen.py roh.json`, dann `python3 scripts/taxonomie_bauen.py roh.json`. Das überschreibt die Datei; dauerhafte Handkorrekturen gehören in das zweite Skript.

### Gruppenauswahl

Zwei Ansichten für Sitzungsfilter, freies Üben und Artenliste:

- **Taxonomie** – aufklappbarer Baum mit Artenzahl je Taxon. Taxa sind auf jeder Ebene wählbar und über Ebenen hinweg kombinierbar (z. B. alle Entenvögel plus nur die Gattung *Larus*). Ein gewähltes Taxon schließt alles darunter ein; ist nur ein Teil gewählt, wird es als teilweise gewählt angezeigt.
- **Lerngruppen** – die Einteilung aus der Spalte `gruppe`.

### Taxonomie lernen

Drei Stufen, einstellbar:

- **Aus** – keine Taxonomie im Training.
- **Mitlesen** (Standard) – nach der Antwort erscheint der ganze Strang der Art.
- **Mitlernen** – wie Mitlesen, dazu eigene Karten. Die abgefragten Ebenen sind einzeln wählbar (Standard: Ordnung und Familie):
  - Art → Taxon, z. B. „Zu welcher Familie gehört die Graugans?“; nur für Ränge mit mindestens vier Taxa, also nicht für die Unterordnung
  - Taxon wissenschaftlich ↔ deutsch, z. B. Anatidae ↔ Entenvögel; nur für Taxa mit deutschem Namen

Für diese Karten gelten dieselben Antwortmodi und Leitner-Fächer. Die Frage nennt immer den Rang, weil manche Namen auf mehreren Ebenen vorkommen (Flamingos: Ordnung und Familie). Bei Art → Taxon zählt der deutsche wie der wissenschaftliche Name. Der Fortschritt eines Taxons hängt an seinem wissenschaftlichen Namen.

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

- **Eintippen** – Prüfung ignoriert Groß-/Kleinschreibung, Bindestriche/Leerzeichen und Apostrophe. Alternativnamen zählen als richtig. Bei kleinem Tippfehler (Levenshtein-Abstand bis 1 ab 5 Buchstaben, bis 2 ab 9) gilt die Antwort als *fast richtig*: korrekte Schreibweise wird angezeigt, Karte zählt als richtig, aber ohne Aufstieg. Passt die Eingabe besser zu einer anderen Art, ist sie falsch (Blutspecht statt Buntspecht).
- **Multiple Choice** – 4 Optionen; Ablenker sind die nächsten Verwandten (gleiche Gattung, dann Tribus, Unterfamilie usw. aufwärts), sonst beliebige Arten. Bei Taxon-Karten stammen sie möglichst vom selben Rang.
- **Aufdecken & selbst bewerten** – Karte umdrehen, dann „Gewusst“ / „Nicht gewusst“.
- **Automatisch** (Standard) – neue Karten per Multiple Choice, ab Fach 3 per Eintippen; Aufdecken nur bei expliziter Wahl.

### Wiederholungssystem (Leitner)

Jede Karte (Art × Richtung bzw. Taxonomie-Karte) liegt in einem von 5 Fächern:

| Fach | Wieder fällig nach |
|---|---|
| 1 | sofort (gleiche Sitzung) |
| 2 | 1 Tag |
| 3 | 3 Tagen |
| 4 | 7 Tagen |
| 5 | 21 Tagen („sicher“) |

- Richtig → ein Fach hoch. Falsch → zurück in Fach 1 und erscheint in der Sitzung nach vier anderen Karten nochmal, bis sie sitzt.
- Fällig wird nach Kalendertagen, nicht nach Stunden.
- Neue Karten werden dosiert eingeführt (Standard: max. 10 neue pro Sitzung).

### Sitzung

- Standardlänge 20 Karten (einstellbar: 10 / 20 / 50 / alle fälligen).
- Reihenfolge: fällige Karten zuerst, dann neue.
- **Filter:** nach Taxa oder Lerngruppen (siehe Gruppenauswahl) und „nur Problemfälle“ (fällige Karten, die in ihrer letzten Sitzung beim ersten Versuch falsch waren).
- **Freies Üben:** Gruppe auswählen und ohne Rücksicht auf Fälligkeit durchgehen; verändert die Fächer nicht.

## Screens

1. **Start** – Fällige Karten heute, Fortschrittsbalken (neu / lernend / sicher), großer „Training starten“-Button, darunter einklappbar die Sitzungsoptionen (Richtungen, Modus, Gruppen, Taxonomie-Stufe, Länge).
2. **Training** – Fortschritt oben (z. B. 7/20), große Karte in der Mitte mit Frage und Lerngruppe als Hinweis (entfällt bei Taxonomie-Karten), Antwortbereich darunter. Nach der Antwort: Rückmeldung (grün/rot/gelb für *fast richtig*) mit allen drei Namen der Art und, je nach Stufe, ihrem Strang, dann „Weiter“ (Enter).
3. **Ergebnis** – Trefferquote, Liste der falschen Antworten, „Fehler nochmal üben“.
4. **Artenliste** – alle Arten mit drei Namen, Suchfeld (findet auch Taxa), Gruppenauswahl, Strang der Art, Fach pro Richtung als kleine Punkte.
5. **Einstellungen** – neue Karten pro Sitzung, Optionen auf Standard setzen, Fortschritt sichern/laden/zurücksetzen. Laden ersetzt den vorhandenen Fortschritt; Ersetzen und Löschen nur nach Rückfrage. Die Sitzungsoptionen selbst merkt sich der Startscreen.

## Design

- **Stil:** ruhig, naturnah, viel Weißraum. Eine Karte pro Bildschirm, keine Ablenkung.
- **Farben:** Moos-/Waldgrün als Akzent, warmes Off-White als Hintergrund, Erdton für Sekundäres; Rückmeldung grün (richtig), rot (falsch), Bernstein (fast richtig). Dark Mode folgt der Systemeinstellung.
- **Typografie:** Systemschrift; wissenschaftliche Namen von Arten und Gattungen immer *kursiv*, höhere Taxa im Training und in der Artenliste gerade (wie in der Fachliteratur).
- **Mobil zuerst:** Antwortbuttons im Daumenbereich, Eingabefeld mit deaktivierter Autokorrektur, große Touch-Flächen.
- **Tastatur am Desktop:** Enter = prüfen/weiter, 1–4 = Multiple-Choice-Option, Leertaste = aufdecken.

## Bewusst nicht enthalten (vorerst)

- Bilder, Rufe
- Synchronisation zwischen Geräten (nur Export/Import)
- Arten in der App anlegen/bearbeiten
- Mehrere Benutzer

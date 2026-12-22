# Vogelnamen-Trainer

Persönliche Lern-App (PWA) zum Trainieren der englischen und wissenschaftlichen Namen heimischer Vogelarten.

- Spezifikation: [SPEC.md](SPEC.md)
- Artenliste: [data/arten.csv](data/arten.csv) – neue Arten einfach als Zeile ergänzen
- Taxonomie: [data/taxonomie.csv](data/taxonomie.csv) – Baum von der Ordnung bis zur Gattung

## Quellen

- Artnamen: [IOC World Bird List](https://www.worldbirdnames.org/)
- Taxonomie und deutsche Gruppennamen: Taxoboxen der [deutschen Wikipedia](https://de.wikipedia.org/) (CC BY-SA 4.0), abgerufen im Dezember 2026, von Hand ergänzt

## Entwicklung

Benötigt Node.js.

```sh
npm install
npm run dev      # Dev-Server
npm test         # Tests
npm run build    # prüft Typen und Artendaten, baut nach dist/
```

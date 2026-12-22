#!/usr/bin/env python3
"""Zieht die Taxoboxen der deutschen Wikipedia zu allen Arten aus data/arten.csv.

Aufruf: python3 scripts/taxonomie_holen.py roh.json
Bereits geladene Seiten liegen in roh.json.cache und werden nicht erneut abgefragt.
Schreibt nur Rohdaten; taxonomie_bauen.py macht daraus data/taxonomie.csv.
"""
import csv, json, re, sys, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path

ARTEN = Path(__file__).parent.parent / "data" / "arten.csv"
# Nur diese Ränge kommen in den Baum; höher zu klettern wäre überflüssig.
RAENGE = {"Ordnung", "Unterordnung", "Familie", "Unterfamilie", "Tribus", "Gattung"}
# Gleichnamige Pflanzengattungen usw. führen sonst auf Abwege.
KEINE_VOEGEL = {"Plantaginaceae", "Lamiales", "Magnoliopsida"}
FELD = {"Name": "deutsch", "WissName": "name", "Rang": "rang"}


def sauber(s):
    s = re.sub(r"<!--.*?-->|<ref.*$", "", s)
    s = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", s)
    return re.sub(r"''+", "", s).replace("&nbsp;", " ").strip()


def lies_box(text):
    ebenen = {}
    for nr, feld, wert in re.findall(
        r"^[ \t]*\|[ \t]*Taxon(\d*)_(Name|WissName|Rang)[ \t]*=[ \t]*(.*)$", text, re.M
    ):
        ebenen.setdefault(int(nr or 1), {}).setdefault(FELD[feld], sauber(wert))
    return [ebenen[i] for i in sorted(ebenen) if ebenen[i].get("name")]


def oeffne(anfrage):
    for versuch in range(4):
        try:
            return json.load(urllib.request.urlopen(anfrage, timeout=30))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503) or versuch == 3:
                raise
            warten = e.headers.get("Retry-After", "")
            warten = int(warten) if warten.isdigit() else 10
            if warten > 60:
                sys.exit(f"Wikipedia drosselt: in {warten} s erneut starten")
            print(f"gedrosselt, warte {warten} s", flush=True)
            time.sleep(warten + 1)


def hole(titel, cache, cache_datei):
    """Angefragter Titel -> {titel, box} oder None; Weiterleitungen werden aufgelöst."""
    fehlend = [t for t in dict.fromkeys(titel) if t not in cache]
    for i in range(0, len(fehlend), 40):
        teil = fehlend[i : i + 40]
        daten = urllib.parse.urlencode({
            "action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
            "redirects": 1, "format": "json", "formatversion": 2, "maxlag": 5, "titles": "|".join(teil),
        }).encode()
        anfrage = urllib.request.Request(
            "https://de.wikipedia.org/w/api.php", daten, {"User-Agent": "vogel-taxonomie-import/1.0"})
        antwort = oeffne(anfrage)
        if "error" in antwort or "continue" in antwort:
            sys.exit(f"Unerwartete Antwort: {antwort.get('error') or antwort['continue']}")
        q = antwort["query"]
        um = {r["from"]: r["to"] for r in q.get("normalized", []) + q.get("redirects", [])}
        nach_titel = {p["title"]: p for p in q["pages"]}
        for t in teil:
            z = t
            for _ in range(5):
                z = um.get(z, z)
            p = nach_titel.get(z, {})
            cache[t] = p.get("revisions") and {
                "titel": z, "box": lies_box(p["revisions"][0]["slots"]["main"]["content"])}
        cache_datei.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
        time.sleep(2)
    return {t: cache[t] for t in titel}


def main():
    with ARTEN.open(encoding="utf-8", newline="") as f:
        arten = list(csv.DictReader(f))
    cache_datei = Path(sys.argv[1] + ".cache")
    cache = json.loads(cache_datei.read_text(encoding="utf-8")) if cache_datei.exists() else {}
    gefunden, taxa, offen = {}, {}, arten
    for titel_von in (
        lambda a: a["deutsch"], lambda a: a["wissenschaftlich"],
        lambda a: a["deutsch"] + " (Art)", lambda a: a["deutsch_alt"].split("|")[0],
    ):
        anfragen = [a for a in offen if titel_von(a)]
        seiten = hole([titel_von(a) for a in anfragen], cache, cache_datei)
        for a in anfragen:
            s = seiten.get(titel_von(a))
            # Nur das Epitheton vergleichen: Wikipedia ordnet manche Art einer anderen Gattung zu.
            if s and s["box"] and s["box"][0]["name"].split()[1:] == a["wissenschaftlich"].split()[1:]:
                gefunden[a["deutsch"]] = s
        offen = [a for a in offen if a["deutsch"] not in gefunden]

    # Artikel der höheren Taxa ergänzen abgeschnittene Stränge.
    for _ in range(4):
        bekannt = {a["wissenschaftlich"].split()[0] for a in arten}
        for s in [*gefunden.values(), *filter(None, taxa.values())]:
            bekannt |= {e["name"] for e in s["box"] if e.get("rang") in RAENGE}
        neu = sorted(n for n in bekannt - taxa.keys() if re.fullmatch(r"[A-Z][a-z]+", n))
        if not neu:
            break
        seiten = hole(neu, cache, cache_datei)
        for n in neu:
            s = seiten.get(n)
            passt = s and s["box"] and s["box"][0]["name"] == n
            taxa[n] = s if passt and not KEINE_VOEGEL & {e["name"] for e in s["box"]} else None

    Path(sys.argv[1]).write_text(
        json.dumps({"arten": gefunden, "taxa": taxa}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(gefunden)} von {len(arten)} Arten gefunden")
    if offen:
        print("Nicht gefunden:", ", ".join(a["deutsch"] for a in offen))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main()

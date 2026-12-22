#!/usr/bin/env python3
"""Baut data/taxonomie.csv aus den Rohdaten von taxonomie_holen.py.

Aufruf: python3 scripts/taxonomie_bauen.py roh.json
Überschreibt data/taxonomie.csv. Dauerhafte Handkorrekturen gehören deshalb
in STRANG bzw. DEUTSCH hier im Skript.
"""
import csv, json, re, sys
from collections import Counter, defaultdict
from pathlib import Path

DATEN = Path(__file__).parent.parent / "data"
OBEN = ["Ordnung", "Unterordnung", "Familie", "Unterfamilie", "Tribus"]

# Von Hand ergänzt, wo die Wikipedia-Artikel eine Ebene auslassen: Gattung -> {Rang: Taxon}
STRANG = {
    "Accipiter": {"Unterfamilie": "Accipitrinae"},  # wie Circus
    "Astur": {"Unterfamilie": "Accipitrinae"},
    "Lophodytes": {"Tribus": "Mergini"},  # Säger, wie Mergus
}
# Von Hand ergänzte deutsche Namen
DEUTSCH = {
    "Otidiformes": "Trappen",
    "Panuridae": "Bartmeisen",
    "Tichodromidae": "Mauerläufer",
}


def main(roh_datei):
    roh = json.loads(Path(roh_datei).read_text(encoding="utf-8"))
    cache = json.loads(Path(roh_datei + ".cache").read_text(encoding="utf-8"))
    with (DATEN / "arten.csv").open(encoding="utf-8", newline="") as f:
        arten = list(csv.DictReader(f))

    stimmen = defaultdict(lambda: defaultdict(Counter))  # Gattung -> Rang -> Taxon
    namen = defaultdict(Counter)
    rang = {}
    for a in arten:
        gattung = a["wissenschaftlich"].split()[0]
        rang[gattung] = "Gattung"
        quellen = [roh["arten"].get(a["deutsch"]), roh["taxa"].get(gattung)]
        for s in filter(None, quellen):
            for e in s["box"]:
                if e.get("rang") in OBEN:
                    stimmen[gattung][e["rang"]][e["name"]] += 1
    for s in [*roh["arten"].values(), *filter(None, roh["taxa"].values())]:
        for e in s["box"]:
            if e.get("rang") in [*OBEN, "Gattung"] and e.get("deutsch"):
                namen[e["name"]][e["deutsch"]] += 1

    straenge, fehler = {}, []
    for gattung in rang.copy():
        strang = {}
        for r in OBEN:
            kandidaten = Counter({n: z for n, z in stimmen[gattung][r].items()
                                  if n not in strang.values()})  # Familie doppelt als Unterfamilie
            if len(kandidaten) > 1:
                print(f"Widerspruch {gattung}/{r}: {dict(kandidaten)}")
            if kandidaten:
                strang[r] = kandidaten.most_common(1)[0][0]
        strang.update(STRANG.get(gattung, {}))
        straenge[gattung] = strang
    # Abgeschnittene Stränge: Ebenen über der Familie von Verwandten übernehmen
    ueber = defaultdict(dict)
    for s in straenge.values():
        for unten, oben in (("Familie", "Unterordnung"), ("Familie", "Ordnung"), ("Unterordnung", "Ordnung")):
            if unten in s and oben in s:
                ueber[s[unten]].setdefault(oben, s[oben])
    eltern = {}
    for gattung, s in straenge.items():
        for unten in ("Familie", "Unterordnung"):
            for r, n in ueber.get(s.get(unten), {}).items():
                s.setdefault(r, n)
        for pflicht in ("Ordnung", "Familie"):
            if pflicht not in s:
                fehler.append(f"{gattung}: {pflicht} fehlt")
        kette = [(r, s[r]) for r in OBEN if r in s] + [("Gattung", gattung)]
        oben = ""
        for r, n in kette:
            if eltern.setdefault(n, oben) != oben:
                fehler.append(f"{n}: Eltern {eltern[n]} oder {oben}?")
            if rang.setdefault(n, r) != r:
                fehler.append(f"{n}: Rang {rang[n]} oder {r}?")
            oben = n
    if fehler:
        sys.exit("\n".join(fehler))

    def deutsch(n):
        if n in DEUTSCH:
            return DEUTSCH[n]
        if namen[n]:
            return namen[n].most_common(1)[0][0]
        # Familie ohne eigenen Artikel, die auf ihre einzige Gattung weiterleitet
        s = cache.get(n)
        if s and len(s["box"]) > 1 and s["box"][0].get("rang") == "Gattung" and s["box"][1]["name"] == n:
            titel = re.sub(r" \(.*\)$", "", s["titel"])
            return "" if titel == s["box"][0]["name"] else titel
        return ""

    kinder = defaultdict(list)
    for n, e in eltern.items():
        kinder[e].append(n)
    zeilen = []

    def ausgeben(n):
        zeilen.append([n, rang[n], eltern[n], deutsch(n)])
        for k in kinder[n]:
            ausgeben(k)

    for n in kinder[""]:
        ausgeben(n)
    with (DATEN / "taxonomie.csv").open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["name", "rang", "eltern", "deutsch"])
        w.writerows(zeilen)
    print(len(zeilen), "Taxa:", dict(Counter(z[1] for z in zeilen)))
    ohne = [z[0] for z in zeilen if not z[3] and z[1] != "Gattung"]
    print("Ohne deutschen Namen (außer Gattungen):", ", ".join(ohne))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])

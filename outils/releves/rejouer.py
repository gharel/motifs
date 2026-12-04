"""Rejoue toute la chaîne de relevé et écrit src/donnees/marquises.json.

    python -I outils/releves/rejouer.py              # tout
    python -I outils/releves/rejouer.py --planche XX # une seule planche (le corpus n'est pas réécrit)

Étapes : téléchargement de la numérisation si absente (outils/sources/scans/, ignoré par git),
rendu des pages, découpe, masques, binarisation, nettoyage (preparer.py), vectorisation
(vectoriser.mjs, imagetracerjs), corpus JSON, planches de contrôle (controle/).
"""
from collections import OrderedDict
from pathlib import Path
import argparse
import json
import re
import shutil
import subprocess
import sys
import urllib.request

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))  # nécessaire avec python -I

import controle  # noqa: E402
import preparer  # noqa: E402

RACINE = ICI.parent.parent
SCANS = RACINE / "outils" / "sources" / "scans"
TRAVAIL = SCANS / "travail"
SORTIE = RACINE / "src" / "donnees" / "marquises.json"
CONTROLE = ICI / "controle"

ROMAINS = {"I": 1, "V": 5, "X": 10, "L": 50}


def romain(n):
    total = 0
    for a, b in zip(n, n[1:] + " "):
        v = ROMAINS[a]
        total += -v if b != " " and ROMAINS[b] > v else v
    return total


def pdf_source(cle, info):
    chemin = SCANS / info["fichier"]
    if not chemin.exists():
        SCANS.mkdir(parents=True, exist_ok=True)
        print(f"Téléchargement de {cle} depuis {info['telechargement']}…")
        with urllib.request.urlopen(info["telechargement"]) as r, open(chemin.with_suffix(".part"), "wb") as f:
            shutil.copyfileobj(r, f)
        chemin.with_suffix(".part").rename(chemin)
    return chemin


def vectoriser(dossier_png, dossier_svg):
    if not (ICI / "node_modules" / "imagetracerjs").exists():
        subprocess.run(["npm", "ci", "--no-fund", "--no-audit"], cwd=ICI, check=True, shell=sys.platform == "win32")
    subprocess.run(["node", str(ICI / "vectoriser.mjs"), str(dossier_png), str(dossier_svg)], check=True)


def motif(rel, communs, svg):
    largeur, hauteur = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
    d = re.search(r' d="([^"]*)"', svg).group(1)
    if not d:
        raise ValueError(f"{rel['id']} : tracé vide")
    f = {**communs, **rel["fiche"]}
    r = f["releve"]
    attendu = f"mq-handy-{romain(r['planche'])}-"
    if not rel["id"].startswith(attendu):
        raise ValueError(f"{rel['id']} : identifiant incohérent avec la planche {r['planche']}")
    return OrderedDict([
        ("id", rel["id"]), ("nom", f["nom"]), ("autresNoms", f["autresNoms"]), ("langue", f["langue"]),
        ("aire", f["aire"]), ("ile", f["ile"]), ("type", f["type"]), ("supports", f["supports"]),
        ("dires", f["dires"]),
        ("releve", OrderedDict([("source", rel["source"]), ("planche", r["planche"]), ("figure", r["figure"]),
                                ("pagePdf", rel["pagePdf"]), ("contexte", r["contexte"])])),
        ("objets", f["objets"]), ("usage", f["usage"]), ("licenceTrace", f["licenceTrace"]),
        ("trace", OrderedDict([("viewBox", f"0 0 {largeur} {hauteur}"), ("d", d), ("remplissage", "evenodd")])),
    ])


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--planche", help="ne rejouer qu'une planche (chiffres romains) ; n'écrit pas le corpus")
    ap.add_argument("--controle", default=str(CONTROLE), help="dossier des planches de contrôle")
    ap.add_argument("--hauteur", type=int, default=controle.HAUTEUR_MAX, help="hauteur maximale des vignettes")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    conf = json.loads((ICI / "releves.json").read_text(encoding="utf-8"))
    releves = conf["releves"]
    ids = [r["id"] for r in releves]
    doublons = {i for i in ids if ids.count(i) > 1}
    if doublons:
        raise SystemExit(f"Identifiants en double : {sorted(doublons)}")
    if args.planche:
        releves = [r for r in releves if r["fiche"]["releve"]["planche"] == args.planche]

    png, svg = TRAVAIL / "png", TRAVAIL / "svg"
    for dossier in (png, svg):
        shutil.rmtree(dossier, ignore_errors=True)
        dossier.mkdir(parents=True)

    decoupes = {}
    for rel in releves:
        pdf = pdf_source(rel["source"], conf["sources"][rel["source"]])
        decoupe, m = preparer.preparer(pdf, rel, cache=SCANS / "pages")
        preparer.enregistrer(m, png / f"{rel['id']}.png")
        noir, garde = preparer.selectionner(decoupe, rel.get("seuil", 140), rel.get("tailleMini", 350),
                                            rel.get("sansBord", False))
        decoupes[rel["id"]] = (decoupe, noir & ~garde)
    vectoriser(png, svg)

    motifs = [motif(rel, conf["communs"], (svg / f"{rel['id']}.svg").read_text(encoding="utf-8")) for rel in releves]

    # planches de contrôle, une par planche de l'ouvrage
    dossier_controle = Path(args.controle)
    dossier_controle.mkdir(parents=True, exist_ok=True)
    par_planche = OrderedDict()
    for m in motifs:
        par_planche.setdefault(m["releve"]["planche"], []).append(m)
    for planche, liste in par_planche.items():
        elements = []
        for m in liste:
            _, _, lw, lh = map(int, m["trace"]["viewBox"].split())
            leg = f"{m['releve']['figure']} · {m['nom']}"
            elements.append((leg, *decoupes[m["id"]], m["trace"]["d"], lw, lh))
        titre = f"Handy 1922, planche {planche} (page PDF {liste[0]['releve']['pagePdf']}) : découpe | tracé"
        controle.planche(titre, elements, dossier_controle / f"planche-{romain(planche):02d}.png",
                         args.hauteur, round(args.hauteur * 1.3))

    if not args.planche:
        SORTIE.parent.mkdir(parents=True, exist_ok=True)
        with open(SORTIE, "w", encoding="utf-8", newline="\n") as f:
            json.dump(motifs, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print(f"{len(motifs)} motifs écrits dans {SORTIE.relative_to(RACINE)}")
    print(f"{len(par_planche)} planche(s) de contrôle dans {dossier_controle}")


if __name__ == "__main__":
    main()

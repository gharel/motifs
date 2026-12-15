"""Rejoue la chaîne de relevé et écrit le corpus de chaque aire (src/donnees/<aire>.json).

    python -I outils/releves/rejouer.py                          # toutes les aires
    python -I outils/releves/rejouer.py --aire vanuatu           # une aire
    python -I outils/releves/rejouer.py --aire vanuatu --planche 3   # une planche (le corpus n'est pas réécrit)

Chaque aire a son fichier aires/<aire>.json (sources, champs communs, relevés). Étapes : téléchargement
de la numérisation si absente (outils/sources/scans/, ignoré par git), rendu des pages, découpe, masques,
binarisation, nettoyage (preparer.py), vectorisation (vectoriser.mjs, imagetracerjs), corpus JSON,
planches de contrôle (controle/<aire>/), photographies détourées des objets photographiés (public/photos/).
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
DONNEES = RACINE / "src" / "donnees"
PHOTOS = RACINE / "public" / "photos"
AIRES = ICI / "aires"
CONTROLE = ICI / "controle"
SOURCES = json.loads((DONNEES / "sources.json").read_text(encoding="utf-8"))


def _lire(url):
    requete = urllib.request.Request(url, headers={"User-Agent": "motifs-releves"})
    with urllib.request.urlopen(requete) as r:
        return r.read()


def pdf_source(cle, info):
    """Chemin de la numérisation, téléchargée si absente : un PDF (`telechargement`) ou des images de
    pages (`images` : modèle d'adresse avec {page}, première et dernière page, pages `autres` à la suite,
    résolution) assemblées en PDF."""
    chemin = SCANS / info["fichier"]
    if not chemin.exists():
        SCANS.mkdir(parents=True, exist_ok=True)
        partiel = chemin.with_suffix(".part")
        if "images" in info:
            import fitz  # PyMuPDF
            im = info["images"]
            print(f"Téléchargement de {cle} : pages {im['debut']} à {im['fin']} depuis {im['modele']}…")
            doc = fitz.open()
            # `autres` : pages hors de la plage, ajoutées à la suite dans cet ordre (leurs pages PDF suivent la plage).
            for numero in [*range(im["debut"], im["fin"] + 1), *im.get("autres", [])]:
                donnees = _lire(im["modele"].format(page=numero))
                pixels = fitz.Pixmap(donnees)
                largeur, hauteur = pixels.width, pixels.height
                page = doc.new_page(width=largeur * 72 / im["ppp"], height=hauteur * 72 / im["ppp"])
                page.insert_image(page.rect, stream=donnees)
            doc.save(partiel)
        else:
            print(f"Téléchargement de {cle} depuis {info['telechargement']}…")
            with open(partiel, "wb") as f:
                f.write(_lire(info["telechargement"]))
        partiel.rename(chemin)
    return chemin


def vectoriser(dossier_png, dossier_svg):
    if not (ICI / "node_modules" / "imagetracerjs").exists():
        subprocess.run(["npm", "ci", "--no-fund", "--no-audit"], cwd=ICI, check=True, shell=sys.platform == "win32")
    subprocess.run(["node", str(ICI / "vectoriser.mjs"), str(dossier_png), str(dossier_svg)], check=True)


TOUJOURS = {"ile"}  # champs écrits même vides (null)
ROMAINS = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100}


def romain(n):
    total = 0
    for a, b in zip(n, n[1:] + " "):
        v = ROMAINS[a]
        total += -v if b != " " and ROMAINS[b] > v else v
    return total


def _sans_vide(paires):
    """Garde l'ordre des champs, sans les champs optionnels absents."""
    return OrderedDict((k, v) for k, v in paires if v is not None or k in TOUJOURS)


def _numeroter(motifs, sortie):
    """Garde le numéro (`num`) de chaque motif déjà écrit ; un nouveau motif reçoit max + 1 sur tout le corpus."""
    existants = {}
    for f in DONNEES.glob("*.json"):
        if f.name in ("sources.json", "usages.json", "organisations.json", "essences.json"):
            continue
        for m in json.loads(f.read_text(encoding="utf-8")):
            if "num" in m:
                existants[m["id"]] = m["num"]
    suivant = max(existants.values(), default=0) + 1
    resultat = []
    for m in motifs:
        num = existants.get(m["id"])
        if num is None:
            num, suivant = suivant, suivant + 1
        nouveau = {}
        for k, v in m.items():
            if k != "num":
                nouveau[k] = v
            if k == "id":
                nouveau["num"] = num
        resultat.append(nouveau)
    return resultat


def motif(rel, conf, svg):
    largeur, hauteur = map(int, re.search(r'viewBox="0 0 (\d+) (\d+)"', svg).groups())
    d = re.search(r' d="([^"]*)"', svg).group(1)
    if not d:
        raise ValueError(f"{rel['id']} : tracé vide")
    if not rel["id"].startswith(conf["prefixe"]):
        raise ValueError(f"{rel['id']} : l'identifiant doit commencer par {conf['prefixe']}")
    f = {**conf["communs"], **rel["fiche"]}
    r = f["releve"]
    # Une numérisation assemblée à partir d'images de pages (clé `images`) n'est pas un PDF que le lecteur peut
    # ouvrir : son numéro de page n'apprend rien, il n'entre pas dans le corpus.
    page_pdf = None if "images" in conf["sources"][rel["source"]] else rel["pagePdf"]
    releve = _sans_vide([("source", rel["source"]), ("planche", r.get("planche")), ("figure", r.get("figure")),
                         ("page", r.get("page")), ("pagePdf", page_pdf), ("contexte", r.get("contexte"))])
    return _sans_vide([
        ("id", rel["id"]), ("nom", f["nom"]), ("sansNom", f.get("sansNom")),
        ("graphieActuelle", f.get("graphieActuelle")), ("autresNoms", f.get("autresNoms", [])),
        ("langue", f.get("langue")), ("aire", f["aire"]), ("ile", f.get("ile")),
        ("type", f["type"]), ("supports", f["supports"]), ("techniques", f["techniques"]),
        ("dires", f.get("dires", [])),
        ("releve", releve), ("objets", f.get("objets", [])), ("usage", f["usage"]), ("licenceTrace", f["licenceTrace"]),
        ("trace", OrderedDict([("viewBox", f"0 0 {largeur} {hauteur}"), ("d", d), ("remplissage", "evenodd")])),
        ("photo", f"photos/{rel['id']}.webp" if avec_photo(rel) else None),
        # Nature de l'image de la source quand ce n'est pas une photographie : « dessin » ou « gravure ».
        ("image", rel.get("image") if avec_photo(rel) else None),
    ])


def avec_photo(rel):
    """Objet photographié (option `silhouette`) : sa photographie détourée accompagne le contour (spec 020)."""
    return rel.get("photo", bool(rel.get("silhouette")))


def cle_planche(m):
    r = m["releve"]
    return r.get("planche") or (f"p{r['page']}" if r.get("page") is not None else f"pdf{r['pagePdf']}")


def nom_fichier(texte):
    return re.sub(r"[^a-z0-9]+", "-", texte.lower()).strip("-")


def rejouer_aire(fichier, planche, dossier_controle, hauteur):
    conf = json.loads(fichier.read_text(encoding="utf-8"))
    aire = conf["aire"]
    releves = conf["releves"]
    ids = [r["id"] for r in releves]
    doublons = {i for i in ids if ids.count(i) > 1}
    if doublons:
        raise SystemExit(f"{aire} : identifiants en double : {sorted(doublons)}")
    for rel in releves:
        if rel["source"] not in SOURCES:
            raise SystemExit(f"{rel['id']} : source {rel['source']} absente de src/donnees/sources.json")
    if planche:
        releves = [r for r in releves if str(r["fiche"]["releve"].get("planche") or r["fiche"]["releve"].get("page")) == planche]
    if not releves:
        print(f"{aire} : aucun relevé")
        return

    png, svg = TRAVAIL / aire / "png", TRAVAIL / aire / "svg"
    for dossier in (png, svg):
        shutil.rmtree(dossier, ignore_errors=True)
        dossier.mkdir(parents=True)

    decoupes = {}
    for rel in releves:
        pdf = pdf_source(rel["source"], conf["sources"][rel["source"]])
        try:
            decoupe, m = preparer.preparer(pdf, rel, cache=SCANS / "pages")
        except ValueError as e:
            raise SystemExit(f"{rel['id']} : {e}")
        preparer.enregistrer(m, png / f"{rel['id']}.png")
        noir, garde = preparer.selectionner(decoupe, rel.get("seuil", 140), rel.get("tailleMini", 350),
                                            rel.get("sansBord", False), rel.get("silhouette"))
        decoupes[rel["id"]] = (decoupe, noir & ~garde)
        if avec_photo(rel):
            preparer.photo_detouree(decoupe, garde, PHOTOS / f"{rel['id']}.webp")
    vectoriser(png, svg)
    if not planche:  # rejeu complet : pas de photographie orpheline
        gardees = {f"{r['id']}.webp" for r in releves if avec_photo(r)}
        for ancienne in PHOTOS.glob(f"{conf['prefixe']}*.webp"):
            if ancienne.name not in gardees:
                ancienne.unlink()

    motifs = [motif(rel, conf, (svg / f"{rel['id']}.svg").read_text(encoding="utf-8")) for rel in releves]

    # planches de contrôle : une par planche (ou page) de chaque ouvrage
    sortie_controle = Path(dossier_controle) / aire
    sortie_controle.mkdir(parents=True, exist_ok=True)
    if not planche:  # rejeu complet : pas de planche de contrôle orpheline
        for ancien in sortie_controle.glob("*.png"):
            ancien.unlink()
    groupes = OrderedDict()
    for m in motifs:
        groupes.setdefault((m["releve"]["source"], cle_planche(m)), []).append(m)
    for (source, cle), liste in groupes.items():
        elements = []
        for m in liste:
            _, _, lw, lh = map(int, m["trace"]["viewBox"].split())
            leg = f"{m['releve'].get('figure') or ''} · {m['nom']}".strip(" ·")
            elements.append((leg, *decoupes[m["id"]], m["trace"]["d"], lw, lh))
        s = SOURCES[source]
        court = s.get("court") or f"{s['auteur'].split(',')[0].split()[-1]} {s['annee']}"
        quoi = f"planche {cle}" if liste[0]["releve"].get("planche") else f"page {cle.lstrip('p')}"
        page_pdf = next(rel["pagePdf"] for rel in releves if rel["id"] == liste[0]["id"])
        titre = f"{court}, {quoi} (page PDF {page_pdf}) : découpe | tracé"
        if re.fullmatch(r"[IVXLC]+", cle):
            cle_fichier = f"{romain(cle):02d}"
        else:
            cle_fichier = cle.zfill(2) if cle.isdigit() else nom_fichier(cle)
        controle.planche(titre, elements, sortie_controle / f"{source}-{cle_fichier}.png", hauteur, round(hauteur * 1.3))

    if not planche:
        sortie = DONNEES / f"{aire}.json"
        motifs = _numeroter(motifs, sortie)
        with open(sortie, "w", encoding="utf-8", newline="\n") as f:
            json.dump(motifs, f, ensure_ascii=False, indent=2)
            f.write("\n")
        # marches d'escalier du vectoriseur : lissées à l'échelle du pixel (src/coeur/lissage.ts)
        subprocess.run(["npx", "tsx", str(ICI / "lisser.ts"), str(sortie)], check=True, shell=sys.platform == "win32")
        print(f"{aire} : {len(motifs)} motifs écrits dans {sortie}")
    print(f"{aire} : {len(groupes)} planche(s) de contrôle dans {sortie_controle}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--aire", help="ne rejouer qu'une aire (nom du fichier dans aires/, sans .json)")
    ap.add_argument("--planche", help="avec --aire : ne rejouer qu'une planche ou une page ; n'écrit pas le corpus")
    ap.add_argument("--controle", default=str(CONTROLE), help="dossier des planches de contrôle")
    ap.add_argument("--hauteur", type=int, default=controle.HAUTEUR_MAX, help="hauteur maximale des vignettes")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    if args.planche and not args.aire:
        ap.error("--planche demande --aire")
    fichiers = [AIRES / f"{args.aire}.json"] if args.aire else sorted(AIRES.glob("*.json"))
    for fichier in fichiers:
        rejouer_aire(fichier, args.planche, args.controle, args.hauteur)


if __name__ == "__main__":
    main()

"""Repère les figures d'une page pour préparer des relevés : propose des cadres numérotés.

    python -I outils/releves/reperer.py <pdf> <page> [--zoom 4] [--seuil 140] [--ecart 40] [--sortie dossier]

Rend la page (numérotée à partir de 0), binarise, regroupe les composantes proches (à moins de `ecart`
pixels) et écarte les groupes faits seulement de petites composantes (texte, lettres de renvoi). Écrit
une image annotée (cadres numérotés) et un JSON des cadres, en pixels du rendu au zoom demandé, prêts
à copier dans aires/<aire>.json. Les cadres restent à relire : c'est une aide, pas un relevé.
"""
from pathlib import Path
import argparse
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))

import preparer  # noqa: E402


def reperer(gris, seuil=140, ecart=40, marge=6):
    noir = gris < seuil
    etiquettes, n = ndimage.label(noir, structure=np.ones((3, 3)))
    if n == 0:
        return []
    boites = ndimage.find_objects(etiquettes)
    hauteurs = np.array([b[0].stop - b[0].start for b in boites])
    largeurs = np.array([b[1].stop - b[1].start for b in boites])
    # hauteur d'une lettre : médiane des petites composantes
    petites = hauteurs[(hauteurs >= 4) & (hauteurs <= gris.shape[0] // 40)]
    lettre = float(np.median(petites)) if len(petites) else 20.0
    grand = (hauteurs > 3 * lettre) | (largeurs > 6 * lettre)
    # regroupement : dilatation du noir
    groupe = ndimage.binary_dilation(noir, iterations=max(1, ecart // 2))
    grp, ng = ndimage.label(groupe)
    cadres = []
    for i, b in enumerate(ndimage.find_objects(grp), start=1):
        if b is None:
            continue
        membres = np.unique(etiquettes[b][(grp[b] == i) & noir[b]])
        membres = membres[membres > 0]
        if not grand[membres - 1].any():
            continue  # texte ou poussières seulement
        y0, y1, x0, x1 = b[0].start, b[0].stop, b[1].start, b[1].stop
        # resserrer sur le noir réel
        sous = noir[y0:y1, x0:x1] & (grp[y0:y1, x0:x1] == i)
        ys, xs = np.nonzero(sous)
        y0, y1, x0, x1 = y0 + ys.min(), y0 + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1
        cadres.append([int(v) for v in (max(0, x0 - marge), max(0, y0 - marge), min(gris.shape[1], x1 + marge), min(gris.shape[0], y1 + marge))])
    cadres.sort(key=lambda c: (round(c[1] / (8 * lettre)), c[0]))
    return cadres


def annoter(gris, cadres, sortie, largeur=1400):
    e = min(1.0, largeur / gris.shape[1])
    img = Image.fromarray(gris).convert("RGB").resize((round(gris.shape[1] * e), round(gris.shape[0] * e)))
    dr = ImageDraw.Draw(img)
    try:
        police = ImageFont.truetype("arialbd.ttf", 28)
    except OSError:
        police = ImageFont.load_default()
    for k, (x0, y0, x1, y1) in enumerate(cadres, start=1):
        dr.rectangle((x0 * e, y0 * e, x1 * e, y1 * e), outline=(220, 30, 30), width=3)
        dr.text((x0 * e + 4, y0 * e + 2), str(k), font=police, fill=(220, 30, 30))
    img.save(sortie)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdf")
    ap.add_argument("page", type=int)
    ap.add_argument("--zoom", type=float, default=4)
    ap.add_argument("--seuil", type=int, default=140)
    ap.add_argument("--ecart", type=int, default=40)
    ap.add_argument("--sortie", default=str(ICI.parent / "sources" / "scans" / "reperes"))
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    gris = preparer.rendre_page(args.pdf, args.page, args.zoom, cache=ICI.parent / "sources" / "scans" / "pages")
    cadres = reperer(gris, args.seuil, args.ecart)
    sortie = Path(args.sortie)
    sortie.mkdir(parents=True, exist_ok=True)
    base = f"{Path(args.pdf).stem}-p{args.page}"
    annoter(gris, cadres, sortie / f"{base}.png")
    (sortie / f"{base}.json").write_text(json.dumps({"page": args.page, "zoom": args.zoom, "taille": [gris.shape[1], gris.shape[0]],
                                                     "cadres": cadres}), encoding="utf-8")
    print(f"{len(cadres)} cadre(s) : {sortie / (base + '.png')}")
    for k, c in enumerate(cadres, start=1):
        print(k, c)


if __name__ == "__main__":
    main()

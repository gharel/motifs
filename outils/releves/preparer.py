"""Préparation d'un relevé : rendu de la page, découpe, masques, binarisation, nettoyage.

Utilisé par rejouer.py ; peut aussi servir seul pour essayer un cadre :
    python -I outils/releves/preparer.py <pdf> <page> <zoom> <x0,y0,x1,y1> <sortie.png> [seuil] [taille_mini]
"""
from pathlib import Path
import sys

import fitz  # PyMuPDF
import numpy as np
from PIL import Image
from scipy import ndimage

MARGE = 4  # px blancs autour du motif nettoyé


def rendre_page(pdf, page, zoom, cache=None):
    """Rend une page du PDF en niveaux de gris (tableau uint8). Met le rendu en cache si demandé."""
    if cache is not None:
        fichier = Path(cache) / f"{Path(pdf).stem}-p{page}-z{zoom:g}.png"
        if fichier.exists():
            return np.array(Image.open(fichier).convert("L"))
    doc = fitz.open(pdf)
    pix = doc[page].get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY)
    gris = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width).copy()
    if cache is not None:
        fichier.parent.mkdir(parents=True, exist_ok=True)
        Image.fromarray(gris).save(fichier)
    return gris


def decouper(gris, cadre, masques=(), rotation=0):
    """Découpe le cadre (x0, y0, x1, y1), blanchit les masques (coordonnées dans la découpe, avant rotation)
    puis tourne la découpe de `rotation` degrés dans le sens horaire (planches imprimées à l'italienne)."""
    x0, y0, x1, y1 = cadre
    decoupe = gris[y0:y1, x0:x1].copy()
    for mx0, my0, mx1, my1 in masques:
        decoupe[my0:my1, mx0:mx1] = 255
    if rotation % 360:
        decoupe = np.ascontiguousarray(np.rot90(decoupe, -(rotation // 90)))
    return decoupe


def silhouette(decoupe, seuil, reglages):
    """Objet photographié sur fond clair : renvoie sa silhouette pleine (True = objet). Lissage gaussien
    (`flou`, en pixels), binarisation, puis bouchage des trous intérieurs de moins de `trouMaxi` pixels
    (reflets sur le bois) ; les trous plus grands (jours à travers l'objet) restent ouverts."""
    lisse = ndimage.gaussian_filter(decoupe.astype(float), reglages.get("flou", 2))
    noir = lisse < seuil
    trous = ndimage.binary_fill_holes(noir) & ~noir
    etiquettes, n = ndimage.label(trous)
    if n:
        tailles = ndimage.sum(trous, etiquettes, range(1, n + 1))
        petits = np.zeros(n + 1, bool)
        petits[1:] = tailles < reglages.get("trouMaxi", 0)
        noir |= petits[etiquettes]
    return noir


def selectionner(decoupe, seuil=140, taille_mini=350, sans_bord=False, reglages_silhouette=None):
    """Binarise (noir = valeur < seuil, ou silhouette pleine d'un objet photographié si `reglages_silhouette`)
    et renvoie (noir, gardé) : gardé exclut les composantes de moins de taille_mini pixels (lettres de renvoi,
    poussières) et, si demandé, celles qui touchent le bord."""
    noir = silhouette(decoupe, seuil, reglages_silhouette) if reglages_silhouette else decoupe < seuil
    etiquettes, n = ndimage.label(noir, structure=np.ones((3, 3)))
    if n == 0:
        raise ValueError("découpe vide après binarisation")
    tailles = ndimage.sum(noir, etiquettes, range(1, n + 1))
    garder = np.zeros(n + 1, bool)
    garder[1:] = tailles >= taille_mini
    if sans_bord:
        bord = np.unique(np.concatenate([etiquettes[0], etiquettes[-1], etiquettes[:, 0], etiquettes[:, -1]]))
        garder[bord] = False
    garder[0] = False
    return noir, garder[etiquettes]


def nettoyer(decoupe, seuil=140, taille_mini=350, sans_bord=False, reglages_silhouette=None):
    """Renvoie le motif binaire (True = noir) recadré sur ce qui est gardé, avec une marge blanche."""
    _, motif = selectionner(decoupe, seuil, taille_mini, sans_bord, reglages_silhouette)
    ys, xs = np.nonzero(motif)
    if len(ys) == 0:
        raise ValueError("rien ne reste après nettoyage")
    motif = motif[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return np.pad(motif, MARGE, constant_values=False)


def photo_detouree(decoupe, garde, sortie, taille_max=720):
    """Photographie de la source détourée par la silhouette (spec 020) : même cadre que le tracé (boîte de ce
    qui est gardé + MARGE), fond transparent, niveaux étirés sur l'objet, WebP de `taille_max` px au plus.
    Renvoie (largeur, hauteur) de l'image écrite."""
    ys, xs = np.nonzero(garde)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    gris = np.pad(decoupe[y0:y1, x0:x1].astype(float), MARGE, constant_values=255)
    masque = np.pad(garde[y0:y1, x0:x1], MARGE, constant_values=False)
    masque = ndimage.binary_dilation(masque, iterations=1)
    bas, haut = np.percentile(gris[masque], [1, 99])
    if haut > bas:
        gris = np.clip((gris - bas) * 255 / (haut - bas), 0, 255)
    alpha = np.clip(ndimage.gaussian_filter(masque.astype(float), 0.8) * 255, 0, 255)
    img = Image.fromarray(np.dstack([gris, gris, gris, alpha]).astype("uint8"), "RGBA")
    k = taille_max / max(img.size)
    if k < 1:
        img = img.resize((round(img.width * k), round(img.height * k)), Image.LANCZOS)
    Path(sortie).parent.mkdir(parents=True, exist_ok=True)
    img.save(sortie, "WEBP", quality=80, method=6)
    return img.size


def enregistrer(motif, sortie):
    """Enregistre le motif binaire en PNG RGBA (noir sur blanc), lu par vectoriser.mjs."""
    img = Image.fromarray(np.where(motif, 0, 255).astype("uint8")).convert("RGBA")
    img.save(sortie)


def preparer(pdf, releve, cache=None):
    """Renvoie (découpe en gris, motif binaire) pour un relevé de aires/<aire>.json."""
    gris = rendre_page(pdf, releve["pagePdf"], releve["zoom"], cache)
    if releve.get("inverse"):  # planche imprimée en blanc sur noir (Haddon 1894, planche I)
        gris = 255 - gris
    decoupe = decouper(gris, releve["cadre"], releve.get("masques", []), releve.get("rotation", 0))
    motif = nettoyer(decoupe, releve.get("seuil", 140), releve.get("tailleMini", 350), releve.get("sansBord", False),
                     releve.get("silhouette"))
    return decoupe, motif


if __name__ == "__main__":
    pdf, page, zoom, cadre, sortie = sys.argv[1:6]
    seuil = int(sys.argv[6]) if len(sys.argv) > 6 else 140
    mini = int(sys.argv[7]) if len(sys.argv) > 7 else 350
    rel = {"pagePdf": int(page), "zoom": float(zoom), "cadre": [int(v) for v in cadre.split(",")],
           "seuil": seuil, "tailleMini": mini}
    _, m = preparer(pdf, rel)
    enregistrer(m, sortie)
    print(sortie, m.shape[1], m.shape[0])

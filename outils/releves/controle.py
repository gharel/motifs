"""Planches de contrôle : pour chaque planche de l'ouvrage, la découpe et le tracé côte à côte.

Le tracé est re-rastérisé depuis le chemin SVG final (règle pair-impair), pas depuis le PNG nettoyé :
on contrôle donc bien ce qui entre dans le corpus.
"""
import re

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFont

HAUTEUR_MAX = 260   # px, hauteur maximale d'une vignette
LARGEUR_MAX = 340   # px, largeur maximale d'une vignette
LARGEUR_PLANCHE = 1500


def _police(taille, gras=False):
    for nom in (("arialbd.ttf" if gras else "arial.ttf"), ("DejaVuSans-Bold.ttf" if gras else "DejaVuSans.ttf")):
        try:
            return ImageFont.truetype(nom, taille)
        except OSError:
            continue
    return ImageFont.load_default()


def _quad(p0, p1, p2, n=8):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
             (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])
            for t in (k / n for k in range(1, n + 1))]


def rasteriser(d, largeur, hauteur, echelle=1.0):
    """Rastérise un chemin SVG (commandes M, L, Q, Z absolues) en pair-impair. Renvoie une image L (noir = motif)."""
    w, h = max(1, round(largeur * echelle)), max(1, round(hauteur * echelle))
    acc = Image.new("1", (w, h), 0)
    jetons = re.findall(r"[MLQZ]|-?\d+(?:\.\d+)?", d)
    i, poly, cour = 0, [], (0, 0)

    def fermer():
        nonlocal acc
        if len(poly) >= 3:
            m = Image.new("1", (w, h), 0)
            ImageDraw.Draw(m).polygon([(x * echelle, y * echelle) for x, y in poly], fill=1)
            acc = ImageChops.logical_xor(acc, m)

    while i < len(jetons):
        c = jetons[i]
        if c == "M":
            fermer()
            cour = (float(jetons[i + 1]), float(jetons[i + 2])); poly = [cour]; i += 3
        elif c == "L":
            cour = (float(jetons[i + 1]), float(jetons[i + 2])); poly.append(cour); i += 3
        elif c == "Q":
            ctrl = (float(jetons[i + 1]), float(jetons[i + 2])); fin = (float(jetons[i + 3]), float(jetons[i + 4]))
            poly.extend(_quad(cour, ctrl, fin)); cour = fin; i += 5
        elif c == "Z":
            fermer(); poly = []; i += 1
        else:
            raise ValueError(f"commande SVG inattendue : {c}")
    fermer()
    return Image.eval(acc.convert("L"), lambda v: 0 if v else 255)


def _vignette(img, hauteur_max=HAUTEUR_MAX, largeur_max=LARGEUR_MAX):
    e = min(hauteur_max / img.height, largeur_max / img.width, 1.0)
    return img.resize((max(1, round(img.width * e)), max(1, round(img.height * e))), Image.LANCZOS)


def planche(titre, elements, sortie, hauteur_max=HAUTEUR_MAX, largeur_max=LARGEUR_MAX):
    """elements : liste de (légende, découpe en gris (ndarray), retiré (ndarray booléen), d, largeur, hauteur).
    Dans la découpe, ce que le nettoyage a retiré (lettres, poussières, voisins) apparaît en rouge."""
    f, fg = _police(17), _police(24, gras=True)
    cases = []
    for legende, decoupe, retire, d, lw, lh in elements:
        rgb = np.stack([decoupe] * 3, axis=-1)
        rgb[retire] = (220, 30, 30)
        a = _vignette(Image.fromarray(rgb), hauteur_max, largeur_max)
        e = min(hauteur_max / lh, largeur_max / lw, 1.0)
        # rastérisé plus grand puis réduit avec lissage : un trait fin ne se casse pas en pointillés
        b = rasteriser(d, lw, lh, min(1.0, 4 * e))
        b = b.resize((max(1, round(lw * e)), max(1, round(lh * e))), Image.LANCZOS).convert("RGB")
        cases.append((legende, a, b))
    # placement en lignes
    largeur_planche = max(LARGEUR_PLANCHE, 2 * largeur_max + 100)
    marge, ecart, haut_leg = 24, 28, 26
    lignes, ligne, x = [], [], marge
    mesure = ImageDraw.Draw(Image.new("RGB", (1, 1)))
    def largeur_case(c):
        return max(c[1].width + 12 + c[2].width, round(mesure.textlength(c[0], font=f)))
    for c in cases:
        larg = largeur_case(c)
        if ligne and x + larg > largeur_planche - marge:
            lignes.append(ligne); ligne, x = [], marge
        ligne.append(c); x += larg + ecart
    if ligne:
        lignes.append(ligne)
    hauteurs = [max(max(c[1].height, c[2].height) for c in l) + haut_leg + ecart for l in lignes]
    img = Image.new("RGB", (largeur_planche, 70 + sum(hauteurs)), (255, 255, 255))
    dr = ImageDraw.Draw(img)
    dr.text((marge, 20), titre, font=fg, fill=(0, 0, 0))
    y = 70
    for l, hl in zip(lignes, hauteurs):
        x = marge
        for legende, a, b in l:
            dr.text((x, y), legende, font=f, fill=(0, 0, 0))
            img.paste(a, (x, y + haut_leg))
            dr.rectangle((x - 1, y + haut_leg - 1, x + a.width, y + haut_leg + a.height), outline=(170, 170, 170))
            xb = x + a.width + 12
            img.paste(b, (xb, y + haut_leg))
            dr.rectangle((xb - 1, y + haut_leg - 1, xb + b.width, y + haut_leg + b.height), outline=(170, 170, 170))
            x += largeur_case((legende, a, b)) + ecart
        y += hl
    img.quantize(palette=_palette(), dither=Image.Dither.NONE).save(sortie, optimize=True)


def _palette():
    """Palette fixe : 12 gris et 4 rouges (les retraits restent rouges même fins et réduits)."""
    couleurs = [(round(255 * k / 11),) * 3 for k in range(12)]
    couleurs += [(220, 30, 30), (230, 90, 90), (240, 150, 150), (248, 205, 205)]
    pal = Image.new("P", (1, 1))
    pal.putpalette([v for c in couleurs for v in c] + [0] * (768 - 3 * len(couleurs)))
    return pal

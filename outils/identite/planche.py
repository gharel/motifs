"""Planche des 10 propositions d'icône et de logo de Motifs (socle shadcn, clair et sombre).

Usage : python -I outils/identite/planche.py  →  docs/identite/propositions.html
Chaque icône suit le socle : tuile 64 × 64 de rayon 14 dans la couleur de marque, dessin plein
d'une seule couleur (blanc en clair, presque noir sur la tuile claire en sombre), découpes dans la
couleur de la tuile.
"""

import math
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
SORTIE = RACINE / "docs" / "identite" / "propositions.html"

D = "var(--d)"  # dessin
T = "var(--t)"  # tuile (pour les découpes)


def spirale() -> str:
    """Spirale d'Archimède partant du centre, en polyligne lissée."""
    pts = []
    tours = 2.6
    n = 160
    for i in range(n + 1):
        th = i / n * tours * 2 * math.pi
        r = 3 + 6.6 * th / (2 * math.pi)
        pts.append((32 + r * math.cos(th + math.pi), 32 + r * math.sin(th + math.pi)))
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    dx, dy = 32 - (min(xs) + max(xs)) / 2, 32 - (min(ys) + max(ys)) / 2
    return "M" + " L".join(f"{x + dx:.2f} {y + dy:.2f}" for x, y in pts)


def triangles(xs, base, sommet, demi):
    return "".join(f"M{x - demi} {base}L{x} {sommet}L{x + demi} {base}Z" for x in xs)


ICONES = [
    (
        "Frise",
        "L’icône actuelle : une frise de dents entre deux filets, ce que l’appli compose.",
        f'<path d="M10 19H54M10 45H54" stroke="{D}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="{triangles([18, 32, 46], 40, 26, 6)}" fill="{D}"/>',
    ),
    (
        "M en dents",
        "L’initiale tracée d’un seul trait en zigzag, posée sur une ligne de points comme un filet pointillé.",
        f'<path d="M14 44V20L32 37L50 20V44" fill="none" stroke="{D}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
        + "".join(f'<circle cx="{x}" cy="53" r="2.4" fill="{D}"/>' for x in (16, 24, 32, 40, 48)),
    ),
    (
        "Bol tourné",
        "Un bol vu de face, ceint d’une frise qui suit sa courbure : l’enroulement sur une pièce ronde.",
        f'<path d="M12 20A20 5 0 0 1 52 20C52 34 44 44 40 47V51H24V47C20 44 12 34 12 20Z" fill="{D}"/>'
        f'<path d="M12 20A20 5 0 0 0 52 20" fill="none" stroke="{T}" stroke-width="2.2"/>'
        f'<path d="M13.5 28Q32 34 50.5 28M16.5 37Q32 42.5 47.5 37" fill="none" stroke="{T}" stroke-width="2.2"/>'
        f'<path d="M19 37.6L22 31.6L25 37.6ZM28 38.5L32 32.5L36 38.5ZM39 37.6L42 31.6L45 37.6Z" fill="{T}"/>',
    ),
    (
        "Gouge",
        "L’outil du sculpteur, lame creuse en avant, et le copeau qu’il lève.",
        f'<g transform="rotate(45 32 32)"><path d="M32 3C38.5 3 39.5 8 38.5 14L36.5 24H27.5L25.5 14C24.5 8 25.5 3 32 3Z" fill="{D}"/>'
        f'<rect x="27" y="24.5" width="10" height="4" rx="1.5" fill="{D}"/><path d="M28 28.5H36V47A4 4 0 0 1 28 47Z" fill="{D}"/>'
        f'<path d="M32 31V46" stroke="{T}" stroke-width="2.4" stroke-linecap="round"/></g>'
        f'<path d="M38 53C46 55 53 49 50 43C48 39 42 41 44 45" fill="none" stroke="{D}" stroke-width="3.6" stroke-linecap="round"/>',
    ),
    (
        "Quatre aires",
        "Quatre signes géométriques, chacun dans sa case : les aires restent séparées, jamais mélangées.",
        f'<path d="M13 30L21 13L29 30Z" fill="{D}"/>'
        f'<circle cx="43" cy="21.5" r="8.5" fill="{D}"/><circle cx="43" cy="21.5" r="4.4" fill="{T}"/><circle cx="43" cy="21.5" r="1.7" fill="{D}"/>'
        f'<path d="M13 40L17 35.5L21 40L25 35.5L29 40M13 48.5L17 44L21 48.5L25 44L29 48.5" fill="none" stroke="{D}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'
        f'<path d="M43 33.5L51.5 42L43 50.5L34.5 42Z" fill="{D}"/><path d="M43 38L47 42L43 46L39 42Z" fill="{T}"/>',
    ),
    (
        "Gabarit",
        "Une feuille à coin plié portant la frise à l’échelle : le gabarit qu’on imprime et qu’on reporte.",
        f'<path d="M15 9H40L49 18V55H15Z" fill="{D}"/><path d="M40 9V18H49" fill="{T}"/><path d="M40 9L49 18H40Z" fill="{T}" opacity="0"/>'
        f'<path d="M19 27H45M19 45H45" stroke="{T}" stroke-width="2.6" stroke-linecap="round"/>'
        f'<path d="{triangles([23.5, 32, 40.5], 41, 31, 4)}" fill="{T}"/>',
    ),
    (
        "Copeau",
        "Un copeau qui s’enroule au-dessus de la planche : le geste de la taille.",
        f'<path d="M10 52H54" stroke="{D}" stroke-width="4" stroke-linecap="round"/>'
        f'<path d="M14 44C24 44 40 46 46 36C51 28 45 18 36 20C28 22 28 32 35 33C40 34 41 28 38 27" fill="none" stroke="{D}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
    ),
    (
        "Rondelle",
        "La tranche d’un tronc, cernes visibles, traversée par une frise taillée.",
        f'<path d="M12.2 25A21 21 0 0 1 51.8 25ZM51.8 39A21 21 0 0 1 12.2 39Z" fill="{D}"/>'
        f'<path d="M19.88 25A14 14 0 0 1 44.12 25M44.12 39A14 14 0 0 1 19.88 39" fill="none" stroke="{T}" stroke-width="2.2"/>'
        f'<path d="{triangles([18.5, 27.5, 36.5, 45.5], 37, 27, 4)}" fill="{D}"/>',
    ),
    (
        "Panneau taillé",
        "Un panneau de bois creusé de trois sillons en zigzag : la taille elle-même.",
        f'<clipPath id="panneau"><rect x="11" y="11" width="42" height="42" rx="7"/></clipPath>'
        f'<rect x="11" y="11" width="42" height="42" rx="7" fill="{D}"/>'
        f'<g clip-path="url(#panneau)" fill="none" stroke="{T}" stroke-width="3.6" stroke-linejoin="miter">'
        f'<path d="M7 24.5L12.25 20.9L17.50 24.5L22.75 20.9L28.00 24.5L33.25 20.9L38.50 24.5L43.75 20.9L49.00 24.5L54.25 20.9L59.50 24.5"/><path d="M7 35.5L12.25 31.9L17.50 35.5L22.75 31.9L28.00 35.5L33.25 31.9L38.50 35.5L43.75 31.9L49.00 35.5L54.25 31.9L59.50 35.5"/><path d="M7 46.5L12.25 42.9L17.50 46.5L22.75 42.9L28.00 46.5L33.25 42.9L38.50 46.5L43.75 42.9L49.00 46.5L54.25 42.9L59.50 46.5"/></g>',
    ),
    (
        "Spirale",
        "Une spirale qui s’enroule depuis le centre, comme la frise autour de la pièce.",
        f'<path d="{spirale()}" fill="none" stroke="{D}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    ),
]


def icone(dessin: str, taille: int, etiquette: str = "") -> str:
    attr = f'role="img" aria-label="{etiquette}"' if etiquette else 'aria-hidden="true"'
    return f'<svg class="ico" width="{taille}" height="{taille}" viewBox="0 0 64 64" {attr}><rect width="64" height="64" rx="14" fill="{T}"/>{dessin}</svg>'


def carte(i: int, nom: str, idee: str, dessin: str) -> str:
    def logo(theme: str) -> str:
        return (
            f'<div class="logo {theme}">{icone(dessin, 44)}<div><div class="mot">Motifs</div>'
            f'<div class="base">Motifs du Pacifique · sculpture sur bois</div></div></div>'
        )

    def barre(theme: str) -> str:
        return f'<div class="barre {theme}">{icone(dessin, 28)}<span>Motifs</span></div>'

    return f"""
    <article class="ui-card proposition">
      <div class="tete"><span class="numero">{i}</span><h2>{nom}</h2></div>
      <div class="grandes">
        <div class="clair fond">{icone(dessin, 104, f"Icône {i}, {nom}, thème clair")}</div>
        <div class="sombre fond">{icone(dessin, 104, f"Icône {i}, {nom}, thème sombre")}</div>
        <div class="tailles clair">{icone(dessin, 48)}{icone(dessin, 32)}{icone(dessin, 16)}</div>
      </div>
      {logo("clair")}
      {logo("sombre")}
      <div class="barres">{barre("clair")}{barre("sombre")}</div>
      <p class="ui-note">{idee}</p>
    </article>"""


def apercu() -> str:
    return "".join(
        f'<figure>{icone(d, 96, f"Icône {i + 1}, {n}")}<figcaption><strong>{i + 1}</strong> {n}</figcaption></figure>'
        for i, (n, _, d) in enumerate(ICONES)
    )


HTML = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Motifs : 10 propositions d’icône et de logo</title>
<link rel="stylesheet" href="../../node_modules/@fontsource-variable/inter/index.css">
<link rel="stylesheet" href="../../src/styles/socle-shadcn.css">
<style>
  :root {{ --marque: oklch(0.5 0.06 55); --marque-sombre: oklch(0.8 0.06 55); }}
  body {{ margin: 0; font-family: "Inter Variable", system-ui, sans-serif; background: var(--background); color: var(--foreground); }}
  main {{ max-width: 1180px; margin: 0 auto; padding: 32px 20px 48px; }}
  h1 {{ margin: 0; font-size: 28px; font-weight: 600; letter-spacing: -0.02em; }}
  .chapeau {{ margin: 8px 0 0; max-width: 70ch; color: var(--muted-foreground); line-height: 1.55; }}
  .clair {{ --t: var(--marque); --d: #fff; }}
  .sombre {{ --t: var(--marque-sombre); --d: oklch(0.205 0 0); }}
  .ico {{ display: block; flex: none; }}
  .apercu {{ display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 20px 16px; margin: 24px 0 32px; padding: 20px; border: 1px solid var(--border); border-radius: var(--radius-xl); }}
  .apercu figure {{ margin: 0; display: grid; justify-items: center; gap: 8px; }}
  .apercu figcaption {{ font-size: 13px; text-align: center; }}
  .grille {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }}
  .proposition {{ display: grid; gap: 12px; padding: 20px; }}
  .tete {{ display: flex; align-items: center; gap: 10px; }}
  .tete h2 {{ margin: 0; font-size: 18px; font-weight: 600; }}
  .numero {{ display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--muted); font-weight: 600; font-size: 14px; }}
  .grandes {{ display: grid; grid-template-columns: auto auto 1fr; gap: 12px; align-items: center; }}
  .fond {{ padding: 12px; border-radius: 12px; }}
  .fond.clair {{ background: oklch(0.97 0 0); }}
  .fond.sombre {{ background: oklch(0.145 0 0); }}
  .tailles {{ display: flex; align-items: end; gap: 12px; justify-content: center; }}
  .logo {{ display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 12px; border: 1px solid var(--border); }}
  .logo.clair {{ background: #fff; color: oklch(0.145 0 0); }}
  .logo.sombre {{ background: oklch(0.145 0 0); color: oklch(0.985 0 0); border-color: oklch(1 0 0 / 10%); }}
  .mot {{ font-size: 28px; font-weight: 600; letter-spacing: -0.03em; line-height: 1; }}
  .base {{ margin-top: 4px; font-size: 12px; opacity: 0.65; }}
  .barres {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }}
  .barre {{ display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 12px; border-radius: 10px; font-size: 16px; font-weight: 600; border: 1px solid var(--border); }}
  .barre.clair {{ background: #fff; color: oklch(0.145 0 0); }}
  .barre.sombre {{ background: oklch(0.205 0 0); color: oklch(0.985 0 0); border-color: oklch(1 0 0 / 10%); }}
  .proposition .ui-note {{ margin: 0; }}
  @media (max-width: 820px) {{ .grille {{ grid-template-columns: 1fr; }} }}
  @media (max-width: 560px) {{ .apercu {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }} }}
</style>
</head>
<body>
<main>
  <h1>Motifs : 10 propositions d’icône et de logo</h1>
  <p class="chapeau">Règles du socle shadcn des applis perso : tuile de la couleur de marque (bois de fer) au rayon 14 sur 64, dessin plein d’une seule couleur, découpes dans la couleur de la tuile ; logo = icône et nom en Inter 600. Aucune proposition ne reproduit un motif du corpus : les signes restent géométriques et communs, pour n’emprunter à aucune culture en particulier.</p>
  <section class="apercu clair" aria-label="Les dix icônes côte à côte">{apercu()}</section>
  <section class="grille">{"".join(carte(i + 1, n, idee, d) for i, (n, idee, d) in enumerate(ICONES))}</section>
</main>
</body>
</html>
"""

SORTIE.parent.mkdir(parents=True, exist_ok=True)
SORTIE.write_text(HTML, encoding="utf-8", newline="\n")
print(SORTIE)

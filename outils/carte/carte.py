"""Carte des aires (spec 021) : écrit src/vues/carte-aires.ts depuis les contours Natural Earth 1:10 m (domaine public).

    python -I outils/carte/carte.py

Projection équirectangulaire du Pacifique (159,5° E à 105° O, 25,5° N à 50,5° S) sur 320 unités de large. Chaque île
est grossie autour de son centre (sauf la Nouvelle-Zélande, assez grande), simplifiée (Douglas-Peucker), ou réduite à un
point si elle reste trop petite. Chaque aire a une zone ovale orientée selon son archipel (axes principaux) et une
étiquette placée à la main (ETIQUETTES). Les données Natural Earth sont téléchargées dans outils/carte/ne/ (non
versionné)."""
import json, math, urllib.request
from pathlib import Path

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent.parent
NE = ICI / "ne"
SORTIE = RACINE / "src" / "vues" / "carte-aires.ts"
DEPOT_NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
FICHIERS = ("ne_10m_land.geojson", "ne_10m_minor_islands.geojson")

# Boîtes (longitude est de 0 à 360, latitude). Vanuatu et Nouvelle-Calédonie se partagent au sud de 19,9° S.
BOITES = {
    "vanuatu": (166.0, 170.6, -20.4, -13.0),
    "nouvelle-caledonie": (163.0, 168.4, -23.0, -19.5),
    "nouvelle-zelande": (166.0, 179.0, -47.6, -34.0),
    "fidji": (176.8, 181.9, -21.2, -15.6),
    "tonga": (184.4, 186.6, -22.5, -15.5),
    "samoa": (187.2, 191.0, -14.7, -13.2),
    "iles-cook": (196.0, 202.6, -22.1, -8.8),
    "polynesie": (206.0, 226.0, -28.0, -14.0),
    "marquises": (219.4, 221.6, -11.0, -7.7),
    "hawai": (199.5, 205.6, 18.7, 22.4),
    "rapa-nui": (250.4, 251.0, -27.3, -27.0),
}
# Étiquette de chaque aire : x, y (ligne de base) et ancrage, en unités de la carte.
ETIQUETTES = {
    "vanuatu": (6, 124, "start"), "nouvelle-caledonie": (4, 179, "start"), "nouvelle-zelande": (70, 228, "start"),
    "fidji": (54, 133, "start"), "tonga": (93, 169, "start"), "samoa": (84, 124, "start"),
    "iles-cook": (118, 109, "start"), "polynesie": (172, 199, "start"), "marquises": (214, 117, "start"),
    "hawai": (163, 22, "start"), "rapa-nui": (316, 167, "end"),
}
# Noms affichés (comme AIRES dans src/corpus.ts), pour mesurer les étiquettes.
NOMS = {"vanuatu": "Vanuatu", "nouvelle-caledonie": "Nouvelle-Calédonie", "nouvelle-zelande": "Nouvelle-Zélande",
        "fidji": "Fidji", "tonga": "Tonga", "samoa": "Samoa", "iles-cook": "Îles Cook",
        "polynesie": "Polynésie française", "marquises": "Marquises", "hawai": "Hawaï", "rapa-nui": "Rapa Nui"}
CHASSE = 7.0  # largeur moyenne d'une lettre à 12 unités (Inter 500), pour la boîte des étiquettes
OUEST, EST, NORD, SUD = 159.5, 255.0, 25.5, -50.5
K = 320 / (EST - OUEST)
LARGEUR, HAUTEUR = 320, round((NORD - SUD) * K)
GROSSI = 3.0
TOLERANCE = 0.25  # simplification, en unités de la carte
POINT = 2.6  # en dessous de cette taille, une île devient un point


def aire_de(lon, lat):
    for a, (o, e, s, n) in BOITES.items():
        if o <= lon <= e and s <= lat <= n:
            if a == "vanuatu" and lat < -19.9 and lon < 168.4:
                continue
            if a == "nouvelle-caledonie" and (lon >= 168.4 or lat > -19.9):
                continue
            return a
    return None


def proj(lon, lat):
    return ((lon - OUEST) * K, (NORD - lat) * K)


def dp(points, tol):
    """Douglas-Peucker sur une ligne ouverte."""
    if len(points) < 3:
        return points
    (x1, y1), (x2, y2) = points[0], points[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1e-9
    dmax, imax = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n
        if d > dmax:
            dmax, imax = d, i
    if dmax > tol:
        return dp(points[: imax + 1], tol)[:-1] + dp(points[imax:], tol)
    return [points[0], points[-1]]


def anneaux():
    NE.mkdir(exist_ok=True)
    for f in FICHIERS:
        if not (NE / f).exists():
            urllib.request.urlretrieve(DEPOT_NE + f, NE / f)
        for feat in json.load(open(NE / f, encoding="utf-8"))["features"]:
            g = feat["geometry"]
            for p in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
                yield [((lon + 360) % 360, lat) for lon, lat in p[0]]


def iles(anneaux_aire, grossi):
    chemins, ronds, tous = [], [], []
    for ring in anneaux_aire:
        pts = [proj(*p) for p in ring]
        cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        pts = [(cx + (x - cx) * grossi, cy + (y - cy) * grossi) for x, y in pts]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        if max(max(xs) - min(xs), max(ys) - min(ys)) >= POINT:
            loin = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
            s = dp(pts[: loin + 1], TOLERANCE)[:-1] + dp(pts[loin:] + [pts[0]], TOLERANCE)[:-1]
            if len(s) >= 3:
                chemins.append("M" + " ".join(f"{x:.1f} {y:.1f}" for x, y in s) + "Z")
                tous += s
                continue
        if all(math.hypot(cx - x, cy - y) > 2.4 for x, y in ronds):
            ronds.append((cx, cy))
    return chemins, ronds, tous + ronds


def ovale(pts, marge=5.0, mini=11.0):
    """Ellipse qui couvre les points, orientée selon leurs axes principaux."""
    cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
    sxx = sum((p[0] - cx) ** 2 for p in pts) / len(pts)
    syy = sum((p[1] - cy) ** 2 for p in pts) / len(pts)
    sxy = sum((p[0] - cx) * (p[1] - cy) for p in pts) / len(pts)
    ang = 0.5 * math.atan2(2 * sxy, sxx - syy) if len(pts) > 2 else 0.0
    ca, sa = math.cos(ang), math.sin(ang)
    us = [(p[0] - cx) * ca + (p[1] - cy) * sa for p in pts]
    vs = [-(p[0] - cx) * sa + (p[1] - cy) * ca for p in pts]
    du, dv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
    cx, cy = cx + du * ca - dv * sa, cy + du * sa + dv * ca
    rx = max((max(us) - min(us)) / 2 + marge, mini)
    ry = max((max(vs) - min(vs)) / 2 + marge, mini)
    deg = math.degrees(ang)
    if abs(abs(deg) - 90) <= 4:
        rx, ry, deg = ry, rx, 0.0
    rot = f' transform="rotate({deg:.0f} {cx:.1f} {cy:.1f})"' if abs(deg) > 4 else ""
    t = math.radians(deg)
    hx = math.sqrt((rx * math.cos(t)) ** 2 + (ry * math.sin(t)) ** 2)
    hy = math.sqrt((rx * math.sin(t)) ** 2 + (ry * math.cos(t)) ** 2)
    boite = (cx - hx, cy - hy, cx + hx, cy + hy)
    return f'<ellipse class="zone" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}"{rot}/>', boite


par_aire = {a: [] for a in BOITES}
for ring in anneaux():
    a = aire_de(sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    if a:
        par_aire[a].append(ring)

zones = {}
for a, rings in par_aire.items():
    chemins, ronds, pts = iles(rings, 1.0 if a == "nouvelle-zelande" else GROSSI)
    x, y, ancre = ETIQUETTES[a]
    forme, (bx0, by0, bx1, by1) = ovale(pts)
    l = CHASSE * len(NOMS[a])
    ex0, ex1 = (x, x + l) if ancre == "start" else (x - l, x)
    zones[a] = {
        "ovale": forme,
        "boite": [round(min(bx0, ex0), 1), round(min(by0, y - 11), 1), round(max(bx1, ex1), 1), round(max(by1, y + 3), 1)],
        "iles": "".join(f'<path class="ile" d="{c}"/>' for c in chemins)
        + "".join(f'<circle class="ile" cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="1.3"/>' for p in ronds),
        "etiquette": [x, y, ancre],
    }

ts = [
    "// Carte des aires (spec 021) : généré par outils/carte/carte.py depuis Natural Earth 1:10 m (domaine public).",
    "// Ne pas modifier à la main : relancer le script.",
    "",
    f"export const CARTE_LARGEUR = {LARGEUR};",
    f"export const CARTE_HAUTEUR = {HAUTEUR};",
    "",
    "/** Par aire : zone ovale, boîte englobante [x0, y0, x1, y1] (zone et étiquette), îles (chemins et points), étiquette [x, y, ancrage]. */",
    'export const ZONES: Record<string, { ovale: string; boite: [number, number, number, number]; iles: string; etiquette: [number, number, "start" | "end"] }> = '
    + json.dumps(zones, ensure_ascii=False, indent=2) + ";",
    "",
]
SORTIE.write_text("\n".join(ts), encoding="utf-8", newline="\n")
print(f"{SORTIE.relative_to(RACINE)} : {LARGEUR} × {HAUTEUR}, {sum(len(z['iles']) for z in zones.values())} caractères d’îles")

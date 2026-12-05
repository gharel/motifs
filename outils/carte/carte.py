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
    # Spec 023 : Polynésie occidentale, Mélanésie, Micronésie.
    "wallis-futuna": (181.5, 184.0, -14.5, -13.0),
    "tuvalu": (176.0, 179.9, -10.9, -5.5),
    "tokelau": (187.6, 189.0, -9.5, -8.4),
    "niue": (189.9, 190.4, -19.3, -18.8),
    "rotuma": (176.8, 177.3, -12.7, -12.3),
    "salomon": (155.5, 169.0, -12.6, -4.8),
    "papouasie-nouvelle-guinee": (140.8, 160.0, -12.0, -0.7),
    "detroit-de-torres": (141.8, 144.4, -10.8, -9.15),
    "palaos": (131.0, 134.9, 2.8, 8.4),
    "carolines": (137.0, 163.3, 0.8, 10.3),
    "mariannes": (144.5, 146.2, 13.1, 20.7),
    "iles-marshall": (160.6, 172.3, 4.4, 14.8),
    "kiribati": (169.4, 177.2, -3.0, 3.5),
    "nauru": (166.8, 167.05, -0.65, -0.4),
}
# Seules les aires qui ont des motifs sont dessinées (Wallis-et-Futuna, Mariannes et Nauru n’en ont pas encore).
BOITES = {a: b for a, b in BOITES.items() if (RACINE / "src" / "donnees" / f"{a}.json").exists()}
# Étiquette de chaque aire : côté de sa zone (d droite, g gauche, h dessus, b dessous) avec un décalage (dx, dy) en
# unités de la carte, ou ("p", longitude, latitude, ancrage) : posée en mer et reliée à sa zone par un trait.
# Les aires absentes de cette table ont leur nom à droite. Les noms longs passent sur deux lignes (COUPURES).
ETIQUETTES = {
    "vanuatu": ("p", 161.5, -18.0, "end"), "nouvelle-caledonie": ("p", 160.0, -24.5, "end"), "nouvelle-zelande": ("d", 0, 0),
    "fidji": ("p", 176.0, -24.0, "middle"), "tonga": ("p", 186.0, -25.0, "start"), "samoa": ("p", 193.0, -12.0, "start"),
    "iles-cook": ("p", 201.5, -4.5, "start"), "polynesie": ("b", 0, 0), "marquises": ("d", 0, 0),
    "hawai": ("d", 0, 0), "rapa-nui": ("h", 0, 0),
    "wallis-futuna": ("p", 181.5, -1.5, "start"), "tuvalu": ("p", 172.0, -5.0, "end"), "tokelau": ("h", 0, 0),
    "niue": ("p", 194.0, -19.5, "start"), "rotuma": ("p", 173.5, -8.0, "end"),
    "salomon": ("p", 157.0, -15.0, "end"), "papouasie-nouvelle-guinee": ("p", 140.3, -4.0, "end"),
    "detroit-de-torres": ("p", 140.0, -12.5, "end"), "palaos": ("g", 0, 0), "carolines": ("p", 150.5, 12.5, "start"),
    "mariannes": ("d", 0, 0), "iles-marshall": ("d", 0, 0), "kiribati": ("p", 179.5, 5.0, "start"), "nauru": ("p", 163.0, 1.5, "end"),
}
COUPURES = {"papouasie-nouvelle-guinee": "Papouasie-|Nouvelle-Guinée", "detroit-de-torres": "Détroit|de Torres",
            "nouvelle-caledonie": "Nouvelle-|Calédonie", "polynesie": "Polynésie|française", "wallis-futuna": "Wallis-|et-Futuna"}
# Noms affichés (comme AIRES dans src/corpus.ts), pour mesurer les étiquettes.
NOMS = {"vanuatu": "Vanuatu", "nouvelle-caledonie": "Nouvelle-Calédonie", "nouvelle-zelande": "Nouvelle-Zélande",
        "fidji": "Fidji", "tonga": "Tonga", "samoa": "Samoa", "iles-cook": "Îles Cook",
        "polynesie": "Polynésie française", "marquises": "Marquises", "hawai": "Hawaï", "rapa-nui": "Rapa Nui",
        "wallis-futuna": "Wallis-et-Futuna", "tuvalu": "Tuvalu", "tokelau": "Tokelau", "niue": "Niue", "rotuma": "Rotuma",
        "salomon": "Îles Salomon", "papouasie-nouvelle-guinee": "Papouasie-Nouvelle-Guinée", "detroit-de-torres": "Détroit de Torres",
        "palaos": "Palaos", "carolines": "Carolines", "mariannes": "Mariannes", "iles-marshall": "Îles Marshall",
        "kiribati": "Kiribati", "nauru": "Nauru"}
CHASSE = 7.0  # largeur moyenne d’une lettre à 12 unités (Inter 500), pour la boîte des étiquettes
INTERLIGNE = 13
# Une unité de la carte vaut à peu près un pixel à l’écran (spec 023) : la carte défile de côté sur téléphone.
OUEST, EST, NORD, SUD = 129.5, 255.0, 25.5, -50.5
LARGEUR = 760
K = LARGEUR / (EST - OUEST)
HAUTEUR = round((NORD - SUD) * K)
GROSSI = 2.5
GRANDE = 3.0  # degrés : une île plus grande (Nouvelle-Guinée, Nouvelle-Bretagne, Nouvelle-Zélande) n’est pas grossie
TOLERANCE = 0.45  # simplification, en unités de la carte
POINT = 4.0  # en dessous de cette taille, une île devient un point
RAYON_POINT = 2.0


def aire_de(lon, lat):
    for a, (o, e, s, n) in BOITES.items():
        if o <= lon <= e and s <= lat <= n:
            if a == "vanuatu" and lat < -19.9 and lon < 168.4:
                continue
            if a == "nouvelle-caledonie" and (lon >= 168.4 or lat > -19.9):
                continue
            # Bougainville et Buka (Papouasie-Nouvelle-Guinée) contre les Salomon ; Torres avant la Nouvelle-Guinée.
            if a == "salomon" and lon < 156.0 and lat > -7.0:
                continue
            if a == "papouasie-nouvelle-guinee" and BOITES["detroit-de-torres"][0] <= lon <= BOITES["detroit-de-torres"][1] and lat < -9.15:
                continue
            if a == "carolines" and BOITES["palaos"][0] <= lon <= BOITES["palaos"][1]:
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


FRONTIERE_NG = 141.0  # méridien de la frontière Papouasie-Nouvelle-Guinée / Indonésie


def couper_est(ring, x0):
    """Sutherland-Hodgman : la partie d'un anneau à l'est du méridien x0."""
    sortie = []
    for i, (x, y) in enumerate(ring):
        px, py = ring[i - 1]
        dedans, avant = x >= x0, px >= x0
        if dedans != avant:
            t = (x0 - px) / (x - px)
            sortie.append((x0, py + t * (y - py)))
        if dedans:
            sortie.append((x, y))
    return sortie


def anneaux():
    NE.mkdir(exist_ok=True)
    for f in FICHIERS:
        if not (NE / f).exists():
            urllib.request.urlretrieve(DEPOT_NE + f, NE / f)
        for feat in json.load(open(NE / f, encoding="utf-8"))["features"]:
            g = feat["geometry"]
            for p in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
                ring = [((lon + 360) % 360, lat) for lon, lat in p[0]]
                xs, ys = [q[0] for q in ring], [q[1] for q in ring]
                if min(xs) < FRONTIERE_NG < max(xs) and min(ys) > -11.5 and max(ys) < 0.5:
                    ring = couper_est(ring, FRONTIERE_NG)
                    if len(ring) < 3:
                        continue
                yield ring


def iles(anneaux_aire, grossi):
    chemins, ronds, tous = [], [], []
    for ring in anneaux_aire:
        lons, lats = [p[0] for p in ring], [p[1] for p in ring]
        g = 1.0 if max(max(lons) - min(lons), max(lats) - min(lats)) >= GRANDE else grossi
        pts = [proj(*p) for p in ring]
        cx, cy = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)
        pts = [(cx + (x - cx) * g, cy + (y - cy) * g) for x, y in pts]
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        if max(max(xs) - min(xs), max(ys) - min(ys)) >= POINT:
            loin = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
            s = dp(pts[: loin + 1], TOLERANCE)[:-1] + dp(pts[loin:] + [pts[0]], TOLERANCE)[:-1]
            if len(s) >= 3:
                chemins.append("M" + " ".join(f"{x:.1f} {y:.1f}" for x, y in s) + "Z")
                tous += s
                continue
        if all(math.hypot(cx - x, cy - y) > 2.2 * RAYON_POINT for x, y in ronds):
            ronds.append((cx, cy))
    return chemins, ronds, tous + ronds


def ovale(pts, marge=7.0, mini=16.0):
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
    return f'<ellipse class="zone" cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}"{rot}/>', boite, (cx, cy, rx, ry, t)


def bord(ell, vers):
    """Point du bord de l’ellipse dans la direction de `vers` depuis son centre."""
    cx, cy, rx, ry, t = ell
    dx, dy = vers[0] - cx, vers[1] - cy
    u, v = dx * math.cos(t) + dy * math.sin(t), -dx * math.sin(t) + dy * math.cos(t)
    k = 1 / math.sqrt((u / rx) ** 2 + (v / ry) ** 2) if (u or v) else 0
    return cx + dx * k, cy + dy * k


par_aire = {a: [] for a in BOITES}
for ring in anneaux():
    a = aire_de(sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    if a:
        par_aire[a].append(ring)

zones = {}
for a, rings in par_aire.items():
    chemins, ronds, pts = iles(rings, GROSSI)
    if not pts:
        raise SystemExit(f"{a} : aucune île trouvée dans sa boîte")
    forme, (bx0, by0, bx1, by1), ell = ovale(pts)
    lignes = COUPURES.get(a, NOMS[a]).split("|")
    l = CHASSE * max(len(x) for x in lignes)
    h = INTERLIGNE * (len(lignes) - 1)
    regle = ETIQUETTES.get(a, ("d", 0, 0))
    cy = (by0 + by1) / 2
    trait = None
    if regle[0] == "p":
        x, y = proj(regle[1], regle[2])
        ancre = regle[3]
    else:
        cote, dx, dy = regle
        x, y, ancre = {
            "d": (bx1 + 2, cy + 4 - h / 2, "start"),
            "g": (bx0 - 2, cy + 4 - h / 2, "end"),
            "h": ((bx0 + bx1) / 2, by0 - 3 - h, "middle"),
            "b": ((bx0 + bx1) / 2, by1 + 12, "middle"),
        }[cote]
        x, y = x + dx, y + dy
    x, y = round(x, 1), round(y, 1)
    ex0, ex1 = {"start": (x, x + l), "end": (x - l, x), "middle": (x - l / 2, x + l / 2)}[ancre]
    ey0, ey1 = y - 10, y + h + 3
    if regle[0] == "p":
        # Trait du point de l’étiquette le plus proche du centre de la zone jusqu’au bord de la zone.
        px = min(max(ell[0], ex0 - 2), ex1 + 2)
        py = min(max(ell[1], ey0 - 2), ey1 + 2)
        qx, qy = bord(ell, (px, py))
        trait = [round(px, 1), round(py, 1), round(qx, 1), round(qy, 1)]
    zones[a] = {
        "ovale": forme,
        "boite": [round(min(bx0, ex0), 1), round(min(by0, ey0), 1), round(max(bx1, ex1), 1), round(max(by1, ey1), 1)],
        "iles": "".join(f'<path class="ile" d="{c}"/>' for c in chemins)
        + "".join(f'<circle class="ile" cx="{p[0]:.1f}" cy="{p[1]:.1f}" r="{RAYON_POINT}"/>' for p in ronds),
        "etiquette": [x, y, ancre],
        "lignes": lignes,
        **({"trait": trait} if trait else {}),
    }

ts = [
    "// Carte des aires (specs 021 et 023) : généré par outils/carte/carte.py depuis Natural Earth 1:10 m (domaine public).",
    "// Ne pas modifier à la main : relancer le script.",
    "",
    f"export const CARTE_LARGEUR = {LARGEUR};",
    f"export const CARTE_HAUTEUR = {HAUTEUR};",
    "",
    "/** Par aire : zone ovale, boîte englobante [x0, y0, x1, y1] (zone et étiquette), îles (chemins et points), étiquette [x, y, ancrage], lignes du nom, trait de rappel éventuel. */",
    'export const ZONES: Record<string, { ovale: string; boite: [number, number, number, number]; iles: string; etiquette: [number, number, "start" | "end" | "middle"]; lignes: string[]; trait?: [number, number, number, number] }> = '
    + json.dumps(zones, ensure_ascii=False, indent=2) + ";",
    "",
]
SORTIE.write_text("\n".join(ts), encoding="utf-8", newline="\n")
print(f"{SORTIE.relative_to(RACINE)} : {LARGEUR} × {HAUTEUR}, {sum(len(z['iles']) for z in zones.values())} caractères d’îles")

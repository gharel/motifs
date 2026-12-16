// Corpus de Motifs : un fichier par aire dans src/donnees/, les sources, les motifs personnels.
// Les fichiers d’aire absents (aire pas encore relevée) sont simplement ignorés.

import type { Aire, AireOuAutre, Motif, MonMotif, Source, Support, Technique, TypeMotif, Usage } from "./types";
import { ecrireEnLot } from "./stockage";
import usagesJson from "./donnees/usages.json";

const aires = import.meta.glob<Motif[]>("./donnees/{marquises,polynesie,nouvelle-caledonie,vanuatu,palaos,carolines,papouasie-nouvelle-guinee,detroit-de-torres,salomon,nauru,iles-marshall,nouvelle-zelande,rotuma,fidji,tuvalu,kiribati,tonga,samoa,tokelau,niue,iles-cook,hawai,rapa-nui}.json", { eager: true, import: "default" });
const sourcesJson = import.meta.glob<Record<string, Source>>("./donnees/sources.json", { eager: true, import: "default" });

const ORDRE_FICHIERS = ["marquises", "polynesie", "nouvelle-caledonie", "vanuatu", "palaos", "carolines", "papouasie-nouvelle-guinee", "detroit-de-torres", "salomon", "nauru", "iles-marshall", "nouvelle-zelande", "rotuma", "fidji", "tuvalu", "kiribati", "tonga", "samoa", "tokelau", "niue", "iles-cook", "hawai", "rapa-nui"];
/** Motifs dans l’ordre des aires (premières aires d’abord), pas dans l’ordre alphabétique des fichiers. */
export const CORPUS: Motif[] = ORDRE_FICHIERS.flatMap((a) => aires[`./donnees/${a}.json`] ?? []);
export const SOURCES: Record<string, Source> = Object.values(sourcesJson)[0] ?? {};

const parId = new Map(CORPUS.map((m) => [m.id, m]));
let personnels: MonMotif[] = [];

/** Donne un `num` (max + 1) aux motifs personnels qui n’en ont pas ou en partagent un ; renvoie ceux qui ont changé. */
export function numeroter(liste: MonMotif[]): MonMotif[] {
  const pris = new Set<number>();
  const aNumeroter: MonMotif[] = [];
  for (const m of liste) {
    if (typeof m.num === "number" && Number.isInteger(m.num) && m.num > 0 && !pris.has(m.num)) pris.add(m.num);
    else aNumeroter.push(m);
  }
  let suivant = Math.max(0, ...pris) + 1;
  aNumeroter.sort((a, b) => (a.cree ?? "").localeCompare(b.cree ?? "") || a.id.localeCompare(b.id));
  for (const m of aNumeroter) m.num = suivant++;
  return aNumeroter;
}

export function definirPersonnels(liste: MonMotif[]): void {
  for (const m of personnels) parId.delete(m.id);
  // Sans règle de remplissage, le navigateur boucherait les blancs du tracé (pavé noir).
  for (const m of liste) m.trace.remplissage ??= "evenodd";
  const changes = numeroter(liste);
  if (changes.length) void ecrireEnLot("mesMotifs", changes).catch(() => {});
  personnels = liste;
  for (const m of liste) parId.set(m.id, m);
}

export function mesMotifs(): MonMotif[] {
  return personnels;
}

export function tous(): Motif[] {
  return [...CORPUS, ...personnels];
}

export function motif(id: string): Motif | undefined {
  return parId.get(id);
}

export function estDuCorpus(id: string): boolean {
  const m = parId.get(id);
  return !!m && !m.personnel;
}

export const AIRES: Record<AireOuAutre, { nom: string; adjectif: string; lieu: string; couleur: string }> = {
  marquises: { nom: "Marquises", adjectif: "marquisiens", lieu: "aux Marquises", couleur: "var(--aire-marquises)" },
  polynesie: { nom: "Polynésie française", adjectif: "de Polynésie française", lieu: "en Polynésie française", couleur: "var(--aire-polynesie)" },
  "nouvelle-caledonie": { nom: "Nouvelle-Calédonie", adjectif: "kanak", lieu: "en Nouvelle-Calédonie", couleur: "var(--aire-nouvelle-caledonie)" },
  vanuatu: { nom: "Vanuatu", adjectif: "du Vanuatu", lieu: "au Vanuatu", couleur: "var(--aire-vanuatu)" },
  "nouvelle-zelande": { nom: "Nouvelle-Zélande", adjectif: "maoris", lieu: "en Nouvelle-Zélande", couleur: "var(--aire-nouvelle-zelande)" },
  fidji: { nom: "Fidji", adjectif: "fidjiens", lieu: "aux Fidji", couleur: "var(--aire-fidji)" },
  tonga: { nom: "Tonga", adjectif: "tongiens", lieu: "aux Tonga", couleur: "var(--aire-tonga)" },
  samoa: { nom: "Samoa", adjectif: "samoans", lieu: "aux Samoa", couleur: "var(--aire-samoa)" },
  "iles-cook": { nom: "Îles Cook", adjectif: "des îles Cook", lieu: "aux îles Cook", couleur: "var(--aire-iles-cook)" },
  hawai: { nom: "Hawaï", adjectif: "hawaïens", lieu: "à Hawaï", couleur: "var(--aire-hawai)" },
  "rapa-nui": { nom: "Rapa Nui", adjectif: "de Rapa Nui", lieu: "à Rapa Nui", couleur: "var(--aire-rapa-nui)" },
  "palaos": { nom: "Palaos", adjectif: "des Palaos", lieu: "aux Palaos", couleur: "var(--aire-palaos)" },
  "carolines": { nom: "Carolines", adjectif: "des Carolines", lieu: "aux Carolines", couleur: "var(--aire-carolines)" },
  "papouasie-nouvelle-guinee": { nom: "Papouasie-Nouvelle-Guinée", adjectif: "de Papouasie-Nouvelle-Guinée", lieu: "en Papouasie-Nouvelle-Guinée", couleur: "var(--aire-papouasie-nouvelle-guinee)" },
  "detroit-de-torres": { nom: "Détroit de Torres", adjectif: "du détroit de Torres", lieu: "dans le détroit de Torres", couleur: "var(--aire-detroit-de-torres)" },
  "iles-marshall": { nom: "Îles Marshall", adjectif: "des îles Marshall", lieu: "aux îles Marshall", couleur: "var(--aire-iles-marshall)" },
  "rotuma": { nom: "Rotuma", adjectif: "de Rotuma", lieu: "à Rotuma", couleur: "var(--aire-rotuma)" },
  "tuvalu": { nom: "Tuvalu", adjectif: "des Tuvalu", lieu: "aux Tuvalu", couleur: "var(--aire-tuvalu)" },
  "kiribati": { nom: "Kiribati", adjectif: "des Kiribati", lieu: "aux Kiribati", couleur: "var(--aire-kiribati)" },
  "tokelau": { nom: "Tokelau", adjectif: "des Tokelau", lieu: "aux Tokelau", couleur: "var(--aire-tokelau)" },
  "niue": { nom: "Niue", adjectif: "de Niue", lieu: "à Niue", couleur: "var(--aire-niue)" },
  "salomon": { nom: "Îles Salomon", adjectif: "des îles Salomon", lieu: "aux îles Salomon", couleur: "var(--aire-salomon)" },
  "nauru": { nom: "Nauru", adjectif: "de Nauru", lieu: "à Nauru", couleur: "var(--aire-nauru)" },
  autre: { nom: "Autre", adjectif: "d’une autre aire", lieu: "ailleurs", couleur: "var(--muted-foreground)" },
};

/** Toutes les aires prévues, dans l’ordre d’affichage : les quatre premières, puis d’ouest en est (ADR 0006). */
export const TOUTES_AIRES = ORDRE_FICHIERS as Aire[];

/** Aires affichées : celles qui ont au moins un motif dans le corpus (spec 021 : pas de puce vide). */
export const ORDRE_AIRES: Aire[] = TOUTES_AIRES.filter((a) => CORPUS.some((m) => m.aire === a));

/** Grandes régions du Pacifique insulaire (spec 025) : regroupent les aires dans les listes. Fidji est rangée en Mélanésie, Rotuma en Polynésie. */
export const REGIONS: { nom: string; aires: Aire[] }[] = [
  { nom: "Polynésie", aires: ["marquises", "polynesie", "nouvelle-zelande", "tonga", "samoa", "niue", "tuvalu", "tokelau", "rotuma", "iles-cook", "hawai", "rapa-nui"] as Aire[] },
  { nom: "Mélanésie", aires: ["nouvelle-caledonie", "vanuatu", "fidji", "papouasie-nouvelle-guinee", "detroit-de-torres", "salomon"] as Aire[] },
  { nom: "Micronésie", aires: ["palaos", "carolines", "nauru", "iles-marshall", "kiribati"] as Aire[] },
];

/** Un motif par aire pour les frises décoratives (spec 025) : tracé ramassé de longueur médiane, sinon contour d’une sculpture. */
export function motifsDeFrise(nombre = ORDRE_AIRES.length): Motif[] {
  const choix: Motif[] = [];
  const ramasse = (m: Motif) => {
    const { l, h } = vbDe(m);
    return l / h > 0.6 && l / h < 1.7;
  };
  for (const a of ORDRE_AIRES) {
    const traces = CORPUS.filter((m) => m.aire === a && m.trace?.d);
    // Tracé d’abord, puis contour d’une sculpture photographiée, ramassés de préférence.
    const passes = [traces.filter((m) => !m.photo && ramasse(m)), traces.filter(ramasse), traces];
    const candidats = (passes.find((p) => p.length) ?? []).sort((x, y) => x.trace.d.length - y.trace.d.length);
    if (candidats.length) choix.push(candidats[Math.floor(candidats.length / 2)]);
  }
  return choix.slice(0, nombre);
}

export const TYPES: Record<TypeMotif, string> = {
  "figure-humaine": "Figure humaine",
  "visage-yeux": "Visage et yeux",
  animal: "Animal",
  vegetal: "Végétal",
  objet: "Objet",
  geometrique: "Géométrique",
};

export const TECHNIQUES: Record<Technique, string> = {
  tatouage: "Tatouage",
  sculpture: "Sculpture",
  gravure: "Gravure et relief",
  petroglyphe: "Pétroglyphe",
  peinture: "Peinture",
  sable: "Dessin sur le sable",
};

/** Supports qui sont des matières (filtre « Matière ») : le tatouage et le sable sont des techniques. */
export const MATIERES: Support[] = ["bois", "pierre", "os", "bambou", "tapa"];

export const SUPPORTS: Record<Support, string> = {
  tatouage: "Tatouage",
  bois: "Bois",
  pierre: "Pierre",
  bambou: "Bambou",
  tapa: "Tapa",
  sable: "Sable",
  os: "Os",
  autre: "Autre",
};

interface TexteUsage {
  badge: string;
  ton: string;
  titres: Record<string, string>;
  textes: Record<string, string>;
  /** Texte affiché avant le premier export, par aire (ADR 0003). */
  avantExport?: Record<string, string>;
  explication: string;
}
export const USAGES = usagesJson as Record<Usage, TexteUsage>;

/** Titre et texte de l’alerte d’usage pour un motif (null pour un motif personnel). */
export function alerteUsage(m: Motif): { titre: string; texte: string; ton: string } | null {
  const u = USAGES[m.usage];
  if (!u || m.usage === "personnel") return null;
  const titre = u.titres[m.aire] ?? Object.values(u.titres)[0];
  const texte = u.textes[m.aire] ?? Object.values(u.textes)[0];
  return titre && texte ? { titre, texte, ton: u.ton } : null;
}

export function source(id: string): Source | undefined {
  return SOURCES[id];
}

/** « Handy 1922 » : nom de famille du premier auteur et année. */
export function citationCourte(idSource: string): string {
  const s = SOURCES[idSource];
  if (!s) return idSource;
  if (s.court) return s.court;
  const nom = s.auteur.split(/[,;]| et /)[0].trim().split(/\s+/).pop() ?? s.auteur;
  return `${nom} ${s.annee}`;
}

/** « Handy 1922, pl. XX, B, f » (ou la source libre d’un motif personnel). */
export function referenceReleve(m: Motif): string {
  if (m.personnel) return (m as MonMotif).sourceLibre || "relevé personnel";
  const r = m.releve;
  const morceaux = [citationCourte(r.source)];
  if (r.planche) morceaux.push(`pl.${" "}${r.planche}`);
  if (r.figure) morceaux.push(r.figure);
  else if (r.page) morceaux.push(`p.${" "}${r.page}`);
  return morceaux.join(", ");
}

/** Lien vers la page numérisée : Internet Archive sait ouvrir une page précise. */
export function lienReleve(m: Motif): string | null {
  const s = SOURCES[m.releve.source];
  if (!s?.lien) return null;
  if (m.releve.pagePdf != null && s.lien.includes("archive.org/details/")) return `${s.lien}/page/n${m.releve.pagePdf}/mode/1up`;
  return s.lien;
}

/** Première traduction sourcée du nom, pour les cartes du catalogue. */
/** Île du motif, sauf quand elle porte le nom de son aire (Rapa Nui) : « Rapa Nui · Rapa Nui » ne dit rien de plus. */
export function ileDistincte(m: Motif): string | null {
  return m.ile && m.ile !== AIRES[m.aire]?.nom ? m.ile : null;
}

export function traduction(m: Motif): string | null {
  return m.dires.find((d) => d.nature === "traduction")?.texte ?? null;
}

/** Aires présentes dans une liste de motifs (pour signaler un mélange). */
export function airesDe(ids: string[]): AireOuAutre[] {
  const vues = new Set<AireOuAutre>();
  for (const id of ids) {
    const m = motif(id);
    if (m) vues.add(m.aire);
  }
  return [...vues];
}

export function phraseMelange(aires: AireOuAutre[]): string | null {
  const vraies = aires.filter((a) => a !== "autre");
  if (vraies.length < 2) return null;
  const adj = vraies.map((a) => AIRES[a].adjectif);
  const liste = adj.length === 2 ? `${adj[0]} et ${adj[1]}` : `${adj.slice(0, -1).join(", ")} et ${adj[adj.length - 1]}`;
  return `Cette frise mélange des motifs ${liste}.`;
}

export function vbDe(m: Motif): { x: number; y: number; l: number; h: number } {
  const [x, y, l, h] = m.trace.viewBox.trim().split(/[\s,]+/).map(Number);
  return { x, y, l, h };
}

/** Le tracé en SVG, mis à l’échelle de son conteneur. `vue` : « contour » (le tracé seul, pour l’atelier et
 *  les gabarits), « photo » (la photographie détourée si le motif en a une, spec 020) ou « les-deux » (fiche : la
 *  photographie et le tracé superposés, montrés l’un ou l’autre par la classe du conteneur). */
export function svgMotif(m: Motif, attributs = 'aria-hidden="true"', vue: "contour" | "photo" | "les-deux" = "contour"): string {
  const { l, h } = vbDe(m);
  const photo = m.photo && vue !== "contour" ? `<image class="photo" href="${m.photo}" x="0" y="0" width="${l}" height="${h}" preserveAspectRatio="none"/>` : "";
  const trace = !photo || vue === "les-deux" ? `<path class="trace" fill-rule="${m.trace.remplissage}" d="${m.trace.d}"/>` : "";
  return `<svg viewBox="${m.trace.viewBox}" ${attributs} preserveAspectRatio="xMidYMid meet">${photo}${trace}</svg>`;
}

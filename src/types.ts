import type { Edition } from "./coeur/editeur";
import type { PieceTatouage } from "./coeur/tatouage";

// Types partagés : corpus (ADR 0002) et données de l’utilisateur (IndexedDB).

export type Aire =
  | "marquises"
  | "polynesie"
  | "nouvelle-caledonie"
  | "vanuatu"
  | "palaos"
  | "carolines"
  | "papouasie-nouvelle-guinee"
  | "detroit-de-torres"
  | "salomon"
  | "nauru"
  | "iles-marshall"
  | "nouvelle-zelande"
  | "rotuma"
  | "fidji"
  | "tuvalu"
  | "kiribati"
  | "tonga"
  | "samoa"
  | "tokelau"
  | "niue"
  | "iles-cook"
  | "hawai"
  | "rapa-nui";
export type AireOuAutre = Aire | "autre";
export type TypeMotif = "figure-humaine" | "visage-yeux" | "animal" | "vegetal" | "objet" | "geometrique";
export type Support = "tatouage" | "bois" | "pierre" | "bambou" | "tapa" | "sable" | "os" | "autre";
/** Technique (spec 019) : tatouage, pièce sculptée entière, décor gravé ou en relief, pétroglyphe, peinture, sable. */
export type Technique = "tatouage" | "sculpture" | "gravure" | "petroglyphe" | "peinture" | "sable";
export type Usage = "patrimoine-vivant" | "accord-coutumier" | "kanak" | "personnel";

export interface Dire {
  nature: "traduction" | "rapporte";
  texte: string;
  original?: string;
  source: string;
  page?: number | string;
}

export interface Releve {
  source: string;
  planche?: string | null;
  figure?: string | null;
  pagePdf?: number | null;
  page?: number | string | null;
  contexte?: string | null;
}

export interface Trace {
  viewBox: string;
  d: string;
  remplissage: "evenodd" | "nonzero";
}

export interface ObjetReference {
  titre: string;
  musee: string;
  url: string;
}

export interface Motif {
  id: string;
  /** Numéro court, stable, unique dans sa série (corpus ou Mes motifs) ; écrit dans les données, jamais calculé à l’affichage. */
  num?: number;
  nom: string;
  /** La source ne nomme pas ce motif : `nom` est alors un titre descriptif (« Frise de pagaie »). */
  sansNom?: boolean;
  graphieActuelle?: string | null;
  autresNoms: string[];
  langue?: string | null;
  aire: AireOuAutre;
  ile?: string | null;
  type: TypeMotif;
  supports: Support[];
  /** Obligatoire dans le corpus ; absente des motifs personnels. */
  techniques?: Technique[];
  dires: Dire[];
  releve: Releve;
  objets: ObjetReference[];
  usage: Usage;
  licenceTrace: string;
  trace: Trace;
  /** Photographie de la source détourée, même cadre que le tracé (spec 020) : `photos/<id>.webp`. */
  photo?: string | null;
  /** Nature de cette image quand ce n’est pas une photographie (une sculpture connue par un dessin ou une gravure). */
  image?: "dessin" | "gravure";
  /** Ordre du tracé documenté (017) : sous-chemins dans l’ordre, avec leur source. */
  ordreTrace?: { etapes: string[]; source: string; page?: number | string } | null;
  /** Motif personnel (Mes motifs) : jamais publié ni partagé. */
  personnel?: boolean;
}

export interface Source {
  auteur: string;
  titre: string;
  annee: number | string;
  collection?: string;
  lieu?: string;
  statut: string;
  lien?: string;
  /** Citation courte : « Handy 1922 ». Calculée si absente. */
  court?: string;
}

/** Motif personnel tel qu’il est rangé dans IndexedDB. */
export interface MonMotif extends Motif {
  personnel: true;
  sourceLibre: string;
  note: string;
  /** Formes de l’éditeur vectoriel (spec 031), pour rouvrir le motif tel qu’il a été dessiné. */
  edition?: Edition;
  cree: string;
  modifie: string;
}

export interface Frise {
  id: string;
  nom: string;
  sequence: string[];
  hauteur: number;
  espacement: number;
  mode: "repetitions" | "longueur";
  repetitions: number;
  longueur: number;
  symetrie: Symetrie;
  filets: 0 | 1 | 2;
  epaisseurFilet: number;
  ecartFilet: number;
  negatif: boolean;
  piece?: string | null;
  modifie: string;
  /** Composition de l’atelier : une frise (par défaut) ou une pièce de tatouage (spec 032). */
  type?: "frise" | "tatouage";
  tatouage?: PieceTatouage;
}

export type Symetrie = "translation" | "miroir" | "retournement" | "demi-tour";

export type Etape = "idee" | "degrossi" | "taille" | "finition" | "terminee";

export interface Seance {
  id: string;
  date: string;
  minutes: number;
}

export interface Piece {
  id: string;
  nom: string;
  essence: string;
  provenance: string;
  hauteur: number | null;
  diametreHaut: number | null;
  diametreBas: number | null;
  largeur: number | null;
  epaisseur: number | null;
  etape: Etape;
  destination: "moi" | "cadeau" | "commande";
  notes: string;
  motifs: string[];
  frises: string[];
  photos: string[];
  seances: Seance[];
  cree: string;
  modifie: string;
}

export interface Photo {
  id: string;
  date: string;
  type: string;
  donnees: Blob;
  legende?: string;
}

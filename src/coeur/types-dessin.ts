// Dessin à l’échelle en millimètres, origine en haut à gauche (types partagés, sans dépendance).

import type { Commande } from "./chemin";

export interface Forme {
  cmds: Commande[];
  regle: "evenodd" | "nonzero";
  couleur: "encre" | "papier";
  /** Fond plein du négatif : omis en style contour. */
  fond?: boolean;
}

export interface Trait {
  cmds: Commande[];
  epaisseur: number;
  tirets?: number[];
  /** Trait de construction (bord, jointure) : couleur de marque à l’écran, gris à l’impression. */
  repere?: boolean;
}

export interface Dessin {
  largeur: number;
  hauteur: number;
  formes: Forme[];
  traits: Trait[];
  /** Motifs utilisés (pour le pied de page et l’avertissement d’usage). */
  motifs: string[];
  titre: string;
  /** Zones de profondeur (013), déjà dans le repère du dessin. */
  profondeurs?: { niveau: 1 | 2 | 3; cmds: Commande[] }[];
  mmProfondeurs?: [number, number, number];
}

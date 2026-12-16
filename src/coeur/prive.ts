// Contenu privé chiffré (spec 027, ADR 0007) : AES-GCM 256, clé tirée du mot de passe par PBKDF2-SHA-256.
// Format : « MOTIFS-PRIVE1 » (13 octets), tours (uint32 gros-boutiste), sel (16), vecteur (12), puis le chiffré
// d’un JSON compressé en gzip. Sans dépendance : servi aussi par outils/prive/chiffrer.ts (Node).

import type { MonMotif } from "../types";

const ENTETE = new TextEncoder().encode("MOTIFS-PRIVE1");
export const TOURS = 600_000;
/** Préfixe des identifiants du contenu Te Patutiki. */
export const PREFIXE_PATUTIKI = "perso-patutiki-";
/** Préfixe des pétroglyphes de Nouvelle-Calédonie tirés d’ouvrages protégés (Sand et Monnin 2007…) ; aussi les peintures murales de Lifou photographiées (perso-petro-lifou-…). */
export const PREFIXE_PETRO = "perso-petro-";
/** Préfixe des bambous gravés de Nouvelle-Calédonie tirés d’ouvrages protégés (Lobsiger-Dellenbach 1951…). */
export const PREFIXE_BAMBOU = "perso-bambou-";
/** Préfixes des carnets de croquis relevés par l’utilisateur (carnet de croquis, dessins de Raymond). */
export const PREFIXES_CROQUIS = ["perso-carnet-", "perso-raymond-"] as const;
/** Préfixes des relevés tirés des photos de l’utilisateur (casse-têtes, tatouages, sculptures, peintures). */
export const PREFIXES_PHOTOS = ["perso-casse-", "perso-tatou-", "perso-photos2-", "perso-photos3-", "perso-photos4-", "perso-photos5-", "perso-photos6-"] as const;
/** Préfixes de tout ce que porte le fichier chiffré. */
export const PREFIXES_PRIVES = [PREFIXE_PATUTIKI, PREFIXE_PETRO, PREFIXE_BAMBOU, ...PREFIXES_CROQUIS, ...PREFIXES_PHOTOS] as const;

/** Vrai si l’identifiant appartient au contenu privé chiffré. */
export function estPrive(id: string): boolean {
  return PREFIXES_PRIVES.some((p) => id.startsWith(p));
}

export class MotDePasseIncorrect extends Error {
  constructor() {
    super("Mot de passe incorrect.");
  }
}

async function cle(motDePasse: string, sel: Uint8Array, tours: number): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(motDePasse.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: sel as BufferSource, iterations: tours }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function transformer(octets: Uint8Array, flux: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const sortie = new Blob([octets as BlobPart]).stream().pipeThrough(flux);
  return new Uint8Array(await new Response(sortie).arrayBuffer());
}

export async function chiffrer(contenu: unknown, motDePasse: string, tours = TOURS): Promise<Uint8Array> {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const vecteur = crypto.getRandomValues(new Uint8Array(12));
  const clair = await transformer(new TextEncoder().encode(JSON.stringify(contenu)), new CompressionStream("gzip"));
  const chiffre = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: vecteur }, await cle(motDePasse, sel, tours), clair as BufferSource));
  const sortie = new Uint8Array(ENTETE.length + 4 + 16 + 12 + chiffre.length);
  sortie.set(ENTETE, 0);
  new DataView(sortie.buffer).setUint32(ENTETE.length, tours);
  sortie.set(sel, ENTETE.length + 4);
  sortie.set(vecteur, ENTETE.length + 20);
  sortie.set(chiffre, ENTETE.length + 32);
  return sortie;
}

/** Rend le contenu en clair ; `MotDePasseIncorrect` si le mot de passe ne convient pas. */
export async function dechiffrer(octets: Uint8Array, motDePasse: string): Promise<unknown> {
  const n = ENTETE.length;
  if (octets.length < n + 33 || ENTETE.some((o, i) => octets[i] !== o)) throw new Error("Ce fichier n’est pas un contenu privé de Motifs.");
  const tours = new DataView(octets.buffer, octets.byteOffset).getUint32(n);
  const sel = octets.slice(n + 4, n + 20);
  const vecteur = octets.slice(n + 20, n + 32);
  let clair: Uint8Array;
  try {
    clair = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: vecteur }, await cle(motDePasse, sel, tours), octets.slice(n + 32)));
  } catch {
    throw new MotDePasseIncorrect();
  }
  return JSON.parse(new TextDecoder().decode(await transformer(clair, new DecompressionStream("gzip"))));
}

/** Identifiants des motifs d’un contenu privé, à retirer. */
export function aRetirer(existants: MonMotif[]): string[] {
  return existants.filter((m) => estPrive(m.id)).map((m) => m.id);
}

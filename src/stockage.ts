// Données de l’utilisateur : IndexedDB, base « motifs » (spec 001). Réglages courts : localStorage.

import type { Frise, MonMotif, Photo, Piece } from "./types";
import type { FichierSauvegarde, PhotoSauvee } from "./coeur/sauvegarde";
import { FORMAT } from "./coeur/sauvegarde";

export interface Profondeurs {
  /** Motif ou frise concerné. */
  id: string;
  /** Masque des niveaux (0 à 3) à basse résolution, en base 64. */
  largeur: number;
  hauteur: number;
  niveaux: string;
  /** Profondeur en mm de chaque niveau. */
  mm: [number, number, number];
  modifie: string;
}

interface Magasins {
  mesMotifs: MonMotif;
  frises: Frise;
  pieces: Piece;
  photos: Photo;
  profondeurs: Profondeurs;
}
export type NomMagasin = keyof Magasins;
const MAGASINS: NomMagasin[] = ["mesMotifs", "frises", "pieces", "photos", "profondeurs"];

let base: Promise<IDBDatabase> | null = null;

function ouvrir(): Promise<IDBDatabase> {
  base ??= new Promise((resoudre, rejeter) => {
    const r = indexedDB.open("motifs", 1);
    r.onupgradeneeded = () => {
      for (const nom of MAGASINS) if (!r.result.objectStoreNames.contains(nom)) r.result.createObjectStore(nom, { keyPath: "id" });
    };
    r.onsuccess = () => resoudre(r.result);
    r.onerror = () => rejeter(r.error);
    r.onblocked = () => rejeter(new Error("Base bloquée par un autre onglet"));
  });
  return base;
}

function requete<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resoudre, rejeter) => {
    r.onsuccess = () => resoudre(r.result);
    r.onerror = () => rejeter(r.error);
  });
}

export async function lister<K extends NomMagasin>(nom: K): Promise<Magasins[K][]> {
  const db = await ouvrir();
  return requete(db.transaction(nom).objectStore(nom).getAll()) as Promise<Magasins[K][]>;
}

export async function lire<K extends NomMagasin>(nom: K, id: string): Promise<Magasins[K] | undefined> {
  const db = await ouvrir();
  return requete(db.transaction(nom).objectStore(nom).get(id)) as Promise<Magasins[K] | undefined>;
}

export async function ecrire<K extends NomMagasin>(nom: K, valeur: Magasins[K]): Promise<void> {
  const db = await ouvrir();
  await requete(db.transaction(nom, "readwrite").objectStore(nom).put(valeur));
}

export async function supprimer(nom: NomMagasin, id: string): Promise<void> {
  const db = await ouvrir();
  await requete(db.transaction(nom, "readwrite").objectStore(nom).delete(id));
}

/** Écrit (ou remplace, même identifiant) puis supprime, en une seule transaction : tout ou rien. */
export async function ecrireEnLot<K extends NomMagasin>(nom: K, valeurs: Magasins[K][], aSupprimer: string[] = []): Promise<void> {
  const db = await ouvrir();
  const tx = db.transaction(nom, "readwrite");
  const magasin = tx.objectStore(nom);
  for (const v of valeurs) magasin.put(v);
  for (const id of aSupprimer) magasin.delete(id);
  await new Promise<void>((resoudre, rejeter) => {
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
    tx.onabort = () => rejeter(tx.error);
  });
}

// ---------- Réglages courts (par appareil) ----------

const PREFIXE = "motifs:";

export function reglage<T>(cle: string, defaut: T): T {
  try {
    const v = localStorage.getItem(PREFIXE + cle);
    return v === null ? defaut : (JSON.parse(v) as T);
  } catch {
    return defaut;
  }
}

export function ecrireReglage(cle: string, valeur: unknown): void {
  try {
    if (valeur === undefined || valeur === null) localStorage.removeItem(PREFIXE + cle);
    else localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur));
  } catch {
    // Stockage refusé : le réglage vaut pour cette visite.
  }
}

/** Réglages gardés dans la sauvegarde (le calibrage dépend de l’écran : il reste sur l’appareil). */
const REGLAGES_SAUVES = ["apprendre", "unite", "derniereFrise"];

// ---------- Photos : compression en WebP à 1600 px ----------

export async function compresser(fichier: Blob, max = 1600, qualite = 0.82): Promise<Blob> {
  const image = await createImageBitmap(fichier);
  const k = Math.min(1, max / Math.max(image.width, image.height));
  const l = Math.round(image.width * k), h = Math.round(image.height * k);
  const toile = document.createElement("canvas");
  toile.width = l;
  toile.height = h;
  toile.getContext("2d")!.drawImage(image, 0, 0, l, h);
  image.close();
  const blob = await new Promise<Blob | null>((r) => toile.toBlob(r, "image/webp", qualite));
  if (blob && blob.type === "image/webp") return blob;
  // Safari ancien : pas de WebP en sortie, on garde du JPEG.
  return (await new Promise<Blob | null>((r) => toile.toBlob(r, "image/jpeg", qualite))) ?? fichier;
}

function blobVersDonnees(b: Blob): Promise<string> {
  return new Promise((resoudre, rejeter) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resoudre(String(lecteur.result));
    lecteur.onerror = () => rejeter(lecteur.error);
    lecteur.readAsDataURL(b);
  });
}

async function donneesVersBlob(donnees: string): Promise<Blob> {
  return (await fetch(donnees)).blob();
}

// ---------- Sauvegarde et restauration ----------

export async function exporter(): Promise<FichierSauvegarde> {
  const [mesMotifs, frises, pieces, photos, profondeurs] = await Promise.all(MAGASINS.map((m) => lister(m)));
  const photosSauvees: PhotoSauvee[] = [];
  for (const p of photos as Photo[]) photosSauvees.push({ id: p.id, date: p.date, type: p.type, legende: p.legende, donnees: await blobVersDonnees(p.donnees) });
  const reglages: Record<string, unknown> = {};
  for (const cle of REGLAGES_SAUVES) {
    const v = reglage<unknown>(cle, undefined);
    if (v !== undefined) reglages[cle] = v;
  }
  return { format: FORMAT, application: "motifs", date: new Date().toISOString(), mesMotifs, frises, pieces, photos: photosSauvees, profondeurs, reglages };
}

/** Remplace toutes les données par celles du fichier (déjà vérifié). */
export async function restaurer(f: FichierSauvegarde): Promise<void> {
  const photos: Photo[] = [];
  for (const p of f.photos) photos.push({ id: p.id, date: p.date, type: p.type, legende: p.legende, donnees: await donneesVersBlob(p.donnees) });
  const db = await ouvrir();
  const tx = db.transaction(MAGASINS, "readwrite");
  const contenus: Record<NomMagasin, unknown[]> = { mesMotifs: f.mesMotifs, frises: f.frises, pieces: f.pieces, photos, profondeurs: f.profondeurs };
  for (const nom of MAGASINS) {
    const magasin = tx.objectStore(nom);
    magasin.clear();
    for (const v of contenus[nom]) magasin.put(v);
  }
  await new Promise<void>((resoudre, rejeter) => {
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
    tx.onabort = () => rejeter(tx.error);
  });
  for (const [cle, v] of Object.entries(f.reglages)) if (REGLAGES_SAUVES.includes(cle)) ecrireReglage(cle, v);
}

/** Contenu d’un fichier, par magasin (photos encore en base 64). */
export function contenusFichier(f: FichierSauvegarde): Record<NomMagasin, { id: string }[]> {
  return { mesMotifs: f.mesMotifs, frises: f.frises, pieces: f.pieces, photos: f.photos, profondeurs: f.profondeurs } as Record<NomMagasin, { id: string }[]>;
}

/** Identifiants déjà présents, par magasin. */
export async function identifiants(): Promise<Record<NomMagasin, string[]>> {
  const db = await ouvrir();
  const sortie = {} as Record<NomMagasin, string[]>;
  for (const nom of MAGASINS) sortie[nom] = (await requete(db.transaction(nom).objectStore(nom).getAllKeys())).map(String);
  return sortie;
}

/** Ajoute le contenu du fichier (déjà vérifié) sans rien effacer ; un identifiant existant est mis à jour (spec 030). */
export async function ajouter(f: FichierSauvegarde): Promise<void> {
  const photos: Photo[] = [];
  for (const p of f.photos) photos.push({ id: p.id, date: p.date, type: p.type, legende: p.legende, donnees: await donneesVersBlob(p.donnees) });
  const db = await ouvrir();
  const tx = db.transaction(MAGASINS, "readwrite");
  const contenus: Record<NomMagasin, unknown[]> = { mesMotifs: f.mesMotifs, frises: f.frises, pieces: f.pieces, photos, profondeurs: f.profondeurs };
  for (const nom of MAGASINS) {
    const magasin = tx.objectStore(nom);
    for (const v of contenus[nom]) magasin.put(v);
  }
  await new Promise<void>((resoudre, rejeter) => {
    tx.oncomplete = () => resoudre();
    tx.onerror = () => rejeter(tx.error);
    tx.onabort = () => rejeter(tx.error);
  });
}

/** URL d’objet d’une photo (à révoquer par l’appelant quand l’écran change). */
export async function urlPhoto(id: string): Promise<string | null> {
  const p = await lire("photos", id);
  return p ? URL.createObjectURL(p.donnees) : null;
}

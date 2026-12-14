// Carnet de pièces (spec 010) : liste, fiche de pièce, motifs et frises liés, photos datées, journal des heures.

import { duree, lireDuree, totalMinutes } from "../coeur/divers";
import { AIRES, motif, svgMotif } from "../corpus";
import essencesJson from "../donnees/essences.json";
import { annoncer, aujourdhui, confirmer, dateCourte, dialogue, esc, icone, identifiant, lireNombre, NBSP, pluriel } from "../outils";
import { compresser, ecrire, ecrireReglage, lire, lister, reglage, supprimer, urlPhoto } from "../stockage";
import type { Etape, Frise, Piece } from "../types";
import { friseDeco } from "./frise-deco";
import type { Vue } from "./vue";

// Lien vers les essences (spec 025) : une carte avec quatre échantillons de bois photographiés (spec 024).
function carteEssences(): string {
  const bois = (essencesJson as unknown as { nomLatin: string; images?: { vue: string; fichier: string }[] }[])
    .map((e) => ({ nom: e.nomLatin, img: e.images?.find((i) => i.vue === "bois") }))
    .filter((e) => e.img)
    .slice(0, 4);
  return `<a class="ui-card carte-essences" href="#/essences">
    <div class="carte-essences__images" aria-hidden="true">${bois.map((e) => `<img src="./essences/${esc(e.img!.fichier)}" alt="" loading="lazy" decoding="async">`).join("")}</div>
    <div><span class="ui-card__title">Essences du Pacifique ${icone("droite")}</span><span class="ui-card__description">${essencesJson.length} bois sculptés : noms, densité, usages anciens, protection, et l’arbre, la feuille, l’écorce et le bois en photos.</span></div>
  </a>`;
}

export const ETAPES: Record<Etape, string> = { idee: "Idée", degrossi: "Dégrossi", taille: "Taille", finition: "Finition", terminee: "Terminée" };
const ORDRE_ETAPES = Object.keys(ETAPES) as Etape[];
const DESTINATIONS: Record<Piece["destination"], string> = { moi: "Pour moi", cadeau: "Cadeau", commande: "Commande" };

interface EssenceCourte {
  id: string;
  nomLatin: string;
  noms: { nom: string; langue?: string }[];
}
/** Noms proposés pour l’essence : nom français courant (si la fiche en donne un) et nom latin. */
const NOMS_ESSENCES = (essencesJson as unknown as EssenceCourte[]).map((e) => {
  const fr = e.noms.find((n) => n.langue === "français")?.nom;
  return fr ? `${fr} (${e.nomLatin})` : e.nomLatin;
});

function pieceVide(): Piece {
  const maintenant = new Date().toISOString();
  return {
    id: identifiant("piece"),
    nom: "",
    essence: "",
    provenance: "",
    hauteur: null,
    diametreHaut: null,
    diametreBas: null,
    largeur: null,
    epaisseur: null,
    etape: "idee",
    destination: "moi",
    notes: "",
    motifs: [],
    frises: [],
    photos: [],
    seances: [],
    cree: maintenant,
    modifie: maintenant,
  };
}

// URL d’objets des photos affichées, libérées à chaque nouvel affichage.
let urls: string[] = [];
function liberer() {
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls = [];
}
async function vignette(id: string | undefined): Promise<string> {
  if (!id) return "";
  const u = await urlPhoto(id).catch(() => null);
  if (u) urls.push(u);
  return u ?? "";
}

// ---------- Liste ----------

export const vueCarnet: Vue = {
  async afficher(section, _p, requete) {
    liberer();
    const tri = requete.get("tri") === "etape" ? "etape" : "date";
    let pieces: Piece[] = [];
    try {
      pieces = await lister("pieces");
    } catch {
      section.innerHTML = `<h1 id="t-carnet">Carnet</h1><p>Le stockage de cet appareil n’est pas disponible (navigation privée ?) : le carnet ne peut pas être enregistré.</p>`;
      return;
    }
    pieces.sort((a, b) => (tri === "etape" ? ORDRE_ETAPES.indexOf(a.etape) - ORDRE_ETAPES.indexOf(b.etape) || b.modifie.localeCompare(a.modifie) : b.modifie.localeCompare(a.modifie)));
    const cartes = await Promise.all(
      pieces.map(async (p) => {
        const photo = await vignette(p.photos.at(-1));
        return `<a class="ui-card piece" href="#/piece/${encodeURIComponent(p.id)}">
          <div class="photo">${photo ? `<img src="${photo}" alt="" />` : `${icone("arbre")}`}</div>
          <div class="pile-serree"><strong>${esc(p.nom || "Pièce sans nom")}</strong>
            <span class="ui-note">${esc(p.essence || "Essence non précisée")}</span>
            <span class="rangee" style="gap:6px"><span class="ui-badge ui-badge--secondary">${ETAPES[p.etape]}</span><span class="ui-note">${duree(totalMinutes(p.seances))}</span></span></div>
        </a>`;
      }),
    );
    section.innerHTML = `
      <div class="tete-vue"><div><h1 id="t-carnet">Carnet de pièces</h1><p class="ui-note">Chaque sculpture, de l’idée à la finition : bois, mesures, motifs, photos et heures.</p></div>
        <button class="ui-btn" type="button" id="nouvelle-piece">${icone("plus")}Nouvelle pièce</button></div>
      ${
        pieces.length
          ? `<div class="rangee" style="justify-content:space-between;margin-bottom:12px"><p class="ui-note">${pluriel(pieces.length, "pièce")} · ${duree(pieces.reduce((t, p) => t + totalMinutes(p.seances), 0))} au total</p>
              <div class="ui-tabs" role="group" aria-label="Trier"><a class="ui-tabs__trigger" href="#/carnet" aria-current="${tri === "date" ? "true" : "false"}">Par date</a><a class="ui-tabs__trigger" href="#/carnet?tri=etape" aria-current="${tri === "etape" ? "true" : "false"}">Par étape</a></div></div>
             <div class="pieces">${cartes.join("")}</div>`
          : `<div class="vide vide-illustre">${friseDeco("filigrane", 8)}<p><strong>Votre première pièce commence ici.</strong> Notez le bois, les mesures, les motifs choisis, l’avancement en photos et le temps passé, de l’idée à la finition.</p><button class="ui-btn ui-btn--outline ui-btn--sm" type="button" data-nouvelle-piece>${icone("plus")}Créer une pièce</button></div>`
      }
      ${carteEssences()}`;
    section.querySelector("[data-nouvelle-piece]")?.addEventListener("click", () => section.querySelector<HTMLButtonElement>("#nouvelle-piece")!.click());
    section.querySelector("#nouvelle-piece")!.addEventListener("click", async () => {
      const p = pieceVide();
      p.nom = "Nouvelle pièce";
      await ecrire("pieces", p);
      location.hash = `#/piece/${encodeURIComponent(p.id)}`;
    });
  },
  quitter: liberer,
};

// ---------- Pièce ----------

let section: HTMLElement;
let piece: Piece | null = null;
let attente = 0;

async function sauver(p: Piece) {
  p.modifie = new Date().toISOString();
  await ecrire("pieces", p);
}

function chrono(): { piece: string; debut: number } | null {
  return reglage<{ piece: string; debut: number } | null>("chrono", null);
}

let tic = 0;
function afficherChrono() {
  clearInterval(tic);
  const c = chrono();
  const zone = section.querySelector<HTMLElement>("#chrono");
  if (!zone || !piece) return;
  const enCours = c?.piece === piece.id;
  const autre = c && !enCours;
  const temps = () => {
    const s = Math.floor((Date.now() - (c?.debut ?? Date.now())) / 1000);
    return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  zone.innerHTML = enCours
    ? `<span class="chronometre" aria-live="off">${temps()}</span><button class="ui-btn" type="button" id="arreter">${icone("pause")}Arrêter et noter la séance</button>`
    : `<button class="ui-btn ui-btn--outline" type="button" id="demarrer"${autre ? " disabled" : ""}>${icone("horloge")}Démarrer le chronomètre</button>${autre ? `<span class="ui-note">Un chronomètre tourne déjà pour une autre pièce.</span>` : ""}`;
  if (enCours) tic = window.setInterval(() => {
    const el = section.querySelector(".chronometre");
    if (el) el.textContent = temps();
    else clearInterval(tic);
  }, 1000);
}

async function contenuPiece(): Promise<string> {
  const p = piece!;
  liberer();
  const photos = await Promise.all(
    p.photos.map(async (id) => {
      const ph = await lire("photos", id).catch(() => undefined);
      if (!ph) return "";
      const u = URL.createObjectURL(ph.donnees);
      urls.push(u);
      return `<figure><div class="photo"><img src="${u}" alt="${esc(ph.legende || `Photo du ${dateCourte(ph.date)}`)}" /></div><figcaption class="rangee" style="justify-content:space-between">${dateCourte(ph.date)}<button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-retirer-photo="${esc(id)}" aria-label="Retirer la photo du ${dateCourte(ph.date)}">${icone("poubelle")}</button></figcaption></figure>`;
    }),
  );
  const frises = (await lister("frises").catch(() => [] as Frise[])).filter((f) => p.frises.includes(f.id));
  const nb = (v: number | null) => (v == null ? "" : String(v));
  const champMm = (nom: keyof Piece, libelle: string) =>
    `<label class="ui-field"><span class="ui-label">${libelle}</span><span class="unite"><input class="ui-input" name="${nom}" type="number" inputmode="decimal" min="0" step="1" value="${nb(p[nom] as number | null)}" /><span>mm</span></span></label>`;
  return `
    <a class="ui-btn ui-btn--link retour" href="#/carnet">${icone("retour")}Carnet</a>
    <div class="tete-vue"><div><h1 id="t-piece">${esc(p.nom || "Pièce sans nom")}</h1><p class="ui-note">${ETAPES[p.etape]} · ${duree(totalMinutes(p.seances))} · créée le ${dateCourte(p.cree)}</p></div>
      <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="supprimer-piece">${icone("poubelle")}Supprimer</button></div>
    <div class="fiche">
      <form class="ui-card champs" id="form-piece" novalidate>
        <h2>La pièce</h2>
        <label class="ui-field"><span class="ui-label">Nom</span><input class="ui-input" name="nom" maxlength="80" value="${esc(p.nom)}" /></label>
        <label class="ui-field"><span class="ui-label">Essence</span><input class="ui-input" name="essence" list="liste-essences" maxlength="80" value="${esc(p.essence)}" placeholder="Choisir ou saisir" /><datalist id="liste-essences">${NOMS_ESSENCES.map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist></label>
        <label class="ui-field"><span class="ui-label">Provenance du bois</span><input class="ui-input" name="provenance" maxlength="120" value="${esc(p.provenance)}" placeholder="ex. : tombé à Païta, offert par…" /></label>
        <div class="champ-ligne">${champMm("hauteur", "Hauteur")}${champMm("largeur", "Largeur")}</div>
        <div class="champ-ligne">${champMm("diametreHaut", "Diamètre en haut")}${champMm("diametreBas", "Diamètre en bas")}</div>
        <div class="champ-ligne">${champMm("epaisseur", "Épaisseur")}<span></span></div>
        <div class="champ-ligne">
          <label class="ui-field"><span class="ui-label">Étape</span><select class="ui-select" name="etape">${ORDRE_ETAPES.map((e) => `<option value="${e}"${e === p.etape ? " selected" : ""}>${ETAPES[e]}</option>`).join("")}</select></label>
          <label class="ui-field"><span class="ui-label">Destination</span><select class="ui-select" name="destination">${Object.entries(DESTINATIONS).map(([v, l]) => `<option value="${v}"${v === p.destination ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        </div>
        <label class="ui-field"><span class="ui-label">Notes</span><textarea class="ui-textarea" name="notes" rows="4" maxlength="5000">${esc(p.notes)}</textarea></label>
        <p class="ui-note" id="etat-piece" role="status">Enregistré automatiquement.</p>
      </form>
      <div class="pile">
        <div class="ui-card pile">
          <div class="rangee" style="justify-content:space-between"><h2>Motifs et frises</h2><a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/catalogue">${icone("plus")}Depuis le catalogue</a></div>
          ${
            p.motifs.length || frises.length
              ? `<ul class="liens-piece">${p.motifs
                  .map((id) => {
                    const m = motif(id);
                    return m
                      ? `<li><span class="mini">${svgMotif(m, 'aria-hidden="true"', "photo")}</span><a href="#/motif/${encodeURIComponent(id)}">${esc(m.nom)}</a><span class="ui-note">${esc(AIRES[m.aire].nom)}</span><a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/gabarit/motif/${encodeURIComponent(id)}">Gabarit</a><button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-retirer-motif="${esc(id)}" aria-label="Retirer ${esc(m.nom)} de la pièce">${icone("croix")}</button></li>`
                      : `<li><span class="ui-note">Motif retiré</span><button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-retirer-motif="${esc(id)}" aria-label="Retirer">${icone("croix")}</button></li>`;
                  })
                  .join("")}${frises
                  .map(
                    (f) =>
                      `<li><span class="mini">${icone("atelier")}</span><a href="#/atelier?frise=${encodeURIComponent(f.id)}">${esc(f.nom)}</a><span class="ui-note">${f.type === "tatouage" ? "Pièce de tatouage" : "Frise"}</span><button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-retirer-frise="${esc(f.id)}" aria-label="Retirer la frise ${esc(f.nom)}">${icone("croix")}</button></li>`,
                  )
                  .join("")}</ul>`
              : `<p class="ui-note">Ajoutez un motif depuis sa fiche (« Ajouter au carnet ») ou une composition depuis l’atelier (« Mes compositions »).</p>`
          }
        </div>
        <div class="ui-card pile">
          <div class="rangee" style="justify-content:space-between"><h2>Photos d’avancement</h2>
            <label class="ui-btn ui-btn--outline ui-btn--sm">${icone("photo")}Ajouter<input type="file" accept="image/*" capture="environment" id="ajout-photo" class="sr-only" /></label></div>
          ${photos.filter(Boolean).length ? `<div class="chrono">${photos.join("")}</div>` : `<p class="ui-note">Aucune photo. Elles sont réduites à 1600${NBSP}px sur l’appareil.</p>`}
        </div>
        <div class="ui-card pile">
          <h2>Journal des heures</h2>
          <div class="rangee" id="chrono"></div>
          <form class="rangee" id="form-seance" novalidate>
            <label class="ui-field"><span class="ui-label">Date</span><input class="ui-input" type="date" name="date" value="${aujourdhui()}" required /></label>
            <label class="ui-field"><span class="ui-label">Durée</span><input class="ui-input" name="duree" placeholder="ex. : 1 h 30" required style="width:9em" /></label>
            <button class="ui-btn ui-btn--outline" type="submit" style="align-self:end">${icone("plus")}Ajouter la séance</button>
          </form>
          ${
            p.seances.length
              ? `<div class="journal">${[...p.seances]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((s) => `<div><span>${dateCourte(s.date)}</span><span class="rangee" style="gap:4px">${duree(s.minutes)}<button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" data-retirer-seance="${esc(s.id)}" aria-label="Retirer la séance du ${dateCourte(s.date)}">${icone("croix")}</button></span></div>`)
                  .join("")}<div><strong>Total</strong><strong>${duree(totalMinutes(p.seances))}</strong></div></div>`
              : `<p class="ui-note">Aucune séance notée.</p>`
          }
        </div>
      </div>
    </div>`;
}

async function redessiner() {
  section.innerHTML = await contenuPiece();
  afficherChrono();
}

let pret = false;
function preparer() {
  section.addEventListener("input", (e) => {
    const form = (e.target as Element).closest<HTMLFormElement>("#form-piece");
    if (!form || !piece) return;
    const d = new FormData(form);
    const n = (nom: string) => {
      const champ = form.elements.namedItem(nom) as HTMLInputElement;
      return champ.value.trim() ? lireNombre(champ, 0, 0, 100000) : null;
    };
    Object.assign(piece, {
      nom: String(d.get("nom") ?? "").trim(),
      essence: String(d.get("essence") ?? "").trim(),
      provenance: String(d.get("provenance") ?? "").trim(),
      hauteur: n("hauteur"),
      largeur: n("largeur"),
      diametreHaut: n("diametreHaut"),
      diametreBas: n("diametreBas"),
      epaisseur: n("epaisseur"),
      etape: String(d.get("etape")) as Etape,
      destination: String(d.get("destination")) as Piece["destination"],
      notes: String(d.get("notes") ?? ""),
    });
    const etat = section.querySelector("#etat-piece")!;
    etat.textContent = "Enregistrement…";
    clearTimeout(attente);
    const p = piece;
    attente = window.setTimeout(async () => {
      await sauver(p);
      etat.textContent = "Enregistré automatiquement.";
      section.querySelector("#t-piece")!.textContent = p.nom || "Pièce sans nom";
    }, 400);
  });
  section.addEventListener("change", async (e) => {
    const c = e.target as HTMLInputElement;
    if (c.id !== "ajout-photo" || !c.files?.[0] || !piece) return;
    const f = c.files[0];
    try {
      const blob = await compresser(f);
      const id = identifiant("photo");
      await ecrire("photos", { id, date: new Date().toISOString(), type: blob.type, donnees: blob });
      piece.photos.push(id);
      await sauver(piece);
      annoncer("Photo ajoutée.");
    } catch {
      annoncer("Cette image n’a pas pu être lue.");
    }
    await redessiner();
  });
  section.addEventListener("submit", async (e) => {
    const form = e.target as HTMLFormElement;
    if (form.id !== "form-seance" || !piece) return;
    e.preventDefault();
    const d = new FormData(form);
    const minutes = lireDuree(String(d.get("duree") ?? ""));
    const champ = form.elements.namedItem("duree") as HTMLInputElement;
    if (!minutes) {
      champ.setAttribute("aria-invalid", "true");
      champ.focus();
      annoncer("Durée illisible : écrivez par exemple « 1 h 30 » ou « 45 min ».");
      return;
    }
    piece.seances.push({ id: identifiant("seance"), date: String(d.get("date") || aujourdhui()), minutes });
    await sauver(piece);
    annoncer(`Séance de ${duree(minutes)} notée.`);
    await redessiner();
  });
  section.addEventListener("click", async (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b || !piece) return;
    const p = piece;
    if (b.id === "demarrer") {
      ecrireReglage("chrono", { piece: p.id, debut: Date.now() });
      afficherChrono();
    } else if (b.id === "arreter") {
      const c = chrono();
      ecrireReglage("chrono", null);
      if (c) {
        const minutes = Math.round((Date.now() - c.debut) / 60000);
        if (minutes >= 1) {
          p.seances.push({ id: identifiant("seance"), date: aujourdhui(), minutes });
          await sauver(p);
          annoncer(`Séance de ${duree(minutes)} notée.`);
        } else annoncer("Moins d’une minute : séance non notée.");
      }
      await redessiner();
    } else if (b.id === "supprimer-piece") {
      if (!(await confirmer(`Supprimer « ${p.nom || "cette pièce"} » ?`, "La pièce, ses photos et son journal seront retirés de cet appareil.", "Supprimer", true))) return;
      for (const id of p.photos) await supprimer("photos", id);
      await supprimer("pieces", p.id);
      if (chrono()?.piece === p.id) ecrireReglage("chrono", null);
      annoncer("Pièce supprimée.");
      location.hash = "#/carnet";
    } else if (b.dataset.retirerPhoto) {
      if (!(await confirmer("Retirer cette photo ?", "Elle sera supprimée de cet appareil.", "Retirer", true))) return;
      await supprimer("photos", b.dataset.retirerPhoto);
      p.photos = p.photos.filter((x) => x !== b.dataset.retirerPhoto);
      await sauver(p);
      await redessiner();
    } else if (b.dataset.retirerMotif) {
      p.motifs = p.motifs.filter((x) => x !== b.dataset.retirerMotif);
      await sauver(p);
      await redessiner();
    } else if (b.dataset.retirerFrise) {
      p.frises = p.frises.filter((x) => x !== b.dataset.retirerFrise);
      const f = await lire("frises", b.dataset.retirerFrise);
      if (f && f.piece === p.id) await ecrire("frises", { ...f, piece: null });
      await sauver(p);
      await redessiner();
    } else if (b.dataset.retirerSeance) {
      p.seances = p.seances.filter((s) => s.id !== b.dataset.retirerSeance);
      await sauver(p);
      await redessiner();
    }
  });
  pret = true;
}

export const vuePiece: Vue = {
  async afficher(s, params) {
    section = s;
    if (!pret) preparer();
    piece = (await lire("pieces", params[0] ?? "").catch(() => undefined)) ?? null;
    if (!piece) {
      section.innerHTML = `<a class="ui-btn ui-btn--link retour" href="#/carnet">${icone("retour")}Carnet</a><h1 id="t-piece">Pièce introuvable</h1><p>Elle a peut-être été supprimée.</p>`;
      return;
    }
    await redessiner();
  },
  quitter() {
    clearInterval(tic);
    liberer();
  },
};

// ---------- Ajouter au carnet (depuis une fiche, l’atelier ou l’aperçu) ----------

/** Demande la pièce : une existante ou une nouvelle (créée avec `nomNouvelle`). Rend null si l’on annule. */
async function choisirPiece(titre: string, nomNouvelle: string): Promise<Piece | null> {
  let pieces: Piece[] = [];
  try {
    pieces = (await lister("pieces")).sort((a, b) => b.modifie.localeCompare(a.modifie));
  } catch {
    annoncer("Le stockage de cet appareil n’est pas disponible.");
    return null;
  }
  let choix = pieces[0]?.id ?? "nouvelle";
  const r = await dialogue(
    `<h2>${esc(titre)}</h2>
     <fieldset class="ui-field cases" style="display:grid"><legend class="ui-label">Pièce</legend>
       ${pieces.map((p, i) => `<label class="case"><input type="radio" name="piece" value="${esc(p.id)}"${i === 0 ? " checked" : ""} />${esc(p.nom || "Pièce sans nom")} <span class="ui-note">${ETAPES[p.etape]}</span></label>`).join("")}
       <label class="case"><input type="radio" name="piece" value="nouvelle"${pieces.length ? "" : " checked"} />Nouvelle pièce</label>
     </fieldset>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Annuler</button><button class="ui-btn" value="ok">Ajouter</button></div>`,
    (d) => d.querySelectorAll<HTMLInputElement>("input[name=piece]").forEach((r) => r.addEventListener("change", () => (choix = r.value))),
  );
  if (r !== "ok") return null;
  const p = pieces.find((x) => x.id === choix);
  if (p) return p;
  const nouvelle = pieceVide();
  nouvelle.nom = nomNouvelle;
  return nouvelle;
}

export async function ajouterAuCarnet(type: "motif" | "frise", id: string): Promise<void> {
  const p = await choisirPiece("Ajouter au carnet", type === "motif" ? `Pièce avec ${motif(id)?.nom ?? "un motif"}` : "Nouvelle pièce");
  if (!p) return;
  const liste = type === "motif" ? p.motifs : p.frises;
  if (!liste.includes(id)) liste.push(id);
  if (type === "frise") {
    const f = await lire("frises", id);
    if (f) await ecrire("frises", { ...f, piece: p.id });
  }
  await sauver(p);
  annoncer(`Ajouté à « ${p.nom} ».`);
}

/** Range une image (aperçu composé) parmi les photos d’une pièce. */
export async function ajouterPhotoAuCarnet(image: Blob, legende: string): Promise<boolean> {
  const p = await choisirPiece("Enregistrer dans le carnet", "Nouvelle pièce");
  if (!p) return false;
  const id = identifiant("photo");
  await ecrire("photos", { id, date: new Date().toISOString(), type: image.type, donnees: image, legende });
  p.photos.push(id);
  await sauver(p);
  annoncer(`Image enregistrée dans « ${p.nom} ».`);
  return true;
}

// Réglages : calibrage de l’écran (008), sauvegarde et restauration (001), contenu privé chiffré (027).

import { CARTE, pxParMm } from "../coeur/divers";
import { aRetirer, dechiffrer, MotDePasseIncorrect } from "../coeur/prive";
import { bilanAjout } from "../coeur/ajout";
import { lireTexte, nomFichier } from "../coeur/sauvegarde";
import { definirPersonnels } from "../corpus";
import { annoncer, confirmer, esc, FINE, icone, nombre, telecharger } from "../outils";
import { ajouter, contenusFichier, ecrireEnLot, ecrireReglage, exporter, identifiants, lister, type NomMagasin, reglage, restaurer } from "../stockage";
import { abonnerMaj, appliquerMaj, etatMaj, majOccupee, rechercherMaj, TEXTES_MAJ } from "../maj";
import type { MonMotif } from "../types";
import type { Vue } from "./vue";

export interface Calibrage {
  largeurPx: number;
  date: string;
  ecran: string;
}

export function signatureEcran(): string {
  return `${screen.width}×${screen.height}@${Math.round(devicePixelRatio * 100) / 100}`;
}

export function calibrage(): Calibrage | null {
  const c = reglage<Calibrage | null>("calibrage", null);
  return c && c.largeurPx > 0 ? c : null;
}

/** Sur un écran trop étroit pour la carte couchée, le cadre est dessiné debout (grand côté vertical). */
function debout(largeurPx: number): boolean {
  return innerWidth < largeurPx + 80;
}

function tailleCadre(largeurPx: number): string {
  const court = (largeurPx * CARTE.h) / CARTE.l;
  return debout(largeurPx) ? `width:${court}px;height:${largeurPx}px` : `width:${largeurPx}px;height:${court}px`;
}

function contenu(): string {
  const c = calibrage();
  const largeur = c?.largeurPx ?? Math.round((CARTE.l * 96) / 25.4);
  return `
    <div class="tete-vue"><div><h1 id="t-reglages">Réglages</h1><p class="ui-note">Taille réelle à l’écran et copie de vos données.</p></div></div>
    <div class="reperes">
      <div class="ui-card pile" id="calibrer">
        <h2>Calibrer l’écran</h2>
        <p class="ui-note">Pour le calque à l’échelle : posez une carte bancaire (ou toute carte au format ISO, 85,60${FINE}×${FINE}53,98${" "}mm) sur le cadre, puis ajustez-le à ses bords. Le réglage vaut pour cet appareil.</p>
        <p class="ui-note" id="consigne-debout"${debout(largeur) ? "" : " hidden"}>Écran étroit : posez la carte debout, grand côté à la verticale.</p>
        <div class="carte-calibrage" id="cadre" style="${tailleCadre(largeur)}">85,60${FINE}×${FINE}53,98${" "}mm</div>
        <div class="rangee">
          <button class="ui-btn ui-btn--outline ui-btn--icon" type="button" data-pas="-1" aria-label="Rétrécir le cadre">−</button>
          <input type="range" id="curseur" min="120" max="900" step="0.5" value="${largeur}" aria-label="Largeur du cadre" style="flex:1 1 160px;width:auto" />
          <button class="ui-btn ui-btn--outline ui-btn--icon" type="button" data-pas="1" aria-label="Agrandir le cadre">+</button>
        </div>
        <p class="ui-note" id="etat-calibrage">${c ? `Calibré le ${esc(new Date(c.date).toLocaleDateString("fr-FR"))} : ${nombre(pxParMm(c.largeurPx), 2)} points par millimètre.${c.ecran !== signatureEcran() ? " L’écran a changé depuis : vérifiez le cadre." : ""}` : "Pas encore calibré."}</p>
        <div class="rangee"><button class="ui-btn" type="button" id="valider-calibrage">${icone("coche")}Enregistrer le calibrage</button></div>
      </div>
      <div class="ui-card pile">
        <h2>Sauvegarde</h2>
        <p class="ui-note">Mes motifs, frises, carnet (photos comprises) et profondeurs, dans un seul fichier à garder où vous voulez. Rien n’est envoyé. « Ajouter » verse un fichier dans vos données sans rien effacer ; « Restaurer » les remplace.</p>
        <div class="rangee">
          <button class="ui-btn" type="button" id="sauvegarder">${icone("telecharger")}Sauvegarder</button>
          <label class="ui-btn ui-btn--outline">${icone("plus")}Ajouter depuis un fichier<input type="file" id="ajouter-fichier" accept=".json,application/json" class="sr-only" /></label>
          <label class="ui-btn ui-btn--outline">${icone("envoyer")}Restaurer<input type="file" id="restaurer" accept=".json,application/json" class="sr-only" /></label>
        </div>
        <p class="ui-note" id="etat-sauvegarde"></p>
      </div>
      <form class="ui-card pile" id="prive" autocomplete="off">
        <h2>Contenu privé</h2>
        <p class="ui-note">Motifs d’usage personnel, gardés chiffrés. Avec le mot de passe, ils rejoignent Mes motifs sur cet appareil, sans rien envoyer.</p>
        <label class="ui-label" for="mot-de-passe">Mot de passe</label>
        <input class="ui-input" type="password" id="mot-de-passe" required autocomplete="current-password" spellcheck="false" />
        <div class="rangee">
          <button class="ui-btn" type="submit" id="deverrouiller">${icone("cadenas")}Déverrouiller</button>
          <button class="ui-btn ui-btn--outline" type="button" id="retirer-prive">${icone("poubelle")}Retirer</button>
        </div>
        <div class="chargement-prive" id="chargement-prive" hidden><span class="roue" aria-hidden="true"></span><span class="ui-note" id="etape-prive" role="status"></span></div>
        <p class="ui-note" id="etat-prive" role="status"></p>
      </form>
      <div class="ui-card pile">
        <h2>Version</h2>
        <div class="rangee"><button class="ui-btn ui-btn--outline" type="button" id="maj-rechercher">Rechercher une mise à jour</button></div>
        <p class="ui-note" id="maj-etat" role="status"></p>
      </div>
    </div>`;
}

/** Version (spec 034) : l’écran est redessiné à chaque visite, un seul abonnement suit le bouton affiché. */
function afficherMaj() {
  const bouton = document.querySelector<HTMLButtonElement>("#maj-rechercher");
  if (!bouton) return;
  const etat = etatMaj();
  bouton.textContent = etat === "prete" ? "Mettre à jour" : "Rechercher une mise à jour";
  bouton.classList.toggle("ui-btn--outline", etat !== "prete");
  bouton.setAttribute("aria-disabled", String(majOccupee(etat)));
  document.querySelector("#maj-etat")!.textContent = TEXTES_MAJ[etat];
}
abonnerMaj(afficherMaj);

export const vueReglages: Vue = {
  afficher(section, params) {
    section.innerHTML = contenu();
    afficherMaj();
    section.querySelector("#maj-rechercher")!.addEventListener("click", () => void (etatMaj() === "prete" ? appliquerMaj() : rechercherMaj()));
    const cadre = section.querySelector<HTMLElement>("#cadre")!;
    const curseur = section.querySelector<HTMLInputElement>("#curseur")!;
    const regler = (l: number) => {
      const v = Math.min(900, Math.max(120, l));
      curseur.value = String(v);
      cadre.setAttribute("style", tailleCadre(v));
      section.querySelector<HTMLElement>("#consigne-debout")!.hidden = !debout(v);
    };
    curseur.addEventListener("input", () => regler(Number(curseur.value)));
    section.querySelectorAll<HTMLButtonElement>("[data-pas]").forEach((b) => b.addEventListener("click", () => regler(Number(curseur.value) + Number(b.dataset.pas) * 0.5)));
    section.querySelector("#valider-calibrage")!.addEventListener("click", () => {
      const c: Calibrage = { largeurPx: Number(curseur.value), date: new Date().toISOString(), ecran: signatureEcran() };
      ecrireReglage("calibrage", c);
      section.querySelector("#etat-calibrage")!.textContent = `Calibré : ${nombre(pxParMm(c.largeurPx), 2)} points par millimètre.`;
      annoncer("Calibrage enregistré.");
      const retour = sessionStorage.getItem("motifs:apres-calibrage");
      if (retour) {
        sessionStorage.removeItem("motifs:apres-calibrage");
        location.hash = retour;
      }
    });
    section.querySelector("#sauvegarder")!.addEventListener("click", async () => {
      const etat = section.querySelector("#etat-sauvegarde")!;
      try {
        const f = await exporter();
        telecharger(new Blob([JSON.stringify(f)], { type: "application/json" }), nomFichier());
        etat.textContent = `Fichier préparé : ${f.mesMotifs.length} motif(s), ${f.frises.length} frise(s), ${f.pieces.length} pièce(s), ${f.photos.length} photo(s).`;
      } catch (e) {
        etat.textContent = `La sauvegarde a échoué : ${(e as Error).message}`;
      }
    });
    section.querySelector<HTMLInputElement>("#ajouter-fichier")!.addEventListener("change", async (e) => {
      const champ = e.target as HTMLInputElement;
      const fichier = champ.files?.[0];
      champ.value = "";
      if (!fichier) return;
      const etat = section.querySelector("#etat-sauvegarde")!;
      const v = lireTexte(await fichier.text());
      if (!v.ok) {
        etat.textContent = `Fichier refusé, rien n’a été modifié : ${v.raison}`;
        return;
      }
      const f = v.fichier;
      const deja = await identifiants();
      const contenus = contenusFichier(f);
      let nouveaux = 0;
      let misAJour = 0;
      for (const [nom, elements] of Object.entries(contenus) as [NomMagasin, { id: string }[]][]) {
        const b = bilanAjout(deja[nom], elements);
        nouveaux += b.nouveaux;
        misAJour += b.misAJour;
      }
      const ok = await confirmer(
        "Ajouter ce fichier ?",
        `${nouveaux} élément(s) nouveau(x)${misAJour ? ` et ${misAJour} mis à jour` : ""}, dont ${f.mesMotifs.length} motif(s). Vos autres données restent.`,
        "Ajouter",
      );
      if (!ok) return;
      try {
        await ajouter(f);
        definirPersonnels(await lister("mesMotifs"));
        const bilan = `Fichier ajouté : ${nouveaux} nouveau(x)${misAJour ? `, ${misAJour} mis à jour` : ""}.`;
        etat.textContent = bilan;
        annoncer(bilan);
      } catch (err) {
        etat.textContent = `L’ajout a échoué, vos données n’ont pas changé : ${(err as Error).message}`;
      }
    });
    section.querySelector<HTMLInputElement>("#restaurer")!.addEventListener("change", async (e) => {
      const champ = e.target as HTMLInputElement;
      const fichier = champ.files?.[0];
      champ.value = "";
      if (!fichier) return;
      const etat = section.querySelector("#etat-sauvegarde")!;
      const v = lireTexte(await fichier.text());
      if (!v.ok) {
        etat.textContent = `Fichier refusé, rien n’a été modifié : ${v.raison}`;
        return;
      }
      const f = v.fichier;
      const ok = await confirmer(
        "Restaurer cette sauvegarde ?",
        `Elle remplace toutes vos données actuelles par celles du ${f.date ? new Date(f.date).toLocaleDateString("fr-FR") : "fichier"} : ${f.mesMotifs.length} motif(s), ${f.frises.length} frise(s), ${f.pieces.length} pièce(s), ${f.photos.length} photo(s).`,
        "Restaurer",
        true,
      );
      if (!ok) return;
      try {
        await restaurer(f);
        definirPersonnels(await lister("mesMotifs"));
        etat.textContent = "Sauvegarde restaurée.";
        annoncer("Sauvegarde restaurée.");
      } catch (err) {
        etat.textContent = `La restauration a échoué, vos données n’ont pas changé : ${(err as Error).message}`;
      }
    });
    const etatPrive = section.querySelector("#etat-prive")!;
    section.querySelector<HTMLFormElement>("#prive")!.addEventListener("submit", async (e) => {
      e.preventDefault();
      const champ = section.querySelector<HTMLInputElement>("#mot-de-passe")!;
      const bouton = section.querySelector<HTMLButtonElement>("#deverrouiller")!;
      const chargement = section.querySelector<HTMLElement>("#chargement-prive")!;
      const etape = (texte: string) => {
        section.querySelector("#etape-prive")!.textContent = texte;
        etatPrive.textContent = "";
      };
      bouton.disabled = true;
      chargement.hidden = false;
      try {
        etape("Téléchargement du contenu chiffré (14 Mo environ)…");
        const reponse = await fetch("prive/patutiki.bin", { cache: "no-store" });
        if (!reponse.ok) throw new Error("fichier introuvable (connexion ?)");
        const octets = new Uint8Array(await reponse.arrayBuffer());
        etape("Déchiffrement… jusqu’à une vingtaine de secondes sur un téléphone.");
        const contenu = (await dechiffrer(octets, champ.value)) as { mesMotifs: MonMotif[] };
        etape(`Enregistrement de ${contenu.mesMotifs.length} motifs…`);
        // Les motifs privés qui ont quitté le paquet depuis la dernière fois quittent aussi l’appareil.
        const presents = new Set(contenu.mesMotifs.map((m) => m.id));
        const perimes = aRetirer(await lister("mesMotifs")).filter((id) => !presents.has(id));
        await ecrireEnLot("mesMotifs", contenu.mesMotifs, perimes);
        definirPersonnels(await lister("mesMotifs"));
        champ.value = "";
        etatPrive.textContent = `${contenu.mesMotifs.length} motifs ajoutés à Mes motifs.`;
        annoncer(etatPrive.textContent);
      } catch (err) {
        etatPrive.textContent = err instanceof MotDePasseIncorrect ? "Mot de passe incorrect." : `Le déverrouillage a échoué : ${(err as Error).message}`;
      } finally {
        bouton.disabled = false;
        chargement.hidden = true;
      }
    });
    section.querySelector("#retirer-prive")!.addEventListener("click", async () => {
      const ids = aRetirer(await lister("mesMotifs"));
      if (!ids.length) {
        etatPrive.textContent = "Aucun motif privé sur cet appareil.";
        return;
      }
      if (!(await confirmer("Retirer le contenu privé ?", `${ids.length} motifs quittent Mes motifs sur cet appareil. Vos autres motifs restent.`, "Retirer", true))) return;
      await ecrireEnLot("mesMotifs", [], ids);
      definirPersonnels(await lister("mesMotifs"));
      etatPrive.textContent = `${ids.length} motifs retirés.`;
      annoncer(etatPrive.textContent);
    });
    if (params[0] === "calibrer") section.querySelector<HTMLElement>("#calibrer")?.scrollIntoView();
    if (params[0] === "prive") {
      section.querySelector<HTMLElement>("#prive")?.scrollIntoView();
      setTimeout(() => section.querySelector<HTMLInputElement>("#mot-de-passe")?.focus({ preventScroll: true }), 50);
    }
  },
};

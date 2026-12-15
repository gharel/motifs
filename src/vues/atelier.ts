// Atelier (specs 005, 006, 018, 032) : composer une frise et l’enrouler sur la pièce, ou composer une
// pièce de tatouage ; un parcours en étapes, enregistrer, partager.

import { analyser, deformer, transformer, versSvg } from "../coeur/chemin";
import { decoderFrise, encoderFrise } from "../coeur/divers";
import { AIRES, airesDe, estDuCorpus, motif, phraseMelange, svgMotif } from "../corpus";
import { composerFrise, dessinFrise, enrouler, ENROULEMENT_PAR_DEFAUT, svgDessin, type Enroulement, type ResultatEnroulement } from "../dessin";
import { ecrireFriseCourante, friseCourante, FRISE_VIDE, MAX_SEQUENCE, type FriseCourante } from "../etat-atelier";
import { annoncer, confirmer, dateCourte, demanderNom, dialogue, esc, FINE, icone, identifiant, lireNombre, mm, pluriel } from "../outils";
import { ecrire, ecrireReglage, lire, lister, reglage, supprimer } from "../stockage";
import type { Frise, Symetrie } from "../types";
import { ajouterAuCarnet } from "./carnet";
import { champ, etape, radio } from "./atelier-ui";
import { choisirUnMotif } from "./choix-motif";
import { afficherTatouage, hasardTatouage, tatouageAEnregistrerMotifs, clicTatouage, composantTatouage, ouvrirTatouage, saisieTatouage, toucheTatouage, tatouageAEnregistrer, nouveauTatouage, pointeurTatouage } from "./atelier-tatouage";
import { friseDeco } from "./frise-deco";
import { demanderHasard } from "./hasard";
import { friseAuHasard, graine } from "../coeur/hasard";
import type { Vue } from "./vue";

let section: HTMLElement;
let f: FriseCourante = { ...FRISE_VIDE };
let e: Enroulement = { ...ENROULEMENT_PAR_DEFAUT };
let rotation = 20;
/** Frise sur une pièce, ou pièce de tatouage (spec 032). */
let type: "frise" | "tatouage" = "frise";
/** Étapes ouvertes ; une étape terminée se replie en une ligne de résumé. */
let ouvertes = new Set<number>([1, 2, 3, 4]);

export function enroulementCourant(): Enroulement {
  return { ...ENROULEMENT_PAR_DEFAUT, ...reglage<Partial<Enroulement>>("enroulement", {}) };
}

function sauver() {
  ecrireFriseCourante(f);
  ecrireReglage("enroulement", e);
}

const enAvance = () => f.symetrie !== FRISE_VIDE.symetrie || f.filets !== FRISE_VIDE.filets || f.negatif || f.epaisseurFilet !== FRISE_VIDE.epaisseurFilet || f.ecartFilet !== FRISE_VIDE.ecartFilet;

function resumeMotifs(): string {
  const noms = f.sequence.map((id) => motif(id)?.nom).filter(Boolean) as string[];
  return noms.length ? `${pluriel(noms.length, "motif")} : ${noms.join(", ")}` : "Aucun motif";
}

function resumeBande(): string {
  const sym = { translation: "", miroir: ", miroir", retournement: ", retournement", "demi-tour": ", demi-tour" }[f.symetrie];
  const rep = f.mode === "repetitions" ? pluriel(f.repetitions, "passage") : `${mm(f.longueur, 0)} de long`;
  return `Bande de ${mm(f.hauteur, 0)}, ${rep}${sym}${f.negatif ? ", en négatif" : ""}`;
}

function resumePiece(): string {
  if (!e.posee) return "À plat : posez-la sur une pièce ronde pour la faire tomber juste";
  if (e.forme === "cylindre") return `Cylindre de ${mm(e.saisie === "diametre" ? e.diametre : e.circonference / Math.PI, 0)} de diamètre`;
  if (e.forme === "cone") return `Cône de ${mm(e.dHaut, 0)} à ${mm(e.dBas, 0)}, ${mm(e.hauteurBande, 0)} de haut`;
  return `Profil mesuré, ${pluriel(e.mesures.length, "mesure")}`;
}

function etapeMotifs(): string {
  const seq = f.sequence
    .map((id, i) => {
      const m = motif(id);
      if (!m) return "";
      return `<span class="element"><span class="mini">${svgMotif(m)}</span><span>${esc(m.nom)}</span>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-deplacer="${i}" data-sens="-1" aria-label="Avancer ${esc(m.nom)}" ${i === 0 ? "disabled" : ""}>${icone("gauche")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-deplacer="${i}" data-sens="1" aria-label="Reculer ${esc(m.nom)}" ${i === f.sequence.length - 1 ? "disabled" : ""}>${icone("droite")}</button>
        <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-retirer="${i}" aria-label="Retirer ${esc(m.nom)}">${icone("croix")}</button></span>`;
    })
    .join("");
  return `
    ${seq ? `<div class="sequence">${seq}</div>` : `<p class="ui-note">Jusqu’à ${MAX_SEQUENCE} motifs, répétés dans l’ordre.</p>`}
    <div class="rangee">
      <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="ajouter-motif" ${f.sequence.length >= MAX_SEQUENCE ? "disabled" : ""}>${icone("plus")}Ajouter un motif (${f.sequence.length}/${MAX_SEQUENCE})</button>
      ${f.sequence.length ? "" : `<a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/catalogue">${icone("catalogue")}Parcourir le catalogue</a>`}
    </div>`;
}

function etapeBande(): string {
  return `
    <div class="champ-ligne">${champ("hauteur", "Hauteur de bande", f.hauteur, "mm", 'min="5" max="1000" step="1"')}${champ("espacement", "Espacement", f.espacement)}</div>
    <div class="ui-field"><span class="ui-label">Répétition</span>${radio("mode", [["repetitions", "Nombre de passages"], ["longueur", "Longueur voulue"]], f.mode, "Répétition")}</div>
    ${f.mode === "repetitions" ? champ("repetitions", "Passages de la séquence", f.repetitions, "fois", 'min="1" max="60" step="1"') : champ("longueur", "Longueur de la frise", f.longueur, "mm", 'min="10" step="1"')}
    <details class="plus-reglages"${enAvance() ? " open" : ""}><summary>Plus de réglages <span class="ui-note">symétrie, filets, négatif</span></summary>
      <div class="champs">
      <div class="ui-field"><span class="ui-label">Symétrie (un motif sur deux)</span>${radio("symetrie", [["translation", "Translation"], ["miroir", "Miroir"], ["retournement", "Retournement"], ["demi-tour", "Demi-tour"]], f.symetrie, "Symétrie")}</div>
      <div class="ui-field"><span class="ui-label">Filets de bordure</span>${radio("filets", [["0", "Aucun"], ["1", "Un"], ["2", "Deux"]], String(f.filets), "Filets de bordure")}</div>
      ${f.filets ? `<div class="champ-ligne">${champ("epaisseurFilet", "Épaisseur", f.epaisseurFilet, "mm", 'min="0.2" step="0.1"')}${champ("ecartFilet", f.filets === 2 ? "Écart" : "Écart au motif", f.ecartFilet, "mm", 'min="0" step="0.1"')}</div>` : ""}
      <label class="rangee" style="justify-content:space-between"><span class="ui-label">Négatif (fond plein, motifs en réserve)</span><input class="ui-switch" type="checkbox" role="switch" id="negatif" ${f.negatif ? "checked" : ""} /></label>
      </div>
    </details>`;
}

function etapePiece(): string {
  let champs = "";
  if (!e.posee) champs = `<p class="ui-note">La frise reste à plat. Choisissez la forme de la pièce pour qu’elle tombe juste à la jointure.</p>`;
  else if (e.forme === "cylindre") {
    const diam = e.saisie === "diametre";
    champs = `<div class="ui-field"><span class="rangee entre"><label class="ui-label" for="${diam ? "diametre" : "circonference"}">${diam ? "Diamètre de la pièce" : "Tour mesuré au ruban"}</label>
        <button class="ui-btn ui-btn--link ui-btn--sm" type="button" id="bascule-saisie">${diam ? "Mesurer plutôt le tour" : "Saisir plutôt le diamètre"}</button></span>
        <span class="unite"><input class="ui-input" id="${diam ? "diametre" : "circonference"}" type="number" inputmode="decimal" min="0" step="0.5" value="${Math.round((diam ? e.diametre : e.circonference) * 100) / 100}" /><span>mm</span></span></div>
      <div class="ui-field"><span class="ui-label">Pour tomber juste, ajuster</span>${radio("ajustement", [["espacement", "L’espacement"], ["echelle", "L’échelle"]], e.ajustement, "Ajustement")}</div>
      <p class="phrase-jointure" id="phrase-jointure" aria-live="polite"></p>`;
  } else if (e.forme === "cone")
    champs = `<div class="champ-ligne trois">${champ("dHaut", "Ø en haut", e.dHaut)}${champ("dBas", "Ø en bas", e.dBas)}${champ("hauteurBande", "Hauteur", e.hauteurBande)}</div>
      <p class="ui-note">Hauteur de la bande mesurée le long de l’axe de la pièce ; la frise y est mise à l’échelle.</p>`;
  else
    champs = `<p class="ui-note">Relevez 2 à 8 diamètres, chacun à sa hauteur depuis le bas de la zone à décorer.</p>
      <div class="mesures-profil">${e.mesures
        .map(
          (m, i) => `<div class="ligne">${champ(`p-h-${i}`, `Hauteur ${i + 1}`, m.hauteur, "mm", 'min="0" step="1"')}${champ(`p-d-${i}`, "Diamètre", m.diametre, "mm", 'min="1" step="0.5"')}
          <button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-retirer-mesure="${i}" aria-label="Retirer la mesure ${i + 1}" ${e.mesures.length <= 2 ? "disabled" : ""}>${icone("croix")}</button></div>`,
        )
        .join("")}</div>
      <button class="ui-btn ui-btn--ghost ui-btn--sm" type="button" id="ajouter-mesure" style="justify-self:start" ${e.mesures.length >= 8 ? "disabled" : ""}>${icone("plus")}Ajouter une mesure</button>`;
  return `${radio("forme", [["plat", "À plat"], ["cylindre", "Cylindre"], ["cone", "Cône"], ["profil", "Profil mesuré"]], e.posee ? e.forme : "plat", "Forme de la pièce")}${champs}`;
}

function etapeSortie(): string {
  const cible = e.posee ? "developpe" : "frise";
  return `<div class="rangee">
      <a class="ui-btn" href="#/gabarit/${cible}">${icone("telecharger")}${e.posee ? "Gabarit du développé" : "Gabarit à l’échelle"}</a>
      <a class="ui-btn ui-btn--outline" href="#/calque/${cible}">${e.posee ? "Calque du développé" : "Calque"}</a>
      <a class="ui-btn ui-btn--ghost" href="#/profondeurs/frise">${icone("couches")}Niveaux de profondeur</a>
      <a class="ui-btn ui-btn--ghost" href="#/apercu/frise">${icone("oeil")}Aperçu sur photo</a>
    </div>`;
}

function etapesFrise(): string {
  const a = f.sequence.length > 0;
  const manque = "Ajoutez d’abord un motif";
  return [
    etape(1, "Motifs", resumeMotifs(), etapeMotifs(), true, ouvertes.has(1)),
    etape(2, "Bande", a ? resumeBande() : manque, a ? etapeBande() : "", a, ouvertes.has(2)),
    etape(3, "Pièce", a ? resumePiece() : manque, a ? etapePiece() : "", a, ouvertes.has(3)),
    etape(4, "Sortie", a ? "Gabarit à imprimer, calque, profondeurs, aperçu" : manque, a ? etapeSortie() : "", a, ouvertes.has(4)),
  ].join("");
}

function apercusFrise(): string {
  return `
    ${f.nom ? `<p><strong>${esc(f.nom)}</strong></p>` : ""}
    <div class="ui-alert alerte-usage" role="note" id="melange" hidden></div>
    <div class="apercu-frise" id="frise" role="img" aria-label="Aperçu de la frise" tabindex="0"></div>
    <p class="ui-note" id="longueur-frise"></p>
    <div class="pile" id="sur-piece" hidden>
      <div class="mesures" id="mesures"></div>
      <div class="developpe" id="developpe" role="img" aria-label="Développé à plat de la frise enroulée"></div>
      <div class="piece-3d"><div id="piece-3d" role="img" aria-label="Aperçu de la frise posée sur la pièce, vue de face"></div>
        <label class="ui-field curseur"><span class="ui-label">Tourner la pièce</span><input type="range" id="rotation" min="0" max="360" value="${rotation}" /></label></div>
    </div>`;
}

function contenu(): string {
  return `
    <div class="tete-vue"><div><h1 id="t-atelier">Atelier</h1><p class="ui-note">${type === "frise" ? "Composer une frise, puis l’enrouler sur la pièce." : "Composer une pièce de tatouage, puis la remettre à l’échelle au tatoueur."}</p></div>
      <div class="rangee">
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="hasard">${icone("hasard")}Au hasard</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="mes-frises">${icone("livre")}Mes compositions</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="enregistrer">${icone("enregistrer")}Enregistrer</button>
        ${type === "frise" ? `<button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="partager">${icone("lien")}Partager le lien</button>` : ""}
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="nouvelle">${icone("plus")}${type === "frise" ? "Nouvelle frise" : "Nouvelle pièce"}</button>
      </div></div>
    ${radio("type", [["frise", "Frise sur une pièce"], ["tatouage", "Pièce de tatouage"]], type, "Que composer ?").replace('class="ui-tabs"', 'class="ui-tabs choix-type"')}
    <div class="atelier">
      <div class="etapes" id="etapes"></div>
      <div class="pile apercus" id="apercus"></div>
    </div>`;
}

/** Aperçu de face d’une pièce de révolution, frise posée, tournée de `rot` degrés. */
export function svgPiece(res: ResultatEnroulement, rot: number): string {
  const { c, seq } = res.frise;
  const bandes = res.secteurs;
  const H = c.hauteur;
  const hTotale = bandes.reduce((t, b) => t + b.hauteur, 0);
  // Rayon le long de l’axe : interpolation dans la bande concernée.
  const rayon = (y: number) => {
    let reste = (y / H) * hTotale;
    for (const b of bandes) {
      if (reste <= b.hauteur + 1e-9) return (b.dHaut + (b.dBas - b.dHaut) * (reste / b.hauteur)) / 2;
      reste -= b.hauteur;
    }
    return bandes[bandes.length - 1].dBas / 2;
  };
  const ky = hTotale / H;
  const phi = (x: number) => (2 * Math.PI * x) / c.longueur + (rot * Math.PI) / 180;
  const proj = (x: number, y: number): [number, number] => {
    const a = phi(x), r = rayon(y);
    const s = Math.cos(a) < 0 ? Math.sign(Math.sin(a)) : Math.sin(a);
    return [r * s, y * ky];
  };
  let corps = "";
  for (const p of c.placements) {
    const centre = phi(p.x + p.largeur / 2);
    if (Math.cos(centre) < 0.05) continue;
    const m = seq.find((x) => x.id === p.id)!;
    const cmds = deformer(transformer(analyser(m.trace.d), p.matrice), proj, 2, 0.4);
    corps += `<path d="${versSvg(cmds)}" fill-rule="${m.trace.remplissage}" fill="var(--encre)" opacity="${(0.55 + 0.45 * Math.cos(centre)).toFixed(2)}"/>`;
  }
  for (const fl of c.filets) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 40; i++) pts.push(proj(c.longueur * (-0.25 + (0.5 * i) / 40) - (rot / 360) * c.longueur, fl.y + fl.epaisseur / 2));
    corps += `<path d="M${pts.map((q) => q.map((v) => v.toFixed(2)).join(" ")).join("L")}" fill="none" stroke="var(--encre)" stroke-width="${fl.epaisseur}"/>`;
  }
  const n = 24, gauche: string[] = [], droite: string[] = [];
  for (let i = 0; i <= n; i++) {
    const y = (H * i) / n, r = rayon(y);
    gauche.push(`${(-r).toFixed(2)} ${(y * ky).toFixed(2)}`);
    droite.unshift(`${r.toFixed(2)} ${(y * ky).toFixed(2)}`);
  }
  const rMax = Math.max(...bandes.flatMap((b) => [b.dHaut, b.dBas])) / 2;
  const silhouette = `<path d="M${gauche.join("L")}L${droite.join("L")}Z" fill="var(--papier)" stroke="var(--muted-foreground)" stroke-width="0.6"/>`;
  return `<svg viewBox="${-rMax - 4} -4 ${2 * rMax + 8} ${hTotale + 8}">${silhouette}${corps}</svg>`;
}

function dessiner() {
  if (type === "tatouage") return afficherTatouage(section);
  section.querySelector("#etapes")!.innerHTML = etapesFrise();
  section.querySelector("#apercus")!.innerHTML = apercusFrise();
  dessinerApercus();
}

function majResumes() {
  const r = (n: number, t: string) => {
    const z = section.querySelector(`#resume-${n}`);
    if (z && f.sequence.length) z.textContent = t;
  };
  r(1, resumeMotifs());
  r(2, resumeBande());
  r(3, resumePiece());
}

function dessinerApercus() {
  const melange = phraseMelange(airesDe(f.sequence));
  const zoneMelange = section.querySelector<HTMLElement>("#melange")!;
  zoneMelange.hidden = !melange;
  if (melange) zoneMelange.innerHTML = `${icone("alerte")}<div class="ui-alert__title">${esc(melange)}</div><div class="ui-alert__description">Rien ne l’empêche, mais chaque motif garde son origine : le gabarit cite chacun. <a href="#/reperes">Pourquoi c’est signalé</a></div>`;
  const frise = section.querySelector<HTMLElement>("#frise")!;
  const note = section.querySelector<HTMLElement>("#longueur-frise")!;
  if (f.sequence.length) {
    frise.setAttribute("role", "img");
    frise.tabIndex = 0;
  } else {
    frise.removeAttribute("role");
    frise.removeAttribute("tabindex");
  }
  if (!f.sequence.length) {
    frise.innerHTML = `<div class="frise-vide">${friseDeco("filigrane", 7)}<p class="ui-note">Ajoutez jusqu’à six motifs : la frise se compose ici, prête à enrouler sur la pièce.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">${icone("catalogue")}Choisir dans le catalogue</a></div>`;
    note.textContent = "";
    section.querySelector<HTMLElement>("#sur-piece")!.hidden = true;
    return;
  }
  const d = dessinFrise(f);
  frise.innerHTML = svgDessin(d, { ecran: true });
  const { c } = composerFrise(f);
  const aires = airesDe(f.sequence).map((a) => AIRES[a].nom);
  note.textContent = `Longueur${FINE}: ${mm(c.longueur)} pour ${pluriel(c.placements.length, "motif")}, hauteur ${mm(c.hauteur)}${f.mode === "longueur" ? `, espacement ajusté à ${mm(c.placements.length > 1 ? c.placements[1].x - c.placements[0].x - c.placements[0].largeur : f.espacement)}` : ""}. ${aires.length === 1 ? `${aires[0]} seulement.` : ""}`;
  majResumes();
  const surPiece = section.querySelector<HTMLElement>("#sur-piece")!;
  surPiece.hidden = !e.posee;
  if (!e.posee) return;
  const res = enrouler(f, e);
  const zoneMesures = section.querySelector("#mesures")!;
  const dev = section.querySelector("#developpe")!;
  const piece = section.querySelector("#piece-3d")!;
  const phrase = section.querySelector("#phrase-jointure");
  if (phrase) phrase.textContent = res?.phrase ?? "";
  if (!res) {
    zoneMesures.innerHTML = `<p class="ui-note">Mesures incomplètes : renseignez des diamètres et une hauteur positifs.</p>`;
    dev.innerHTML = "";
    piece.innerHTML = "";
    return;
  }
  zoneMesures.innerHTML = res.mesures.map(([v, l]) => `<div class="mesure"><div class="v">${esc(v)}</div><div class="l">${esc(l)}</div></div>`).join("");
  dev.innerHTML = svgDessin(res.dessin, { ecran: true, marge: 4 });
  piece.innerHTML = svgPiece(res, rotation);
}

async function choisirMotif() {
  const id = await choisirUnMotif();
  if (id && f.sequence.length < MAX_SEQUENCE) {
    if (!f.sequence.length) ouvertes = new Set([1, 2, 3, 4]);
    f.sequence = [...f.sequence, id];
    sauver();
    dessiner();
    section.querySelector<HTMLElement>("#ajouter-motif")?.focus();
  }
}

async function enregistrer(): Promise<string | null> {
  if (type === "tatouage") {
    const t = tatouageAEnregistrer();
    if (!t) return null;
    const nom = await demanderNom("Enregistrer la pièce", t.nom, "Avant-bras de Teiki");
    if (!nom) return null;
    const id = t.id ?? identifiant("frise");
    const existante = (await lister("frises")).find((x) => x.id === id);
    await ecrire("frises", { ...FRISE_VIDE, id, nom, sequence: t.motifs, type: "tatouage", tatouage: t.piece, piece: existante?.piece ?? null, modifie: new Date().toISOString() });
    ouvrirTatouage(t.piece, id, nom);
    annoncer(`Pièce «${FINE}${nom}${FINE}» enregistrée.`);
    rendre();
    return id;
  }
  if (!f.sequence.length) {
    annoncer("Ajoutez au moins un motif avant d’enregistrer.");
    return null;
  }
  const nom = await demanderNom("Enregistrer la frise", f.nom, "Frise du tiki de jardin");
  if (!nom) return null;
  const id = f.id ?? identifiant("frise");
  const existante = (await lister("frises")).find((x) => x.id === id);
  const frise: Frise = {
    ...f,
    id,
    nom,
    type: "frise",
    piece: existante?.piece ?? null,
    modifie: new Date().toISOString(),
  };
  await ecrire("frises", frise);
  f = { ...f, id, nom };
  sauver();
  annoncer(`Frise «${FINE}${nom}${FINE}» enregistrée.`);
  rendre();
  return id;
}

/** Ouvre une composition enregistrée : frise ou pièce de tatouage. */
function ouvrir(x: Frise) {
  if (x.type === "tatouage" && x.tatouage) {
    ouvrirTatouage(x.tatouage, x.id, x.nom);
    changerType("tatouage");
  } else {
    f = { ...FRISE_VIDE, ...x };
    sauver();
    ouvertes = new Set([2, 3, 4]);
    changerType("frise");
  }
}

async function mesFrises() {
  const frises = (await lister("frises")).sort((a, b) => b.modifie.localeCompare(a.modifie));
  const choix = await dialogue(
    `<h2>Mes compositions</h2>
     ${
       frises.length
         ? `<div class="pile-serree">${frises
             .map(
               (x) => `<div class="rangee" style="justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:8px">
                 <div><strong>${esc(x.nom)}</strong><div class="cite">${x.type === "tatouage" ? "Pièce de tatouage" : "Frise"} · ${pluriel(x.sequence.length, "motif")} · ${esc(dateCourte(x.modifie))}</div></div>
                 <div class="rangee"><button class="ui-btn ui-btn--sm" value="ouvrir:${esc(x.id)}">Ouvrir</button><button class="ui-btn ui-btn--ghost ui-btn--sm" value="lier:${esc(x.id)}">Au carnet</button><button class="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm" value="suppr:${esc(x.id)}" aria-label="Supprimer ${esc(x.nom)}">${icone("poubelle")}</button></div></div>`,
             )
             .join("")}</div>`
         : `<p class="ui-note">Aucune composition enregistrée pour l’instant.</p>`
     }
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Fermer</button></div>`,
  );
  const [action, id] = choix.split(":");
  const x = frises.find((y) => y.id === id);
  if (!x) return;
  if (action === "ouvrir") {
    ouvrir(x);
    annoncer(`«${FINE}${x.nom}${FINE}» ouverte.`);
  } else if (action === "lier") await ajouterAuCarnet("frise", x.id);
  else if (action === "suppr" && (await confirmer("Supprimer cette composition ?", `«${FINE}${x.nom}${FINE}» sera supprimée de cet appareil.`, "Supprimer", true))) {
    await supprimer("frises", x.id);
    if (f.id === x.id) f = { ...f, id: null };
    sauver();
    annoncer("Composition supprimée.");
  }
}

function rendre() {
  section.innerHTML = contenu();
  dessiner();
}

function changerType(t: "frise" | "tatouage") {
  type = t;
  ecrireReglage("atelier-type", t);
  rendre();
}

async function partager() {
  if (!f.sequence.length) return annoncer("Ajoutez au moins un motif avant de partager.");
  const { requete, retires } = encoderFrise({ sequence: f.sequence, hauteur: f.hauteur, espacement: f.espacement, repetitions: f.repetitions, symetrie: f.symetrie, filets: f.filets, negatif: f.negatif }, estDuCorpus);
  if (!requete.includes("m=") || requete.startsWith("m=&")) return annoncer("Cette frise ne contient que vos motifs personnels : ils ne passent jamais dans un lien.");
  const lien = `${location.origin}${location.pathname}#/atelier?${requete}`;
  try {
    if (navigator.share) await navigator.share({ title: f.nom || "Frise Motifs", url: lien });
    else {
      await navigator.clipboard.writeText(lien);
      annoncer(`Lien copié.${retires ? ` ${pluriel(retires, "motif personnel")} retiré${retires > 1 ? "s" : ""} du lien.` : ""}`);
      return;
    }
    if (retires) annoncer(`${pluriel(retires, "motif personnel")} retiré${retires > 1 ? "s" : ""} du lien.`);
  } catch {
    await dialogue(`<h2>Lien de la frise</h2><input class="ui-input" readonly value="${esc(lien)}" onfocus="this.select()" /><div class="rangee fin"><button class="ui-btn" value="">Fermer</button></div>`);
  }
}

function lireChamps(cible: HTMLInputElement) {
  if (type === "tatouage") return saisieTatouage(section, cible);
  const id = cible.id;
  const n = (def: number, min = 0, max = 10000) => lireNombre(cible, def, min, max);
  if (id === "hauteur") f.hauteur = n(f.hauteur, 5, 1000);
  else if (id === "espacement") f.espacement = n(f.espacement, 0, 500);
  else if (id === "repetitions") f.repetitions = Math.round(n(f.repetitions, 1, 60));
  else if (id === "longueur") f.longueur = n(f.longueur, 10, 20000);
  else if (id === "epaisseurFilet") f.epaisseurFilet = n(f.epaisseurFilet, 0.2, 20);
  else if (id === "ecartFilet") f.ecartFilet = n(f.ecartFilet, 0, 50);
  else if (id === "negatif") f.negatif = cible.checked;
  else if (id === "diametre") e.diametre = n(e.diametre, 1, 5000);
  else if (id === "circonference") e.circonference = n(e.circonference, 1, 20000);
  else if (id === "dHaut") e.dHaut = n(e.dHaut, 1, 5000);
  else if (id === "dBas") e.dBas = n(e.dBas, 1, 5000);
  else if (id === "hauteurBande") e.hauteurBande = n(e.hauteurBande, 1, 5000);
  else if (id === "rotation") rotation = Number(cible.value);
  else {
    const m = /^p-([hd])-(\d+)$/.exec(id);
    if (!m) return;
    const i = Number(m[2]);
    e.mesures = e.mesures.map((x, j) => (j !== i ? x : m[1] === "h" ? { ...x, hauteur: n(x.hauteur, 0, 5000) } : { ...x, diametre: n(x.diametre, 1, 5000) }));
  }
  sauver();
  if (id === "rotation") {
    const res = enrouler(f, e);
    if (res) section.querySelector("#piece-3d")!.innerHTML = svgPiece(res, rotation);
  } else dessinerApercus();
}

let pret = false;
function preparer() {
  section.addEventListener("input", (ev) => lireChamps(ev.target as HTMLInputElement));
  section.addEventListener("keydown", (ev) => {
    if (type === "tatouage") toucheTatouage(section, ev);
  });
  section.addEventListener("pointerdown", (ev) => {
    if (type === "tatouage") pointeurTatouage(section, ev);
  });
  section.addEventListener("click", async (ev) => {
    const cible = ev.target as Element;
    const bascule = cible.closest<HTMLElement>("[data-etape]");
    if (bascule) {
      const n = Number(bascule.dataset.etape);
      const ouvrirEtape = bascule.getAttribute("aria-expanded") !== "true";
      bascule.setAttribute("aria-expanded", String(ouvrirEtape));
      section.querySelector<HTMLElement>(`#corps-${n}`)!.hidden = !ouvrirEtape;
      if (type === "frise") (ouvrirEtape ? ouvertes.add(n) : ouvertes.delete(n));
      else composantTatouage(n, ouvrirEtape);
      return;
    }
    const r = cible.closest<HTMLElement>("[data-radio] [data-v]");
    if (r && r.closest<HTMLElement>("[data-radio]")!.dataset.radio === "type") {
      if (r.dataset.v !== type) changerType(r.dataset.v as "frise" | "tatouage");
      section.querySelector<HTMLElement>(`[data-radio="type"] [data-v="${type}"]`)?.focus();
      return;
    }
    const id = cible.closest<HTMLElement>("button")?.id;
    if (id === "enregistrer") return void (await enregistrer());
    if (id === "mes-frises") return mesFrises();
    if (id === "hasard") {
      const h = await demanderHasard(type, type === "frise" ? airesDe(f.sequence)[0] : airesDe(tatouageAEnregistrerMotifs())[0]);
      if (!h) return section.querySelector<HTMLElement>("#hasard")?.focus();
      if (type === "tatouage") hasardTatouage(section, h.reserve, h.graine);
      else {
        f = { ...f, ...friseAuHasard(h.reserve, graine(h.graine)) };
        ouvertes = new Set([1, 2, 3, 4]);
        sauver();
        dessiner();
      }
      annoncer(`${type === "frise" ? "Frise tirée" : "Pièce tirée"} au hasard dans ${h.nom}.`);
      section.querySelector<HTMLElement>("#hasard")?.focus();
      return;
    }
    if (id === "nouvelle" && type === "tatouage") {
      if (await nouveauTatouage()) rendre();
      return;
    }
    if (type === "tatouage") return clicTatouage(section, ev);
    if (r) {
      const nom = r.closest<HTMLElement>("[data-radio]")!.dataset.radio!;
      const v = r.dataset.v!;
      if (nom === "mode") f.mode = v as FriseCourante["mode"];
      else if (nom === "symetrie") f.symetrie = v as Symetrie;
      else if (nom === "filets") f.filets = Number(v) as 0 | 1 | 2;
      else if (nom === "forme") {
        e.posee = v !== "plat";
        if (e.posee) e.forme = v as Enroulement["forme"];
      } else if (nom === "ajustement") e.ajustement = v as Enroulement["ajustement"];
      sauver();
      dessiner();
      section.querySelector<HTMLElement>(`[data-radio="${nom}"] [data-v="${v}"]`)?.focus();
      return;
    }
    const dep = cible.closest<HTMLElement>("[data-deplacer]");
    if (dep) {
      const i = Number(dep.dataset.deplacer), j = i + Number(dep.dataset.sens);
      const s = [...f.sequence];
      [s[i], s[j]] = [s[j], s[i]];
      f.sequence = s;
      sauver();
      dessiner();
      section.querySelector<HTMLElement>(`[data-deplacer="${j}"][data-sens="${dep.dataset.sens}"]:not(:disabled)`)?.focus();
      return;
    }
    const ret = cible.closest<HTMLElement>("[data-retirer]");
    if (ret) {
      f.sequence = f.sequence.filter((_, i) => i !== Number(ret.dataset.retirer));
      if (!f.sequence.length) ouvertes = new Set([1, 2, 3, 4]);
      sauver();
      dessiner();
      section.querySelector<HTMLElement>("#ajouter-motif")?.focus();
      return;
    }
    const retMesure = cible.closest<HTMLElement>("[data-retirer-mesure]");
    if (retMesure) {
      e.mesures = e.mesures.filter((_, i) => i !== Number(retMesure.dataset.retirerMesure));
      sauver();
      dessiner();
      return;
    }
    if (id === "ajouter-motif") await choisirMotif();
    else if (id === "bascule-saisie") {
      e.saisie = e.saisie === "diametre" ? "circonference" : "diametre";
      sauver();
      dessiner();
      section.querySelector<HTMLElement>("#bascule-saisie")?.focus();
    } else if (id === "ajouter-mesure") {
      const derniere = e.mesures[e.mesures.length - 1];
      e.mesures = [...e.mesures, { hauteur: (derniere?.hauteur ?? 0) + 40, diametre: derniere?.diametre ?? 100 }];
      sauver();
      dessiner();
    } else if (id === "partager") await partager();
    else if (id === "nouvelle") {
      if (f.sequence.length && !(await confirmer("Nouvelle frise ?", "La frise en cours est remplacée (une frise enregistrée reste dans Mes compositions).", "Nouvelle frise"))) return;
      f = { ...FRISE_VIDE };
      ouvertes = new Set([1, 2, 3, 4]);
      sauver();
      rendre();
    }
  });
  pret = true;
}

export const vueAtelier: Vue = {
  async afficher(s, _params, requete) {
    section = s;
    f = friseCourante();
    e = enroulementCourant();
    type = reglage<"frise" | "tatouage">("atelier-type", "frise");
    // Une frise déjà composée : l’étape des motifs, terminée, se replie.
    ouvertes = new Set(f.sequence.length ? [2, 3, 4] : [1, 2, 3, 4]);
    const aOuvrir = requete.get("frise");
    if (aOuvrir) {
      // Lien depuis le carnet : ouvrir la composition enregistrée.
      history.replaceState(null, "", "#/atelier");
      const x = await lire("frises", aOuvrir).catch(() => undefined);
      if (x) {
        if (!pret) preparer();
        ouvrir(x);
        annoncer(`«${FINE}${x.nom}${FINE}» ouverte.`);
        return;
      }
      annoncer("Cette composition n’existe plus sur cet appareil.");
    }
    if (requete.has("m")) {
      const partagee = decoderFrise(requete.toString(), estDuCorpus);
      history.replaceState(null, "", "#/atelier");
      if (partagee) {
        f = { ...FRISE_VIDE, ...partagee, id: null, nom: "" };
        type = "frise";
        ecrireReglage("atelier-type", type);
        sauver();
        annoncer("Frise ouverte depuis un lien.");
      } else annoncer("Ce lien ne contient aucun motif connu.");
    }
    if (!pret) preparer();
    rendre();
  },
};

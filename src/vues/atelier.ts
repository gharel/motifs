// Atelier (specs 005, 006, 018) : composer une frise, l’enrouler sur la pièce, l’enregistrer, la partager.

import { analyser, deformer, transformer, versSvg } from "../coeur/chemin";
import { decoderFrise, encoderFrise } from "../coeur/divers";
import { normaliser } from "../coeur/recherche";
import { AIRES, airesDe, estDuCorpus, motif, phraseMelange, svgMotif, tous, traduction } from "../corpus";
import { composerFrise, dessinFrise, enrouler, ENROULEMENT_PAR_DEFAUT, svgDessin, type Enroulement, type ResultatEnroulement } from "../dessin";
import { ecrireFriseCourante, friseCourante, FRISE_VIDE, MAX_SEQUENCE, type FriseCourante } from "../etat-atelier";
import { annoncer, confirmer, dateCourte, demanderNom, dialogue, esc, FINE, icone, identifiant, lireNombre, mm, pluriel } from "../outils";
import { ecrire, ecrireReglage, lire, lister, reglage, supprimer } from "../stockage";
import type { Frise, Motif, Symetrie } from "../types";
import { ajouterAuCarnet } from "./carnet";
import { remplirParLots } from "./lots";
import { friseDeco } from "./frise-deco";
import type { Vue } from "./vue";

let section: HTMLElement;
let f: FriseCourante = { ...FRISE_VIDE };
let e: Enroulement = { ...ENROULEMENT_PAR_DEFAUT };
let rotation = 20;

export function enroulementCourant(): Enroulement {
  return { ...ENROULEMENT_PAR_DEFAUT, ...reglage<Partial<Enroulement>>("enroulement", {}) };
}

function sauver() {
  ecrireFriseCourante(f);
  ecrireReglage("enroulement", e);
}

const radio = (nom: string, valeurs: [string, string][], courant: string, etiquette: string) =>
  `<div class="ui-tabs" role="radiogroup" aria-label="${esc(etiquette)}" data-radio="${nom}">${valeurs
    .map(([v, l]) => `<button class="ui-tabs__trigger" type="button" role="radio" aria-checked="${v === courant}" data-v="${v}">${esc(l)}</button>`)
    .join("")}</div>`;

const champ = (id: string, libelle: string, valeur: number, unite = "mm", attrs = 'min="0" step="0.5"') =>
  `<label class="ui-field"><span class="ui-label">${esc(libelle)}</span><span class="unite"><input class="ui-input" id="${id}" type="number" inputmode="decimal" ${attrs} value="${Math.round(valeur * 100) / 100}" /><span>${unite}</span></span></label>`;

function panneauFrise(): string {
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
    <div class="ui-field"><span class="ui-label">Motifs de la frise (${f.sequence.length}/${MAX_SEQUENCE})</span>
      <div class="sequence">${seq || '<span class="ui-note">Aucun motif : ajoutez-en un depuis le catalogue ou ici.</span>'}</div>
      <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="ajouter-motif" style="justify-self:start" ${f.sequence.length >= MAX_SEQUENCE ? "disabled" : ""}>${icone("plus")}Ajouter un motif</button>
    </div>
    <div class="champ-ligne">${champ("hauteur", "Hauteur de bande", f.hauteur, "mm", 'min="5" max="1000" step="1"')}${champ("espacement", "Espacement", f.espacement)}</div>
    <div class="ui-field"><span class="ui-label">Répétition</span>${radio("mode", [["repetitions", "Nombre de passages"], ["longueur", "Longueur voulue"]], f.mode, "Répétition")}</div>
    ${f.mode === "repetitions" ? champ("repetitions", "Passages de la séquence", f.repetitions, "fois", 'min="1" max="60" step="1"') : champ("longueur", "Longueur de la frise", f.longueur, "mm", 'min="10" step="1"')}
    <div class="ui-field"><span class="ui-label">Symétrie (un motif sur deux)</span>${radio("symetrie", [["translation", "Translation"], ["miroir", "Miroir"], ["retournement", "Retournement"], ["demi-tour", "Demi-tour"]], f.symetrie, "Symétrie")}</div>
    <div class="ui-field"><span class="ui-label">Filets de bordure</span>${radio("filets", [["0", "Aucun"], ["1", "Un"], ["2", "Deux"]], String(f.filets), "Filets de bordure")}</div>
    ${f.filets ? `<div class="champ-ligne">${champ("epaisseurFilet", "Épaisseur", f.epaisseurFilet, "mm", 'min="0.2" step="0.1"')}${f.filets === 2 ? champ("ecartFilet", "Écart", f.ecartFilet, "mm", 'min="0" step="0.1"') : champ("ecartFilet", "Écart au motif", f.ecartFilet, "mm", 'min="0" step="0.1"')}</div>` : ""}
    <label class="rangee" style="justify-content:space-between"><span class="ui-label">Négatif (fond plein, motifs en réserve)</span><input class="ui-switch" type="checkbox" role="switch" id="negatif" ${f.negatif ? "checked" : ""} /></label>`;
}

function panneauEnroulement(): string {
  let champs = "";
  if (e.forme === "cylindre")
    champs = `${radio("saisie", [["diametre", "Diamètre"], ["circonference", "Circonférence mesurée"]], e.saisie, "Mesure")}
      ${e.saisie === "diametre" ? champ("diametre", "Diamètre de la pièce", e.diametre) : champ("circonference", "Circonférence (ruban)", e.circonference)}
      <div class="ui-field"><span class="ui-label">Pour tomber juste, ajuster</span>${radio("ajustement", [["espacement", "L’espacement"], ["echelle", "L’échelle"]], e.ajustement, "Ajustement")}</div>`;
  else if (e.forme === "cone")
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
  return `
    <div class="ui-card__header"><h2 class="ui-card__title">Enrouler sur la pièce</h2><p class="ui-card__description">L’appli propose le nombre entier de passages le plus proche pour que la frise tombe juste à la jointure.</p></div>
    ${radio("forme", [["cylindre", "Cylindre"], ["cone", "Cône"], ["profil", "Profil mesuré"]], e.forme, "Forme de la pièce")}
    ${champs}
    <div class="mesures" id="mesures"></div>
    <div class="developpe" id="developpe" role="img" aria-label="Développé à plat de la frise enroulée"></div>
    <div class="piece-3d"><div id="piece-3d" role="img" aria-label="Aperçu de la frise posée sur la pièce, vue de face"></div>
      <label class="ui-field" style="width:min(360px,100%)"><span class="ui-label">Tourner la pièce</span><input type="range" id="rotation" min="0" max="360" value="${rotation}" /></label></div>
    <div class="rangee">
      <a class="ui-btn" href="#/gabarit/developpe">${icone("telecharger")}Gabarit du développé</a>
      <a class="ui-btn ui-btn--outline" href="#/calque/developpe">Calque du développé</a>
    </div>`;
}

function contenu(): string {
  return `
    <div class="tete-vue"><div><h1 id="t-atelier">Atelier</h1><p class="ui-note">Composer une frise, puis l’enrouler sur la pièce.</p></div>
      <div class="rangee">
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="mes-frises">${icone("livre")}Mes frises</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="enregistrer">${icone("enregistrer")}Enregistrer</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="partager">${icone("lien")}Partager le lien</button>
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="nouvelle">${icone("plus")}Nouvelle frise</button>
      </div></div>
    <div class="atelier">
      <div class="ui-card champs" id="panneau-frise"></div>
      <div class="pile">
        ${f.nom ? `<p><strong>${esc(f.nom)}</strong></p>` : ""}
        <div class="ui-alert alerte-usage" role="note" id="melange" hidden></div>
        <div class="apercu-frise" id="frise" role="img" aria-label="Aperçu de la frise" tabindex="0"></div>
        <p class="ui-note" id="longueur-frise"></p>
        <div class="rangee">
          <a class="ui-btn" href="#/gabarit/frise">${icone("telecharger")}Gabarit à l’échelle</a>
          <a class="ui-btn ui-btn--outline" href="#/calque/frise">Calque</a>
        </div>
        <div class="rangee outils-motif">
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/profondeurs/frise">${icone("couches")}Niveaux de profondeur</a>
          <a class="ui-btn ui-btn--ghost ui-btn--sm" href="#/apercu/frise">${icone("oeil")}Aperçu sur la pièce</a>
        </div>
        <div class="ui-card pile" id="panneau-enroulement"></div>
      </div>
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
  const silhouette = `<path d="M${gauche.join("L")}L${droite.join("L")}Z" fill="var(--muted)" stroke="var(--muted-foreground)" stroke-width="0.6"/>`;
  return `<svg viewBox="${-rMax - 4} -4 ${2 * rMax + 8} ${hTotale + 8}">${silhouette}${corps}</svg>`;
}

function dessiner() {
  section.querySelector("#panneau-frise")!.innerHTML = panneauFrise();
  section.querySelector("#panneau-enroulement")!.innerHTML = panneauEnroulement();
  dessinerApercus();
}

function dessinerApercus() {
  const melange = phraseMelange(airesDe(f.sequence));
  const zoneMelange = section.querySelector<HTMLElement>("#melange")!;
  zoneMelange.hidden = !melange;
  if (melange) zoneMelange.innerHTML = `${icone("alerte")}<div class="ui-alert__title">${esc(melange)}</div><div class="ui-alert__description">Rien ne l’empêche, mais chaque motif garde son origine : le gabarit cite chacun. <a href="#/reperes">Pourquoi c’est signalé</a></div>`;
  const frise = section.querySelector<HTMLElement>("#frise")!;
  const note = section.querySelector<HTMLElement>("#longueur-frise")!;
  if (!f.sequence.length) {
    frise.innerHTML = `<div class="frise-vide">${friseDeco("filigrane", 7)}<p class="ui-note">Ajoutez jusqu’à six motifs : la frise se compose ici, prête à enrouler sur la pièce.</p><a class="ui-btn ui-btn--outline ui-btn--sm" href="#/catalogue">${icone("catalogue")}Choisir dans le catalogue</a></div>`;
    note.textContent = "";
    section.querySelector("#mesures")!.innerHTML = "";
    section.querySelector("#developpe")!.innerHTML = "";
    section.querySelector("#piece-3d")!.innerHTML = "";
    return;
  }
  const d = dessinFrise(f);
  frise.innerHTML = svgDessin(d, { ecran: true });
  const { c } = composerFrise(f);
  const aires = airesDe(f.sequence).map((a) => AIRES[a].nom);
  note.textContent = `Longueur${FINE}: ${mm(c.longueur)} pour ${pluriel(c.placements.length, "motif")}, hauteur ${mm(c.hauteur)}${f.mode === "longueur" ? `, espacement ajusté à ${mm(c.placements.length > 1 ? c.placements[1].x - c.placements[0].x - c.placements[0].largeur : f.espacement)}` : ""}. ${aires.length === 1 ? `${aires[0]} seulement.` : ""}`;
  const res = enrouler(f, e);
  const zoneMesures = section.querySelector("#mesures")!;
  const dev = section.querySelector("#developpe")!;
  const piece = section.querySelector("#piece-3d")!;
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
  const liste = tous();
  const bouton = (m: Motif) => `<button type="submit" value="${esc(m.id)}"><span class="v">${svgMotif(m)}</span>${esc(m.nom)}<span class="cite">${esc(AIRES[m.aire].nom)}</span></button>`;
  // Tous les motifs, par lots dans la boîte qui défile (spec 022) ; elle s’arrêtait aux 120 premiers.
  const remplir = (d: Element, q: string) => {
    const g = d.querySelector("#choix-grille")!;
    remplirParLots(g, liste.filter((m) => !q || normaliser(`${m.nom} ${traduction(m) ?? ""} ${m.ile ?? ""} ${AIRES[m.aire].nom}`).includes(normaliser(q))), bouton, g);
  };
  const id = await dialogue(
    `<h2>Ajouter un motif</h2>
     <label class="recherche"><span class="sr-only">Rechercher</span>${icone("recherche")}<input class="ui-input" type="search" id="choix-q" placeholder="Nom, traduction, aire…" /></label>
     <div class="choix-motifs" id="choix-grille"></div>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Annuler</button></div>`,
    (d) => {
      const q = d.querySelector<HTMLInputElement>("#choix-q")!;
      remplir(d, "");
      q.addEventListener("input", () => remplir(d, q.value));
      q.addEventListener("keydown", (ev) => ev.key === "Enter" && ev.preventDefault());
    },
  );
  if (id && motif(id) && f.sequence.length < MAX_SEQUENCE) {
    f.sequence = [...f.sequence, id];
    sauver();
    dessiner();
  }
}

async function enregistrer(): Promise<string | null> {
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
    piece: existante?.piece ?? null,
    modifie: new Date().toISOString(),
  };
  await ecrire("frises", frise);
  f = { ...f, id, nom };
  sauver();
  annoncer(`Frise «${FINE}${nom}${FINE}» enregistrée.`);
  section.innerHTML = contenu();
  dessiner();
  return id;
}

async function mesFrises() {
  const frises = (await lister("frises")).sort((a, b) => b.modifie.localeCompare(a.modifie));
  const choix = await dialogue(
    `<h2>Mes frises</h2>
     ${
       frises.length
         ? `<div class="pile-serree">${frises
             .map(
               (x) => `<div class="rangee" style="justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:8px">
                 <div><strong>${esc(x.nom)}</strong><div class="cite">${pluriel(x.sequence.length, "motif")} · ${esc(dateCourte(x.modifie))}</div></div>
                 <div class="rangee"><button class="ui-btn ui-btn--sm" value="ouvrir:${esc(x.id)}">Ouvrir</button><button class="ui-btn ui-btn--ghost ui-btn--sm" value="lier:${esc(x.id)}">Au carnet</button><button class="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm" value="suppr:${esc(x.id)}" aria-label="Supprimer ${esc(x.nom)}">${icone("poubelle")}</button></div></div>`,
             )
             .join("")}</div>`
         : `<p class="ui-note">Aucune frise enregistrée pour l’instant.</p>`
     }
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="">Fermer</button></div>`,
  );
  const [action, id] = choix.split(":");
  const x = frises.find((y) => y.id === id);
  if (!x) return;
  if (action === "ouvrir") {
    f = { ...FRISE_VIDE, ...x };
    sauver();
    section.innerHTML = contenu();
    dessiner();
    annoncer(`Frise «${FINE}${x.nom}${FINE}» ouverte.`);
  } else if (action === "lier") await ajouterAuCarnet("frise", x.id);
  else if (action === "suppr" && (await confirmer("Supprimer cette frise ?", `«${FINE}${x.nom}${FINE}» sera supprimée de cet appareil.`, "Supprimer", true))) {
    await supprimer("frises", x.id);
    if (f.id === x.id) f = { ...f, id: null };
    sauver();
    annoncer("Frise supprimée.");
  }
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
  section.addEventListener("click", async (ev) => {
    const cible = ev.target as Element;
    const r = cible.closest<HTMLElement>("[data-radio] [data-v]");
    if (r) {
      const nom = r.closest<HTMLElement>("[data-radio]")!.dataset.radio!;
      const v = r.dataset.v!;
      if (nom === "mode") f.mode = v as FriseCourante["mode"];
      else if (nom === "symetrie") f.symetrie = v as Symetrie;
      else if (nom === "filets") f.filets = Number(v) as 0 | 1 | 2;
      else if (nom === "forme") e.forme = v as Enroulement["forme"];
      else if (nom === "saisie") e.saisie = v as Enroulement["saisie"];
      else if (nom === "ajustement") e.ajustement = v as Enroulement["ajustement"];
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
      return;
    }
    const ret = cible.closest<HTMLElement>("[data-retirer]");
    if (ret) {
      f.sequence = f.sequence.filter((_, i) => i !== Number(ret.dataset.retirer));
      sauver();
      dessiner();
      return;
    }
    const retMesure = cible.closest<HTMLElement>("[data-retirer-mesure]");
    if (retMesure) {
      e.mesures = e.mesures.filter((_, i) => i !== Number(retMesure.dataset.retirerMesure));
      sauver();
      dessiner();
      return;
    }
    const id = cible.closest<HTMLElement>("button")?.id;
    if (id === "ajouter-motif") await choisirMotif();
    else if (id === "ajouter-mesure") {
      const derniere = e.mesures[e.mesures.length - 1];
      e.mesures = [...e.mesures, { hauteur: (derniere?.hauteur ?? 0) + 40, diametre: derniere?.diametre ?? 100 }];
      sauver();
      dessiner();
    } else if (id === "enregistrer") await enregistrer();
    else if (id === "mes-frises") await mesFrises();
    else if (id === "partager") await partager();
    else if (id === "nouvelle") {
      if (f.sequence.length && !(await confirmer("Nouvelle frise ?", "La frise en cours est remplacée (une frise enregistrée reste dans Mes frises).", "Nouvelle frise"))) return;
      f = { ...FRISE_VIDE };
      sauver();
      section.innerHTML = contenu();
      dessiner();
    }
  });
  pret = true;
}

export const vueAtelier: Vue = {
  async afficher(s, _params, requete) {
    section = s;
    f = friseCourante();
    e = enroulementCourant();
    const aOuvrir = requete.get("frise");
    if (aOuvrir) {
      // Lien depuis le carnet : ouvrir la frise enregistrée.
      history.replaceState(null, "", "#/atelier");
      const x = await lire("frises", aOuvrir).catch(() => undefined);
      if (x) {
        f = { ...FRISE_VIDE, ...x };
        sauver();
        annoncer(`Frise «${FINE}${x.nom}${FINE}» ouverte.`);
      } else annoncer("Cette frise n’existe plus sur cet appareil.");
    }
    if (requete.has("m")) {
      const partagee = decoderFrise(requete.toString(), estDuCorpus);
      history.replaceState(null, "", "#/atelier");
      if (partagee) {
        f = { ...FRISE_VIDE, ...partagee, id: null, nom: "" };
        sauver();
        annoncer("Frise ouverte depuis un lien.");
      } else annoncer("Ce lien ne contient aucun motif connu.");
    }
    if (!pret) preparer();
    section.innerHTML = contenu();
    dessiner();
  },
};

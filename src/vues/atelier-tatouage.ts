// Pièce de tatouage dans l’atelier (spec 032) : zone du corps, bandes et panneaux sur le déroulé,
// aperçu sur le membre, sortie à l’échelle. Déplacer et redimensionner au doigt, à la souris, au clavier.

import { aimanter, cibles, contenir, dimensions, estMembre, MAX_BANDE, MAX_PANNEAU, motifsDe, placerPanneauMotifs, PIECE_VIDE, ZONES, type Bande, type Panneau, type PieceTatouage, type Rotation, type ZoneCorps } from "../coeur/tatouage";
import { airesDe, alerteUsage, motif, phraseMelange, svgMotif } from "../corpus";
import { aPlacer, svgDessin } from "../dessin";
import { graine, tatouageAuHasard, type Candidat } from "../coeur/hasard";
import { annoncer, confirmer, esc, icone, identifiant, lireNombre, mm, pluriel } from "../outils";
import { dessinDeroule, ecrireTatouage, formesElements, svgMembre, tatouageCourant, type TatouageCourant } from "../tatouage";
import type { Symetrie } from "../types";
import { champ, etape, radio } from "./atelier-ui";
import { choisirUnMotif } from "./choix-motif";

let t: TatouageCourant | null = null;
let sel: string | null = null;
let pile: string[] = [];
let refaire: string[] = [];
let rotation = 0;
const ouvertes = new Set([1, 2, 3]);

const etat = (): TatouageCourant => (t ??= tatouageCourant());
const sauver = () => ecrireTatouage(etat());
const piece = (): PieceTatouage => {
  const { id: _i, nom: _n, ...p } = etat();
  return p;
};

/** Garde l’état avant une modification, pour « Annuler ». */
function memoriser() {
  pile.push(JSON.stringify(piece()));
  if (pile.length > 80) pile.shift();
  refaire = [];
}

function restaurer(depuis: string[], vers: string[]) {
  const s = depuis.pop();
  if (!s) return false;
  vers.push(JSON.stringify(piece()));
  t = { ...etat(), ...(JSON.parse(s) as PieceTatouage) };
  if (sel && !element(sel)) sel = null;
  sauver();
  return true;
}

const trouver = (id: string): { bande?: Bande; panneau?: Panneau } => ({ bande: etat().bandes.find((b) => b.id === id), panneau: etat().panneaux.find((q) => q.id === id) });
const element = (id: string): Bande | Panneau | undefined => trouver(id).bande ?? trouver(id).panneau;

/** Nombre de cases du pavage d’un panneau (d’après les proportions de son premier motif). */
function casesPanneau(q: Panneau): number {
  const m = q.motif ? motif(q.motif) : undefined;
  return m ? placerPanneauMotifs([aPlacer(m).vb], q).length : 0;
}

function nomElement(id: string): string {
  const p = etat();
  const i = p.bandes.findIndex((b) => b.id === id);
  if (i >= 0) return `Bande ${i + 1}`;
  return `Panneau ${p.panneaux.findIndex((q) => q.id === id) + 1}`;
}

function remplacer(id: string, modif: Partial<Bande & Panneau>) {
  const p = etat();
  const { l, h } = dimensions(p);
  p.bandes = p.bandes.map((b) => (b.id === id ? contenir({ ...b, ...modif } as Bande, l, h) : b));
  p.panneaux = p.panneaux.map((q) => (q.id === id ? contenir({ ...q, ...modif } as Panneau, l, h) : q));
}

/** Après un changement de zone ou de mesures, tout reste dans le déroulé. */
function recadrer() {
  const p = etat();
  const { l, h } = dimensions(p);
  p.bandes = p.bandes.map((b) => contenir(b, l, h));
  p.panneaux = p.panneaux.map((q) => contenir(q, l, h));
}

// ---------- Résumés et étapes ----------

function resumeZone(): string {
  const p = etat();
  const z = ZONES[p.zone].nom;
  return estMembre(p) ? `${z} : tours de ${mm(p.tourHaut, 0)} et ${mm(p.tourBas, 0)}, ${mm(p.longueur, 0)} de long` : `${z} : ${mm(p.largeur, 0)} × ${mm(p.hauteur, 0)}`;
}

function resumeComposition(): string {
  const p = etat();
  if (!p.bandes.length && !p.panneaux.length) return "Aucune bande ni panneau";
  return [p.bandes.length ? pluriel(p.bandes.length, "bande") : "", p.panneaux.length ? pluriel(p.panneaux.length, "panneau", "panneaux") : "", pluriel(motifsDe(p).length, "motif")].filter(Boolean).join(", ");
}

const schemaMembre = `<svg class="schema-mesure" viewBox="0 0 160 120" aria-hidden="true">
  <defs><marker id="fl" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 Z" fill="var(--foreground)"/></marker></defs>
  <path d="M40 14 L120 14 L104 106 L56 106 Z" fill="var(--muted)" stroke="var(--muted-foreground)" stroke-width="1"/>
  <ellipse cx="80" cy="14" rx="40" ry="6" fill="none" stroke="var(--primary)" stroke-width="2" stroke-dasharray="4 3"/>
  <ellipse cx="80" cy="106" rx="24" ry="4" fill="none" stroke="var(--primary)" stroke-width="2" stroke-dasharray="4 3"/>
  <path d="M132 18 L118 102" stroke="var(--foreground)" stroke-width="1.2" marker-start="url(#fl)" marker-end="url(#fl)"/>
  <text x="2" y="12" font-size="10" fill="var(--foreground)">tour 1</text><text x="10" y="112" font-size="10" fill="var(--foreground)">tour 2</text><text x="128" y="66" font-size="10" fill="var(--foreground)">long.</text>
</svg>`;

function etapeZone(): string {
  const p = etat();
  const toutes = Object.keys(ZONES) as ZoneCorps[];
  const mesures = estMembre(p)
    ? `<div class="mesure-corps">${schemaMembre}<div class="champs">
        ${champ("t-tourHaut", "Tour 1, côté du corps", p.tourHaut, "mm", 'min="50" max="1500" step="1"')}
        ${champ("t-tourBas", "Tour 2, à l’autre bout", p.tourBas, "mm", 'min="50" max="1500" step="1"')}
        ${champ("t-longueur", "Longueur entre les deux", p.longueur, "mm", 'min="20" max="1500" step="1"')}</div></div>
        <p class="ui-note">Passez le mètre ruban autour du membre aux deux bouts de la zone, puis mesurez la longueur le long de la peau.</p>`
    : `<div class="champ-ligne">${champ("t-largeurZ", "Largeur", p.largeur, "mm", 'min="20" max="1500" step="1"')}${champ("t-hauteurZ", "Hauteur", p.hauteur, "mm", 'min="20" max="1500" step="1"')}</div>
        <p class="ui-note">Mesurez la zone sur la peau ; elle est traitée à plat, en approximation.</p>`;
  return `
    <div class="ui-field"><span class="ui-label">Autour d’un membre</span>${radio("t-zone", toutes.filter((z) => ZONES[z].membre).map((z) => [z, ZONES[z].nom]), p.zone, "Autour d’un membre")}</div>
    <div class="ui-field"><span class="ui-label">Zone plane</span>${radio("t-zone", toutes.filter((z) => !ZONES[z].membre).map((z) => [z, ZONES[z].nom]), p.zone, "Zone plane")}</div>
    ${mesures}`;
}

function sequenceBande(b: Bande): string {
  const puces = b.sequence
    .map((id, i) => {
      const m = motif(id);
      return m ? `<span class="element"><span class="mini">${svgMotif(m)}</span><span>${esc(m.nom)}</span><button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-t-retirer="${i}" aria-label="Retirer ${esc(m.nom)}">${icone("croix")}</button></span>` : "";
    })
    .join("");
  return `<div class="ui-field"><span class="ui-label">Motifs de la bande</span>${puces ? `<div class="sequence">${puces}</div>` : `<span class="ui-note">Aucun motif : la bande est vide.</span>`}
    <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="t-ajouter-motif" style="justify-self:start" ${b.sequence.length >= MAX_BANDE ? "disabled" : ""}>${icone("plus")}Ajouter un motif (${b.sequence.length}/${MAX_BANDE})</button></div>`;
}

function editeur(): string {
  if (!sel) return `<p class="ui-note">Choisissez une bande ou un panneau, dans la liste ou sur le déroulé, pour le régler.</p>`;
  const { bande: b, panneau: q } = trouver(sel);
  if (b)
    return `<div class="editeur-element" role="group" aria-label="Réglages de ${esc(nomElement(b.id))}"><p class="ui-label">${esc(nomElement(b.id))} : une frise qui fait le tour</p>
      ${sequenceBande(b)}
      <div class="champ-ligne">${champ("t-y", "Depuis le haut", b.y, "mm", 'min="0" step="1"')}${champ("t-hauteur", "Hauteur", b.hauteur, "mm", 'min="5" step="1"')}</div>
      ${champ("t-espacement", "Espacement voulu", b.espacement)}
      <div class="ui-field"><span class="ui-label">Symétrie (un motif sur deux)</span>${radio("t-symetrie", [["translation", "Translation"], ["miroir", "Miroir"], ["retournement", "Retournement"], ["demi-tour", "Demi-tour"]], b.symetrie, "Symétrie")}</div>
      <div class="ui-field"><span class="ui-label">Filets de bordure</span>${radio("t-filets", [["0", "Aucun"], ["1", "Un"], ["2", "Deux"]], String(b.filets), "Filets de bordure")}</div>
      ${b.filets ? `<div class="champ-ligne">${champ("t-epaisseur", "Épaisseur", b.epaisseurFilet, "mm", 'min="0.2" step="0.1"')}${champ("t-ecart", "Écart", b.ecartFilet, "mm", 'min="0" step="0.1"')}</div>` : ""}</div>`;
  if (q) {
    const ids = [q.motif, ...(q.autres ?? [])].filter((x): x is string => !!x);
    const puces = ids
      .map((id, i) => {
        const m = motif(id);
        return m ? `<span class="element"><span class="mini">${svgMotif(m)}</span><span>${esc(m.nom)}</span><button class="ui-btn ui-btn--ghost ui-btn--icon" type="button" data-t-retirer-p="${i}" aria-label="Retirer ${esc(m.nom)}">${icone("croix")}</button></span>` : "";
      })
      .join("");
    return `<div class="editeur-element" role="group" aria-label="Réglages de ${esc(nomElement(q.id))}"><p class="ui-label">${esc(nomElement(q.id))} : un motif seul, ou un pavage de motifs alternés</p>
      <div class="ui-field"><span class="ui-label">Motifs du panneau</span>${puces ? `<div class="sequence">${puces}</div>` : `<span class="ui-note">Aucun motif.</span>`}
        <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="t-choisir-motif" style="justify-self:start" ${ids.length >= MAX_PANNEAU ? "disabled" : ""}>${icone("plus")}Ajouter un motif (${ids.length}/${MAX_PANNEAU})</button>
        ${ids.length > 1 ? `<span class="ui-note">${casesPanneau(q) < ids.length ? `${ids.length - casesPanneau(q)} motif${ids.length - casesPanneau(q) > 1 ? "s" : ""} sur ${ids.length} ne tien${ids.length - casesPanneau(q) > 1 ? "nent" : "t"} pas (${casesPanneau(q)} cases) : agrandissez le panneau ou ajoutez des colonnes.` : casesPanneau(q) === ids.length ? "Tous les motifs du pavage sont différents." : `Les motifs se suivent case après case : ajoutez-en ${casesPanneau(q) - ids.length} de plus pour qu’aucun ne revienne (${casesPanneau(q)} cases).`}</span>` : ""}</div>
      <div class="champ-ligne">${champ("t-x", "Depuis la jointure", q.x, "mm", 'min="0" step="1"')}${champ("t-y", "Depuis le haut", q.y, "mm", 'min="0" step="1"')}</div>
      <div class="champ-ligne">${champ("t-largeur", "Largeur", q.largeur, "mm", 'min="5" step="1"')}${champ("t-hauteur", "Hauteur", q.hauteur, "mm", 'min="5" step="1"')}</div>
      <div class="ui-field"><span class="ui-label">Rotation</span>${radio("t-rotation", [["0", "Droit"], ["90", "Quart de tour"], ["180", "Demi-tour"], ["270", "Trois quarts"]], String(q.rotation), "Rotation")}</div>
      <label class="rangee entre"><span class="ui-label">Miroir</span><input class="ui-switch" type="checkbox" role="switch" id="t-miroir" ${q.miroir ? "checked" : ""} /></label>
      <div class="champ-ligne">${champ("t-pavage", "Colonnes (1 : motif seul)", q.pavage, "", 'min="1" max="16" step="1"')}</div>
      ${q.pavage > 1 ? `<div class="ui-field"><span class="ui-label">Une case sur deux</span>${radio("t-alterne", [["translation", "Identique"], ["miroir", "Miroir"], ["retournement", "Retournée"], ["demi-tour", "Demi-tour"]], q.alterne ?? "translation", "Une case sur deux")}</div>` : ""}</div>`;
  }
  return "";
}

function etapeComposition(): string {
  const p = etat();
  const ligne = (id: string, detail: string) =>
    `<li><button class="ui-btn ui-btn--ghost ui-btn--sm element-liste" type="button" data-t-sel="${id}" aria-pressed="${sel === id}"><strong>${esc(nomElement(id))}</strong><span class="ui-note">${esc(detail)}</span></button>
      <button class="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm" type="button" data-t-suppr="${id}" aria-label="Supprimer ${esc(nomElement(id))}">${icone("poubelle")}</button></li>`;
  const lignes = [
    ...p.bandes.map((b) => ligne(b.id, `${mm(b.hauteur, 0)} de haut, ${pluriel(b.sequence.length, "motif")}`)),
    ...p.panneaux.map((q) => ligne(q.id, `${mm(q.largeur, 0)} × ${mm(q.hauteur, 0)}${q.motif ? `, ${[q.motif, ...(q.autres ?? [])].map((x) => motif(x)?.nom ?? "").join(", ")}` : ", vide"}`)),
  ].join("");
  return `
    <div class="rangee">
      <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="t-ajouter-bande">${icone("plus")}Ajouter une bande</button>
      <button class="ui-btn ui-btn--outline ui-btn--sm" type="button" id="t-ajouter-panneau">${icone("plus")}Ajouter un panneau</button>
      <button class="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm" type="button" id="t-annuler" aria-label="Annuler" title="Annuler (Ctrl+Z)" ${pile.length ? "" : "disabled"}>${icone("annuler")}</button>
      <button class="ui-btn ui-btn--ghost ui-btn--icon ui-btn--sm" type="button" id="t-retablir" aria-label="Rétablir" title="Rétablir (Ctrl+Y)" ${refaire.length ? "" : "disabled"}>${icone("retablir")}</button>
    </div>
    ${lignes ? `<ul class="liste-elements">${lignes}</ul>` : `<p class="ui-note">Une bande fait le tour du membre et tombe juste à la jointure ; un panneau reçoit un motif seul ou en pavage.</p>`}
    ${editeur()}`;
}

function alertesUsage(ids: string[]): string {
  const groupes = new Map<string, { texte: string; noms: string[] }>();
  for (const id of ids) {
    const m = motif(id);
    const a = m && alerteUsage(m);
    if (!m || !a) continue;
    const g = groupes.get(a.titre) ?? { texte: a.texte, noms: [] };
    g.noms.push(m.nom);
    groupes.set(a.titre, g);
  }
  return [...groupes].map(([titre, g]) => `<div class="ui-alert alerte-usage" role="note">${icone("alerte")}<div class="ui-alert__title">${esc(titre)}</div><div class="ui-alert__description">${esc(g.noms.join(", "))} : ${esc(g.texte)}</div></div>`).join("");
}

function etapeSortie(): string {
  const p = etat();
  const vide = !motifsDe(p).length;
  const lien = (href: string, classe: string, texte: string) => (vide ? `<button class="${classe}" type="button" disabled>${texte}</button>` : `<a class="${classe}" href="${href}">${texte}</a>`);
  return `<div class="rangee">
      ${lien("#/gabarit/tatouage", "ui-btn", `${icone("telecharger")}${estMembre(p) ? "Gabarit du déroulé" : "Gabarit à l’échelle"}`)}
      ${lien("#/calque/tatouage", "ui-btn ui-btn--outline", "Calque")}</div>
    <p class="ui-note">${vide ? "Ajoutez au moins un motif pour sortir la pièce." : "Le gabarit porte la jointure, l’axe de la face visible, les mesures et la légende des motifs (nom, aire, source)."}</p>
    ${alertesUsage(motifsDe(p))}`;
}

function etapes(): string {
  return [
    etape(1, "Zone du corps", resumeZone(), etapeZone(), true, ouvertes.has(1)),
    etape(2, "Bandes et panneaux", resumeComposition(), etapeComposition(), true, ouvertes.has(2)),
    etape(3, "Sortie", "Gabarit à l’échelle pour le tatoueur, calque", etapeSortie(), true, ouvertes.has(3)),
  ].join("");
}

// ---------- Aperçus ----------

const formesSvg = (p: PieceTatouage) => svgDessin({ ...dessinDeroule(p), traits: [] }, { ecran: true }).replace(/^<svg[^>]*>|<\/svg>$/g, "");

function svgDeroule(): string {
  const p = etat();
  const { l, h } = dimensions(p);
  const pg = Math.max(3, Math.min(l, h) / 32);
  const cadre = (id: string, x: number, y: number, w: number, hh: number, libelle: string) =>
    `<g class="cadre${sel === id ? " cadre--choisi" : ""}"><rect data-cadre="${id}" x="${x}" y="${y}" width="${w}" height="${hh}" tabindex="0" role="button" aria-pressed="${sel === id}" aria-label="${esc(libelle)}"/>
     ${sel === id ? `<rect class="tat-poignee" data-poignee="${id}" x="${x + w - pg}" y="${y + hh - pg}" width="${pg}" height="${pg}"/>` : ""}</g>`;
  const cadres = [
    ...p.bandes.map((b) => cadre(b.id, 0, b.y, l, b.hauteur, `${nomElement(b.id)}, ${Math.round(b.hauteur)} mm de haut, à ${Math.round(b.y)} mm du haut`)),
    ...p.panneaux.map((q) => cadre(q.id, q.x, q.y, q.largeur, q.hauteur, `${nomElement(q.id)}, ${Math.round(q.largeur)} sur ${Math.round(q.hauteur)} mm, à ${Math.round(q.x)} mm de la jointure et ${Math.round(q.y)} mm du haut`)),
  ].join("");
  const reperes = estMembre(p)
    ? `<line x1="${l / 2}" y1="-2" x2="${l / 2}" y2="${h + 2}" class="axe"/><line x1="0" y1="-4" x2="0" y2="${h + 4}" class="jointure"/><line x1="${l}" y1="-4" x2="${l}" y2="${h + 4}" class="jointure"/>`
    : "";
  return `<svg id="deroule-svg" viewBox="-6 -6 ${l + 12} ${h + 12}" role="group" aria-label="Déroulé de la pièce">
    <rect x="0" y="0" width="${l}" height="${h}" class="fond"/>${reperes}<g id="d-formes">${formesSvg(p)}</g><g id="d-cadres">${cadres}</g></svg>`;
}

function apercus(): string {
  const p = etat();
  const ids = motifsDe(p);
  const melange = phraseMelange(airesDe(ids));
  const { l, h } = dimensions(p);
  const membre = estMembre(p);
  const passages = formesElements(p)
    .filter((e) => e.passages)
    .map((e) => `<div class="mesure"><div class="v">${pluriel(e.passages!, "passage")}</div><div class="l">${esc(nomElement(e.id))}${membre ? ", tombent juste à la jointure" : ", sur toute la largeur"}</div></div>`);
  return `
    ${p.nom ? `<p><strong>${esc(p.nom)}</strong></p>` : ""}
    ${melange ? `<div class="ui-alert alerte-usage" role="note">${icone("alerte")}<div class="ui-alert__title">${esc(melange)}</div><div class="ui-alert__description">Rien ne l’empêche, mais chaque motif garde son origine : le gabarit cite chacun. <a href="#/reperes">Pourquoi c’est signalé</a></div></div>` : ""}
    <div class="deroule" id="deroule">${svgDeroule()}</div>
    <p class="ui-note">${membre ? "Pointillés aux bords : la jointure, à l’arrière du membre ; au milieu, l’axe de la face visible. " : ""}Faites glisser un élément ; une fois choisi, son coin en bas à droite le redimensionne. Au clavier : flèches pour déplacer (Maj : 10 mm), Alt + flèches pour redimensionner, Entrée pour régler, Suppr pour retirer.</p>
    <div class="mesures">
      <div class="mesure"><div class="v">${mm(l, 0)}</div><div class="l">${membre ? "Tour moyen du déroulé" : "Largeur"}</div></div>
      <div class="mesure"><div class="v">${mm(h, 0)}</div><div class="l">${membre ? "Longueur le long de la peau" : "Hauteur"}</div></div>
      ${passages.join("")}
    </div>
    ${
      membre
        ? `<div class="piece-3d"><div id="membre" role="img" aria-label="Aperçu de la pièce posée sur le membre, vue de face">${svgMembre(p, rotation)}</div>
      <label class="ui-field curseur"><span class="ui-label">Tourner le membre</span><input type="range" id="t-rotation-membre" min="-180" max="180" value="${rotation}" /></label></div>`
        : ""
    }`;
}

export function afficherTatouage(section: HTMLElement): void {
  etat();
  section.querySelector("#etapes")!.innerHTML = etapes();
  section.querySelector("#apercus")!.innerHTML = apercus();
}

function rafraichirApercus(section: HTMLElement) {
  section.querySelector("#apercus")!.innerHTML = apercus();
  const r = (n: number, txt: string) => {
    const z = section.querySelector(`#resume-${n}`);
    if (z) z.textContent = txt;
  };
  r(1, resumeZone());
  r(2, resumeComposition());
}

function toutRedessiner(section: HTMLElement, focus?: string) {
  afficherTatouage(section);
  if (focus) section.querySelector<HTMLElement>(focus)?.focus();
}

// ---------- Actions ----------

export function composantTatouage(n: number, ouvert: boolean): void {
  if (ouvert) ouvertes.add(n);
  else ouvertes.delete(n);
}

export function ouvrirTatouage(p: PieceTatouage, id: string | null, nom: string): void {
  t = { ...PIECE_VIDE, ...p, id, nom };
  sel = null;
  pile = [];
  refaire = [];
  sauver();
}

export function tatouageAEnregistrer(): { piece: PieceTatouage; id: string | null; nom: string; motifs: string[] } | null {
  const p = piece();
  const motifs = motifsDe(p);
  if (!motifs.length) {
    annoncer("Ajoutez au moins un motif avant d’enregistrer.");
    return null;
  }
  return { piece: p, id: etat().id, nom: etat().nom, motifs };
}

/** Motifs de la pièce en cours (pour proposer son aire au tirage au hasard). */
export const tatouageAEnregistrerMotifs = (): string[] => motifsDe(piece());

/** Remplace la pièce par une pièce tirée au hasard sur la même zone ; Ctrl+Z revient à la précédente. */
export function hasardTatouage(section: HTMLElement, reserve: Candidat[], n: number) {
  memoriser();
  t = { ...etat(), ...tatouageAuHasard(piece(), reserve, graine(n), identifiant) };
  sel = null;
  ouvertes.add(2);
  sauver();
  afficherTatouage(section);
}

export async function nouveauTatouage(): Promise<boolean> {
  const p = etat();
  if ((p.bandes.length || p.panneaux.length) && !(await confirmer("Nouvelle pièce ?", "La pièce en cours est remplacée (une pièce enregistrée reste dans Mes compositions).", "Nouvelle pièce"))) return false;
  ouvrirTatouage({ ...PIECE_VIDE, zone: p.zone, tourHaut: p.tourHaut, tourBas: p.tourBas, longueur: p.longueur, largeur: p.largeur, hauteur: p.hauteur }, null, "");
  return true;
}

async function ajouterBande(section: HTMLElement) {
  const p = etat();
  const { l, h } = dimensions(p);
  const bas = p.bandes.reduce((m, b) => Math.max(m, b.y + b.hauteur), 0);
  memoriser();
  const b: Bande = contenir({ id: identifiant("bande"), y: bas >= h - 10 ? 0 : bas, hauteur: Math.min(30, h), sequence: [], espacement: 3, symetrie: "translation", filets: 1, epaisseurFilet: 1, ecartFilet: 1.5 }, l, h);
  p.bandes = [...p.bandes, b];
  sel = b.id;
  ouvertes.add(2);
  sauver();
  toutRedessiner(section);
  const id = await choisirUnMotif("Premier motif de la bande");
  if (id) {
    remplacer(b.id, { sequence: [id] });
    sauver();
  }
  toutRedessiner(section, "#t-ajouter-motif");
}

async function ajouterPanneau(section: HTMLElement) {
  const p = etat();
  const { l, h } = dimensions(p);
  const cote = Math.min(60, l / 3, h / 3);
  memoriser();
  const q: Panneau = contenir({ id: identifiant("panneau"), x: l / 2 - cote / 2, y: h / 2 - cote / 2, largeur: cote, hauteur: cote, motif: null, miroir: false, rotation: 0, pavage: 1 }, l, h);
  p.panneaux = [...p.panneaux, q];
  sel = q.id;
  ouvertes.add(2);
  sauver();
  toutRedessiner(section);
  const id = await choisirUnMotif("Motif du panneau");
  if (id) {
    remplacer(q.id, { motif: id });
    sauver();
  }
  toutRedessiner(section, "#t-choisir-motif");
}

function supprimerElement(section: HTMLElement, id: string) {
  const p = etat();
  const nom = nomElement(id);
  memoriser();
  p.bandes = p.bandes.filter((b) => b.id !== id);
  p.panneaux = p.panneaux.filter((q) => q.id !== id);
  if (sel === id) sel = null;
  sauver();
  toutRedessiner(section, "#t-ajouter-bande");
  annoncer(`${nom} supprimé${nom.startsWith("Bande") ? "e" : ""}. Ctrl+Z pour annuler.`);
}

function annulerOuRetablir(section: HTMLElement, annuler: boolean, depuis?: string | null) {
  if (restaurer(annuler ? pile : refaire, annuler ? refaire : pile)) {
    // Depuis le déroulé, le focus reste sur l’élément s’il existe encore ; sinon sur le bouton.
    toutRedessiner(section, depuis && element(depuis) ? `[data-cadre="${depuis}"]` : annuler ? "#t-annuler" : "#t-retablir");
    annoncer(annuler ? "Modification annulée." : "Modification rétablie.");
  }
}

export async function clicTatouage(section: HTMLElement, ev: Event): Promise<void> {
  const cible = ev.target as Element;
  const p = etat();
  const r = cible.closest<HTMLElement>("[data-radio] [data-v]");
  if (r) {
    const nom = r.closest<HTMLElement>("[data-radio]")!.dataset.radio!;
    const v = r.dataset.v!;
    if (nom === "t-zone") {
      if (v === p.zone) return;
      memoriser();
      Object.assign(p, { zone: v as ZoneCorps }, ZONES[v as ZoneCorps].defaut);
      recadrer();
    } else if (sel) {
      memoriser();
      if (nom === "t-symetrie") remplacer(sel, { symetrie: v as Symetrie });
      else if (nom === "t-filets") remplacer(sel, { filets: Number(v) as 0 | 1 | 2 });
      else if (nom === "t-rotation") remplacer(sel, { rotation: Number(v) as Rotation });
      else if (nom === "t-alterne") remplacer(sel, { alterne: v as Symetrie });
    }
    sauver();
    toutRedessiner(section, `[data-radio="${nom}"] [data-v="${v}"]`);
    return;
  }
  const choix = cible.closest<HTMLElement>("[data-t-sel]");
  if (choix) {
    sel = sel === choix.dataset.tSel ? null : choix.dataset.tSel!;
    toutRedessiner(section, `[data-t-sel="${choix.dataset.tSel}"]`);
    return;
  }
  const suppr = cible.closest<HTMLElement>("[data-t-suppr]");
  if (suppr) return supprimerElement(section, suppr.dataset.tSuppr!);
  const retirer = cible.closest<HTMLElement>("[data-t-retirer]");
  if (retirer && sel) {
    const b = trouver(sel).bande;
    if (!b) return;
    memoriser();
    remplacer(sel, { sequence: b.sequence.filter((_, i) => i !== Number(retirer.dataset.tRetirer)) });
    sauver();
    return toutRedessiner(section, "#t-ajouter-motif");
  }
  const retirerP = cible.closest<HTMLElement>("[data-t-retirer-p]");
  if (retirerP && sel) {
    const q = trouver(sel).panneau;
    if (!q) return;
    memoriser();
    const ids = [q.motif, ...(q.autres ?? [])].filter((x): x is string => !!x).filter((_, i) => i !== Number(retirerP.dataset.tRetirerP));
    remplacer(sel, { motif: ids[0] ?? null, autres: ids.slice(1) });
    sauver();
    return toutRedessiner(section, "#t-choisir-motif");
  }
  const id = cible.closest<HTMLElement>("button")?.id;
  if (id === "t-ajouter-bande") await ajouterBande(section);
  else if (id === "t-ajouter-panneau") await ajouterPanneau(section);
  else if (id === "t-annuler") annulerOuRetablir(section, true);
  else if (id === "t-retablir") annulerOuRetablir(section, false);
  else if (id === "t-ajouter-motif" && sel) {
    const m = await choisirUnMotif("Ajouter un motif à la bande");
    const b = trouver(sel).bande;
    if (m && b && b.sequence.length < MAX_BANDE) {
      memoriser();
      remplacer(sel, { sequence: [...b.sequence, m] });
      sauver();
    }
    toutRedessiner(section, "#t-ajouter-motif");
  } else if (id === "t-choisir-motif" && sel) {
    const m = await choisirUnMotif("Motif du panneau");
    const q = trouver(sel).panneau;
    if (m && q) {
      memoriser();
      const ids = [q.motif, ...(q.autres ?? [])].filter((x): x is string => !!x);
      if (ids.length < MAX_PANNEAU) ids.push(m);
      remplacer(sel, { motif: ids[0], autres: ids.slice(1) });
      sauver();
    }
    toutRedessiner(section, "#t-choisir-motif");
  }
}

let saisieEnCours = false;
export function saisieTatouage(section: HTMLElement, cible: HTMLInputElement): void {
  const p = etat();
  const id = cible.id;
  const n = (def: number, min = 0, max = 5000) => lireNombre(cible, def, min, max);
  if (id === "t-rotation-membre") {
    rotation = Number(cible.value);
    const z = section.querySelector("#membre");
    if (z) z.innerHTML = svgMembre(p, rotation);
    return;
  }
  if (!id.startsWith("t-")) return;
  // Une suite de frappes dans un même champ ne compte que pour une modification à annuler.
  if (!saisieEnCours) {
    memoriser();
    saisieEnCours = true;
    cible.addEventListener("blur", () => (saisieEnCours = false), { once: true });
  }
  if (id === "t-tourHaut") p.tourHaut = n(p.tourHaut, 50, 1500);
  else if (id === "t-tourBas") p.tourBas = n(p.tourBas, 50, 1500);
  else if (id === "t-longueur") p.longueur = n(p.longueur, 20, 1500);
  else if (id === "t-largeurZ") p.largeur = n(p.largeur, 20, 1500);
  else if (id === "t-hauteurZ") p.hauteur = n(p.hauteur, 20, 1500);
  else if (sel) {
    const { bande: b, panneau: q } = trouver(sel);
    const e = b ?? q!;
    if (id === "t-y") remplacer(sel, { y: n(e.y) });
    else if (id === "t-hauteur") remplacer(sel, { hauteur: n(e.hauteur, 5) });
    else if (id === "t-x" && q) remplacer(sel, { x: n(q.x) });
    else if (id === "t-largeur" && q) remplacer(sel, { largeur: n(q.largeur, 5) });
    else if (id === "t-pavage" && q) remplacer(sel, { pavage: Math.round(n(q.pavage, 1, 16)) });
    else if (id === "t-miroir" && q) remplacer(sel, { miroir: cible.checked });
    else if (id === "t-espacement" && b) remplacer(sel, { espacement: n(b.espacement, 0, 200) });
    else if (id === "t-epaisseur" && b) remplacer(sel, { epaisseurFilet: n(b.epaisseurFilet, 0.2, 20) });
    else if (id === "t-ecart" && b) remplacer(sel, { ecartFilet: n(b.ecartFilet, 0, 50) });
  }
  if (["t-tourHaut", "t-tourBas", "t-longueur", "t-largeurZ", "t-hauteurZ"].includes(id)) recadrer();
  sauver();
  // Passer d’un motif seul à un pavage fait apparaître (ou disparaître) « Une case sur deux ».
  const q = sel ? trouver(sel).panneau : undefined;
  if (id === "t-pavage" && q && (q.pavage > 1) !== !!section.querySelector('[data-radio="t-alterne"]')) {
    const pos = cible.selectionStart;
    toutRedessiner(section, "#t-pavage");
    const champ = section.querySelector<HTMLInputElement>("#t-pavage");
    if (champ && pos !== null) champ.setSelectionRange?.(pos, pos);
    return;
  }
  rafraichirApercus(section);
}

/** Déplace (ou redimensionne) un élément de dx, dy millimètres, avec le magnétisme. */
function deplacer(id: string, depart: Bande | Panneau, dx: number, dy: number, taille: boolean, aimant: boolean) {
  const p = etat();
  const c = cibles(p, id);
  const seuil = aimant ? Math.max(1.5, dimensions(p).l / 90) : 0;
  const q = "x" in depart ? depart : null;
  if (taille) {
    const modif: Partial<Panneau> = { hauteur: aimanter(depart.y + depart.hauteur + dy, [0], c.y, seuil) - depart.y };
    if (q) modif.largeur = aimanter(q.x + q.largeur + dx, [0], c.x, seuil) - q.x;
    remplacer(id, modif);
  } else {
    const modif: Partial<Panneau> = { y: aimanter(depart.y + dy, [0, depart.hauteur], c.y, seuil) };
    if (q) modif.x = aimanter(q.x + dx, [0, q.largeur], c.x, seuil);
    remplacer(id, modif);
  }
}

export function toucheTatouage(section: HTMLElement, ev: KeyboardEvent): void {
  const cible = ev.target as HTMLElement;
  const dansChamp = cible.matches("input, textarea, select");
  if ((ev.ctrlKey || ev.metaKey) && !dansChamp) {
    const k = ev.key.toLowerCase();
    if (k === "z" || k === "y") {
      ev.preventDefault();
      annulerOuRetablir(section, k === "z" && !ev.shiftKey, cible.getAttribute("data-cadre"));
    }
    return;
  }
  const id = cible.getAttribute("data-cadre");
  const el = id ? element(id) : undefined;
  if (!id || !el) return;
  if (ev.key === "Delete" || ev.key === "Backspace") {
    ev.preventDefault();
    return supprimerElement(section, id);
  }
  if (ev.key === "Enter" || ev.key === " ") {
    ev.preventDefault();
    sel = id;
    ouvertes.add(2);
    return toutRedessiner(section, `[data-cadre="${id}"]`);
  }
  const pas = ev.shiftKey ? 10 : 1;
  const d = ({ ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] } as Record<string, number[]>)[ev.key];
  if (!d) return;
  ev.preventDefault();
  memoriser();
  deplacer(id, structuredClone(el), d[0], d[1], ev.altKey, false);
  sauver();
  rafraichirApercus(section);
  section.querySelector<HTMLElement>(`[data-cadre="${id}"]`)?.focus();
}

export function pointeurTatouage(section: HTMLElement, ev: PointerEvent): void {
  const cible = ev.target as Element;
  const id = cible.getAttribute("data-cadre") ?? cible.getAttribute("data-poignee");
  const svg = cible.closest<SVGSVGElement>("#deroule-svg");
  const el = id ? element(id) : undefined;
  if (!id || !svg || !el || ev.button !== 0) return;
  ev.preventDefault();
  const taille = cible.hasAttribute("data-poignee");
  const depart = structuredClone(el);
  const point = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
  const p0 = point(ev);
  let bouge = false;
  const avant = JSON.stringify(piece());
  const deplacement = (e: PointerEvent) => {
    const p1 = point(e);
    if (!bouge && Math.hypot(p1.x - p0.x, p1.y - p0.y) < 0.5) return;
    bouge = true;
    deplacer(id, depart, p1.x - p0.x, p1.y - p0.y, taille, !e.altKey);
    svg.querySelector("#d-formes")!.innerHTML = formesSvg(etat());
    const n = element(id)!;
    const x = "x" in n ? n.x : 0, w = "largeur" in n ? n.largeur : dimensions(etat()).l;
    const r = svg.querySelector<SVGRectElement>(`[data-cadre="${id}"]`)!;
    r.setAttribute("x", String(x));
    r.setAttribute("y", String(n.y));
    r.setAttribute("width", String(w));
    r.setAttribute("height", String(n.hauteur));
    const pg = svg.querySelector<SVGRectElement>(`[data-poignee="${id}"]`);
    if (pg) {
      const c = Number(pg.getAttribute("width"));
      pg.setAttribute("x", String(x + w - c));
      pg.setAttribute("y", String(n.y + n.hauteur - c));
    }
  };
  const fin = () => {
    removeEventListener("pointermove", deplacement);
    removeEventListener("pointerup", fin);
    removeEventListener("pointercancel", fin);
    if (bouge) {
      pile.push(avant);
      refaire = [];
      sauver();
    }
    sel = id;
    ouvertes.add(2);
    toutRedessiner(section, `[data-cadre="${id}"]`);
  };
  addEventListener("pointermove", deplacement);
  addEventListener("pointerup", fin);
  addEventListener("pointercancel", fin);
}

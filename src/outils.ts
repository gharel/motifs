// Outils d’interface partagés : sélecteurs, échappement, nombres, icônes, annonces, dialogues.

export const NBSP = " ";
/** Espace fine insécable, avant : ; ! ? et dans « », comme dans le socle. */
export const FINE = " ";

export function $<T extends Element = HTMLElement>(sel: string, racine: ParentNode = document): T {
  const el = racine.querySelector<T>(sel);
  if (!el) throw new Error(`Élément introuvable : ${sel}`);
  return el;
}

export function $$<T extends Element = HTMLElement>(sel: string, racine: ParentNode = document): T[] {
  return Array.from(racine.querySelectorAll<T>(sel));
}

const ENTITES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export function esc(texte: unknown): string {
  return String(texte ?? "").replace(/[&<>"']/g, (c) => ENTITES[c]);
}

/** Nombre à la française : virgule décimale, espace fine pour les milliers. */
export function nombre(v: number, decimales = 1): string {
  return v.toLocaleString("fr-FR", { maximumFractionDigits: decimales }).replace(/ | /g, FINE);
}

export function mm(v: number, decimales = 1): string {
  return `${nombre(v, decimales)}${NBSP}mm`;
}

export function pluriel(n: number, singulier: string, plurielForme = `${singulier}s`): string {
  return `${nombre(n, 0)}${NBSP}${n > 1 ? plurielForme : singulier}`;
}

export function icone(nom: string, classe = "icone"): string {
  return `<svg class="${classe}" aria-hidden="true" focusable="false"><use href="#i-${nom}"/></svg>`;
}

export function dateCourte(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
}

export function aujourdhui(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function identifiant(prefixe: string): string {
  const alea = crypto.getRandomValues(new Uint32Array(2));
  return `${prefixe}-${Date.now().toString(36)}-${alea[0].toString(36)}${alea[1].toString(36)}`.slice(0, 32);
}

export function telecharger(contenu: Blob, nom: string): void {
  const url = URL.createObjectURL(contenu);
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Nom de fichier sans accents ni espaces. */
export function nomDeFichier(texte: string): string {
  return (
    texte
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "motif"
  );
}

// ---------- Annonces (région vivante, visible brièvement) ----------

let minuterie = 0;
export function annoncer(message: string): void {
  const zone = $("#annonce");
  zone.textContent = message;
  zone.hidden = false;
  clearTimeout(minuterie);
  minuterie = window.setTimeout(() => (zone.hidden = true), 4000);
}

// ---------- Dialogue de confirmation ----------

export function confirmer(titre: string, texte: string, action: string, destructif = false): Promise<boolean> {
  return new Promise((resoudre) => {
    const d = $<HTMLDialogElement>("#dialogue");
    d.innerHTML = `<form method="dialog" class="dialogue">
      <h2 id="dialogue-titre">${esc(titre)}</h2>
      <p class="ui-note">${esc(texte)}</p>
      <div class="rangee fin">
        <button class="ui-btn ui-btn--outline" value="non">Annuler</button>
        <button class="ui-btn${destructif ? " ui-btn--destructive" : ""}" value="oui">${esc(action)}</button>
      </div>
    </form>`;
    d.setAttribute("aria-labelledby", "dialogue-titre");
    d.addEventListener("close", () => resoudre(d.returnValue === "oui"), { once: true });
    d.showModal();
  });
}

/** Dialogue libre : contenu HTML, rend la valeur du bouton choisi (ou "" si fermé). */
export function dialogue(html: string, avant?: (d: HTMLDialogElement) => void): Promise<string> {
  return new Promise((resoudre) => {
    const d = $<HTMLDialogElement>("#dialogue");
    d.innerHTML = `<form method="dialog" class="dialogue">${html}</form>`;
    const titre = d.querySelector("h2");
    if (titre) {
      titre.id = "dialogue-titre";
      d.setAttribute("aria-labelledby", "dialogue-titre");
    }
    avant?.(d);
    d.returnValue = "";
    // Entrée dans un champ valide avec le bouton principal, et non avec le premier bouton (« Annuler »).
    const form = d.querySelector("form")!;
    form.addEventListener("keydown", (e) => {
      const champ = e.target as HTMLElement;
      if (e.key !== "Enter" || e.defaultPrevented || !champ.matches("input:not([type=search]):not([type=checkbox]):not([type=radio])")) return;
      const principal = form.querySelector<HTMLButtonElement>(".rangee.fin .ui-btn:not(.ui-btn--outline):not(.ui-btn--ghost)[value]");
      if (!principal) return;
      e.preventDefault();
      form.requestSubmit(principal);
    });
    d.addEventListener("close", () => resoudre(d.returnValue), { once: true });
    d.showModal();
  });
}

/** Lit un nombre d’un champ, borné ; rend la valeur par défaut si vide ou illisible. */
export function lireNombre(champ: HTMLInputElement, defaut: number, min = -Infinity, max = Infinity): number {
  const v = Number(champ.value.replace(",", "."));
  if (!champ.value.trim() || !Number.isFinite(v)) return defaut;
  return Math.min(max, Math.max(min, v));
}

export function naviguer(adresse: string): void {
  if (location.hash === adresse) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = adresse;
}

/** Demande un nom (texte court) ; rend null si l’on annule. */
export async function demanderNom(titre: string, valeur: string, exemple: string, libelle = "Nom"): Promise<string | null> {
  let saisi = "";
  const r = await dialogue(
    `<h2>${esc(titre)}</h2>
     <label class="ui-field"><span class="ui-label">${esc(libelle)}</span><input class="ui-input" id="champ-nom" required maxlength="80" value="${esc(valeur)}" placeholder="${esc(exemple)}" /></label>
     <div class="rangee fin"><button class="ui-btn ui-btn--outline" value="" formnovalidate>Annuler</button><button class="ui-btn" value="ok">Valider</button></div>`,
    (d) => {
      const champ = d.querySelector<HTMLInputElement>("#champ-nom")!;
      champ.addEventListener("input", () => (saisi = champ.value.trim()));
      saisi = champ.value.trim();
    },
  );
  return r === "ok" && saisi ? saisi : null;
}

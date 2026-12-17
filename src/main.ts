// Point d’entrée : thème, navigation par adresse (#/vue/paramètres?requête), service worker.

import "@fontsource-variable/inter";
import "./styles/socle-shadcn.css";
import "./styles/app.css";
import { definirPersonnels } from "./corpus";
import { allerEnHaut } from "./fiches";
import { abonnerMaj, appliquerMaj, demarrerMaj, etatMaj } from "./maj";
import { lister } from "./stockage";
import { defilementRetenu, retenir, suivreDefilement } from "./navigation";
import { chargerJusqua } from "./vues/lots";
import { $, $$, FINE } from "./outils";
import type { Vue } from "./vues/vue";
import { vueCatalogue } from "./vues/catalogue";
import { vueMotif } from "./vues/motif";
import { vueReperes } from "./vues/reperes";
import { vueReglages } from "./vues/reglages";
import { vueAtelier } from "./vues/atelier";
import { vueGabarit } from "./vues/gabarit";
import { vueCalque } from "./vues/calque";
import { vueMesMotifs, vueImport } from "./vues/mes-motifs";
import { vueEditeur } from "./vues/editeur";
import { vueCarnet, vuePiece } from "./vues/carnet";
import { vueEssences } from "./vues/essences";
import { vueApprendre } from "./vues/apprendre";
import { vuePlanches } from "./vues/planches";
import { vueApercu } from "./vues/apercu";
import { vueProfondeurs } from "./vues/profondeurs";

const VUES: Record<string, Vue> = {
  catalogue: vueCatalogue,
  motif: vueMotif,
  apprendre: vueApprendre,
  planches: vuePlanches,
  atelier: vueAtelier,
  gabarit: vueGabarit,
  calque: vueCalque,
  apercu: vueApercu,
  profondeurs: vueProfondeurs,
  carnet: vueCarnet,
  piece: vuePiece,
  essences: vueEssences,
  "mes-motifs": vueMesMotifs,
  import: vueImport,
  editeur: vueEditeur,
  reperes: vueReperes,
  reglages: vueReglages,
};

// ---------- Thème commun aux outils : système, clair, sombre ----------

const CLE_THEME = "skazy-outils:theme";
const racine = document.documentElement;
const boutonTheme = $("#bouton-theme");
const NOMS_THEME = {
  systeme: `Thème${FINE}: celui du système. Changer de thème`,
  light: `Thème${FINE}: clair. Changer de thème`,
  dark: `Thème${FINE}: sombre. Changer de thème`,
};
const ICONES_THEME = { systeme: "#i-systeme", light: "#i-soleil", dark: "#i-lune" };
const metas = $$<HTMLMetaElement>('meta[name="theme-color"]');
const couleursInitiales = metas.map((m) => m.content);
type Theme = "light" | "dark" | null;
const lireTheme = (): Theme => {
  try {
    const t = JSON.parse(localStorage.getItem(CLE_THEME) ?? "null");
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
};
let theme = lireTheme();
function appliquerTheme(t: Theme) {
  theme = t;
  if (t) racine.dataset.theme = t;
  else delete racine.dataset.theme;
  const etat = t ?? "systeme";
  boutonTheme.setAttribute("aria-label", NOMS_THEME[etat]);
  boutonTheme.title = NOMS_THEME[etat];
  $("use", boutonTheme).setAttribute("href", ICONES_THEME[etat]);
  const fond = getComputedStyle(racine).getPropertyValue("--theme-color").trim();
  metas.forEach((m, i) => (m.content = t ? fond : couleursInitiales[i]));
}
boutonTheme.addEventListener("click", () => {
  const suivant: Theme = theme === null ? "light" : theme === "light" ? "dark" : null;
  try {
    if (suivant) localStorage.setItem(CLE_THEME, JSON.stringify(suivant));
    else localStorage.removeItem(CLE_THEME);
  } catch {
    // Stockage interdit : le thème vaut pour cette visite.
  }
  appliquerTheme(suivant);
});
addEventListener("storage", (e) => {
  if (e.key === CLE_THEME || e.key === null) appliquerTheme(lireTheme());
});
appliquerTheme(theme);

// ---------- Navigation ----------

/** Onglet principal allumé pour chaque écran. */
const ONGLET: Record<string, string> = {
  catalogue: "catalogue",
  motif: "catalogue",
  apprendre: "catalogue",
  planches: "catalogue",
  atelier: "atelier",
  gabarit: "atelier",
  calque: "atelier",
  apercu: "atelier",
  profondeurs: "atelier",
  carnet: "carnet",
  piece: "carnet",
  essences: "carnet",
  "mes-motifs": "mes-motifs",
  import: "mes-motifs",
  editeur: "mes-motifs",
  reperes: "reperes",
  reglages: "reglages",
};

let vueCourante: string | null = null;
let premiere = true;

async function afficher(ancienneUrl?: string): Promise<void> {
  if (ancienneUrl) retenir(ancienneUrl);
  const brut = location.hash.replace(/^#\/?/, "");
  const [chemin, requete = ""] = brut.split("?");
  const [id, ...params] = chemin.split("/").map((p) => decodeURIComponent(p));
  const nom = id && id in VUES ? id : "catalogue";
  if (vueCourante && vueCourante !== nom) VUES[vueCourante].quitter?.();
  const changement = vueCourante !== nom;
  vueCourante = nom;
  $$<HTMLElement>(".vue").forEach((s) => (s.hidden = s.dataset.vue !== nom));
  const onglet = ONGLET[nom];
  $$("[data-nav]").forEach((a) => {
    const actif = a.dataset.nav === nom || (a.dataset.nav === onglet && !$$(`.laterale [data-nav="${nom}"]`).length) || (a.closest(".onglets-bas") && a.dataset.nav === onglet);
    if (actif) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  const section = $<HTMLElement>(`.vue[data-vue="${nom}"]`);
  // Une liste garde sa position tant que seuls ses filtres changent ; tout autre écran, y compris une autre fiche
  // de la même vue (motif → motif voisin), s’ouvre en haut.
  const estListe = nom === "catalogue" || nom === "mes-motifs";
  const arrivee = changement || !estListe;
  // Avant le rendu : la page ne garde pas la position (ni l’inertie) de l’écran quitté, qui l’emmènerait en bas de la nouvelle fiche.
  if (arrivee && !estListe && !premiere) window.scrollTo(0, 0);
  await VUES[nom].afficher(section, params, new URLSearchParams(requete));
  const titre = section.querySelector("h1");
  document.title = titre && nom !== "catalogue" ? `${titre.textContent} · Motifs` : "Motifs";
  if (arrivee && (!premiere || !estListe)) {
    const y = estListe ? defilementRetenu(location.hash) : null;
    if (y) {
      chargerJusqua(y + innerHeight);
      window.scrollTo(0, y);
    } else allerEnHaut();
    if (titre && !premiere) {
      titre.setAttribute("tabindex", "-1");
      titre.focus({ preventScroll: true });
    }
  }
  premiere = false;
}

suivreDefilement();
addEventListener("hashchange", (e) => void afficher(e.oldURL));

// ---------- Installation ----------

interface EvenementInstallation extends Event {
  prompt(): Promise<void>;
}
let invite: EvenementInstallation | null = null;
const boutonInstaller = $<HTMLButtonElement>("#bouton-installer");
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  invite = e as EvenementInstallation;
  boutonInstaller.hidden = false;
});
boutonInstaller.addEventListener("click", async () => {
  if (!invite) return;
  await invite.prompt();
  invite = null;
  boutonInstaller.hidden = true;
});
addEventListener("appinstalled", () => (boutonInstaller.hidden = true));

// ---------- Service worker : hors ligne et mise à jour annoncée ----------

/** La page vient du réseau d’abord (sw.js) : elle est souvent déjà la nouvelle version quand le service worker finit. */
async function pageDejaAJour(): Promise<boolean> {
  const script = document.querySelector('script[type="module"][src]')?.getAttribute("src");
  const reponse = await fetch("./", { cache: "no-store" });
  return !!script && reponse.ok && (await reponse.text()).includes(script);
}

// Jamais de rechargement sans accord : un motif peut être en cours dans l’atelier ou l’éditeur.
if (import.meta.env.PROD) demarrerMaj({ url: "./sw.js", dejaAJour: pageDejaAJour });
abonnerMaj(() => ($("#maj").hidden = etatMaj() !== "prete"));
$("#maj-recharger").addEventListener("click", () => void appliquerMaj());

// ---------- Démarrage ----------

async function demarrer() {
  try {
    definirPersonnels(await lister("mesMotifs"));
  } catch {
    // IndexedDB indisponible (navigation privée stricte) : le corpus reste consultable.
  }
  if (!location.hash) history.replaceState(null, "", "#/catalogue");
  await afficher();
  finirLancement();
}

/** Écran de lancement (index.html) : retiré en fondu quand le premier écran est affiché, au plus tard après 10 s. */
function finirLancement() {
  const l = document.getElementById("lancement");
  if (!l || l.dataset.fin) return;
  l.dataset.fin = "1";
  try {
    sessionStorage.removeItem("motifs:reparation");
  } catch {
    // stockage bloqué
  }
  l.classList.add("fini");
  l.setAttribute("aria-hidden", "true");
  setTimeout(() => l.remove(), 300);
}
setTimeout(finirLancement, 10_000);
void demarrer();

/** Après une modification de Mes motifs ou une restauration : relire les motifs personnels. */
export async function rechargerPersonnels(): Promise<void> {
  definirPersonnels(await lister("mesMotifs"));
}

// Fichier maître : perso/socle/fiches.ts. Copie identique dans Acro, Braise, Fonte et Motifs ;
// une modification se fait ici, puis se recopie (vérifier avec cmp).
//
// Deux aides pour les fiches d’une bibliothèque :
// - allerEnHaut() : remet la page en haut à l’ouverture d’une fiche, même si le doigt
//   vient de lancer un défilement par inertie (iPhone) ou si la fiche se dessine en plusieurs fois ;
// - suivreBalayage() : passe à la fiche précédente ou suivante par un balayage horizontal
//   (doigt) ou par les flèches gauche et droite (clavier).

let reprise = 0;

/**
 * Met la page en haut, puis l’y garde pendant les deux images suivantes (rendu en plusieurs
 * temps, images qui arrivent), sauf si la personne défile elle-même entre-temps.
 */
export function allerEnHaut(): void {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const racine = document.documentElement;
  // Couper l’inertie : sur iPhone, un défilement lancé continue après scrollTo et
  // emmène la nouvelle page vers le bas. Un overflow hidden d’un instant l’arrête.
  // Seulement au doigt : sur ordinateur, la barre de défilement clignoterait.
  cancelAnimationFrame(reprise);
  if (matchMedia('(pointer: coarse)').matches && racine.style.overflow !== 'hidden') {
    const avant = racine.style.overflow;
    racine.style.overflow = 'hidden';
    void racine.offsetHeight;
    requestAnimationFrame(() => {
      if (racine.style.overflow === 'hidden') racine.style.overflow = avant;
    });
  }
  window.scrollTo(0, 0);
  let touche = false;
  const lacher = () => (touche = true);
  const opts = { passive: true, once: true } as const;
  addEventListener('wheel', lacher, opts);
  addEventListener('touchstart', lacher, opts);
  addEventListener('keydown', lacher, opts);
  // Une nouvelle navigation (Retour, autre fiche) reprend la main sur le défilement.
  addEventListener('popstate', lacher, opts);
  addEventListener('hashchange', lacher, opts);
  let images = 0;
  const garder = () => {
    if (touche) return finir();
    if (window.scrollY !== 0) window.scrollTo(0, 0);
    if (++images < 3) reprise = requestAnimationFrame(garder);
    else finir();
  };
  const finir = () => {
    removeEventListener('wheel', lacher);
    removeEventListener('touchstart', lacher);
    removeEventListener('keydown', lacher);
    removeEventListener('popstate', lacher);
    removeEventListener('hashchange', lacher);
  };
  reprise = requestAnimationFrame(garder);
}

export interface OptionsBalayage {
  /** Fiche précédente (-1) ou suivante (1). Renvoie faux s’il n’y en a pas. */
  aller: (sens: -1 | 1) => boolean;
  /** Élément à faire glisser à l’arrivée de la nouvelle fiche (sélecteur), sinon rien. */
  arrivee?: string;
  /** Flèches gauche et droite du clavier (vrai par défaut). */
  clavier?: boolean;
}

/** Zones où le doigt sert à autre chose : saisie, curseurs, dessins, bandes qui défilent. */
const EXCLUS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [data-sans-balayage], dialog, [role="dialog"]';

function defileEnLargeur(el: Element | null, borne: Element): boolean {
  for (let n = el; n && n !== borne; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 1) {
      const ox = getComputedStyle(n).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

function zoomee(): boolean {
  return (window.visualViewport?.scale ?? 1) > 1.01;
}

function animerArrivee(selecteur: string | undefined, sens: -1 | 1): void {
  if (!selecteur || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(selecteur);
      el?.animate?.(
        [
          { transform: `translateX(${sens * 28}px)`, opacity: 0.35 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 180, easing: 'cubic-bezier(.2,.7,.3,1)' },
      );
    }),
  );
}

/**
 * Suit les balayages horizontaux sur `cible` et les flèches du clavier.
 * Renvoie la fonction qui arrête le suivi.
 */
export function suivreBalayage(cible: HTMLElement, options: OptionsBalayage): () => void {
  let depart: { x: number; y: number; t: number } | null = null;
  const BORD = 24; // bords de l’écran laissés au geste « retour » du navigateur

  const debut = (e: TouchEvent) => {
    depart = null;
    if (e.touches.length !== 1 || zoomee()) return;
    const t = e.touches[0];
    if (!t) return;
    const el = e.target instanceof Element ? e.target : null;
    if (!el || el.closest(EXCLUS) || el.closest('svg [data-editable], [data-editeur]')) return;
    if (t.clientX < BORD || t.clientX > innerWidth - BORD) return;
    if (defileEnLargeur(el, cible)) return;
    depart = { x: t.clientX, y: t.clientY, t: performance.now() };
  };
  const fin = (e: TouchEvent) => {
    const d = depart;
    depart = null;
    if (!d || e.touches.length > 0) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - d.x;
    const dy = t.clientY - d.y;
    const duree = Math.max(1, performance.now() - d.t);
    const ample = Math.abs(dx) >= 70 || (Math.abs(dx) >= 40 && Math.abs(dx) / duree > 0.5);
    if (!ample || Math.abs(dx) < 2 * Math.abs(dy) || duree > 900) return;
    if (String(getSelection?.() ?? '').length > 0) return;
    const sens: -1 | 1 = dx < 0 ? 1 : -1;
    if (options.aller(sens)) animerArrivee(options.arrivee, sens);
  };
  const annuler = () => (depart = null);
  const touche = (e: KeyboardEvent) => {
    if (options.clavier === false || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const el = document.activeElement;
    if (el && el !== document.body && (el.closest(EXCLUS) || el.closest('[role="tablist"], [role="radiogroup"], [role="menu"], [role="listbox"]'))) return;
    if (document.querySelector('dialog[open], [role="dialog"]:not([hidden])')) return;
    const sens: -1 | 1 = e.key === 'ArrowLeft' ? -1 : 1;
    if (options.aller(sens)) {
      e.preventDefault();
      animerArrivee(options.arrivee, sens);
    }
  };

  cible.addEventListener('touchstart', debut, { passive: true });
  cible.addEventListener('touchend', fin, { passive: true });
  cible.addEventListener('touchcancel', annuler, { passive: true });
  addEventListener('keydown', touche);
  return () => {
    cible.removeEventListener('touchstart', debut);
    cible.removeEventListener('touchend', fin);
    cible.removeEventListener('touchcancel', annuler);
    removeEventListener('keydown', touche);
  };
}

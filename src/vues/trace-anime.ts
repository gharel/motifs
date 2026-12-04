// Tracé animé (proposition 017) : seulement pour un motif dont l’ordre du tracé est documenté par une source.
// Sous-chemins dans l’ordre ; lecture, pause, pas à pas ; étapes fixes si le mouvement est réduit.

import { citationCourte } from "../corpus";
import { dialogue, esc, icone } from "../outils";
import type { Motif } from "../types";

export function animerTrace(_section: HTMLElement, m: Motif): void {
  const o = m.ordreTrace;
  if (!o?.etapes.length) return;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let etape = 0, lecture = !reduit, minuterie = 0;
  const DUREE = 1400;

  void dialogue(
    `<h2>Tracé de ${esc(m.nom)}</h2>
     <p class="ui-note">Ordre du tracé d’après ${esc(citationCourte(o.source))}${o.page ? `, p.${" "}${esc(o.page)}` : ""}.</p>
     <div class="trace-anime"><svg viewBox="${m.trace.viewBox}" role="img" aria-label="Tracé de ${esc(m.nom)}, étape par étape">
       <path d="${m.trace.d}" fill-rule="${m.trace.remplissage}" class="fond-trace"/>
       ${o.etapes.map((d, i) => `<path class="etape" data-i="${i}" d="${esc(d)}"/>`).join("")}
     </svg></div>
     <p class="ui-note" id="etape-trace" role="status"></p>
     <div class="rangee">
       <button class="ui-btn ui-btn--outline" type="button" id="trace-lecture">${icone(reduit ? "lecture" : "pause")}${reduit ? "Lire" : "Pause"}</button>
       <button class="ui-btn ui-btn--outline" type="button" id="trace-pas">${icone("pas")}Étape suivante</button>
       <button class="ui-btn ui-btn--ghost" type="button" id="trace-debut">Recommencer</button>
       <button class="ui-btn" value="">Fermer</button>
     </div>`,
    (d) => {
      const chemins = Array.from(d.querySelectorAll<SVGPathElement>("path.etape"));
      const etat = d.querySelector("#etape-trace")!;
      const longueurs = chemins.map((p) => p.getTotalLength());
      const montrer = (n: number, animer: boolean) => {
        chemins.forEach((p, i) => {
          const L = longueurs[i];
          p.style.transition = "none";
          p.style.strokeDasharray = `${L}`;
          p.style.strokeDashoffset = i < n ? "0" : `${L}`;
          if (i === n - 1 && animer) {
            p.style.strokeDashoffset = `${L}`;
            p.getBoundingClientRect();
            p.style.transition = `stroke-dashoffset ${DUREE}ms linear`;
            p.style.strokeDashoffset = "0";
          }
        });
        etat.textContent = `Étape ${n} sur ${chemins.length}`;
      };
      const suivante = (animer: boolean) => {
        etape = etape >= chemins.length ? 1 : etape + 1;
        montrer(etape, animer);
      };
      const boucle = () => {
        clearTimeout(minuterie);
        if (!lecture) return;
        suivante(true);
        if (etape < chemins.length) minuterie = window.setTimeout(boucle, DUREE + 200);
        else {
          lecture = false;
          majBouton();
        }
      };
      const bouton = d.querySelector<HTMLElement>("#trace-lecture")!;
      const majBouton = () => (bouton.innerHTML = `${icone(lecture ? "pause" : "lecture")}${lecture ? "Pause" : "Lire"}`);
      bouton.addEventListener("click", () => {
        lecture = !lecture;
        if (lecture && etape >= chemins.length) etape = 0;
        majBouton();
        boucle();
      });
      d.querySelector("#trace-pas")!.addEventListener("click", () => {
        lecture = false;
        majBouton();
        clearTimeout(minuterie);
        suivante(!reduit);
      });
      d.querySelector("#trace-debut")!.addEventListener("click", () => {
        etape = 0;
        montrer(0, false);
        if (!reduit) {
          lecture = true;
          majBouton();
          boucle();
        }
      });
      d.addEventListener("close", () => clearTimeout(minuterie), { once: true });
      if (reduit) {
        etape = chemins.length;
        montrer(etape, false);
      } else boucle();
    },
  );
}

// Repères (spec 011) : respecter les cultures, statuts d’usage et lois, sources, organisations,
// glossaire, signaler une erreur.

import organisationsJson from "../donnees/organisations.json";
import { AIRES, ORDRE_AIRES, SOURCES, USAGES } from "../corpus";
import { esc, FINE, icone } from "../outils";
import type { Aire, Usage } from "../types";
import { citationComplete, DEPOT } from "./motif";
import type { Vue } from "./vue";

interface Organisation {
  id: string;
  nom: string;
  aire: Aire;
  role: string;
  url: string | null;
  note?: string;
  verifie: string;
}
const ORGANISATIONS = organisationsJson as Organisation[];

const MATATIKI = "https://www.culture.gouv.fr/Media/Medias-creation-rapide/Le-matatiki-art-graphique-marquisien.pdf";

/** Termes du glossaire, chacun avec sa source. */
export const GLOSSAIRE: { terme: string; definition: string; source: string; lien: string }[] = [
  { terme: "matatiki", definition: "L’art graphique marquisien : tous les motifs et symboles inscrits sur la matière, de la peau au bois et à la pierre. « Mata » dit le visage, « Tiki » le premier des Hommes.", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
  { terme: "patutiki", definition: "Le tatouage marquisien, forme la plus connue du matatiki ; littéralement « marteler (des) Tiki ».", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
  { terme: "haatiki, ketutiki", definition: "L’art du matatiki sur la matière : sculptures, gravures, pétroglyphes, bambous pyrogravés, tapa ornés.", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
  { terme: "tiki", definition: "Le premier des Hommes ; par filiation, l’image, la représentation. Les motifs du matatiki naissent de la déstructuration de son corps.", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
  { terme: "tapa", definition: "Étoffe d’écorce interne battue, ornée de motifs.", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
  { terme: "tuhuna, tuhuka", definition: "Spécialistes, maîtres d’un art ; le tuhuna patutiki est le maître tatoueur.", source: "Fiche d’inventaire du matatiki, 2020", lien: MATATIKI },
];

const PROTEGES = [
  "Ottino-Garanger (1998 et 2008) : ouvrages sur le tatouage et l’art marquisiens.",
  "Huukena (2011-2016) : dictionnaire iconographique du patutiki.",
  "Von den Steinen : la traduction de 2005 reste protégée ; l’édition allemande de 1925-1928 est du domaine public.",
];

function ton(u: Usage): string {
  return { warning: "ui-badge--warning", destructive: "ui-badge--destructive", secondary: "ui-badge--secondary", outline: "ui-badge--outline" }[USAGES[u].ton] ?? "ui-badge--outline";
}

function contenu(): string {
  const sources = Object.entries(SOURCES);
  return `
    <div class="tete-vue"><div><h1 id="t-reperes">Repères</h1><p class="ui-note">Utiliser ces motifs avec respect, savoir d’où ils viennent et vers qui se tourner.</p></div></div>
    <div class="reperes">
      <div class="ui-card pile"><h2>Respecter les cultures</h2>
        <ul>
          <li>Chaque motif appartient à un peuple et à une aire : Motifs ne les mélange pas et signale une frise qui le fait. Un motif marquisien n’est pas « polynésien », et aucun n’est « tribal ».</li>
          <li>Un sens ne s’affiche qu’avec sa source et sa nature (traduction du nom, sens rapporté). Les sens qui circulent sur les sites de tatouage n’y figurent pas.</li>
          <li>Les noms gardent l’orthographe de la source ; la graphie actuelle est donnée à côté quand une source la connaît.</li>
          <li>Le relevé d’origine est cité sur chaque fiche et imprimé au pied de chaque gabarit : citez-le à votre tour.</li>
          <li>Aucun reste humain, aucun moko maori (un tatouage facial propre à une personne et à sa généalogie), aucun signe rongorongo (une écriture).</li>
          <li>Un motif retiré à la demande d’une communauté ne revient pas.</li>
        </ul>
        <p>La <a href="${MATATIKI}" target="_blank" rel="noopener">fiche d’inventaire du matatiki</a> (ministère de la Culture, 2020) nomme deux menaces : l’appropriation «${FINE}anonyme et esthétique${FINE}» de motifs séculaires sans reconnaître leur origine, et l’amalgame de tout ce qui est «${FINE}polynésien${FINE}» avec des sens réinventés. Elle rappelle que les noms et les sens relient les Marquisiens à leurs ancêtres.</p>
      </div>
      <div class="ui-card pile"><h2>Statuts d’usage</h2>
        <div>${(Object.keys(USAGES) as Usage[]).map((u) => `<div class="statut"><span class="ui-badge ${ton(u)}">${esc(USAGES[u].badge)}</span><span>${esc(USAGES[u].explication)}</span></div>`).join("")}</div>
        <h3>Ce que disent les lois</h3>
        <ul>
          <li><strong>Vanuatu</strong> : <a href="https://www.wipo.int/wipolex/en/text/475492" target="_blank" rel="noopener">Copyright and Related Rights Act n°${" "}42 de 2000</a>, en vigueur depuis le 8 février 2011, partie 7 (<a href="https://wipo.int/tk/en/databases/tklaws/articles/article_0113.html" target="_blank" rel="noopener">article 41</a>) : reproduire une expression de la culture autochtone, dessins compris, sans l’accord des détenteurs coutumiers engage la responsabilité, même sans but lucratif. Une loi de 2019 sur les savoirs traditionnels et les expressions culturelles s’y ajoute.</li>
          <li><strong>Nouvelle-Calédonie</strong> : projet de loi du pays sur la reconnaissance et la protection des savoirs traditionnels (<a href="https://gouv.nc/sites/default/files/atoms/files/2026.04.29_cp_reconnaitre_proteger_et_valoriser_les_savoirs_traditionnels.pdf" target="_blank" rel="noopener">communiqué du 29 avril 2026</a>, <a href="https://cese.nc/sites/default/files/avis-et-voeux/2026/4%20-%20AVIS%20N%C2%B011_2026%20-%20SAVOIRS%20TRADITIONNELS.pdf" target="_blank" rel="noopener">avis du CESE n°${" "}11/2026</a>) : droit collectif et perpétuel sur les savoirs inscrits à un registre. Statut au 4 décembre 2026 : projet.</li>
          <li><strong>Polynésie française</strong> : rien d’équivalent trouvé pour les expressions culturelles.</li>
          <li><strong>Nouvelle-Zélande</strong> : aucune loi trouvée qui demande un accord pour reproduire un motif maori. La <a href="https://www.iponz.govt.nz/get-ip/trade-marks/practice-guidelines/current/maori-advisory-committee-and-maori-trade-marks/" target="_blank" rel="noopener">Trade Marks Act 2002</a> refuse seulement d’enregistrer une marque qui offenserait vraisemblablement les Maoris (article 17, avec l’avis d’un comité consultatif maori).</li>
          <li><strong>Fidji</strong> : aucune loi en vigueur trouvée ; un projet de loi sur les savoirs traditionnels et les expressions culturelles est en consultation depuis septembre 2023, selon le ministère de l’Information relayé par la presse.</li>
          <li><strong>Samoa</strong> : <a href="https://www.wipo.int/edocs/lexdocs/laws/en/ws/ws019en.pdf" target="_blank" rel="noopener">Copyright Act 1998</a>, modifié en 2011, partie IV (article 29) : reproduire ou adapter une expression culturelle traditionnelle dans un but commercial, ou hors de son contexte coutumier, demande l’autorisation d’une autorité désignée par le ministre ; la source doit être indiquée (communauté ou lieu d’origine).</li>
          <li><strong>Îles Cook</strong> : <a href="https://www.icnl.org/wp-content/uploads/TraditionalKnowledgeAct2013.pdf" target="_blank" rel="noopener">Traditional Knowledge Act 2013</a> : pour un savoir enregistré (sculptures, dessins traditionnels compris), copier, vendre ou en tirer une œuvre dérivée demande l’autorisation écrite d’un détenteur (article 8). Le registre n’a pas pu être consulté.</li>
          <li><strong>Tonga</strong> : la loi sur le droit d’auteur cite le folklore sans régime d’autorisation ; rien trouvé qui demande un accord.</li>
          <li><strong>Hawaï, Rapa Nui</strong> : rien trouvé de propre aux motifs.</li>
          <li><strong>Papouasie-Nouvelle-Guinée</strong> : <a href="https://www.wipo.int/wipolex/en/legislation/details/3427" target="_blank" rel="noopener">Copyright and Neighbouring Rights Act n°${" "}21 de 2000</a>, partie V (article 30) : reproduire une expression du folklore (sculptures et travail du bois compris), ou l’adapter dans un but commercial ou hors de son contexte coutumier, demande l’autorisation d’une autorité désignée par le ministre, sauf usage personnel, enseignement ou recherche ; la communauté ou le lieu d’origine doit être cité.</li>
          <li><strong>Niue</strong> : <a href="https://www.wipo.int/wipolex/en/legislation/details/21661" target="_blank" rel="noopener">Tāoga Niue Act 2012</a> (article 27) : reproduire, publier ou adapter une expression de la culture (sculpture, dessins compris) hors d’un usage coutumier, commercial ou non, demande l’accord préalable de ses détenteurs traditionnels ; la demande passe par le directeur du département Tāoga Niue (article 35).</li>
          <li><strong>Nauru</strong> : <a href="https://ronlaw.gov.nr/pdfviewer/docs%252Facts%252F2026%252FProtection%2520of%2520Traditional%2520Knowledge%2520and%2520Traditional%2520Cultural%2520Expressions%2520Act%25202026_serv6.pdf" target="_blank" rel="noopener">Protection of Traditional Knowledge and Traditional Cultural Expressions Act 2026</a>, en vigueur depuis le 14 janvier 2026 : tout usage d’une expression culturelle traditionnelle (sculpture, gravure sur bois, dessins compris) par une personne qui n’en est pas détentrice demande le consentement libre, préalable et éclairé de ses détenteurs (article 34), sauf enseignement, critique ou information ; l’usage sans consentement est une infraction (article 47).</li>
          <li><strong>Palaos</strong> : la loi sur la préservation historique et culturelle (titre 19 du code national, <a href="https://pacliirms.paclii.org/pw/legis/consol_act/crt19275.pdf" target="_blank" rel="noopener">article 182</a>) interdit de reproduire un bien culturel enregistré pour le faire passer pour authentique ; rien qui demande un accord pour un motif relevé dans un livre ancien.</li>
          <li><strong>Carolines, îles Marshall, Kiribati, Tuvalu, Tokelau, Rotuma, détroit de Torres</strong> : aucune loi trouvée qui demande un accord pour reproduire un motif. Au détroit de Torres, les <a href="https://creative.gov.au/investment-and-development/protocols-and-resources/protocols-for-using-first-nations-cultural-and-intellectual-property-in-the-arts/" target="_blank" rel="noopener">protocoles de Creative Australia</a> recommandent de consulter les communautés (ce n’est pas une loi).</li>
        </ul>
        <p class="cite">Repères informe, ne conseille pas : pour une œuvre vendue ou montrée, renseignez-vous auprès des organisations ci-dessous.</p>
      </div>
      <div class="ui-card pile"><h2>Sources</h2>
        <h3>Relevés reproduits</h3>
        <ul>${sources.length ? sources.map(([, s]) => `<li>${citationComplete(s)}. ${esc(s.statut)}.${s.lien ? ` <a href="${esc(s.lien)}" target="_blank" rel="noopener">Numérisation</a>` : ""}</li>`).join("") : "<li>Sources en cours de chargement.</li>"}</ul>
        <h3>Cités, jamais reproduits (encore protégés)</h3>
        <ul>${PROTEGES.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        <h3>Cadre</h3>
        <ul><li><a href="${MATATIKI}" target="_blank" rel="noopener">Fiche d’inventaire du patrimoine culturel immatériel «${FINE}Le matatiki, art graphique marquisien${FINE}»</a>, ministère de la Culture, 2020.</li></ul>
      </div>
      <div class="ui-card pile"><h2>Organisations</h2>
        ${ORDRE_AIRES.map((a) => {
          const liste = ORGANISATIONS.filter((o) => o.aire === a);
          if (!liste.length) return "";
          return `<div class="pile-serree"><h3>${esc(AIRES[a].nom)}</h3><ul>${liste
            .map((o) => `<li>${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.nom)}</a>` : `<strong>${esc(o.nom)}</strong>`} : ${esc(o.role)}${o.url ? "" : ` <span class="cite">(pas d’adresse web officielle trouvée)</span>`}</li>`)
            .join("")}</ul></div>`;
        }).join("")}
        <p class="cite">Adresses vérifiées les 4 et 5 décembre 2026.</p>
      </div>
      <div class="ui-card pile"><h2>Glossaire</h2>
        <dl class="glossaire">${GLOSSAIRE.map((g) => `<div><dt>${esc(g.terme)}</dt><dd>${esc(g.definition)} <span class="cite">(<a href="${esc(g.lien)}" target="_blank" rel="noopener">${esc(g.source)}</a>)</span></dd></div>`).join("")}</dl>
      </div>
      <div class="ui-card pile"><h2>Signaler une erreur</h2>
        <p>Un nom mal orthographié, une traduction douteuse, un tracé abîmé, un motif qui ne devrait pas être là ? Chaque fiche a son lien «${FINE}Signaler une erreur${FINE}», qui prépare le message.</p>
        <p><a class="ui-btn ui-btn--outline ui-btn--sm" href="${DEPOT}/issues/new?title=${encodeURIComponent("Remarque sur Motifs")}" target="_blank" rel="noopener">${icone("drapeau")}Écrire une remarque</a></p>
        <h3>À propos</h3>
        <p class="ui-note">Code sous licence MIT, tracés et fiches sous licence CC BY 4.0. <a href="${DEPOT}" target="_blank" rel="noopener">Code source sur GitHub</a>.</p>
      </div>
    </div>`;
}

export const vueReperes: Vue = {
  afficher(section) {
    section.innerHTML = contenu();
  },
};

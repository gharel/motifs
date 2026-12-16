# 032 : pièce de tatouage, et un Atelier plus simple

- Statut : livrée (14 décembre 2026)
- Lot : 7

## Contexte

L’Atelier compose une frise et l’enroule sur une pièce de bois. L’utilisateur veut aussi composer une **pièce de tatouage** à partir des motifs (catalogue et Mes motifs), comme le font les tatoueurs marquisiens : des bandes qui font le tour d’un membre et des panneaux remplis de motifs, puis remettre au tatoueur un déroulé à l’échelle. En regardant l’Atelier pour l’y loger, sa partie « Enrouler sur la pièce » paraît complexe : tous les réglages sont ouverts d’emblée, en blocs gris qui se ressemblent, avant même qu’une frise existe. On la revoit en même temps, puisque la pièce de tatouage reprend le même chemin (composer, poser sur une forme, sortir à l’échelle).

## Critères d’acceptation

### A. Atelier : un parcours en étapes

Constat (capture du 14 décembre 2026, 1440 px) : trois sélecteurs segmentés gris empilés (forme, mesure, ajustement), une barre vide sans libellé, un encadré gris « Tourner la pièce », deux rangées de boutons de sortie (« Gabarit à l’échelle / Calque » puis « Gabarit du développé / Calque du développé ») ; l’icône du bouton « Choisir dans le catalogue » de l’état vide est démesurée.

- [x] L’Atelier se lit en quatre étapes numérotées, dans l’ordre du travail : **1. Motifs**, **2. Bande** (hauteur, espacement, répétition, symétrie, filets, négatif), **3. Pièce** (cylindre, cône, profil, mesures, ajustement), **4. Sortie** (gabarit, calque, profondeurs, aperçu). Une étape terminée se replie en une ligne de résumé (« 3 motifs, bande de 40 mm, 4 passages ») qu’un clic rouvre.
- [x] Tant qu’il n’y a aucun motif, les étapes 2 à 4 sont repliées et disent ce qui manque ; l’état vide garde un seul appel « Choisir dans le catalogue », à l’icône de taille normale.
- [x] Étape 2 : les réglages courants restent visibles (hauteur, espacement, passages) ; symétrie, filets et négatif passent sous « Plus de réglages », replié par défaut et ouvert si l’un d’eux n’est pas à sa valeur par défaut.
- [x] Étape 3 : un seul choix de forme visible (Cylindre, Cône, Profil mesuré) ; la mesure (diamètre ou circonférence) devient un champ avec une bascule dans le champ même, et non un second sélecteur ; « Pour tomber juste, ajuster » n’apparaît qu’une fois la mesure saisie, avec une phrase qui dit l’écart (« il manque 3 mm à la jointure : l’espacement passe de 4 à 4,4 mm »).
- [x] La barre vide sans libellé disparaît ou reçoit un libellé et un contenu ; « Tourner la pièce » devient un curseur étiqueté sous l’aperçu enroulé, sans encadré gris.
- [x] Étape 4 : une seule rangée de sorties ; « Gabarit » et « Calque » sortent la frise à plat, ou le développé quand l’étape 3 est remplie (le libellé le dit : « Gabarit du développé »).
- [x] Les blocs gris qui se ressemblent laissent place à des cartes d’étape distinctes ; contraste AA en clair et en sombre, cibles de 44 px, aucune perte de fonction (chaque réglage d’aujourd’hui reste atteignable, en au plus un clic de plus).

### B. Pièce de tatouage

Accès et forme
- [x] Atelier : au-dessus des étapes, un choix « Frise sur une pièce » (l’Atelier d’aujourd’hui) ou « Pièce de tatouage ». Le second ouvre le même parcours, adapté : 1. Motifs, 2. Composition, 3. Zone du corps, 4. Sortie.
- [x] Zone du corps : avant-bras, bras, mollet, cuisse, assimilés à un tronc de cône (deux tours mesurés au mètre ruban et une longueur) ; épaule, dos et poitrine en zone plane approchée (largeur et hauteur). Les mesures demandées sont montrées sur un dessin : où passer le mètre ruban.

Composition (une surface, et plus seulement une bande)
- [x] Le déroulé de la zone se découpe en **bandes** horizontales qui font le tour (hauteur réglable, filets de bordure) et en **panneaux** (rectangles posés dans une bande, sur la face visible ou à l’intérieur du membre).
- [x] Une bande reçoit une frise (les réglages de l’étape Bande : motifs, espacement, symétrie) ; un panneau reçoit un motif seul, mis à l’échelle, en miroir, tourné, ou répété en pavage.
- [x] Ajouter, déplacer, redimensionner, supprimer bandes et panneaux au doigt, à la souris et au clavier ; annuler et rétablir ; magnétisme aux bords et à l’axe du membre.
- [x] La jointure (arrière du membre) est marquée ; une bande « tombe juste » à la jointure comme une frise de l’Atelier (passages entiers, espacement ajusté).

Cultures et usages (principes du produit)
- [x] Une pièce qui mêle des motifs de plusieurs aires est signalée comme une frise (« cultures séparées »), sans être interdite.
- [x] Un motif à usage réservé ou au sens rapporté à vérifier garde son alerte, rappelée dans la composition et sur la sortie.
- [x] Aucun nom de zone du corps n’est inventé dans une langue du Pacifique : termes français, sauf nom attesté par une source citée.

Aperçu et sortie
- [x] Aperçu : le déroulé à plat, et la pièce enroulée sur le membre (tronc de cône) qu’on fait tourner.
- [x] Sortie : le déroulé à l’échelle en PDF découpé en feuilles avec la règle de contrôle (spec 007), et en SVG ; la jointure, l’axe du membre, les tours mesurés et la légende des motifs (nom, aire, source) y figurent.
- [x] La pièce s’enregistre comme une frise (« Mes frises » devient « Mes compositions », avec le type) et peut entrer au carnet. Les motifs personnels ne passent jamais dans un lien partagé (spec 018).

## Vérification

- Cœur, testé : développé du tronc de cône à partir de deux tours et d’une longueur (même calcul que la spec 006), placement des bandes et panneaux, ajustement à la jointure, mise en feuilles du déroulé, signalement des mélanges d’aires.
- Interface, Playwright muet (`--mute-audio`, voix et sons remplacés) : parcours en étapes de l’Atelier sans perte de fonction (chaque réglage d’aujourd’hui retrouvé), état vide, composition d’une pièce de tatouage au clavier et à la souris, axe-core sans violation à 390 et 1440 px, en clair et en sombre.
- À la main : imprimer un déroulé d’avant-bras à 100 %, le découper et l’enrouler sur un avant-bras mesuré au mètre ruban.

## Hors périmètre

Simulation de la peau (teinte, vieillissement de l’encre), stencil thermique et imprimante à transfert, corps en 3D à double courbure (épaule et dos restent des zones planes approchées), composition générée automatiquement, motifs inventés « inspirés de ».

## Notes de livraison

- Étape « Pièce » : un choix « À plat » s’ajoute aux trois formes. C’est lui qui dit si l’étape 3 est remplie : la frise reste à plat par défaut, et la sortie devient « Gabarit du développé » dès qu’une forme est choisie (`Enroulement.posee`).
- La mesure du cylindre passe du diamètre au tour par un lien à côté du libellé (« Mesurer plutôt le tour »), plutôt que par un second sélecteur. La phrase d’écart s’affiche sous l’ajustement (`ResultatEnroulement.phrase`).
- Repli : une frise déjà composée à l’ouverture a son étape 1 repliée, en résumé ; les autres restent ouvertes, et chaque étape se replie d’un clic. « Aperçu sur la pièce » devient « Aperçu sur photo », pour ne pas le confondre avec l’étape Pièce.
- Pièce de tatouage : trois étapes (Zone du corps, Bandes et panneaux, Sortie), au lieu de quatre. Les motifs se choisissent pour chaque bande ou panneau, sans étape « Motifs » séparée.
- Épaule, dos et poitrine sont des zones planes. Une bande y remplit la largeur, sans jointure.
- Le partage par lien reste réservé aux frises : une pièce de tatouage ne se partage pas.
- Coeur testé : `src/coeur/tatouage.test.ts`, 11 tests. Interface vérifiée avec Playwright muet : parcours de la frise, ajout de bandes et de panneaux, glisser, déplacement au clavier, annulation, enregistrement, gabarit développé. Axe-core ne relève aucune violation à 1440 px en clair, et à 390 px en clair et en sombre.
- Essai complet du 14 décembre 2026, mené par l’interface. Avant-bras de 265 et 165 mm sur 235 mm, motifs marquisiens :
  - 4 bandes : ka’ake et mata hoata en miroir avec deux filets, nihoniho en demi-tour, honu, tava et kea en retournement ;
  - 4 panneaux : enata seul, deux pavages de po’i’i en 3 colonnes (l’un tourné d’un quart de tour et en miroir), mata putona en demi-tour.
  Chaque bande tombe juste à la jointure (2, 28, 5 et 10 passages). Ont été vérifiés : glisser avec magnétisme, redimensionnement par la poignée, annuler et rétablir, enregistrement puis rechargement, gabarit développé (2 feuilles A4), PDF et SVG à l’échelle, calque, passage au dos puis retour, téléphone en clair et en sombre (axe sans violation).
  L’essai a fait corriger trois défauts : les filets disparaissaient de l’aperçu dès qu’on tournait le membre (chaque forme est maintenant coupée à la moitié visible), « panneaus » au pluriel, des poignées trop grandes (elles n’apparaissent plus que sur l’élément choisi).
- Défauts trouvés en relisant le PDF de l’essai, corrigés :
  - le titre du plan d’assemblage était coupé : il passe maintenant sur deux lignes ;
  - la légende des sources était tronquée en pied de feuille : le plan d’assemblage la donne en entier, et chaque feuille y renvoie ;
  - les numéros de feuille couvraient le dessin, à l’écran comme dans le PDF : ils sont maintenant dans le coin de la feuille.
  Ont aussi été corrigés :
  - Entrée dans une boîte de saisie validait « Annuler » : elle valide maintenant le bouton principal ;
  - Ctrl+Z sur le déroulé emportait le focus : il reste sur l’élément.
- Panneaux enrichis (15 décembre 2026), après deux pièces d’essai complètes :
  - jusqu’à 24 motifs par panneau, posés case après case : avec autant de motifs que de cases, tous sont différents (deux motifs : damier) ; une note dit combien en manquent ou ne tiennent pas ;
  - « Une case sur deux » : identique, miroir, retournée ou demi-tour ;
  - le filet d’encadrement, essayé un temps, est retiré (jugé laid) ;
  - pavage jusqu’à 16 colonnes.
- Essais composés par l’interface :
  - cuisse marquisienne : 7 bandes, 6 panneaux, 23 motifs ; 4 feuilles A4 paysage ;
  - mollet aux pétroglyphes kanak : 5 bandes, 5 panneaux, 47 motifs, des panneaux aux motifs tous différents ; 4 feuilles A4.
  Sans erreur, axe 0, PDF et SVG exportés, alerte d’usage affichée pour chaque culture.
  Défaut trouvé et corrigé : le choix « Une case sur deux » n’apparaissait pas en tapant le nombre de colonnes.
- Mode aléatoire (15 décembre 2026) : bouton « Au hasard » de l’Atelier, pour la frise comme pour la pièce (`src/coeur/hasard.ts`, `src/vues/hasard.ts`). Les motifs sont tirés dans une réserve au choix : une aire qui a au moins 6 motifs, Mes motifs, ou toutes les aires ; le choix est retenu.
  - Le tirage est sans remise, à partir d’une graine, donc reproductible en test.
  - Les objets ne sont gardés que gravés, pétroglyphes ou tatoués : une silhouette d’herminette faisait une tache pleine.
  - Pour une pièce, les motifs relevés en tatouage passent d’abord, s’il y en a au moins 20.
  - Frise : 1 à 4 motifs, une symétrie, des filets, parfois en négatif.
  - Pièce, sur la zone et les mesures en cours : bandes en haut et en bas, parfois flanquées d’une bande fine ; rangées de panneaux avec un sujet figuré au centre de la face visible et des pavages de part et d’autre, en miroir ou différents ; sur un membre, un pavage de plus de chaque côté de la jointure. La place qui reste se répartit entre les rangées de panneaux.
  - Ctrl+Z revient à la pièce d’avant.
  - Essai sur 6 zones et 3 réserves : sans erreur, axe 0, 390 px clair et sombre sans débordement. Le contraste de la note de la frise vide en thème sombre a été corrigé au passage.
- Tirage au hasard revu (16 décembre 2026), après 64 frises et pièces regardées (Marquises, Te Patutiki, pétroglyphes de Nouvelle-Calédonie et de Lifou) :
  - les pièces avaient de grands vides : les rangées se partagent maintenant la hauteur sans s’étirer, les panneaux couvrent toute la largeur, le sujet central s’empile s’il ne remplit pas la rangée, les cases d’un pavage ont des proportions voisines, et une bande garde, de plusieurs tirages, celui dont les motifs se serrent le mieux ;
  - une seule technique par composition (des bambous finement gravés se mêlaient aux pétroglyphes), finesse voisine dans une frise, motifs simples dans les bandes fines et les petites cases ;
  - ni aplat plein, ni figure la tête en bas (selon le type donné au motif) ;
  - réserves ajoutées : « Pétroglyphes » par aire (corpus et Mes motifs), et Mes motifs par aire.
- Pas vérifié : l’impression à 100 % d’un déroulé enroulé sur un vrai avant-bras.

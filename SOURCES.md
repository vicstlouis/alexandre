# Sources et méthode

Ce document explique d'où viennent les données de l'application, à quel point elles sont fiables, et ce qui a été supposé quand les sources se taisent.

## Le « journal » d'Alexandre

Alexandre avait bien un journal de bord : les **Éphémérides royales**, tenues à la cour par son secrétaire Eumène de Cardia (et Diodote d'Érythrées, selon Athénée). Le texte est **perdu**. Seul en survit le récit de ses derniers jours (fin mai à 11 juin 323), cité par Plutarque (*Vie d'Alexandre* 76) et Arrien (*Anabase* VII.25–26). L'application reprend ce passage jour par jour.

Tout le reste se reconstruit à partir des historiens antiques, qui écrivent tous **plusieurs siècles après** les faits, à partir de témoins oculaires aujourd'hui perdus.

## Sources antiques

| Source | Époque | Ce qu'elle apporte | Fiabilité |
|---|---|---|---|
| **Arrien**, *Anabase d'Alexandre* et *Indica* | IIe s. apr. J.-C. | Récit militaire le plus précis. S'appuie sur Ptolémée (général d'Alexandre) et Aristobule (ingénieur de l'expédition). Donne parfois l'archonte athénien et le mois. | La meilleure source pour l'itinéraire |
| **Plutarque**, *Vie d'Alexandre* | Ier–IIe s. | Personnalité, anecdotes, enfance. Cite les Éphémérides pour la mort. | Bonne, mais biographique plutôt que chronologique |
| **Diodore de Sicile**, *Bibliothèque historique* XVII | Ier s. av. J.-C. | Récit année par année (par archonte), chiffres d'armées. | Moyenne ; suit une tradition romancée (Clitarque) |
| **Quinte-Curce**, *Histoires d'Alexandre* | Ier s. apr. J.-C. | Détails vivants, durées de séjours. | Moyenne ; souvent rhétorique |
| **Justin**, abrégé de Trogue Pompée | IIe–IIIe s. | Quelques faits absents ailleurs. | Faible |
| **Strabon**, *Géographie* | Ier s. | Géographie, distances, routes. | Bonne pour les lieux |
| **Journaux astronomiques babyloniens** (tablettes cunéiformes) | Contemporains ! | Seules dates **absolues et contemporaines** : éclipse du 20 septembre 331, bataille de Gaugamèles le 1er octobre 331, entrée à Babylone vers le 22 octobre 331, mort le 11 juin 323. | Excellente |

## Chronologies modernes consultées

- Jona Lendering, *Alexander the Great: chronology*, Livius.org — dates au mois ou au jour, appuyées sur les tablettes babyloniennes.
- Wikipédia (en), *Chronology of the expedition of Alexander the Great into Asia* — 142 étapes avec lieux et identifications modernes.

Quand les deux divergent, Livius a été préféré (exemple : arrivée à Patala en juillet 325, pas en décembre 326).

Pour aller plus loin (non consultés directement ici) : A. B. Bosworth, *Conquest and Empire* (1988) ; P. Briant, *Alexandre le Grand* (Que sais-je ?).

## Comment l'application calcule la position

1. **Ton âge** = années révolues + jours depuis ton dernier anniversaire.
2. **La date chez Alexandre** = son anniversaire au même âge (20 juillet) + le même nombre de jours. À 22 ans et 15 jours, c'est le 4 août 334 av. J.-C.
3. **Les étapes** : chaque étape place Alexandre à un lieu précis à une date précise (à 0 h ce jour-là). Entre deux étapes, qu'elles soient attestées ou estimées, on suppose une **marche régulière en ligne droite** : la position est interpolée **à l'heure près** (selon l'heure de ton téléphone), si bien qu'il avance graduellement au fil de la journée et arrive pile à la date de l'étape suivante.
   - S'il se passe un événement au point de départ (bataille, fondation…), il y passe la journée et repart le lendemain matin ; si l'étape suivante est dès le lendemain (poursuite après Gaugamèles), il repart à midi.
   - Un test automatique échantillonne la position toutes les 3 heures sur toute sa vie : aucun saut, et il est à chaque étape à la bonne date.
4. **Les séjours** (sièges, hivers, fêtes) sont des étapes successives au même endroit : Alexandre ne bouge pas.

Toutes les dates sont dans le **calendrier julien proleptique** (convention des historiens). Les calendriers antiques (mois attiques, macédoniens, babyloniens) sont lunaires ; leur conversion introduit une incertitude de 1 à 2 jours même pour les dates « attestées ».

## Niveaux de fiabilité

Chaque événement de `data/alexandre.js` porte un niveau de fiabilité et ses sources (auteur, livre, chapitre). L'application n'affiche que la carte ; ces informations restent dans les données.

| Niveau | Sens | Nombre d'événements |
|---|---|---|
| **Date attestée** | Jour donné par une source (tablette babylonienne, mois attique + jour, journal royal) | 14 |
| **Mois connu** | Mois ou quinzaine donnés par les sources ou les chronologies modernes | 84 |
| **Saison connue** | Seulement la saison ou l'année | 24 |
| **Date estimée** | Déduite : durée de marche, ordre du récit, « le quatrième jour » après une autre date | 80 |


## Contrôles automatiques

`node outils/verifier-donnees.mjs` vérifie :

- que les dates sont dans l'ordre et que chaque lieu existe ;
- que chaque événement a une source, un texte et un niveau de fiabilité ;
- les **vitesses de marche** implicites : au-delà de 40 km/jour, une alerte, sauf marche forcée attestée (poursuite jusqu'à Arbèles, secours de Maracanda) ;
- les « marches » de plus de 45 jours (signe d'une date de départ oubliée).

Distance totale parcourue (vol d'oiseau entre étapes) : ≈ 25 700 km, cohérent avec les estimations habituelles (20 000 à 30 000 km).

## Points débattus

**Dates**

- **Naissance** : Plutarque donne le 6 Hécatombéon (≈ 20 juillet 356). Mais Arrien (VII.28) dit qu'Alexandre vécut « 32 ans et 8 mois », ce qui suggérerait une naissance vers octobre 356. L'application suit Plutarque.
- **Assassinat de Philippe** : été ou octobre 336. Retenu : octobre (Livius).
- **Granique** : mois de Daisios / Thargélion, fin mai ou début juin 334. Retenu : 29 mai.
- **Fondation d'Alexandrie** : Arrien la place avant Siwa (janvier 331) ; la tradition (Pseudo-Callisthène) donne le 7 avril 331. Retenu : 20 janvier, avec mention du 7 avril.
- **Siwa** : février ou mars 331.
- **Hydaspe** : Arrien donne le mois de Mounychion (avril–mai 326), mais la mousson qu'il décrit suggère juillet. Retenu : 15 mai.
- **Blessure chez les Malles** : décembre 326 ou janvier 325. Retenu : janvier 325 (Livius).

**Lieux** (marqués « lieu débattu » dans l'application)

Gaugamèles, champ de bataille d'Issos (Payas ou Deli Çay), Portes perses, Aornos (Pir-Sar ?), Rocher sogdien, Massaga, Sangala, Patala, Poura, Salmous en Carmanie, le lieu de la mort de Darius, Opis. Les coordonnées retenues sont les identifications les plus courantes.

## Hypothèses à connaître

- **Trajets en ligne droite** entre deux étapes : la vraie route suivait les vallées et les cols. Quelques points de passage ont été ajoutés pour les grands trajets (Syrie, Mésopotamie, Gédrosie, golfe Persique).
- **Été 328 en Sogdiane** : guérilla dont les positions exactes sont mal connues ; Alexandre est placé dans les montagnes de Sogdiane.
- **Effectifs de l'armée** (1 point = 1 000 hommes) : seuls quelques chiffres sont donnés par les sources (37 100 hommes au départ selon Diodore, 47 000 à Gaugamèles selon Arrien, jusqu'à 120 000 en Inde selon l'*Indica*, 6 000 Macédoniens laissés à Ecbatane, 10 000 vétérans renvoyés avec Cratère). Les autres sont des **ordres de grandeur**, précédés de « ≈ ». Les hommes partis en détachement sont retirés de la masse qui entoure Alexandre et dessinés à part.
- **Territoires** : les frontières des satrapies sont **tracées à la main**, de façon approximative, d'après les atlas usuels. Les régions seulement alliées ou soumises par ambassade (Grèce, Paphlagonie, Arménie, Chypre, Cyrénaïque, Taxila) sont affichées plus pâles.
- **Après sa mort**, l'application suit son corps : Babylone, détourné par Ptolémée en 321, Memphis, puis Alexandrie.

## À vérifier avant publication

Les dates et lieux clés ont été recoupés avec Livius et Wikipédia. Les **renvois précis (livre et chapitre)** ont été établis à partir des textes antiques connus, mais n'ont pas tous été revérifiés un par un dans les éditions. Une relecture des renvois, avec la traduction d'Arrien en main, est la prochaine étape pour une version publique.

## Fond de carte

Natural Earth (domaine public) : terres 1:50m et 1:110m (via world-atlas), fleuves 1:10m, lacs 1:50m. Noms antiques des fleuves ajoutés à la main. La mer d'Aral, asséchée dans les données modernes, est redessinée approximativement selon son étendue d'avant 1960. Les côtes sont les côtes actuelles : le fond du golfe Persique et la côte de Milet étaient différents dans l'Antiquité.

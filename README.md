# À ton âge

Où était Alexandre le Grand quand il avait exactement ton âge ?

Tu tapes ta date de naissance une fois (JJ-MM-AAAA). Ensuite, l'application n'est qu'une carte : la position d'Alexandre au même âge que toi, au jour près, ses troupes (1 point = 1 000 hommes) et les territoires conquis.

Exemple : à 22 ans et 15 jours, on est le 4 août 334 av. J.-C. Alexandre vient de prendre Milet et marche vers la Carie.

Entre deux étapes datées, il avance graduellement, à l'heure près, pour arriver à la bonne date. À chaque ouverture, l'app rejoue en accéléré le chemin parcouru depuis la veille.

## Essayer

En ligne : **https://vicstlouis.github.io/alexandre/**

En local : ouvrir `index.html` dans un navigateur (de préférence en mode mobile). Paramètres utiles pour tester :

| Paramètre | Effet |
|---|---|
| `?naissance=2004-11-16` | Date de naissance (sinon l'écran d'accueil la demande) |
| `?aujourdhui=2026-12-01` | Simule une autre date du jour |
| `?date=331-10-01` | Affiche directement un jour de la vie d'Alexandre (av. J.-C.) |
| `?theme=dark` | Force le thème sombre |
| `?animation=0` | Pas d'animation à l'ouverture |

Dans l'application : toucher la date recentre la carte sur Alexandre ; un appui long sur la date permet de changer sa date de naissance ; toucher une région affiche quand elle a été conquise. Sur ordinateur : ← et → avancent d'un jour (Maj : 30 jours), Espace lance la lecture accélérée.

## Structure

```
index.html              interface (HTML + CSS)
js/app.js               calendrier, interpolation, carte (d3), troupes
data/alexandre.js       LA DONNÉE : lieux, étapes datées et sourcées, territoires, armée, détachements
data/geo.js             fond de carte (généré, Natural Earth)
outils/verifier-donnees.mjs   contrôle de cohérence des données
outils/construire-geo.mjs     génère data/geo.js
outils/monde.cjs              conversion du fond 1:110m
SOURCES.md              sources, méthode, points débattus
```

## Modifier les données

Tout est dans `data/alexandre.js`. Une étape :

```js
{ d: '334-05-29', l: 'granique', k: 'bataille', g: 1, f: 'm',
  t: 'Bataille du Granique', s: 'Arrien I.13–16 ; Plutarque, Alex. 16', x: 'Texte affiché…' }
```

`d` date av. J.-C. (julien), `l` lieu, `f` fiabilité (`j` jour, `m` mois, `s` saison, `e` estimée), `g: 1` événement majeur. Une étape sans titre marque un départ ou un point de passage.

Après chaque modification :

```
node outils/verifier-donnees.mjs
```

## Prochaines étapes possibles

- Relire les renvois aux sources (livre, chapitre) avec les traductions en main.
- En faire une PWA installable sur l'écran d'accueil du téléphone (manifeste + mise en cache hors ligne).
- Notification quotidienne (« Aujourd'hui, Alexandre franchit l'Hindou Kouch »).

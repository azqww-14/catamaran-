# Beach Catamaran Simulator

Première version jouable d’un simulateur de catamaran de plage dans le navigateur, centrée sur le **Hobie Cat 16**.

## Lancer le jeu

Aucun build et aucun gestionnaire de paquets sont nécessaires. Three.js est chargé depuis un CDN ; une connexion Internet est donc requise au premier chargement.

Ouvre `index.html` dans un navigateur récent, ou sers le dossier avec un petit serveur local :

```bash
cd beach-catamaran
python3 -m http.server 8080
```

Puis ouvre `http://localhost:8080`.

## Commandes

- **Flèches gauche / droite** ou **A / D** : barre à bâbord / tribord.
- **Flèches haut / bas** ou **W / S** : border / choquer les voiles.
- **Espace** : freiner.
- **H** : faire contrebalancer l’équipage au trapèze.
- **Souris** : regarder autour de soi ; cliquer sur la mer pour capturer le pointeur.
- **C** : caméra à bord, cockpit, arrière, latérale ou libre.
- **M** : couper / réactiver les sons.
- **R** : recommencer la session.
- **Échap** : pause ou reprise.

Des boutons tactiles sont affichés sur les écrans tactiles.

## Contenu de cette version

- Scène Three.js avec éclairage, ombres, côte, végétations, rochers et nuages.
- Océan GLSL avec quatre composantes de vagues, normales dynamiques, Fresnel, reflets solaires, couleurs de profondeur et écume de crête.
- Hobie Cat 16 procédural : coques, traverses, trampoline quadrillé, mât, bôme, grand-voile, foc, haubans, poulies, taquets, safrans, barre et deux équipiers.
- Voiles déformables selon le vent apparent, la puissance et le réglage.
- Physique 2D de navigation : portance et traînée aérodynamiques simplifiées, traînée hydrodynamique, vent apparent, barre, gîte, contrebalancement, houle et allègement d’une coque.
- Six palettes de spots, vent avec rafales, sons Web Audio générés, sillage et bouées.
- Navigation libre, école de voile, parcours de cinq bouées et défi de vitesse.
- Interface en nœuds, cap, vent true, vent apparent, gîte et réglage des voiles.

## Tests

```bash
node beach-catamaran/tests/physics.test.js
for file in beach-catamaran/js/*.js; do node --check "$file"; done
```

Les tests couvrent l’accélération, le vent apparent, l’impossibilité d’avancer au vent, la barre, le réglage des voiles et la houle déterministe.

## Limites assumées de la version 0.1

Il s’agit d’un modèle de jeu simplifié, pas d’un simulateur certifié ni d’une reproduction photoréaliste du Hobie Cat 16. La physique aérodynamique et hydrodynamique utilise des coefficients estimés et n’est pas validée contre des mesures constructeur. Les personnages, les textures et l’accastillage sont procéduraux et moins détaillés que des assets CAO. Les six spots partagent la même géométrie de côte avec des palettes et des décors variables. La flotte complète, le multijoueur, les régates multijoueurs et la validation physique réaliste restent à développer.

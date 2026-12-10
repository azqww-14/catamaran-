# Comment Pêcher 🎣

Un jeu de pêche 2D relaxant pour navigateur, inspiré de *How to Fish*, avec des
graphismes, sons et mécaniques 100 % originaux.

## Lancer le jeu

Aucune installation nécessaire : ouvrez simplement `index.html` dans un navigateur
moderne (double-clic suffit), ou servez le dossier :

```bash
npx serve .        # ou : python3 -m http.server 8080
```

## Comment jouer

1. **Maintenez** (clic ou Espace) pour charger la puissance du lancer, **relâchez** pour lancer.
2. L'hameçon coule — **↑ / ↓** ajustent la profondeur.
3. Les poissons nagent, s'approchent, **touillent** (le flotteur plonge !) puis mordent.
4. Au signal **« FERREZ ! »**, cliquez vite pour ferrer.
5. Combat : **maintenez** pour remonter, **relâchez quand le poisson tire** — si la
   tension atteint le rouge, le fil casse !
6. Vendez vos prises dans l'inventaire 🎒, améliorez votre matériel 🛒, débloquez de
   nouvelles zones 🗺️ et complétez le catalogue 📖.

## Systèmes

- **34 espèces + déchets** sur 5 zones (Étang, Rivière, Lac, Océan, Fosse Abysale),
  5 raretés, IA simple (curiosité selon l'appât, touilles, fuite, comportements
  cruise / dart / skittish / lazy).
- **Équipement** : 5 cannes, 5 moulinets, 5 lignes — distance de lancer, vitesse de
  morsure, vitesse de remontée, résistance du fil.
- **Appâts** : 5 niveaux qui augmentent l'attraction des raretés supérieures.
- **Progression** : argent, XP, niveaux, déblocage de zones, records et statistiques.
- **Mini-jeu de combat** : phases de traction télégraphiées, tension, bonus
  « capture parfaite ».
- **Sauvegarde automatique** dans le localStorage (argent, inventaire, matériel,
  découvertes, progression).

## Technique

- HTML5 / CSS3 / JavaScript vanilla, rendu **Canvas 2D** (1280×720, letterbox responsive).
- Aucune dépendance, aucun asset externe : tout est dessiné procéduralement et les
  sons sont synthétisés via WebAudio.
- Code organisé en modules : `data.js` (données), `entities.js` (IA poissons),
  `render.js` (rendu), `minigame.js` (combat), `ui.js` (interfaces), `game.js`
  (boucle et états), `save.js` (persistance), `audio.js` (synthèse sonore).

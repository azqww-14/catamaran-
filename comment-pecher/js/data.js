'use strict';
/* =========================================================
   DONNÉES DU JEU — espèces, zones, équipement, appâts
   ========================================================= */
const DATA = {};

DATA.RARITY = {
  1: { name: 'Commun',      color: '#9fb4c4', glow: 0 },
  2: { name: 'Peu commun',  color: '#4fc3f7', glow: 0 },
  3: { name: 'Rare',        color: '#b06ae8', glow: 8 },
  4: { name: 'Épique',      color: '#ffb300', glow: 14 },
  5: { name: 'Légendaire',  color: '#ff5252', glow: 22 }
};

DATA.ZONES = [
  {
    id: 'etang', name: 'Étang Paisible', price: 0, reqLevel: 1,
    desc: "Le point de départ. Un petit étang calme bordé d'arbres.",
    sky: ['#8ed3f0', '#d9f2f7'], water: ['#2e8f8a', '#124a52'], ground: '#5e8f4a',
    decor: 'trees', fishMult: 1.0
  },
  {
    id: 'riviere', name: 'Rivière Moussue', price: 500, reqLevel: 3,
    desc: "Un courant léger, de belles truites se cachent sous les racines.",
    sky: ['#79c7e8', '#cdeef2'], water: ['#2f7fa8', '#14486b'], ground: '#6b9a52',
    decor: 'river', fishMult: 1.15
  },
  {
    id: 'lac', name: 'Lac Brumeux', price: 2200, reqLevel: 6,
    desc: 'Une brume légère flotte sur ce lac profond. Des silures y rodent.',
    sky: ['#a7bfd8', '#e6eef2'], water: ['#3a6f96', '#173a5e'], ground: '#57744d',
    decor: 'mountains', fishMult: 1.3
  },
  {
    id: 'ocean', name: 'Grande Bleue', price: 8000, reqLevel: 10,
    desc: "L'océan ouvert. Les gros poissons nagent loin du rivage.",
    sky: ['#6db9e8', '#c9ecf9'], water: ['#1f74a8', '#0b3a6b'], ground: '#d9c68f',
    decor: 'sea', fishMult: 1.5
  },
  {
    id: 'abime', name: 'Fosse Abysale', price: 25000, reqLevel: 15,
    desc: 'Des eaux noires et profondes… quelque chose de immense vit ici.',
    sky: ['#3c4a6b', '#7d8db0'], water: ['#1d3350', '#050b18'], ground: '#2a2f3d',
    decor: 'abyss', fishMult: 1.7
  }
];

DATA.FISH = [
  // ---- ÉTANG ----
  { id: 'gardon',   name: 'Gardon',        zones: ['etang'], rarity: 1, value: 18,   xp: 12,  depth: [0.08, 0.5], speed: 42,  size: 34,  shape: 'normal', behavior: 'cruise',   body: '#a9c4d4', belly: '#e8f1f5', fin: '#7fa2b8', pattern: 'none' },
  { id: 'perche',   name: 'Perche',        zones: ['etang'], rarity: 1, value: 26,   xp: 16,  depth: [0.2, 0.75], speed: 60,  size: 44,  shape: 'normal', behavior: 'dart',     body: '#6f9e4f', belly: '#e6eec9', fin: '#e08a3c', pattern: 'stripes' },
  { id: 'tanche',   name: 'Tanche',        zones: ['etang'], rarity: 1, value: 34,   xp: 18,  depth: [0.4, 0.95], speed: 30,  size: 48,  shape: 'round',  behavior: 'lazy',     body: '#7a7a3e', belly: '#b8b06a', fin: '#5c5c2c', pattern: 'none' },
  { id: 'carpe',    name: 'Carpe',         zones: ['etang'], rarity: 1, value: 42,   xp: 22,  depth: [0.3, 0.95], speed: 26,  size: 62,  shape: 'round',  behavior: 'lazy',     body: '#9a7248', belly: '#c9ab7e', fin: '#6e4c2c', pattern: 'scales' },
  { id: 'poisson_rouge', name: 'Poisson Rouge', zones: ['etang'], rarity: 2, value: 95, xp: 32, depth: [0.05, 0.6], speed: 50, size: 36, shape: 'round', behavior: 'cruise', body: '#f59b32', belly: '#ffd9a0', fin: '#e86a1c', pattern: 'none' },
  { id: 'brochet',  name: 'Brochet',       zones: ['etang'], rarity: 3, value: 340,  xp: 65,  depth: [0.2, 0.85], speed: 85,  size: 86,  shape: 'long',   behavior: 'dart',     body: '#4e7042', belly: '#cfd8a8', fin: '#3c5733', pattern: 'spots' },
  { id: 'carpe_koi', name: 'Carpe Koï',    zones: ['etang'], rarity: 4, value: 1150, xp: 150, depth: [0.1, 0.7],  speed: 38,  size: 66,  shape: 'round',  behavior: 'cruise',   body: '#f2f0ea', belly: '#ffffff', fin: '#e8542c', pattern: 'koi' },
  { id: 'grand_brochet', name: 'Grand Brochet', zones: ['etang'], rarity: 5, value: 5200, xp: 320, depth: [0.2, 0.85], speed: 62, size: 118, shape: 'long', behavior: 'dart', body: '#33502e', belly: '#b8c488', fin: '#24381f', pattern: 'spots' },
  // ---- RIVIÈRE ----
  { id: 'vairon',   name: 'Vairon',        zones: ['riviere'], rarity: 1, value: 20,  xp: 14,  depth: [0.05, 0.4], speed: 55,  size: 30,  shape: 'normal', behavior: 'cruise',   body: '#8fa8b8', belly: '#e9f2f6', fin: '#c46a6a', pattern: 'none' },
  { id: 'chabot',   name: 'Chabot',        zones: ['riviere'], rarity: 1, value: 32,  xp: 18,  depth: [0.5, 1.0],  speed: 28,  size: 38,  shape: 'round',  behavior: 'lazy',     body: '#6d5f46', belly: '#a89a76', fin: '#544a36', pattern: 'spots' },
  { id: 'barbeau',  name: 'Barbeau',       zones: ['riviere'], rarity: 2, value: 88,  xp: 30,  depth: [0.4, 0.95], speed: 40,  size: 58,  shape: 'long',   behavior: 'cruise',   body: '#8c8a5e', belly: '#cfc99a', fin: '#6b683f', pattern: 'none' },
  { id: 'truite',   name: 'Truite Fario',  zones: ['riviere'], rarity: 2, value: 105, xp: 34,  depth: [0.15, 0.7], speed: 75,  size: 52,  shape: 'normal', behavior: 'skittish', body: '#a5793f', belly: '#f0dfb2', fin: '#c46a3c', pattern: 'spots' },
  { id: 'saumon',   name: 'Saumon',        zones: ['riviere'], rarity: 3, value: 380, xp: 70,  depth: [0.2, 0.8],  speed: 80,  size: 78,  shape: 'normal', behavior: 'dart',     body: '#9db6c9', belly: '#f2f6f9', fin: '#d08080', pattern: 'spots' },
  { id: 'esturgeon', name: 'Esturgeon',    zones: ['riviere'], rarity: 4, value: 1350, xp: 165, depth: [0.5, 1.0], speed: 34,  size: 104, shape: 'long',   behavior: 'lazy',     body: '#6f7f88', belly: '#c3cfd6', fin: '#4d5a62', pattern: 'scales' },
  { id: 'saumon_royal', name: 'Saumon Royal', zones: ['riviere'], rarity: 5, value: 5800, xp: 340, depth: [0.2, 0.8], speed: 58, size: 112, shape: 'normal', behavior: 'dart', body: '#c98aa8', belly: '#fbe9f0', fin: '#e05a8a', pattern: 'spots' },
  // ---- LAC ----
  { id: 'rotengle', name: 'Rotengle',      zones: ['lac'], rarity: 1, value: 24,   xp: 15,  depth: [0.05, 0.45], speed: 48,  size: 36,  shape: 'normal', behavior: 'cruise',   body: '#c9a53e', belly: '#f2e3a8', fin: '#e08a3c', pattern: 'none' },
  { id: 'sandre',   name: 'Sandre',        zones: ['lac'], rarity: 2, value: 112,  xp: 35,  depth: [0.3, 0.9],  speed: 58,  size: 62,  shape: 'long',   behavior: 'skittish', body: '#8f9a6e', belly: '#e3e8c9', fin: '#6c7551', pattern: 'stripes' },
  { id: 'black_bass', name: 'Black-Bass',  zones: ['lac'], rarity: 2, value: 128,  xp: 38,  depth: [0.15, 0.7], speed: 70,  size: 56,  shape: 'round',  behavior: 'dart',     body: '#4a6e3c', belly: '#d8e3b0', fin: '#37522c', pattern: 'stripes' },
  { id: 'silure',   name: 'Silure',        zones: ['lac'], rarity: 3, value: 440,  xp: 78,  depth: [0.5, 1.0],  speed: 32,  size: 100, shape: 'long',   behavior: 'lazy',     body: '#5c5f66', belly: '#c9ccd1', fin: '#40434a', pattern: 'none' },
  { id: 'silure_albino', name: 'Silure Albinos', zones: ['lac'], rarity: 4, value: 1500, xp: 175, depth: [0.5, 1.0], speed: 30, size: 108, shape: 'long', behavior: 'lazy', body: '#e8dfd2', belly: '#fff8ee', fin: '#c9b9a3', pattern: 'none' },
  { id: 'monstre_lac', name: 'Monstre du Lac', zones: ['lac'], rarity: 5, value: 6800, xp: 370, depth: [0.4, 1.0], speed: 44, size: 130, shape: 'round', behavior: 'dart', body: '#2f4a38', belly: '#7d9a6e', fin: '#1f3526', pattern: 'scales' },
  // ---- OCÉAN ----
  { id: 'sardine',  name: 'Sardine',       zones: ['ocean'], rarity: 1, value: 22,  xp: 15,  depth: [0.05, 0.5], speed: 65,  size: 28,  shape: 'normal', behavior: 'cruise',   body: '#b0c4d4', belly: '#f0f6fa', fin: '#8aa2b4', pattern: 'none' },
  { id: 'maquereau', name: 'Maquereau',    zones: ['ocean'], rarity: 1, value: 38,  xp: 20,  depth: [0.1, 0.6],  speed: 70,  size: 42,  shape: 'long',   behavior: 'cruise',   body: '#3f7fa0', belly: '#e8f2f7', fin: '#2c5f7a', pattern: 'stripes' },
  { id: 'bar',      name: 'Bar Européen',  zones: ['ocean'], rarity: 2, value: 135, xp: 40,  depth: [0.2, 0.8],  speed: 62,  size: 58,  shape: 'normal', behavior: 'skittish', body: '#9cb4c2', belly: '#eef4f7', fin: '#6f8a99', pattern: 'stripes' },
  { id: 'raie',     name: 'Raie Bouclée',  zones: ['ocean'], rarity: 3, value: 420,  xp: 80,  depth: [0.6, 1.0],  speed: 30,  size: 96,  shape: 'flat',   behavior: 'lazy',     body: '#8a7a5e', belly: '#e8dfc9', fin: '#6b5d45', pattern: 'spots' },
  { id: 'thon',     name: 'Thon Rouge',    zones: ['ocean'], rarity: 4, value: 1550, xp: 185, depth: [0.2, 0.85], speed: 78,  size: 104, shape: 'round',  behavior: 'dart',     body: '#2c5f8a', belly: '#e6eef4', fin: '#f5c542', pattern: 'none' },
  { id: 'espadon',  name: 'Espadon',       zones: ['ocean'], rarity: 5, value: 7200, xp: 390, depth: [0.15, 0.8], speed: 66,  size: 128, shape: 'long',   behavior: 'dart',     body: '#3a6d99', belly: '#eaf2f8', fin: '#274f72', pattern: 'none' },
  // ---- ABÎME ----
  { id: 'lanterne', name: 'Poisson-lanterne', zones: ['abime'], rarity: 2, value: 160, xp: 45, depth: [0.3, 0.9], speed: 40, size: 40, shape: 'round', behavior: 'skittish', body: '#3a3050', belly: '#6b5a8a', fin: '#281f3c', pattern: 'none', glow: '#b7f7ff' },
  { id: 'anguille_noire', name: 'Anguille des Abîmes', zones: ['abime'], rarity: 3, value: 480, xp: 85, depth: [0.4, 1.0], speed: 46, size: 98, shape: 'eel', behavior: 'skittish', body: '#26202e', belly: '#4d4459', fin: '#181322', pattern: 'none' },
  { id: 'calmar_vampyre', name: 'Calmar Vampyre', zones: ['abime'], rarity: 3, value: 520, xp: 90, depth: [0.3, 0.95], speed: 42, size: 72, shape: 'round', behavior: 'dart', body: '#7a2430', belly: '#a84a56', fin: '#57161f', pattern: 'none' },
  { id: 'poisson_ogre', name: 'Poisson-ogre', zones: ['abime'], rarity: 4, value: 1750, xp: 195, depth: [0.4, 1.0], speed: 52, size: 86, shape: 'round', behavior: 'dart', body: '#1c1a24', belly: '#3d3a4a', fin: '#100e17', pattern: 'none', glow: '#9effc9' },
  { id: 'leviathan', name: 'Léviathan',    zones: ['abime'], rarity: 5, value: 9500, xp: 450, depth: [0.35, 1.0], speed: 40, size: 150, shape: 'eel',  behavior: 'dart',     body: '#123244', belly: '#2f6d86', fin: '#0a202e', pattern: 'scales', glow: '#5ff2d6' }
];

// Déchets pêchables dans toutes les zones
DATA.JUNK = [
  { id: 'botte',    name: 'Vieille Botte',   rarity: 1, value: 10, xp: 6,  shape: 'junk', junk: 'boot' },
  { id: 'pneu',     name: 'Pneu Perforé',    rarity: 1, value: 16, xp: 8,  shape: 'junk', junk: 'tire' },
  { id: 'bouteille', name: 'Bouteille à la Mer', rarity: 2, value: 65, xp: 12, shape: 'junk', junk: 'bottle' }
];

DATA.RODS = [
  { id: 'bambou',   name: 'Canne en Bambou',   price: 0,     castMax: 0.42, bite: 1.0,  desc: 'Une simple canne taillée à la machette. Ça fera l’affaire.' },
  { id: 'frene',    name: 'Canne en Frêne',    price: 350,   castMax: 0.55, bite: 1.15, desc: 'Souple et fiable. On lance plus loin.' },
  { id: 'carbone',  name: 'Canne en Carbone',  price: 1400,  castMax: 0.68, bite: 1.3,  desc: 'Légère et nerveuse. Les poissons mordent plus vite.' },
  { id: 'pro',      name: 'Canne de Compétition', price: 5000, castMax: 0.82, bite: 1.5, desc: 'Le matériel des champions.' },
  { id: 'mythique', name: 'Canne Légendaire',  price: 18000, castMax: 0.95, bite: 1.8,  desc: 'On raconte qu’elle a déjà sorti le Léviathan.' }
];

DATA.REELS = [
  { id: 'basal',      name: 'Moulinet Basique',   price: 0,     reel: 1.0,  desc: 'Il grince un peu, mais il tourne.' },
  { id: 'spin',       name: 'Moulinet à Spinning', price: 300,  reel: 1.25, desc: 'Récupération plus rapide du fil.' },
  { id: 'baitcaster', name: 'Moulinet Baitcaster', price: 1200, reel: 1.5,  desc: 'Précis et puissant.' },
  { id: 'carbon_pro', name: 'Moulinet Pro Carbone', price: 4500, reel: 1.8, desc: 'Un engrenage de bijou.' },
  { id: 'hydro',      name: 'Moulinet Hydro-Géant', price: 15000, reel: 2.15, desc: 'Ramène même un rocher.' }
];

DATA.LINES = [
  { id: 'nylon',   name: 'Nylon Simple',  price: 0,     strength: 1.0,  desc: 'Le fil de base. Attention aux grosses prises.' },
  { id: 'tresse',  name: 'Tressée 4X',    price: 280,   strength: 1.25, desc: 'Résiste mieux à la tension.' },
  { id: 'fluoro',  name: 'Fluorocarbone', price: 1100,  strength: 1.5,  desc: 'Quasi invisible et très solide.' },
  { id: 'kevlar',  name: 'Kevlar Tressé', price: 3800,  strength: 1.8,  desc: 'Quasi incassable.' },
  { id: 'titan',   name: 'Fil de Titane', price: 12500, strength: 2.2,  desc: 'Vient-il d’une autre planète ?' }
];

DATA.BAITS = [
  { id: 'ver',      name: 'Ver de Terre',   price: 0,     tier: 1, pack: 0,   desc: 'Inépuisable. Les poissons communs adorent.' },
  { id: 'asticot',  name: 'Asticots',       price: 60,    tier: 2, pack: 10,  desc: 'Attire un peu plus les espèces recherchées.' },
  { id: 'crevette', name: 'Crevettes',      price: 220,   tier: 3, pack: 10,  desc: 'Les rares ne résistent pas longtemps.' },
  { id: 'leurre',   name: 'Leurre Argenté', price: 850,   tier: 4, pack: 10,  desc: 'Imite un petit poisson blessé. Très efficace.' },
  { id: 'dore',     name: 'Appât Doré',     price: 3200,  tier: 5, pack: 10,  desc: 'Même les légendaires se laissent tenter…' }
];

// Poids de spawn par rareté (base)
DATA.RARITY_WEIGHT = { 1: 100, 2: 38, 3: 11, 4: 3.2, 5: 0.9 };

// XP nécessaire pour passer au niveau n (cumul ajusté par appel)
DATA.xpForLevel = function (level) {
  return Math.round(90 * Math.pow(level, 1.45));
};

DATA.getFish = function (id) {
  return DATA.FISH.find(f => f.id === id) || DATA.JUNK.find(j => j.id === id);
};

DATA.rarityColor = r => (DATA.RARITY[r] || DATA.RARITY[1]).color;

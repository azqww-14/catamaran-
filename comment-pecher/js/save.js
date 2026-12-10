'use strict';
/* =========================================================
   SAUVEGARDE — LocalStorage automatique
   ========================================================= */
const SaveSys = {
  KEY: 'comment_pecher_save_v1',

  defaults() {
    return {
      version: 1,
      money: 0,
      xp: 0,
      level: 1,
      zone: 'etang',
      unlockedZones: ['etang'],
      rod: 'bambou',
      reel: 'basal',
      line: 'nylon',
      ownedRods: ['bambou'],
      ownedReels: ['basal'],
      ownedLines: ['nylon'],
      baits: { ver: Infinity, asticot: 0, crevette: 0, leurre: 0, dore: 0 },
      activeBait: 'ver',
      inventory: [],
      discovered: {},
      stats: { catches: 0, bestValue: 0, totalEarned: 0, breaks: 0 },
      settings: { sound: true, particles: true }
    };
  },

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      const def = this.defaults();
      // fusion défensive avec les valeurs par défaut
      const merged = Object.assign({}, def, data);
      merged.settings = Object.assign({}, def.settings, data.settings || {});
      merged.stats = Object.assign({}, def.stats, data.stats || {});
      merged.baits = Object.assign({}, def.baits, data.baits || {});
      merged.baits.ver = (merged.baits.ver > 0) ? merged.baits.ver : Infinity;
      merged.discovered = data.discovered || {};
      merged.inventory = Array.isArray(data.inventory) ? data.inventory : [];
      merged.unlockedZones = Array.isArray(data.unlockedZones) ? data.unlockedZones : ['etang'];
      return merged;
    } catch (e) {
      console.warn('Sauvegarde illisible :', e);
      return null;
    }
  },

  write(state) {
    try {
      const out = JSON.parse(JSON.stringify(state));
      if (out.baits) out.baits.ver = -1; // sentinelle : infini
      localStorage.setItem(this.KEY, JSON.stringify(out));
    } catch (e) {
      console.warn('Impossible de sauvegarder :', e);
    }
  },

  reset() {
    try { localStorage.removeItem(this.KEY); } catch (e) {}
  }
};

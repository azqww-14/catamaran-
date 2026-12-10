'use strict';
/* =========================================================
   GAME — boucle principale, états, entrées, progression
   ========================================================= */
const WATER_W_MIN = 310;
const WATER_W_MAX = 1240;

class Game {
  constructor() {
    this.state = SaveSys.defaults();
    this.phase = 'menu';          // menu|idle|charging|casting|fishing|bite|reeling|result
    this.zoneId = 'etang';
    this.zone = DATA.ZONES[0];
    this.rod = DATA.RODS[0];
    this.reel = DATA.REELS[0];
    this.line = DATA.LINES[0];
    this.savedPreview = null;

    this.hook = { active: false, x: 240, y: 0, inWater: false, fishable: false, targetY: 0 };
    this.fishes = [];
    this.particles = [];
    this.bubbles = [];
    this.ripples = [];

    this.power = 0;
    this.powerDir = 1;
    this.chargeSoundT = 0;
    this.castT = 0;
    this.castFrom = null;
    this.bobberDip = 0;
    this.biteTimer = 0;
    this.biteFish = null;
    this.shakeT = 0;
    this.spawnTimer = 1;
    this.saveTimer = 0;
    this.keys = {};
    this.rodTip = { x: 240, y: 260 };
    this.pendingCatch = null;
    this.resultDelay = 0;
  }

  /* ---------- Cycle de vie ---------- */
  boot() {
    const saved = SaveSys.load();
    if (saved) {
      this.savedPreview = {
        level: saved.level, money: saved.money,
        catches: saved.stats ? saved.stats.catches : 0
      };
    }
    UI.showMainMenu(!!saved);
    this.applyState(saved || this.state);
  }

  applyState(s) {
    this.state = s;
    this.zoneId = s.zone;
    this.zone = DATA.ZONES.find(z => z.id === s.zone) || DATA.ZONES[0];
    this.rod = DATA.RODS.find(r => r.id === s.rod) || DATA.RODS[0];
    this.reel = DATA.REELS.find(r => r.id === s.reel) || DATA.REELS[0];
    this.line = DATA.LINES.find(l => l.id === s.line) || DATA.LINES[0];
    AudioSys.enabled = s.settings.sound;
  }

  startPlay(useSave) {
    if (useSave) {
      const saved = SaveSys.load();
      if (saved) this.applyState(saved);
    }
    UI.hideMainMenu();
    UI.showHUD(true);
    this.setPhase('idle');
    this.refreshGear();
    UI.refreshHUD();
    UI.hint('Maintenez Espace ou cliquez pour charger le lancer, relâchez pour pêcher !');
    this.seedFish();
    this.save();
  }

  backToMenu() {
    this.save();
    this.setPhase('menu');
    UI.closeModal();
    UI.showHUD(false);
    UI.showBiteAlert(false);
    UI.showCastBar(false);
    UI.showDepth(false);
    MiniGame.stop();
    const saved = SaveSys.load();
    if (saved) {
      this.savedPreview = { level: saved.level, money: saved.money, catches: saved.stats.catches };
    }
    UI.showMainMenu(true);
  }

  refreshGear() {
    this.rod = DATA.RODS.find(r => r.id === this.state.rod) || this.rod;
    this.reel = DATA.REELS.find(r => r.id === this.state.reel) || this.reel;
    this.line = DATA.LINES.find(l => l.id === this.state.line) || this.line;
  }

  setPhase(p) {
    this.phase = p;
  }

  baitTier() {
    const b = DATA.BAITS.find(x => x.id === this.state.activeBait);
    return b ? b.tier : 1;
  }

  save() { SaveSys.write(this.state); }

  /* ---------- Peuplement ---------- */
  seedFish() {
    this.fishes = [];
    for (let i = 0; i < this.targetPop() - 3; i++) {
      const f = spawnFishAtEdge(this);
      f.x = 320 + Math.random() * 900;
      this.fishes.push(f);
    }
  }

  targetPop() {
    return Math.round(7 + this.zone.fishMult * 4);
  }

  /* ---------- Lancer ---------- */
  beginCharge() {
    if (this.state.inventory.length >= 24) {
      UI.toast('Vivier plein ! Vendez vos prises 🎒', '#ffb300');
      AudioSys.deny();
      return;
    }
    this.setPhase('charging');
    this.power = 0;
    this.powerDir = 1;
    UI.showCastBar(true);
    UI.hint('Relâchez pour lancer ! Plus la barre est haute, plus le lancer est loin.');
  }

  updateCharge(dt) {
    this.power += this.powerDir * dt * 0.9;
    if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
    if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
    UI.setCastPower(this.power);
    this.chargeSoundT -= dt;
    if (this.chargeSoundT <= 0) { AudioSys.charge(this.power); this.chargeSoundT = 0.12; }
  }

  releaseCast() {
    UI.showCastBar(false);
    // consommer l'appât
    if (this.state.activeBait !== 'ver') {
      const cnt = this.state.baits[this.state.activeBait] || 0;
      if (cnt > 0) {
        this.state.baits[this.state.activeBait] = cnt - 1;
      }
    }
    const dist = WATER_W_MIN + this.power * (this.rod.castMax * (WATER_W_MAX - WATER_W_MIN));
    this.castFrom = Render.computeRodTip(this);
    this.hook.active = true;
    this.hook.inWater = false;
    this.hook.x = this.castFrom.x;
    this.hook.y = this.castFrom.y;
    this.hook.landingX = Math.min(WATER_W_MAX, Math.max(WATER_W_MIN + 40, dist));
    this.castT = 0;
    this.setPhase('casting');
    AudioSys.cast();
    UI.hint('La ligne vole…');
  }

  updateCasting(dt) {
    this.castT += dt;
    const T = 0.75;
    const p = Math.min(1, this.castT / T);
    const from = this.castFrom;
    this.hook.x = from.x + (this.hook.landingX - from.x) * p;
    this.hook.y = from.y - Math.sin(p * Math.PI) * 130 + (WATER_TOP - from.y) * p;
    if (p >= 1) {
      this.hook.y = WATER_TOP;
      this.hook.inWater = true;
      this.hook.fishable = true;
      this.splash(this.hook.x, WATER_TOP, 1);
      this.ripples.push(new Ripple(this.hook.x, WATER_TOP + 4, true));
      AudioSys.plop();
      this.hook.targetY = WATER_TOP + 120 + Math.random() * 100;
      this.setPhase('fishing');
      UI.showDepth(true);
      UI.hint('Flèche ↑/↓ pour choisir la profondeur. Cliquez pour ramener la ligne. Attendez la morsure…');
      UI.setDepth(0.2);
      this.save();
    }
  }

  updateFishing(dt) {
    const hook = this.hook;
    if (hook.y < hook.targetY) {
      hook.y = Math.min(hook.targetY, hook.y + 110 * dt);
    }
    // contrôle de profondeur
    if (this.keys['ArrowUp'] || this.keys['ArrowDown']) {
      const dy = (this.keys['ArrowDown'] ? 1 : -1) * 170 * dt;
      hook.y = Math.max(WATER_TOP + 46, Math.min(WATER_BOT - 16, hook.y + dy));
      hook.targetY = hook.y;
      UI.setDepth((hook.y - WATER_TOP - 30) / (WATER_BOT - WATER_TOP - 40));
    }
    this.bobberDip *= Math.pow(0.02, dt);
  }

  reelInEmpty() {
    this.hook.active = false;
    this.hook.inWater = false;
    this.hook.fishable = false;
    UI.showDepth(false);
    this.checkBaitEmpty();
    this.setPhase('idle');
    UI.hint('Maintenez Espace ou cliquez pour charger le lancer.');
  }

  checkBaitEmpty() {
    if (this.state.activeBait !== 'ver' && (this.state.baits[this.state.activeBait] || 0) <= 0) {
      this.state.activeBait = 'ver';
      UI.toast("Plus d'appâts ! Retour au ver de terre.", '#ffb300');
      UI.refreshHUD();
    }
  }

  /* ---------- Morsures ---------- */
  onNibble(fish) {
    this.bobberDip = 9;
    this.ripples.push(new Ripple(this.hook.x, WATER_TOP + 4));
    AudioSys.nibble();
    if (this.phase === 'fishing') UI.hint('Quelque chose touche l’appât…');
  }

  onBite(fish) {
    if (this.phase !== 'fishing') return;
    this.biteFish = fish;
    this.biteTimer = Math.max(0.65, 1.15 - fish.sp.rarity * 0.09);
    this.setPhase('bite');
    this.bobberDip = 18;
    this.shakeT = 0.3;
    this.ripples.push(new Ripple(this.hook.x, WATER_TOP + 4, true));
    AudioSys.bite();
    UI.showBiteAlert(true);
    UI.hint('FERREZ MAINTENANT !');
  }

  hookAttempt() {
    if (this.phase === 'bite') {
      UI.showBiteAlert(false);
      const fish = this.biteFish;
      this.biteFish = null;
      if (fish) {
        fish.state = 'hooked';
        fish.vx = 0;
        this.setPhase('reeling');
        MiniGame.start(this, fish);
        this.shakeT = 0.25;
        AudioSys.plop();
      }
      return true;
    }
    return false;
  }

  failBite() {
    UI.showBiteAlert(false);
    const fish = this.biteFish;
    this.biteFish = null;
    if (fish) {
      fish.state = 'flee';
      fish.stateT = 0;
      fish.biteCooldown = 5;
      fish.dir = fish.x < this.hook.x ? -1 : 1;
    }
    this.setPhase('fishing');
    AudioSys.hookFail();
    UI.hint('Zoup ! Trop lent, le poisson est parti…');
  }

  /* ---------- Résultats du combat ---------- */
  onLineBreak() {
    MiniGame.stop();
    const fish = MiniGame.fish;
    if (fish) {
      fish.state = 'flee';
      fish.stateT = 0;
      fish.biteCooldown = 8;
    }
    this.state.stats.breaks++;
    this.splash(this.hook.x, this.hook.y, 1.4);
    AudioSys.snap();
    this.shakeT = 0.5;
    UI.toast('💥 Le fil a cassé ! Renforcez votre ligne…', '#ff6b6b');
    this.hook.active = false;
    this.hook.inWater = false;
    this.hook.fishable = false;
    UI.showDepth(false);
    this.checkBaitEmpty();
    this.setPhase('idle');
    UI.hint('Maintenez Espace ou cliquez pour recharger.');
    this.save();
  }

  onFishLanded(perfect) {
    MiniGame.stop();
    const fish = MiniGame.fish;
    if (!fish) { this.setPhase('idle'); return; }

    const sp = fish.sp;
    const sizeFactor = 0.8 + Math.random() * 0.5;
    const size = Math.max(8, Math.round(sp.size * 0.9 * sizeFactor));
    const value = Math.max(1, Math.round(sp.value * sizeFactor * (perfect ? 1.2 : 1)));
    const xp = Math.max(1, Math.round(sp.xp * (perfect ? 1.25 : 1)));

    this.pendingCatch = { id: sp.id, size, value, xp, perfect, isNew: !this.state.discovered[sp.id] };

    // ajout à l'inventaire
    this.state.inventory.push({ id: sp.id, size, value, xp });

    // découverte
    const d = this.state.discovered[sp.id] || { count: 0, bestSize: 0 };
    d.count++;
    d.bestSize = Math.max(d.bestSize, size);
    this.state.discovered[sp.id] = d;

    // XP et niveaux
    this.addXp(xp);

    // stats
    this.state.stats.catches++;
    this.state.stats.bestValue = Math.max(this.state.stats.bestValue, value);

    // effets
    this.splash(this.hook.x, WATER_TOP, 1.6);
    this.ripples.push(new Ripple(this.hook.x, WATER_TOP + 4, true));
    this.confetti(this.hook.x, WATER_TOP);
    if (sp.rarity >= 4) AudioSys.legendary(); else AudioSys.catchJingle();
    if (sp.rarity >= 5) this.shakeT = 0.4;

    // retirer le poisson du lac
    const idx = this.fishes.indexOf(fish);
    if (idx >= 0) this.fishes.splice(idx, 1);

    this.hook.active = false;
    this.hook.inWater = false;
    this.hook.fishable = false;
    UI.showDepth(false);
    this.setPhase('result');
    this.resultDelay = 0.5;
    this.checkBaitEmpty();
    UI.hint('Quelle prise !');
  }

  showPendingCatch() {
    if (!this.pendingCatch) return;
    UI.showCatchPopup(this.pendingCatch, this.pendingCatch.isNew, this.pendingCatch.perfect);
    this.pendingCatch = null;
  }

  onCatchPopupClosed() {
    this.setPhase('idle');
    UI.hint('Maintenez Espace ou cliquez pour charger le lancer.');
    this.save();
    UI.refreshHUD();
  }

  addXp(amount) {
    this.state.xp += amount;
    while (this.state.xp >= DATA.xpForLevel(this.state.level)) {
      this.state.level++;
      AudioSys.levelUp();
      const zone = DATA.ZONES.find(z => z.reqLevel === this.state.level);
      UI.toast(`🎉 Niveau ${this.state.level} !` + (zone ? ` Nouvelle zone abordable : ${zone.name}` : ''), '#7ed957');
    }
    UI.refreshHUD();
  }

  /* ---------- Boutique / progression ---------- */
  buyGear(tab, id) {
    const list = { rods: DATA.RODS, reels: DATA.REELS, lines: DATA.LINES }[tab];
    const item = list.find(i => i.id === id);
    if (!item || this.state.money < item.price) return false;
    const key = { rods: 'ownedRods', reels: 'ownedReels', lines: 'ownedLines' }[tab];
    const eqKey = { rods: 'rod', reels: 'reel', lines: 'line' }[tab];
    if (this.state[key].includes(id)) return false;
    this.state.money -= item.price;
    this.state[key].push(id);
    this.state[eqKey] = id;
    this.refreshGear();
    this.save();
    UI.refreshHUD();
    UI.toast(`${item.name} équipé(e) !`, '#7ed957');
    return true;
  }

  equipGear(tab, id) {
    const key = { rods: 'ownedRods', reels: 'ownedReels', lines: 'ownedLines' }[tab];
    if (!this.state[key].includes(id)) return;
    const eqKey = { rods: 'rod', reels: 'reel', lines: 'line' }[tab];
    this.state[eqKey] = id;
    this.refreshGear();
    this.save();
  }

  buyBait(id) {
    const b = DATA.BAITS.find(x => x.id === id);
    if (!b || b.id === 'ver' || this.state.money < b.price) return false;
    this.state.money -= b.price;
    this.state.baits[id] = (this.state.baits[id] || 0) + b.pack;
    this.save();
    UI.refreshHUD();
    return true;
  }

  unlockZone(id) {
    const z = DATA.ZONES.find(x => x.id === id);
    if (!z || this.state.unlockedZones.includes(id)) return false;
    if (this.state.level < z.reqLevel || this.state.money < z.price) return false;
    this.state.money -= z.price;
    this.state.unlockedZones.push(id);
    this.travelTo(id);
    UI.toast(`🗺️ ${z.name} débloqué(e) !`, '#7ed957');
    this.save();
    return true;
  }

  travelTo(id) {
    if (!this.state.unlockedZones.includes(id)) return;
    this.hook.active = false;
    this.hook.inWater = false;
    this.hook.fishable = false;
    UI.showDepth(false);
    this.state.zone = id;
    this.zoneId = id;
    this.zone = DATA.ZONES.find(z => z.id === id);
    this.setPhase('idle');
    this.seedFish();
    UI.refreshHUD();
    UI.toast(`Bienvenue à : ${this.zone.name}`, '#4fc3f7');
    this.save();
  }

  /* ---------- Vente ---------- */
  sellFish(idx) {
    const entry = this.state.inventory[idx];
    if (!entry) return;
    this.state.money += entry.value;
    this.state.stats.totalEarned += entry.value;
    this.state.inventory.splice(idx, 1);
    UI.refreshHUD();
    this.save();
  }

  sellAll() {
    const total = this.state.inventory.reduce((a, f) => a + f.value, 0);
    this.state.money += total;
    this.state.stats.totalEarned += total;
    this.state.inventory = [];
    UI.refreshHUD();
    this.save();
    if (total > 0) UI.toast(`+${UI.fmt(total)} € 💰`, '#ffd54f');
  }

  /* ---------- Effets ---------- */
  splash(x, y, scale) {
    if (!this.state.settings.particles) return;
    const n = Math.round(14 * scale);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
      const sp = 120 + Math.random() * 220 * scale;
      this.particles.push(new Particle(
        x, y,
        Math.cos(a) * sp, Math.sin(a) * sp,
        0.5 + Math.random() * 0.4,
        Math.random() < 0.5 ? '#bfeaff' : '#ffffff',
        2 + Math.random() * 3 * scale,
        500
      ));
    }
  }

  confetti(x, y) {
    if (!this.state.settings.particles) return;
    const cols = ['#ffd54f', '#ff8a65', '#81d4fa', '#aed581', '#ce93d8'];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * 260;
      this.particles.push(new Particle(
        x, y,
        Math.cos(a) * sp, Math.sin(a) * sp - 120,
        0.8 + Math.random() * 0.6,
        cols[i % cols.length],
        2 + Math.random() * 3.5,
        380
      ));
    }
  }

  /* ---------- Entrées ---------- */
  onPointerDown() {
    AudioSys.resume();
    if (this.phase === 'menu' || this.isModalOpen()) return;
    if (this.phase === 'idle') { this.beginCharge(); return; }
    if (this.phase === 'fishing') {
      if (this.hookAttempt()) return;
      this.reelInEmpty();
      return;
    }
    if (this.phase === 'bite') { this.hookAttempt(); return; }
    if (this.phase === 'reeling') { MiniGame.holding = true; return; }
  }

  onPointerUp() {
    if (this.phase === 'charging') { this.releaseCast(); return; }
    if (this.phase === 'reeling') { MiniGame.holding = false; }
  }

  onKeyDown(e) {
    this.keys[e.key] = true;
    if (e.key === 'Escape') { UI.closeModal(); return; }
    if (this.phase === 'menu' || this.isModalOpen() || this.phase === 'result') return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (this.phase === 'idle') { this.beginCharge(); return; }
      if (this.phase === 'fishing') {
        if (this.hookAttempt()) return;
        this.reelInEmpty();
        return;
      }
      if (this.phase === 'bite') { this.hookAttempt(); return; }
      if (this.phase === 'reeling') { MiniGame.holding = true; return; }
    }
  }

  onKeyUp(e) {
    this.keys[e.key] = false;
    if (e.key === ' ' || e.key === 'Enter') {
      if (this.phase === 'charging') this.releaseCast();
      if (this.phase === 'reeling') MiniGame.holding = false;
    }
  }

  isModalOpen() {
    return !UI.els['modal-overlay'].classList.contains('hidden');
  }

  /* ---------- Boucle ---------- */
  update(dt) {
    AudioSys.ambient(dt);

    if (this.shakeT > 0) this.shakeT -= dt;

    if (this.phase === 'charging') this.updateCharge(dt);
    if (this.phase === 'casting') this.updateCasting(dt);
    if (this.phase === 'fishing') this.updateFishing(dt);
    if (this.phase === 'bite') {
      this.biteTimer -= dt;
      this.bobberDip = 14 + Math.sin(performance.now() / 40) * 6;
      if (this.biteTimer <= 0) this.failBite();
    }
    if (this.phase === 'reeling') {
      MiniGame.update(dt);
      // le poisson accroché suit l'hameçon
      const f = MiniGame.fish;
      if (f && MiniGame.active) {
        f.x += (this.hook.x - f.x) * Math.min(1, dt * 6);
        f.y += (this.hook.y - f.y) * Math.min(1, dt * 6);
        f.wiggle += dt * 14;
      }
    }
    if (this.phase === 'result') {
      this.resultDelay -= dt;
      if (this.resultDelay <= 0 && this.pendingCatch) this.showPendingCatch();
    }

    // poissons
    for (const f of this.fishes) {
      f.minDepth = WATER_TOP + 24;
      f.maxDepth = WATER_BOT - 20;
      f.update(dt, this);
    }

    // peuplement
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 1.5;
      if (this.fishes.length < this.targetPop() && this.phase !== 'menu') {
        this.fishes.push(spawnFishAtEdge(this));
      }
    }

    // bulles d'ambiance
    if (Math.random() < dt * 2) {
      this.bubbles.push(new Bubble(320 + Math.random() * 900, WATER_BOT - Math.random() * 60, 1.5 + Math.random() * 3));
    }
    this.bubbles = this.bubbles.filter(b => b.update(dt));
    this.ripples = this.ripples.filter(r => r.update(dt));
    this.particles = this.particles.filter(p => p.update(dt));

    this.rodTip = Render.computeRodTip(this);

    // sauvegarde périodique
    this.saveTimer -= dt;
    if (this.saveTimer <= 0) {
      this.saveTimer = 12;
      if (this.phase !== 'menu') this.save();
    }
  }
}

/* ---------- Démarrage ---------- */
const game = new Game();

window.addEventListener('load', () => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  UI.init();
  game.boot();

  // adaptation à la fenêtre (letterbox 16:9)
  function fit() {
    const s = Math.min(window.innerWidth / Render.W, window.innerHeight / Render.H);
    canvas.style.width = (Render.W * s) + 'px';
    canvas.style.height = (Render.H * s) + 'px';
  }
  window.addEventListener('resize', fit);
  fit();

  // entrées pointeur
  const toLogical = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) / r.width * Render.W,
      y: (e.clientY - r.top) / r.height * Render.H
    };
  };
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); game.onPointerDown(); });
  window.addEventListener('pointerup', () => game.onPointerUp());
  window.addEventListener('keydown', (e) => game.onKeyDown(e));
  window.addEventListener('keyup', (e) => game.onKeyUp(e));

  // boucle
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    ctx.save();
    if (game.shakeT > 0) {
      const m = game.shakeT * 14;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    Render.drawScene(ctx, game, dt);
    ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
});

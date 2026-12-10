'use strict';
/* =========================================================
   MINI-JEU DE COMBAT — gérer la tension, remonter le poisson
   ========================================================= */
const MiniGame = {
  active: false,
  fish: null,
  progress: 0,
  tension: 0,
  pulling: false,
  telegraph: 0,
  pullTimer: 0,
  restTimer: 1.5,
  tickTimer: 0,
  perfect: true,
  shakeT: 0,

  start(game, fish) {
    this.active = true;
    this.fish = fish;
    this.game = game;
    this.progress = 0;
    this.tension = 0.15;
    this.pulling = false;
    this.telegraph = 0;
    this.restTimer = 1.2 + Math.random();
    this.pullTimer = 0;
    this.perfect = true;
    this.holding = false;
    this.difficulty = this.computeDifficulty(fish);
    UI.showReelUI(fish);
  },

  computeDifficulty(fish) {
    const r = fish.sp.rarity;
    const sizeF = fish.sp.size / 60;
    const zoneF = 1 + (game.zone.fishMult - 1) * 0.4;
    return (0.5 + r * 0.22) * (0.85 + sizeF * 0.2) * zoneF;
  },

  stop() {
    this.active = false;
    UI.hideReelUI();
  },

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const reel = g.reel.reel;
    const strength = g.line.strength;

    // phases de traction du poisson
    if (this.pulling) {
      this.pullTimer -= dt;
      if (this.pullTimer <= 0) {
        this.pulling = false;
        this.restTimer = 1.4 + Math.random() * 1.6 / this.difficulty;
      }
    } else if (this.telegraph > 0) {
      this.telegraph -= dt;
      if (this.telegraph <= 0) {
        this.pulling = true;
        this.pullTimer = 1.0 + Math.random() * 1.3 * Math.min(1.5, this.difficulty * 0.5);
      }
    } else {
      this.restTimer -= dt;
      if (this.restTimer <= 0) {
        this.telegraph = 0.65;
        AudioSys.strain();
      }
    }

    // tenir = remonter
    if (this.holding) {
      const eff = this.pulling ? 0.45 : 1;
      this.progress += 16 * reel * eff * dt;
      if (this.pulling) {
        this.tension += (0.28 * this.difficulty / strength) * dt;
        this.shakeT = 0.2;
        this.tickTimer -= dt;
        if (this.tickTimer <= 0) { AudioSys.reelTick(this.progress / 100); this.tickTimer = 0.09; }
      } else {
        this.tension -= 0.3 * dt;
      }
    } else {
      this.tension -= 0.42 * dt;
      if (this.pulling) this.progress -= 3.5 * dt; // le poisson reprend du fil
    }

    this.tension = Math.max(0, Math.min(1.2, this.tension));
    this.progress = Math.max(0, this.progress);

    if (this.tension > 0.78) this.perfect = false;

    // mise à jour visuelle
    UI.updateReelUI(this);

    if (this.tension >= 1) {
      g.onLineBreak();
      return;
    }
    if (this.progress >= 100) {
      g.onFishLanded(this.perfect);
    }
  }
};

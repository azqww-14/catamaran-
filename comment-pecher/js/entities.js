'use strict';
/* =========================================================
   ENTITÉS — poissons (IA simple), particules, bulles, texte
   ========================================================= */

const WATER_TOP = 300;      // y de la surface (logique 1280x720)
const WATER_BOT = 712;

class Fish {
  constructor(species, x, y, dir) {
    this.sp = species;
    this.id = species.id;
    this.size = species.size;
    this.x = x;
    this.y = y;
    this.dir = dir || (Math.random() < 0.5 ? 1 : -1);
    this.baseSpeed = species.speed * (0.75 + Math.random() * 0.5);
    this.speed = this.baseSpeed;
    this.state = 'swim';         // swim | approach | nibble | flee | hooked
    this.stateT = 0;
    this.phase = Math.random() * Math.PI * 2;
    this.wiggle = 0;
    this.turnT = 1 + Math.random() * 3;
    this.nibblesLeft = 0;
    this.targetY = y;
    this.hookRef = null;
    this.biteCooldown = 0;
    this.alpha = 1;
    this.interest = 0;           // 0..1, rapprochement progressif
    this.maxDepth = WATER_TOP + 30 + Math.random() * (WATER_BOT - WATER_TOP - 70);
    this.minDepth = WATER_TOP + 20;
    this.flip = 1;               // interpolation de retournement
  }

  get half() { return this.size * 0.55; }

  update(dt, game) {
    this.stateT += dt;
    this.wiggle += dt * (4 + this.speed * 0.05);
    if (this.biteCooldown > 0) this.biteCooldown -= dt;

    switch (this.state) {
      case 'swim': this.updateSwim(dt, game); break;
      case 'approach': this.updateApproach(dt, game); break;
      case 'nibble': this.updateNibble(dt, game); break;
      case 'flee': this.updateFlee(dt, game); break;
      case 'hooked': break;
    }

    // oscillation verticale naturelle
    const bob = Math.sin(this.phase + this.stateT * 1.2) * 12;
    const targetFlip = this.dir > 0 ? 1 : -1;
    this.flip += (targetFlip - this.flip) * Math.min(1, dt * 8);

    this.y += ((this.targetY + bob) - this.y) * Math.min(1, dt * 1.5);
    this.y = Math.max(this.minDepth, Math.min(this.maxDepth, this.y));
    this.x += (this.vx || 0) * dt;
    this.x = Math.max(-200, Math.min(1480, this.x));
  }

  setVx(v) { this.vx = v; }

  updateSwim(dt, game) {
    this.speed = this.baseSpeed * (this.sp.behavior === 'lazy' ? 0.7 : 1);
    // changement de cap vertical occasionnel
    this.turnT -= dt;
    if (this.turnT <= 0) {
      this.turnT = 2 + Math.random() * 4;
      this.targetY = WATER_TOP + 40 + Math.random() * (WATER_BOT - WATER_TOP - 90);
      this.targetY = Math.max(this.minDepth, Math.min(this.maxDepth, this.targetY));
      if (Math.random() < 0.25) this.dir *= -1;
    }
    // demi-tour aux bords
    if (this.x < 320 && this.dir < 0 && this.stateT > 1) this.dir = 1;
    if (this.x > 1240 && this.dir > 0 && this.stateT > 1) this.dir = -1;
    this.vx = this.dir * this.speed;

    // détection de l'hameçon : curiosité selon appât
    const hook = game.hook;
    if (hook && hook.inWater && this.biteCooldown <= 0) {
      const d = Math.hypot(hook.x - this.x, hook.y - this.y);
      const range = 240;
      if (d < range) {
        const attract = this.attraction(game);
        if (Math.random() < attract * dt) {
          this.state = 'approach';
          this.hookRef = hook;
          this.interest = 0;
        }
      }
    }
  }

  // proba/seconde d'être attiré par l'hameçon
  attraction(game) {
    const tier = game.baitTier();
    let base = 0.35;
    const r = this.sp.rarity;
    if (tier >= r) base += 0.25 + 0.15 * (tier - r);
    else base -= 0.12 * (r - tier);
    base *= game.rod.bite;
    if (this.sp.behavior === 'skittish') base *= 0.7;
    if (this.sp.behavior === 'lazy') base *= 1.15;
    const d = Math.hypot(game.hook.x - this.x, game.hook.y - this.y);
    base *= 1 - d / 300;
    return Math.max(0.01, base);
  }

  updateApproach(dt, game) {
    const hook = this.hookRef;
    if (!hook || !hook.inWater) { this.state = 'swim'; return; }
    const dx = hook.x - this.x;
    const dy = hook.y - this.y;
    const d = Math.hypot(dx, dy);
    this.interest = Math.min(1, this.interest + dt * 1.2);
    if (d < 46) {
      this.state = 'nibble';
      this.stateT = 0;
      this.nibblesLeft = 1 + Math.floor(Math.random() * 3);
      this.vx = 0;
      return;
    }
    if (d > 340) { this.state = 'swim'; this.biteCooldown = 2; return; }
    const sp = this.baseSpeed * (0.9 + this.interest * 0.8);
    this.dir = dx >= 0 ? 1 : -1;
    this.vx = (dx / d) * sp;
    this.targetY = hook.y;
    this.minDepth = WATER_TOP + 20;
    this.maxDepth = Math.max(this.maxDepth, hook.y + 40);
  }

  updateNibble(dt, game) {
    const hook = this.hookRef;
    if (!hook || !hook.inWater) { this.state = 'swim'; this.biteCooldown = 3; return; }
    this.vx = 0;
    this.x += (hook.x - this.dir * this.size * 0.5 - this.x) * Math.min(1, dt * 3);
    this.y += (hook.y - this.y) * Math.min(1, dt * 3);

    if (this.stateT > 0.9 && this.nibblesLeft > 0) {
      this.nibblesLeft--;
      this.stateT = 0;
      game.onNibble(this);
      if (this.nibblesLeft === 0) {
        // décision finale : mordre ou partir
        const tier = game.baitTier();
        const biteChance = 0.55 + 0.13 * tier - 0.08 * this.sp.rarity
          + (this.sp.behavior === 'lazy' ? 0.15 : 0);
        if (Math.random() < biteChance && hook.fishable) {
          game.onBite(this);
        } else {
          this.state = 'flee';
          this.stateT = 0;
          this.biteCooldown = 4 + Math.random() * 4;
          this.dir = this.x < hook.x ? -1 : 1;
        }
      }
    }
    if (this.stateT > 2.4) { this.state = 'flee'; this.dir = this.x < hook.x ? -1 : 1; }
  }

  updateFlee(dt, game) {
    this.speed = this.baseSpeed * 2.2;
    this.vx = this.dir * this.speed;
    this.targetY = this.y + (Math.random() - 0.5) * 4;
    if (this.stateT > 1.6) { this.state = 'swim'; this.stateT = 0; this.turnT = 2; }
  }
}

/* ---------- Particules ---------- */
class Particle {
  constructor(x, y, vx, vy, life, color, size, gravity = 300) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.color = color; this.size = size; this.gravity = gravity;
  }
  update(dt) {
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    return this.life > 0;
  }
}

class Bubble {
  constructor(x, y, r) {
    this.x = x; this.y = y; this.r = r;
    this.vy = -12 - Math.random() * 20;
    this.wob = Math.random() * Math.PI * 2;
  }
  update(dt) {
    this.wob += dt * 3;
    this.y += this.vy * dt;
    this.x += Math.sin(this.wob) * 10 * dt;
    return this.y > WATER_TOP + 6 && this.y < WATER_BOT + 40;
  }
}

class Ripple {
  constructor(x, y, big = false) {
    this.x = x; this.y = y; this.r = big ? 6 : 3;
    this.speed = big ? 90 : 60;
    this.life = big ? 1.4 : 0.9; this.maxLife = this.life;
  }
  update(dt) { this.r += this.speed * dt; this.life -= dt; return this.life > 0; }
}

/* ---------- Fabrique de population ---------- */
function spawnWeightFor(species, baitTier) {
  const w = DATA.RARITY_WEIGHT[species.rarity];
  const bonus = species.rarity <= baitTier ? 2.4 : Math.pow(0.5, species.rarity - baitTier);
  return w * bonus;
}

function pickSpecies(game) {
  const zone = game.zoneId;
  const tier = game.baitTier();
  const pool = DATA.FISH.filter(f => f.zones.includes(zone));
  let total = 0;
  const weights = pool.map(f => { total += spawnWeightFor(f, tier); return total; });
  const roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    if (roll <= weights[i]) return pool[i];
  }
  return pool[0];
}

function spawnFishAtEdge(game) {
  const sp = pickSpecies(game);
  const dir = Math.random() < 0.5 ? 1 : -1;
  const x = dir > 0 ? 250 + Math.random() * 80 : 1250 - Math.random() * 80;
  const y = WATER_TOP + 50 + Math.random() * (WATER_BOT - WATER_TOP - 110);
  return new Fish(sp, x, y, dir);
}

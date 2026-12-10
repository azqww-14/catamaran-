'use strict';
/* =========================================================
   RENDU — scène 2D cartoon, eau animée, pêcheur, poissons
   ========================================================= */
const Render = {
  W: 1280, H: 720,
  time: 0,

  /* ---------- Scène ---------- */
  drawScene(ctx, game, dt) {
    this.time += dt;
    const zone = game.zone;
    this.drawSky(ctx, zone);
    this.drawBackdrop(ctx, zone, game);
    this.drawWaterBody(ctx, zone, game);
    this.drawBubbles(ctx, game);
    this.drawFishes(ctx, game);
    this.drawLineAndHook(ctx, game);
    this.drawParticles(ctx, game, true);
    this.drawSurface(ctx, zone, game);
    this.drawDock(ctx, zone, game);
    this.drawFisherman(ctx, game);
    this.drawRipples(ctx, game);
    this.drawParticles(ctx, game, false);
  },

  drawSky(ctx, zone) {
    const g = ctx.createLinearGradient(0, 0, 0, WATER_TOP);
    g.addColorStop(0, zone.sky[0]);
    g.addColorStop(1, zone.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.W, WATER_TOP);

    // soleil
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#fff6d5';
    ctx.beginPath();
    ctx.arc(1080, 80, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(1080, 80, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // nuages
    this.drawCloud(ctx, 160 + Math.sin(this.time * 0.02) * 30, 70, 1.1);
    this.drawCloud(ctx, 560 + Math.cos(this.time * 0.016) * 40, 110, 0.8);
    this.drawCloud(ctx, 880 + Math.sin(this.time * 0.012) * 25, 55, 0.6);
  },

  drawCloud(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.arc(28, -8, 20, 0, Math.PI * 2);
    ctx.arc(54, 2, 22, 0, Math.PI * 2);
    ctx.arc(-26, 6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  drawBackdrop(ctx, zone, game) {
    ctx.save();
    const groundY = WATER_TOP;
    if (zone.decor === 'trees' || zone.decor === 'river') {
      // collines + arbres
      ctx.fillStyle = zone.decor === 'river' ? '#4f7d3e' : '#57893f';
      this.hill(ctx, 0, groundY, 900, 90, 0.0);
      this.hill(ctx, 500, groundY, 900, 70, 0.4);
      for (let i = 0; i < 7; i++) {
        const tx = 60 + i * 165 + Math.sin(i * 7) * 25;
        this.tree(ctx, tx, groundY - 4, 0.7 + (i % 3) * 0.18);
      }
    } else if (zone.decor === 'mountains') {
      ctx.fillStyle = '#6a7d94';
      this.mountain(ctx, 200, groundY, 380, 190);
      this.mountain(ctx, 560, groundY, 460, 240);
      this.mountain(ctx, 980, groundY, 340, 160);
      ctx.fillStyle = '#e8eef4';
      this.mountain(ctx, 560, groundY, 460, 240, 0.72);
      this.tree(ctx, 150, groundY - 4, 0.8);
      this.tree(ctx, 1120, groundY - 4, 0.9);
    } else if (zone.decor === 'sea') {
      // île lointaine
      ctx.fillStyle = '#5d8a62';
      this.hill(ctx, 900, groundY, 420, 46, 0.1);
      this.tree(ctx, 1010, groundY - 6, 0.55);
      this.tree(ctx, 1070, groundY - 6, 0.5);
    } else if (zone.decor === 'abyss') {
      ctx.fillStyle = '#232b42';
      this.hill(ctx, 0, groundY, 1300, 120, 0);
      ctx.fillStyle = '#171d30';
      this.hill(ctx, 300, groundY, 1200, 160, 0.3);
      // stalagmites
      ctx.fillStyle = '#0d1220';
      for (let i = 0; i < 6; i++) {
        const mx = 150 + i * 210;
        ctx.beginPath();
        ctx.moveTo(mx - 30, groundY);
        ctx.lineTo(mx, groundY - 60 - (i % 3) * 40);
        ctx.lineTo(mx + 30, groundY);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  },

  hill(ctx, x, y, w, h, off) {
    ctx.beginPath();
    ctx.moveTo(x - 100, y);
    ctx.quadraticCurveTo(x + w * 0.5 + off * 100, y - h, x + w + 100, y);
    ctx.closePath();
    ctx.fill();
  },

  mountain(ctx, cx, baseY, w, h, snowOnly) {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, baseY);
    ctx.lineTo(cx, baseY - h);
    ctx.lineTo(cx + w / 2, baseY);
    ctx.closePath();
    ctx.fill();
    if (snowOnly) {
      ctx.save();
      ctx.fillStyle = '#eef3f8';
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.1, baseY - h * snowOnly);
      ctx.lineTo(cx, baseY - h);
      ctx.lineTo(cx + w * 0.1, baseY - h * snowOnly);
      ctx.quadraticCurveTo(cx, baseY - h * snowOnly + 22, cx - w * 0.1, baseY - h * snowOnly);
      ctx.fill();
      ctx.restore();
    }
  },

  tree(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(-5, -34, 10, 36);
    ctx.fillStyle = '#3e7a3a';
    ctx.beginPath();
    ctx.arc(0, -48, 24, 0, Math.PI * 2);
    ctx.arc(-16, -36, 16, 0, Math.PI * 2);
    ctx.arc(16, -36, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(-6, -52, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  drawWaterBody(ctx, zone, game) {
    const g = ctx.createLinearGradient(0, WATER_TOP, 0, WATER_BOT);
    g.addColorStop(0, zone.water[0]);
    g.addColorStop(1, zone.water[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, WATER_TOP, this.W, WATER_BOT - WATER_TOP);

    // rayons de lumière
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const rx = 200 + i * 220 + Math.sin(this.time * 0.3 + i) * 30;
      ctx.beginPath();
      ctx.moveTo(rx, WATER_TOP);
      ctx.lineTo(rx + 70, WATER_TOP);
      ctx.lineTo(rx + 150, WATER_BOT);
      ctx.lineTo(rx + 40, WATER_BOT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // dégradé de profondeur (bandes subtiles)
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = '#001018';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(0, WATER_TOP + (i + 1) * (WATER_BOT - WATER_TOP) / 5, this.W, (WATER_BOT - WATER_TOP) / 5);
    }
    ctx.restore();
  },

  drawSurface(ctx, zone, game) {
    // vagues animées
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= this.W; x += 8) {
      const y = WATER_TOP + Math.sin(x * 0.02 + this.time * 2.2) * 3 + Math.sin(x * 0.05 - this.time * 1.3) * 2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 6;
    ctx.stroke();
    // reflets
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const sx = 180 + i * 190 + Math.sin(this.time + i * 2) * 24;
      const sy = WATER_TOP + 12 + i * 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 22, sy + 3, sx + 44, sy);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawDock(ctx, zone, game) {
    const y = WATER_TOP + 6;
    // pilotis + ponton
    ctx.save();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(0, y - 26, 300, 22);
    ctx.fillStyle = '#a06c3f';
    ctx.fillRect(0, y - 26, 300, 6);
    ctx.fillStyle = '#6e4526';
    for (let i = 0; i < 12; i++) ctx.fillRect(i * 26, y - 26, 2, 22);
    for (const px of [40, 130, 230]) {
      ctx.fillStyle = '#5d3a1e';
      ctx.fillRect(px, y - 4, 14, 80);
    }
    // seau + herbe
    ctx.fillStyle = '#b8523c';
    ctx.fillRect(262, y - 52, 30, 26);
    ctx.fillStyle = '#8a3c2c';
    ctx.fillRect(262, y - 52, 30, 5);
    ctx.restore();
  },

  /* ---------- Le pêcheur (inspiré du personnage low-poly) ---------- */
  drawFisherman(ctx, game) {
    const t = this.time;
    const baseX = 190, baseY = WATER_TOP - 42;
    const casting = game.phase === 'charging' || game.phase === 'casting';
    const reeling = game.phase === 'reeling';
    const lean = casting ? Math.sin(t * 10) * 0.03 : (reeling ? Math.sin(t * 14) * 0.05 : Math.sin(t * 1.6) * 0.02);
    const bob = reeling ? Math.abs(Math.sin(t * 14)) * 2 : 0;

    ctx.save();
    ctx.translate(baseX, baseY - bob);
    ctx.rotate(lean);

    // ombre
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(4, 22, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // jambes / pantalon bleu nuit
    ctx.fillStyle = '#2c3550';
    ctx.fillRect(-16, -16, 14, 38);
    ctx.fillRect(2, -16, 14, 38);
    // bottes
    ctx.fillStyle = '#3a2a20';
    ctx.fillRect(-18, 16, 18, 8);
    ctx.fillRect(0, 16, 18, 8);

    // torse : veste bleu-bleu nuit (comme la référence)
    ctx.fillStyle = '#3d4a7a';
    ctx.beginPath();
    ctx.roundRect(-20, -66, 40, 54, 10);
    ctx.fill();
    // bretelles sombres
    ctx.fillStyle = '#232c49';
    ctx.fillRect(-14, -64, 7, 50);
    ctx.fillRect(7, -64, 7, 50);
    // fermeture
    ctx.strokeStyle = '#232c49';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -60); ctx.lineTo(0, -14); ctx.stroke();

    // bras
    const armAng = reeling ? -0.6 + Math.sin(t * 14) * 0.25 : (casting ? -1.1 : -0.35);
    ctx.save();
    ctx.translate(-6, -58);
    ctx.rotate(armAng);
    ctx.fillStyle = '#3d4a7a';
    ctx.roundRect(-6, 0, 12, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#d9a878';
    ctx.beginPath();
    ctx.arc(0, 36, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(8, -56);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#3d4a7a';
    ctx.roundRect(-6, 0, 12, 32, 6);
    ctx.fill();
    ctx.fillStyle = '#d9a878';
    ctx.beginPath();
    ctx.arc(0, 34, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // tête : crâne ovale, peau beige, yeux énormes
    ctx.save();
    ctx.translate(0, -92);
    // cou
    ctx.fillStyle = '#cf9a68';
    ctx.fillRect(-6, 18, 12, 10);
    ctx.fillStyle = '#d9a878';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // oreilles
    ctx.beginPath();
    ctx.ellipse(-19, 2, 5, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(19, 2, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // yeux : grands ovales blancs, petits pupils noirs (signature low-poly)
    const lookX = game.phase === 'fishing' || game.phase === 'nibble' ? 5 : 3;
    const lookY = game.phase === 'reeling' ? 2 : -1;
    for (const ex of [-8, 9]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -4, 8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(ex + lookX, -3 + lookY, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // sourcils fins
    ctx.strokeStyle = '#b9855a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -16); ctx.lineTo(-3, -17);
    ctx.moveTo(3, -17); ctx.lineTo(15, -16);
    ctx.stroke();
    // bouche : petit trait (ou "o" quand ça mord)
    ctx.strokeStyle = '#8a5c3a';
    ctx.lineWidth = 2.4;
    if (game.phase === 'reeling' || game.phase === 'bite') {
      ctx.beginPath();
      ctx.arc(0, 9, 4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.quadraticCurveTo(0, 13, 6, 10);
      ctx.stroke();
    }
    ctx.restore();

    // canne à pêche
    ctx.save();
    ctx.translate(10, -50);
    const rodAng = casting ? -0.9 : (reeling ? -0.35 + Math.sin(t * 14) * 0.06 : -0.5);
    ctx.rotate(rodAng);
    ctx.strokeStyle = '#7c5230';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(30, -14, 62, -30);
    ctx.stroke();
    ctx.strokeStyle = '#9a6b3f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(30, -14, 62, -30);
    ctx.stroke();
    // moulinet
    ctx.fillStyle = '#4a5568';
    ctx.beginPath();
    ctx.arc(12, 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();
  },

  // position du bout de canne, recalculée comme dans drawFisherman
  computeRodTip(game) {
    const t = this.time;
    const reeling = game.phase === 'reeling';
    const casting = game.phase === 'charging' || game.phase === 'casting';
    const rodAng = casting ? -0.9 : (reeling ? -0.35 + Math.sin(t * 14) * 0.06 : -0.5);
    const bx = 190, by = WATER_TOP - 42;
    const lx = 62, ly = -30;
    const x = bx + 10 + lx * Math.cos(rodAng) - ly * Math.sin(rodAng);
    const y = by - 50 + lx * Math.sin(rodAng) + ly * Math.cos(rodAng);
    return { x, y };
  },

  /* ---------- Ligne, flotteur, hameçon ---------- */
  drawLineAndHook(ctx, game) {
    const tip = game.rodTip || Render.computeRodTip(game);
    if (game.phase === 'charging') {
      // rien : la ligne reste courte
      this.drawShortLine(ctx, tip, game);
      return;
    }
    if (!game.hook.active && game.phase !== 'casting') {
      this.drawShortLine(ctx, tip, game);
      return;
    }
    const hook = game.hook;
    ctx.strokeStyle = 'rgba(245,245,245,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (game.phase === 'casting') {
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + hook.x) / 2, Math.min(tip.y, hook.y) - 60, hook.x, hook.y);
      ctx.stroke();
      this.drawBobber(ctx, hook.x, hook.y);
      return;
    }
    // ligne tendue avec légère courbure
    const sag = hook.inWater ? 10 : 26;
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + hook.x) / 2, (tip.y + hook.y) / 2 + sag, hook.x, hook.y);
    ctx.stroke();
    if (hook.inWater) {
      // flotteur rouge/blanc à la surface, fil vers l'hameçon
      const bY = WATER_TOP + Math.sin(this.time * 2.2 + hook.x) * 2 + game.bobberDip;
      ctx.beginPath();
      ctx.moveTo(hook.x, hook.y);
      ctx.lineTo(hook.x, bY);
      ctx.stroke();
      this.drawBobber(ctx, hook.x, bY);
      // hameçon + appât
      ctx.strokeStyle = '#d8d8d8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hook.x, hook.y + 6, 5, -0.4, Math.PI * 1.25);
      ctx.stroke();
      this.drawBait(ctx, hook.x, hook.y, game);
      // halo d'attraction selon appât
      if (game.baitTier() >= 3) {
        ctx.save();
        ctx.globalAlpha = 0.12 + Math.sin(this.time * 3) * 0.04;
        ctx.fillStyle = game.baitTier() >= 5 ? '#ffd54f' : '#b3e5fc';
        ctx.beginPath();
        ctx.arc(hook.x, hook.y, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else {
      this.drawBobber(ctx, hook.x, hook.y);
    }
  },

  drawShortLine(ctx, tip, game) {
    ctx.strokeStyle = 'rgba(245,245,245,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(tip.x + 6, tip.y + 26);
    ctx.stroke();
    this.drawBobber(ctx, tip.x + 6, tip.y + 30);
  },

  drawBobber(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(0, -3, 6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fafafa';
    ctx.beginPath();
    ctx.arc(0, -3, 6, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(-1.5, 3, 3, 5);
    ctx.restore();
  },

  drawBait(ctx, x, y, game) {
    const tier = game.baitTier();
    ctx.save();
    ctx.translate(x, y + 12);
    if (tier === 1) { // ver
      ctx.strokeStyle = '#d17a9a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, 4, 2, 9);
      ctx.stroke();
    } else if (tier === 2) { // asticots
      ctx.fillStyle = '#f5e9b8';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse((i - 1) * 5, Math.sin(this.time * 4 + i) * 2, 3.4, 2.2, 0.4 * i, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tier === 3) { // crevette
      ctx.strokeStyle = '#f4837d';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 3, 5, Math.PI * 0.4, Math.PI * 1.6);
      ctx.stroke();
    } else if (tier === 4) { // leurre argenté
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.ellipse(0, 2, 6, 3.4, Math.sin(this.time * 5) * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef5350';
      ctx.fillRect(-1.5, -1.5, 3, 3);
    } else { // appât doré
      ctx.save();
      ctx.rotate(this.time * 2);
      ctx.fillStyle = '#ffd54f';
      ctx.shadowColor = '#ffd54f';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const px = Math.cos(a) * 5, py = Math.sin(a) * 5;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },

  /* ---------- Poissons ---------- */
  drawFishes(ctx, game) {
    for (const f of game.fishes) {
      if (f.x > -160 && f.x < this.W + 160) this.drawFish(ctx, f);
    }
  },

  drawFish(ctx, f, opts = {}) {
    const sp = f.sp;
    const s = f.size / 44;             // échelle normale = 44 px
    const wag = Math.sin(f.wiggle * 2.4) * 0.35;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.dir * s * (f.flip >= 0 ? 1 : 1), s);
    ctx.globalAlpha = f.alpha !== undefined ? f.alpha : 1;
    // silhouette (catalogue) ou normal
    const silhouette = opts.silhouette;
    if (sp.glow && !silhouette) {
      ctx.save();
      ctx.globalAlpha *= 0.4 + Math.sin(this.time * 4) * 0.15;
      ctx.fillStyle = sp.glow;
      ctx.shadowColor = sp.glow;
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(0, 0, f.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const bodyC = silhouette ? '#22303c' : sp.body;
    const bellyC = silhouette ? '#1a242e' : sp.belly;
    const finC = silhouette ? '#182129' : sp.fin;

    const L = f.size / s; // longueur en unités locales (constante)
    const H = L * 0.42;

    const shape = sp.shape;
    ctx.save();
    if (shape === 'junk') { this.drawJunk(ctx, f, silhouette); ctx.restore(); ctx.restore(); return; }

    // queue animée
    ctx.save();
    ctx.translate(-L * 0.42, 0);
    ctx.rotate(wag);
    ctx.fillStyle = finC;
    ctx.beginPath();
    if (shape === 'eel') {
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-L * 0.12, -H * 0.3, -L * 0.16, wag * 10);
      ctx.quadraticCurveTo(-L * 0.12, H * 0.3, 0, 0);
    } else {
      ctx.moveTo(0, 0);
      ctx.lineTo(-L * 0.2, -H * 0.45);
      ctx.quadraticCurveTo(-L * 0.12, 0, -L * 0.2, H * 0.45);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();

    // corps
    ctx.beginPath();
    if (shape === 'long' || shape === 'eel') {
      ctx.ellipse(0, 0, L * 0.45, H * 0.52, 0, 0, Math.PI * 2);
    } else if (shape === 'round') {
      ctx.ellipse(0, 0, L * 0.42, H * 0.72, 0, 0, Math.PI * 2);
    } else if (shape === 'flat') {
      ctx.ellipse(0, 0, L * 0.46, H * 0.85, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, 0, L * 0.44, H * 0.6, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = bodyC;
    ctx.fill();

    // ventre
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, H * 0.22, L * 0.36, H * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = bellyC;
    ctx.globalAlpha *= 0.9;
    ctx.fill();
    ctx.restore();

    if (!silhouette) {
      // motifs
      ctx.save();
      ctx.beginPath();
      if (shape === 'long' || shape === 'eel') ctx.ellipse(0, 0, L * 0.45, H * 0.52, 0, 0, Math.PI * 2);
      else if (shape === 'round') ctx.ellipse(0, 0, L * 0.42, H * 0.72, 0, 0, Math.PI * 2);
      else if (shape === 'flat') ctx.ellipse(0, 0, L * 0.46, H * 0.85, 0, 0, Math.PI * 2);
      else ctx.ellipse(0, 0, L * 0.44, H * 0.6, 0, 0, Math.PI * 2);
      ctx.clip();
      if (sp.pattern === 'stripes') {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let i = -2; i <= 2; i++) {
          ctx.save();
          ctx.translate(i * L * 0.13, 0);
          ctx.rotate(0.1);
          ctx.fillRect(-4, -H, 8, H * 2);
          ctx.restore();
        }
      } else if (sp.pattern === 'spots') {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        for (let i = 0; i < 7; i++) {
          const px = (Math.sin(i * 12.9898) * 43758.5453 % 1) * L * 0.7 - L * 0.35;
          const py = (Math.sin(i * 78.233) * 12345.6789 % 1) * H - H * 0.5;
          ctx.beginPath();
          ctx.arc(Math.abs(px), py, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (sp.pattern === 'koi') {
        ctx.fillStyle = sp.fin;
        ctx.beginPath();
        ctx.ellipse(-L * 0.15, -H * 0.2, L * 0.14, H * 0.3, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(L * 0.14, H * 0.1, L * 0.11, H * 0.26, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (sp.pattern === 'scales') {
        ctx.strokeStyle = 'rgba(0,0,0,0.14)';
        ctx.lineWidth = 1.5;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(i * L * 0.14, 0, H * 0.3, -1.1, 1.1);
          ctx.stroke();
        }
      }
      ctx.restore();

      // nageoire dorsale
      ctx.fillStyle = finC;
      ctx.beginPath();
      ctx.moveTo(-L * 0.12, -H * 0.5);
      ctx.quadraticCurveTo(0, -H * 0.95, L * 0.14, -H * 0.45);
      ctx.closePath();
      ctx.fill();
      // nageoire pectorale
      ctx.save();
      ctx.translate(L * 0.05, H * 0.15);
      ctx.rotate(Math.sin(f.wiggle * 2.4 + 1) * 0.2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-L * 0.1, H * 0.3);
      ctx.lineTo(L * 0.05, H * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // œil
    ctx.fillStyle = silhouette ? '#0e151b' : '#ffffff';
    ctx.beginPath();
    ctx.arc(L * 0.28, -H * 0.12, silhouette ? 3 : Math.max(3, L * 0.05), 0, Math.PI * 2);
    ctx.fill();
    if (!silhouette) {
      ctx.fillStyle = '#141414';
      ctx.beginPath();
      ctx.arc(L * 0.30, -H * 0.12, Math.max(1.5, L * 0.024), 0, Math.PI * 2);
      ctx.fill();
    }
    // bouche
    if (!silhouette) {
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(L * 0.42, H * 0.05);
      ctx.lineTo(L * 0.36, H * 0.1);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawJunk(ctx, f, silhouette) {
    const L = 44;
    ctx.fillStyle = silhouette ? '#22303c' : null;
    if (f.sp.junk === 'boot') {
      ctx.fillStyle = silhouette ? '#22303c' : '#5d4a3a';
      ctx.fillRect(-L * 0.3, -L * 0.4, L * 0.34, L * 0.62);
      ctx.fillRect(-L * 0.3, L * 0.1, L * 0.58, L * 0.26);
      if (!silhouette) {
        ctx.fillStyle = '#463830';
        ctx.fillRect(-L * 0.3, -L * 0.4, L * 0.34, L * 0.1);
      }
    } else if (f.sp.junk === 'tire') {
      ctx.fillStyle = silhouette ? '#22303c' : '#2f3438';
      ctx.beginPath();
      ctx.arc(0, 0, L * 0.4, 0, Math.PI * 2);
      ctx.fill();
      if (!silhouette) {
        ctx.fillStyle = '#171b1e';
        ctx.beginPath();
        ctx.arc(0, 0, L * 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = silhouette ? '#22303c' : '#9ecfa8';
      ctx.fillRect(-L * 0.08, -L * 0.42, L * 0.16, L * 0.72);
      ctx.fillRect(-L * 0.05, -L * 0.56, L * 0.1, L * 0.16);
      if (!silhouette) {
        ctx.fillStyle = '#e8e4c9';
        ctx.fillRect(-L * 0.06, -L * 0.16, L * 0.12, L * 0.16);
      }
    }
  },

  /* ---------- Effets ---------- */
  drawBubbles(ctx, game) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    for (const b of game.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawRipples(ctx, game) {
    ctx.save();
    for (const r of game.ripples) {
      ctx.globalAlpha = (r.life / r.maxLife) * 0.7;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawParticles(ctx, game, underwater) {
    if (!game.state.settings.particles) return;
    ctx.save();
    for (const p of game.particles) {
      const isWater = p.y > WATER_TOP;
      if (isWater !== underwater) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  /* ---------- Poisson pour la popup de capture ---------- */
  drawFishToCanvas(canvas, species) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fake = {
      sp: species,
      x: canvas.width / 2, y: canvas.height / 2,
      size: Math.min(96, species.size * 1.5),
      dir: 1, flip: 1, wiggle: 0, alpha: 1
    };
    const prevTime = this.time;
    this.time = 0;
    this.drawFish(ctx, fake);
    this.time = prevTime;
  },

  drawSilhouetteToCanvas(canvas, species) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fake = {
      sp: species,
      x: canvas.width / 2, y: canvas.height / 2,
      size: Math.min(56, species.size * 0.8),
      dir: 1, flip: 1, wiggle: 0, alpha: 1
    };
    this.drawFish(ctx, fake, { silhouette: true });
  }
};

// roundRect polyfill (compatibilité navigateurs plus anciens)
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.lineTo(x + w - r, y);
    this.quadraticCurveTo(x + w, y, x + w, y + r);
    this.lineTo(x + w, y + h - r);
    this.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    this.lineTo(x + r, y + h);
    this.quadraticCurveTo(x, y + h, x, y + h - r);
    this.lineTo(x, y + r);
    this.quadraticCurveTo(x, y, x + r, y);
    return this;
  };
}

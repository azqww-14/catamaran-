'use strict';
/* =========================================================
   UI — HUD, menus, boutique, inventaire, catalogue, popups
   ========================================================= */
const UI = {
  els: {},

  init() {
    const ids = ['hud', 'hud-money', 'hud-level-label', 'xp-fill', 'hud-zone', 'hud-bait-icon',
      'hud-bait-name', 'hud-bait-count', 'hint-text', 'depth-meter', 'depth-hook', 'cast-bar',
      'cast-fill', 'reel-ui', 'reel-progress', 'reel-tension', 'reel-fish-silhouette', 'reel-state',
      'bite-alert', 'toast-stack', 'main-menu', 'btn-play', 'btn-continue', 'btn-menu-settings',
      'menu-save-info', 'modal-overlay', 'modal-title', 'modal-close', 'modal-tabs', 'modal-body',
      'modal-foot', 'catch-popup', 'catch-fish-canvas', 'catch-name', 'catch-stats', 'catch-rarity',
      'catch-ok', 'btn-shop', 'btn-inventory', 'btn-catalog', 'btn-settings', 'btn-menu',
      'game-title'];
    ids.forEach(id => { this.els[id] = document.getElementById(id); });

    this.els['btn-play'].addEventListener('click', () => { AudioSys.resume(); AudioSys.uiClick(); game.startPlay(false); });
    this.els['btn-continue'].addEventListener('click', () => { AudioSys.resume(); AudioSys.uiClick(); game.startPlay(true); });
    this.els['btn-menu-settings'].addEventListener('click', () => { AudioSys.uiClick(); this.openSettings(); });
    this.els['btn-shop'].addEventListener('click', () => { AudioSys.uiClick(); this.openShop(); });
    this.els['btn-inventory'].addEventListener('click', () => { AudioSys.uiClick(); this.openInventory(); });
    this.els['btn-catalog'].addEventListener('click', () => { AudioSys.uiClick(); this.openCatalog(); });
    this.els['btn-settings'].addEventListener('click', () => { AudioSys.uiClick(); this.openSettings(); });
    this.els['btn-menu'].addEventListener('click', () => { AudioSys.uiClick(); game.backToMenu(); });
    this.els['modal-close'].addEventListener('click', () => this.closeModal());
    this.els['modal-overlay'].addEventListener('click', (e) => {
      if (e.target === this.els['modal-overlay']) this.closeModal();
    });
    this.els['catch-ok'].addEventListener('click', () => this.hideCatchPopup());
  },

  /* ---------- HUD ---------- */
  refreshHUD() {
    const s = game.state;
    this.els['hud-money'].textContent = this.fmt(s.money);
    this.els['hud-level-label'].textContent = 'Niv. ' + s.level;
    const prev = s.level > 1 ? DATA.xpForLevel(s.level - 1) : 0;
    const next = DATA.xpForLevel(s.level);
    const pct = Math.max(0, Math.min(100, ((s.xp - prev) / (next - prev)) * 100));
    this.els['xp-fill'].style.width = pct + '%';
    this.els['hud-zone'].textContent = game.zone.name;
    const bait = DATA.BAITS.find(b => b.id === s.activeBait);
    this.els['hud-bait-name'].textContent = bait.name;
    this.els['hud-bait-count'].textContent = bait.id === 'ver' ? '∞' : '×' + (s.baits[bait.id] || 0);
    this.els['hud-bait-icon'].style.background = this.baitColor(bait.id);
  },

  baitColor(id) {
    return { ver: '#d17a9a', asticot: '#f5e9b8', crevette: '#f4837d', leurre: '#cfd8dc', dore: '#ffd54f' }[id] || '#fff';
  },

  fmt(n) { return Math.floor(n).toLocaleString('fr-FR'); },

  showHUD(show) {
    this.els['hud'].classList.toggle('hidden', !show);
  },

  hint(txt) { this.els['hint-text'].textContent = txt; },

  toast(msg, color = '#fff') {
    const t = document.createElement('div');
    t.className = 'toast';
    t.style.borderColor = color;
    t.innerHTML = msg;
    this.els['toast-stack'].appendChild(t);
    setTimeout(() => t.classList.add('show'), 20);
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 400);
    }, 2600);
  },

  /* ---------- Barre de lancer / profondeur ---------- */
  showCastBar(show) { this.els['cast-bar'].classList.toggle('hidden', !show); },
  setCastPower(p) { this.els['cast-fill'].style.height = (p * 100) + '%'; },

  showDepth(show) { this.els['depth-meter'].classList.toggle('hidden', !show); },
  setDepth(f) { this.els['depth-hook'].style.top = (f * 100) + '%'; },

  /* ---------- Morsure ---------- */
  showBiteAlert(show) { this.els['bite-alert'].classList.toggle('hidden', !show); },

  /* ---------- Mini-jeu ---------- */
  showReelUI(fish) {
    this.els['reel-ui'].classList.remove('hidden');
    const sil = document.createElement('canvas');
    sil.width = 220; sil.height = 110;
    Render.drawSilhouetteToCanvas(sil, fish.sp);
    this.els['reel-fish-silhouette'].innerHTML = '';
    this.els['reel-fish-silhouette'].appendChild(sil);
  },

  hideReelUI() { this.els['reel-ui'].classList.add('hidden'); },

  updateReelUI(mg) {
    this.els['reel-progress'].style.width = Math.min(100, mg.progress) + '%';
    const tp = Math.min(100, mg.tension * 100);
    this.els['reel-tension'].style.width = tp + '%';
    this.els['reel-tension'].style.background = tp > 78 ? '#ff3b30' : (tp > 55 ? '#ffb300' : '#7ed957');
    this.els['reel-ui'].classList.toggle('danger', tp > 78);
    this.els['reel-ui'].classList.toggle('pulling', mg.pulling);
    this.els['reel-state'].textContent = mg.pulling ? 'ÇA TIRE ! RELÂCHE !' : 'REMONTE !';
    this.els['reel-state'].style.color = mg.pulling ? '#ff6b6b' : '#7ed957';
  },

  /* ---------- Popup de capture ---------- */
  showCatchPopup(entry, isNew, perfect) {
    const sp = DATA.getFish(entry.id);
    Render.drawFishToCanvas(this.els['catch-fish-canvas'], sp);
    this.els['catch-name'].textContent = sp.name + (isNew ? '  ✦ NOUVEAU !' : '');
    const r = DATA.RARITY[sp.rarity] || { name: 'Commun', color: '#9fb4c4' };
    this.els['catch-rarity'].textContent = r.name;
    this.els['catch-rarity'].style.color = r.color;
    this.els['catch-stats'].innerHTML =
      `<span>💰 ${this.fmt(entry.value)} €</span>` +
      `<span>⭐ ${entry.xp} XP</span>` +
      `<span>📏 ${entry.size} cm</span>` +
      (perfect ? `<span class="perfect">✨ Capture parfaite !</span>` : '');
    this.els['catch-popup'].classList.remove('hidden');
  },

  hideCatchPopup() {
    this.els['catch-popup'].classList.add('hidden');
    AudioSys.uiClick();
    game.onCatchPopupClosed();
  },

  /* ---------- Modales ---------- */
  closeModal() {
    this.els['modal-overlay'].classList.add('hidden');
    this.els['modal-foot'].innerHTML = '';
  },

  openModal(title, tabs, activeTab, renderFn) {
    this.els['modal-title'].textContent = title;
    const tabsEl = this.els['modal-tabs'];
    tabsEl.innerHTML = '';
    if (tabs && tabs.length > 1) {
      tabs.forEach(t => {
        const b = document.createElement('button');
        b.className = 'tab-btn' + (t.id === activeTab ? ' active' : '');
        b.textContent = t.label;
        b.addEventListener('click', () => { AudioSys.uiClick(); renderFn(t.id); });
        tabsEl.appendChild(b);
      });
    }
    this.els['modal-overlay'].classList.remove('hidden');
    renderFn(activeTab);
  },

  /* ---------- Boutique ---------- */
  openShop(tab) {
    tab = tab || 'rods';
    const tabs = [
      { id: 'rods', label: '🎣 Cannes' },
      { id: 'reels', label: '🌀 Moulinets' },
      { id: 'lines', label: '🧵 Lignes' },
      { id: 'baits', label: '🪱 Appâts' },
      { id: 'zones', label: '🗺️ Zones' }
    ];
    this.openModal('Boutique', tabs, tab, (t) => this.renderShopTab(t));
  },

  renderShopTab(tab) {
    const s = game.state;
    const body = this.els['modal-body'];
    body.innerHTML = '';

    const gearGroups = { rods: DATA.RODS, reels: DATA.REELS, lines: DATA.LINES };
    if (gearGroups[tab]) {
      const owned = { rods: s.ownedRods, reels: s.ownedReels, lines: s.ownedLines }[tab];
      const equipped = { rods: s.rod, reels: s.reel, lines: s.line }[tab];
      gearGroups[tab].forEach(item => {
        const isOwned = owned.includes(item.id);
        const isEquipped = equipped === item.id;
        const card = document.createElement('div');
        card.className = 'shop-card' + (isEquipped ? ' equipped' : '');
        card.innerHTML = `
          <div class="shop-info">
            <div class="shop-name">${item.name}</div>
            <div class="shop-desc">${item.desc}</div>
            <div class="shop-stat">${this.gearStatText(tab, item)}</div>
          </div>
          <div class="shop-action"></div>`;
        const action = card.querySelector('.shop-action');
        if (isEquipped) {
          action.innerHTML = '<span class="owned-tag">Équipé</span>';
        } else if (isOwned) {
          const b = document.createElement('button');
          b.className = 'btn buy';
          b.textContent = 'Équiper';
          b.addEventListener('click', () => { game.equipGear(tab, item.id); AudioSys.buy(); this.renderShopTab(tab); });
          action.appendChild(b);
        } else {
          const b = document.createElement('button');
          b.className = 'btn buy' + (s.money < item.price ? ' disabled' : '');
          b.textContent = this.fmt(item.price) + ' €';
          b.addEventListener('click', () => {
            if (game.buyGear(tab, item.id)) { AudioSys.buy(); this.renderShopTab(tab); }
            else { AudioSys.deny(); this.toast("Pas assez d'argent !", '#ff6b6b'); }
          });
          action.appendChild(b);
        }
        body.appendChild(card);
      });
    }

    if (tab === 'baits') {
      DATA.BAITS.forEach(b => {
        const owned = s.baits[b.id] || 0;
        const isActive = s.activeBait === b.id;
        const infinite = b.id === 'ver';
        const card = document.createElement('div');
        card.className = 'shop-card' + (isActive ? ' equipped' : '');
        card.innerHTML = `
          <div class="bait-swatch" style="background:${this.baitColor(b.id)}"></div>
          <div class="shop-info">
            <div class="shop-name">${b.name} <span class="bait-count">×${infinite ? '∞' : owned}</span></div>
            <div class="shop-desc">${b.desc}</div>
            <div class="shop-stat">Attire les raretés jusqu'à : ${this.tierName(b.tier)}</div>
          </div>
          <div class="shop-action"></div>`;
        const action = card.querySelector('.shop-action');
        if (isActive) {
          action.innerHTML = '<span class="owned-tag">Sélectionné</span>';
        } else {
          const use = document.createElement('button');
          use.className = 'btn buy' + (b.id !== 'ver' && owned <= 0 ? ' disabled' : '');
          use.textContent = 'Utiliser';
          use.addEventListener('click', () => {
            if (b.id !== 'ver' && owned <= 0) { AudioSys.deny(); return; }
            game.state.activeBait = b.id;
            game.save(); AudioSys.buy(); this.refreshHUD(); this.renderShopTab('baits');
          });
          action.appendChild(use);
          if (!infinite) {
            const buy = document.createElement('button');
            buy.className = 'btn buy small' + (s.money < b.price ? ' disabled' : '');
            buy.textContent = `Acheter ×${b.pack} — ${this.fmt(b.price)} €`;
            buy.addEventListener('click', () => {
              if (game.buyBait(b.id)) { AudioSys.buy(); this.renderShopTab('baits'); }
              else { AudioSys.deny(); this.toast("Pas assez d'argent !", '#ff6b6b'); }
            });
            action.appendChild(buy);
          }
        }
        body.appendChild(card);
      });
    }

    if (tab === 'zones') {
      DATA.ZONES.forEach(z => {
        const unlocked = s.unlockedZones.includes(z.id);
        const current = game.zoneId === z.id;
        const canBuy = !unlocked && s.money >= z.price && s.level >= z.reqLevel;
        const card = document.createElement('div');
        card.className = 'shop-card zone-card' + (current ? ' equipped' : '');
        card.innerHTML = `
          <div class="zone-swatch" style="background:linear-gradient(${z.sky[0]}, ${z.water[0]})"></div>
          <div class="shop-info">
            <div class="shop-name">${z.name}</div>
            <div class="shop-desc">${z.desc}</div>
            <div class="shop-stat">${unlocked ? 'Débloquée' : `Niveau ${z.reqLevel} requis`}</div>
          </div>
          <div class="shop-action"></div>`;
        const action = card.querySelector('.shop-action');
        if (current) {
          action.innerHTML = '<span class="owned-tag">Ici</span>';
        } else if (unlocked) {
          const b = document.createElement('button');
          b.className = 'btn buy';
          b.textContent = 'Aller';
          b.addEventListener('click', () => {
            game.travelTo(z.id);
            this.renderShopTab('zones');
          });
          action.appendChild(b);
        } else {
          const b = document.createElement('button');
          b.className = 'btn buy' + (canBuy ? '' : ' disabled');
          b.textContent = this.fmt(z.price) + ' €';
          b.title = s.level < z.reqLevel ? `Niveau ${z.reqLevel} requis` : '';
          b.addEventListener('click', () => {
            if (game.unlockZone(z.id)) { AudioSys.buy(); this.renderShopTab('zones'); }
            else {
              AudioSys.deny();
              this.toast(s.level < z.reqLevel ? `Niveau ${z.reqLevel} requis !` : "Pas assez d'argent !", '#ff6b6b');
            }
          });
          action.appendChild(b);
        }
        body.appendChild(card);
      });
    }
  },

  gearStatText(tab, item) {
    if (tab === 'rods') return `Lancer : ${Math.round(item.castMax * 100)}% · Morsures : ×${item.bite}`;
    if (tab === 'reels') return `Vitesse de remontée : ×${item.reel}`;
    if (tab === 'lines') return `Résistance : ×${item.strength}`;
    return '';
  },

  tierName(t) {
    return ['—', 'Commun', 'Peu commun', 'Rare', 'Épique', 'Légendaire'][t] || '—';
  },

  /* ---------- Inventaire ---------- */
  openInventory() {
    const tabs = [{ id: 'inv', label: '🎒 Prises' }];
    this.openModal('Inventaire', tabs, 'inv', () => this.renderInventory());
  },

  renderInventory() {
    const body = this.els['modal-body'];
    const foot = this.els['modal-foot'];
    body.innerHTML = '';
    foot.innerHTML = '';
    const inv = game.state.inventory;

    if (inv.length === 0) {
      body.innerHTML = '<p class="empty-msg">Votre vivier est vide.<br>Allez pêcher un peu ! 🎣</p>';
      return;
    }

    const total = inv.reduce((a, f) => a + f.value, 0);
    const grid = document.createElement('div');
    grid.className = 'inv-grid';
    inv.forEach((entry, idx) => {
      const sp = DATA.getFish(entry.id);
      const r = DATA.RARITY[sp.rarity] || { name: 'Commun', color: '#9fb4c4' };
      const card = document.createElement('div');
      card.className = 'inv-card';
      card.style.borderColor = r.color;
      const cv = document.createElement('canvas');
      cv.width = 150; cv.height = 74;
      Render.drawFishToCanvas(cv, sp);
      card.appendChild(cv);
      const info = document.createElement('div');
      info.className = 'inv-info';
      info.innerHTML = `<div class="inv-name">${sp.name}</div>
        <div class="inv-meta" style="color:${r.color}">${r.name}</div>
        <div class="inv-meta">${entry.size} cm · ${this.fmt(entry.value)} €</div>`;
      card.appendChild(info);
      const sell = document.createElement('button');
      sell.className = 'btn sell';
      sell.textContent = 'Vendre';
      sell.addEventListener('click', () => {
        game.sellFish(idx);
        AudioSys.sell();
        this.renderInventory();
      });
      card.appendChild(sell);
      grid.appendChild(card);
    });
    body.appendChild(grid);

    const sellAll = document.createElement('button');
    sellAll.className = 'btn sell-all';
    sellAll.textContent = `Tout vendre — ${this.fmt(total)} €`;
    sellAll.addEventListener('click', () => {
      game.sellAll();
      AudioSys.sell();
      this.renderInventory();
    });
    foot.appendChild(sellAll);
  },

  /* ---------- Catalogue ---------- */
  openCatalog() {
    const tabs = [{ id: 'cat', label: '📖 Espèces' }];
    this.openModal('Catalogue des poissons', tabs, 'cat', () => this.renderCatalog());
  },

  renderCatalog() {
    const body = this.els['modal-body'];
    body.innerHTML = '';
    const disc = game.state.discovered;
    let found = 0;
    const total = DATA.FISH.length;

    const zones = DATA.ZONES;
    zones.forEach(z => {
      const list = DATA.FISH.filter(f => f.zones.includes(z.id));
      const h = document.createElement('h3');
      h.className = 'cat-zone-title';
      h.textContent = z.name;
      body.appendChild(h);
      const grid = document.createElement('div');
      grid.className = 'cat-grid';
      list.forEach(sp => {
        const d = disc[sp.id];
        if (d) found++;
        const card = document.createElement('div');
        card.className = 'cat-card' + (d ? '' : ' unknown');
        const r = DATA.RARITY[sp.rarity] || { name: 'Commun', color: '#9fb4c4' };
        const cv = document.createElement('canvas');
        cv.width = 160; cv.height = 84;
        if (d) Render.drawFishToCanvas(cv, sp);
        else Render.drawSilhouetteToCanvas(cv, sp);
        card.appendChild(cv);
        const info = document.createElement('div');
        info.className = 'cat-info';
        info.innerHTML = d
          ? `<div class="cat-name" style="color:${r.color}">${sp.name}</div>
             <div class="cat-meta">${r.name} · ${this.fmt(sp.value)} €</div>
             <div class="cat-meta">Record : ${d.bestSize} cm · ×${d.count}</div>`
          : `<div class="cat-name">???</div>
             <div class="cat-meta">${r.name}</div>
             <div class="cat-meta">Non découvert</div>`;
        card.appendChild(info);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    });

    const junkH = document.createElement('h3');
    junkH.className = 'cat-zone-title';
    junkH.textContent = 'Déchets & trouvailles';
    body.appendChild(junkH);
    const jgrid = document.createElement('div');
    jgrid.className = 'cat-grid';
    DATA.JUNK.forEach(sp => {
      const d = disc[sp.id];
      const card = document.createElement('div');
      card.className = 'cat-card' + (d ? '' : ' unknown');
      const cv = document.createElement('canvas');
      cv.width = 160; cv.height = 84;
      if (d) Render.drawFishToCanvas(cv, sp);
      else Render.drawSilhouetteToCanvas(cv, sp);
      card.appendChild(cv);
      const info = document.createElement('div');
      info.className = 'cat-info';
      info.innerHTML = d
        ? `<div class="cat-name">${sp.name}</div><div class="cat-meta">${this.fmt(sp.value)} € · ×${d.count}</div>`
        : `<div class="cat-name">???</div><div class="cat-meta">Non découvert</div>`;
      card.appendChild(info);
      jgrid.appendChild(card);
    });
    body.appendChild(jgrid);

    const foot = this.els['modal-foot'];
    foot.innerHTML = `<div class="cat-progress">Découvertes : <strong>${found} / ${total}</strong> espèces</div>`;
  },

  /* ---------- Paramètres ---------- */
  openSettings() {
    const tabs = [{ id: 'set', label: '⚙️ Options' }];
    this.openModal('Paramètres', tabs, 'set', () => this.renderSettings());
  },

  renderSettings() {
    const body = this.els['modal-body'];
    const foot = this.els['modal-foot'];
    body.innerHTML = '';
    foot.innerHTML = '';
    const s = game.state.settings;

    const mkToggle = (label, key, desc) => {
      const row = document.createElement('div');
      row.className = 'setting-row';
      row.innerHTML = `<div><div class="shop-name">${label}</div><div class="shop-desc">${desc}</div></div>`;
      const b = document.createElement('button');
      b.className = 'btn toggle' + (s[key] ? ' on' : '');
      b.textContent = s[key] ? 'Activé' : 'Désactivé';
      b.addEventListener('click', () => {
        s[key] = !s[key];
        game.save();
        AudioSys.enabled = s.sound;
        AudioSys.uiClick();
        this.renderSettings();
      });
      row.appendChild(b);
      body.appendChild(row);
    };
    mkToggle('Sons', 'sound', 'Effets sonores et ambiance.');
    mkToggle('Particules', 'particles', 'Éclaboussures et effets visuels.');

    const stats = document.createElement('div');
    stats.className = 'setting-stats';
    const st = game.state.stats;
    stats.innerHTML = `
      <h3>Statistiques</h3>
      <div>🐟 Poissons capturés : <strong>${st.catches}</strong></div>
      <div>💰 Total gagné : <strong>${this.fmt(st.totalEarned)} €</strong></div>
      <div>🏆 Meilleure prise : <strong>${this.fmt(st.bestValue)} €</strong></div>
      <div>💔 Fils cassés : <strong>${st.breaks}</strong></div>`;
    body.appendChild(stats);

    const reset = document.createElement('button');
    reset.className = 'btn danger';
    reset.textContent = 'Réinitialiser la sauvegarde';
    reset.addEventListener('click', () => {
      if (reset.dataset.confirm) {
        SaveSys.reset();
        location.reload();
      } else {
        reset.dataset.confirm = '1';
        reset.textContent = 'Confirmer la réinitialisation ?';
        setTimeout(() => { reset.dataset.confirm = ''; reset.textContent = 'Réinitialiser la sauvegarde'; }, 3000);
      }
    });
    foot.appendChild(reset);
  },

  /* ---------- Menu principal ---------- */
  showMainMenu(hasSave) {
    this.els['main-menu'].classList.remove('hidden');
    this.showHUD(false);
    this.els['btn-play'].style.display = hasSave ? 'none' : '';
    this.els['btn-continue'].style.display = hasSave ? '' : 'none';
    if (hasSave) {
      const s = game.savedPreview;
      this.els['menu-save-info'].textContent =
        `Sauvegarde trouvée — Niveau ${s.level}, ${this.fmt(s.money)} €, ${s.catches} prises`;
    } else {
      this.els['menu-save-info'].textContent = '';
    }
  },

  hideMainMenu() {
    this.els['main-menu'].classList.add('hidden');
  }
};

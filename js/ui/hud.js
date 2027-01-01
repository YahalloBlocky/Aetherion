// Portrait, HP / MP / EXP bars and the minimap.
Aether.hud = {
  init() {
    const $ = id => document.getElementById(id);
    this.mpBar = $('mp-bar'); this.mpText = $('mp-text');
    this.mini = $('minimap');
  },

  // The map background is drawn once per map and reused.
  setMap(map) {
    this.map = map;
    const base = document.createElement('canvas');
    base.width = this.mini.width; base.height = this.mini.height;
    const g = base.getContext('2d'), sx = base.width / map.pixelWidth, sy = base.height / map.pixelHeight;
    g.drawImage(map.mini || map.picture, 0, 0, base.width, base.height);
    for (const o of map.objects) g.drawImage(o.image, o.x * sx, o.y * sy, o.w * sx, o.h * sy);
    this.base = base;
    document.getElementById('map-name').textContent = map.name;
  },

  setCharacter(character) {
    document.getElementById('hud-name').textContent = character.name;
    document.getElementById('hud-level').textContent = 'Lv. ' + character.level;
    const g = document.getElementById('portrait').getContext('2d');
    g.imageSmoothingEnabled = false;
    g.imageSmoothingEnabled = true;
    g.drawImage(Aether.sprites.portrait(character.appearance), 0, 0);
  },

  draw(player, others) {
    if (Aether.progress.data) {
      const n = Aether.progress.potions().reduce((sum, id) => sum + Aether.progress.data.bag[id], 0);
      if (n !== this.lastPotions) { this.lastPotions = n; document.querySelector('#potion-btn b').textContent = n; }
    }
    if (Aether.progress.data) {
      const weapon = Aether.progress.weaponName() + ' · mastery ' + Aether.progress.masteryLevel();
      if (weapon !== this.lastWeapon) { this.lastWeapon = weapon; document.getElementById('weapon-tag').textContent = weapon; }
    }
    const hp = Math.ceil(player.hp);
    if (hp !== this.lastHp || player.maxHp !== this.lastMaxHp) {
      this.lastHp = hp; this.lastMaxHp = player.maxHp;
      document.getElementById('hp-bar').style.width = (hp / player.maxHp * 100) + '%';
      document.getElementById('hp-text').textContent = hp + ' / ' + player.maxHp;
    }
    const P = Aether.progress;
    const stm = Math.round(player.stamina / player.maxStamina * 100);
    if (stm !== this.lastStm) { this.lastStm = stm; document.getElementById('stm-bar').style.width = stm + '%'; }
    if (P.data) {
      const exp = P.level >= P.MAX_LEVEL ? 100 : Math.floor(P.data.exp / P.expNeeded() * 100);
      if (exp !== this.lastExp) {
        this.lastExp = exp;
        document.getElementById('xp-bar').style.width = exp + '%';
        document.getElementById('xp-text').textContent = 'EXP ' + exp + '%';
      }
    }
    const mp = Math.floor(Aether.combat.mp);
    if (mp !== this.lastMp || Aether.combat.MAX_MP !== this.lastMaxMp) {
      this.lastMaxMp = Aether.combat.MAX_MP;
      this.lastMp = mp;
      this.mpBar.style.width = (mp / Aether.combat.MAX_MP * 100) + '%';
      this.mpText.textContent = mp + ' / ' + Aether.combat.MAX_MP;
    }
    const g = this.mini.getContext('2d');
    const sx = this.mini.width / this.map.pixelWidth, sy = this.mini.height / this.map.pixelHeight;
    g.drawImage(this.base, 0, 0);
    const dot = (p, color) => {
      g.fillStyle = '#000'; g.fillRect(p.x * sx - 4, p.y * sy - 4, 8, 8);
      g.fillStyle = color; g.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6);
    };
    for (const e of this.map.exits) dot({ x: e.x + e.w / 2, y: e.y + e.h / 2 }, '#fff');
    for (const n of this.map.npcs) dot(n, Aether.journal.marker(n.id) ? '#ffe14d' : '#6fe08a');
    for (const o of others.values()) if (o.ready) dot(o, '#ff9ad5');
    dot(player, '#4fc3ff');
  }
};

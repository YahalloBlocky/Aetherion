// Monster AI. States: idle, wander, chase, windup, strike, recover, return, dead.
// For now every player has their own monsters (shared ones come in Stage 7).
Aether.monsters = {
  list: [], loot: [],

  init(map) {
    this.map = map;
    this.list = Aether.monsterSpawns.map(([type, x, y]) => {
      const t = Aether.monsterTypes[type];
      const m = { type, t, r: t.r, defense: t.defense, maxHp: t.hp, homeX: x * 16, homeY: y * 16 };
      m.onDeath = () => this.die(m);
      return m;
    });
    this.reset();
  },

  reset() { this.list.forEach(m => this.spawn(m)); this.loot = []; },

  spawn(m) {
    Object.assign(m, { x: m.homeX, y: m.homeY, hp: m.maxHp, hurt: 0, down: 0, state: 'idle', timer: 1,
      angle: 0, attack: null, angry: false, dirX: 0, dirY: 0 });
  },

  die(m) {
    m.state = 'dead';
    m.down = m.t.elite ? 45 : 12; // seconds until it returns
    const P = Aether.progress;
    P.gainExp(m.t.exp); P.addMastery(5);
    Aether.combat.float(m.x, m.y - 20, '+' + m.t.exp + ' EXP', '#9df59d');
    for (const [name, chance, amount] of m.t.drops)
      if (Math.random() < chance)
        this.loot.push({ name, amount, x: m.x + Math.random() * 16 - 8, y: m.y + Math.random() * 10 - 5, life: 40 });
  },

  move(m, dx, dy) {
    const w = m.r - 2, free = (x, y) => !this.map.isBlocked(x - w, y - 5, x + w, y);
    let moved = false;
    if (free(m.x + dx, m.y)) { m.x += dx; moved = true; }
    if (free(m.x, m.y + dy)) { m.y += dy; moved = true; }
    return moved;
  },

  walkTo(m, x, y, speed, dt) {
    const d = Math.hypot(x - m.x, y - m.y) || 1;
    m.angle = Math.atan2(y - m.y, x - m.x);
    this.move(m, (x - m.x) / d * speed * dt, (y - m.y) / d * speed * dt);
    return d;
  },

  update(dt, player) {
    for (const m of this.list) this.think(m, dt, player);
    for (const l of this.loot) {
      l.life -= dt;
      if (player.alive && Math.hypot(l.x - player.x, l.y - player.y) < 11) {
        l.life = 0;
        Aether.progress.add(l.name, l.amount);
        const item = Aether.items[l.name];
        Aether.combat.float(l.x, l.y - 14, '+' + l.amount + ' ' + (item ? item.name : 'Gold'), item ? Aether.RARITY[item.rarity] : '#ffd34d');
      }
    }
    this.loot = this.loot.filter(l => l.life > 0);
  },

  think(m, dt, p) {
    const t = m.t;
    if (m.state === 'dead') { if ((m.down -= dt) <= 0) this.spawn(m); return; }
    m.hurt = Math.max(0, m.hurt - dt);
    m.timer -= dt;
    const distance = Math.hypot(p.x - m.x, p.y - m.y), fromHome = Math.hypot(m.x - m.homeX, m.y - m.homeY);
    if (m.hp < m.maxHp && m.state !== 'return') m.angry = true;

    if (m.state === 'idle' || m.state === 'wander') {
      const notices = t.behavior === 'aggressive' ? distance < t.sight
        : t.behavior === 'territorial' && distance < t.sight && Math.hypot(p.x - m.homeX, p.y - m.homeY) < 110;
      if (p.alive && (notices || m.angry)) { m.state = 'chase'; m.timer = 0.4; return; }
      if (m.timer <= 0) {
        m.state = m.state === 'idle' ? 'wander' : 'idle';
        m.timer = 1 + Math.random() * 2;
        const a = fromHome > 30 ? Math.atan2(m.homeY - m.y, m.homeX - m.x) : Math.random() * 6.28;
        m.dirX = Math.cos(a); m.dirY = Math.sin(a);
      }
      if (m.state === 'wander') this.move(m, m.dirX * t.speed * 0.4 * dt, m.dirY * t.speed * 0.4 * dt);
    } else if (m.state === 'chase') {
      // Retreat home if the player dies or pulls it too far.
      if (!p.alive || fromHome > 170 || distance > 220) { m.state = 'return'; m.angry = false; return; }
      const usable = t.attacks.filter(a => distance < a.range * 0.9 + 6);
      if (usable.length && m.timer <= 0) {
        m.attack = usable[Math.floor(Math.random() * usable.length)];
        m.state = 'windup'; m.timer = m.attack.windup;
        m.angle = Math.atan2(p.y - m.y, p.x - m.x); // locked now, so you can get out of the way
      } else if (distance > 18) this.walkTo(m, p.x, p.y, t.speed, dt);
    } else if (m.state === 'windup') {
      if (m.timer <= 0) this.strike(m, p);
    } else if (m.state === 'strike') { // only charges last longer than an instant
      const a = m.attack;
      const moved = this.move(m, Math.cos(m.angle) * a.speed * dt, Math.sin(m.angle) * a.speed * dt);
      if (!m.hit && Math.hypot(p.x - m.x, p.y - m.y) < a.width / 2 + 5) { m.hit = true; this.hitPlayer(m, p); }
      if (m.timer <= 0 || !moved) { m.state = 'recover'; m.timer = 0.9; }
    } else if (m.state === 'recover') { // your opening to counter
      if (m.timer <= 0) { m.state = 'chase'; m.timer = 0.3; }
    } else if (m.state === 'return') {
      if (this.walkTo(m, m.homeX, m.homeY, t.speed * 1.6, dt) < 4) { m.hp = m.maxHp; m.state = 'idle'; m.timer = 1; }
      else if ((m.stuck = (m.stuck || 0) + dt) > 8) { this.spawn(m); m.stuck = 0; }
    }
    if (m.state !== 'return') m.stuck = 0;
  },

  strike(m, p) {
    const a = m.attack;
    if (a.shape === 'charge') { m.state = 'strike'; m.timer = a.range / a.speed; m.hit = false; return; }
    const dx = p.x - m.x, dy = p.y - m.y, distance = Math.hypot(dx, dy);
    const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - m.angle), Math.cos(Math.atan2(dy, dx) - m.angle)));
    if (distance < a.range + 4 && (a.shape === 'ring' || off < a.arc / 2 + Math.atan2(5, distance))) this.hitPlayer(m, p);
    Aether.combat.effects.push({ s: { shape: 'blast', radius: a.shape === 'ring' ? a.range : 10, color: '#ff6655' },
      x: a.shape === 'ring' ? m.x : m.x + Math.cos(m.angle) * a.range * 0.6,
      y: a.shape === 'ring' ? m.y : m.y + Math.sin(m.angle) * a.range * 0.6, wait: 0, life: 0.2, max: 0.2 });
    m.state = 'recover'; m.timer = 0.9;
  },

  hitPlayer(m, p) {
    const a = m.attack, combat = Aether.combat;
    if (a.shape === 'ring' && p.z >= 5) return combat.reward(p, 'Clean jump!');
    if (p.dodgeLeft > 0) return combat.reward(p, 'Perfect dodge!');
    combat.hurtPlayer(p, a.damage, a.magic);
  },

  drawWarnings(g) {
    for (const m of this.list) {
      if (m.state !== 'windup') continue;
      const a = m.attack, done = 1 - Math.max(0, m.timer) / a.windup;
      g.save(); g.translate(m.x, m.y - 2); g.fillStyle = g.strokeStyle = '#ff3b30';
      const shape = size => {
        g.beginPath();
        if (a.shape === 'ring') g.arc(0, 0, a.range * size, 0, 6.29);
        else if (a.shape === 'swing') { g.moveTo(0, 0); g.arc(0, 0, a.range * size, m.angle - a.arc / 2, m.angle + a.arc / 2); g.closePath(); }
        else { g.rotate(m.angle); g.rect(0, -a.width / 2, a.range * size, a.width); g.rotate(-m.angle); }
      };
      g.globalAlpha = 0.18; shape(1); g.fill();
      g.globalAlpha = 0.85; g.stroke();
      g.globalAlpha = 0.3; shape(done); g.fill();
      g.restore();
    }
  },

  drawLoot(g) {
    for (const l of this.loot) {
      const coin = l.name === 'gold', x = Math.round(l.x), y = Math.round(l.y);
      Aether.art.rect(g, '#221a24', x - 3, y - 5, 6, 6);
      Aether.art.rect(g, coin ? '#ffd34d' : '#9fe0ff', x - 2, y - 4, 4, 4);
    }
  },

  // Temporary art. Replace this function when the design pass happens.
  draw(g, m) {
    const { rect } = Aether.art, x = Math.round(m.x), y = Math.round(m.y);
    const flip = Math.cos(m.angle) < 0 ? -1 : 1;
    const box = (color, dx, dy, w, h) => rect(g, m.hurt ? '#fff' : color, flip > 0 ? x + dx : x - dx - w, y + dy, w, h);
    const ink = '#221a24';
    rect(g, '#0004', x - m.r, y - 2, m.r * 2, 4);
    if (m.type === 'slime') {
      const s = m.state === 'windup' ? 2 : 0;
      box(ink, -8, -11 + s, 16, 11 - s); box(ink, -5, -13 + s, 10, 2);
      box('#4fb8e8', -7, -10 + s, 14, 9 - s); box('#4fb8e8', -4, -12 + s, 8, 2); box('#c9f1ff', -5, -10 + s, 3, 3);
      box(ink, 0, -7 + s, 2, 2); box(ink, 4, -7 + s, 2, 2);
    } else if (m.type === 'goblin') {
      box(ink, -6, -12, 12, 12); box('#6e4f35', -5, -11, 10, 8); box(ink, -4, -3, 3, 3); box(ink, 2, -3, 3, 3);
      box(ink, -7, -22, 14, 11); box('#6fae3e', -6, -21, 12, 9); box('#6fae3e', -9, -19, 3, 3); box('#6fae3e', 6, -19, 3, 3);
      box('#ffe14d', 0, -18, 2, 2); box('#ffe14d', 4, -18, 2, 2);
      box(ink, 6, -15, 5, 12); box('#8a5a34', 7, -14, 3, 10);
    } else if (m.type === 'wolf') {
      box(ink, -12, -14, 20, 10); box('#8b8796', -11, -13, 18, 8);
      for (const leg of [-10, -5, 2, 5]) box(ink, leg, -5, 3, 5);
      box(ink, 3, -20, 11, 11); box('#a9a5b5', 4, -19, 9, 9); box(ink, 5, -23, 3, 4); box(ink, 10, -23, 3, 4);
      box('#ff5a3c', 9, -17, 2, 2); box('#a9a5b5', -16, -16, 6, 4);
    } else {
      box(ink, -17, -23, 30, 21); box('#5a7a45', -16, -22, 28, 18);
      for (const s of [-13, -5, 3]) { box(ink, s, -30, 5, 9); box('#d8cfa8', s + 1, -29, 3, 8); }
      for (const leg of [-14, -6, 4]) box(ink, leg, -5, 6, 6);
      box(ink, 9, -18, 13, 14); box('#7d9a5c', 10, -17, 11, 12); box('#ffcc33', 16, -14, 3, 3);
    }
    if (m.hp < m.maxHp) {
      const top = y - (m.type === 'thorn' ? 36 : 28);
      rect(g, ink, x - 10, top, 20, 3); rect(g, '#e4483c', x - 9, top + 1, Math.max(0, Math.ceil(18 * m.hp / m.maxHp)), 1);
    }
  }
};

// Attacks, skills, hit detection, training dummies and damage numbers.
// Nothing here aims for you: a hit only counts if the shape really touches.
Aether.combat = {
  MAX_MP: 100,

  init(map) {
    this.map = map;
    this.weapon = 'sword';
    this.dummies = [[24.6, 19.6], [26.2, 21.8], [24.6, 24.4]].map(([x, y]) => ({ x: x * 16, y: y * 16, hp: 100, hurt: 0, down: 0 }));
    this.reset();
  },

  targets() { return this.dummies.concat(Aether.monsters.list); },

  float(x, y, text, color, critical) { this.numbers.push({ x, y, text, color, critical, life: 0.9 }); },

  hurtPlayer(p, raw, magic) {
    if (!p.alive || p.safe > 0) return;
    const stats = Aether.progress.current;
    const amount = Math.max(1, Math.round(raw * 40 / (37 + (magic ? stats.mdef : stats.def))));
    p.hp = Math.max(0, p.hp - amount);
    p.safe = 0.6; this.calm = 0;
    this.float(p.x, p.y - 24, '-' + amount, '#ff6b6b');
    if (!p.hp) { p.alive = false; this.deadFor = 5; }
  },

  // Skill pays off: avoiding a hit at the last moment restores MP.
  reward(p, text) {
    if (p.safe > 0) return;
    p.safe = 0.3;
    this.mp = Math.min(this.MAX_MP, this.mp + 12);
    this.float(p.x, p.y - 28, text + ' +12 MP', '#7df9ff', true);
  },

  reset() {
    this.mp = this.MAX_MP;
    this.attackWait = 0;
    this.cooldowns = { lance: 0, burst: 0, nova: 0 };
    this.effects = []; this.shots = []; this.numbers = [];
    this.last = this.last || { n: 0, kind: '-', deg: 0, x: 0, y: 0 };
    this.calm = 0; this.deadFor = 0;
    for (const d of this.dummies) { d.hp = 100; d.hurt = d.down = 0; }
  },

  attack(player) {
    if (this.attackWait > 0) return;
    const dex = Aether.progress.current.dex;
    this.attackWait = Aether.weapons[this.weapon].cooldown * (1 - Math.min(0.25, (dex - 5) * 0.005));
    this.perform(player, this.weapon, player.aim, player.x, player.y);
  },

  canUse(id) { return this.cooldowns[id] <= 0 && this.mp >= Aether.skills[id].mp; },

  // distance is 0..1 of the skill's range (used by area skills).
  useSkill(player, id, angle, distance) {
    if (!this.canUse(id)) return false;
    const s = Aether.skills[id];
    this.mp -= s.mp; this.cooldowns[id] = s.cooldown;
    player.aim = angle;
    const reach = s.shape === 'circle' ? s.range * distance : 0;
    this.perform(player, id, angle, player.x + Math.cos(angle) * reach, player.y + Math.sin(angle) * reach);
    return true;
  },

  perform(player, kind, angle, tx, ty) {
    this.last = { n: this.last.n + 1, kind, deg: Math.round(angle * 180 / Math.PI), x: Math.round(tx), y: Math.round(ty) };
    this.spawn(kind, player.x, player.y, angle, tx, ty, true);
  },

  // mine = false for other players: you see their effects, but they don't damage your dummies.
  spawn(kind, x, y, angle, tx, ty, mine) {
    const s = Aether.weapons[kind] || Aether.skills[kind];
    if (!s) return;
    const base = { s, x, y, angle, mine };
    if (s.shape === 'shot' || s.shape === 'line')
      this.shots.push({ ...base, travelled: 0, hit: new Set() });
    else if (s.shape === 'circle')
      this.effects.push({ ...base, x: tx, y: ty, wait: s.delay, life: 0.35, max: 0.35 });
    else {
      this.effects.push({ ...base, wait: 0, life: 0.22, max: 0.22 });
      for (const d of this.targets()) {
        const dx = d.x - x, dy = d.y - y, distance = Math.hypot(dx, dy);
        const limit = (s.shape === 'arc' ? s.range : s.radius) + (d.r || 6);
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle)));
        if (distance <= limit && (s.shape === 'self' || off <= s.arc / 2 + Math.atan2(d.r || 6, distance))) this.damage(d, s, mine);
      }
    }
  },

  damage(d, s, mine) {
    if (!mine || d.down > 0) return;
    const P = Aether.progress, stats = P.current, monster = !!d.t;
    const skill = Object.keys(Aether.skills).find(id => Aether.skills[id] === s);
    const power = 1 + (s.magic ? stats.matk : stats.atk) * 0.025;
    const rank = skill ? 1 + 0.12 * (P.data.skills[skill] - 1) : 1;
    const mastery = 1 + (P.masteryLevel() - 1) * 0.01;
    const critical = Math.random() < Math.min(0.6, stats.tec / 100);
    const amount = Math.max(1, Math.round(s.damage * power * rank * mastery * (0.9 + Math.random() * 0.2) * (critical ? 1.8 + (stats.tec - 5) * 0.01 : 1)) - (d.defense || 0));
    if (monster) P.addMastery(1);
    d.hp -= amount; d.hurt = 0.15;
    this.numbers.push({ x: d.x + Math.random() * 10 - 5, y: d.y - 26, text: critical ? amount + '!' : String(amount), critical, life: 0.8 });
    if (d.hp <= 0) { if (d.onDeath) d.onDeath(); else d.down = 3; } // dummies stand up again
  },

  update(dt, player) {
    player.safe = Math.max(0, player.safe - dt);
    this.calm += dt;
    if (player.alive && this.calm > 5) player.hp = Math.min(player.maxHp, player.hp + (4 + (Aether.progress.current.vit - 5) * 0.2) * dt);
    // Stamina waits a moment before refilling, so spamming dodge runs you dry.
    player.tired = Math.max(0, (player.tired || 0) - dt);
    if (!player.tired) player.stamina = Math.min(player.maxStamina, player.stamina + 22 * dt);
    this.attackWait = Math.max(0, this.attackWait - dt);
    for (const id in this.cooldowns) this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    this.mp = Math.min(this.MAX_MP, this.mp + 6 * dt);
    for (const d of this.dummies) {
      d.hurt = Math.max(0, d.hurt - dt);
      if (d.down > 0 && (d.down -= dt) <= 0) d.hp = 100;
    }

    for (const p of this.shots) {
      const s = p.s, step = s.speed * dt, size = s.width ? s.width / 2 : s.size;
      p.x += Math.cos(p.angle) * step; p.y += Math.sin(p.angle) * step; p.travelled += step;
      let stop = p.travelled >= s.range || this.map.isBlocked(p.x - 1, p.y - 3, p.x + 1, p.y - 1, true);
      for (const d of this.targets()) {
        if (d.down > 0 || p.hit.has(d) || Math.hypot(d.x - p.x, d.y - p.y) > size + (d.r || 6)) continue;
        p.hit.add(d);
        if (!s.splash) this.damage(d, s, p.mine);
        if (s.shape !== 'line') stop = true; // the lance pierces, arrows and orbs don't
      }
      if (stop) {
        p.dead = true;
        if (s.splash) {
          this.effects.push({ s: { shape: 'blast', radius: s.splash, color: s.color }, x: p.x, y: p.y, wait: 0, life: 0.2, max: 0.2 });
          for (const d of this.targets()) if (Math.hypot(d.x - p.x, d.y - p.y) <= s.splash + (d.r || 6)) this.damage(d, s, p.mine);
        }
      }
    }
    this.shots = this.shots.filter(p => !p.dead);

    for (const e of this.effects) {
      if (e.wait > 0) {
        e.wait -= dt;
        if (e.wait <= 0) // the area skill lands now, so you have to predict movement
          for (const d of this.targets()) if (Math.hypot(d.x - e.x, d.y - e.y) <= e.s.radius + (d.r || 6)) this.damage(d, e.s, e.mine);
      } else e.life -= dt;
    }
    this.effects = this.effects.filter(e => e.life > 0);
    for (const n of this.numbers) { n.life -= dt; n.y -= 18 * dt; }
    this.numbers = this.numbers.filter(n => n.life > 0);
  },

  // Aiming preview shown while a skill button is held.
  drawIndicator(g, player, x, y, aim) {
    const s = Aether.skills[aim.id];
    const color = aim.cancel || !this.canUse(aim.id) ? '#ff5566' : s.color;
    g.save();
    g.strokeStyle = color; g.fillStyle = color;
    const circle = (cx, cy, r, alpha) => {
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
      g.globalAlpha = alpha; g.fill(); g.globalAlpha = 0.9; g.stroke();
    };
    if (s.shape === 'line') {
      g.translate(x, y); g.rotate(aim.angle);
      g.globalAlpha = 0.28; g.fillRect(0, -s.width / 2, s.range, s.width);
      g.globalAlpha = 0.9; g.strokeRect(0, -s.width / 2, s.range, s.width);
      g.beginPath(); g.moveTo(s.range + 8, 0); g.lineTo(s.range, -8); g.lineTo(s.range, 8); g.fill();
    } else if (s.shape === 'circle') {
      circle(x, y, s.range, 0.07);
      circle(x + Math.cos(aim.angle) * s.range * aim.distance, y + Math.sin(aim.angle) * s.range * aim.distance, s.radius, 0.3);
    } else circle(x, y, s.radius, 0.22);
    g.restore();
  },

  drawGround(g) {
    g.save();
    for (const e of this.effects) {
      const s = e.s, fade = e.life / e.max;
      g.strokeStyle = g.fillStyle = s.color;
      if (e.wait > 0) {
        g.globalAlpha = 0.25; g.beginPath(); g.arc(e.x, e.y, s.radius, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 0.9; g.beginPath(); g.arc(e.x, e.y, s.radius * (1 - e.wait / s.delay), 0, Math.PI * 2); g.stroke();
      } else if (s.shape === 'arc') {
        g.globalAlpha = fade; g.lineWidth = 4;
        g.beginPath(); g.arc(e.x, e.y - 8, s.range - 3, e.angle - s.arc / 2, e.angle + s.arc / 2); g.stroke();
        if (s.arc < 1) { g.beginPath(); g.moveTo(e.x, e.y - 8); g.lineTo(e.x + Math.cos(e.angle) * s.range, e.y - 8 + Math.sin(e.angle) * s.range); g.stroke(); }
      } else {
        g.globalAlpha = fade * 0.55; g.beginPath(); g.arc(e.x, e.y, s.radius * (1.1 - fade * 0.4), 0, Math.PI * 2); g.fill();
        g.globalAlpha = fade; g.lineWidth = 3; g.stroke();
      }
    }
    g.restore();
  },

  drawShots(g) {
    for (const p of this.shots) {
      g.save(); g.translate(p.x, p.y - 8); g.rotate(p.angle);
      g.fillStyle = p.s.color;
      const long = p.s.shape === 'line' ? 22 : p.s.splash ? 8 : 12, wide = p.s.shape === 'line' ? 8 : p.s.splash ? 8 : 2;
      g.fillRect(-long / 2, -wide / 2, long, wide);
      g.fillStyle = '#fff'; g.fillRect(long / 2 - 3, -1, 3, 2);
      g.restore();
    }
  },

  drawDummy(g, d) {
    const { rect } = Aether.art, x = Math.round(d.x), y = Math.round(d.y);
    rect(g, '#0004', x - 7, y - 2, 14, 4);
    if (d.down > 0) { rect(g, '#6b4226', x - 9, y - 4, 18, 4); return; }
    const straw = d.hurt ? '#fff' : '#d9b25f';
    rect(g, '#4a3022', x - 1, y - 10, 3, 10);
    rect(g, '#221a24', x - 7, y - 20, 15, 12); rect(g, straw, x - 6, y - 19, 13, 10);
    rect(g, '#221a24', x - 4, y - 28, 9, 9); rect(g, straw, x - 3, y - 27, 7, 7);
    rect(g, '#b8453f', x - 3, y - 17, 7, 6); rect(g, straw, x - 1, y - 15, 3, 2);
    rect(g, '#221a24', x - 8, y - 32, 17, 3); rect(g, '#e4483c', x - 7, y - 31, Math.ceil(15 * d.hp / 100), 1);
  }
};

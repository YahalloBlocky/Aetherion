// Attacks, skills, hit detection, training dummies and damage numbers.
// Nothing here aims for you: a hit only counts if the shape really touches.
Aether.combat = {
  MAX_MP: 100,

  init() { this.weapon = 'sword'; this.dummies = []; },

  load(map) {
    this.map = map;
    this.dummies = map.id !== 'linden' ? [] : [[24.6, 19.6], [26.2, 21.8], [24.6, 24.4]].map(([x, y]) => ({ x: x * 16, y: y * 16, hp: 100, hurt: 0, down: 0 }));
    this.effects = []; this.shots = []; this.numbers = [];
  },

  targets() { return this.dummies.concat(Aether.monsters.list.filter(m => m.state !== 'dead')); },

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
    const cursed = P.data.mark ? 1.12 : 1;
    const amount = Math.max(1, Math.round(s.damage * cursed * power * rank * mastery * (0.9 + Math.random() * 0.2) * (critical ? 1.8 + (stats.tec - 5) * 0.01 : 1)) - (d.defense || 0));
    if (monster) P.addMastery(1);
    this.numbers.push({ x: d.x + Math.random() * 10 - 5, y: d.y - 26, text: critical ? amount + '!' : String(amount), critical, life: 0.8 });
    if (monster) return Aether.monsters.hurt(d, amount);
    d.hp -= amount; d.hurt = 0.15;
    if (d.hp <= 0) d.down = 3; // dummies stand up again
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
    const now = performance.now() / 1000;
    for (const e of this.effects) {
      const s = e.s, fade = Math.min(1, e.life / e.max);
      g.strokeStyle = g.fillStyle = s.color; g.lineWidth = 1;
      const circle = (r, alpha, stroke) => { g.globalAlpha = alpha; g.beginPath(); g.arc(e.x, e.y, Math.max(0, r), 0, 6.29); stroke ? g.stroke() : g.fill(); };
      if (e.wait > 0) {                      // magic circle while a spell charges
        circle(s.radius, 0.22); circle(s.radius, 1, true); circle(s.radius * 0.7, 0.8, true);
        g.globalAlpha = 0.8;
        for (let i = 0; i < 6; i++) {
          const a = now * 2 + i * 1.047;
          g.beginPath(); g.moveTo(e.x + Math.cos(a) * s.radius, e.y + Math.sin(a) * s.radius);
          g.lineTo(e.x + Math.cos(a + 2.094) * s.radius, e.y + Math.sin(a + 2.094) * s.radius); g.stroke();
        }
      } else if (s.shape === 'arc') {         // crescent slash
        const cy = e.y - 12, sweep = s.arc * (1.15 - fade * 0.3), a0 = e.angle - sweep / 2, a1 = e.angle + sweep / 2;
        const crescent = (outer, inner, color, alpha) => {
          g.globalAlpha = alpha; g.fillStyle = color; g.beginPath();
          g.arc(e.x, cy, outer, a0, a1); g.arc(e.x - Math.cos(e.angle) * 4, cy - Math.sin(e.angle) * 4, inner, a1, a0, true); g.fill();
        };
        crescent(s.range + 3, s.range * 0.55, s.color, fade * 0.45);
        crescent(s.range + 1, s.range * 0.78, '#ffffff', fade);
        if (s.arc < 1) { g.globalAlpha = fade; g.fillRect(e.x, cy, 0, 0); g.save(); g.translate(e.x, cy); g.rotate(e.angle); g.fillRect(6, -1.5, s.range - 4, 3); g.restore(); }
      } else {                               // burst with flying sparks
        const grow = 1.15 - fade * 0.45;
        circle(s.radius * grow, fade * 0.4); circle(s.radius * grow * 0.55, fade * 0.7);
        g.lineWidth = 2.5; circle(s.radius * grow, fade, true);
        g.fillStyle = '#fff'; g.globalAlpha = fade;
        for (let i = 0; i < 14; i++) {
          const a = i * 0.45, r = s.radius * grow * (0.6 + (i % 3) * 0.25), h = (i % 4) * 2 + 3;
          g.fillRect(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r - h * (1 - fade) * 2, 1.5, h * fade);
        }
      }
    }
    g.restore();
  },

  drawShots(g) {
    for (const p of this.shots) {
      g.save(); g.translate(p.x, p.y - 12); g.rotate(p.angle);
      const poly = (color, points, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
      if (p.s.shape === 'line') {            // ice lance
        poly(p.s.color, [[-34, 0], [-6, -9], [12, 0], [-6, 9]], 0.3);
        poly('#3f9fe8', [[-16, 0], [-2, -6], [15, 0], [-2, 6]]); poly('#c9f4ff', [[-10, 0], [0, -3], [13, 0], [0, 3]]); poly('#fff', [[-4, 0], [2, -1], [10, 0], [2, 1]]);
        for (let i = 0; i < 4; i++) poly('#fff', [[-18 - i * 6, -5 + (i * 7) % 11], [-16 - i * 6, -7 + (i * 7) % 11], [-14 - i * 6, -5 + (i * 7) % 11], [-16 - i * 6, -3 + (i * 7) % 11]], 0.8);
      } else if (p.s.splash) {
        poly(p.s.color, [[-20, 0], [-2, -5], [6, 0], [-2, 5]], 0.5);
        g.globalAlpha = 0.45; g.fillStyle = p.s.color; g.beginPath(); g.arc(0, 0, 7, 0, 6.29); g.fill();
        g.globalAlpha = 1; g.fillStyle = '#f1e2ff'; g.beginPath(); g.arc(0, 0, 3.5, 0, 6.29); g.fill();
      } else {                               // arrow
        poly('#8a5a34', [[-10, -0.7], [5, -0.7], [5, 0.7], [-10, 0.7]]); poly('#e6ecfa', [[4, -2.5], [10, 0], [4, 2.5]]);
        poly(p.s.color, [[-12, -3], [-7, 0], [-12, 3], [-9, 0]]); poly(p.s.color, [[-26, 0], [-12, -1], [-12, 1]], 0.6);
      }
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

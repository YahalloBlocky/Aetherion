// Attacks, skills, hit detection, training dummies and damage numbers.
// Nothing here aims for you: a hit only counts if the shape really touches.
Aether.combat = {
  MAX_MP: 100,

  init() { this.weapon = 'sword'; this.dummies = []; },

  load(map) {
    this.map = map;
    this.dummies = (map.dummySpots || (map.id !== 'linden' ? [] : [[394, 314], [419, 349], [394, 390]])).map(([x, y]) => ({ x, y, hp: 100, hurt: 0, down: 0 }));
    this.effects = []; this.shots = []; this.numbers = [];
  },

  targets() { return this.dummies.concat(Aether.monsters.list.filter(m => m.state !== 'dead'), Aether.pvp.targets()); },

  float(x, y, text, color, critical) { this.numbers.push({ x, y, text, color, critical, life: 0.9 }); },

  hurtPlayer(p, raw, magic) {
    p.hurtT = 0.22;
    if (!p.alive || p.safe > 0) return;
    Aether.audio.play(this.blocking && p.stamina >= 12 ? 'block' : 'hurt');
    const stats = Aether.progress.current, b = this.buffs;
    let amount = Math.max(1, Math.round(raw * 40 / (37 + (magic ? stats.mdef : stats.def))));
    if (b.guard) amount = Math.max(1, Math.round(amount * (1 - b.guard.cut)));
    if (this.blocking && p.stamina >= 12) { // blocking cuts damage but costs stamina
      p.stamina -= 12; p.tired = 0.8;
      amount = Math.max(1, Math.round(amount * (this.weapon === 'bulwark' ? 0.25 : this.weapon === 'bow' ? 0.8 : 0.5)));
      this.float(p.x, p.y - 34, 'Blocked', '#a9c6ff');
    }
    if (b.shield) {
      const soaked = Math.min(amount, b.shield.left);
      amount -= soaked; if ((b.shield.left -= soaked) <= 0) delete b.shield;
      if (!amount) { p.safe = 0.6; return this.float(p.x, p.y - 34, 'Shield', '#63e0ff'); }
    }
    this.shake = 0.25;
    if (Aether.menu.open) Aether.journal.toast('You are under attack! Close the menu.');
    p.hp = Math.max(0, p.hp - amount);
    p.safe = 0.6; this.calm = 0;
    this.float(p.x, p.y - 24, '-' + amount, '#ff6b6b');
    if (!p.hp) { p.alive = false; this.deadFor = 5; Aether.audio.play('death'); }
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
    this.cooldowns = {};
    this.buffs = {}; this.queue = []; this.parry = 0; this.parryWait = 0; this.blocking = false; this.shake = 0; this.freeze = 0;
    this.effects = []; this.shots = []; this.numbers = [];
    this.last = this.last || { n: 0, kind: '-', deg: 0, x: 0, y: 0 };
    this.calm = 0; this.deadFor = 0;
    for (const d of this.dummies) { d.hp = 100; d.hurt = d.down = 0; }
  },

  attack(player) {
    if (this.attackWait > 0 || this.blocking) return;
    this.attackWait = Aether.weapons[this.weapon].cooldown * (1 - Aether.progress.current.attackSpeed) * (this.buffs.rush ? 0.75 : 1);
    // Melee combo: the third swing in a row is a stronger, wider finisher.
    const melee = Aether.weapons[this.weapon].shape === 'arc';
    this.combo = melee && this.comboTime > 0 ? this.combo + 1 : 1;
    this.comboTime = this.attackWait + 0.45;
    const finisher = melee && this.combo >= 3;
    if (finisher) { this.combo = 0; this.comboTime = 0; this.attackWait *= 1.5; }
    this.perform(player, this.weapon + (finisher ? '*' : ''), player.aim, player.x, player.y);
  },

  canUse(id) { return Aether.progress.usable(id) && !(this.cooldowns[id] > 0) && this.mp >= Aether.skills[id].mp; },

  // distance is 0..1 of the skill's range (used by area skills).
  useSkill(player, id, angle, distance) {
    if (!this.canUse(id)) return false;
    const s = Aether.skills[id];
    this.mp -= s.mp; this.cooldowns[id] = s.cooldown;
    player.aim = angle;
    const reach = s.shape === 'circle' ? s.range * distance : 0;
    const cast = () => this.perform(player, id, angle, player.x + Math.cos(angle) * reach, player.y + Math.sin(angle) * reach);
    const travel = s.dash ? Math.abs(s.dash) / Aether.config.DODGE_SPEED : 0;
    if (s.dash) { // move like a dodge (walls still stop you), then strike where you end up
      const way = Math.sign(s.dash);
      player.dodgeX = Math.cos(angle) * way; player.dodgeY = Math.sin(angle) * way; player.dodgeLeft = travel;
      if (s.during) cast(); else this.queue.push({ wait: travel, run: cast });
    } else cast();
    for (let i = 1; i < (s.hits || 1); i++) this.queue.push({ wait: travel + i * s.gap, run: cast });
    return true;
  },

  // Press = a short parry window. Keep holding = block.
  startParry(player) {
    if (this.parryWait > 0 || !player.alive) return;
    this.parry = ['bow', 'staff', 'crossbow', 'spellbook'].includes(this.weapon) ? 0.14 : this.weapon === 'bulwark' ? 0.3 : this.weapon === 'greatsword' ? 0.25 : 0.22;
    this.parryWait = 0.9; // no spamming: a missed parry leaves you open
    player.act('parry', player.aim);
  },

  // Called when a parryable attack reaches you inside the window.
  parried(p) {
    Aether.audio.play('parry');
    this.parry = 0; this.parryWait = 0.2; this.freeze = 0.09; this.shake = 0.2;
    p.safe = 0.5;
    this.mp = Math.min(this.MAX_MP, this.mp + 15);
    this.float(p.x, p.y - 34, 'PARRY! +15 MP', '#ffe9a8', true);
    this.effects.push({ s: { shape: 'spark', color: '#ffe9a8' }, x: p.x + Math.cos(p.aim) * 12, y: p.y + Math.sin(p.aim) * 12, wait: 0, life: 0.25, max: 0.25 });
    this.perform(p, 'riposte', p.aim, p.x, p.y); // stuns whatever swung at you
  },

  perform(player, kind, angle, tx, ty) {
    if (kind !== 'riposte') {
      player.act(kind, angle);
      const name = kind.replace('*', '');
      if (Aether.weapons[name]) Aether.audio.play(name); else Aether.audio.skill(name, this.weapon);
    }
    this.last = { n: this.last.n + 1, kind, deg: Math.round(angle * 180 / Math.PI), x: Math.round(tx), y: Math.round(ty) };
    this.spawn(kind, player.x, player.y, angle, tx, ty, true, player);
  },

  // Heals and buffs reach the caster, and anyone else standing close enough.
  support(s, x, y, tx, ty, mine) {
    const me = Aether.debug.player, b = this.buffs;
    const cx = s.shape === 'circle' ? tx : x, cy = s.shape === 'circle' ? ty : y;
    const near = Math.hypot(me.x - cx, me.y - cy) <= (s.radius || 0) + 6;
    const reaches = s.shape === 'circle' ? near : mine || (!!s.radius && near);
    if (!reaches || !me.alive) return;
    const rank = mine ? 1 + 0.12 * ((Aether.progress.data.skills[s.id] || 1) - 1) : 1;
    if (s.heal) {
      const amount = Math.round((s.heal + (mine ? Aether.progress.current.matk : 8)) * rank);
      me.hp = Math.min(me.maxHp, me.hp + amount);
      this.float(me.x, me.y - 30, '+' + amount + ' HP', '#8cffb0', true);
    }
    if (s.shield) b.shield = { left: Math.round(s.shield * rank), t: s.time };
    if (s.guard) b.guard = { cut: s.guard, t: s.time };
    if ((s.boost || s.rush) && mine) Aether.audio.play('buff', 0.2);
    if (s.boost) b.boost = { mult: s.boost, t: s.time };
    if (s.rush) { b.rush = { t: s.time }; me.rush = s.rush; }
    if (!s.heal) this.float(me.x, me.y - 38, s.name, s.color);
  },

  // mine = false for other players: you see their effects (and get their heals),
  // but their hits are not counted here. caster = whoever used it.
  spawn(kind, x, y, angle, tx, ty, mine, caster) {
    const finisher = kind.endsWith('*'), name = kind.replace('*', '');
    let s = Aether.weapons[name] || Aether.skills[name];
    if (!s) return;
    if (finisher && s.shape === 'arc') s = { ...s, range: s.range * 1.2, arc: s.arc * 1.25, damage: s.damage * 1.4, finisher: true };
    if (mine && s.speed && !s.magic && !s.dash) s = { ...s, speed: s.speed * Aether.progress.current.shotSpeed };
    const base = { s, x, y, angle, mine };
    if (s.heal || s.shield || s.guard || s.boost || s.rush) this.support(s, x, y, tx, ty, mine);
    if (s.shape === 'shot' || s.shape === 'line') {
      const count = s.spread || 1;
      for (let i = 0; i < count; i++) this.shots.push({ ...base, angle: angle + (i - (count - 1) / 2) * 0.17, travelled: 0, hit: new Set() });
      return;
    }
    if (s.shape === 'circle') return this.effects.push({ ...base, x: tx, y: ty, wait: s.delay, life: 0.5, max: 0.5 });
    if (s.shape === 'support') return this.effects.push({ ...base, wait: 0, life: 0.5, max: 0.5 });
    const life = s.shape === 'self' ? 0.55 : s.finisher ? 0.3 : 0.2;
    this.effects.push({ ...base, wait: 0, life, max: life });
    const host = Aether.multiplayer.isHost();
    for (const d of this.targets()) {
      const dx = d.x - x, dy = d.y - y, distance = Math.hypot(dx, dy);
      const limit = (s.shape === 'arc' ? s.range : s.radius) + (d.r || 6);
      const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle)));
      if (distance > limit || (s.shape !== 'self' && off > s.arc / 2 + Math.atan2(d.r || 6, distance))) continue;
      // The host runs the monsters, so stuns and taunts are applied there.
      if (host && d.t) {
        if (s.stun && !d.t.boss) { d.stun = s.stun; Aether.audio.play('debuff', 0.3); }
        if (s.taunt && caster) { d.taunter = caster; d.taunted = s.taunt; d.angry = true; }
      }
      if (s.damage) this.damage(d, s, mine);
    }
  },

  damage(d, s, mine) {
    if (!mine || d.down > 0) return;
    const P = Aether.progress, stats = P.current, monster = !!d.t;
    const power = 1 + (s.magic ? stats.matk : stats.atk) * 0.025;
    const rank = s.id ? 1 + 0.12 * ((P.data.skills[s.id] || 1) - 1) : 1;
    const mastery = 1 + (P.masteryLevel() - 1) * 0.01;
    const critical = Math.random() < stats.crit;
    const cursed = P.data.mark ? 1.12 : 1, boost = this.buffs.boost ? this.buffs.boost.mult : 1;
    const amount = Math.max(1, Math.round(s.damage * cursed * boost * power * rank * mastery * (stats.steady + Math.random() * (1.1 - stats.steady)) * (critical ? 1.8 + (stats.tec - 5) * 0.01 : 1)) - (d.defense || 0));
    if (monster) P.addMastery(1);
    Aether.audio.play(critical ? 'crit' : 'hit');
    if (s.id) Aether.audio.play('hit_' + s.id, 0.09);
    if (d.pvp) return Aether.pvp.send(d.pvp, amount, s.magic);
    this.numbers.push({ x: d.x + Math.random() * 10 - 5, y: d.y - 26, text: critical ? amount + '!' : String(amount), critical, life: 0.8 });
    if (critical || s.finisher) { this.freeze = Math.max(this.freeze, 0.05); this.shake = Math.max(this.shake, 0.12); }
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
    if (this.parry > 0 && this.parry <= dt) Aether.audio.play('whiff'); // the window closed on nothing
    this.parry = Math.max(0, this.parry - dt);
    this.parryWait = Math.max(0, this.parryWait - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.blocking = !!Aether.controls.blockHeld && !this.parry && player.alive && player.stamina >= 12;
    for (const [name, buff] of Object.entries(this.buffs)) if ((buff.t -= dt) <= 0) delete this.buffs[name];
    if (!player.alive) { this.buffs = {}; this.queue = []; }
    player.rush = this.buffs.rush ? 1.25 : 1;
    for (const q of this.queue) if ((q.wait -= dt) <= 0) q.run();
    this.queue = this.queue.filter(q => q.wait > 0);
    this.comboTime = Math.max(0, (this.comboTime || 0) - dt);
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
        if (d.down > 0 || p.hit.has(d.key || d) || Math.hypot(d.x - p.x, d.y - p.y) > size + (d.r || 6)) continue;
        p.hit.add(d.key || d);
        if (s.stun && d.t && !d.t.boss && Aether.multiplayer.isHost()) d.stun = s.stun;
        if (!s.splash) this.damage(d, s, p.mine);
        if (s.shape !== 'line') stop = true; // the lance pierces, arrows and orbs don't
      }
      if (stop) {
        p.dead = true;
        if (p.mine) Aether.audio.play(s.id ? 'hit_' + s.id : 'impact', 0.09);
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
        if (e.wait <= 0 && e.s.id) Aether.audio.play('hit_' + e.s.id, 0.09);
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
    if (s.shape === 'line' || s.shape === 'shot') {
      const width = s.width || Math.max(6, s.size * 3);
      g.translate(x, y); g.rotate(aim.angle);
      g.globalAlpha = 0.28; g.fillRect(0, -width / 2, s.range, width);
      g.globalAlpha = 0.9; g.strokeRect(0, -width / 2, s.range, width);
      g.beginPath(); g.moveTo(s.range + 8, 0); g.lineTo(s.range, -8); g.lineTo(s.range, 8); g.fill();
    } else if (s.shape === 'circle') {
      circle(x, y, s.range, 0.07);
      circle(x + Math.cos(aim.angle) * s.range * aim.distance, y + Math.sin(aim.angle) * s.range * aim.distance, s.radius, 0.3);
    } else {
      if (s.dash) { // where you will end up
        const ex = x + Math.cos(aim.angle) * s.dash, ey = y + Math.sin(aim.angle) * s.dash;
        g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
        x = ex; y = ey;
      }
      if (s.shape === 'arc') {
        g.beginPath(); g.moveTo(x, y); g.arc(x, y, s.range, aim.angle - s.arc / 2, aim.angle + s.arc / 2); g.closePath();
        g.globalAlpha = 0.22; g.fill(); g.globalAlpha = 0.9; g.stroke();
      } else circle(x, y, s.radius || 9, 0.22);
    }
    g.restore();
  },

  drawGround(g) {
    g.save();
    const now = performance.now() / 1000;
    for (const e of this.effects) {
      const s = e.s, fade = Math.min(1, e.life / e.max);
      g.strokeStyle = g.fillStyle = s.color; g.lineWidth = 1;
      const circle = (r, alpha, stroke) => { g.globalAlpha = alpha; g.beginPath(); g.arc(e.x, e.y, Math.max(0, r), 0, 6.29); stroke ? g.stroke() : g.fill(); };
      if (s.shape === 'spark') {             // parry clash
        g.lineWidth = 2; g.globalAlpha = fade;
        for (let i = 0; i < 8; i++) { const a = i * 0.785, r = 4 + (1 - fade) * 14; g.beginPath(); g.moveTo(e.x + Math.cos(a) * r, e.y - 12 + Math.sin(a) * r); g.lineTo(e.x + Math.cos(a) * (r + 7), e.y - 12 + Math.sin(a) * (r + 7)); g.stroke(); }
      } else if (s.shape === 'support') {     // rising motes and a ring
        const k = 1 - fade, R = s.radius || 16;
        g.globalAlpha = fade; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y, R * (0.4 + k * 0.6), R * (0.4 + k * 0.6) * 0.45, 0, 0, 6.29); g.stroke();
        for (let i = 0; i < 9; i++) { const a = i * 0.7; g.fillRect(e.x + Math.cos(a) * 10, e.y - 4 - k * (18 + i * 3) + Math.sin(a) * 3, 2, 3); }
      } else if (s.taunt) {                   // shout rings
        g.lineWidth = 2; for (let i = 0; i < 3; i++) circle(s.radius * Math.max(0, Math.min(1, (1 - fade) * 1.6 - i * 0.18)), fade, true);
      } else if (e.wait > 0) {                // magic circle while a spell charges
        circle(s.radius, 0.22); circle(s.radius, 1, true); circle(s.radius * 0.7, 0.8, true);
        g.globalAlpha = 0.8;
        for (let i = 0; i < 6; i++) {
          const a = now * 2 + i * 1.047;
          g.beginPath(); g.moveTo(e.x + Math.cos(a) * s.radius, e.y + Math.sin(a) * s.radius);
          g.lineTo(e.x + Math.cos(a + 2.094) * s.radius, e.y + Math.sin(a + 2.094) * s.radius); g.stroke();
        }
      } else if (s.shape === 'arc') {         // crescent slash
        const cy = e.y - 12, k = 1 - fade, narrow = s.arc < 1;
        const sweep = s.arc * (0.75 + k * 0.45), a0 = e.angle - sweep / 2, a1 = e.angle + sweep / 2;
        const crescent = (outer, thick, color, alpha) => {
          g.globalAlpha = alpha; g.fillStyle = color; g.beginPath();
          g.arc(e.x, cy, outer, a0, a1); g.arc(e.x - Math.cos(e.angle) * thick, cy - Math.sin(e.angle) * thick, outer - thick * 0.55, a1, a0, true); g.fill();
        };
        if (narrow) {                         // thrust
          g.save(); g.translate(e.x, cy); g.rotate(e.angle); g.globalAlpha = fade;
          for (const [w, color] of [[6, s.color], [2, '#fff']]) { g.fillStyle = color; g.beginPath(); g.moveTo(6, -w); g.lineTo(s.range + 6, 0); g.lineTo(6, w); g.fill(); }
          g.restore();
        } else {
          crescent(s.range + 7, 17, s.color, fade * 0.3);
          crescent(s.range + 3, 11, s.color, fade * 0.85);
          crescent(s.range + 1, 6, '#ffffff', fade);
          if (s.finisher) { crescent(s.range + 14, 6, s.color, fade * 0.6); crescent(s.range * 0.6, 4, '#fff', fade * 0.7); }
        }
        g.fillStyle = '#fff'; g.globalAlpha = fade;
        for (let i = 0; i < (s.finisher ? 12 : 5); i++) {
          const a = a0 + sweep * ((i * 0.37) % 1), r = s.range + 3 + k * (8 + (i % 3) * 6);
          g.fillRect(e.x + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5, 1.5);
        }
      } else if (s.shape === 'self') {        // ring of ice spikes
        const rise = Math.min(1, (1 - fade) * 4), R = s.radius;
        circle(R * (0.4 + rise * 0.6), fade * 0.3);
        g.strokeStyle = '#e8fbff'; g.lineWidth = 1.5; circle(R * (0.4 + rise * 0.6), fade, true);
        for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12 - ring * 4; i++) {
          const a = i / (12 - ring * 4) * 6.29 + ring, d = R * (ring ? 0.5 : 0.92);
          const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d * 0.8, h = (14 + (i % 3) * 5) * rise;
          g.globalAlpha = Math.min(1, fade * 1.6);
          g.fillStyle = s.color; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + Math.cos(a) * 3, y - h); g.lineTo(x + 4, y); g.fill();
          g.fillStyle = '#e8fbff'; g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x + Math.cos(a) * 3, y - h); g.lineTo(x + 1, y); g.fill();
        }
      } else {                               // explosion: pillar of light, shockwave and sparks
        const grow = 1.15 - fade * 0.45;
        circle(s.radius * grow, fade * 0.45); circle(s.radius * grow * 0.5, fade * 0.8);
        g.lineWidth = 2.5; circle(s.radius * grow, fade, true);
        if (s.delay) {
          g.globalAlpha = fade * 0.7; g.fillStyle = s.color; g.fillRect(e.x - 8 * fade, e.y - 70, 16 * fade, 70);
          g.globalAlpha = fade; g.fillStyle = '#fff'; g.fillRect(e.x - 3 * fade, e.y - 70, 6 * fade, 70);
        }
        g.fillStyle = '#fff'; g.globalAlpha = fade;
        for (let i = 0; i < 16; i++) {
          const a = i * 0.4, r = s.radius * grow * (0.6 + (i % 3) * 0.3), h = (i % 4) * 2 + 3;
          g.fillRect(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r - h * (1 - fade) * 2, 1.5, h * fade);
        }
      }
    }
    g.restore();
  },

  // Effects that follow you: parry and block stance, shields and buffs.
  drawAuras(g, x, y) {
    const b = this.buffs, t = performance.now() / 1000;
    g.save();
    const ring = (color, rx, ry) => { g.strokeStyle = g.fillStyle = color; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y - 13, rx, ry, 0, 0, 6.29); g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 0.85; g.stroke(); };
    if (b.shield) ring('#63e0ff', 15, 18);
    if (b.guard) ring('#ffd76a', 14 + Math.sin(t * 6), 17);
    for (const [on, color] of [[b.boost, '#ffe14d'], [b.rush, '#ff6b5a']]) if (on) {
      g.fillStyle = color;
      for (let i = 0; i < 5; i++) { const k = (t * 1.3 + i * 0.2) % 1; g.globalAlpha = 1 - k; g.fillRect(x - 10 + i * 5, y - 2 - k * 28, 1.5, 3); }
    }
    if (this.blocking || this.parry > 0) {
      const a = Aether.debug.player.aim;
      g.globalAlpha = this.parry > 0 ? 1 : 0.8; g.strokeStyle = this.parry > 0 ? '#ffe9a8' : '#a9c6ff'; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y - 12, 15, a - 0.9, a + 0.9); g.stroke();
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
      } else if (p.s.splash || p.s.orb) {
        poly(p.s.color, [[-20, 0], [-2, -5], [6, 0], [-2, 5]], 0.5);
        g.globalAlpha = 0.45; g.fillStyle = p.s.color; g.beginPath(); g.arc(0, 0, 7, 0, 6.29); g.fill();
        g.globalAlpha = 1; g.fillStyle = '#f1e2ff'; g.beginPath(); g.arc(0, 0, 3.5, 0, 6.29); g.fill();
      } else {                               // arrow with a golden streak
        poly('#ffd34d', [[-46, 0], [-8, -3], [6, 0], [-8, 3]], 0.45); poly('#fff6c8', [[-26, 0], [-4, -1.2], [-4, 1.2]], 0.9);
        for (let i = 0; i < 4; i++) poly('#ffe98a', [[6 + 5 - i * 3, 0], [6 - i * 3, -6 + i * 4], [6 - i * 3 - 1, -6 + i * 4]], 0.7);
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

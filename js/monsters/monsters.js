// Monster AI and drawing. One player per map (the "host") runs the AI; everyone else
// receives the result. Each player checks for themselves whether an attack hit them,
// so dodging never suffers from internet delay.
Aether.monsters = {
  STATES: ['idle', 'wander', 'chase', 'windup', 'strike', 'recover', 'return', 'dead'],
  list: [], loot: [], bolts: [],

  load(map) {
    this.map = map;
    this.loot = []; this.bolts = [];
    // Night creatures are always in the list (so every player counts the same), and sleep by day.
    const all = [...(map.def.spawns || []), ...(map.def.night || []).map(s => [...s, true])];
    this.list = all.map(([type, x, y, nocturnal], i) => {
      const t = Aether.monsterTypes[type];
      const m = { i, type, t, nocturnal: !!nocturnal, r: t.r, defense: t.defense, maxHp: t.hp, homeX: x * 16 + 8, homeY: y * 16 + 8 };
      this.spawn(m);
      if (this.asleep(m)) { m.state = 'dead'; m.down = 0; }
      return m;
    });
  },
  asleep(m) { return m.nocturnal && !!Aether.sky && !Aether.sky.isNight(); },

  spawn(m) {
    Object.assign(m, { x: m.homeX, y: m.homeY, hp: m.maxHp, hurt: 0, down: 0, state: 'idle', timer: 1, angle: 1.57,
      attack: 0, angry: false, stun: 0, taunted: 0, taunter: null, seq: 0, seen: 0, tx: 0, ty: 0, armed: 0, mine: false, hitMe: false, netX: m.homeX, netY: m.homeY, stuck: 0 });
  },

  // Called by combat when your attack lands.
  hurt(m, amount) {
    m.mine = true; m.hurt = 0.15;
    if (!Aether.multiplayer.isHost()) { Aether.multiplayer.sendHit(m.i, amount); return; }
    this.apply(m, amount);
  },
  apply(m, amount) {
    if (m.state === 'dead') return;
    if (this.nightBoost()) amount = Math.max(1, Math.round(amount * 0.8));
    m.hp -= amount; m.angry = true; m.hurt = 0.15;
    if (m.t.pack) for (const other of this.list) // call the rest of the pack
      if (other !== m && other.type === m.type && other.state !== 'dead' && Math.hypot(other.x - m.x, other.y - m.y) < 110) other.angry = true;
    if (m.hp <= 0) this.die(m);
  },
  die(m) {
    m.state = 'dead'; m.hp = 0;
    Aether.vfx.burst(m.x, m.y - 8, 'smoke', m.t.boss ? 3 : 1);
    if (m.t.boss) { Aether.vfx.burst(m.x, m.y - 16, 'level', 1.5); Aether.vfx.ring(m.x, m.y, '#ffe14d', 130); Aether.combat.shake = 0.5; }
    if (m.mine) { Aether.audio.play('kill'); Aether.audio.cry(m.type, m.t.boss); }
    if (m.t.boss && m.mine) Aether.audio.fanfare('victory', 8);
    m.down = this.respawnTime(m);
    this.reward(m);
  },

  nightBoost() {
    const def = this.map && this.map.def;
    return !!def && !def.safe && !def.dungeon && !def.indoor && !!Aether.sky && Aether.sky.isNight();
  },

  respawnTime(m) { return m.t.boss ? 120 : m.t.elite || m.t.unique ? 60 : 14; },

  // Everyone who helped (or is in your party and nearby) gets EXP and their own loot.
  reward(m) {
    const P = Aether.progress, player = Aether.debug.player;
    const shared = Aether.social.partyNearby() && Math.hypot(m.x - player.x, m.y - player.y) < 220;
    if (!m.mine && !shared) return;
    const night = this.nightBoost() ? 1.5 : 1, exp = Math.round(m.t.exp * night);
    P.gainExp(exp);
    P.addMastery(5);
    Aether.combat.float(m.x, m.y - 20, '+' + exp + ' EXP' + (night > 1 ? ' (night)' : ''), '#9df59d');
    Aether.journal.beast(m.type, 'k');
    Aether.journal.event('kill', m.type);
    if (!m.hitMe) Aether.journal.event('flawless', m.type);
    if (m.type === 'dragon' && P.data.mark) { P.data.mark = false; P.changed(true); Aether.journal.toast('The Voidmark fades.'); }
    const luck = (1 + (P.current.luk - 5) * 0.02) * night;
    for (const [name, chance, amount] of m.t.drops)
      if (Math.random() < chance * luck)
        this.loot.push({ name, amount: name === 'gold' ? Math.ceil(amount * luck) : amount, x: m.x + Math.random() * 24 - 12, y: m.y + Math.random() * 14 - 7, life: 60 });
    m.mine = false;
  },

  move(m, dx, dy) {
    const w = Math.min(m.r - 2, 12), free = (x, y) => !this.map.isBlocked(x - w, y - 5, x + w, y);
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
    const host = Aether.multiplayer.isHost();
    this.updateBolts(dt, player);
    const targets = [player, ...Aether.multiplayer.others.values()].filter(p => p.alive !== false && (p === player || p.ready));
    for (const m of this.list) {
      if (host) this.think(m, dt, targets);
      else { // follow the host's picture smoothly
        const k = Math.min(1, dt * 10);
        m.x += (m.netX - m.x) * k; m.y += (m.netY - m.y) * k;
        m.hurt = Math.max(0, m.hurt - dt); m.timer -= dt;
      }
      if (m.state !== 'dead') {
        this.react(m, dt, player);
        if (m.t.boss) { // the second half of a boss fight announces itself, once
          if (m.hp < m.maxHp / 2 && !m.phased) { m.phased = true; Aether.audio.play('phase', 3); Aether.vfx.ring(m.x, m.y, '#ff5a4a', 120); Aether.vfx.burst(m.x, m.y - 14, 'fire', 2.5); Aether.combat.shake = 0.4; Aether.journal.toast(m.t.name + ' grows furious!'); }
          else if (m.hp >= m.maxHp) m.phased = false;
        }
        if (Math.hypot(player.x - m.x, player.y - m.y) < 150 && !m.counted) { m.counted = true; Aether.journal.beast(m.type, 's'); }
      } else m.counted = false;
    }
    for (const l of this.loot) {
      l.life -= dt;
      if (player.alive && Math.hypot(l.x - player.x, l.y - player.y) < 12) {
        if (!Aether.extras.roomFor(l.name)) { Aether.extras.full(); continue; }
        l.life = 0;
        Aether.audio.play(!Aether.items[l.name] ? 'coin' : ['rare', 'epic', 'legendary'].includes(String(Aether.items[l.name].rarity).toLowerCase()) ? 'rare' : 'loot');
        Aether.progress.add(l.name, l.amount);
        const item = Aether.items[l.name];
        Aether.combat.float(l.x, l.y - 14, '+' + l.amount + ' ' + (item ? item.name : 'Gold'), item ? Aether.RARITY[item.rarity] : '#ffd34d');
      }
    }
    this.loot = this.loot.filter(l => l.life > 0);
  },

  // Arrows, spit and spells in the air. Each player checks their own.
  updateBolts(dt, p) {
    for (const b of this.bolts) {
      b.life -= dt;
      b.x += Math.cos(b.angle) * b.a.speed * dt; b.y += Math.sin(b.angle) * b.a.speed * dt;
      if (this.map.isBlocked(b.x - 1, b.y - 2, b.x + 1, b.y, true)) b.life = 0;
      if (b.life > 0 && p.alive && Math.hypot(p.x - b.x, p.y - b.y) < b.a.width / 2 + 5) { b.life = 0; this.hitPlayer(b.m, p, b.a); }
    }
    this.bolts = this.bolts.filter(b => b.life > 0);
  },
  drawBolts(g) {
    const { oval } = Aether.art;
    for (const b of this.bolts) {
      const color = b.a.magic ? '#b05cff' : '#ffb03a';
      for (let i = 3; i > 0; i--) oval(g, color + '55', b.x - Math.cos(b.angle) * i * 5, b.y - 10 - Math.sin(b.angle) * i * 5, b.a.width / 2 - i, b.a.width / 2 - i);
      oval(g, '#1b1420', b.x, b.y - 10, b.a.width / 2 + 1, b.a.width / 2 + 1); oval(g, color, b.x, b.y - 10, b.a.width / 2, b.a.width / 2); oval(g, '#fff', b.x, b.y - 10, 2, 2);
    }
  },

  // Did the current attack hit YOU?
  react(m, dt, p) {
    const a = m.t.attacks[m.attack] || m.t.attacks[0];
    if (m.seq !== m.seen) {
      m.seen = m.seq;
      if (Math.hypot(p.x - m.x, p.y - m.y) < 180) { Aether.audio.play(a.magic || a.shape === 'bolt' ? 'spell' : 'warn', 0.15); Aether.audio.cry(m.type, m.t.boss); }
      if (a.shape === 'bolt') this.bolts.push({ m, a, x: m.x, y: m.y, angle: m.angle, life: a.range / a.speed });
      else if (a.shape === 'charge') m.armed = a.range / a.speed + 0.15;
      else {
        const cx = a.shape === 'meteor' ? m.tx : m.x, cy = a.shape === 'meteor' ? m.ty : m.y;
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy);
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - m.angle), Math.cos(Math.atan2(dy, dx) - m.angle)));
        const radius = a.shape === 'meteor' ? a.radius : a.range;
        if (d < radius + 4 && (a.shape !== 'swing' || off < a.arc / 2 + Math.atan2(5, d))) this.hitPlayer(m, p, a);
        Aether.combat.effects.push({ s: { shape: 'blast', radius: a.shape === 'swing' ? 12 : radius, color: a.magic ? '#b05cff' : '#ff6655' },
          x: a.shape === 'swing' ? m.x + Math.cos(m.angle) * a.range * 0.6 : cx, y: a.shape === 'swing' ? m.y + Math.sin(m.angle) * a.range * 0.6 : cy,
          wait: 0, life: 0.25, max: 0.25 });
      }
    }
    if (m.armed > 0) {
      m.armed -= dt;
      if (Math.hypot(p.x - m.x, p.y - m.y) < a.width / 2 + 6) { m.armed = 0; this.hitPlayer(m, p, a); }
    }
  },
  hitPlayer(m, p, a) {
    const combat = Aether.combat;
    if (!p.alive) return;
    if (a.shape === 'ring' && p.z >= 5) return combat.reward(p, 'Clean jump!');
    if (p.dodgeLeft > 0) return combat.reward(p, 'Perfect dodge!');
    // Swings and charges can be parried. Ground waves and falling magic cannot.
    if (combat.parry > 0 && (a.shape === 'swing' || a.shape === 'charge' || a.shape === 'bolt')) return combat.parried(p);
    m.hitMe = true;
    combat.hurtPlayer(p, a.damage * (this.nightBoost() ? 1.3 : 1), a.magic);
    if (m.type === 'dragon' && !p.alive && !Aether.progress.data.mark) {
      Aether.progress.data.mark = true; Aether.progress.changed(true);
      Aether.journal.toast('Cursed with the Voidmark: -10% HP, +12% damage.\nDefeat Vharzul to lift it.');
    }
  },

  think(m, dt, targets) {
    const t = m.t;
    if (m.state === 'dead') { if ((m.down -= dt) <= 0 && !this.asleep(m)) this.spawn(m); return; }
    if (this.asleep(m) && m.state !== 'chase' && m.state !== 'windup' && m.state !== 'strike') { m.state = 'dead'; m.down = 0; return; } // dawn
    m.hurt = Math.max(0, m.hurt - dt);
    m.timer -= dt;
    let p = null, distance = Infinity;
    for (const c of targets) { const d = Math.hypot(c.x - m.x, c.y - m.y); if (d < distance) { p = c; distance = d; } }
    if (m.taunted > 0 && (m.taunted -= dt) > 0 && targets.includes(m.taunter)) { p = m.taunter; distance = Math.hypot(p.x - m.x, p.y - m.y); }
    if (m.stun > 0) { // interrupted: your opening
      m.stun -= dt;
      if (m.state !== 'return') { m.state = 'recover'; m.timer = Math.max(m.stun, 0.1); }
      return;
    }
    const fromHome = Math.hypot(m.x - m.homeX, m.y - m.homeY);
    const enraged = t.boss && m.hp < m.maxHp / 2;

    if (m.state === 'idle' || m.state === 'wander') {
      const notices = p && (t.behavior === 'aggressive' ? distance < t.sight
        : t.behavior === 'territorial' && distance < t.sight && Math.hypot(p.x - m.homeX, p.y - m.homeY) < 110);
      if (p && (notices || (m.angry && distance < 220))) { m.state = 'chase'; m.timer = 0.4; return; }
      if (m.timer <= 0) {
        m.state = m.state === 'idle' ? 'wander' : 'idle';
        m.timer = 1 + Math.random() * 2;
        m.angle = fromHome > 30 ? Math.atan2(m.homeY - m.y, m.homeX - m.x) : Math.random() * 6.28;
      }
      if (m.state === 'wander') this.move(m, Math.cos(m.angle) * t.speed * 0.4 * dt, Math.sin(m.angle) * t.speed * 0.4 * dt);
    } else if (m.state === 'chase') {
      const flee = !t.unique && (t.coward || t.behavior === 'passive') && m.hp < m.maxHp * (t.coward ? 0.6 : 0.25);
      // Once you have hit it, a monster stays in the fight much longer.
      const leash = m.angry ? 520 : 260, reach = m.angry ? 320 : 230;
      if (!p || fromHome > leash || distance > reach) { m.state = 'return'; m.angry = false; return; }
      if (flee) { this.walkTo(m, m.x * 2 - p.x, m.y * 2 - p.y, t.speed * 1.3, dt); return; }
      // Bosses keep some attacks back until they are badly hurt.
      const usable = t.attacks.map((a, i) => i).filter(i => distance < t.attacks[i].range * 0.9 + 6 && (t.later === undefined || i < t.later || enraged));
      if (usable.length && m.timer <= 0) {
        m.attack = usable[Math.floor(Math.random() * usable.length)];
        m.state = 'windup'; m.timer = t.attacks[m.attack].windup * (enraged ? 0.75 : 1);
        m.angle = Math.atan2(p.y - m.y, p.x - m.x); // locked now, so you can get out of the way
        m.tx = p.x; m.ty = p.y;
      } else if (t.kite && distance < 62) this.walkTo(m, m.x * 2 - p.x, m.y * 2 - p.y, t.speed, dt); // shooters back away
      else if (distance > (t.kite ? 95 : t.r + 10)) this.walkTo(m, p.x, p.y, t.speed, dt);
    } else if (m.state === 'windup') {
      if (m.timer > 0) return;
      const a = t.attacks[m.attack];
      m.seq++;
      if (a.shape === 'charge') { m.state = 'strike'; m.timer = a.range / a.speed; }
      else { m.state = 'recover'; m.timer = enraged ? 0.5 : 0.9; }
    } else if (m.state === 'strike') {
      const a = t.attacks[m.attack];
      const moved = this.move(m, Math.cos(m.angle) * a.speed * dt, Math.sin(m.angle) * a.speed * dt);
      if (m.timer <= 0 || !moved) { m.state = 'recover'; m.timer = 0.9; }
    } else if (m.state === 'recover') { // your opening to counter
      if (m.timer <= 0) { m.state = 'chase'; m.timer = enraged ? 0.05 : 0.3; }
    } else if (m.state === 'return') {
      // Hit it again and it turns back. It heals slowly, not all at once.
      if (m.angry && p && distance < 260) { m.state = 'chase'; m.timer = 0.3; return; }
      m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.04 * dt);
      if (fromHome >= 4) {
        this.walkTo(m, m.homeX, m.homeY, t.speed * 1.2, dt);
        if ((m.stuck += dt) > 8) { m.x = m.homeX; m.y = m.homeY; m.stuck = 0; } // caught on scenery
      } else if (m.hp >= m.maxHp) { m.state = 'idle'; m.timer = 1; }
      else if (p && distance < t.sight && t.behavior === 'aggressive') { m.state = 'chase'; m.timer = 0.4; }
    }
    if (m.state !== 'return') m.stuck = 0;
  },

  // ---- sharing with other players ----
  pack() {
    return this.list.map(m => [Math.round(m.x), Math.round(m.y), Math.ceil(m.hp), this.STATES.indexOf(m.state), m.attack,
      Math.round(m.angle * 100), m.seq, Math.round(m.tx), Math.round(m.ty), Math.round(m.timer * 10)].join(',')).join(';');
  },
  unpack(text) {
    String(text).split(';').forEach((part, i) => {
      const m = this.list[i], v = part.split(',').map(Number);
      if (!m || v.length !== 10 || !v.every(Number.isFinite)) return;
      const [x, y, hp, state, attack, angle, seq, tx, ty, timer] = v, was = m.state;
      if (was === 'dead' && this.STATES[state] !== 'dead') this.spawn(m);
      if (Math.hypot(x - m.x, y - m.y) > 60) { m.x = x; m.y = y; }
      if (!m.synced) m.seen = seq;
      if (hp < m.hp) m.hurt = 0.15;
      Object.assign(m, { netX: x, netY: y, hp, state: this.STATES[state] || 'idle', attack, angle: angle / 100, seq, tx, ty, synced: true });
      if (m.state !== was || Math.abs(m.timer - timer / 10) > 0.3) m.timer = timer / 10;
      if (m.state === 'dead' && was !== 'dead') { m.down = this.respawnTime(m); if (hp <= 0) this.reward(m); }
    });
  },

  // ---- drawing ----
  drawWarnings(g) {
    for (const m of this.list) {
      if (m.state !== 'windup') continue;
      const a = m.t.attacks[m.attack] || m.t.attacks[0], done = Math.max(0, Math.min(1, 1 - m.timer / a.windup));
      const canParry = a.shape === 'swing' || a.shape === 'charge' || a.shape === 'bolt'; // gold edge = parryable
      g.save(); g.fillStyle = g.strokeStyle = a.magic ? '#b05cff' : '#ff3b30';
      if (a.shape === 'meteor') g.translate(m.tx, m.ty - 2); else g.translate(m.x, m.y - 2);
      const shape = size => {
        g.beginPath();
        if (a.shape === 'ring') g.arc(0, 0, a.range * size, 0, 6.29);
        else if (a.shape === 'meteor') g.arc(0, 0, a.radius * size, 0, 6.29);
        else if (a.shape === 'bolt') { g.rotate(m.angle); g.rect(0, -a.width / 2 - 8, a.range * size, a.width); g.rotate(-m.angle); }
        else if (a.shape === 'swing') { g.moveTo(0, 0); g.arc(0, 0, a.range * size, m.angle - a.arc / 2, m.angle + a.arc / 2); g.closePath(); }
        else { g.rotate(m.angle); g.rect(0, -a.width / 2, a.range * size, a.width); g.rotate(-m.angle); }
      };
      g.globalAlpha = 0.2; shape(1); g.fill();
      g.globalAlpha = 0.95; g.lineWidth = canParry ? 1.5 : 1; if (canParry) g.strokeStyle = '#ffd34d'; g.stroke();
      g.globalAlpha = 0.35; shape(done); g.fill();
      g.restore();
    }
  },

  drawLoot(g) {
    const { oval, rect } = Aether.art;
    for (const l of this.loot) {
      const item = Aether.items[l.name], color = item ? Aether.RARITY[item.rarity] : '#ffd34d';
      oval(g, color + '44', l.x, l.y - 2, 6, 5);
      oval(g, '#221a24', l.x, l.y - 3, 3.5, 3.5); oval(g, color, l.x, l.y - 3, 2.5, 2.5); rect(g, '#fff', l.x - 1.5, l.y - 4.5, 1, 1);
    }
  },

  // Temporary art drawn with shapes; each monster faces left or right.
  draw(g, m) {
    const { rect, oval } = Aether.art, t = performance.now() / 1000 + m.i;
    const flip = Math.cos(m.angle) < 0 ? -1 : 1, ink = '#1b1420';
    const tint = c => m.hurt > 0 ? '#ffffff' : c;
    const O = (c, x, y, rx, ry) => oval(g, tint(c), x, y, rx, ry);
    const R = (c, x, y, w, h) => rect(g, tint(c), x, y, w, h);
    const ball = (c, light, x, y, rx, ry) => { oval(g, ink, x, y, rx + 1, ry + 1); O(c, x, y, rx, ry); O(light, x - rx * 0.3, y - ry * 0.35, rx * 0.45, ry * 0.4); };
    const size = m.t.size || 1;
    oval(g, '#0004', m.x, m.y - 1, m.r + 1, m.r * 0.32);
    g.save(); g.translate(Math.round(m.x * 2) / 2, Math.round(m.y * 2) / 2); g.scale(flip * size, size);
    if (m.hurt > 0) { g.translate(-Math.abs(m.hurt) * 14, 0); g.scale(1 + m.hurt * 0.8, 1 - m.hurt * 0.8); } // flinch
    Aether.motion.monster(g, m);
    const bob = Math.round(Math.sin(t * 4) * 2) / 2;
    if (m.t.ambush && (m.state === 'idle' || m.state === 'wander')) g.globalAlpha = 0.3; // half hidden until it strikes
    if (m.t.body) Aether.bodies.draw(g, m, t, bob);
    else if (m.type === 'slime') {
      const s = m.state === 'windup' ? 2 : bob * 0.6;
      ball('#3fa9ee', '#8fd8ff', 0, -7 + s / 2, 9 + s / 2, 8 - s / 2);
      O('#2b86d0', 0, -2.5, 8, 2); R('#e6f7ff', -5, -11 + s, 2, 3); R('#e6f7ff', -3, -13 + s, 1.5, 1.5);
      R(ink, 0, -8 + s, 2, 3); R(ink, 5, -8 + s, 2, 3); R('#fff', 0, -8 + s, 1, 1); R('#fff', 5, -8 + s, 1, 1); R(ink, 2.5, -4 + s, 2, 0.5);
    } else if (m.type === 'goblin') {
      R(ink, -5, -4, 3.5, 4); R(ink, 2, -4, 3.5, 4);
      ball('#7a5232', '#a3764a', 0, -8, 5.5, 5); R('#4a2f1c', -5, -7, 10, 1.5);
      ball('#78b541', '#a6de62', 1, -18 + bob, 7.5, 6.5);
      for (const [x, s] of [[-7, -1], [9, 1]]) for (let i = 0; i < 4; i++) R(i ? '#78b541' : ink, x + s * i, -20 + bob - i * 0.8, 2, 3.5 - i * 0.7);
      R('#ffe14d', 2, -19 + bob, 2.5, 2); R('#ffe14d', 6, -19 + bob, 2, 2); R(ink, 3, -19 + bob, 1, 2); R(ink, 2, -15 + bob, 5, 1); R('#fff', 3, -15 + bob, 1, 1);
      R(ink, 6.5, -15, 4, 12); R('#8a5a34', 7.5, -14, 2, 10); ball('#6e4a2c', '#9a6c43', 8.5, -16, 3, 3.5);
    } else if (m.type === 'wolf') {
      for (const x of [-10, -5, 3, 7]) { R(ink, x, -7, 3.5, 7); R('#6f6b7c', x + 0.5, -7, 2.5, 6); }
      ball('#8a8598', '#b7b2c4', -2, -11, 11, 6.5);
      for (let i = 0; i < 4; i++) ball('#8a8598', '#b7b2c4', -13 - i * 1.5, -13 - i + bob, 3.5 - i * 0.6, 3 - i * 0.5);
      ball('#3d3947', '#6f6b7c', 6, -14, 6, 7); ball('#a39eb2', '#cfcadb', 10, -16 + bob, 5.5, 5); ball('#a39eb2', '#cfcadb', 15, -14 + bob, 3, 2.5);
      for (const x of [6, 11]) { R(ink, x, -25 + bob, 4, 6); R('#8a8598', x + 1, -23 + bob, 2, 4); }
      R('#ff5a3c', 11, -18 + bob, 2.5, 1.5); R(ink, 17, -15 + bob, 1.5, 1.5);
      for (let i = 0; i < 4; i++) R('#ff8b3c', 3 + i * 2, -22 + Math.sin(t * 9 + i) * 1.5, 1, 2);
    } else if (m.type === 'bat') {
      const flap = Math.sin(t * 14) * 5, y = -20 + bob;
      for (const s of [-1, 1]) for (let i = 1; i < 9; i++) { R(ink, s * i * 1.8 - 1, y - flap * i / 8 - 1, 2.5, 8 - i * 0.5); R('#5b4a80', s * i * 1.8 - 0.5, y - flap * i / 8, 1.5, 6 - i * 0.5); }
      ball('#46376a', '#7a66a8', 0, y + 1, 5, 5.5);
      for (const x of [-4, 2]) R(ink, x, y - 8, 2, 4);
      R('#ffdd55', -2.5, y - 1, 2, 1.5); R('#ffdd55', 1.5, y - 1, 2, 1.5); R('#fff', -1.5, y + 3, 1, 1.5); R('#fff', 1, y + 3, 1, 1.5);
    } else if (m.type === 'golem') {
      for (const x of [-9, 2]) { R(ink, x, -9, 8, 9); R('#70685e', x + 1, -8, 6, 7); }
      ball('#8c8478', '#b9b1a4', -12, -13 + bob, 5, 6); ball('#8c8478', '#b9b1a4', 0, -17, 11, 10); ball('#8c8478', '#b9b1a4', 12, -13 - bob, 5, 6);
      ball('#9d958a', '#cbc3b6', 1, -29 + bob, 6, 5); R('#63e0ee', 0, -30 + bob, 2.5, 1.5); R('#63e0ee', 4, -30 + bob, 2, 1.5);
      R('#63e0ee', -2, -20, 3, 5); R('#c9f6ff', -1, -19, 1, 3); R('#4d8a3c', -8, -25, 6, 2);
    } else if (m.type === 'crab') {
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) R(ink, s * (6 + i * 2.5) - 1, -5 + Math.sin(t * 10 + i) - i * 0.5, 2, 6);
      ball('#e0603f', '#ff9a70', 0, -8, 10, 6.5);
      for (const s of [-1, 1]) { ball('#e0603f', '#ff9a70', s * 12, -13 + bob * s, 4.5, 4); R(ink, s * 12, -18 + bob * s, 1.5, 4); }
      for (const x of [-4, 2]) { R(ink, x, -18, 2, 5); R('#fff', x - 0.5, -19, 3, 2.5); R(ink, x + 0.5, -18.5, 1, 1.5); }
    } else if (m.type === 'spirit') {
      oval(g, '#63e0ee26', 0, -18, 22, 20);
      for (const x of [-9, -4, 3, 8]) { R(ink, x, -12, 3, 12); R('#8a6a50', x + 0.5, -12, 2, 11); }
      ball('#a9805c', '#d3ad86', -1, -16, 11, 7); ball('#efe4d2', '#fff', 6, -18, 4, 6);
      ball('#a9805c', '#d3ad86', 10, -27 + bob, 5.5, 5); ball('#c9a27c', '#efe4d2', 15, -25 + bob, 3, 2.5);
      R('#8ff6ff', 11, -29 + bob, 2, 2); R(ink, 17, -26 + bob, 1.5, 1.5);
      for (const [bx, s] of [[8, -1], [12, 1]]) for (let i = 0; i < 6; i++) {
        R('#4fd6ee', bx + s * i * 1.6, -33 - i * 2.2 + bob, 2, 3); if (i % 2) R('#c9fbff', bx + s * i * 1.6 + s * 2, -36 - i * 2.2 + bob, 1.5, 4);
      }
      for (let i = 0; i < 6; i++) R('#c9fbff', Math.sin(t + i * 2) * 18, -8 - ((t * 9 + i * 9) % 34), 1, 1);
    } else if (m.type === 'thorn') {
      for (const x of [-15, -6, 5]) { R(ink, x, -8, 7, 8); R('#5d6b42', x + 1, -8, 5, 7); }
      ball('#56793f', '#83a95c', -3, -18, 17, 13);
      for (const [x, y, h] of [[-15, -27, 8], [-7, -32, 10], [2, -32, 10], [9, -26, 8]]) for (let i = 0; i < h; i += 1) { const w = 1 + i * 0.6; R(ink, x - w / 2 - 0.5, y + i - 2, w + 1, 1); R('#e5dab0', x - w / 2, y + i - 2, w, 1); }
      ball('#86a566', '#b0cc88', 16, -13 + bob, 8, 7); R('#ffcc33', 19, -16 + bob, 3, 2.5); R(ink, 20, -16 + bob, 1, 2.5); R(ink, 17, -10 + bob, 7, 1); R('#fff', 18, -10 + bob, 1.5, 2);
    } else { // Vharzul
      oval(g, '#8a3cff22', 0, -30, 46, 34);
      const flap = Math.sin(t * 3) * 6;
      for (const s of [-1, 1]) for (let i = 0; i < 24; i++) {
        const x = s * (10 + i * 1.7), y = -44 - Math.sin(i / 24 * 3.14) * 13 - flap * i / 24;
        R(ink, x - 1.5, y - 1.5, 3.5, 25 - i * 0.6); R(i % 7 ? '#4a2080' : '#8a4ad8', x - 0.5, y, 1.8, 21 - i * 0.6 + (i % 7 === 0 ? 3 : 0));
        R('#b77aff', x - 0.5, y, 1.8, 1.5);
      }
      for (let i = 0; i < 9; i++) ball('#3a2166', '#5f3aa0', -16 - i * 3, -10 + Math.sin(t * 3 + i * 0.6) * 3 + i * 0.5, 8 - i * 0.7, 6 - i * 0.55);
      for (const x of [-14, 8]) { ball('#3a2166', '#5f3aa0', x + 3, -8, 6, 8); R(ink, x, -3, 10, 4); R('#e8d9ff', x + 7, -2, 2, 3); }
      ball('#4a2a80', '#7a4cc0', 0, -22, 17, 16); for (let i = 0; i < 5; i++) O('#a87ae0', 5, -30 + i * 5, 6 - i * 0.5, 2);
      for (let i = 0; i < 4; i++) ball('#4a2a80', '#7a4cc0', 8 + i * 4, -36 - i * 5 + bob, 7, 7);
      ball('#4a2a80', '#7a4cc0', 24, -56 + bob, 9, 7.5); ball('#4a2a80', '#7a4cc0', 33, -53 + bob, 6, 4.5);
      for (let i = 0; i < 10; i++) { R('#d9c8ff', 20 - i * 1.2, -62 - i * 1.3 + bob, 3.5 - i * 0.25, 2.5); R('#b49be8', 26 - i * 0.9, -63 - i + bob, 2.5, 2); }
      R('#ff4de1', 27, -59 + bob, 4, 2.5); R('#fff', 29, -59 + bob, 1, 2.5);
      for (let i = 0; i < 4; i++) R('#fff', 30 + i * 2.5, -50 + bob, 1, 2);
      if (m.state === 'windup') oval(g, '#ff4de188', 41, -50 + bob, 4, 4);
    }
    g.restore();
  }
};

// Particles that show what something is made of: fire rises and smokes, ice shatters
// and falls, lightning forks, healing floats up, steel throws sparks.
Aether.vfx = {
  list: [], MAX: 320,

  // [colors, count, how each particle moves, how it is drawn]
  KINDS: {
    fire:      { colors: ['#ffef9a', '#ffb13d', '#ff6a2a', '#5a3a3a'], n: 18, speed: 34, lift: 46, life: 0.55, shape: 'ember' },
    ice:       { colors: ['#ffffff', '#bfeaff', '#6fc4ff'], n: 14, speed: 60, fall: 150, lift: -40, life: 0.5, shape: 'shard' },
    lightning: { colors: ['#ffffff', '#fff27a', '#9fd8ff'], n: 6, speed: 10, life: 0.22, shape: 'bolt' },
    heal:      { colors: ['#e4ffe9', '#8cffb0', '#4fd882'], n: 10, speed: 12, lift: 34, life: 0.8, shape: 'plus' },
    holy:      { colors: ['#ffffff', '#fff3a8', '#ffd34d'], n: 12, speed: 46, life: 0.45, shape: 'ray' },
    arcane:    { colors: ['#ffffff', '#d9a8ff', '#8a5cff'], n: 13, speed: 42, spin: 6, life: 0.5, shape: 'star' },
    steel:     { colors: ['#ffffff', '#ffe9b0', '#b8c4e0'], n: 7, speed: 85, fall: 160, life: 0.25, shape: 'spark' },
    crit:      { colors: ['#ffffff', '#ffd34d', '#ff8f4a'], n: 16, speed: 130, life: 0.3, shape: 'ray' },
    buff:      { colors: ['#fff3a8', '#ffb45e'], n: 9, speed: 10, lift: 48, life: 0.7, shape: 'arrow' },
    ward:      { colors: ['#e8fbff', '#8fd8ff'], n: 12, speed: 26, life: 0.55, shape: 'hex' },
    dust:      { colors: ['#e9dcc0', '#b9a888'], n: 6, speed: 26, lift: 6, life: 0.35, shape: 'puff' },
    smoke:     { colors: ['#9a8fa8', '#5d5468'], n: 14, speed: 30, lift: 22, life: 0.7, shape: 'puff' },
    level:     { colors: ['#ffffff', '#ffe14d', '#ffb13d'], n: 40, speed: 40, lift: 70, life: 1.3, shape: 'star' }
  },

  burst(x, y, kind, amount = 1) {
    const k = this.KINDS[kind] || this.KINDS.steel;
    for (let i = 0; i < Math.round(k.n * amount) && this.list.length < this.MAX; i++) {
      const a = Math.random() * Math.PI * 2, v = k.speed * (0.35 + Math.random() * 0.65);
      this.list.push({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - (k.lift || 0) * Math.random(),
        fall: k.fall || 0, spin: k.spin || 0, life: k.life * (0.6 + Math.random() * 0.4), max: k.life, shape: k.shape,
        color: k.colors[Math.floor(Math.random() * k.colors.length)], size: 1.2 + Math.random() * 2 });
    }
  },
  // A widening ring: boss phase changes and big landings.
  ring(x, y, color, radius = 70) { this.list.push({ x, y, vx: 0, vy: 0, fall: 0, spin: 0, life: 0.6, max: 0.6, shape: 'ring', color, size: radius }); },

  // Drifting life in the air around you: leaves, fireflies, snow, embers, sand, spores.
  ambient(dt) {
    const map = Aether.debug && Aether.debug.map, p = Aether.debug && Aether.debug.player;
    if (!map || !p || map.def.indoor || this.list.length > this.MAX - 60 || (this.drift = (this.drift || 0) + dt) < 0.22) return;
    this.drift = 0;
    const d = map.def, night = Aether.sky.isNight();
    const kind = d.ground === 'snow' ? [['#ffffff', '#dceeff'], 3, -4, 16, 'flake']
      : d.ground === 'ash' ? [['#ffb13d', '#ff6a2a'], 2, 0, -16, 'ember']
      : d.ground === 'sand' ? [['#e8cf9a'], 1, 38, 3, 'ember']
      : d.ground === 'mud' || d.dungeon ? [['#b9e8a0', '#9fd8c8'], 1, 0, -5, 'ember']
      : night ? [['#e9ff8a', '#c8ff9a'], 1, 0, -2, 'firefly']
      : [['#9ccc55', '#d9b84a'], 1, 9, 11, 'leaf'];
    const [colors, n, vx, vy, shape] = kind;
    for (let i = 0; i < n; i++)
      this.list.push({ x: p.x + (Math.random() - 0.5) * 420, y: p.y + (Math.random() - 0.65) * 240, vx: vx + (Math.random() - 0.5) * 10, vy: vy + (Math.random() - 0.5) * 6,
        fall: 0, spin: shape === 'firefly' || shape === 'leaf' ? 1.6 : 0, life: 2.6, max: 2.6, shape, color: colors[Math.floor(Math.random() * colors.length)], size: 0.9 + Math.random() });
  },

  update(dt) {
    this.ambient(dt);
    for (const p of this.list) {
      p.life -= dt;
      if (p.spin) { const c = Math.cos(p.spin * dt), s = Math.sin(p.spin * dt); [p.vx, p.vy] = [p.vx * c - p.vy * s, p.vx * s + p.vy * c]; }
      p.vy += p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    this.list = this.list.filter(p => p.life > 0);
  },

  draw(g) {
    g.save();
    for (const p of this.list) {
      const f = Math.max(0, p.life / p.max), { x, y, size: s } = p;
      g.globalAlpha = Math.min(1, f * 1.6); g.fillStyle = g.strokeStyle = p.color; g.lineWidth = 1;
      const line = points => { g.beginPath(); points.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); };
      switch (p.shape) {
        case 'flake': g.globalAlpha = Math.min(0.9, f * 2, (1 - f) * 4); g.fillRect(x, y, s, s); break;
        case 'leaf': g.globalAlpha = Math.min(0.9, f * 2, (1 - f) * 4); g.beginPath(); g.ellipse(x, y, s * 1.6, s * 0.8, p.life * 3, 0, 6.29); g.fill(); break;
        case 'firefly': { const glow = Math.min(1, f * 2, (1 - f) * 4) * (0.6 + 0.4 * Math.sin(p.life * 9)); g.globalAlpha = glow * 0.25; g.beginPath(); g.arc(x, y, 4, 0, 6.29); g.fill(); g.globalAlpha = glow; g.fillRect(x - 0.7, y - 0.7, 1.4, 1.4); break; }
        case 'ember': g.fillRect(x, y, s * f + 0.6, s * f + 0.6); break;
        case 'shard': g.beginPath(); g.moveTo(x, y - s * 1.8); g.lineTo(x + s * 0.7, y); g.lineTo(x, y + s * 1.8); g.lineTo(x - s * 0.7, y); g.fill(); break;
        case 'bolt': { let bx = x, by = y - 26; const pts = [[bx, by]]; for (let i = 0; i < 4; i++) { bx += (Math.random() - 0.5) * 9; by += 7; pts.push([bx, by]); } g.lineWidth = 1.5; line(pts); break; }
        case 'plus': g.fillRect(x - s, y - 0.6, s * 2, 1.2); g.fillRect(x - 0.6, y - s, 1.2, s * 2); break;
        case 'ray': line([[x, y], [x - p.vx * 0.07, y - p.vy * 0.07]]); break;
        case 'spark': line([[x, y], [x - p.vx * 0.035, y - p.vy * 0.035]]); break;
        case 'star': g.fillRect(x - s, y - 0.4, s * 2, 0.8); g.fillRect(x - 0.4, y - s, 0.8, s * 2); g.fillRect(x - 0.8, y - 0.8, 1.6, 1.6); break;
        case 'arrow': line([[x - 2, y + 2], [x, y], [x + 2, y + 2]]); line([[x, y], [x, y + 5]]); break;
        case 'hex': g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i * 1.047) * s * 1.4, y + Math.sin(i * 1.047) * s * 1.4); g.closePath(); g.stroke(); break;
        case 'puff': g.globalAlpha = f * 0.55; g.beginPath(); g.arc(x, y, s * (2 - f), 0, 6.29); g.fill(); break;
        case 'ring': g.lineWidth = 1 + 3 * f; g.beginPath(); g.ellipse(x, y, s * (1 - f) + 6, (s * (1 - f) + 6) * 0.6, 0, 0, 6.29); g.stroke(); break;
      }
    }
    g.restore();
  },

  // What a hit or cast is made of.
  element(s) {
    if (!s) return 'steel';
    if (!s.id) return s.magic ? 'arcane' : 'steel';
    return Aether.audio.element(s);
  },

  // Listens to the game, so combat code stays about the rules.
  hook() {
    const C = Aether.combat, me = () => Aether.debug && Aether.debug.player;
    const wrap = (object, name, after) => {
      const original = object[name];
      object[name] = function (...args) { const out = original.apply(this, args); after.apply(this, args); return out; };
    };
    wrap(C, 'update', dt => this.update(dt));
    wrap(C, 'drawShots', g => this.draw(g));
    wrap(C, 'load', () => { this.list = []; });
    wrap(C, 'damage', (d, s, mine) => {
      if (!mine) return;
      const last = C.numbers[C.numbers.length - 1], big = last && last.critical && Math.abs(last.x - d.x) < 8;
      this.burst(d.x, d.y - 10, this.element(s));
      if (big) this.burst(d.x, d.y - 12, 'crit');
    });
    wrap(C, 'perform', (player, kind) => {
      const s = Aether.skills[kind];
      if (!s) return;
      const e = this.element(s);
      if (e !== 'steel') this.burst(player.x, player.y - 8, e, 0.7);
      else if (s.dash) this.burst(player.x, player.y - 2, 'dust', 1.5);
    });
    wrap(C, 'parried', p => { this.burst(p.x + Math.cos(p.aim) * 12, p.y - 12 + Math.sin(p.aim) * 12, 'crit'); this.ring(p.x, p.y - 8, '#ffe9a8', 40); });
    // Projectiles leave a trail of what they are made of.
    let tick = 0;
    wrap(C, 'update', () => {
      if (++tick % 3) return;
      for (const shot of C.shots) { const e = this.element(shot.s); if (e !== 'steel') this.burst(shot.x, shot.y - 12, e, 0.09); }
      // Area spells burst as they land.
      for (const fx of C.effects) if (fx.wait <= 0 && !fx.shown && fx.s.id) { fx.shown = true; this.burst(fx.x, fx.y - 6, this.element(fx.s), 1.6); if (fx.s.delay) this.ring(fx.x, fx.y, fx.s.color, fx.s.radius); }
    });
    wrap(Aether.audio, 'play', name => {
      const p = me();
      if (!p) return;
      if (name === 'level') { this.burst(p.x, p.y - 10, 'level'); this.ring(p.x, p.y, '#ffe14d', 60); }
      else if (name === 'dodge') this.burst(p.x, p.y - 2, 'dust');
      else if (name === 'land') this.burst(p.x, p.y - 1, 'dust', 0.8);
      else if (name === 'whiff') this.burst(p.x, p.y - 14, 'smoke', 0.3);
      else if (name === 'heal') this.burst(p.x, p.y - 8, 'heal');
      else if (name === 'buff') this.burst(p.x, p.y - 4, 'buff');
    });
  }
};
Aether.vfx.hook();

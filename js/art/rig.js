// The hero as a puppet: head, torso, scarf, two arms and two legs that move on their own.
// Parts are cut from the village picture. All numbers here are in that picture's pixels,
// with (0, 0) at the feet.
const HeroRig = (() => {
  const LAYERS = ['hair', 'skin', 'eyes', 'scarf', 'outfit', 'pants', 'boots'];
  const images = {}, waiting = [], composed = new Map();
  let left = 0;
  function load(base = '') {
    for (const name of ['', ...LAYERS.map(l => '_' + l)]) {
      const img = images[name] = new Image(), url = base + 'hero' + name + '.png';
      let tries = 0; left++;
      img.onload = () => { if (!--left) waiting.splice(0).forEach(f => f()); };
      img.onerror = () => { if (++tries < 8) setTimeout(() => { img.src = url + '?again=' + tries; }, 700 * tries); };
      img.src = url;
    }
  }
  const ready = () => left === 0 && !!images[''];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // Colored copies of every part for one look. 'dress' can draw extras onto a finished part.
  function parts(look = {}, dress) {
    const picks = LAYERS.filter(k => look[k] && look[k][0] === '#');
    const key = picks.map(k => k + look[k]).join() + (look.head || '') + (look.extra || '') + (look.mark || '') + (look.scarf || '') + (look.hairStyle || '') + (look.faceShape || '') + (look.style || '');
    let set = composed.get(key);
    if (set) return set;
    set = {};
    for (const view in HERO_RIG_DATA.parts) {
      set[view] = {};
      for (const [name, info] of Object.entries(HERO_RIG_DATA.parts[view])) {
        if (name === 'foot') continue;
        const [x, y, w, h] = info.r, c = canvas(w, h), g = c.getContext('2d');
        g.drawImage(images[''], x, y, w, h, 0, 0, w, h);
        for (const k of picks) {
          const layer = images['_' + k], t = canvas(w, h), tg = t.getContext('2d');
          tg.drawImage(layer, x, y, w, h, 0, 0, w, h);
          tg.globalCompositeOperation = 'multiply'; tg.fillStyle = look[k]; tg.fillRect(0, 0, w, h);
          tg.globalCompositeOperation = 'destination-in'; tg.drawImage(layer, x, y, w, h, 0, 0, w, h);
          g.drawImage(t, 0, 0);
        }
        if (name === 'head' && Aether.heads.custom(look)) { g.clearRect(0, 0, w, h); g.drawImage(Aether.heads.make(view, look), 0, 0); }
        // without a scarf, take its stray ends off the head too
        if (name === 'head' && !Aether.outfits.showsScarf(look) && !Aether.heads.custom(look)) {
          g.save(); g.beginPath(); // only round the edges, never across the face
          g.rect(53, 0, w, h); g.rect(0, 53, 18, h); g.rect(49, 53, w, h); if (view === 'back') g.rect(0, 0, 16, h); g.clip('nonzero');
          g.globalCompositeOperation = 'destination-out';
          for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) g.drawImage(images._scarf, x, y, w, h, i, j, w, h);
          g.restore();
          if (view === 'back') g.clearRect(0, 39, 9, 9);
        }
        if (dress) dress(g, view, name, info);
        // clothes are drawn fresh for the chosen outfit; the scarf only goes with some
        const clothed = Aether.outfits.part(view, name, info, look);
        if (name === 'tail' && !Aether.outfits.showsScarf(look)) g.clearRect(0, 0, w, h);
        set[view][name] = clothed || c;
      }
    }
    if (composed.size > 200) composed.clear();
    composed.set(key, set);
    return set;
  }

  const clamp = v => Math.max(0, Math.min(1, v));
  const out = v => 1 - (1 - clamp(v)) ** 3;
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  function view(aim) {
    const c = Math.cos(aim), s = Math.sin(aim), back = s < -0.55;
    // the front drawing looks a little to the left, so mirror it to look right
    return { view: back ? 'back' : 'front', flip: back ? c < -0.3 : c > 0.25, sideways: Math.abs(c) > 0.6 };
  }
  const rest = (info) => Math.atan2(info.hand[1] - info.p[1], info.hand[0] - info.p[0]);

  // Where every part should be right now.
  function target(s, v) {
    const P = () => ({ x: 0, y: 0, r: 0 });
    const q = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, lean: 0, torso: 1, head: P(), tail: P(), armL: P(), armR: P(), legL: P(), legR: P(), arm: null, weapon: null };
    const t = s.t || 0, data = HERO_RIG_DATA.parts[v.view];
    const aim = s.aim === undefined ? Math.PI / 2 : s.aim;
    const local = v.flip ? Math.PI - aim : aim;           // the aim as seen before mirroring
    const ux = Math.cos(local), uy = Math.sin(local);

    // breathing
    const b = Math.sin(t * 2.6);
    q.torso = 1 + b * 0.018; q.head.y = Math.sin(t * 2.6 - 0.7) * 1.1;
    q.armL.r = b * 0.05; q.armR.r = -b * 0.05; q.tail.r = Math.sin(t * 1.9) * 0.09;

    if (s.moving) {
      const p = s.phase || 0, sn = Math.sin(p), cs = Math.cos(p), run = s.run ? 1 : 0;
      q.y = -Math.abs(cs) * (3 + run * 2);
      q.head.y = Math.sin(p * 2 - 0.9) * 1.2; q.head.r = sn * 0.025;
      if (v.sideways) { // legs stride and arms swing the other way
        q.legL = { x: sn * 6, y: -Math.max(0, cs) * 9, r: -sn * (0.55 + run * 0.2) };
        q.legR = { x: -sn * 6, y: -Math.max(0, -cs) * 9, r: sn * (0.55 + run * 0.2) };
        q.armL.r = sn * (0.85 + run * 0.35); q.armR.r = sn * (0.85 + run * 0.35);
        q.armL.x = sn * 3; q.armR.x = -sn * 3;
        q.lean = -0.07 - run * 0.08;
      } else {          // walking toward or away: knees lift in turn
        q.legL = { x: 0, y: -Math.max(0, sn) * 9, r: Math.max(0, sn) * 0.1 };
        q.legR = { x: 0, y: -Math.max(0, -sn) * 9, r: -Math.max(0, -sn) * 0.1 };
        q.armL.r = -sn * 0.3; q.armR.r = -sn * 0.3;
        q.armL.y = sn * 2.5; q.armR.y = -sn * 2.5;
        q.x = sn * 1.2;
      }
      q.tail.r = -0.35 - run * 0.15 + Math.sin(p * 2) * 0.16;
    }

    // standing still for a while: look about, stretch, shift weight
    if (!s.moving && !s.action && !s.work && !s.air) {
      const cycle = (t + (s.seed || 0)) % 9;
      if (cycle > 3 && cycle < 4.8) { const e = Math.sin((cycle - 3) / 1.8 * Math.PI); q.head.x += Math.sin((cycle - 3) * 3.5) * 3 * e; q.head.r += Math.sin((cycle - 3) * 3.5) * 0.1 * e; }
      if (cycle > 7 && cycle < 8.4) { const e = Math.sin((cycle - 7) / 1.4 * Math.PI); q.armL.r += 1.7 * e; q.armR.r -= 1.7 * e; q.head.y -= 2 * e; q.sy *= 1 + 0.035 * e; }
    }
    // what villagers do while they stand about
    if (s.work && !s.moving) {
      const c = t + (s.seed || 0);
      if (s.work === 'hammer') {
        const u = (c * 1.3) % 1, lift = u < 0.7 ? smooth(u / 0.7) : 1 - out((u - 0.7) / 0.18);
        q.armR.r = -0.3 - 2.3 * lift; q.armR.y = -5 * lift; q.lean += 0.08 - 0.14 * lift; q.head.y += 2 - 2 * lift; q.sy *= 0.98 + 0.03 * lift;
      }
      if (s.work === 'wave') { q.armR.r = -2.5 + Math.sin(c * 9) * 0.4; q.armR.x = 3; q.armR.y = -4; q.head.r = Math.sin(c * 4.5) * 0.06; }
      if (s.work === 'hop') { const u = (c * 1.5) % 2, e = u < 1 ? Math.sin(u * Math.PI) : 0; q.y -= 9 * e; q.legL.y = q.legR.y = -4 * e; q.armL.r += 1.3 * e; q.armR.r -= 1.3 * e; q.sy *= 1 + 0.04 * e; }
      if (s.work === 'lookout') { const u = Math.sin(c * 0.8); q.head.x += u * 3.5; q.head.r += u * 0.07; q.tail.r += u * 0.05; }
      if (s.work === 'sweep') { const u = Math.sin(c * 2.6); q.armR.r = -0.5 + u * 0.6; q.armL.r = -0.9 + u * 0.5; q.lean += 0.08 + u * 0.05; q.x += u * 2; }
      if (s.work === 'chat') { const u = Math.sin(c * 3.1); q.armL.r += Math.max(0, u) * 1.1; q.armL.y -= Math.max(0, u) * 3; q.head.y += Math.abs(Math.sin(c * 6)) * 1.4; }
    }

    if (s.air > 0) {
      const up = s.rising ? 1 : 0.55;
      q.legL = { x: -2, y: -10 * up, r: 0.5 * up }; q.legR = { x: 2, y: -7 * up, r: -0.4 * up };
      q.armL.r = 1.5 * up; q.armR.r = -1.5 * up; q.sy = 1 + 0.05 * up; q.sx = 1 - 0.03 * up;
      q.head.y = s.rising ? 1.5 : -1.5; q.tail.r = s.rising ? 0.5 : -0.8;
    }
    if (s.land > 0) { const e = Math.sin(s.land * Math.PI); q.sy *= 1 - 0.14 * e; q.sx *= 1 + 0.1 * e; q.legL.x -= 4 * e; q.legR.x += 4 * e; }

    const k = s.k || 0;
    const heavy = ['greatsword', 'axe', 'mace'].includes(s.weapon), ranged = ['bow', 'crossbow'].includes(s.weapon), magic = ['staff', 'spellbook'].includes(s.weapon);
    const swinging = s.action === 'attack' || s.action === 'skill';
    const side = ux >= 0 ? 1 : -1, lead = ux > 0.3 ? 'armR' : 'armL', other = lead === 'armR' ? 'armL' : 'armR';
    const point = (name, angle) => wrap(angle - rest(data[name]));
    if (swinging && ranged) {
      // raise, draw the string back, loose, and take the kick
      const lift = smooth(k / 0.22), pull = smooth((k - 0.12) / 0.34), loose = out((k - 0.5) / 0.1), back = smooth((k - 0.72) / 0.28), on = lift * (1 - back);
      q[lead].r = point(lead, local) * on; q[lead].x = ux * 9 * on; q[lead].y = uy * 7 * on - 5 * on;
      q[other].r = point(other, local) * on; q[other].x = (ux * (10 - 16 * pull + 5 * loose)) * on; q[other].y = (uy * (8 - 12 * pull) - 6) * on;
      q.arm = lead; q.x -= ux * (3 * pull + 4 * loose * (1 - back)); q.lean -= side * 0.1 * pull * (1 - back);
      q.legL.x -= 5 * on; q.legR.x += 5 * on; q.head.x += ux * 2 * on; q.sy *= 1 - 0.03 * pull * (1 - loose);
    } else if (swinging && magic) {
      // lift the focus high, then throw the spell forward
      const lift = smooth(k / 0.36), push = out((k - 0.36) / 0.2), back = smooth((k - 0.68) / 0.32), on = 1 - back;
      const up = -Math.PI / 2 + side * 0.25;
      q[lead].r = point(lead, up + wrap(local - up) * push) * lift * on;
      q[lead].x = ux * 12 * push * on; q[lead].y = (-10 * lift * (1 - push) + uy * 8 * push) * on;
      q[other].r = -side * 1.2 * lift * on; q.arm = lead;
      q.x += ux * (-3 * lift + 9 * push) * on; q.lean += side * (-0.12 * lift * (1 - push) + 0.16 * push) * on; q.head.y -= 2 * lift * (1 - push);
    } else if (swinging && s.action === 'skill') {
      // leap and bring the weapon down
      const wind = smooth(k / 0.3), hit = out((k - 0.42) / 0.18), back = smooth((k - 0.72) / 0.28), on = 1 - back;
      const up = -Math.PI / 2 - side * 0.7;
      const air = Math.sin(clamp((k - 0.12) / 0.46) * Math.PI);
      q[lead].r = point(lead, up + wrap(local + side * 0.6 - up) * hit) * wind * on; q[lead].x = ux * 12 * hit * on; q[lead].y = (-12 * wind * (1 - hit) + 4 * hit) * on;
      q[other].r = point(other, up) * 0.7 * wind * (1 - hit); q.arm = lead;
      q.y -= 20 * air; q.x += ux * mix(-4 * wind, 14, hit) * on; q.y += uy * 8 * hit * on;
      q.lean += side * (-0.22 * wind * (1 - hit) + 0.3 * hit) * on;
      q.legL.y -= 9 * air; q.legR.y -= 5 * air; q.legL.x -= 6 * hit * on; q.legR.x += 6 * hit * on;
      const slam = Math.sin(clamp((k - 0.56) / 0.2) * Math.PI); q.sy *= 1 - 0.13 * slam; q.sx *= 1 + 0.1 * slam;
    } else if (swinging) {
      const name = s.hand ? (s.hand > 0 ? 'armR' : 'armL') : ux > 0.3 ? 'armR' : 'armL', arm = q[name];
      const way = s.swing || 1, wide = heavy ? 2.6 : 1.7, windEnd = heavy ? 0.42 : 0.28;
      const wind = smooth(k / windEnd), hit = out((k - windEnd) / (heavy ? 0.18 : 0.24)), back = smooth((k - (heavy ? 0.7 : 0.62)) / (heavy ? 0.3 : 0.38));
      const thrust = s.thrust;
      let a = thrust ? local : local + way * mix(-wide * wind, wide * 0.8, hit);
      const base = rest(data[name]);
      arm.r = wrap(a - base) * (1 - back) + arm.r * back;
      if (k < windEnd) arm.r = wrap(a - base) * wind;
      const reach = thrust ? mix(-9 * wind, 16, hit) : mix(-2 * wind, 9, hit);
      arm.x = ux * reach * (1 - back); arm.y = uy * reach * (1 - back) - 3 * (1 - back) * wind;
      q.arm = name;
      const off = name === 'armR' ? q.armL : q.armR, sgn = name === 'armR' ? 1 : -1;
      off.r = sgn * (0.9 * hit - 0.3 * wind) * (1 - back);
      const go = (mix(-4 * wind, 11, hit)) * (1 - back);   // the whole body steps in behind the blade
      q.x += ux * go; q.y += uy * go * 0.6 + wind * (1 - hit) * 3;
      q.lean += (ux >= 0 ? 1 : -1) * (mix(-0.16 * wind, 0.2, hit)) * (1 - back);
      q.sy *= 1 - 0.07 * wind * (1 - hit) + 0.04 * hit * (1 - back); q.sx *= 1 + 0.05 * wind * (1 - hit);
      q.head.x += ux * hit * 3 * (1 - back); q.head.r += way * mix(-0.1 * wind, 0.12, hit) * (1 - back);
      const front = ux >= 0 ? q.legR : q.legL; front.x += ux * 8 * hit * (1 - back); front.y -= Math.sin(clamp((k - 0.2) / 0.35) * Math.PI) * 6;
      const hind = ux >= 0 ? q.legL : q.legR; hind.x -= ux * 5 * hit * (1 - back); hind.r += (ux >= 0 ? 0.35 : -0.35) * hit * (1 - back);
      q.tail.r = -0.2 - 0.9 * Math.sin(clamp((k - 0.2) / 0.6) * Math.PI);
      if (heavy) { const lift = wind * (1 - hit), slam = Math.sin(clamp((k - 0.55) / 0.22) * Math.PI); q.y -= 6 * lift; arm.y -= 6 * lift; q.sy *= 1 - 0.1 * slam; q.sx *= 1 + 0.08 * slam; q.head.y += 3 * slam; }
      if (s.weapon === 'daggers') { // the second blade follows the first
        const again = out((k - 0.46) / 0.2), off2 = name === 'armR' ? 'armL' : 'armR';
        q[off2].r = point(off2, local - way * mix(-1.5, 1.2, again)) * smooth((k - 0.3) / 0.16) * (1 - back);
        q[off2].x = ux * 11 * again * (1 - back); q[off2].y = uy * 9 * again * (1 - back);
      }
    }
    if (s.action === 'cheer') {
      const hop = Math.abs(Math.sin(k * Math.PI * 3)), on = smooth(k / 0.12) * (1 - smooth((k - 0.85) / 0.15));
      q.armL.r = 2.6 * on; q.armR.r = -2.6 * on; q.armL.y = q.armR.y = -5 * on;
      q.y -= 11 * hop * on; q.legL.y -= 5 * hop * on; q.legR.y -= 5 * hop * on; q.head.y -= 2 * on; q.sy *= 1 + 0.03 * hop;
    }
    if (s.action === 'cast') {
      const gather = smooth(k / 0.45), push = out((k - 0.45) / 0.2), back = smooth((k - 0.75) / 0.25);
      for (const [name, side] of [['armL', -1], ['armR', 1]]) {
        const a = local + side * mix(1.5, 0.22, push);
        q[name].r = wrap(a - rest(data[name])) * gather * (1 - back);
        const reach = mix(-4, 12, push) * gather * (1 - back);
        q[name].x = (ux * reach + side * 8 * (gather - push)) * (1 - back) ; q[name].y = uy * reach - 14 * gather * (1 - push) * (1 - back);
      }
      q.x += ux * mix(-6 * gather, 5, push) * (1 - back);
      q.y += -5 * gather * (1 - push);
      q.lean += (ux >= 0 ? 1 : -1) * mix(-0.18 * gather, 0.12, push) * (1 - back);
      q.head.y -= 2 * gather * (1 - push); q.tail.r = -0.7 * gather + Math.sin(t * 30) * 0.1 * (1 - back);
      q.legL.x -= 4 * gather * (1 - back); q.legR.x += 4 * gather * (1 - back);
    }
    if (s.action === 'parry') {
      const up = out(k * 3), name = ux > 0.3 ? 'armR' : 'armL';
      q[name].r = wrap(local - 0.5 - rest(data[name])) * up; q[name].x = ux * 8 * up; q[name].y = uy * 6 * up - 5 * up;
      q.arm = name; q.sy *= 0.95; q.legL.x -= 5 * up; q.legR.x += 5 * up; q.lean -= (ux >= 0 ? 0.08 : -0.08) * up;
    }
    if (s.action === 'dodge') { // a full tumble
      const e = Math.sin(clamp(k) * Math.PI), dir = ux >= 0 ? 1 : -1;
      q.rot = dir * Math.PI * 2 * smooth((k - 0.08) / 0.84);
      q.y = -18 * e; q.sy = 1 - 0.14 * e;
      q.legL = { x: 4 * e, y: -14 * e, r: -0.9 * e }; q.legR = { x: -4 * e, y: -14 * e, r: 0.9 * e };
      q.armL = { x: 6 * e, y: 4 * e, r: -0.9 * e }; q.armR = { x: -6 * e, y: 4 * e, r: 0.9 * e };
      q.head.y = 8 * e; q.tail.r = -0.8 * e;
    }
    if (s.action === 'hurt') { const e = Math.sin(clamp(k) * Math.PI); q.lean -= (ux >= 0 ? 0.25 : -0.25) * e; q.head.r -= 0.25 * e; q.armL.r += 0.8 * e; q.armR.r -= 0.8 * e; q.x -= ux * 6 * e; }
    if (s.action === 'dead') { q.rot = 1.55; q.y = 24; q.armL.r = 1.2; q.armR.r = -1.2; q.head.r = 0.2; }
    return q;
  }

  // Ease from the last pose toward the new one, so nothing ever snaps.
  function ease(memory, q, dt, fast) {
    const prev = memory.pose, f = 1 - Math.exp(-dt * (fast ? 55 : 18));
    if (prev && memory.view === q.view && memory.flip === q.flip) {
      for (const n of ['head', 'tail', 'armL', 'armR', 'legL', 'legR']) {
        q[n].x = mix(prev[n].x, q[n].x, f); q[n].y = mix(prev[n].y, q[n].y, f); q[n].r = prev[n].r + wrap(q[n].r - prev[n].r) * f;
      }
      for (const n of ['x', 'y', 'sx', 'sy', 'lean', 'torso']) q[n] = mix(prev[n], q[n], f);
    }
    memory.pose = q; memory.view = q.view; memory.flip = q.flip;
    return q;
  }

  // Draw at (0,0) = feet. 'memory' is one object per character. 'held' draws the weapon:
  // held(g, x, y, angle), in picture pixels, already mirrored for you.
  function draw(g, set, memory, s, held) {
    const v = view(s.aim === undefined ? Math.PI / 2 : s.aim);
    const q = target(s, v); q.view = v.view; q.flip = v.flip;
    const now = s.t || 0, dt = Math.max(0, Math.min(0.1, now - (memory.t === undefined ? now - 1 : memory.t)));
    memory.t = now;
    ease(memory, q, dt || 0.016, !!s.action);
    const data = HERO_RIG_DATA.parts[v.view], art = set[v.view], [fx, fy] = data.foot;
    const part = (name, m, extraY = 0) => {
      const info = data[name], px = info.p[0] - fx, py = info.p[1] - fy;
      g.save();
      g.translate(px + m.x, py + m.y + extraY); g.rotate(m.r);
      if (s.kit) Aether.folk.behind(g, v.view, name, s.kit);
      g.drawImage(art[name], info.o[0] - info.p[0] + (art[name].dx || 0), info.o[1] - info.p[1] + (art[name].dy || 0));
      if (s.kit) Aether.folk.over(g, v.view, name, s.kit);
      if (s.chest && name.startsWith('arm')) { g.fillStyle = '#17121f'; g.fillRect(-7, -5, 14, 12); g.fillStyle = s.chest; g.fillRect(-5, -3, 10, 8); g.fillStyle = '#fff8'; g.fillRect(-5, -3, 10, 2); }
      if (s.helm && name === 'head') { g.fillStyle = '#17121f'; g.fillRect(-27, -30, 50, 9); g.fillStyle = s.helm; g.fillRect(-25, -28, 46, 5); if (v.view === 'front') { g.fillStyle = '#fff'; g.fillRect(-6, -28, 5, 5); } }
      g.restore();
    };
    const weaponName = q.arm || (data.armR.p[0] < data.armL.p[0] ? 'armR' : 'armL');
    const weapon = () => {
      if (!held) return;
      if (s.both) hold(weaponName === 'armR' ? 'armL' : 'armR', false);
      hold(weaponName, !!q.arm);
    };
    const hold = (name, swinging) => {
      const info = data[name], m = q[name], a = m.r + rest(info);
      const len = Math.hypot(info.hand[0] - info.p[0], info.hand[1] - info.p[1]);
      const hx = info.p[0] - fx + m.x + Math.cos(a) * len, hy = info.p[1] - fy + m.y + Math.sin(a) * len;
      held(g, hx, hy, swinging ? a : null, info.p[0] - fx);
    };

    g.save();
    g.scale(v.flip ? -1 : 1, 1);
    g.translate(q.x, q.y);
    if (q.rot) { g.translate(0, -46); g.rotate(q.rot); g.translate(0, 46); }
    g.scale(q.sx, q.sy);
    const behind = s.aim !== undefined && Math.sin(s.aim) < -0.35;
    const cape = () => {
      if (!s.cape) return;
      const sway = q.tail.r * 14;
      g.beginPath(); g.moveTo(-12, -38); g.lineTo(12, -38); g.lineTo(23 + sway, -7); g.lineTo(-23 + sway, -7); g.closePath();
      g.fillStyle = s.cape; g.fill(); g.strokeStyle = '#17121f'; g.lineWidth = 3; g.stroke();
    };
    if (v.view === 'front') cape();
    part('legL', q.legL); part('legR', q.legR);
    // everything above the hips leans and breathes together
    g.translate(0, -22); g.rotate(q.lean); g.scale(1, q.torso); g.translate(0, 22);
    const raised = s.action === 'cast' || s.action === 'cheer' || s.work === 'wave';
    const striking = q.arm;
    if (behind) { weapon(); if (striking) part(striking, q[striking]); }
    if (v.view === 'front') part('tail', q.tail);
    for (const n of ['armL', 'armR']) if (n !== striking && !raised) part(n, q[n]);
    part('torso', { x: 0, y: 0, r: 0 });
    if (v.view === 'back') { cape(); part('tail', q.tail); }
    part('head', q.head);
    if (raised) { part('armL', q.armL); part('armR', q.armR); }
    if (!behind) { if (striking) part(striking, q[striking]); weapon(); }
    g.restore();
    return q;
  }

  return { load, ready, parts, draw, view, whenReady: f => ready() ? f() : waiting.push(f), tall: () => HERO_RIG_DATA.tall };
})();

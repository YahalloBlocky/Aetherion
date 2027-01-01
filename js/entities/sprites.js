// Chibi characters, built in layers from an "appearance" object and painted by code.
// Each frame is 40 x 52 game units, painted at 4 pixels per unit.
(function () {
  const colors = list => list.map(([label, value]) => ({ label, value }));
  const words = list => list.map(v => ({ label: v[0].toUpperCase() + v.slice(1), value: v }));
  const cloth = colors([['Red', '#c0353b'], ['Blue', '#2f55a8'], ['Green', '#3f8a5a'], ['Purple', '#6a449c'],
    ['Gold', '#d29b35'], ['White', '#e8e4da'], ['Black', '#2c2a38']]);
  Aether.lookOptions = {
    art: [{ label: 'Class art', value: 'class' }, { label: 'Custom', value: 'custom' }],
    body: [{ label: 'Slim', value: 'slim' }, { label: 'Broad', value: 'broad' }],
    skin: colors([['Light', '#f6c9a4'], ['Fair', '#ffdfc6'], ['Tan', '#dca070'], ['Brown', '#a86d46'], ['Deep', '#734732']]),
    hairStyle: words(['spiky', 'short', 'long', 'ponytail', 'shaved']),
    hair: colors([['Black', '#2a2533'], ['Brown', '#73432b'], ['Blond', '#e8c15a'], ['Ginger', '#cf6430'], ['Silver', '#d3d6e2'], ['Teal', '#2f9c95'], ['Violet', '#6e4aa8']]),
    eyes: colors([['Blue', '#3566c4'], ['Brown', '#7a4220'], ['Green', '#1f8a4c'], ['Red', '#b52e2e'], ['Violet', '#7a3cb0']]),
    outfit: words(['adventurer', 'coat', 'tunic', 'vest', 'robe', 'armor']),
    shirt: colors([['Black', '#2c2a38'], ['Blue', '#2f55a8'], ['Red', '#c0353b'], ['Green', '#3f8a5a'], ['Purple', '#6a449c'], ['Gold', '#d29b35'], ['White', '#e8e4da']]),
    pants: colors([['Slate', '#3d3a52'], ['Brown', '#6e4f35'], ['Navy', '#283660'], ['Olive', '#545c35'], ['Black', '#25232e']]),
    accessory: words(['scarf', 'none', 'headband', 'glasses', 'cape', 'hood']),
    trim: cloth
  };
})();
Aether.defaultAppearance = Object.fromEntries(Object.entries(Aether.lookOptions).map(([k, c]) => [k, c[0].value]));

Aether.sprites = {
  DIRECTIONS: ['down', 'up', 'left', 'right'],
  W: 40, H: 52, FOOT: 48,   // picture size and where the feet are, in game units
  RES: 4,                   // picture pixels per game unit
  WALK: 8, IDLE: 4,         // animation frames
  INK: '#1a1224',

  // Pictures are painted the first time they are needed, then kept.
  build(look) { return { look, cache: new Map() }; },
  get(sheet, dir, anim, i, noArm) {
    const key = dir + anim + i + (noArm ? 'x' : '');
    let c = sheet.cache.get(key);
    if (!c) sheet.cache.set(key, c = this.paint(sheet.look, dir, anim, i, noArm));
    return c;
  },
  // A standing picture, for menus and villagers.
  frame(look, dir, i = 0) { return this.paint(look, dir, i ? 'walk' : 'idle', i, false); },
  // Draw a picture so the feet are at (x, y).
  place(g, image, x, y) {
    const smooth = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = true;
    g.drawImage(image, x - this.W / 2, y - this.FOOT, this.W, this.H);
    g.imageSmoothingEnabled = smooth;
  },

  // Lighten (amount > 0) or darken a color.
  shade(color, amount) {
    const n = parseInt(color.slice(1), 16);
    const mix = v => Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount));
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => mix(v).toString(16).padStart(2, '0')).join('');
  },

  // ---- small drawing helpers ----
  // points: [x, y] = straight line, [cx, cy, x, y] = curve.
  path(g, points) {
    g.beginPath(); g.moveTo(points[0][0], points[0][1]);
    for (const p of points.slice(1)) p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(p[0], p[1]);
    g.closePath();
  },
  // A filled shape with a dark outline around it.
  shape(g, points, fill, line = 1.1) {
    this.path(g, points);
    if (line) { g.strokeStyle = this.INK; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); }
    g.fillStyle = fill; g.fill();
  },
  flat(g, points, fill) { this.path(g, points); g.fillStyle = fill; g.fill(); },
  ball(g, x, y, rx, ry, fill, line = 1.1) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29);
    if (line) { g.strokeStyle = this.INK; g.lineWidth = line; g.stroke(); }
    g.fillStyle = fill; g.fill();
  },
  // A rounded limb from one point to another.
  limb(g, x1, y1, x2, y2, width, color) {
    g.lineCap = 'round';
    for (const [c, w] of [[this.INK, width + 1.1], [color, width], [this.shade(color, 0.22), width * 0.35]]) {
      g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
    }
  },

  // Everything the outfit decides about colors.
  colors(look) {
    const gear = k => Aether.items && Aether.items[look[k]];
    const kind = look.outfit, top = gear('gc') ? gear('gc').color : look.shirt;
    const white = '#eeeaf6';
    return {
      top, pants: gear('gl') ? gear('gl').color : look.pants,
      boots: gear('gf') ? gear('gf').color : kind === 'armor' ? '#aab3c8' : '#4a3040',
      jacket: kind === 'adventurer' ? white : kind === 'armor' ? '#c3ccdf' : top,
      sleeve: kind === 'adventurer' ? white : kind === 'armor' ? '#8f9ab3' : top,
      cap: gear('gh') ? gear('gh').color : null,
      weapon: gear('gw') ? gear('gw').weapon : null
    };
  },

  // One picture. Coordinates: (0, 0) is between the feet, up is negative.
  paint(look, dir, anim, i, noArm) {
    const c = document.createElement('canvas');
    c.width = this.W * this.RES; c.height = this.H * this.RES;
    const g = c.getContext('2d');
    g.scale(this.RES, this.RES); g.translate(this.W / 2, this.FOOT);
    if (dir === 'right') g.scale(-1, 1); // right is the mirror of left
    const walk = anim === 'walk', phase = i / (walk ? this.WALK : this.IDLE) * Math.PI * 2;
    const p = {
      look, col: this.colors(look), side: dir === 'left' || dir === 'right', back: dir === 'up', noArm,
      swing: walk ? Math.sin(phase) : 0,
      bob: walk ? -Math.abs(Math.sin(phase)) * 1.1 + 0.3 : -(1 - Math.cos(phase)) * 0.35,
      wave: Math.sin(phase + 1), wide: look.body === 'broad' ? 1.1 : 0, moving: walk
    };
    if (!p.back) this.cloak(g, p);
    this.legs(g, p);
    this.body(g, p);
    if (p.back) this.cloak(g, p);
    this.head(g, p);
    this.scarf(g, p);
    this.arms(g, p);
    return c;
  },

  // Cape: hangs behind and streams when you walk.
  cloak(g, p) {
    if (p.look.accessory !== 'cape') return;
    const col = p.look.trim, y = -18 + p.bob, flow = p.moving ? 2.5 : 0, w = p.wave * (p.moving ? 1.8 : 0.7);
    const pts = p.side
      ? [[0, y], [5, y + 1], [8 + flow, -12, 9 + flow * 2 + w, -3 - flow], [4 + flow, -5], [1, -2, -1, -6]]
      : [[-6, y], [6, y], [11 + w, -10, 9.5 + w, -2], [4, -4.5, 0, -1.5], [-4, -4.5, -9.5 - w, -2], [-11 - w, -10, -6, y]];
    this.shape(g, pts, col);
    this.flat(g, p.side ? [[3, y + 3], [7 + flow, -10], [7 + flow + w, -5], [3, -7]] : [[1, y + 4], [6 + w, -5], [2, -4], [-2, -10]], this.shade(col, -0.28));
  },

  legs(g, p) {
    const { col } = p, robe = p.look.outfit === 'robe';
    const legs = p.side ? [[1.2, -p.swing * 4.5, -1], [-1.2, p.swing * 4.5, 1]] : [[-3, 0, -1], [3, 0, 1]];
    for (const [hip, reach, which] of legs) {
      const lift = Math.max(0, which * p.swing) * (p.side ? 2 : 2.6);
      const x = hip + reach, foot = -1.6 - lift;
      if (!robe) this.limb(g, hip, -10 + p.bob, x, foot - 2, 3.4 + p.wide * 0.5, col.pants);
      // boot with a toe and a cuff
      const toe = p.side ? -1.6 : 0;
      this.shape(g, [[x - 2.2, foot - 3.4], [x + 2.2, foot - 3.4], [x + 2.4, foot + 1.2], [x + toe - 2.8, foot + 1.4], [x + toe - 2.6, foot - 0.4], [x - 2.2, foot - 1]], col.boots);
      this.flat(g, [[x - 2.2, foot - 3.4], [x + 2.2, foot - 3.4], [x + 2.2, foot - 2.3], [x - 2.2, foot - 2.3]], this.shade(col.boots, 0.35));
    }
  },

  body(g, p) {
    const { col, look } = p, kind = look.outfit, y = p.bob, s = (c, a) => this.shade(c, a);
    const w = (p.side ? 3.6 : 5.6) + p.wide, flow = p.moving ? p.wave * 1.2 : p.wave * 0.3;
    const trim = look.trim;
    // long parts first: coat tails, robe skirt
    if (kind === 'robe') {
      this.shape(g, [[-w, -11 + y], [w, -11 + y], [w + 2.4 + flow * 0.4, -1.6], [0, -0.6, -w - 2.4 + flow * 0.4, -1.6]], col.top);
      this.flat(g, [[w * 0.2, -10 + y], [w, -10 + y], [w + 2 + flow * 0.4, -2.2], [w * 0.5, -1.4]], s(col.top, -0.25));
      this.flat(g, [[-w - 2 + flow * 0.4, -3], [w + 2 + flow * 0.4, -3], [w + 2.3, -1.9], [0, -1, -w - 2.3, -1.9]], trim);
      if (!p.back) this.flat(g, p.side ? [[-w, -11 + y], [-w + 1.2, -11 + y], [-w - 0.6, -2], [-w - 2, -2]] : [[-0.9, -11 + y], [0.9, -11 + y], [1.2, -1.4], [-1.2, -1.4]], trim);
    }
    if (kind === 'adventurer' || kind === 'coat') {
      const tail = sign => {
        this.shape(g, [[sign * w * 0.35, -11 + y], [sign * w, -11 + y], [sign * (w + 2) + flow, -3.5], [sign * (w * 0.6) + flow, -4.5]], col.jacket);
        this.flat(g, [[sign * w * 0.4, -10 + y], [sign * w * 0.6, -10 + y], [sign * w * 0.8 + flow, -4.5], [sign * w * 0.6 + flow, -4.6]], trim);
      };
      if (p.side) tail(1); else { tail(-1); tail(1); }
    }
    // torso: narrow waist, wider shoulders
    const torso = [[-w, -18.5 + y], [0, -20.5 + y, w, -18.5 + y], [w * 0.74, -10 + y], [-w * 0.74, -10 + y]];
    const under = kind === 'adventurer' || kind === 'vest' || kind === 'coat' ? '#2b2740' : col.jacket;
    this.shape(g, torso, p.back ? col.jacket : under);
    if (kind === 'adventurer' || kind === 'coat' || kind === 'vest') {
      const lapel = (sign, inner) => {
        this.flat(g, [[sign * w, -18.5 + y], [sign * inner, -19 + y], [sign * (inner - 0.3), -13 + y], [sign * w * 0.76, -10.4 + y]], col.jacket);
        this.flat(g, [[sign * inner, -19 + y], [sign * (inner + 1), -18.8 + y], [sign * (inner + 0.6), -11 + y], [sign * (inner - 0.3), -13 + y]], trim);
      };
      if (!p.back) { if (p.side) lapel(-1, 0.6); else { lapel(-1, 1.6); lapel(1, 1.6); } }
      else this.flat(g, [[-0.5, -18 + y], [0.5, -18 + y], [0.5, -11 + y], [-0.5, -11 + y]], trim);
    }
    if (kind === 'tunic' && !p.back) {
      this.flat(g, [[-2, -19.6 + y], [2, -19.6 + y], [0, -15 + y]], '#e9e2d0');
      this.limb(g, -w * 0.8, -17.5 + y, w * 0.6, -11.5 + y, 1.1, '#7a4c2e'); // strap
    }
    if (kind === 'armor') {
      this.flat(g, [[-w * 0.8, -18 + y], [-w * 0.2, -18.5 + y], [-w * 0.4, -12 + y], [-w * 0.7, -12 + y]], '#f4f7ff');
      this.flat(g, [[w * 0.45, -18.5 + y], [w * 0.95, -17.5 + y], [w * 0.7, -10.6 + y], [w * 0.4, -10.6 + y]], '#7d879f');
      this.shape(g, [[-2.2, -16.5 + y], [2.2, -16.5 + y], [2.6, -5], [0, -3.5], [-2.6, -5]], col.top, 0.8);
      this.ball(g, 0, -14 + y, 1.2, 1.2, '#f2cf6a', 0.5);
      for (const sign of p.side ? [1] : [-1, 1]) this.shape(g, [[sign * w * 0.45, -10.5 + y], [sign * (w + 0.8), -10.5 + y], [sign * (w + 1.2), -6.5], [sign * w * 0.6, -6]], '#aab3c8', 0.8);
    }
    // side shading, belt and buckle
    this.flat(g, [[w * 0.55, -18.6 + y], [w, -18.4 + y], [w * 0.74, -10.2 + y], [w * 0.45, -10.2 + y]], 'rgba(20,10,40,0.22)');
    this.shape(g, [[-w * 0.82, -11.8 + y], [w * 0.82, -11.8 + y], [w * 0.8, -9.6 + y], [-w * 0.8, -9.6 + y]], '#4b2d22', 0.6);
    if (!p.back) this.ball(g, p.side ? -w * 0.5 : 0, -10.7 + y, 1.1, 0.9, '#f2cf6a', 0.5);
  },

  head(g, p) {
    const { look, col } = p, y = p.bob - 27.5, s = (c, a) => this.shade(c, a);
    const hair = look.hair, light = s(hair, 0.32), dark = s(hair, -0.35), style = look.hairStyle, skin = look.skin;
    const flow = p.wave * (p.moving ? 0.9 : 0.35);
    if (style === 'long' && !p.back) this.shape(g, [[-8, y - 2], [8, y - 2], [10 + flow, y + 11], [5, y + 9], [0, y + 12, -5, y + 9], [-10 + flow, y + 11]], dark);
    if (style === 'ponytail' && !p.back) this.shape(g, [[4, y - 5], [13 + flow, y - 2, 11 + flow * 2, y + 11], [8, y + 4, 4, y + 1]], dark);
    // face
    if (!p.side) for (const x of [-7.6, 7.6]) this.ball(g, x, y + 1.5, 1.3, 1.8, skin, 0.8);
    this.shape(g, p.side
      ? [[-7, y - 6], [3, y - 9, 7, y - 2], [7, y + 4, 2, y + 6], [-2, y + 8.6, -5, y + 6.4], [-7.6, y + 4, -7.2, y + 1.5], [-8.4, y + 0.6], [-7.2, y - 1.2]]
      : [[-7.6, y - 4], [0, y - 10, 7.6, y - 4], [7.8, y + 3, 4.6, y + 6], [0, y + 9.6, -4.6, y + 6], [-7.8, y + 3, -7.6, y - 4]], p.back ? dark : skin);
    if (!p.back) {
      this.flat(g, p.side ? [[-6, y - 2], [5, y - 3], [5, y - 0.6], [-6, y - 0.2]] : [[-7, y - 3], [7, y - 3], [7, y - 0.8], [-7, y - 0.8]], s(skin, -0.14)); // fringe shadow
      this.face(g, p, y);
    }
    this.hair(g, p, y, { hair, light, dark, style, flow });
    if (look.accessory === 'headband') {
      this.shape(g, [[-8.2, y - 4.6], [0, y - 6.4, 8.2, y - 4.6], [8.2, y - 2.6], [0, y - 4.4, -8.2, y - 2.6]], look.trim, 0.7);
      this.shape(g, [[6.8, y - 3.8], [11 + flow, y - 3, 12 + flow * 2, y + 2], [8, y - 1]], s(look.trim, -0.2), 0.7);
    }
    if (look.accessory === 'glasses' && !p.back) {
      g.strokeStyle = '#e4ecff'; g.lineWidth = 0.55;
      for (const x of p.side ? [-6.2] : [-5.6, 1]) g.strokeRect(x, y - 0.6, 4.6, 3.8);
      if (!p.side) { g.beginPath(); g.moveTo(-1, y + 1); g.lineTo(1, y + 1); g.stroke(); }
    }
    if (look.accessory === 'hood') this.hood(g, p, y);
    if (col.cap) {
      this.shape(g, [[-9, y - 4], [-7, y - 13, 0, y - 13.4], [7, y - 13, 9, y - 4], [0, y - 6.6, -9, y - 4]], col.cap);
      this.flat(g, [[-5, y - 11], [0, y - 12.6, 3, y - 11.6], [-3, y - 9]], s(col.cap, 0.3));
    }
  },

  face(g, p, y) {
    const { look } = p, iris = look.eyes, s = (c, a) => this.shade(c, a);
    for (const x of p.side ? [-4.6] : [-3.5, 3.5]) {
      const w = p.side ? 1.6 : 1.95;
      this.flat(g, [[x - w, y + 0.2], [x, y - 1, x + w, y + 0.2], [x + w * 0.8, y + 3], [x, y + 3.8, x - w * 0.8, y + 3]], '#fff');
      this.ball(g, x, y + 1.7, w * 0.72, 1.85, iris, 0);
      this.ball(g, x, y + 2, w * 0.36, 1.05, s(iris, -0.65), 0);
      this.ball(g, x - 0.45, y + 0.9, 0.52, 0.6, '#fff', 0);
      this.ball(g, x + 0.5, y + 2.7, 0.26, 0.3, '#fff', 0);
      g.strokeStyle = this.INK; g.lineCap = 'round'; g.lineWidth = 0.95; // lashes
      g.beginPath(); g.moveTo(x - w - 0.2, y + 0.3); g.quadraticCurveTo(x, y - 1.5, x + w + 0.2, y + 0.3); g.stroke();
      g.lineWidth = 0.55; g.strokeStyle = s(look.hair, -0.3); // brow
      const d = x < 0 ? 1 : -1;
      g.beginPath(); g.moveTo(x - w * d, y - 2.6); g.lineTo(x + w * d, y - 2); g.stroke();
    }
    g.strokeStyle = s(look.skin, -0.45); g.lineWidth = 0.55;
    g.beginPath(); g.moveTo(p.side ? -6.4 : -1, y + 5.6); g.quadraticCurveTo(p.side ? -5.4 : 0, y + 6.2, p.side ? -4.4 : 1, y + 5.6); g.stroke();
    for (const x of p.side ? [-3] : [-5.4, 5.4]) this.ball(g, x, y + 4.2, 1.2, 0.65, 'rgba(235,100,110,0.3)', 0);
  },

  hair(g, p, y, o) {
    const { hair, light, dark, style, flow } = o;
    if (style === 'shaved') {
      this.shape(g, [[-8, y - 2], [-8, y - 10, 0, y - 10.4], [8, y - 10, 8, y - 2], [5, y - 6], [0, y - 7.4, -5, y - 6]], this.shade(hair, 0.08), 0.9);
      return;
    }
    let pts;
    if (p.back) {
      pts = style === 'spiky'
        ? [[-8, y + 4], [-11.5, y + 1], [-9, y - 2], [-12, y - 5], [-8, y - 7], [-9.5, y - 12], [-4, y - 10.5], [-2, y - 14], [2, y - 11], [7, y - 13.5], [7, y - 9], [12, y - 8], [9, y - 4], [11.5, y], [8.5, y + 2], [9, y + 6], [4, y + 4], [2, y + 7.4], [-2, y + 4.6], [-6, y + 7]]
        : [[-8.6, y + 3], [-10, y - 12, 0, y - 12], [10, y - 12, 8.6, y + 3], [4, y + 7, 0, y + 6], [-4, y + 7, -8.6, y + 3]];
    } else if (p.side) {
      pts = style === 'spiky'
        ? [[-7.6, y + 1], [-10.5, y - 3], [-8, y - 5], [-10, y - 9], [-4, y - 9.4], [-3, y - 14], [1.5, y - 11], [8, y - 13], [7, y - 8.4], [13, y - 6], [8.6, y - 3], [11.5, y + 2], [7.6, y + 1.6], [8, y + 7], [4, y + 3], [3, y - 2], [0.6, y - 4.6], [-1.6, y - 1], [-2.6, y - 5], [-5.4, y - 2.4]]
        : [[-7.8, y + 0.6], [-10, y - 12, 0, y - 11.6], [10, y - 11, 8.6, y + 2], [7, y + 6, 3, y + 5], [3, y - 3], [-3, y - 3, -7.8, y + 0.6]];
    } else {
      pts = style === 'spiky'
        ? [[-8, y + 5.6], [-9, y], [-12.5, y - 2], [-9, y - 5], [-11, y - 9.6], [-6, y - 9], [-5, y - 14], [-0.6, y - 11], [3.6, y - 14.4], [5, y - 10.6], [10.6, y - 11], [9, y - 6.4], [12.5, y - 3], [9, y - 1], [9, y + 5], [6.6, y], [5.4, y - 3.4], [3.6, y + 0.4], [2, y - 4.6], [0.4, y - 0.4], [-2, y - 4.8], [-4, y - 0.8], [-5, y - 3.6], [-6.8, y + 0.6]]
        : [[-8.2, y + (style === 'short' ? 2 : 6)], [-10.6, y - 12.4, 0, y - 12], [10.6, y - 12.4, 8.2, y + (style === 'short' ? 2 : 6)], [6, y - 3], [3.6, y - 1.8], [1, y - 4.4], [-2.4, y - 1], [-4.4, y - 4], [-6.4, y - 0.6]];
    }
    this.shape(g, pts, hair);
    // a band of shine and a few strands
    this.flat(g, p.side ? [[-6, y - 7.6], [0, y - 10.6, 6, y - 8.4], [0, y - 8.4, -4, y - 6]] : [[-7, y - 6.6], [-2, y - 11.4, 5, y - 9.6], [0, y - 8.8, -5.4, y - 5.4]], light);
    g.strokeStyle = dark; g.lineWidth = 0.7; g.lineCap = 'round';
    for (const x of [-4, 1, 5]) { g.beginPath(); g.moveTo(x * 0.6, y - 9); g.quadraticCurveTo(x, y - 6, x + (x < 0 ? -1.4 : 1.4), y - 3.6); g.stroke(); }
    if (p.back && style === 'long') this.shape(g, [[-8, y - 1], [8, y - 1], [9.5 + flow, y + 14], [4, y + 12], [0, y + 15, -4, y + 12], [-9.5 + flow, y + 14]], hair);
    if (style === 'ponytail') {
      if (p.back) { this.shape(g, [[-3, y - 1], [3, y - 1], [4 + flow, y + 6, 1 + flow * 2, y + 14], [-4, y + 7, -3, y - 1]], hair); }
      this.ball(g, p.back ? 0 : 6.5, y - (p.back ? 1 : 7), 1.8, 1.2, '#f2cf6a', 0.6);
    }
  },

  hood(g, p, y) {
    const cloth = p.look.trim, s = (c, a) => this.shade(c, a);
    if (p.back) {
      this.shape(g, [[-10.5, y + 7], [-12.5, y - 14, 0, y - 14.5], [12.5, y - 14, 10.5, y + 7], [0, y + 11, -10.5, y + 7]], cloth);
      this.flat(g, [[-1, y - 12], [1, y - 12], [0.6, y + 8], [-0.6, y + 8]], s(cloth, -0.3));
    } else if (p.side) {
      this.shape(g, [[-9, y - 3], [-8, y - 15, 2, y - 14], [13, y - 12, 11, y + 4], [8, y + 9], [1.5, y + 7], [4, y, 2, y - 5], [-2, y - 9, -9, y - 3]], cloth);
      this.flat(g, [[4, y - 11], [10, y - 6, 9, y + 3], [7, y - 3]], s(cloth, -0.3));
    } else {
      this.shape(g, [[-9, y + 8], [-13, y - 13, 0, y - 14.6], [13, y - 13, 9, y + 8], [6.4, y + 6], [8.6, y - 8, 0, y - 8.4], [-8.6, y - 8, -6.4, y + 6]], cloth);
      this.flat(g, [[-9, y - 7], [-6, y - 12.6, 0, y - 13], [-7, y - 8.6]], s(cloth, 0.28));
    }
  },

  // Scarf: wraps the neck, with a tail that flutters behind.
  scarf(g, p) {
    if (p.look.accessory !== 'scarf') return;
    const col = p.look.trim, y = p.bob - 19.6, lift = p.moving ? 3 : 0, w = p.wave * (p.moving ? 2 : 0.8), s = (c, a) => this.shade(c, a);
    const tail = p.side ? [[2, y], [9, y - 1, 13 + lift + w, y + 5 - lift], [11 + lift, y + 7 - lift], [8, y + 3, 3, y + 2.4]]
      : p.back ? [[-3, y], [3, y], [6 + w, y + 7, 4 + w * 1.5, y + 13 - lift], [1 + w, y + 11], [-1, y + 12 - lift, -2, y + 5]]
        : [[3.4, y + 1], [8, y + 2, 10 + w + lift, y + 9 - lift], [7.6 + w, y + 8.4 - lift], [6 + w, y + 11 - lift, 3, y + 5]];
    this.shape(g, tail, col);
    this.shape(g, [[-6, y - 1.6], [0, y + 0.6, 6, y - 1.6], [6.4, y + 1.4], [0, y + 4.6, -6.4, y + 1.4]], col, 0.8);
    this.flat(g, [[-5, y + 0.2], [0, y + 2.2, 5, y + 0.2], [0, y + 1.2, -5, y + 0.2]], s(col, 0.28));
  },

  arms(g, p) {
    const { col, look } = p, y = p.bob, out = 5.6 + p.wide;
    const weapon = col.weapon, mitts = weapon === 'gauntlets';
    // [shoulder x, hand x, hand y, is the weapon hand]
    const arms = p.side ? [[0.6, -0.8 + p.swing * 4.2, -9.4 + y - Math.abs(p.swing), true]]
      : [[-out, -out - 1.6, -9.6 + y - p.swing * 1.8, false], [out, out + 1.6, -9.6 + y + p.swing * 1.8, true]];
    for (const [sx, hx, hy, main] of arms) {
      if (p.noArm === 'both' || (main && p.noArm)) continue;
      if (main && weapon && !mitts) this.held(g, p, hx, hy, weapon);
      this.limb(g, sx, -17 + y, hx, hy, 2.9 + p.wide * 0.4, col.sleeve);
      this.limb(g, sx + (hx - sx) * 0.72, -17 + y + (hy + 17 - y) * 0.72, hx, hy, 3, look.outfit === 'armor' ? '#dbe2f0' : look.trim);
      if (mitts) { this.ball(g, hx, hy + 1, 2.6, 2.5, '#c9d1e3'); this.flat(g, [[hx - 2.2, hy - 0.4], [hx + 2.2, hy - 0.4], [hx + 2.2, hy + 0.5], [hx - 2.2, hy + 0.5]], '#f2cf6a'); }
      else this.ball(g, hx, hy + 0.6, 1.6, 1.6, look.outfit === 'armor' ? '#c9d1e3' : look.skin, 0.8);
      if (weapon === 'daggers' && !main) this.held(g, p, hx, hy, weapon);
    }
    if (look.outfit === 'armor') for (const [sx] of arms) {
      this.ball(g, sx, -17.2 + y, 3.4, 2.9, '#d5dcec');
      this.flat(g, [[sx - 2.6, -16.6 + y], [sx + 2.6, -16.6 + y], [sx + 2, -15.6 + y], [sx - 2, -15.6 + y]], '#f2cf6a');
      this.ball(g, sx - 1, -18.2 + y, 1.1, 0.8, '#fff', 0);
    }
    if (weapon === 'bulwark') { // the shield goes on the other arm
      const x = p.side ? (p.back ? 4 : -4.5) : -out - 1.6;
      g.save(); g.translate(x, -11 + y); this.shield(g); g.restore();
    }
  },

  // A weapon resting in the hand.
  held(g, p, x, y, type) {
    const angles = { greatsword: 0.95, axe: 1, crossbow: 0.35, spellbook: 0, sword: 0.95, bulwark: 0.95, mace: 1, daggers: 1.25, spear: -1.5, staff: -1.55, bow: 0 };
    g.save(); g.translate(x, y + 0.6);
    let a = angles[type] ?? 1.9;
    if (p.side) a = type === 'spear' || type === 'staff' ? -1.75 : type === 'bow' ? Math.PI : 0.55;
    else if (x < 0) a = Math.PI - a;
    g.rotate(a);
    if (['sword', 'bulwark', 'mace', 'axe'].includes(type)) g.scale(0.72, 0.85);
    if (type === 'greatsword') g.scale(0.62, 0.9);
    this.weapon(g, type); g.restore();
  },

  shield(g) {
    this.shape(g, [[-4.6, -6], [0, -8, 4.6, -6], [4.6, 1, 0, 6.4], [-4.6, 1, -4.6, -6]], '#dbe2f0', 1.3);
    this.flat(g, [[-3.2, -4.9], [0, -6.2, 3.2, -4.9], [3, 0.6, 0, 4.5], [-3, 0.6, -3.2, -4.9]], '#3f67b8');
    this.flat(g, [[0, -5.6], [1.2, -1.4], [0, 3.4], [-1.2, -1.4]], '#f2cf6a');
    this.flat(g, [[-3, -2], [0, -0.8], [3, -2], [0, -2.9]], '#f2cf6a');
  },

  // Weapons are held at (0,0) and point right.
  weapon(g, type) {
    const S = (pts, c, l = 0.9) => this.shape(g, pts, c, l), F = (pts, c) => this.flat(g, pts, c), B = (x, y, r, c, l = 0.8) => this.ball(g, x, y, r, r, c, l);
    const grip = (from, to) => S([[from, -0.9], [to, -0.9], [to, 0.9], [from, 0.9]], '#6b4030', 0.7);
    if (type === 'sword' || type === 'bulwark') {
      grip(-4, 2); B(-4.6, 0, 1.2, '#f2cf6a');
      S([[2.6, -2], [17, -1.7], [22, 0], [17, 1.7], [2.6, 2]], '#dfe8fb');
      F([[3, 0], [21.4, 0], [17, 1.4], [3, 1.7]], '#9fb2d8'); F([[4, -0.35], [17, -0.3], [17, 0.3], [4, 0.35]], '#6fb8ff');
      S([[1.4, -4], [3, -4], [3.4, 0], [3, 4], [1.4, 4]], '#f2cf6a', 0.7); B(2.4, 0, 0.9, '#e8405c', 0.5);
    } else if (type === 'greatsword') {
      grip(-6, 2); B(-6.8, 0, 1.5, '#f2cf6a');
      S([[3, -3.4], [23, -3], [30, 0], [23, 3], [3, 3.4]], '#c9d3ea'); F([[4, 0], [29, 0], [23, 2.5], [4, 2.9]], '#8796bd'); F([[5, -0.8], [22, -0.7], [22, 0.7], [5, 0.8]], '#ff8f6b');
      S([[1.4, -6], [3.6, -6], [4.2, 0], [3.6, 6], [1.4, 6]], '#f2cf6a', 0.7); B(2.7, 0, 1.1, '#3f6fd0', 0.5);
    } else if (type === 'axe') {
      S([[-4, -0.9], [17, -0.9], [17, 0.9], [-4, 0.9]], '#8a5a3c', 0.7); grip(-4, 2);
      S([[11, -1], [10, -8], [15, -6], [20, -8], [21, -3], [19, 0], [17, -1]], '#c9d3ea'); F([[11.5, -6.8], [15, -5], [19.6, -6.8], [15, -3.5]], '#eef3ff');
      S([[13, 0.8], [17, 0.8], [16, 4.5], [14, 4.5]], '#9aa6c4', 0.7); B(15, 0, 1.2, '#f2cf6a', 0.5);
    } else if (type === 'crossbow') {
      S([[-4, -1.4], [12, -1.2], [12, 1.2], [-4, 1.8]], '#8a5a3c', 0.8);
      for (const [c, w] of [[this.INK, 2.8], ['#b9793f', 1.6]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(5, -9); g.quadraticCurveTo(14, -3, 11, 0); g.quadraticCurveTo(14, 3, 5, 9); g.stroke(); }
      g.strokeStyle = '#eef3ff'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(5, -9); g.lineTo(2, 0); g.lineTo(5, 9); g.stroke();
      F([[2, -0.4], [14, -0.4], [14, 0.4], [2, 0.4]], '#f2cf6a'); S([[13, -1.6], [16.5, 0], [13, 1.6]], '#e6ecfa', 0.5);
    } else if (type === 'spellbook') {
      S([[0, -6], [9, -5], [9, 6], [0, 5]], '#3f4fa8', 1); F([[1.2, -4.6], [7.8, -3.9], [7.8, 4.6], [1.2, 3.9]], '#f2ead2');
      F([[1.2, -4.6], [3, -4.4], [3, 4.1], [1.2, 3.9]], '#3f4fa8'); B(5.6, 0.2, 1.7, '#8fe3ff', 0.5);
      g.fillStyle = 'rgba(140,220,255,0.3)'; g.beginPath(); g.arc(5, 0, 8, 0, 6.29); g.fill();
    } else if (type === 'daggers') {
      grip(-2.6, 1.4); S([[1.6, -1.6], [8, -1.2], [11.5, 0], [8, 1], [1.6, 1.6]], '#e4ecff'); F([[2, 0], [11, 0], [8, 0.9], [2, 1.3]], '#b79cf0');
      S([[0.8, -2.6], [2, -2.6], [2, 2.6], [0.8, 2.6]], '#8a5cff', 0.6);
    } else if (type === 'spear') {
      S([[-13, -0.75], [19, -0.75], [19, 0.75], [-13, 0.75]], '#8a5a3c', 0.7);
      S([[18.6, -2.6], [26, -0.6], [29, 0], [26, 0.6], [18.6, 2.6], [20.6, 0]], '#e4ecff'); F([[21, 0], [28, 0], [19.4, 2]], '#8fd8ff');
      S([[16.4, -1.4], [18.6, -1.4], [18.6, 1.4], [16.4, 1.4]], '#3f6fd0', 0.6); F([[17, 1], [15, 4.6], [18.4, 1.6]], '#e8405c');
    } else if (type === 'staff') {
      S([[-9, -0.8], [15, -0.8], [15, 0.8], [-9, 0.8]], '#8a5a3c', 0.7);
      g.strokeStyle = '#f2cf6a'; g.lineWidth = 1.3; g.beginPath(); g.arc(19, 0, 4.2, 0.75, 5.5); g.stroke();
      B(19, 0, 2.6, '#8fd8ff'); B(18.2, -0.8, 0.9, '#fff', 0); F([[13.4, -1.8], [15.4, -1.8], [15.4, 1.8], [13.4, 1.8]], '#f2cf6a');
      g.fillStyle = 'rgba(140,200,255,0.3)'; g.beginPath(); g.arc(19, 0, 5.6, 0, 6.29); g.fill();
    } else if (type === 'mace') {
      grip(-3, 4); S([[4, -0.8], [13, -0.8], [13, 0.8], [4, 0.8]], '#c9a45c', 0.7);
      B(16, 0, 4, '#f2cf6a'); B(16, 0, 1.7, '#fff6cf', 0); for (const a of [0, 1.57, 3.14, 4.71]) B(16 + Math.cos(a) * 4.6, Math.sin(a) * 4.6, 1, '#fff3b0', 0.6);
    } else if (type === 'bow') {
      for (const [c, w] of [[this.INK, 2.8], ['#b9793f', 1.7]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -12); g.quadraticCurveTo(7, -9, 3, -2); g.lineTo(3, 2); g.quadraticCurveTo(7, 9, -3, 12); g.stroke(); }
      g.strokeStyle = '#eef3ff'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(-3, -12); g.lineTo(-3, 12); g.stroke();
      S([[2.2, -2.2], [4.6, -2.2], [4.6, 2.2], [2.2, 2.2]], '#3f8a5a', 0.6);
    } else if (type === 'gauntlets') { B(9, 0, 3.6, '#c9d1e3', 1); F([[5.8, -2.8], [7.4, -3], [7.4, 3], [5.8, 2.8]], '#f2cf6a'); B(10, -1, 1, '#fff', 0); }
    else B(9, 0, 2.2, '#f6c9a4', 0.8); // bare fist
  },

  // A larger anime-style face for the top-left corner and conversations.
  portrait(look) {
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const g = c.getContext('2d'), s = (col, a) => this.shade(col, a), ink = '#1b1420';
    const shape = (fill, points, line = ink, w = 2) => {
      g.beginPath(); g.moveTo(points[0][0], points[0][1]);
      for (const p of points.slice(1)) p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p);
      g.closePath(); g.fillStyle = fill; g.fill();
      if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); }
    };
    const sky = g.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, '#3b5ea8'); sky.addColorStop(1, '#172344');
    g.fillStyle = sky; g.fillRect(0, 0, 96, 96);
    const hair = look.hair, long = look.hairStyle === 'long' || look.hairStyle === 'ponytail';
    if (long) shape(s(hair, -0.3), [[20, 30], [6, 90], [34, 80], [62, 80], [90, 90], [76, 30]]);
    // shoulders and collar
    const coat = look.outfit === 'adventurer' ? '#ece9f2' : look.shirt;
    shape(coat, [[4, 96], [14, 76, 34, 68], [62, 68], [82, 76, 92, 96]]);
    shape(look.shirt, [[34, 70], [48, 96], [62, 70]]);
    if (look.accessory === 'scarf' || look.accessory === 'cape') shape(look.trim, [[24, 66], [48, 82, 72, 66], [76, 76], [48, 92, 20, 76]]);
    // neck, face, ears
    shape(s(look.skin, -0.18), [[39, 56], [39, 72], [57, 72], [57, 56]], null);
    shape(look.skin, [[23, 40], [18, 38, 19, 46], [20, 55, 27, 52]]); shape(look.skin, [[73, 40], [78, 38, 77, 46], [76, 55, 69, 52]]);
    shape(look.skin, [[24, 26], [72, 26], [73, 48, 66, 60], [56, 70, 48, 72], [40, 70, 30, 60], [23, 48, 24, 26]]);
    // eyes, brows, nose, mouth
    for (const [x, d] of [[34, -1], [62, 1]]) {
      shape('#fff', [[x - 8, 44], [x, 39, x + 8, 44], [x + 6, 52], [x - 6, 52]], null);
      g.fillStyle = look.eyes; g.beginPath(); g.ellipse(x, 47, 4.6, 6, 0, 0, 6.29); g.fill();
      g.fillStyle = s(look.eyes, -0.6); g.beginPath(); g.ellipse(x, 48, 2.2, 3.4, 0, 0, 6.29); g.fill();
      g.fillStyle = '#fff'; g.fillRect(x - 3, 42.5, 3, 3); g.fillRect(x + 1.5, 49, 1.5, 1.5);
      g.strokeStyle = ink; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 9, 43); g.quadraticCurveTo(x, 37, x + 9, 43); g.stroke();
      g.strokeStyle = s(hair, -0.2); g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 8 * d, 34); g.lineTo(x + 8 * d, 32); g.stroke();
    }
    g.strokeStyle = s(look.skin, -0.35); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(49, 54); g.lineTo(47, 57); g.stroke(); g.beginPath(); g.moveTo(43, 63); g.quadraticCurveTo(48, 65, 53, 63); g.stroke();
    // hair over the face
    if (look.hairStyle === 'shaved') shape(s(hair, 0.1), [[23, 34], [22, 8, 48, 10], [74, 8, 73, 34], [48, 18, 23, 34]]);
    else if (look.hairStyle === 'spiky')
      shape(hair, [[18, 52], [19, 38], [8, 36], [19, 28], [10, 16], [27, 18], [28, 3], [41, 12], [52, 0], [58, 11], [74, 4], [72, 18], [89, 18], [79, 29], [90, 40], [78, 39], [78, 52], [70, 34], [66, 45], [60, 27], [52, 42], [46, 25], [36, 44], [34, 29], [25, 43]]);
    else shape(hair, [[18, long ? 62 : 48], [14, 8, 48, 8], [82, 8, 78, long ? 62 : 48], [69, 30], [62, 38], [56, 24], [42, 36], [38, 26], [27, 40]]);
    if (look.hairStyle !== 'shaved') { g.strokeStyle = s(hair, 0.4); g.lineWidth = 2; g.beginPath(); g.moveTo(30, 18); g.quadraticCurveTo(46, 9, 66, 17); g.stroke(); }
    if (look.accessory === 'hood') shape(look.trim, [[12, 70], [6, 26, 30, 6], [48, -4, 66, 6], [90, 26, 84, 70], [72, 66], [78, 30, 48, 20], [18, 30, 24, 66]]);
    if (look.accessory === 'headband') shape(look.trim, [[21, 28], [48, 22, 75, 28], [75, 33], [48, 27, 21, 33]]);
    if (look.accessory === 'glasses') { g.strokeStyle = '#dfe8fa'; g.lineWidth = 1.8; g.strokeRect(24, 40, 20, 14); g.strokeRect(52, 40, 20, 14); g.beginPath(); g.moveTo(44, 45); g.lineTo(52, 45); g.stroke(); }
    return c;
  }
};

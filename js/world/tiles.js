// Pixel art painted by code, at twice the detail of the game's grid.
// To use real image files later, replace these functions: nothing else changes.
Aether.art = {
  DETAIL: 2,   // art pixels per game unit
  canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    return [c, g];
  },
  // Draw a picture made with canvas() at its size in game units.
  draw(g, image, x, y) { g.drawImage(image, x, y, image.width / 2, image.height / 2); },
  rect(g, color, x, y, w = 1, h = 1) { g.fillStyle = color; g.fillRect(x, y, w, h); },
  oval(g, color, cx, cy, rx, ry = rx) {   // pixelated ellipse
    g.fillStyle = color;
    for (let y = -ry; y < ry; y += 0.5) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((y + 0.25) / ry) ** 2)) * 2) / 2;
      g.fillRect(cx - half, cy + y, half * 2, 0.5);
    }
  },
  noise(x, y, n = 0) {
    const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }
};

Aether.tiles = {
  BASE: { grass: '#63ae48', flower: '#63ae48', path: '#d2b27c', cobble: '#a98f73', water: '#2f86cf', sand: '#e8d399',
    rock: '#8c8478', cave: '#4a4452', ruin: '#7d8a76', snow: '#dfe8ee', plank: '#9a6c43',
    ash: '#5a504e', mud: '#6e6248', moss: '#4a6a4c', brick: '#8a8478', lava: '#d8481c', swamp: '#4a6a3c' },

  ground(g, type, tx, ty, px, py) {
    const { rect, noise } = Aether.art;
    rect(g, this.BASE[type], px, py, 16, 16);
    const r = i => noise(tx, ty, i);
    if (type === 'cobble') {
      for (let row = 0; row < 3; row++) {
        const shift = (row % 2) * 4;
        for (let x = -shift; x < 16; x += 8) {
          const left = Math.max(0, x), w = Math.min(16, x + 7.5) - left, y = py + row * 5.33;
          if (w <= 0) continue;
          const shade = ['#dcc7a2', '#d0b791', '#e6d4b0'][Math.floor(noise(tx * 4 + x, ty * 3 + row) * 3)];
          rect(g, shade, px + left, y, w, 4.5);
          rect(g, '#f3e6c8', px + left + 0.5, y, Math.max(0, w - 1), 0.5);
          rect(g, '#bfa47e', px + left, y + 4, w, 0.5);
        }
      }
    } else if (type === 'water') {
      for (let i = 0; i < 4; i++) rect(g, i % 2 ? '#62b6ee' : '#1f6cb4', px + r(i) * 10, py + r(i + 7) * 15, 3 + r(i + 3) * 3, 0.5);
    } else if (type === 'grass' || type === 'flower') {
      for (let i = 0; i < 14; i++) rect(g, ['#57a040', '#72bd52', '#6ab64c'][i % 3], px + r(i) * 15, py + r(i + 20) * 15, 1, 0.5);
      if (r(40) > 0.55) {
        const x = px + 2 + r(41) * 10, y = py + 5 + r(42) * 8;
        for (let i = 0; i < 4; i++) rect(g, i % 2 ? '#98d862' : '#4a8f35', x + i, y - (i % 3) - 1, 0.5, 2 + (i % 2));
      }
      if (type === 'flower') for (const [x, y, c] of [[3, 4, '#ffe66d'], [11, 9, '#ff8fb8'], [6, 12, '#fff']]) {
        rect(g, c, px + x - 1, py + y, 2.5, 0.5); rect(g, c, px + x, py + y - 1, 0.5, 2.5); rect(g, '#e8952f', px + x, py + y, 0.5, 0.5);
      }
    } else if (type === 'plank') {
      for (let y = 0; y < 16; y += 4) { rect(g, '#6f4a2c', px, py + y, 16, 0.5); rect(g, '#b98a5c', px, py + y + 0.5, 16, 0.5); }
    } else if (type === 'lava') {
      for (let i = 0; i < 5; i++) rect(g, ['#ff8b2c', '#ffd34d', '#9c2a10'][i % 3], px + r(i) * 11, py + r(i + 7) * 14, 2 + r(i + 3) * 4, 1);
    } else if (type === 'swamp') {
      for (let i = 0; i < 5; i++) rect(g, ['#3a5430', '#6a8c4a', '#2c4230'][i % 3], px + r(i) * 11, py + r(i + 7) * 14, 2 + r(i + 3) * 4, 1);
      if (r(60) > 0.8) { rect(g, '#8cbc5a', px + 4, py + 6, 6, 3); rect(g, '#4a6a3c', px + 7, py + 6, 1, 2); }
    } else if (type === 'brick') {
      for (let y = 0; y < 16; y += 8) { rect(g, '#5e5a52', px, py + y, 16, 0.5); rect(g, '#aaa498', px, py + y + 0.5, 16, 0.5); rect(g, '#5e5a52', px + (y ? 4 : 12), py + y, 0.5, 8); }
    } else {
      const speck = { ash: ['#48403e', '#786a66'], mud: ['#5a4e38', '#8a7c5a'], moss: ['#3c5a40', '#6a8c5c'], path: ['#bd9a64', '#e3c795'], sand: ['#d6bc7c', '#f5e6b8'], rock: ['#736b60', '#a39b8e'],
        cave: ['#38323f', '#5e5768'], ruin: ['#66745f', '#9aa88f'], snow: ['#c6d4de', '#fff'] }[type];
      for (let i = 0; i < 12; i++) rect(g, speck[i % 2], px + r(i) * 14, py + r(i + 30) * 15, i % 3 ? 1 : 2, 0.5);
      if (type === 'ruin' && r(50) > 0.7) { rect(g, '#4f5c49', px, py, 16, 0.5); rect(g, '#4f5c49', px, py, 0.5, 16); }
    }
  },

  make(w, h, paint) { const [c, g] = Aether.art.canvas(w, h); paint(g, Aether.art.rect, Aether.art.oval, Aether.art.noise); return c; },

  // Every prop: picture, how far it sits from its tile, and how many tiles are solid.
  prop(name) {
    this.cache = this.cache || {};
    return this.cache[name] || (this.cache[name] = this['p_' + name]());
  },

  treeArt(dark, mid, light, tip) {
    return this.make(36, 46, (g, rect, oval, noise) => {
      oval(g, '#0003', 18, 42, 13, 3.5);
      rect(g, '#3f2414', 14, 29, 8, 13); rect(g, '#7c4e2b', 15, 29, 5, 13); rect(g, '#a06a3c', 16, 29, 1.5, 12);
      oval(g, '#3f2414', 13, 41.5, 3, 1.5); oval(g, '#3f2414', 23, 41.5, 3, 1.5);
      const blobs = [[9, 24, 8], [27, 24, 8], [18, 26, 9], [7, 17, 7], [29, 17, 7], [18, 12, 11], [11, 11, 8], [25, 11, 8]];
      for (const [x, y, r] of blobs) oval(g, '#122f22', x, y, r + 1);
      for (const [x, y, r] of blobs) oval(g, dark, x, y, r);
      for (const [x, y, r] of blobs) oval(g, mid, x - 1, y - 2, r - 2.5);
      for (const [x, y, r] of [[15, 7, 5], [9, 14, 3.5], [23, 9, 3.5], [16, 19, 4]]) oval(g, light, x, y, r);
      for (let i = 0; i < 60; i++) {
        const x = 4 + noise(i, 1) * 26, y = 3 + noise(i, 2) * 24;
        rect(g, i % 4 ? light : tip, x, y, 1.5, 0.5); rect(g, dark, x + 1, y + 1, 1, 0.5);
      }
    });
  },
  p_tree() { return { image: this.treeArt('#2a6b36', '#41913f', '#68b84a', '#b4e46a'), dx: -10, dy: -30 }; },
  p_darktree() { return { image: this.treeArt('#1c4c3c', '#2b6a50', '#3f8c63', '#7cc58c'), dx: -10, dy: -30 }; },
  p_pine() {
    return { dx: -6, dy: -26, image: this.make(28, 42, (g, rect, oval) => {
      oval(g, '#0003', 14, 39, 10, 3); rect(g, '#5a3820', 12, 32, 4, 8);
      for (let i = 0; i < 4; i++) for (let y = 0; y < 11; y += 0.5) {
        const half = y * (0.7 + i * 0.12);
        rect(g, y > 9 ? '#123a30' : '#22614a', 14 - half, i * 7 + y + 1, half * 2, 0.5);
        rect(g, '#3b8a62', 14 - half + 1, i * 7 + y + 1, half * 0.6, 0.5);
      }
    }) };
  },
  p_palm() {
    return { dx: -10, dy: -28, image: this.make(36, 44, (g, rect, oval) => {
      oval(g, '#0003', 18, 41, 9, 2.5);
      for (let y = 14; y < 41; y += 3) { rect(g, '#8a5a34', 16 + (y < 26 ? 1 : 0), y, 4, 3); rect(g, '#b98a5c', 16, y, 4, 0.5); }
      for (const [dx, dy] of [[-13, 2], [13, 2], [-10, -6], [10, -6], [0, -9]])
        for (let t = 0; t <= 1; t += 0.08) oval(g, t > 0.7 ? '#6dc457' : '#35914a', 18 + dx * t, 13 + dy * t + 8 * t * t, 3.5 - t * 2.5, 2 - t);
      oval(g, '#7a4a22', 17, 15, 2.5); oval(g, '#7a4a22', 21, 15, 2.5);
    }) };
  },
  p_rock() {
    return { dx: -1, dy: -3, image: this.make(18, 19, (g, rect, oval) => {
      oval(g, '#0003', 9, 16, 9, 2.5); oval(g, '#3f4450', 9, 10, 8.5, 7.5); oval(g, '#7d8695', 8.5, 9.5, 7.5, 6.5);
      oval(g, '#a9b2c0', 7, 7.5, 4.5, 3.5); oval(g, '#cfd6e0', 6, 6.5, 2, 1.5); rect(g, '#4f5664', 9, 11, 5, 0.5);
    }) };
  },
  p_crystal() {
    return { dx: 0, dy: -8, image: this.make(16, 24, (g, rect, oval) => {
      oval(g, '#7c5cff33', 8, 17, 8, 7);
      for (const [x, y, h] of [[4, 10, 12], [9, 3, 19], [12, 13, 9]]) {
        rect(g, '#2b1f66', x - 2.5, y, 5, h); rect(g, '#7a67f0', x - 2, y, 2, h); rect(g, '#4a3bb8', x, y, 2, h);
        rect(g, '#d6ccff', x - 1.5, y + 1, 0.5, h - 3); rect(g, '#b9a8ff', x - 1, y - 2, 2, 2);
      }
    }) };
  },
  p_pillar() {
    return { dx: 0, dy: -20, image: this.make(16, 36, (g, rect, oval) => {
      oval(g, '#0003', 8, 33, 8, 2.5); rect(g, '#43503f', 2, 6, 12, 27); rect(g, '#a7b59b', 3, 7, 4, 25); rect(g, '#87967d', 7, 7, 6, 25);
      rect(g, '#43503f', 1, 3, 14, 5); rect(g, '#c2cfb6', 2, 4, 12, 2); rect(g, '#43503f', 1, 30, 14, 4); rect(g, '#87967d', 2, 31, 12, 2);
      for (let y = 11; y < 29; y += 6) rect(g, '#58654f', 3, y, 10, 0.5);
      rect(g, '#4d8a3c', 3, 24, 3, 7); rect(g, '#6dae4c', 3, 24, 1, 5); rect(g, '#63d9e8', 7.5, 15, 1, 5); rect(g, '#63d9e8', 6, 17, 4, 1);
    }) };
  },
  p_lamp() {
    return { dx: 0, dy: -20, image: this.make(16, 38, (g, rect, oval) => {
      oval(g, '#ffd66b30', 8, 9, 8, 9); oval(g, '#0003', 8, 35, 5.5, 2);
      rect(g, '#23202b', 5, 33, 6, 3); rect(g, '#23202b', 7, 14, 2.5, 20); rect(g, '#55505f', 7.5, 14, 0.5, 19);
      rect(g, '#23202b', 3.5, 4, 9, 11); rect(g, '#ffc94d', 5, 6, 6, 7.5); rect(g, '#fff0b0', 6, 7, 3, 4.5); rect(g, '#23202b', 7.75, 6, 0.5, 7.5);
      rect(g, '#23202b', 2.5, 3, 11, 2); rect(g, '#23202b', 5, 1.5, 6, 2); rect(g, '#d8b35c', 7, 0, 2, 2);
    }) };
  },
  p_bush() {
    return { dx: -1, dy: -1, image: this.make(18, 18, (g, rect, oval) => {
      oval(g, '#0003', 9, 15, 8.5, 2.5); oval(g, '#163d28', 9, 10.5, 8.5, 6.5); oval(g, '#2f7d39', 9, 10, 7.5, 5.5);
      oval(g, '#4aa143', 7, 9, 5, 4); oval(g, '#79c552', 6, 7, 2.5, 2);
      for (const [x, y, c] of [[4, 11, '#ffe66d'], [12, 8, '#ff8fb8'], [10, 12, '#fff'], [8, 6, '#ff8fb8']]) { rect(g, c, x, y, 1.5, 1.5); rect(g, '#e8952f', x + 0.5, y + 0.5, 0.5, 0.5); }
    }) };
  },
  p_crate() {
    return { dx: 0, dy: -3, image: this.make(16, 19, (g, rect, oval) => {
      oval(g, '#0003', 8, 17, 8, 2); rect(g, '#3f2414', 1, 3, 14, 14); rect(g, '#b07a46', 2, 4, 12, 12); rect(g, '#cf9a62', 2, 4, 12, 2);
      for (const y of [7.5, 11.5]) rect(g, '#7c4e2b', 2, y, 12, 0.5);
      for (let i = 0; i < 10; i++) rect(g, '#7c4e2b', 3 + i, 5 + i, 1.5, 1);
    }) };
  },
  p_chest() {
    return { dx: 0, dy: -3, image: this.make(16, 19, (g, rect, oval) => {
      oval(g, '#0003', 8, 17, 8, 2); rect(g, '#2a170c', 1, 5, 14, 12); oval(g, '#2a170c', 8, 6, 7, 4);
      oval(g, '#b0672f', 8, 6.5, 6, 3); rect(g, '#8e4f24', 2, 8, 12, 8); rect(g, '#b0672f', 2, 8, 12, 2);
      for (const x of [3.5, 11]) rect(g, '#f2cf6a', x, 4, 1.5, 12); rect(g, '#f2cf6a', 2, 9.5, 12, 1);
      rect(g, '#2a170c', 6.5, 9, 3, 4); rect(g, '#fff0a8', 7, 9.5, 2, 3); rect(g, '#2a170c', 7.75, 10.5, 0.5, 1.5);
    }) };
  },
  p_chestopen() {
    return { dx: 0, dy: -3, image: this.make(16, 19, (g, rect, oval) => {
      oval(g, '#0003', 8, 17, 8, 2); rect(g, '#2a170c', 1, 2, 14, 6); rect(g, '#8e4f24', 2, 3, 12, 4);
      rect(g, '#2a170c', 1, 9, 14, 8); rect(g, '#140b06', 2, 9, 12, 3); rect(g, '#8e4f24', 2, 12, 12, 4);
      for (const x of [3.5, 11]) { rect(g, '#f2cf6a', x, 3, 1.5, 4); rect(g, '#f2cf6a', x, 12, 1.5, 4); }
    }) };
  },
  p_ore() {
    return { dx: -1, dy: -3, image: this.make(18, 19, (g, rect, oval) => {
      oval(g, '#0003', 9, 16, 9, 2.5); oval(g, '#2e3038', 9, 10, 8.5, 7.5); oval(g, '#5d6270', 8.5, 9.5, 7.5, 6.5); oval(g, '#80879a', 7, 7.5, 4.5, 3.5);
      for (const [x, y] of [[5, 8], [10, 6], [11, 11], [7, 12]]) { rect(g, '#7a3a18', x, y, 3, 3); rect(g, '#e8873a', x, y, 2, 2); rect(g, '#ffd9a0', x, y, 1, 1); }
    }) };
  },
  p_barrel() {
    return { dx: 0, dy: -4, image: this.make(16, 20, (g, rect, oval) => {
      oval(g, '#0003', 8, 18, 7, 2); oval(g, '#3f2414', 8, 11, 7, 8.5); oval(g, '#9a6537', 8, 11, 6, 7.5); oval(g, '#bd8650', 6, 10, 2.5, 6);
      rect(g, '#4d525c', 2, 7, 12, 1.5); rect(g, '#4d525c', 2, 14, 12, 1.5); oval(g, '#7c4e2b', 8, 4.5, 5, 1.8);
    }) };
  },
  p_fence() {
    return { dx: 0, dy: -2, image: this.make(16, 18, (g, rect) => {
      rect(g, '#0003', 0, 15, 16, 2);
      for (const y of [7, 11.5]) { rect(g, '#3f2414', 0, y - 0.5, 16, 3); rect(g, '#a8713f', 0, y, 16, 2); rect(g, '#cf9a62', 0, y, 16, 0.5); }
      for (const x of [2, 11]) { rect(g, '#3f2414', x - 0.5, 3, 4.5, 14); rect(g, '#b98250', x, 4, 3.5, 12); rect(g, '#dcac72', x, 4, 1, 12); rect(g, '#7c4e2b', x, 2, 3.5, 2); }
    }) };
  },
  p_stall() {
    return { dx: 0, dy: -20, image: this.make(32, 36, (g, rect, oval) => {
      oval(g, '#0003', 16, 33, 16, 2.5);
      for (const x of [2, 28]) rect(g, '#5a3820', x, 10, 2.5, 23);
      rect(g, '#3f2414', 1, 23, 30, 10); rect(g, '#a8713f', 2, 24, 28, 8); rect(g, '#cf9a62', 2, 24, 28, 1.5);
      for (let i = 0; i < 9; i++) oval(g, ['#e8584a', '#f2a83b', '#7cc453'][i % 3], 5 + i * 2.8, 22.5, 1.6);
      for (let i = 0; i < 8; i++) { rect(g, i % 2 ? '#f4efe2' : '#d8483f', i * 4, 6, 4, 7); oval(g, i % 2 ? '#f4efe2' : '#d8483f', i * 4 + 2, 13, 2, 2); }
      rect(g, '#7c2f2a', 0, 4, 32, 2.5);
    }) };
  },
  p_tablet() {
    return { dx: 0, dy: -8, image: this.make(16, 24, (g, rect, oval) => {
      oval(g, '#0003', 8, 21, 8, 2.5); oval(g, '#3c4640', 8, 7, 7, 6); rect(g, '#3c4640', 1, 7, 14, 15);
      oval(g, '#8e9c92', 8, 7.5, 6, 5); rect(g, '#8e9c92', 2, 7.5, 12, 13.5);
      for (let i = 0; i < 4; i++) rect(g, '#63e0ee', 4 + (i % 2), 7 + i * 3, 7 - (i % 2) * 2, 0.5);
    }) };
  },
  p_boat() {
    return { dx: 0, dy: -18, image: this.make(48, 34, (g, rect, oval) => {
      oval(g, '#1f5f9e88', 24, 29, 24, 4); rect(g, '#5a3820', 22, 2, 2, 22);
      for (let y = 0; y < 16; y += 0.5) rect(g, y % 4 < 0.5 ? '#c9c2ae' : '#f4efe2', 24.5, 4 + y, 4 + y, 0.5);
      oval(g, '#3f2414', 24, 25, 22, 6); oval(g, '#9a6537', 24, 24, 20, 4.5); rect(g, '#cf9a62', 6, 22, 36, 1);
    }) };
  },
  p_fountain() {
    return { dx: -12, dy: -44, image: this.make(72, 76, (g, rect, oval) => {
      oval(g, '#0003', 36, 62, 36, 13);
      oval(g, '#565d6d', 36, 58, 36, 16); oval(g, '#aab1bf', 36, 55, 36, 16); oval(g, '#d5dae4', 36, 53, 35, 14.5);
      for (let a = 0; a < 6.28; a += 0.45) rect(g, '#8b93a3', 36 + Math.cos(a) * 33, 53 + Math.sin(a) * 13, 0.5, 6);
      oval(g, '#6f7787', 36, 54, 29, 11); oval(g, '#2f86cf', 36, 55, 28, 10); oval(g, '#57b4ef', 36, 56, 24, 8);
      for (let i = 0; i < 10; i++) rect(g, '#c9efff', 14 + i * 4.7, 53 + (i % 3) * 3, 3, 0.5);
      rect(g, '#6f7787', 28, 32, 16, 24); rect(g, '#c3c9d5', 29, 32, 6, 23); rect(g, '#959dad', 35, 32, 8, 23);
      oval(g, '#6f7787', 36, 33, 14, 5); oval(g, '#d5dae4', 36, 31.5, 13, 4); oval(g, '#57b4ef', 36, 31, 10, 2.5);
      // guardian statue with folded wings
      rect(g, '#6f7787', 31, 14, 10, 18); rect(g, '#c3c9d5', 32, 15, 4, 16); rect(g, '#a0a8b8', 36, 15, 4, 16);
      oval(g, '#6f7787', 36, 10, 5, 5); oval(g, '#c9cfdb', 35.5, 9.5, 4, 4);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) oval(g, i % 2 ? '#aab1bf' : '#c9cfdb', 36 + s * (7 + i), 17 + i * 2.2, 2.2, 4 - i * 0.3);
      rect(g, '#63e0ee', 35, 19, 2, 2);
      for (const x of [23, 25, 47, 49]) rect(g, '#bfeaffcc', x, 33, 0.5, 19);
    }) };
  },

  // w and h in tiles. sign: '', 'sword', 'potion', 'bed', 'anvil', 'star'
  house(roof, dark, lightRoof, sign = '', w = 5, style = {}) {
    const W = w * 16;
    return this.make(W, 84, (g, rect, oval) => {
      rect(g, '#0003', 3, 78, W - 2, 5);
      rect(g, '#33201a', 3, 40, W - 6, 41); rect(g, style.wall || '#f2e3bd', 5, 42, W - 10, 37); rect(g, '#0002', 5, 42, W - 10, 4);
      for (let x = 5; x <= W - 7; x += (W - 12) / 4) rect(g, style.beam || '#7a4a2c', x, 42, 2, 31);
      rect(g, style.beam || '#7a4a2c', 5, 52, W - 10, 1.5);
      for (let y = 71; y < 79; y += 4) for (let x = 5 + (y % 8 ? 0 : 3); x < W - 8; x += 7) { rect(g, '#8d857c', x, y, 6.5, 3.5); rect(g, '#b9b1a6', x, y, 6.5, 1); }
      if (style.top === 'flat') { // desert houses: a flat roof with a parapet and awning
        rect(g, '#33201a', 2, 22, W - 4, 24); rect(g, style.wall, 4, 24, W - 8, 20); rect(g, '#0002', 4, 36, W - 8, 8);
        for (let x = 4; x < W - 8; x += 9) rect(g, style.wall, x, 18, 5, 6);
        for (let x = 6; x < W - 10; x += 6) rect(g, x % 12 ? roof : '#f4efe2', x, 38, 6, 6);
      } else for (let y = 0; y < 40; y += 1) {                                  // tiled roof
        const inset = Math.max(0, 15 - y * 0.75), width = W - inset * 2;
        rect(g, '#24151a', inset - 1, y + 6, width + 2, 1);
        rect(g, roof, inset, y + 6, width, 1);
      }
      if (style.top !== 'flat') for (let row = 0; row < 7; row++) for (let x = (row % 2) * 3; x < W - 4; x += 6) {
        const y = 10 + row * 5, inset = Math.max(0, 15 - (y - 6) * 0.75);
        if (x < inset || x + 5 > W - inset) continue;
        rect(g, lightRoof, x + 1, y, 4, 1); rect(g, dark, x, y + 3, 6, 1); rect(g, dark, x, y, 0.5, 3); rect(g, dark, x + 2, y + 4, 2, 0.5);
      }
      if (style.top !== 'flat') { rect(g, '#24151a', 14, 3, W - 28, 5); rect(g, '#e2c56a', 15, 4, W - 30, 2); rect(g, '#fff0b0', 15, 4, W - 30, 0.5); }
      if (style.top === 'snow') { rect(g, '#f4faff', 13, 2, W - 26, 9); for (let x = 2; x < W - 4; x += 5) oval(g, '#e4f0fa', x + 2, 45, 3, 2 + (x % 3)); }
      rect(g, '#24151a', 0, 45, W, 5); rect(g, dark, 1, 46, W - 2, 3); rect(g, lightRoof, 1, 46, W - 2, 0.5);
      const mid = W / 2;                                                 // door
      oval(g, '#3a2014', mid, 60, 10, 7); rect(g, '#3a2014', mid - 10, 60, 20, 20);
      oval(g, '#8a5a34', mid, 61, 8, 5.5); rect(g, '#8a5a34', mid - 8, 61, 16, 18);
      for (const x of [-4, 0, 4]) rect(g, '#6b4226', mid + x, 58, 0.5, 21);
      rect(g, '#f6d365', mid + 4, 68, 2, 2); rect(g, '#9d958a', mid - 11, 79, 22, 3);
      for (const x of [10, W - 26]) {                                    // windows with flower boxes
        rect(g, '#3a2014', x, 55, 16, 14); rect(g, '#6fc0ea', x + 1.5, 56.5, 13, 11); rect(g, '#d8f4ff', x + 2, 57, 5, 4);
        rect(g, '#3a2014', x + 7.5, 56, 1, 12); rect(g, '#3a2014', x + 1, 61.5, 14, 1);
        rect(g, '#6b4226', x - 1.5, 69, 19, 3.5);
        for (let i = 0; i < 6; i++) { oval(g, '#3f9142', x + i * 3, 69, 2, 1.5); rect(g, i % 2 ? '#ff6f91' : '#ffe66d', x - 0.5 + i * 3, 67.5, 1.5, 1.5); }
      }
      if (!sign) return;
      rect(g, '#24151a', mid - 13, 24, 26, 22); rect(g, '#8a5a34', mid - 12, 25, 24, 20); rect(g, '#b07a46', mid - 12, 25, 24, 2);
      const y = 35;
      if (sign === 'sword') for (let i = 0; i < 13; i++) { rect(g, '#eef3ff', mid - 6 + i, y + 6 - i, 2.5, 2); if (i === 3) rect(g, '#f6d365', mid - 6, y + 1, 3, 9); }
      else if (sign === 'potion') { oval(g, '#e8eefc', mid, y + 2, 7, 6.5); oval(g, '#e24d7a', mid, y + 3, 5.5, 4.5); rect(g, '#e8eefc', mid - 2.5, y - 9, 5, 6); rect(g, '#7a4a2c', mid - 2, y - 10, 4, 2.5); }
      else if (sign === 'bed') { rect(g, '#e8eefc', mid - 9, y, 18, 5); rect(g, '#5a86d8', mid - 3, y - 1, 12, 6); rect(g, '#f6d365', mid - 10, y - 5, 2, 13); rect(g, '#f6d365', mid + 8, y, 2, 8); }
      else if (sign === 'anvil') { rect(g, '#c6ccd8', mid - 9, y - 4, 16, 5); rect(g, '#c6ccd8', mid + 7, y - 4, 3, 2); rect(g, '#8b93a3', mid - 3, y + 1, 6, 4); rect(g, '#c6ccd8', mid - 7, y + 5, 14, 3); }
      else if (sign === 'armor') { rect(g, '#d5dae4', mid - 7, y - 7, 14, 11); oval(g, '#d5dae4', mid, y + 4, 7, 5); rect(g, '#8b93a3', mid - 1, y - 6, 2, 13); }
      else if (sign === 'bag') { oval(g, '#e8c58a', mid, y + 2, 8, 7); rect(g, '#e8c58a', mid - 3, y - 8, 6, 5); rect(g, '#7a4a2c', mid - 4, y - 5, 8, 2); }
      else if (sign === 'mug') { rect(g, '#f2cf6a', mid - 7, y - 4, 11, 12); rect(g, '#fff', mid - 7, y - 7, 11, 4); rect(g, '#e8e4da', mid + 4, y - 1, 4, 2); rect(g, '#e8e4da', mid + 6, y - 1, 2, 7); rect(g, '#e8e4da', mid + 4, y + 4, 4, 2); }
      else if (sign === 'coin') { oval(g, '#a87818', mid, y, 8, 8); oval(g, '#ffd34d', mid, y, 6.5, 6.5); rect(g, '#a87818', mid - 1, y - 4, 2, 8); }
      else if (sign === 'book') { rect(g, '#5a86d8', mid - 9, y - 6, 9, 12); rect(g, '#c0353b', mid, y - 6, 9, 12); rect(g, '#f4efe2', mid - 7, y - 4, 14, 1); rect(g, '#f4efe2', mid - 7, y - 1, 14, 1); }
      else if (sign === 'temple') { for (const x of [-7, -1, 5]) rect(g, '#f4efe2', mid + x, y - 3, 2.5, 10); rect(g, '#f4efe2', mid - 9, y + 7, 18, 2); for (let i = 0; i < 6; i++) rect(g, '#f4efe2', mid - 9 + i * 1.5, y - 4 - i, 18 - i * 3, 1); }
      else if (sign === 'arena') { for (let i = 0; i < 13; i++) { rect(g, '#eef3ff', mid - 6 + i, y + 6 - i, 2, 2); rect(g, '#eef3ff', mid + 5 - i, y + 6 - i, 2, 2); } }
      else if (sign === 'gavel') { rect(g, '#f2cf6a', mid - 8, y - 6, 10, 6); rect(g, '#b07a46', mid - 8, y - 6, 2, 6); for (let i = 0; i < 9; i++) rect(g, '#e8e4da', mid - 2 + i, y - 1 + i, 2.5, 2); rect(g, '#f4efe2', mid - 9, y + 7, 9, 2); }
      else if (sign === 'crown') { rect(g, '#ffd34d', mid - 9, y + 1, 18, 6); for (const x of [-9, -2, 5]) { rect(g, '#ffd34d', mid + x, y - 5, 4, 7); rect(g, '#63e0ee', mid + x + 1, y - 7, 2, 2); } }
      else { rect(g, '#2f4f9e', mid - 9, y - 8, 18, 13); oval(g, '#2f4f9e', mid, y + 5, 9, 5); rect(g, '#f6d365', mid - 1.5, y - 7, 3, 15); rect(g, '#f6d365', mid - 7, y - 2.5, 14, 3); oval(g, '#fff0b0', mid, y - 1, 3, 3); }
    });
  }
};

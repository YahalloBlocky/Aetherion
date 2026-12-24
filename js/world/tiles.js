// Temporary pixel art, painted by code. To use real art later, replace these
// functions with image drawing: nothing else in the game needs to change.
Aether.art = {
  canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  },
  rect(g, color, x, y, w = 1, h = 1) { g.fillStyle = color; g.fillRect(x, y, w, h); },
  // A repeatable "random" number, so the map looks the same every time.
  noise(x, y, n = 0) {
    const s = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
    return s - Math.floor(s);
  }
};

Aether.tiles = {
  // Draws one ground tile at (px, py).
  ground(g, type, tx, ty, px, py) {
    const { rect, noise } = Aether.art;
    if (type === 'cobble') {
      rect(g, '#b89f80', px, py, 16, 16);
      for (let row = 0; row < 4; row++) {
        const shift = (row % 2) * 4;
        for (let x = -shift; x < 16; x += 8) {
          const left = Math.max(0, x), w = Math.min(16, x + 7) - left;
          if (w <= 0) continue;
          const shade = ['#dcc7a5', '#d3bc99', '#e4d1b0'][Math.floor(noise(tx * 4 + x, ty * 4 + row) * 3)];
          rect(g, shade, px + left, py + row * 4, w, 3);
        }
      }
      return;
    }
    const base = { grass: '#6ab04c', path: '#d8b877', water: '#3f8fd2', flower: '#6ab04c' }[type];
    rect(g, base, px, py, 16, 16);
    const speck = { grass: '#57963f', path: '#c3a062', water: '#7cc0ee', flower: '#57963f' }[type];
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(noise(tx, ty, i) * 13), y = Math.floor(noise(tx, ty, i + 9) * 13);
      rect(g, speck, px + x, py + y, type === 'water' ? 4 : 2, 1);
    }
    if (type === 'grass' && noise(tx, ty, 21) > 0.55) {
      const x = 2 + Math.floor(noise(tx, ty, 22) * 10), y = 4 + Math.floor(noise(tx, ty, 23) * 9);
      rect(g, '#8fd05c', px + x, py + y - 2, 1, 3); rect(g, '#8fd05c', px + x + 2, py + y - 1, 1, 2);
      rect(g, '#4c8a39', px + x + 1, py + y, 1, 2);
    }
    if (type === 'flower') {
      for (const [x, y, c] of [[3, 4, '#f6e27a'], [10, 9, '#f08fb0']]) {
        rect(g, c, px + x - 1, py + y, 3, 1);
        rect(g, c, px + x, py + y - 1, 1, 3);
        rect(g, '#fff', px + x, py + y);
      }
    }
  },

  disc(g, color, cx, cy, rx, ry = rx) {
    for (let y = -ry; y <= ry; y++) {
      const half = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
      Aether.art.rect(g, color, cx - half, cy + y, half * 2, 1);
    }
  },

  tree() {
    const [c, g] = Aether.art.canvas(32, 40), { rect, noise } = Aether.art, d = this.disc;
    d(g, '#0003', 16, 36, 12, 3);
    rect(g, '#4a2c1a', 12, 25, 8, 12); rect(g, '#8a5a34', 14, 25, 3, 11);
    d(g, '#173f2b', 16, 17, 15);
    for (const [x, y, r] of [[9, 20, 7], [23, 20, 7], [16, 11, 10], [10, 13, 7], [22, 13, 7]]) d(g, '#2f7a3d', x, y, r);
    for (const [x, y, r] of [[14, 9, 7], [8, 14, 4], [21, 14, 4], [15, 20, 5]]) d(g, '#4ea144', x, y, r);
    for (let i = 0; i < 34; i++) {
      const x = 5 + Math.floor(noise(i, 1) * 20), y = 4 + Math.floor(noise(i, 2) * 18);
      if (Math.hypot(x - 14, y - 12) < 10) rect(g, i % 3 ? '#7cc453' : '#a8dc66', x, y, 2, 1);
    }
    return c;
  },

  bush() {
    const [c, g] = Aether.art.canvas(16, 16), { rect } = Aether.art, d = this.disc;
    d(g, '#0003', 8, 13, 7, 2); d(g, '#1f5233', 8, 9, 7, 5); d(g, '#3f9142', 7, 8, 6, 4); d(g, '#6dbb4c', 6, 6, 3, 2);
    for (const [x, y, color] of [[4, 9, '#f6e27a'], [11, 7, '#f08fb0'], [9, 11, '#fff']]) rect(g, color, x, y, 2, 2);
    return c;
  },

  lamp() {
    const [c, g] = Aether.art.canvas(16, 34), { rect } = Aether.art;
    this.disc(g, '#0003', 8, 31, 6, 2);
    rect(g, '#2a2530', 5, 29, 6, 3); rect(g, '#2a2530', 7, 12, 2, 18);
    rect(g, '#2a2530', 3, 3, 10, 11); rect(g, '#ffd66b', 5, 5, 6, 7); rect(g, '#fff4c2', 6, 6, 3, 4);
    rect(g, '#2a2530', 2, 2, 12, 2); rect(g, '#2a2530', 6, 0, 4, 2);
    return c;
  },

  fountain() {
    const [c, g] = Aether.art.canvas(48, 52), { rect } = Aether.art, d = this.disc;
    d(g, '#0003', 24, 41, 24, 10);
    d(g, '#6f7686', 24, 38, 24, 12); d(g, '#c3cad6', 24, 36, 24, 12); d(g, '#8d95a6', 24, 36, 20, 9);
    d(g, '#3f9fe0', 24, 37, 19, 8); d(g, '#8fd6ff', 18, 39, 6, 2);
    rect(g, '#8d95a6', 19, 18, 10, 20); rect(g, '#c3cad6', 20, 18, 4, 19);
    d(g, '#c3cad6', 24, 19, 9, 3); d(g, '#8fd6ff', 24, 18, 7, 2);
    rect(g, '#aab2c2', 21, 5, 6, 12); d(g, '#c3cad6', 24, 5, 4);
    rect(g, '#aab2c2', 17, 8, 4, 3); rect(g, '#aab2c2', 27, 8, 4, 3);
    for (const x of [13, 34]) rect(g, '#bfe9ff', x, 21, 1, 14);
    return c;
  },

  rock() {
    const [c, g] = Aether.art.canvas(16, 16), { rect } = Aether.art;
    rect(g, '#0003', 2, 12, 13, 3);
    rect(g, '#5d6470', 2, 6, 12, 8); rect(g, '#5d6470', 4, 4, 8, 2);
    rect(g, '#8d96a3', 3, 6, 9, 6); rect(g, '#b9c0ca', 5, 5, 5, 3);
    return c;
  },

  house(roof, roofDark) {
    const [c, g] = Aether.art.canvas(80, 72), { rect } = Aether.art;
    rect(g, '#2b1c1a', 3, 34, 74, 38);
    rect(g, '#f0dfb8', 6, 36, 68, 34);
    for (const x of [6, 26, 52, 72]) rect(g, '#8a5a3a', x, 36, 2, 28);
    rect(g, '#8a5a3a', 6, 44, 68, 2);
    for (let x = 6; x < 74; x += 9) { rect(g, '#9a9089', x, 64, 8, 6); rect(g, '#bfb6ac', x, 64, 8, 2); }
    for (let y = 0; y < 34; y++) {                       // shingled roof
      const inset = Math.max(0, 14 - y), w = 80 - inset * 2;
      rect(g, '#2b1c1a', inset - 1, y + 4, w + 2, 1);
      rect(g, y % 6 === 5 ? roofDark : roof, inset, y + 4, w, 1);
      if (y % 6 < 5) for (let x = inset + ((Math.floor(y / 6) % 2) * 4); x < inset + w; x += 8) rect(g, roofDark, x, y + 4, 1, 1);
      if (y % 6 === 0) rect(g, '#ffffff30', inset, y + 4, w, 1);
    }
    rect(g, '#2b1c1a', 13, 2, 54, 3); rect(g, '#d8c27a', 14, 3, 52, 1);
    rect(g, '#2b1c1a', 0, 37, 80, 5); rect(g, roofDark, 1, 38, 78, 2);
    rect(g, '#4a3022', 32, 48, 16, 24); rect(g, '#8a5a34', 34, 50, 12, 22);
    rect(g, '#6b4226', 39, 50, 2, 22); rect(g, '#f6d365', 43, 61, 2, 2);
    for (const x of [11, 55]) {
      rect(g, '#4a3022', x, 48, 15, 13); rect(g, '#7fc8ee', x + 2, 50, 11, 9);
      rect(g, '#d8f3ff', x + 2, 50, 4, 3); rect(g, '#4a3022', x + 7, 50, 1, 9);
      rect(g, '#7b4a2e', x - 1, 61, 17, 3);
      for (let i = 0; i < 5; i++) rect(g, i % 2 ? '#f08fb0' : '#f6e27a', x + 1 + i * 3, 59, 2, 2);
    }
    return c;
  }
};

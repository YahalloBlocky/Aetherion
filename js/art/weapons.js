// The weapon a character holds. Each is drawn once, pointing right from the grip,
// then placed at the hand and turned. Lengths are in game units.
Aether.heldArt = {
  cache: {}, RES: 6,
  // [picture width, picture height, grip x, grip y]
  SIZE: { sword: [22, 9, 5, 4.5], greatsword: [31, 11, 7, 5.5], daggers: [14, 7, 4, 3.5], axe: [21, 15, 5, 7.5], mace: [20, 11, 5, 5.5],
    spear: [40, 9, 16, 4.5], staff: [32, 13, 13, 6.5], bow: [13, 26, 6, 13], crossbow: [20, 17, 5, 8.5], spellbook: [12, 12, 6, 6],
    bulwark: [13, 17, 6.5, 8.5], gauntlets: [8, 8, 4, 4], fists: [1, 1, 0.5, 0.5] },

  picture(type) {
    let c = this.cache[type];
    if (c) return c;
    const [w, h, gx, gy] = this.SIZE[type] || this.SIZE.sword, R = this.RES;
    c = this.cache[type] = document.createElement('canvas');
    c.width = w * R; c.height = h * R; c.gx = gx; c.gy = gy; c.uw = w; c.uh = h;
    const g = c.getContext('2d');
    g.scale(R, R); g.translate(gx, gy); g.lineJoin = g.lineCap = 'round';
    const poly = (fill, pts, line = '#1a1224', width = 0.7) => {
      g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
      if (width) { g.strokeStyle = line; g.lineWidth = width; g.stroke(); }
      g.fillStyle = fill; g.fill();
    };
    const bar = (color, x1, y1, x2, y2, width) => {
      for (const [c2, w2] of [['#1a1224', width + 0.8], [color, width]]) { g.strokeStyle = c2; g.lineWidth = w2; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    };
    const gem = (x, y, r, color) => { g.fillStyle = '#1a1224'; g.beginPath(); g.arc(x, y, r + 0.4, 0, 6.29); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 6.29); g.fill(); };
    const blade = (from, to, half) => {
      poly('#c3cee4', [[from, -half], [to - half * 2, -half], [to, 0], [to - half * 2, half], [from, half]]);
      poly('#f4f8ff', [[from, -half + 0.4], [to - half * 2, -half + 0.4], [to - 0.6, 0], [from, 0]], null, 0);
    };
    if (type === 'sword') { bar('#6b4330', -3.5, 0, 1, 0, 1.6); blade(2, 16, 1.6); bar('#d9a441', 1.6, -3, 1.6, 3, 1.4); gem(-3.8, 0, 0.9, '#58a8ff'); }
    else if (type === 'greatsword') { bar('#6b4330', -5.5, 0, 1.5, 0, 1.9); blade(3, 23, 2.7); bar('#d9a441', 2.4, -4.4, 2.4, 4.4, 1.9); gem(-6, 0, 1.2, '#ff6a4a'); gem(2.4, 0, 0.9, '#ff6a4a'); }
    else if (type === 'daggers') { bar('#3d2f55', -2.5, 0, 0.8, 0, 1.4); blade(1.4, 9, 1.2); bar('#b8a0e0', 1.1, -2, 1.1, 2, 1); }
    else if (type === 'axe') { bar('#8a5a34', -4, 0, 13, 0, 1.5); poly('#c3cee4', [[9, -1], [14, -7], [16, -3], [16, 3], [14, 7], [9, 1]]); poly('#f4f8ff', [[14, -6], [15.4, -3], [15.4, 3], [14, 6]], null, 0); gem(11.5, 0, 0.9, '#d9a441'); }
    else if (type === 'mace') { bar('#8a5a34', -4, 0, 10, 0, 1.6); gem(11.5, 0, 3.2, '#e8c15a'); for (let i = 0; i < 6; i++) { const a = i * 1.047; bar('#fff3a8', 11.5 + Math.cos(a) * 3.2, Math.sin(a) * 3.2, 11.5 + Math.cos(a) * 4.4, Math.sin(a) * 4.4, 0.8); } }
    else if (type === 'spear') { bar('#8a5a34', -15, 0, 17, 0, 1.3); poly('#d6e0f2', [[16, -2.4], [23, 0], [16, 2.4], [14.5, 0]]); poly('#fff', [[16, -1.4], [21.6, 0], [16, 0]], null, 0); bar('#c0353b', 14.2, -1.2, 14.2, 1.2, 1.4); }
    else if (type === 'staff') { bar('#7a4c2c', -12, 0, 13, 0, 1.6); bar('#d9a441', 13, -3.4, 16.5, -1.6, 1); bar('#d9a441', 13, 3.4, 16.5, 1.6, 1); gem(15, 0, 2.7, '#8a6cff'); }
    else if (type === 'bow') { g.strokeStyle = '#1a1224'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-3, -11.5); g.quadraticCurveTo(8, 0, -3, 11.5); g.stroke(); g.strokeStyle = '#b9824a'; g.lineWidth = 1.6; g.stroke(); bar('#6b4330', 2.2, -2, 2.2, 2, 1.8); g.strokeStyle = '#e8e4da'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-3, -11.5); g.lineTo(-3, 11.5); g.stroke(); }
    else if (type === 'crossbow') { bar('#8a5a34', -3, 0, 11, 0, 2.4); g.strokeStyle = '#1a1224'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(7, -7); g.quadraticCurveTo(13, 0, 7, 7); g.stroke(); g.strokeStyle = '#9aa4bc'; g.lineWidth = 1.4; g.stroke(); g.strokeStyle = '#e8e4da'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(7, -7); g.lineTo(2, 0); g.lineTo(7, 7); g.stroke(); bar('#d6e0f2', 3, 0, 14, 0, 0.7); }
    else if (type === 'spellbook') { poly('#5a3c8c', [[-5, -4], [0, -3], [5, -4], [5, 3.5], [0, 4.5], [-5, 3.5]]); poly('#f4ecd0', [[-4, -3], [0, -2], [0, 3.4], [-4, 2.6]], null, 0); poly('#e8dcb8', [[0, -2], [4, -3], [4, 2.6], [0, 3.4]], null, 0); gem(0, -4.6, 0.9, '#8fe3ff'); }
    else if (type === 'bulwark') { poly('#3f62a8', [[-5.5, -7], [5.5, -7], [5.5, 1], [0, 7.5], [-5.5, 1]], '#1a1224', 1); poly('#5f86d0', [[-3.8, -5.4], [3.8, -5.4], [3.8, 0.4], [0, 5.2], [-3.8, 0.4]], '#d9a441', 0.9); gem(0, -1, 1.6, '#e8c15a'); }
    else if (type === 'gauntlets') { // a steel glove: flared cuff, then a fist with knuckles
      poly('#8791ab', [[-3.6, -3.2], [-1.2, -2.2], [-1.2, 2.2], [-3.6, 3.2]]); bar('#d9a441', -1.2, -2.2, -1.2, 2.2, 1);
      poly('#aab4cc', [[-0.8, -2.5], [2.2, -2.8], [3.4, -1.6], [3.4, 1.8], [2, 2.8], [-0.8, 2.3]]);
      poly('#e9efff', [[-0.2, -2], [2, -2.2], [2.8, -1.3], [-0.2, -1]], null, 0);
      for (const y of [-0.2, 1.2]) bar('#5a627a', 1.8, y, 3.2, y, 0.5); }
    return c;
  },

  // Draw with the grip at (x, y), turned to angle. mirror keeps the top side up when facing left.
  draw(g, type, x, y, angle, scale = 1) {
    if (type === 'fists') return;
    const c = this.picture(type), smooth = g.imageSmoothingEnabled;
    g.save(); g.imageSmoothingEnabled = true;
    g.translate(x, y); g.rotate(angle); g.scale(scale, Math.cos(angle) < -0.01 ? -scale : scale);
    g.drawImage(c, -c.gx, -c.gy, c.uw, c.uh);
    g.restore(); g.imageSmoothingEnabled = smooth;
  }
};

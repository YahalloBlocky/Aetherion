// Building interiors, drawn by code. Each kind of room has its own floor plan below.
// Every solid thing is a separate picture standing on its own footprint, so what you see
// is exactly what stops you, and you can walk behind tall things.
// To rearrange a room, edit PLANS. Numbers are pixels of the room picture.
(function () {
  const A = 1.1;                      // game units per picture pixel
  const W = 384, H = 268;             // the whole room
  const WALL = 70, SIDE = 12, END = H - 10; // back wall height, side wall width, where the floor stops
  const DOOR = 192;
  const INK = '#1d1424';

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const tone = (hex, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join('');
  const oval = (g, c, x, y, rx, ry) => { g.fillStyle = c; for (let j = -Math.floor(ry); j <= ry; j++) { const s = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j * j) / (ry * ry || 1)))); g.fillRect(Math.round(x) - s, Math.round(y) + j, s * 2, 1); } };
  const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
  const glow = (g, x, y, r, color) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, color); s.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); };
  function outline(c) { // one dark pixel around every shape
    const g = c.getContext('2d'), { width: w, height: h } = c, d = g.getImageData(0, 0, w, h), p = d.data, solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = p[i * 4 + 3] > 120;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!solid[i] && ((x && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y && solid[i - w]) || (y < h - 1 && solid[i + w])))
        { p[i * 4] = 29; p[i * 4 + 1] = 20; p[i * 4 + 2] = 36; p[i * 4 + 3] = 255; }
    }
    g.putImageData(d, 0, 0);
  }

  // ---------- small things ----------
  const COLORS = ['#e8506c', '#4aa8e8', '#6ac860', '#c878e8', '#f0c040'];
  const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
  const bottle = (g, x, y, c) => { R(g, INK, x - 1, y - 9, 7, 10); R(g, c, x, y - 6, 5, 6); R(g, tone(c, .5), x + 1, y - 5, 1, 4); R(g, '#c9d2e2', x + 1, y - 9, 3, 3); R(g, '#8a5a34', x + 1, y - 11, 3, 2); };
  const books = (g, x, y, w, rnd) => { for (let i = x; i < x + w - 3;) { const t = 3 + Math.floor(rnd() * 3), tall = 8 + Math.floor(rnd() * 4), c = pick(rnd, ['#a84438', '#3f64a8', '#4a7a52', '#b8922c', '#7a4a98']); R(g, c, i, y - tall, t, tall); R(g, tone(c, .35), i, y - tall, 1, tall); R(g, '#f0e0bc', i, y - tall + 2, t, 1); i += t + 1; } };
  const sword = (g, x, y, len) => { R(g, '#dfe7f4', x, y, 3, len); R(g, '#9aa6bc', x + 2, y, 1, len); R(g, '#f0c040', x - 3, y + len, 9, 3); R(g, '#6b4430', x, y + len + 3, 3, 5); R(g, '#f0c040', x, y + len + 8, 3, 2); };
  const shield = (g, x, y, c) => { poly(g, INK, [[x - 10, y - 1], [x + 10, y - 1], [x + 10, y + 11], [x, y + 21], [x - 10, y + 11]]); poly(g, c, [[x - 8, y + 1], [x + 8, y + 1], [x + 8, y + 10], [x, y + 18], [x - 8, y + 10]]); poly(g, tone(c, .3), [[x - 8, y + 1], [x, y + 1], [x, y + 18], [x - 8, y + 10]]); R(g, '#f0c040', x - 2, y + 5, 4, 8); };
  // a box seen from above and a little from the front
  const block = (g, c, x, top, w, deep, rise) => { R(g, c, x, top, w, deep); R(g, tone(c, .3), x, top, w, 2); R(g, tone(c, -.28), x, top + deep, w, rise); R(g, tone(c, -.45), x, top + deep, w, 2); };

  // ---------- furniture: how tall each stands above its floor space, and how to draw it ----------
  const F = {
    counter: [16, (g, w, d, rise, rnd, o) => {
      const c = o.stone ? '#d8d0e4' : '#a8723f'; block(g, c, 1, 3, w - 2, d, rise - 4);
      for (let i = 8; i < w - 10; i += 22) { R(g, tone(c, -.42), i, d + 8, 16, rise - 12); R(g, tone(c, -.16), i + 2, d + 10, 12, rise - 16); }
      const top = 3 + d - 4;
      if (o.goods === 'potion') for (let i = 8; i < w - 10; i += 14) bottle(g, i, top, pick(rnd, COLORS));
      else if (o.goods === 'mug') for (let i = 10; i < w - 14; i += 24) { R(g, '#c08a52', i, top - 8, 7, 8); R(g, '#f8f4e0', i, top - 10, 7, 3); oval(g, '#c4844a', i + 14, top - 3, 5, 3); }
      else if (o.goods === 'coin') for (let i = 8; i < w - 10; i += 13) for (let j = 0; j < 1 + Math.floor(rnd() * 4); j++) { R(g, '#c8922c', i, top - j * 2 - 2, 7, 3); R(g, '#ffe070', i + 1, top - j * 2 - 2, 5, 1); }
      else if (o.goods === 'blade') for (let i = 8; i < w - 28; i += 34) { R(g, '#dfe7f4', i, top - 5, 18, 3); R(g, '#f0c040', i + 18, top - 7, 3, 7); R(g, '#6b4430', i + 21, top - 5, 6, 3); }
      else for (let i = 8; i < w - 18; i += 30) { R(g, '#f4ecd0', i, top - 7, 12, 8); R(g, '#8a6440', i + 2, top - 5, 7, 1); R(g, '#8a6440', i + 2, top - 2, 5, 1); R(g, '#f8c860', i + 16, top - 10, 3, 7); R(g, '#fff4c8', i + 16, top - 13, 3, 3); }
    }],
    shelf: [38, (g, w, d, rise, rnd, o) => {
      R(g, '#8a5a34', 1, 2, w - 2, d + rise - 3); R(g, '#c08a52', 1, 2, w - 2, 4); R(g, '#6b4430', 1, d + rise - 6, w - 2, 5);
      for (let row = 0; row < 3; row++) {
        const y = 18 + row * 12; R(g, '#3a241c', 4, y - 10, w - 8, 10); R(g, '#c08a52', 4, y, w - 8, 2);
        if (o.goods === 'potion') for (let i = 7; i < w - 10; i += 8) bottle(g, i, y, pick(rnd, COLORS));
        else if (o.goods === 'mug') for (let i = 7; i < w - 10; i += 10) { R(g, '#c08a52', i, y - 7, 6, 7); R(g, '#f8f4e0', i, y - 9, 6, 2); }
        else if (o.goods === 'goods') for (let i = 7; i < w - 14; i += 13) { const c = pick(rnd, ['#c8a060', '#a86c3c', '#7a9a5a', '#b85048']); oval(g, c, i + 5, y - 4, 5, 4); R(g, tone(c, .35), i + 3, y - 7, 4, 2); }
        else books(g, 6, y, w - 12, rnd);
      }
    }],
    rack: [30, (g, w, d, rise) => {
      block(g, '#6b4430', 1, rise + 2, w - 2, Math.max(6, d - 8), 5); R(g, '#8a5a34', 2, 12, 4, rise); R(g, '#8a5a34', w - 6, 12, 4, rise); R(g, '#a8723f', 2, 20, w - 4, 4);
      for (let i = 9; i < w - 10; i += 11) sword(g, i, 4 + (i % 2) * 3, rise - 12);
    }],
    stand: [30, (g, w, d, rise) => { // armor on a stand
      const m = w / 2; block(g, '#6b4430', m - 11, d + rise - 12, 22, 5, 5); R(g, '#8a5a34', m - 2, 24, 4, rise - 14);
      oval(g, '#aab4cc', m, 8, 6, 6); R(g, INK, m - 4, 8, 8, 2); R(g, '#c8404a', m - 1, 0, 3, 4);
      poly(g, '#9aa6bc', [[m - 11, 15], [m + 11, 15], [m + 8, 34], [m - 8, 34]]); R(g, '#e9efff', m - 7, 17, 4, 12); R(g, '#f0c040', m - 1, 18, 3, 12); oval(g, '#c9d2e2', m - 11, 18, 4, 4); oval(g, '#c9d2e2', m + 11, 18, 4, 4); R(g, '#6b4430', m - 8, 34, 16, 3);
    }],
    table: [18, (g, w, d, rise, rnd) => {
      R(g, '#5a3a24', 20, rise, 5, d - 2); R(g, '#5a3a24', w - 25, rise, 5, d - 2);
      block(g, '#b07c46', 15, 12, w - 30, d - 6, 5); R(g, '#c99258', 18, 16, w - 36, 1);
      for (const x of [7, w - 7]) { R(g, '#5a3a24', x - 5, rise + d - 10, 3, 8); R(g, '#5a3a24', x + 2, rise + d - 10, 3, 8); oval(g, '#8a5a34', x, rise + d - 10, 6, 4); oval(g, '#c8404a', x, rise + d - 11, 4, 2); } // stools
      for (let i = 19; i < w - 30; i += 18) { const p = Math.floor(rnd() * 4), y = 14 + rnd() * Math.max(1, d - 18);
        if (p === 0) { oval(g, '#f0ece0', i + 6, y + 3, 7, 4); oval(g, '#c4844a', i + 6, y + 2, 4, 2); }
        else if (p === 1) { R(g, '#c08a52', i + 2, y - 5, 7, 9); R(g, '#f8f4e0', i + 2, y - 7, 7, 3); }
        else if (p === 2) { R(g, '#f0ead8', i + 4, y - 4, 3, 8); R(g, '#f8b830', i + 4, y - 7, 3, 3); }
        else { R(g, '#f4ecd0', i, y, 13, 7); R(g, '#8a6440', i + 6, y, 1, 7); } }
    }],
    bed: [14, (g, w, d, rise, rnd) => {
      block(g, '#8a5a34', 1, rise - 2, w - 2, d, 9); R(g, '#6b4430', 1, 2, w - 2, rise + 4); R(g, '#a8723f', 3, 4, w - 6, 5);
      R(g, '#f4f0e8', 4, rise, w - 8, d - 5); oval(g, '#ffffff', w / 2, rise + 8, w / 2 - 8, 6); R(g, '#cfc8d8', 9, rise + 13, w - 18, 2);
      const q = pick(rnd, ['#c8454a', '#3f6fd0', '#4a9a66', '#8058b8']);
      R(g, q, 3, rise + 18, w - 6, d - 22); R(g, tone(q, .35), 3, rise + 18, w - 6, 5); R(g, tone(q, -.25), w - 11, rise + 23, 8, d - 27);
      for (let i = 9; i < w - 10; i += 10) R(g, '#f0c040', i, rise + d - 14, 3, 3);
    }],
    fireplace: [40, (g, w, d, rise, rnd) => {
      R(g, '#8a8290', 2, 6, w - 4, d + rise - 7); for (let y = 10; y < d + rise - 6; y += 9) for (let x = 4 + (y % 2) * 6; x < w - 12; x += 14) R(g, '#a29aaa', x, y, 11, 6);
      R(g, '#6b4430', 0, 2, w, 7); R(g, '#a8723f', 0, 2, w, 2);
      const b = d + rise - 5; R(g, '#241418', 10, b - 24, w - 20, 24); oval(g, '#e8602c', w / 2, b - 7, w / 2 - 14, 9); oval(g, '#ffb830', w / 2, b - 5, w / 2 - 20, 7); oval(g, '#fff0a0', w / 2, b - 3, 6, 3);
      R(g, '#6b3a24', 14, b - 3, w - 28, 3);
    }],
    forge: [46, (g, w, d, rise) => {
      R(g, '#7a5a54', 2, 24, w - 4, d + rise - 25); R(g, '#5c443e', w / 2 - 12, 0, 24, 30); for (let y = 28; y < d + rise - 4; y += 9) for (let x = 4 + (y % 2) * 7; x < w - 14; x += 15) R(g, '#946a5e', x, y, 12, 6);
      block(g, '#6a6678', 0, 22, w, 6, 3);
      const b = d + rise - 5; R(g, '#241418', 12, b - 22, w - 24, 22); oval(g, '#e8602c', w / 2, b - 6, w / 2 - 15, 9); oval(g, '#ffb830', w / 2, b - 5, w / 2 - 22, 6); oval(g, '#fff0a0', w / 2, b - 3, 8, 3);
    }],
    anvil: [12, (g, w, d, rise) => {
      block(g, '#7c5230', w / 2 - 9, rise + d - 14, 18, 7, 6); R(g, '#565064', w / 2 - 6, rise - 2, 12, d - 10);
      block(g, '#8890a4', 3, rise - 8, w - 8, 7, 5); poly(g, '#8890a4', [[w - 6, rise - 8], [w, rise - 5], [w - 6, rise - 2]]); R(g, '#dfe7f4', 5, rise - 7, w - 14, 2);
    }],
    barrel: [14, (g, w, d, rise) => {
      for (let x = 1; x < w - 10; x += 17) {
        const tall = d + rise - 3;
        R(g, '#9a6434', x + 2, 4, 12, tall - 3); R(g, '#9a6434', x, 9, 16, tall - 13); R(g, '#c08a52', x + 3, 9, 3, tall - 13); R(g, '#7a4a28', x + 12, 9, 3, tall - 13); R(g, '#7a4a28', x + 8, 9, 1, tall - 13);
        for (const y of [9, tall - 7]) { R(g, '#565064', x, y, 16, 3); R(g, '#8890a4', x + 2, y, 5, 1); }
        oval(g, '#c08a52', x + 8, 5, 6, 3); oval(g, '#8a5a34', x + 8, 5, 4, 2);
      }
    }],
    crate: [14, (g, w, d, rise) => {
      for (let x = 1; x < w - 10; x += 19) { block(g, '#b07c46', x, 5, 17, d - 2, rise - 4); R(g, '#7a4a28', x + 2, d + 6, 13, 2); R(g, '#7a4a28', x + 7, d + 4, 3, rise - 5); R(g, '#7a4a28', x + 3, 9, 11, 1); }
    }],
    plant: [22, (g, w, d, rise, rnd) => {
      const m = w / 2; block(g, '#c06840', m - 7, rise + d - 16, 14, 4, 11);
      oval(g, '#2f6b3a', m, rise - 2, w / 2 - 1, 13); oval(g, '#4c9a50', m - 3, rise - 7, w / 2 - 5, 8); for (let i = 0; i < 14; i++) R(g, '#8ac862', 4 + rnd() * (w - 10), 4 + rnd() * rise, 2, 2);
    }],
    cauldron: [14, (g, w, d, rise) => {
      const m = w / 2; R(g, '#3a2a24', 3, d + rise - 5, w - 6, 4); oval(g, '#e8602c', m, d + rise - 5, m - 6, 3); oval(g, '#33303e', m, rise + d / 2 - 2, m - 3, d / 2 + 4); oval(g, '#565064', m, rise - 2, m - 4, 6); oval(g, '#6ee89a', m, rise - 2, m - 7, 4); for (const [x, y] of [[-6, -9], [3, -13], [8, -7]]) oval(g, '#c8ffd8', m + x, rise + y + 4, 2, 2);
    }],
    pillar: [52, (g, w, d, rise, rnd, o) => {
      const c = o.stone ? '#eeeaf4' : '#c4bcae'; R(g, c, 4, 8, w - 8, d + rise - 14); R(g, tone(c, .35), 4, 8, 5, d + rise - 14); R(g, tone(c, -.22), w - 10, 8, 6, d + rise - 14);
      for (const y of [1, d + rise - 9]) { R(g, c, 0, y, w, 8); R(g, tone(c, .3), 0, y, w, 2); R(g, '#f0c040', 2, y + 5, w - 4, 2); }
    }],
    chest: [12, (g, w, d, rise) => {
      block(g, '#a8683c', 2, 6, w - 4, d - 4, rise - 2); R(g, '#f0c040', 7, 6, 3, d + rise - 7); R(g, '#f0c040', w - 10, 6, 3, d + rise - 7); R(g, '#f0c040', w / 2 - 3, d + 2, 6, 6); R(g, INK, w / 2 - 1, d + 4, 2, 2);
    }],
    board: [30, (g, w, d, rise, rnd) => {
      R(g, '#6b4430', 3, 20, 4, d + rise - 21); R(g, '#6b4430', w - 7, 20, 4, d + rise - 21); R(g, '#6b4430', 0, 2, w, 32); R(g, '#c8a070', 3, 5, w - 6, 26);
      for (let y = 8; y < 24; y += 12) for (let x = 6 + rnd() * 4; x < w - 16; x += 15) { R(g, '#f4ecd0', x, y + rnd() * 3, 11, 9); R(g, '#8a6440', x + 2, y + 3 + rnd() * 2, 7, 1); R(g, pick(rnd, COLORS), x + 4, y, 3, 3); }
    }],
    throne: [46, (g, w, d, rise) => {
      R(g, '#d8a93c', w / 2 - 14, 2, 28, rise + 4); R(g, '#a8283c', w / 2 - 10, 8, 20, rise - 8); oval(g, '#63e0ee', w / 2, 12, 3, 3);
      block(g, '#d8a93c', w / 2 - 17, rise, 34, d - 8, 8); R(g, '#c0354b', w / 2 - 10, rise + 2, 20, d - 12);
      for (const x of [w / 2 - 20, w / 2 + 12]) block(g, '#f0c040', x, rise - 6, 8, 8, 10);
    }],
    dummy: [30, (g, w, d, rise) => {
      const m = w / 2; oval(g, '#6b4430', m, d + rise - 6, 10, 4); R(g, '#8a5a34', m - 2, 24, 4, rise - 2); R(g, '#8a5a34', m - 13, 22, 26, 4);
      oval(g, '#d8b070', m, 12, 8, 8); R(g, '#d8b070', m - 8, 20, 16, 20); oval(g, '#c8404a', m, 30, 5, 5); oval(g, '#f4ecd0', m, 30, 2, 2); R(g, '#a8784a', m - 8, 26, 16, 1); R(g, INK, m - 4, 11, 2, 2); R(g, INK, m + 2, 11, 2, 2);
    }]
  };

  // ---------- what hangs on the back wall ----------
  const HANG = {
    window(g, x, t) {
      R(g, INK, x - 16, 18, 32, 34); R(g, t.trim, x - 15, 19, 30, 32); R(g, '#9fd8f8', x - 12, 22, 24, 26); R(g, '#d8f0ff', x - 12, 22, 24, 9); oval(g, '#6ab06a', x - 5, 47, 7, 4); oval(g, '#4c9a50', x + 5, 48, 7, 5);
      R(g, t.trim, x - 1, 22, 2, 26); R(g, t.trim, x - 12, 34, 24, 2); R(g, '#c08a52', x - 17, 50, 34, 3);
      R(g, t.cloth, x - 19, 17, 7, 30); R(g, t.cloth, x + 12, 17, 7, 30); R(g, tone(t.cloth, .3), x - 18, 17, 2, 30); R(g, tone(t.cloth, .3), x + 13, 17, 2, 30); R(g, '#f0c040', x - 19, 38, 7, 2); R(g, '#f0c040', x + 12, 38, 7, 2);
    },
    banner(g, x, t) { R(g, '#f0c040', x - 12, 14, 24, 3); poly(g, INK, [[x - 10, 16], [x + 10, 16], [x + 10, 54], [x, 46], [x - 10, 54]]); poly(g, t.cloth, [[x - 8, 17], [x + 8, 17], [x + 8, 50], [x, 43], [x - 8, 50]]); oval(g, '#f0c040', x, 29, 4, 5); R(g, t.cloth, x - 1, 27, 2, 5); },
    swords(g, x) { shield(g, x, 24, '#3f62a8'); g.save(); for (const s of [-1, 1]) { g.save(); g.translate(x + s * 18, 20); g.rotate(s * 0.35); sword(g, -1, 0, 22); g.restore(); } g.restore(); },
    shields(g, x) { shield(g, x - 13, 24, '#a8383c'); shield(g, x + 13, 24, '#3f7a52'); },
    herbs(g, x) { R(g, '#6b4430', x - 22, 18, 44, 3); for (let i = -18; i <= 14; i += 10) { R(g, '#c8b08a', x + i + 2, 21, 1, 6); poly(g, i % 20 ? '#6aa850' : '#9a78c0', [[x + i, 26], [x + i + 6, 26], [x + i + 9, 42], [x + i - 3, 42]]); R(g, '#8a6440', x + i, 27, 6, 2); } },
    tools(g, x) { R(g, '#6b4430', x - 24, 20, 48, 4); for (let i = -20; i <= 16; i += 12) { R(g, '#8a5a34', x + i + 2, 24, 3, 18); R(g, '#8890a4', x + i - 2, i % 24 ? 38 : 24, 11, 6); R(g, '#c9d2e2', x + i - 2, i % 24 ? 38 : 24, 11, 2); } },
    sign(g, x) { R(g, '#6b4430', x - 18, 20, 36, 26); R(g, '#c08a52', x - 15, 23, 30, 20); oval(g, '#f0c040', x, 33, 8, 8); oval(g, '#c8922c', x, 33, 5, 5); R(g, '#ffe070', x - 2, 28, 3, 4); },
    glass(g, x) { R(g, INK, x - 14, 12, 28, 46); oval(g, INK, x, 14, 14, 9); const cs = ['#4aa8e8', '#c878e8', '#f0c040', '#6ac860', '#e8506c']; for (let j = 0, y = 16; y < 54; y += 8, j++) for (let i = 0; i < 3; i++) R(g, cs[(i + j * 2) % 5], x - 11 + i * 8, y, 6, 6); },
    clock(g, x) { oval(g, '#6b4430', x, 30, 13, 13); oval(g, '#f4ecd0', x, 30, 10, 10); R(g, INK, x - 1, 22, 2, 9); R(g, INK, x, 29, 7, 2); },
    lantern(g, x) { R(g, '#3a3444', x - 1, 12, 2, 10); R(g, INK, x - 7, 21, 14, 18); R(g, '#ffd57a', x - 5, 23, 10, 14); R(g, '#fff4c8', x - 2, 26, 4, 8); }
  };

  // ---------- the rooms ----------
  // floor: wood or stone. keeper: where they stand. things: [kind, left, top, width, depth]
  const counter = (goods, x = 144, w = 96) => ['counter', x, 106, w, 16, { goods }];
  const pair = (kind, y, w, d, o) => [[kind, 22, y, w, d, o], [kind, W - 22 - w, y, w, d, o]];
  const PLANS = {
    star: { wall: '#d8c498', trim: '#6b4430', cloth: '#3f5a9a', hang: [['window', 58], ['banner', 120], ['sign', 192], ['banner', 264], ['window', 326]],
      things: [counter('paper'), ['board', 30, 72, 56, 10], ['shelf', 296, 72, 58, 10], ...pair('table', 150, 78, 22), ...pair('table', 206, 78, 22), ['plant', 344, 106, 26, 16], ['barrel', 18, 108, 34, 16]] },
    sword: { wall: '#b8a48c', trim: '#54381f', cloth: '#8c2f3c', hang: [['window', 56], ['swords', 124], ['shields', 192], ['swords', 260], ['window', 328]],
      things: [counter('blade'), ...pair('rack', 74, 60, 16), ...pair('rack', 156, 54, 18), ['crate', 22, 220, 40, 18], ['barrel', 328, 220, 36, 18], ['table', 276, 190, 62, 20]] },
    potion: { wall: '#c4d0b4', trim: '#3c5040', cloth: '#6a4a98', hang: [['window', 56], ['herbs', 124], ['herbs', 262], ['window', 328], ['lantern', 192]],
      things: [counter('potion'), ...pair('shelf', 72, 66, 12, { goods: 'potion' }), ['cauldron', 292, 160, 40, 24], ['table', 30, 164, 70, 22], ...pair('plant', 214, 26, 18), ['crate', 326, 112, 40, 18]] },
    bed: { wall: '#e6d2aa', trim: '#6b4430', cloth: '#a8383c', keeper: [106, 98], hang: [['window', 56], ['clock', 108], ['lantern', 162], ['window', 252], ['window', 326]],
      things: [['counter', 62, 106, 88, 16, { goods: 'paper' }], ['fireplace', 170, 72, 56, 10], ['bed', 246, 78, 38, 58], ['bed', 292, 78, 38, 58], ['bed', 338, 78, 34, 58], ['bed', 292, 168, 38, 58], ['bed', 338, 168, 34, 58], ['table', 32, 170, 74, 24], ['plant', 18, 226, 26, 16], ['plant', 18, 78, 26, 16]] },
    anvil: { floor: 'stone', wall: '#8a7a70', trim: '#3a2a24', cloth: '#6e4428', hang: [['tools', 132], ['swords', 258], ['window', 328], ['lantern', 192]],
      things: [counter('blade', 180, 88), ['forge', 26, 74, 66, 18], ['anvil', 66, 136, 40, 24], ['barrel', 104, 78, 34, 16], ['rack', 296, 74, 58, 16], ['rack', 306, 160, 54, 18], ['crate', 22, 222, 40, 18], ['barrel', 320, 220, 36, 18]], keeper: [224, 98] },
    bag: { wall: '#dcc8a0', trim: '#6b4430', cloth: '#2f8078', hang: [['window', 56], ['sign', 192], ['window', 328], ['clock', 128], ['herbs', 260]],
      things: [counter('paper'), ...pair('shelf', 72, 66, 12, { goods: 'goods' }), ['shelf', 30, 158, 72, 12, { goods: 'goods' }], ['shelf', 282, 158, 72, 12, { goods: 'goods' }], ['crate', 22, 218, 58, 18], ['barrel', 310, 218, 52, 18], ['plant', 344, 112, 26, 16]] },
    armor: { wall: '#b4aea6', trim: '#4a4456', cloth: '#8c2f3c', hang: [['window', 56], ['shields', 124], ['banner', 192], ['shields', 260], ['window', 328]],
      things: [counter('blade'), ...pair('stand', 80, 30, 14), ['stand', 64, 80, 30, 14], ['stand', 290, 80, 30, 14], ...pair('stand', 164, 30, 14), ['stand', 72, 164, 30, 14], ['stand', 282, 164, 30, 14], ['crate', 22, 220, 40, 18], ['barrel', 328, 220, 36, 18]] },
    mug: { wall: '#c8a878', trim: '#4a2c20', cloth: '#a8582c', keeper: [100, 98], hang: [['herbs', 100], ['window', 190], ['sign', 326], ['lantern', 158]],
      things: [['counter', 44, 106, 112, 16, { goods: 'mug' }], ['shelf', 24, 72, 52, 10, { goods: 'mug' }], ['barrel', 82, 72, 0, 0], ['fireplace', 228, 72, 58, 10], ['table', 26, 160, 74, 22], ['table', 26, 210, 74, 22], ['table', 280, 112, 74, 22], ['table', 280, 162, 74, 22], ['table', 280, 212, 74, 22], ['barrel', 330, 72, 36, 14]] },
    coin: { floor: 'stone', wall: '#c8c0ac', trim: '#4c5a40', cloth: '#2f6a48', hang: [['window', 56], ['sign', 150], ['clock', 234], ['window', 328]],
      things: [counter('coin', 108, 168), ...pair('chest', 76, 34, 18), ['chest', 60, 76, 34, 18], ['chest', 290, 76, 34, 18], ...pair('pillar', 166, 26, 14), ...pair('plant', 222, 26, 16)] },
    book: { wall: '#b8a8c0', trim: '#4a2c20', cloth: '#3c5a8c', hang: [['window', 138], ['clock', 192], ['window', 246]],
      things: [counter('paper', 152, 80), ...pair('shelf', 72, 96, 12), ...pair('shelf', 142, 96, 12), ...pair('shelf', 200, 96, 12), ['plant', 124, 74, 24, 14]] },
    temple: { floor: 'stone', wall: '#e4e0ee', trim: '#7a7488', cloth: '#3f64a8', aisle: true, hang: [['glass', 96], ['glass', 192], ['glass', 288], ['lantern', 144], ['lantern', 240]],
      things: [counter('paper', 160, 64), ...pair('pillar', 96, 26, 14), ...pair('pillar', 162, 26, 14), ...pair('pillar', 224, 26, 14), ['table', 66, 168, 72, 16], ['table', 246, 168, 72, 16], ['table', 66, 214, 72, 16], ['table', 246, 214, 72, 16], ...pair('plant', 74, 26, 16)] },
    arena: { floor: 'stone', wall: '#b8a890', trim: '#4a3c30', cloth: '#8c2f3c', ring: true, keeper: [192, 100], hang: [['banner', 110], ['swords', 192], ['banner', 274], ['window', 44], ['window', 340]],
      things: [...pair('rack', 76, 58, 16), ['dummy', 70, 140, 32, 14], ['dummy', 282, 140, 32, 14], ['dummy', 70, 206, 32, 14], ['dummy', 282, 206, 32, 14], ['barrel', 20, 222, 36, 18], ['crate', 328, 222, 40, 18]] },
    gavel: { wall: '#a87484', trim: '#54381f', cloth: '#8c2f3c', hang: [['window', 56], ['banner', 130], ['sign', 192], ['banner', 254], ['window', 328]],
      things: [counter('coin', 160, 64), ...pair('chest', 76, 38, 18), ['rack', 300, 150, 58, 16], ['stand', 44, 146, 30, 14], ['table', 70, 188, 76, 18], ['table', 238, 188, 76, 18], ['table', 70, 228, 76, 14], ['table', 238, 228, 76, 14]] },
    crown: { floor: 'stone', wall: '#8a7ac0', trim: '#5a4a78', cloth: '#a8283c', aisle: true, keeper: [140, 108], hang: [['glass', 64], ['banner', 128], ['banner', 256], ['glass', 320]],
      things: [['throne', 166, 76, 52, 22], ...pair('pillar', 96, 28, 14), ...pair('pillar', 162, 28, 14), ...pair('pillar', 224, 28, 14), ['plant', 100, 74, 26, 16], ['plant', 258, 74, 26, 16]] },
    home0: { keeper: [134, 116], wall: '#e6d2aa', trim: '#6b4430', cloth: '#b8483c', hang: [['window', 90], ['clock', 250], ['window', 326]],
      things: [['fireplace', 164, 72, 56, 10], ['bed', 320, 110, 42, 60], ['shelf', 22, 72, 60, 10], ['table', 60, 168, 84, 26], ['plant', 18, 224, 26, 16], ['crate', 326, 220, 40, 18], ['chest', 326, 178, 36, 16]] },
    home1: { keeper: [134, 116], wall: '#d4dcc4', trim: '#54381f', cloth: '#3f64a8', hang: [['window', 120], ['herbs', 200], ['window', 300]],
      things: [['bed', 24, 78, 42, 60], ['shelf', 300, 72, 62, 10, { goods: 'goods' }], ['fireplace', 228, 72, 52, 10], ['table', 236, 164, 84, 26], ['barrel', 22, 220, 36, 18], ['plant', 340, 224, 26, 16], ['cauldron', 70, 172, 38, 22]] },
    home2: { keeper: [134, 116], wall: '#e8ccc0', trim: '#6b3a40', cloth: '#4a7a52', hang: [['window', 66], ['sign', 192], ['window', 318]],
      things: [['bed', 24, 110, 42, 60], ['bed', 318, 110, 42, 60], ['shelf', 106, 72, 60, 10], ['chest', 238, 76, 38, 16], ['table', 142, 158, 96, 28], ['plant', 18, 224, 26, 16], ['plant', 340, 224, 26, 16]] }
  };
  PLANS.training = PLANS.arena;
  PLANS.story = { ...PLANS.book, cloth: '#5a3c8c', wall: '#d8c8a8', things: [counter('paper'), ...pair('shelf', 72, 90, 12), ...pair('table', 164, 84, 24), ['chest', 30, 214, 38, 18], ['plant', 340, 222, 26, 16]] };

  const roomFor = id => {
    if (id === 'aurelion_home2') return 'story';
    if (id === 'thornwatch_arena') return 'training';
    const house = id.match(/_home(\d)$/);
    return house ? 'home' + (house[1] % 3) : Aether.maps[id].layout;
  };

  // ---------- floor and walls ----------
  function shell(g, plan, rnd) {
    R(g, '#140e1a', 0, 0, W, H);
    const stone = plan.floor === 'stone';
    if (!stone) {
      for (let y = WALL, r = 0; y < END; y += 12, r++) for (let x = -(r * 23) % 64; x < W; x += 64) {
        const c = tone('#b07c46', rnd() * .16 - .08); R(g, c, x, y, 63, 11); R(g, tone(c, .14), x, y, 63, 1); R(g, tone(c, -.3), x, y + 11, 64, 1); R(g, tone(c, -.3), x + 63, y, 1, 12);
        R(g, tone(c, -.12), x + 8 + rnd() * 36, y + 4 + rnd() * 4, 6 + rnd() * 10, 1); R(g, tone(c, -.4), x + 3, y + 5, 2, 2);
      }
    } else {
      R(g, '#6e6678', 0, WALL, W, END - WALL);
      for (let y = WALL, r = 0; y < END; y += 24, r++) for (let x = -(r % 2) * 16; x < W; x += 32) {
        const c = tone('#aca4b0', rnd() * .14 - .07); R(g, c, x + 1, y + 1, 30, 22); R(g, tone(c, .2), x + 1, y + 1, 30, 2); R(g, tone(c, -.16), x + 1, y + 21, 30, 2);
        if (rnd() < .25) { R(g, tone(c, -.2), x + 6 + rnd() * 14, y + 7 + rnd() * 8, 7, 1); }
      }
    }
    // shade where the floor meets the walls
    for (let i = 0; i < 14; i++) { const a = `rgba(28,12,40,${0.026 * (14 - i) / 2})`; R(g, a, 0, WALL + i, W, 1); R(g, a, SIDE + i, WALL, 1, END - WALL); R(g, a, W - SIDE - i, WALL, 1, END - WALL); }
    // back wall
    R(g, plan.wall, 0, 0, W, WALL);
    for (let i = 0; i < 380; i++) R(g, tone(plan.wall, rnd() < .5 ? -.08 : .2), rnd() * W, 10 + rnd() * 42, 2 + rnd() * 2, 1);
    R(g, plan.trim, 0, 0, W, 10); R(g, tone(plan.trim, .3), 0, 8, W, 2); R(g, 'rgba(20,8,30,.25)', 0, 10, W, 5);
    const low = tone(plan.wall, -.3); R(g, low, 0, 52, W, 18); R(g, plan.trim, 0, 51, W, 3); for (let x = 6; x < W; x += 24) { R(g, tone(low, -.2), x, 57, 18, 10); R(g, tone(low, .14), x + 1, 58, 16, 1); }
    R(g, INK, 0, WALL - 2, W, 2);
    for (const x of [SIDE, W / 4 + 16, 3 * W / 4 - 16, W - SIDE - 6]) { if (plan.aisle || (x > 100 && x < 290 && plan.ring)) continue; R(g, plan.trim, x, 0, 6, WALL - 2); R(g, tone(plan.trim, .3), x, 0, 2, WALL - 2); }
    for (const [kind, x] of plan.hang) HANG[kind](g, x, plan);
    // side walls, seen from above, and the front wall with its doorway
    for (const x of [0, W - SIDE]) { R(g, tone(plan.trim, -.15), x, 0, SIDE, H); R(g, tone(plan.trim, .22), x + 2, 0, SIDE - 4, H); for (let y = 8; y < H; y += 22) R(g, tone(plan.trim, -.1), x + 2, y, SIDE - 4, 2); R(g, INK, x ? x : SIDE - 2, WALL - 2, 2, END - WALL + 2); }
    R(g, tone(plan.trim, .22), 0, END, DOOR - 22, H - END); R(g, tone(plan.trim, .22), DOOR + 22, END, DOOR - 22, H - END); R(g, INK, 0, END, DOOR - 22, 2); R(g, INK, DOOR + 22, END, DOOR - 22, 2);
    for (const x of [DOOR - 26, DOOR + 20]) { R(g, INK, x - 1, END - 12, 8, H - END + 12); R(g, '#a8723f', x, END - 11, 6, H - END + 11); }
    R(g, '#f8e8b0', DOOR - 20, H - 4, 40, 4);
    // carpets
    const carpet = (x, y, w, h) => {
      const c = plan.cloth; R(g, 'rgba(20,8,30,.25)', x + 2, y + 3, w, h); R(g, tone(c, -.35), x, y, w, h); R(g, c, x + 2, y + 2, w - 4, h - 4); R(g, '#f0c040', x + 5, y + 5, w - 10, 1); R(g, '#f0c040', x + 5, y + h - 6, w - 10, 1); R(g, '#f0c040', x + 5, y + 5, 1, h - 10); R(g, '#f0c040', x + w - 6, y + 5, 1, h - 10);
      for (let i = x + 14; i < x + w - 16; i += 16) for (let j = y + 12; j < y + h - 14; j += 16) poly(g, tone(c, .28), [[i + 4, j], [i + 8, j + 4], [i + 4, j + 8], [i, j + 4]]);
      for (let i = x + 3; i < x + w - 3; i += 5) { R(g, '#e8dcc0', i, y - 3, 2, 3); R(g, '#e8dcc0', i, y + h, 2, 3); }
    };
    if (plan.aisle) carpet(DOOR - 26, 112, 52, END - 126);
    else if (plan.ring) { for (const [rx, ry, c] of [[84, 58, '#e8dcc0'], [81, 55, '#a8987c'], [46, 32, '#e8dcc0'], [43, 29, '#a8987c']]) oval(g, c, DOOR, 180, rx, ry); }
    else carpet(DOOR - 56, 146, 112, 66);
    R(g, '#6e4a30', DOOR - 20, END - 14, 40, 12); R(g, '#c9a96a', DOOR - 18, END - 12, 36, 8);
    // daylight from the windows
    for (const [kind, x] of plan.hang) {
      if (kind === 'window' || kind === 'glass') poly(g, 'rgba(255,240,190,0.11)', [[x - 12, WALL], [x + 12, WALL], [x + 34, WALL + 66], [x + 4, WALL + 66]]);
      if (kind === 'lantern') glow(g, x, 34, 46, 'rgba(255,208,120,0.34)');
    }
  }

  function build(id) {
    const def = Aether.maps[id], key = roomFor(id), plan = PLANS[key] || PLANS.home0, rnd = Aether.painter.seeded(id);
    const picture = canvas(W, H), g = picture.getContext('2d');
    shell(g, plan, rnd);

    const objects = [], solids = [];
    for (const [kind, x, y, w, d, o = {}] of plan.things) {
      if (!w || !d) continue;
      const [rise, paint] = F[kind], piece = canvas(w + 2, d + rise + 2), pg = piece.getContext('2d', { willReadFrequently: true });
      pg.translate(1, 1); paint(pg, w, d, rise, rnd, { goods: o.goods, stone: plan.floor === 'stone' }); outline(piece);
      g.fillStyle = 'rgba(24,10,36,0.28)'; g.beginPath(); g.ellipse(x + w / 2 + 4, y + d - 1, w / 2 + 3, Math.min(9, d / 2), 0, 0, 6.29); g.fill();
      objects.push({ image: piece, x: (x - 1) * A, y: (y - rise - 1) * A, w: piece.width * A, h: piece.height * A, baseY: (y + d) * A });
      solids.push([x * A, y * A, (x + w) * A, (y + d) * A]);
      if (kind === 'fireplace' || kind === 'forge') glow(g, x + w / 2, y + d + 6, 60, 'rgba(255,140,60,0.32)');
    }
    // soft dark corners
    const edge = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.66);
    edge.addColorStop(0, 'rgba(20,8,34,0)'); edge.addColorStop(1, 'rgba(20,8,34,0.42)'); g.fillStyle = edge; g.fillRect(0, 0, W, H);

    const data = Aether.npcs[def.keeper];
    const [kx, ky] = plan.keeper || [DOOR, 98];
    const keeper = { ...data, id: def.keeper, x: kx * A, y: ky * A,
      sheet: Aether.sprites.build({ ...Aether.defaultAppearance, ...data.look, ...Aether.heroArt.villager(def.keeper, data) }) };

    const mini = canvas(Math.ceil(W / 3), Math.ceil(H / 3)), m = mini.getContext('2d');
    m.drawImage(picture, 0, 0, mini.width, mini.height);
    for (const o of objects) m.drawImage(o.image, o.x / A / 3, o.y / A / 3, o.image.width / 3, o.image.height / 3);

    const width = W * A, height = H * A, inside = { x: DOOR * A, y: (END - 24) * A };
    const walk = [SIDE * A, (WALL + 2) * A, (W - SIDE) * A, END * A], way = [(DOOR - 20) * A, END * A - 2, (DOOR + 20) * A, height];
    const within = (l, t, r, b, [x1, y1, x2, y2]) => l >= x1 && r <= x2 && t >= y1 && b <= y2;
    return {
      id, def, name: def.name, painted: true, ground: Array.from({ length: Math.ceil(height / 16) + 1 }, () => Array(Math.ceil(width / 16) + 1).fill('plank')),
      solid: [], objects, picture, mini, npcs: [keeper], nodes: [],
      lights: [{ x: DOOR * A, y: (END - 12) * A, r: 70 }, { x: kx * A, y: ky * A, r: 120 }],
      exits: [{ to: def.parent, x: DOOR * A - 20, y: (H - 12) * A, w: 40, h: 14, door: 1, at: def.outside }],
      pixelWidth: width, pixelHeight: height, spawn: inside, entry: () => inside,
      isBlocked(l, t, r, b) {
        if (!within(l, t, r, b, walk) && !within(l, t, r, b, way)) return true;
        return solids.some(([x1, y1, x2, y2]) => l < x2 && r > x1 && t < y2 && b > y1);
      }
    };
  }

  Aether.codeRoom = build;
})();

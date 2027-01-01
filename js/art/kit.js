// Scenery drawn by code: buildings, trees and everything else in a village.
(function () {
// All art is drawn here, pixel by pixel. No picture files.
const INK = '#1d1424';
function sheet(w, h, draw, outline = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); draw(g);
  if (outline) { // one dark pixel around every shape
    const d = g.getImageData(0, 0, w, h), p = d.data, solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = p[i * 4 + 3] > 120;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!solid[i] && ((x && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y && solid[i - w]) || (y < h - 1 && solid[i + w])))
        { p[i * 4] = 29; p[i * 4 + 1] = 20; p[i * 4 + 2] = 36; p[i * 4 + 3] = 255; }
    }
    g.putImageData(d, 0, 0);
  }
  return c;
}
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const tone = (hex, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join('');
// a rounded block with light on the left and shade on the right
function blob(g, c, x, y, w, h, r = 2) {
  for (let j = 0; j < h; j++) {
    const edge = Math.min(j, h - 1 - j), cut = edge < r ? r - edge : 0;
    R(g, c, x + cut, y + j, w - cut * 2, 1);
    R(g, tone(c, .18), x + cut, y + j, 2, 1);
    R(g, tone(c, -.25), x + w - cut - 3, y + j, 3, 1);
  }
}

// ---------- the village ----------
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);
// ---------- terrain ----------
// smooth random field, used for patches of color and wobbly edges
const lattice = Float32Array.from({ length: 65536 }, (_, i) => { const n = Math.sin((i & 255) * 127.1 + (i >> 8) * 311.7) * 43758.5453; return n - Math.floor(n); });
const noise = (x, y, s) => {
  const X = Math.floor(x / s), Y = Math.floor(y / s), u = x / s - X, v = y / s - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const i = (X & 255), j = (Y & 255) << 8, i2 = (X + 1) & 255, j2 = ((Y + 1) & 255) << 8;
  const top = lattice[j | i] + (lattice[j | i2] - lattice[j | i]) * a, low = lattice[j2 | i] + (lattice[j2 | i2] - lattice[j2 | i]) * a;
  return top + (low - top) * b;
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
// ---------- buildings ----------
function house(w, roof, sign, style = {}) {
  return sheet(w + 16, 134, g => {
    const wx = 12, ww = w - 8, wy = 68, wh = 58, mid = wx + ww / 2, beam = style.beam || '#6b4430', plaster = style.wall || '#e6d2aa';
    // chimney in brick
    R(g, '#8a5a4c', w - 30, 6, 16, 34); for (let y = 8; y < 40; y += 5) for (let x = w - 30 + (y % 10 ? 0 : 4); x < w - 15; x += 8) R(g, '#a8705c', x, y, 6, 3); R(g, '#9a94a4', w - 33, 3, 22, 5); R(g, '#c2bccb', w - 33, 3, 22, 1); R(g, INK, w - 27, 3, 10, 2);
    // plaster wall with grain
    R(g, plaster, wx, wy, ww, wh); for (let i = 0; i < 260; i++) R(g, tone(plaster, i % 2 ? -.08 : .2), wx + rnd() * (ww - 2), wy + rnd() * (wh - 2), 2, 1);
    // stone foundation
    R(g, '#6e6678', wx - 2, wy + wh - 12, ww + 4, 12); for (let r = 0; r < 2; r++) for (let x = wx - 2 + r * 6; x < wx + ww - 4; x += 13) { R(g, ['#9c94a8', '#8d859a', '#aaa3b5'][(x + r) % 3], x + 1, wy + wh - 11 + r * 6, 11, 5); R(g, '#c4bdd0', x + 1, wy + wh - 11 + r * 6, 9, 1); }
    if (style.blocks) for (let y = wy + 2, r = 0; y < wy + wh - 12; y += 8, r++) for (let x = wx + (r % 2) * 8; x < wx + ww - 4; x += 16) { R(g, tone(plaster, -.18), x, y + 6, Math.min(15, wx + ww - x), 1); R(g, tone(plaster, -.18), x + 14, y, 1, 6); }
    // timber frame
    const posts = [wx, wx + ww - 5, mid - 19, mid + 14]; for (const x of posts) { R(g, beam, x, wy, 5, wh - 11); R(g, '#8a5c40', x, wy, 1, wh - 11); }
    R(g, beam, wx, wy + 34, mid - 19 - wx, 4); R(g, beam, mid + 19, wy + 34, wx + ww - mid - 19, 4);
    for (const [x, dir] of [[wx + 5, 1], [wx + ww - 7, -1]]) for (let i = 0; i < 9; i++) R(g, beam, x + i * dir, wy + 46 - i, 3, 3);
    // arched door with a stone step
    R(g, '#4a2c20', mid - 13, wy + 18, 26, 40); R(g, '#4a2c20', mid - 10, wy + 14, 20, 5);
    R(g, '#8a5a34', mid - 10, wy + 20, 20, 37); R(g, '#8a5a34', mid - 7, wy + 17, 14, 4); for (let x = mid - 6; x < mid + 9; x += 5) R(g, '#6e4428', x, wy + 19, 1, 38);
    R(g, '#4a4456', mid - 10, wy + 28, 20, 2); R(g, '#4a4456', mid - 10, wy + 47, 20, 2); R(g, '#f0c040', mid + 5, wy + 38, 3, 3);
    R(g, '#b8b0c4', mid - 16, wy + wh - 4, 32, 6); R(g, '#dcd6e6', mid - 16, wy + wh - 4, 32, 2);
    // windows with shutters and flower boxes
    for (const x of [wx + ww * .12, wx + ww * .74 - 2]) {
      R(g, '#4a2c20', x - 1, wy + 9, 18, 22); R(g, '#f8c860', x + 1, wy + 11, 14, 18); R(g, '#ffe6a0', x + 1, wy + 11, 14, 6); R(g, '#c8883c', x + 1, wy + 24, 14, 5); R(g, '#4a2c20', x + 7, wy + 11, 2, 18); R(g, '#4a2c20', x + 1, wy + 19, 14, 2); R(g, '#fff6d0', x + 2, wy + 12, 3, 4);
      for (const sx of [x - 7, x + 17]) { R(g, tone(roof, -.1), sx, wy + 10, 6, 20); for (let y = wy + 13; y < wy + 29; y += 4) R(g, tone(roof, -.45), sx + 1, y, 4, 1); }
      R(g, beam, x - 4, wy + 31, 24, 5); R(g, '#3d8446', x - 4, wy + 28, 24, 4); for (let i = 0; i < 8; i++) R(g, ['#e8708a', '#f2c84b', '#f4f0e0'][i % 3], x - 3 + i * 3, wy + 27 + (i % 2) * 2, 3, 3);
    }
    // ivy climbing one corner
    for (let i = 0; i < 55; i++) { const t = rnd(), x = wx - 3 + rnd() * (16 - t * 10), y = wy + wh - 8 - t * 42; R(g, ['#2f6b3a', '#468c46', '#62ad55'][i % 3], x, y, 4, 3); }
    // roof: rows of rounded shingles, each a slightly different shade
    const top = 14, rows = 9, half = y => (w + 14) / 2 - Math.max(0, 24 - (y - top) * .62), cx = (w + 16) / 2;
    for (let r = 0; r < rows; r++) { const y = top + r * 6, l = cx - half(y + 6), rt = cx + half(y + 6);
      R(g, tone(roof, -.4), l, y, rt - l, 9);
      for (let x = l - (r % 2) * 4; x < rt; x += 8) { const a = Math.max(x, l), b = Math.min(x + 7, rt), k = rnd() * .2 - .1 - (x > cx + w * .22 ? .14 : 0) + (x < cx - w * .25 ? .08 : 0);
        if (b - a < 2) continue; R(g, tone(roof, k), a, y, b - a, 7); R(g, tone(roof, k), a + 1, y + 7, b - a - 2, 1); R(g, tone(roof, k + .22), a, y, b - a - 1, 1); R(g, tone(roof, k - .25), b - 2, y + 2, 2, 5); }
    }
    R(g, tone(roof, -.3), cx - half(top) - 2, top - 4, half(top) * 2 + 4, 6); R(g, tone(roof, .25), cx - half(top) - 2, top - 4, half(top) * 2 + 4, 2);
    if (style.snow) { for (let x = cx - half(top) - 2; x < cx + half(top) + 2; x += 3) R(g, '#f4f9ff', x, top - 5, 4, 7 + Math.round(Math.sin(x * .4) * 2 + 2));
      for (let x = 4; x < w + 12; x += 5) { R(g, '#f4f9ff', x, top + rows * 6 - 3, 6, 4 + (x % 3)); if (x % 4 === 0) R(g, '#bfe0f8', x + 2, top + rows * 6 + 4, 2, 6); } }
    R(g, beam, 2, top + rows * 6 + 1, w + 12, 4); R(g, '#a8765a', 2, top + rows * 6 + 1, w + 12, 1);
    g.fillStyle = 'rgba(60,30,40,0.32)'; g.fillRect(wx, wy + 1, ww, 7); // shade under the eaves
    if (sign) { // a gabled dormer carrying the shop sign
      for (let j = 0; j < 16; j++) { R(g, tone(roof, -.3), cx - 4 - j * 1.3, 24 + j, 8 + j * 2.6, 1); R(g, tone(roof, .1), cx - 4 - j * 1.3, 24 + j, 3, 1); }
      R(g, '#e6d2aa', cx - 17, 40, 34, 27); R(g, beam, cx - 19, 39, 38, 3); R(g, beam, cx - 19, 39, 3, 29); R(g, beam, cx + 16, 39, 3, 29); R(g, beam, cx - 19, 66, 38, 3);
      const x = cx - 13;
      if (sign === 'mug') { R(g, '#9a6434', x + 5, 46, 13, 17); R(g, '#f4f0e0', x + 4, 43, 15, 6); R(g, '#c08a52', x + 18, 50, 5, 9); R(g, '#565064', x + 5, 52, 13, 2); }
      if (sign === 'bed') { R(g, '#6b4430', x + 2, 46, 3, 17); R(g, '#f4f0e0', x + 5, 50, 7, 5); R(g, '#3f6fd0', x + 5, 55, 19, 6); R(g, '#6b4430', x + 22, 53, 3, 10); }
      if (sign === 'coin') { R(g, '#c8922c', x + 6, 45, 14, 17); R(g, '#f0c040', x + 8, 47, 10, 13); R(g, '#fff0b0', x + 9, 48, 3, 8); R(g, '#c8922c', x + 12, 49, 2, 9); }
      if (sign === 'bag') { R(g, '#a8723f', x + 5, 50, 16, 13); R(g, '#c8925a', x + 7, 48, 12, 4); R(g, '#6b4430', x + 9, 43, 8, 5); R(g, '#f0c040', x + 11, 54, 4, 4); }
      if (sign === 'anvil') { R(g, '#565064', x + 3, 47, 20, 6); R(g, '#9a94a4', x + 3, 47, 20, 2); R(g, '#565064', x + 10, 53, 7, 6); R(g, '#565064', x + 6, 59, 15, 4); }
      if (sign === 'star') { R(g, '#f0c040', x + 11, 43, 5, 19); R(g, '#f0c040', x + 4, 50, 19, 5); R(g, '#f0c040', x + 7, 46, 13, 13); R(g, '#fff0b0', x + 10, 49, 4, 4); }
      if (sign === 'armor') { R(g, '#9aa4b8', x + 6, 45, 15, 17); R(g, '#9aa4b8', x + 2, 45, 5, 7); R(g, '#9aa4b8', x + 20, 45, 5, 7); R(g, '#d8dee8', x + 8, 47, 4, 12); R(g, '#f0c040', x + 6, 56, 15, 3); }
      if (sign === 'sword') { for (let i = 0; i < 14; i++) R(g, i % 2 ? '#c9d2e2' : '#8e96a8', x + 21 - i, 43 + i, 4, 3); R(g, '#6b4430', x + 5, 53, 10, 10); R(g, '#f0c040', x + 8, 56, 5, 5); }
      if (sign === 'potion') { R(g, '#6b4430', x + 10, 43, 7, 4); R(g, '#c9d2e2', x + 10, 47, 7, 5); R(g, '#d8456c', x + 6, 52, 15, 11); R(g, '#d8456c', x + 8, 50, 11, 2); R(g, '#f8b0c4', x + 8, 54, 4, 4); }
      if (sign === 'shield') { R(g, '#f0c040', x + 4, 43, 19, 14); R(g, '#f0c040', x + 7, 57, 13, 4); R(g, '#f0c040', x + 10, 61, 7, 3); R(g, '#3f6fd0', x + 6, 45, 15, 11); R(g, '#3f6fd0', x + 9, 56, 9, 4); R(g, '#fff', x + 12, 46, 3, 13); R(g, '#fff', x + 8, 50, 11, 3); }
    }
  });
}

// ---------- trees ----------
function canopy(g, cx, cy, rx, ry, shades, n) {
  const clumps = []; for (let i = 0; i < n; i++) { const a = rnd() * 6.29, d = Math.sqrt(rnd()); clumps.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry]); }
  const disc = (c, x, y, r) => { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j)); R(g, c, x - w, y + j, w * 2 + 1, 1); } };
  disc(shades[0], cx, cy, Math.min(rx, ry)); for (const [x, y] of clumps) disc(shades[0], x, y, 7);
  clumps.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of clumps) {
    const lit = (cx - x) / rx + (cy - y) / ry, k = lit > .7 ? 3 : lit > 0 ? 2 : 1;
    disc(shades[0], x + 1, y + 2, 5); disc(shades[k], x, y, 5); disc(shades[Math.min(4, k + 1)], x - 1, y - 2, 2);
    R(g, shades[Math.min(4, k + 1)], x + 2, y - 3, 2, 1); R(g, shades[k - 1], x - 4, y + 2, 2, 1);
  }
}
const LEAF = [['#1f4a34', '#2f6b3a', '#43894a', '#5ea84e', '#8ac862'], ['#1c4440', '#286052', '#387c62', '#529a70', '#7cbc84'], ['#4a4a24', '#6e6a2c', '#948a34', '#bcae40', '#e0d466']];
const tree = (kind = 0) => sheet(76, 92, g => {
  R(g, '#6e4630', 32, 52, 13, 34); R(g, '#8a5c3e', 32, 52, 4, 34); R(g, '#4c3020', 40, 52, 5, 34); for (let y = 58; y < 84; y += 7) R(g, '#4c3020', 35 + (y % 3), y, 2, 4);
  R(g, '#6e4630', 26, 83, 25, 4); R(g, '#6e4630', 22, 86, 9, 3); R(g, '#4c3020', 47, 86, 9, 3);
  canopy(g, 38, 34, 28, 24, LEAF[kind % 3], 62);
});
const pine = (snow) => sheet(58, 96, g => {
  R(g, '#5c3a2a', 25, 76, 9, 16);
  for (let t = 4; t >= 0; t--) { const y = 10 + t * 15, half = 12 + t * 4; for (let j = 0; j < 24; j++) { const w = Math.round(half * j / 23), jag = j > 19 ? (j % 2) * 3 : 0; R(g, '#2c5c46', 29 - w, y + j - 8 - jag, w * 2 + 1, 1); R(g, '#418058', 29 - w, y + j - 8 - jag, Math.round(w * .8), 1); R(g, '#1d4236', 29 + Math.round(w * .45), y + j - 8, Math.round(w * .55), 1); }
    for (let i = 0; i < half; i++) R(g, i % 2 ? '#5c9c68' : '#1d4236', 29 - half + rnd() * half * 2, y + 6 + rnd() * 9, 2, 2);
    if (snow) for (let i = 0; i < half * 2; i++) R(g, i % 3 ? '#f4f9ff' : '#c4ddf4', 29 - half * .8 + rnd() * half * 1.6, y + rnd() * 10 - 2, 4, 2); }
});
const lamp = () => sheet(20, 54, g => { R(g, '#3a3444', 8, 16, 4, 36); R(g, '#3a3444', 4, 50, 12, 3); R(g, '#3a3444', 3, 3, 14, 3); R(g, '#ffd57a', 5, 6, 10, 11); R(g, '#fff4c8', 7, 8, 4, 6); R(g, '#3a3444', 4, 16, 12, 3); });
const fence = w => sheet(w, 24, g => { R(g, '#8a5a34', 0, 8, w, 3); R(g, '#8a5a34', 0, 15, w, 3); for (let x = 2; x < w - 4; x += 12) { R(g, '#a8723f', x, 3, 5, 19); R(g, '#c8925a', x, 3, 2, 19); } });
const barrel = () => sheet(20, 24, g => { blob(g, '#9a6434', 2, 2, 16, 20, 3); R(g, '#565064', 2, 6, 16, 2); R(g, '#565064', 2, 16, 16, 2); R(g, '#c08a52', 4, 3, 10, 2); });
const fountain = frame => sheet(100, 100, g => {
  const oval = (c, cy, rx, ry) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2)); R(g, c, 50 - w, cy + y, w * 2, 1); } };
  oval('#6f687c', 74, 46, 22); oval('#a9a2b4', 68, 46, 22); oval('#d3cddb', 66, 43, 20); oval('#2f78b8', 67, 38, 16); oval('#4a9ad8', 66, 33, 12);
  R(g, '#a9a2b4', 43, 30, 14, 38); R(g, '#d3cddb', 43, 30, 4, 38); oval('#a9a2b4', 36, 18, 7); oval('#4a9ad8', 34, 14, 4);
  R(g, '#d3cddb', 47, 12, 6, 22); oval('#f0c040', 10, 5, 5);
  // carved stonework: blocks round the basin, rings on the column, ripples
  for (let i = 0; i < 18; i++) { const t = i / 18 * 6.283, x = 50 + Math.cos(t) * 44.5, y = 66 + Math.sin(t) * 21; R(g, '#8a839a', x, y - 1, 2, 3); R(g, '#e8e4f0', x + 2, y - 1, 2, 1); }
  for (let i = 1; i < 12; i++) { const x = 50 + Math.cos(i / 12 * 3.14159) * 45, y = 74 + Math.sin(i / 12 * 3.14159) * 21; R(g, '#57506a', x, y - 4, 1, 7); R(g, '#8a839a', x + 2, y - 3, 4, 2); }
  for (const [y, w] of [[30, 20], [44, 18], [62, 22]]) { R(g, '#d3cddb', 50 - w / 2, y, w, 4); R(g, '#77708a', 50 - w / 2, y + 3, w, 2); }
  for (const y of [49, 54]) { R(g, '#77708a', 47, y, 6, 2); R(g, '#e8e4f0', 48, y - 1, 2, 1); }
  for (let i = 0; i < 26; i++) { const t = i * 2.4, r = ((i * 3 + frame * 2) % 14) / 14; R(g, '#8fd0f4', 50 + Math.cos(t) * (14 + r * 22), 67 + Math.sin(t) * (7 + r * 7), 3, 1); }
  for (let i = 0; i < 9; i++) { const t = (i + frame / 3) % 9 / 9; for (const s of [-1, 1]) R(g, '#bfe6ff', 50 + s * (8 + t * 20), 34 + t * t * 30 - t * 6, 2, 3); }
  for (let i = 0; i < 8; i++) R(g, '#dff4ff', 20 + ((i * 23 + frame * 7) % 60), 62 + (i * 5) % 12, 4, 1);
});

// ---------- the small things that make it feel lived in ----------
const bush = berry => sheet(32, 24, g => { blob(g, '#2f6b3a', 2, 8, 28, 14, 6); blob(g, '#3d8446', 5, 3, 16, 13, 6); blob(g, '#4c9a50', 15, 5, 13, 11, 5); for (let i = 0; i < 16; i++) R(g, '#6fb85a', 5 + rnd() * 22, 5 + rnd() * 13, 2, 1); if (berry) for (let i = 0; i < 9; i++) R(g, berry, 5 + rnd() * 21, 6 + rnd() * 13, 2, 2); });
const rock = () => sheet(24, 18, g => { blob(g, '#8c8a98', 3, 5, 17, 11, 4); blob(g, '#a6a4b2', 6, 3, 9, 7, 3); R(g, '#5c8a48', 4, 13, 6, 2); });
const bed = w => sheet(w, 22, g => { R(g, '#6b4430', 1, 8, w - 2, 12); R(g, '#8a5a34', 1, 8, w - 2, 3); R(g, '#4a3020', 3, 10, w - 6, 5); for (let x = 4; x < w - 5; x += 6) { const c = ['#e8708a', '#f2c84b', '#f4f0e0', '#8fb4f0', '#d8453c'][(x / 6 | 0) % 5]; R(g, '#3d8446', x + 1, 6, 1, 6); R(g, '#4c9a50', x - 1, 9, 5, 2); R(g, c, x, 3 + (x % 3), 3, 3); R(g, '#ffe9a0', x + 1, 4 + (x % 3), 1, 1); } });
const bench = () => sheet(40, 24, g => { R(g, '#8a5a34', 3, 3, 34, 4); R(g, '#a8723f', 3, 9, 34, 3); R(g, '#c08a52', 2, 13, 36, 5); for (const x of [5, 32]) { R(g, '#4a3020', x, 3, 3, 19); } });
const crate = () => sheet(20, 22, g => { R(g, '#a8723f', 2, 3, 16, 17); R(g, '#c8925a', 2, 3, 16, 3); R(g, '#7a4a28', 2, 3, 2, 17); R(g, '#7a4a28', 16, 3, 2, 17); R(g, '#7a4a28', 2, 18, 16, 2); for (let i = 0; i < 12; i++) R(g, '#7a4a28', 4 + i, 6 + i, 2, 1); });
const sack = () => sheet(20, 22, g => { blob(g, '#c4a878', 3, 6, 14, 14, 5); R(g, '#c4a878', 7, 3, 6, 4); R(g, '#7a4a28', 6, 6, 8, 2); R(g, '#a68a5c', 6, 14, 3, 2); });
const sign = () => sheet(36, 36, g => { R(g, '#6b4430', 16, 12, 4, 23); blob(g, '#c8a06a', 2, 3, 30, 9, 1); R(g, '#c8a06a', 32, 5, 2, 5); blob(g, '#b48a58', 6, 14, 27, 8, 1); R(g, '#b48a58', 4, 16, 2, 4); for (let x = 6; x < 28; x += 4) { R(g, '#5a3a24', x, 7, 2, 1); R(g, '#5a3a24', x + 3, 18, 2, 1); } });
const wishingWell = () => sheet(48, 58, g => { for (const x of [7, 37]) R(g, '#6b4430', x, 14, 4, 30); for (let j = 0; j < 14; j++) { R(g, j % 5 === 4 ? '#7a2e28' : '#b8483c', 18 - j * 1.2, 2 + j, 12 + j * 2.4, 1); } R(g, '#8a5a34', 11, 20, 26, 3); R(g, '#c9d2e2', 23, 23, 1, 9); blob(g, '#9a6434', 19, 31, 10, 8, 1); blob(g, '#8c8a98', 5, 38, 38, 18, 5); R(g, '#2a3a5a', 10, 40, 28, 5); for (let y = 46; y < 54; y += 5) for (let x = 7 + (y % 2) * 4; x < 38; x += 9) R(g, '#a6a4b2', x, y, 7, 3); });
const stall = cloth => sheet(72, 62, g => { for (const x of [5, 63]) R(g, '#6b4430', x, 16, 4, 42); for (let i = 0; i < 8; i++) { const c = i % 2 ? '#f0ead8' : cloth; R(g, c, 2 + i * 8.5, 6, 9, 14); R(g, c, 3 + i * 8.5, 20, 7, 3); R(g, tone(c, -.2), 2 + i * 8.5, 16, 9, 4); } R(g, '#a8723f', 4, 36, 64, 6); R(g, '#8a5a34', 6, 42, 60, 16); for (let x = 12; x < 62; x += 12) R(g, '#6e4428', x, 42, 1, 16); for (let i = 0; i < 12; i++) { const c = ['#d8453c', '#e8b83c', '#7ab84a', '#d8772c'][(i / 3) | 0]; blob(g, c, 8 + i * 4.8, 30 + (i % 2) * 2, 6, 6, 2); } });
const banner = c => sheet(16, 44, g => { R(g, '#3a3444', 1, 2, 14, 2); R(g, c, 3, 4, 10, 30); R(g, c, 3, 34, 3, 4); R(g, c, 10, 34, 3, 4); R(g, '#f0c040', 7, 10, 2, 14); R(g, '#f0c040', 4, 14, 8, 2); R(g, tone(c, -.3), 11, 4, 2, 30); });
const pond = () => sheet(130, 76, g => { const oval = (c, rx, ry) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2) + Math.sin(y * .7) * 2); R(g, c, 65 - w, 38 + y, w * 2, 1); } }; oval('#8c8a98', 60, 34); oval('#5a7a4a', 57, 31); oval('#2f78b8', 53, 28); oval('#4a9ad8', 40, 19); for (const [x, y] of [[36, 30], [82, 46], [60, 54]]) { blob(g, '#3d8446', x, y, 12, 7, 3); R(g, '#e8708a', x + 4, y, 3, 3); } for (let i = 0; i < 9; i++) R(g, '#bfe6ff', 28 + rnd() * 70, 20 + rnd() * 34, 6, 1); });

// ---------- things of other lands ----------
const oak = (leaves, trunk = '#6e4630') => sheet(76, 92, g => {
  R(g, trunk, 32, 52, 13, 34); R(g, tone(trunk, .2), 32, 52, 4, 34); R(g, tone(trunk, -.3), 40, 52, 5, 34); R(g, trunk, 24, 84, 29, 4);
  canopy(g, 38, 34, 28, 24, leaves, 62);
});
const dead = (c = '#6a5648') => sheet(56, 74, g => {
  R(g, c, 24, 26, 9, 44); R(g, tone(c, .2), 24, 26, 3, 44); R(g, c, 18, 68, 21, 3);
  for (const [x, y, dx, dy, n] of [[25, 40, -1, -1, 16], [31, 34, 1, -1, 18], [26, 28, -.5, -1, 20], [30, 27, .4, -1, 18]]) for (let i = 0; i < n; i++) { R(g, c, x + dx * i, y + dy * i, i < n / 2 ? 4 : 2, 2); if (i === n >> 1) for (let j = 0; j < 7; j++) R(g, c, x + dx * i - dx * j, y + dy * i - j, 2, 2); }
});
const palm = () => sheet(72, 92, g => {
  for (let i = 0; i < 58; i++) { const x = 30 + Math.round(Math.sin(i / 30) * 7); R(g, i % 7 < 2 ? '#7a5230' : '#a8764a', x, 88 - i, 8, 2); }
  for (const [dx, dy] of [[-1, .1], [1, .15], [-.7, -.6], [.75, -.55], [0, -.9], [-.9, .6], [.9, .65]]) for (let i = 0; i < 30; i++) { const x = 41 + dx * i, y = 30 + dy * i + i * i * .016; R(g, i % 3 ? '#3d9a4a' : '#2c7040', x - 3, y - 2, 7, Math.max(2, 7 - i / 6)); R(g, '#8ac862', x - 2, y - 2, 4, 1); }
  for (const x of [36, 43]) blob(g, '#8a5a34', x, 32, 8, 8, 3);
});
const cactus = () => sheet(40, 62, g => { blob(g, '#3f8a50', 14, 6, 13, 53, 5); blob(g, '#3f8a50', 3, 22, 9, 20, 4); R(g, '#3f8a50', 8, 36, 8, 8); blob(g, '#3f8a50', 29, 14, 9, 20, 4); R(g, '#3f8a50', 25, 28, 8, 8); for (let y = 10; y < 56; y += 7) { R(g, '#cfe8a0', 17, y, 1, 2); R(g, '#cfe8a0', 23, y + 3, 1, 2); } R(g, '#e8708a', 18, 4, 5, 4); });
const boulder = (c = '#8c8a98', moss) => sheet(48, 42, g => { blob(g, tone(c, -.15), 3, 14, 42, 26, 9); blob(g, c, 6, 7, 28, 28, 10); blob(g, tone(c, .18), 11, 5, 15, 13, 6); R(g, tone(c, -.35), 24, 20, 2, 12); R(g, tone(c, -.35), 26, 30, 8, 2); if (moss) for (let i = 0; i < 40; i++) R(g, moss, 8 + rnd() * 26, 6 + rnd() * 9, 3, 2); });
const crystal = c => sheet(34, 46, g => { for (const [x, h, w] of [[4, 20, 8], [22, 26, 9], [11, 40, 12]]) { for (let j = 0; j < h; j++) { const n = j < w ? Math.round((j + 2) * w / (w + 2)) : w, l = x + (w - n) / 2, y = 43 - h + j; R(g, c, l, y, n, 1); R(g, tone(c, .5), l, y, Math.max(1, n / 3), 1); R(g, tone(c, -.3), l + n - 3, y, 3, 1); } } blob(g, '#565064', 2, 39, 30, 6, 2); });
const pillar = (c = '#c4bcae', broken) => sheet(30, 72, g => { const top = broken ? 30 : 6; R(g, c, 7, top, 16, 66 - top); R(g, tone(c, .25), 7, top, 4, 66 - top); R(g, tone(c, -.25), 19, top, 4, 66 - top); for (let x = 11; x < 19; x += 4) R(g, tone(c, -.15), x, top + 4, 1, 58 - top); blob(g, c, 3, 62, 24, 9, 1); if (broken) for (let x = 7; x < 23; x += 3) R(g, c, x, top - 2 - rnd() * 6, 3, 8); else { blob(g, c, 3, 2, 24, 9, 1); R(g, tone(c, .3), 4, 3, 20, 2); } });
const shroom = c => sheet(30, 34, g => { R(g, '#e8dcc0', 12, 16, 7, 16); R(g, '#c8b898', 16, 16, 3, 16); blob(g, c, 2, 4, 26, 15, 7); for (const [x, y] of [[8, 8], [17, 6], [21, 12], [11, 13]]) R(g, '#fff6e0', x, y, 3, 2); });
const reeds = () => sheet(28, 34, g => { for (let i = 0; i < 9; i++) { const x = 3 + i * 2.6, h = 14 + (i * 7) % 16; R(g, i % 2 ? '#6e8a48' : '#4c6e3a', x, 32 - h, 2, h); if (i % 3 === 0) R(g, '#8a5a34', x - 1, 32 - h - 2, 4, 7); } });
const stalag = (c = '#6e6478') => sheet(26, 46, g => { for (const [x, h, w] of [[2, 22, 11], [10, 42, 14]]) for (let j = 0; j < h; j++) { const n = Math.max(2, Math.round(w * (j + 3) / (h + 3))), l = x + (w - n) / 2; R(g, c, l, 44 - h + j, n, 1); R(g, tone(c, .25), l, 44 - h + j, Math.max(1, n / 3), 1); R(g, tone(c, -.3), l + n - 3, 44 - h + j, 3, 1); } });
const torch = frame => sheet(16, 34, g => { R(g, '#4a3020', 6, 16, 4, 16); R(g, '#565064', 4, 15, 8, 4); const f = [0, 2, 1][frame]; R(g, '#e8702c', 4, 6 + f, 8, 9 - f); R(g, '#f8b830', 5, 4 + f, 5, 10 - f); R(g, '#fff0b0', 7, 9, 3, 5); });
const stump = () => sheet(26, 22, g => { blob(g, '#6e4630', 3, 6, 20, 14, 4); blob(g, '#c8a06a', 4, 4, 18, 8, 3); R(g, '#8a6440', 9, 7, 8, 2); });
const bones = () => sheet(30, 18, g => { blob(g, '#e8e0cc', 4, 3, 11, 10, 4); R(g, '#3a3444', 6, 7, 3, 3); R(g, '#3a3444', 11, 7, 3, 3); R(g, '#e8e0cc', 16, 11, 12, 3); R(g, '#e8e0cc', 26, 9, 3, 7); });
const grave = () => sheet(22, 30, g => { blob(g, '#9a96a6', 3, 3, 16, 25, 6); R(g, '#6e6a7c', 9, 9, 4, 12); R(g, '#6e6a7c', 6, 12, 10, 3); R(g, '#5c8a48', 2, 25, 18, 3); });

Aether.kit = { oak, dead, palm, cactus, boulder, crystal, pillar, shroom, reeds, stalag, torch, stump, bones, grave, canopy, sheet, R, tone, blob, noise, rnd, house, tree, pine, lamp, fence, barrel, fountain, bush, rock, bed, bench, crate, sack, sign, wishingWell, stall, banner, pond };
})();

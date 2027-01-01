// Other hairstyles and face shapes for the puppet, drawn by code in 2px blocks
// so they match its size. The original spiky head stays as it is.
(function () {
  const INK = '#17121f', W = 37, H = 31, made = new Map();
  const tone = (hex, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, '0'); }).join('');
  // half-widths of the face, one per row from the brow (row 16) to the chin
  const FACES = {
    round:   [10, 10, 10, 10, 10, 10, 10, 9, 9, 8, 7, 5],
    oval:    [9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 5, 4, 3],
    square:  [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 9],
    pointed: [10, 10, 10, 10, 10, 9, 8, 7, 5, 4, 3, 2, 1],
    broad:   [12, 12, 12, 12, 12, 12, 12, 11, 10, 8]
  };

  function paint(view, look) {
    const front = view === 'front', cx = front ? 15 : 20;
    const style = look.hairStyle || 'short';
    const hair = look.hair && look.hair[0] === '#' ? look.hair : '#332c48';
    const skin = look.skin && look.skin[0] === '#' ? look.skin : '#f8c8a0';
    const eyes = look.eyes && look.eyes[0] === '#' ? look.eyes : '#4a3a68';
    const dot = [];
    const R = (color, x, y, w = 1, h = 1) => dot.push([color, x, y, w, h]);
    const oval = (color, x, y, rx, ry) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + 0.4)) ** 2))); R(color, x - w, y + j, w * 2 + 1); } };
    const lock = (color, x, y, w, h) => { R(color, x + 1, y, w - 2); R(color, x, y + 1, w, h - 2); R(color, x + 1, y + h - 1, w - 2); R(tone(color, -0.25), x + w - 2, y + 2, 2, h - 3); };
    const layers = []; // each layer gets its own dark edge
    const layer = draw => { dot.length = 0; draw(); layers.push(dot.slice()); };

    if (front) layer(() => { // hair behind the face
      if (style === 'long') lock(hair, cx - 13, 12, 27, 19);
      if (style === 'bob') lock(hair, cx - 13, 12, 27, 15);
      if (style === 'ponytail') lock(hair, cx + 9, 9, 8, 19);
    });
    layer(() => { // face, or the back of the neck and head
      if (front) {
        const rows = FACES[look.faceShape] || FACES.round;
        rows.forEach((w, i) => { R(skin, cx - w, 16 + i, w * 2 + 1); R(tone(skin, -0.18), cx + w - 1, 16 + i, 2); });
        R(skin, cx - 12, 20, 2, 3); R(skin, cx + 11, 20, 2, 3);
      } else oval(skin, cx, 18, 10, 9);
    });
    if (front) layer(() => {});
    const face = () => {
      if (!front) return;
      for (const x of [cx - 7, cx + 2]) { R(INK, x, 19, 5, 1); R('#fff', x + 1, 20, 3, 4); R(eyes, x + 1, 20, 2, 4); R(INK, x + 1, 21, 1, 2); R('#fff', x + 1, 20, 1, 1); }
      R('#f09a92', cx - 9, 24, 3, 1); R('#f09a92', cx + 6, 24, 3, 1); R(tone(skin, -0.45), cx - 1, 25, 3, 1);
    };
    const overlay = []; dot.length = 0; face(); overlay.push(...dot);

    layer(() => { // hair on top
      const top = () => { oval(hair, cx, 11, 13, 8); R(hair, cx - 13, 11, 27, 4); };
      const tuft = (x, y, w, h) => R(hair, cx + x, y, w, h);
      if (style === 'mohawk') {
        if (front) { R(tone(skin, -0.12), cx - 12, 12, 25, 4); oval(skin, cx, 12, 11, 6); R(hair, cx - 3, 3, 7, 13); for (const [x, y] of [[-3, 0], [0, -1], [2, 1]]) tuft(x, y, 2, 5); }
        else { oval(skin, cx, 15, 11, 9); R(hair, cx - 3, 2, 7, 22); tuft(-2, 0, 4, 3); }
        return;
      }
      if (style === 'afro') {
        oval(hair, cx, 11, 14, 10);
        for (const [x, y] of [[-11, 5], [-6, 2], [0, 1], [6, 2], [11, 5], [-12, 12], [12, 12], [-12, 18], [12, 18]]) oval(hair, cx + x, y + 1, 3, 3);
        if (front) R(hair, cx - 11, 14, 23, 2); else oval(hair, cx, 17, 13, 9);
        return;
      }
      if (style === 'bald') { oval(skin, cx, 15, 11, 8); R('#fff8', cx - 6, 10, 4, 2); if (front) { R(hair, cx - 12, 15, 3, 7); R(hair, cx + 10, 15, 3, 7); } else R(hair, cx - 11, 18, 23, 6); return; }
      top();
      if (front) {
        if (style === 'short' || style === 'ponytail') { for (const [x, h] of [[-12, 8], [-9, 4], [-5, 3], [-1, 4], [3, 2], [7, 3], [10, 8]]) R(hair, cx + x, 14, 3, h); }
        if (style === 'long' || style === 'braids') { R(hair, cx - 13, 14, 4, 11); R(hair, cx + 10, 14, 4, 11); R(hair, cx - 9, 14, 8, 3); R(hair, cx - 9, 17, 4, 1); R(hair, cx + 4, 14, 6, 2); }
        if (style === 'bob') { R(hair, cx - 13, 14, 4, 12); R(hair, cx + 10, 14, 4, 12); R(hair, cx - 9, 14, 19, 4); for (let x = -7; x < 10; x += 4) R(skin, cx + x, 17, 1, 1); }
        if (style === 'bun') { R(hair, cx - 12, 14, 3, 8); R(hair, cx + 10, 14, 3, 8); }
        if (style === 'curly') { R(hair, cx - 13, 13, 4, 7); R(hair, cx + 10, 13, 4, 7); }
        if (style === 'twintails') { R(hair, cx - 12, 14, 4, 6); R(hair, cx + 9, 14, 4, 6); for (const x of [-8, -3, 2, 6]) tuft(x, 14, 4, 3); }
        if (style === 'topknot') { R(hair, cx - 12, 14, 3, 6); R(hair, cx + 10, 14, 3, 6); }
        if (style === 'wavy') { for (let i = 0; i < 5; i++) { tuft(-14 + (i % 2) * 2, 13 + i * 3, 5, 4); tuft(10 - (i % 2) * 2, 13 + i * 3, 5, 4); } tuft(-9, 14, 10, 3); }
        if (style === 'swept') { tuft(-13, 14, 4, 9); tuft(10, 14, 3, 5); for (let i = 0; i < 8; i++) tuft(-10 + i * 2, 14, 3, 9 - i); }
      } else { // from behind the hair covers the head
        if (style === 'long') lock(hair, cx - 13, 10, 27, 21);
        else if (style === 'bob') lock(hair, cx - 13, 10, 27, 17);
        else if (style === 'bun' || style === 'braids') oval(hair, cx, 15, 12, 9);
        else if (style === 'wavy') { oval(hair, cx, 17, 13, 10); for (let i = 0; i < 6; i++) oval(hair, cx - 10 + i * 4, 26 + (i % 2) * 2, 3, 3); }
        else oval(hair, cx, 16, 12, 9);
        if (style === 'ponytail') lock(tone(hair, 0.12), cx - 4, 12, 9, 19);
      }
      if (style === 'bun') { oval(hair, cx, 3, 6, 3); R('#f4f0e6', cx - 5, 6, 11, 2); }
      if (style === 'ponytail') { const x = front ? cx + 11 : cx; R('#3fb6c8', x - 2, front ? 9 : 11, 5, 3); }
      if (style === 'topknot') { oval(hair, cx, 2, 4, 2); tuft(-2, 0, 5, 6); R('#c4333a', cx - 3, 4, 7, 2); }
      if (style === 'twintails') for (const s of [-1, 1]) { const x = cx + s * 12; oval(hair, x, 17, 3, 4); oval(hair, x + s, 23, 3, 4); oval(hair, x + s * 2, 28, 1, 2); R('#ffd657', x - 3, 12, 7, 3); }
      if (style === 'curly') for (const [x, y] of [[-10, 7], [-5, 4], [2, 3], [8, 6], [-12, 12], [11, 12], [-1, 6]]) oval(hair, cx + x, y, 4, 3);
      if (style === 'braids') for (const x of front ? [-14, 10] : [-10, 6]) for (let i = 0; i < 4; i++) { R(hair, cx + x, 18 + i * 3, 5, 2); R(tone(hair, -0.3), cx + x + 1, 20 + i * 3, 3, 1); }
      // tufts breaking the outline, so it reads as hair and not a helmet
      for (const [x, y, w, h] of [[-10, 2, 3, 3], [-6, 1, 2, 3], [-2, 2, 4, 2], [3, 0, 2, 4], [7, 2, 3, 3], [-14, 7, 3, 4], [12, 8, 3, 3], [-15, 12, 3, 2], [13, 13, 3, 2]])
        if (!(style === 'bun' && y < 3)) R(hair, cx + x, y, w, h);
      if (style === 'long' || style === 'bob') for (const x of [-12, -8, 9, 12]) R(hair, cx + x, style === 'long' ? 27 : 24, 2, front ? 3 : 6);
    });

    const small = document.createElement('canvas'); small.width = W; small.height = H;
    const g = small.getContext('2d', { willReadFrequently: true });
    const block = ([color, x, y, w, h]) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    layers.forEach((list, i) => {
      if (!list.length) return;
      g.fillStyle = INK;
      for (const [, x, y, w, h] of list) { g.fillRect(x - 1, y, w + 2, h); g.fillRect(x, y - 1, w, h + 2); }
      list.forEach(block);
      if (i === (front ? 1 : 0)) overlay.forEach(block); // the face sits under the hair
    });
    const px = g.getImageData(0, 0, W, H), d = px.data, base = [1, 3, 5].map(i => parseInt(hair.substr(i, 2), 16));
    const is = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] === 255 && base.every((v, i) => d[(y * W + x) * 4 + i] === v);
    const marks = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!is(x, y)) continue;
      const strand = (x * 7 + Math.floor((y + (x % 5)) / 3) * 11) % 13, side = x - cx;
      if (strand === 0 || strand === 5) marks.push([x, y, -0.32]);
      else if (strand === 8 && y < 16 && side < 4) marks.push([x, y, 0.28]);
      else if (side > 8 || (y > 22 && strand % 2)) marks.push([x, y, -0.18]);
      else if (y < 10 && side < -3 && strand % 3 === 0) marks.push([x, y, 0.16]);
    }
    for (const [x, y, k] of marks) { g.fillStyle = tone(hair, k); g.fillRect(x, y, 1, 1); }
    const big = document.createElement('canvas'); big.width = 73; big.height = 61;
    const bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(small, 0, 0, W, H, 0, 0, W * 2, H * 2);
    return big;
  }

  Aether.heads = {
    custom: look => (look.hairStyle && look.hairStyle !== 'spiky') || (look.faceShape && look.faceShape !== 'classic'),
    make(view, look) {
      const key = [view, look.hairStyle, look.faceShape, look.hair, look.skin, look.eyes].join();
      if (!made.has(key)) { if (made.size > 300) made.clear(); made.set(key, paint(view, look)); }
      return made.get(key);
    }
  };
})();

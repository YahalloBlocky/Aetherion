// Linden Village, drawn entirely by code. Walls come from the things you see.
// Positions below are in picture pixels (1344 x 756). Map data uses 1.5x those.
(function () {
  const art = Aether.paintedTowns.linden;
  const W = 1344, H = 756;
  // Old wall lists described the painting, so they go.
  Object.assign(art, { b: [], j: [], w: [], o: [], top: [], open: {} });

  const RIVER = [[1345,0,1405,100], [1385,100,1450,195], [1420,195,1480,330], [1430,330,1520,420], [1490,400,1580,450], [1560,450,1620,520], [1600,500,1665,640], [1610,640,1680,760], [1570,760,1650,830], [1540,830,1625,900], [1500,900,1580,950], [1430,950,1520,1010], [1400,1010,1470,1134]].map(r => r.map(v => v / 1.5));
  const BRIDGES = [[1405,262,1500,318], [1522,418,1620,468], [1598,642,1700,688], [1522,862,1630,912]].map(r => r.map(v => v / 1.5));
  // the river as one smooth line: where its middle is at any height
  const MID = RIVER.map(([a, b, c, d]) => [(a + c) / 2, (b + d) / 2]);
  function riverAt(y) {
    let i = 0;
    while (i < MID.length - 2 && y > MID[i + 1][1]) i++;
    const [x1, y1] = MID[i], [x2, y2] = MID[i + 1], t = Math.max(0, Math.min(1, (y - y1) / (y2 - y1)));
    return x1 + (x2 - x1) * t * t * (3 - 2 * t);
  }
  const HALF = 25;
  // door position, width, roof color, sign: in the order the shop doors are listed in art.doors
  const HOUSES = {
    home0: [104, '#8a6a3a'], home1: [104, '#4a7a52'], mug: [112, '#b8702c', 'mug'], star: [108, '#5a6478', 'shield'],
    potion: [108, '#3f64a8', 'potion'], bag: [116, '#2f8078', 'bag'], bed: [128, '#7a4a98', 'bed'], armor: [104, '#a84438', 'armor'],
    coin: [104, '#5c6e4c', 'coin'], sword: [108, '#b8483c', 'sword'], anvil: [108, '#4e4a5e', 'anvil']
  };
  // roads as [left, top, width, height]; the plaza is an oval
  const ROADS = [[0,426,1344,44], [646,0,44,756], [60,598,900,30], [598,486,146,66], [255,235,24,200], [498,236,24,200], [568,362,24,74], [750,358,24,78],
    [158,590,24,14], [428,572,24,32], [543,592,24,12], [748,606,24,8], [878,564,24,40], [740,186,150,22]];
  const PLAZA = [668, 224, 92, 74];

  let ground = null; // painted once, then reused

  function paintGround(things) {
    const K = Aether.kit, N = W * H, road = new Uint8Array(N), water = new Uint8Array(N);
    let dx = 0, dy = 0, wob = 0, mid = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (x % 3 === 0) { dx = (K.noise(x, y, 9) - .5) * 9; dy = (K.noise(x + 90, y, 9) - .5) * 9; wob = (K.noise(x, y + 50, 13) - .5) * 9; }
      if (x === 0) mid = riverAt(y);
      const X = x + dx, Y = y + dy, i = y * W + x;
      for (const [a, b, w, h] of ROADS) if (X >= a && X < a + w && Y >= b && Y < b + h) { road[i] = 1; break; }
      if (Math.hypot((X - PLAZA[0]) / PLAZA[2], (Y - PLAZA[1]) / PLAZA[3]) < 1) road[i] = 1;
      if (Math.abs(x + wob - mid) < HALF) water[i] = 1;
    }
    const at = (mask, x, y) => x >= 0 && y >= 0 && x < W && y < H ? mask[y * W + x] : mask[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
    // cobblestones: each pixel joins its nearest stone
    const C = 11, RH = C * .78, cols = Math.ceil(W / C) + 4, rows = Math.ceil(H / RH) + 4, sx = new Float32Array(cols * rows), sy = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      sx[j * cols + i] = (i - 2 + .5 + (K.noise(i * 7.3, j * 3.1, 1) - .5) * .8) * C + (j % 2) * C / 2;
      sy[j * cols + i] = (j - 2 + .5 + (K.noise(i * 2.9, j * 9.7, 1) - .5) * .6) * RH;
    }
    const stone = new Int32Array(N).fill(-2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!road[y * W + x]) continue;
      const j0 = Math.floor(y / RH) + 2, i0 = Math.floor(x / C) + 2; let a = 1e9, b = 1e9, id = 0;
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 2; i <= i0 + 1; i++) {
        const n = j * cols + i, ex = x - sx[n], ey = (y - sy[n]) * 1.25, q = ex * ex + ey * ey;
        if (q < a) { b = a; a = q; id = n; } else if (q < b) b = q;
      }
      stone[y * W + x] = Math.sqrt(b) - Math.sqrt(a) < 1.5 ? -1 : id;
    }
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d', { willReadFrequently: true }), img = g.createImageData(W, H), d = img.data;
    const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
    const GRASS = ['#3c6e3c', '#467c3f', '#518a43', '#609a48', '#6fa84e'].map(rgb), STONE = ['#c2aa8c', '#b29a80', '#cdb799', '#a89078', '#bca890'].map(rgb);
    const GAP = rgb('#705844'), DIRT = rgb('#98785a'), BANK = rgb('#8c8a98'), DEEP = rgb('#2f78b8'), SHALLOW = rgb('#4a9ad8'), FOAM = rgb('#bfe6ff');
    const set = (i, c, k = 1) => { d[i] = c[0] * k; d[i + 1] = c[1] * k; d[i + 2] = c[2] * k; d[i + 3] = 255; };
    for (let y = 0; y < H; y++) {
      let n = 0;
      for (let x = 0; x < W; x++) {
        const p = y * W + x, i = p * 4;
        if (x % 3 === 0) n = K.noise(x, y, 36) * .65 + K.noise(x, y, 11) * .35;
        if (water[p]) {
          const edge = !at(water, x - 4, y) || !at(water, x + 4, y), near = !at(water, x - 14, y) || !at(water, x + 14, y);
          if (edge) set(i, BANK, (x + y * 2) % 9 < 3 ? 1.2 : .9);
          else if ((y * 7 + Math.floor(x / 9) * 13) % 41 === 0 && x % 9 < 6) set(i, FOAM, .9);
          else set(i, near ? DEEP : SHALLOW, .93 + n * .14);
        } else if (road[p]) {
          const s = stone[p];
          if (s === -1) set(i, n > .66 ? GRASS[1] : GAP);
          else {
            const lit = at(stone, x - 1, y - 1) !== s ? 1.16 : at(stone, x + 1, y + 2) !== s ? .8 : 1;
            const edge = !at(road, x - 3, y) || !at(road, x + 3, y) || !at(road, x, y - 3) || !at(road, x, y + 3);
            set(i, edge && n > .55 ? DIRT : STONE[s % 5], lit * (.92 + n * .16));
          }
        } else {
          const k = Math.max(0, Math.min(4, Math.floor((n - .2) * 7.5)));
          const lip = at(road, x, y + 1) || at(road, x, y + 3), sun = at(road, x, y - 2);
          set(i, lip ? GRASS[0] : GRASS[k], sun ? 1.18 : (x + y * 3) % 7 === 0 ? .93 : 1);
        }
      }
    }
    g.putImageData(img, 0, 0);
    const R = K.R, rnd = K.rnd, open = (x, y) => !at(road, x | 0, y | 0) && !at(water, x | 0, y | 0);
    for (let i = 0; i < 2600; i++) { const x = rnd() * W, y = rnd() * H; if (!open(x, y) || !open(x, y + 4)) continue; R(g, '#35663a', x, y, 1, 3); R(g, '#35663a', x + 2, y + 1, 1, 2); R(g, rnd() > .5 ? '#86c25c' : '#6fae52', x + 1, y - 2, 1, 4); R(g, '#86c25c', x - 1, y - 1, 1, 2); }
    for (let c = 0; c < 190; c++) { const x = rnd() * W, y = rnd() * H, col = ['#f4f0e0', '#f2c84b', '#e8708a', '#9fb8f4', '#c890e8'][c % 5]; for (let i = 0; i < 5; i++) { const a = x + rnd() * 16 - 8, b = y + rnd() * 10 - 5; if (!open(a, b)) continue; R(g, '#2f5a34', a, b + 1, 1, 2); R(g, col, a, b - 1, 1, 3); R(g, col, a - 1, b, 3, 1); R(g, '#e8a030', a, b, 1, 1); } }
    // vegetable patch across the river
    for (let j = 0; j < 4; j++) { R(g, '#6b4a34', 1120, 262 + j * 22, 150, 14); R(g, '#83603f', 1120, 262 + j * 22, 150, 3); for (let x = 1126; x < 1266; x += 13) { R(g, '#3d8446', x, 260 + j * 22, 7, 7); R(g, j % 2 ? '#e8833c' : '#d8453c', x + 2, 263 + j * 22, 3, 3); } }
    for (const [, b, , e] of BRIDGES) { // plank bridges with low rails
      const mid = Math.round(riverAt((b + e) / 2)), a = mid - HALF - 10, w = HALF * 2 + 20, y = b + 4, h = e - b - 8;
      g.fillStyle = 'rgba(20,10,40,0.3)'; g.fillRect(a + 4, y + h, w - 4, 8);
      R(g, '#4c3020', a - 1, y - 1, w + 2, h + 2);
      for (let x = a, i = 0; x < a + w; x += 7, i++) { R(g, i % 2 ? '#b07a44' : '#a06c3a', x, y, 6, h); R(g, '#cf9a62', x, y, 1, h); }
      for (const r of [y - 4, y + h - 2]) { R(g, '#4c3020', a - 3, r, w + 6, 5); R(g, '#c08a52', a - 2, r + 1, w + 4, 2); for (const x of [a - 4, a + w - 2]) { R(g, '#4c3020', x, r - 6, 7, 11); R(g, '#d8a870', x + 1, r - 5, 5, 3); } }
    }
    // shadows: sunlight comes from the upper left
    const shades = new Map();
    for (const t of things) {
      let s = shades.get(t.img);
      if (!s) {
        s = document.createElement('canvas'); s.width = t.img.width; s.height = t.img.height;
        const sg = s.getContext('2d'); sg.drawImage(t.img, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#140a28'; sg.fillRect(0, 0, s.width, s.height);
        shades.set(t.img, s);
      }
      g.save(); g.globalAlpha = 0.28; g.setTransform(1, 0, -0.55, -0.26, t.x, t.y); g.drawImage(s, -s.width / 2, -s.height + 4); g.restore();
      const wide = t.img.width * 0.4; g.fillStyle = 'rgba(20,10,40,0.26)'; g.beginPath(); g.ellipse(t.x, t.y - 1, wide, Math.min(9, wide * 0.3), 0, 0, 6.29); g.fill();
    }
    return canvas;
  }

  let village = null; // the things standing in the village, made once
  function layout() {
    const K = Aether.kit, things = [], solid = [];
    const add = (img, x, y, sw, sh, extra) => { things.push({ img, x, y, ...extra }); if (sw) solid.push([x - sw / 2, y - sh, x + sw / 2, y]); };
    const taken = []; // keep scattered plants off these
    const made = {}, few = (name, make) => { const n = (made[name] = (made[name] || 0) + 1) % 3, key = name + ':' + n; return made[key] || (made[key] = make()); }; // three of each is plenty of variety
    for (const [key, [w, roof, sign]] of Object.entries(HOUSES)) {
      const x = art.doors[key][0] / 1.5, y = art.doors[key][1] / 1.5;
      things.push({ img: K.house(w, roof, sign), x, y: y + 2, base: y - 6 });
      solid.push([x - w / 2 + 3, y - 52, x + w / 2 - 3, y - 6]);
      taken.push([x - w / 2 - 14, y - 110, x + w / 2 + 14, y + 16]);
    }
    const spray = [0, 1, 2].map(K.fountain);
    add(spray[0], 668, 252, 88, 40, { spray });
    add(K.wishingWell(), 185, 322, 34, 16); add(K.pond(), 1208, 655, 104, 50);
    add(K.stall('#c8454a'), 590, 700, 66, 16); add(K.stall('#3f6fd0'), 762, 700, 66, 16); add(K.stall('#4a9a56'), 505, 560, 66, 16);
    add(K.sign(), 718, 530, 6, 5);
    for (const [x, y] of art.lamps) add(K.lamp(), x / 1.5, y / 1.5 + 14, 8, 6);
    for (const [x, y] of [[604, 205], [732, 250]]) add(K.bench(), x, y, 34, 7);
    for (const [x, y] of [[760, 170], [840, 170], [1145, 250], [1245, 250], [1145, 362], [1245, 362], [150, 372], [230, 372]]) add(K.fence(84), x, y, 80, 6);
    for (const [x, y] of [[170, 342], [130, 300], [600, 150], [736, 150], [430, 448 + 46]]) add(K.bed(44), x, y, 42, 8);
    for (const [x, y] of [[355, 420], [818, 420], [1000, 425], [545, 592], [330, 590]]) add(K.barrel(), x, y, 15, 9);
    for (const [x, y] of [[470, 418], [985, 418], [235, 590], [952, 592]]) add(K.crate(), x, y, 15, 9);
    for (const [x, y] of [[486, 422], [800, 690], [552, 706]]) add(K.sack(), x, y, 13, 8);
    for (const [x, y] of [[622, 176], [714, 176]]) add(K.banner('#38507c'), x, y, 6, 5);

    // the forest round the village, open where the roads leave
    const gap = (x, y) => (Math.abs(x - 668) < 52 && (y < 140 || y > 640)) || (Math.abs(y - 448) < 50 && (x < 90 || x > 1250));
    const wet = x => y => Math.abs(x - riverAt(y)) < HALF + 30 || Math.abs(x - riverAt(y - 30)) < HALF + 30;
    const plant = (x, y) => { if (gap(x, y) || wet(x)(y) || taken.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) return; const i = Math.round(x * 3 + y); const kind = i % 7 === 1 ? 2 : i % 2; add(i % 3 === 0 ? few('pine', K.pine) : few('tree' + kind, () => K.tree(kind)), x, y, 24, 11); };
    for (let x = 14; x < W; x += 31) { plant(x + (x % 7) - 3, 44 + (x % 5)); plant(x + 14, 78 + (x % 11)); plant(x + (x % 9) - 4, 750 + (x % 4)); }
    for (let y = 108; y < 730; y += 33) { plant(16 + (y % 7), y); plant(1328 - (y % 9), y + 9); }
    for (const [x, y] of [[96, 120], [130, 176], [190, 110], [360, 140], [420, 176], [455, 128], [560, 120], [812, 110], [865, 140], [96, 250], [355, 372], [1035, 195], [1050, 330], [1185, 150], [1270, 190], [1290, 530], [1120, 540], [1240, 726], [90, 660], [250, 700], [370, 690], [920, 700], [1010, 690], [1110, 700]]) plant(x, y);
    // solid edges, so nobody slips between trunks
    solid.push([0, 0, 644, 34], [692, 0, 897, 34], [990, 0, W, 34], [0, 0, 26, 424], [0, 472, 26, H], [W - 26, 0, W, 424], [W - 26, 472, W, H], [0, H - 16, 644, H], [692, H - 16, 930, H], [1000, H - 16, W, H]);

    const clear = (x, y) => !ROADS.some(([a, b, w, h]) => x > a - 18 && x < a + w + 18 && y > b - 8 && y < b + h + 20) && !wet(x)(y - 20) && !(Math.hypot((x - 668) / 115, (y - 224) / 95) < 1)
      && !taken.some(([a, b, c, d]) => x > a && x < c && y > b && y < d) && !things.some(t => Math.abs(t.x - x) < t.img.width / 2 + 12 && Math.abs(t.y - y) < 26)
      && !Object.values(art.nodes).flat().some(([a, b]) => Math.hypot(a / 1.5 - x, b / 1.5 - y) < 34) && !(y > 180 && y < 225 && x > 735 && x < 895);
    for (let i = 0, count = 0; i < 1500 && count < 70; i++) {
      const x = 50 + K.rnd() * (W - 100), y = 100 + K.rnd() * (H - 140);
      if (!clear(x, y)) continue;
      count++;
      const flower = ['#d8453c', undefined, '#8a48c8', undefined, '#f2c84b'][count % 5];
      if (count % 5 === 0) add(few('rock', K.rock), x, y, 14, 7);
      else add(few('bush' + flower, () => K.bush(flower)), x, y, 22, 8);
    }
    // bank of the river, except at the bridges
    const water = [];
    for (let y = 0; y < H; y += 10) { const m = riverAt(y + 5); water.push([m - HALF + 4, y, m + HALF - 4, y + 10]); }
    return { things, solid, water };
  }

  art.draw = function (map, g, fill, u) {
    village = village || layout();
    ground = ground || paintGround(village.things);
    const S = u * 1.5; // game units per picture pixel
    const data = r => r.map(v => v * 1.5);
    for (const r of village.water) fill(data(r), 1);
    for (const [, b, , e] of BRIDGES) { const m = riverAt((b + e) / 2); fill(data([m - HALF - 22, b + 4, m + HALF + 22, e - 4]), 0); }
    for (const r of village.solid) fill(data(r), 1);
    // doorsteps and road ends stay open
    for (const d of map.def.doors || []) fill([(d.x - 14) / u, (d.y - 2) / u, (d.x + 14) / u, (d.y + 30) / u], 0);
    g.drawImage(ground, 0, 0, map.picture.width, map.picture.height);

    for (const t of village.things) {
      const w = t.img.width * S, h = t.img.height * S;
      const o = { image: t.img, x: (t.x - t.img.width / 2) * S, y: (t.y - t.img.height + 4) * S, w, h, baseY: (t.base === undefined ? t.y : t.base) * S };
      if (t.spray) Object.defineProperty(o, 'image', { get: () => t.spray[Math.floor(performance.now() / 130) % 3] });
      if (t.img.width === 130) o.baseY = -1e6; // the pond lies flat
      map.objects.push(o);
    }
    // the small map shows buildings and trees too
    const mini = document.createElement('canvas'); mini.width = map.picture.width / 2; mini.height = map.picture.height / 2;
    const m = mini.getContext('2d'); m.drawImage(ground, 0, 0, mini.width, mini.height);
    for (const t of village.things) m.drawImage(t.img, (t.x - t.img.width / 2) / 2, (t.y - t.img.height + 4) / 2, t.img.width / 2, t.img.height / 2);
    map.mini = mini;
  };
})();

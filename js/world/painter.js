// Draws every other map by code, in the same style as Linden Village.
// Doors, roads out, people, monsters and dungeon gates stay where the map data puts them.
// Roads are laid between them first, and scenery only goes where there is no road,
// so whatever looks open can be walked on.
(function () {
  const A = 1.1; // game units per art pixel, the same on every map

  // ground shades (dark to light), road [fill, edge, speck], what grows or stands there
  const THEMES = {
    meadow: { ground: ['#3c6e3c', '#467c3f', '#518a43', '#609a48', '#6fa84e'], road: ['#a89078', '#6e5a44', '#c8b498'], water: ['#8c8a98', '#2f78b8', '#4a9ad8'],
      trees: ['oak', 'oak2', 'pine', 'gold'], small: ['bush', 'bush', 'flowerbush', 'rock', 'stump'], tufts: '#86c25c', flowers: true },
    enchanted: { ground: ['#23455a', '#2a5466', '#316270', '#3a7478', '#478a82'], road: ['#8a86a8', '#4c4870', '#b4b0d4'], water: ['#8c8ab8', '#2c6a9c', '#46a0c8'],
      trees: ['teal', 'violet', 'teal', 'shroomBig'], small: ['shroom', 'shroom2', 'crystalP', 'bush'], tufts: '#7ad0b0', flowers: true, glow: true },
    snow: { ground: ['#b4c8dc', '#c6d8e8', '#d6e4f0', '#e4eef6', '#f2f8fc'], road: ['#a8b0c0', '#788098', '#c8d0e0'], water: ['#eef6ff', '#6ab0d8', '#a8dcf0'],
      trees: ['snowpine', 'snowpine', 'snowpine', 'dead'], small: ['snowrock', 'stump', 'crystalB', 'snowrock'], tufts: '#ffffff' },
    ash: { ground: ['#3a3038', '#453840', '#504048', '#5c4a50', '#6a5458'], road: ['#8a7a72', '#4a3c38', '#a89890'], water: ['#3a2830', '#d8481c', '#f89830'],
      trees: ['dead', 'dead', 'lavarock', 'stalagR'], small: ['ashrock', 'bones', 'ashrock', 'crystalR'], tufts: '#7a6468', glow: true },
    sand: { ground: ['#c8a468', '#d4b276', '#dfc084', '#e8cc92', '#f0d8a2'], road: ['#c4a074', '#94704a', '#e4c898'], water: ['#e8d8a8', '#2f98b8', '#50bcd0'],
      trees: ['cactus', 'cactus', 'palm', 'sandrock'], small: ['sandrock', 'bones', 'deadsmall', 'sandrock'], tufts: '#b89458' },
    swamp: { ground: ['#2c3c30', '#354834', '#3f5438', '#4a603c', '#587042'], road: ['#8a7a58', '#4c4230', '#a89a74'], water: ['#4a5a3c', '#2c4a40', '#41685a'],
      trees: ['dead', 'swamptree', 'swamptree', 'deadpale'], small: ['reeds', 'reeds', 'shroom2', 'mossrock'], tufts: '#7a9450', pools: true },
    rocky: { ground: ['#665848', '#746452', '#827260', '#90806c', '#a0907a'], road: ['#b8a488', '#6e5c44', '#d8c8a8'], water: ['#8c8a98', '#2f78b8', '#4a9ad8'],
      trees: ['boulder', 'boulder', 'pine', 'mossboulder'], small: ['rock', 'rock', 'stump', 'bush'], tufts: '#7a8a48' },
    gold: { ground: ['#8a8a3c', '#9a9844', '#aaa64c', '#bab456', '#cac262'], road: ['#b8966c', '#7a5c3c', '#d8b890'], water: ['#8c8a98', '#2f78b8', '#4a9ad8'],
      trees: ['gold', 'oak', 'boulder', 'gold'], small: ['bush', 'rock', 'flowerbush', 'stump'], tufts: '#e0d466', flowers: true },
    ruins: { ground: ['#46684a', '#507452', '#5a805a', '#668c60', '#749a68'], road: ['#b4ac9c', '#706858', '#d4ccbc'], water: ['#8c8a98', '#2f6a98', '#4a8ab8'],
      trees: ['pillar', 'broken', 'oak', 'mossboulder', 'pine'], small: ['broken', 'mossrock', 'grave', 'bush'], tufts: '#8ab470', flowers: true },
    coast: { ground: ['#d0b478', '#dcc286', '#e6ce94', '#eed8a0', '#f6e4b0'], road: ['#b89c78', '#846a4a', '#d8c098'], water: ['#eef4e0', '#2478b0', '#3ca4cc'],
      trees: ['palm', 'palm', 'boulder', 'oak'], small: ['reeds', 'rock', 'sandrock', 'bush'], tufts: '#8aa858' },
    cave: { ground: ['#3a3444', '#433c4e', '#4c4458', '#564e62', '#60586c'], road: ['#6e6476', '#3c3646', '#8a8092'], water: ['#565064', '#2a5880', '#3a78a0'],
      trees: ['stalag', 'stalag', 'boulderD', 'crystalB'], small: ['rock', 'crystalP', 'bones', 'rock'], tufts: '#5c5468', glow: true, dark: true }
  };
  const MAP_THEME = { elderwood: 'enchanted', enchanted: 'enchanted', frostmere: 'snow', frostfields: 'snow', emberfall: 'ash', ashpath: 'ash', sundara: 'sand', dunes: 'sand',
    mirehaven: 'swamp', mirefen: 'swamp', mountain: 'rocky', highlands: 'gold', westreach: 'gold', ruins: 'ruins', coast: 'coast', isle: 'coast', harbor: 'coast',
    stonehelm: 'rocky', mines: 'cave', thornroad: 'rocky' };
  // roof colors and wall style for each town
  const TOWN = {
    default: { roofs: ['#b8483c', '#3f64a8', '#b8702c', '#4a7a52', '#7a4a98', '#2f8078', '#5a6478'] },
    elderwood: { roofs: ['#3d7a4a', '#2f8078', '#5a7a34', '#7a6a2c'], wall: '#d8c498', beam: '#54381f' },
    stonehelm: { roofs: ['#5a6478', '#4e4a5e', '#7a4a3c', '#3f5a78'], wall: '#b4aea6', beam: '#565064', blocks: true },
    harbor: { roofs: ['#2f78b8', '#2f9c95', '#c8603c', '#3f64a8'], wall: '#f0ead8', beam: '#3f5a78' },
    aurelion: { roofs: ['#3f64a8', '#7a4a98', '#b8922c', '#a8383c'], wall: '#eeeaf4', beam: '#7a7488', blocks: true },
    velmora: { roofs: ['#8a3c5a', '#5a3c8c', '#3c5a8c', '#a8583c'] },
    silverreach: { roofs: ['#6a7ea0', '#4a6a8c', '#8a8ea8', '#3f7a8a'], wall: '#e4e4ec', beam: '#5a6478' },
    frostmere: { roofs: ['#3f64a8', '#5a6478', '#7a3c4a'], wall: '#c8a878', beam: '#4a3020', snow: true },
    emberfall: { roofs: ['#8c2f3c', '#4e3a42', '#b8582c'], wall: '#9a8478', beam: '#3a2830', blocks: true },
    sundara: { roofs: ['#c8803c', '#2f9c95', '#a84438', '#d8a038'], wall: '#eed8a0', beam: '#a8763c', blocks: true },
    mirehaven: { roofs: ['#5a6e3c', '#6e5a3c', '#3c5e58'], wall: '#a89a74', beam: '#3c3020' },
    dawnspire: { roofs: ['#d8a038', '#c8603c', '#3f64a8'], wall: '#f4ecd8', beam: '#a8763c', blocks: true }
  };
  const SIGNS = { anvil: 'anvil', arena: 'sword', armor: 'armor', bag: 'bag', bed: 'bed', book: 'star', coin: 'coin', gavel: 'coin', mug: 'mug', potion: 'potion', star: 'shield', sword: 'sword', temple: 'star', crown: 'star' };

  // ---------- small helpers ----------
  const seeded = text => { let s = 1; for (const c of text) s = (s * 31 + c.charCodeAt(0)) % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const K = () => Aether.kit;

  // sprites are made once and shared by every map. [maker, footprint width, footprint height]
  const made = {};
  const MAKE = {
    oak: [() => K().tree(0), 24, 11], oak2: [() => K().tree(1), 24, 11], gold: [() => K().tree(2), 24, 11], pine: [() => K().pine(), 24, 11], snowpine: [() => K().pine(true), 24, 11],
    teal: [() => K().oak(['#143c48', '#1c5c66', '#2a8084', '#46a8a0', '#8ae0c8']), 24, 11], violet: [() => K().oak(['#2c1c48', '#452a70', '#60409a', '#8a62c4', '#c09ae8']), 24, 11],
    swamptree: [() => K().oak(['#1c2c20', '#2e4428', '#445c30', '#60743a', '#8a9450'], '#4a3c2c'), 24, 11],
    dead: [() => K().dead(), 14, 9], deadpale: [() => K().dead('#8a8478'), 14, 9], deadsmall: [() => K().reeds(), 0, 0],
    palm: [() => K().palm(), 14, 9], cactus: [() => K().cactus(), 18, 10],
    boulder: [() => K().boulder(), 38, 20], mossboulder: [() => K().boulder('#8c8a98', '#5c8a48'), 38, 20], boulderD: [() => K().boulder('#5c5468'), 38, 20],
    lavarock: [() => K().boulder('#5a4248', '#f8702c'), 38, 20], sandrock: [() => K().boulder('#c89458'), 38, 20], snowrock: [() => K().boulder('#9aa8bc', '#f4f9ff'), 38, 20],
    mossrock: [() => K().boulder('#787870', '#6a8a48'), 38, 20], ashrock: [() => K().boulder('#6a5860'), 38, 20],
    bush: [() => K().bush(), 22, 8], flowerbush: [() => K().bush('#e8708a'), 22, 8], rock: [() => K().rock(), 14, 7], stump: [() => K().stump(), 18, 8], reeds: [() => K().reeds(), 0, 0],
    crystalB: [() => K().crystal('#4aa8e8'), 24, 10], crystalP: [() => K().crystal('#a868e0'), 24, 10], crystalR: [() => K().crystal('#e8503c'), 24, 10],
    shroom: [() => K().shroom('#c8454a'), 10, 6], shroom2: [() => K().shroom('#7a58c8'), 10, 6], shroomBig: [() => K().boulder('#7a58c8', '#c8f0ff'), 38, 20],
    stalag: [() => K().stalag(), 20, 10], stalagR: [() => K().stalag('#6a4448'), 20, 10],
    pillar: [() => K().pillar(), 18, 9], broken: [() => K().pillar('#c4bcae', true), 18, 9], grave: [() => K().grave(), 14, 7], bones: [() => K().bones(), 0, 0],
    lamp: [() => K().lamp(), 8, 6], barrel: [() => K().barrel(), 15, 9], crate: [() => K().crate(), 15, 9], sack: [() => K().sack(), 13, 8], bench: [() => K().bench(), 34, 7],
    flowers: [() => K().bed(44), 42, 8], well: [() => K().wishingWell(), 34, 16], sign: [() => K().sign(), 6, 5], stallR: [() => K().stall('#c8454a'), 66, 16],
    stallB: [() => K().stall('#3f6fd0'), 66, 16], stallG: [() => K().stall('#4a9a56'), 66, 16], fence: [() => K().fence(84), 80, 6]
  };
  const sprite = name => made[name] || (made[name] = MAKE[name][0]());
  const shades = new Map();
  function shadow(g, img, x, y) {
    let s = shades.get(img);
    if (!s) {
      s = canvas(img.width, img.height);
      const sg = s.getContext('2d'); sg.drawImage(img, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#140a28'; sg.fillRect(0, 0, s.width, s.height);
      shades.set(img, s);
    }
    g.save(); g.globalAlpha = 0.26; g.translate(x, y); g.transform(1, 0, -0.55, -0.26, 0, 0); g.drawImage(s, -s.width / 2, -s.height + 4); g.restore();
    const wide = img.width * 0.38;
    g.fillStyle = 'rgba(20,10,40,0.24)'; g.beginPath(); g.ellipse(x, y - 1, wide, Math.min(9, wide * 0.3), 0, 0, 6.29); g.fill();
  }

  // ---------- repeating textures ----------
  const textures = {};
  function groundTile(name) {
    const key = 'g' + name;
    if (textures[key]) return textures[key];
    const T = THEMES[name], c = canvas(256, 256), g = c.getContext('2d'), rnd = seeded(key);
    g.fillStyle = T.ground[2]; g.fillRect(0, 0, 256, 256);
    // draw each patch nine times over so the tile repeats without seams
    const wrap = draw => { for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) draw(dx, dy); };
    for (let i = 0; i < 230; i++) {
      const x = rnd() * 256, y = rnd() * 256, rx = 5 + rnd() * 18, col = T.ground[1 + Math.floor(rnd() * 3)];
      wrap((dx, dy) => { g.fillStyle = col; for (let j = -rx * .6; j <= rx * .6; j += 2) { const w = rx * Math.sqrt(1 - (j / (rx * .6)) ** 2); g.fillRect(Math.round(x + dx - w), Math.round(y + dy + j), Math.round(w * 2), 2); } });
    }
    for (let i = 0; i < 2200; i++) { g.fillStyle = T.ground[rnd() < .5 ? 0 : 4]; g.fillRect(Math.floor(rnd() * 254), Math.floor(rnd() * 254), 2, rnd() < .3 ? 2 : 1); }
    return (textures[key] = c);
  }
  function roadTile(name, stones) {
    const key = 'r' + name + stones;
    if (textures[key]) return textures[key];
    const [fill, edge, speck] = THEMES[name].road, c = canvas(128, 128), g = c.getContext('2d'), rnd = seeded(key), R = K().R, tone = K().tone;
    R(g, stones ? tone(fill, -.35) : fill, 0, 0, 128, 128);
    if (stones) for (let j = 0; j < 14; j++) for (let i = -1; i < 12; i++) { // cobblestones
      const x = i * 11.64 + (j % 2) * 5.8 + rnd() * 2, y = j * 9.14 + rnd() * 1.5, col = tone(fill, rnd() * .24 - .1), w = 10, h = 8;
      for (const dx of [0, 128]) { R(g, col, x + dx + 1, y, w - 2, h); R(g, col, x + dx, y + 1, w, h - 2); R(g, tone(col, .22), x + dx + 1, y, w - 3, 1); R(g, tone(col, -.2), x + dx + 1, y + h - 1, w - 2, 1); }
    } else for (let i = 0; i < 520; i++) R(g, i % 3 ? speck : edge, Math.floor(rnd() * 125), Math.floor(rnd() * 126), 1 + Math.floor(rnd() * 3), i % 7 ? 1 : 2);
    return (textures[key] = c);
  }
  function waterTile(name) {
    const key = 'w' + name;
    if (textures[key]) return textures[key];
    const [, deep, light] = THEMES[name].water, c = canvas(128, 128), g = c.getContext('2d'), rnd = seeded(key);
    g.fillStyle = deep; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) { g.fillStyle = i % 6 ? light : K().tone(light, .55); g.fillRect(Math.floor(rnd() * 114), Math.floor(rnd() * 127), 5 + Math.floor(rnd() * 9), 1); }
    return (textures[key] = c);
  }

  // ---------- roads ----------
  const CELL = 20;
  // Cheapest walk from each place to the roads already laid. Returns lists of points.
  function layRoads(PW, PH, places, cost) {
    const cols = Math.ceil(PW / CELL), rows = Math.ceil(PH / CELL), on = new Uint8Array(cols * rows), lines = [];
    const at = ([x, y]) => Math.max(0, Math.min(rows - 1, Math.floor(y / CELL))) * cols + Math.max(0, Math.min(cols - 1, Math.floor(x / CELL)));
    const price = new Float32Array(cols * rows);
    for (let i = 0; i < price.length; i++) price[i] = cost((i % cols + .5) * CELL, (Math.floor(i / cols) + .5) * CELL);
    on[at(places[0])] = 1;
    for (const place of places.slice(1)) {
      const start = at(place);
      if (on[start]) continue;
      const best = new Float64Array(cols * rows).fill(1e9), from = new Int32Array(cols * rows).fill(-1), heap = [[0, start]];
      best[start] = 0;
      const push = item => { heap.push(item); for (let i = heap.length - 1; i;) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; for (const k of [2 * i + 1, 2 * i + 2]) if (k < heap.length && heap[k][0] < heap[m][0]) m = k; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      let end = -1;
      while (heap.length) {
        const [d, c] = pop();
        if (d > best[c]) continue;
        if (on[c]) { end = c; break; }
        const x = c % cols, y = (c - x) / cols;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
          const n = ny * cols + nx, turned = from[c] >= 0 && (from[c] - c) !== (c - n) ? .35 : 0, nd = d + price[n] + turned;
          if (nd < best[n]) { best[n] = nd; from[n] = c; push([nd, n]); }
        }
      }
      if (end < 0) continue;
      // walk back from the road to the place
      const line = [];
      for (let c = end; c >= 0; c = from[c]) line.push([(c % cols + .5) * CELL, (Math.floor(c / cols) + .5) * CELL]);
      line.reverse();
      for (const p of line) on[at(p)] = 1;
      line[0] = place;
      lines.push(line);
    }
    return lines;
  }
  const trace = (g, line) => {
    g.beginPath(); g.moveTo(...line[0]);
    for (let i = 1; i < line.length - 1; i++) g.quadraticCurveTo(line[i][0], line[i][1], (line[i][0] + line[i + 1][0]) / 2, (line[i][1] + line[i + 1][1]) / 2);
    g.lineTo(...line[line.length - 1]);
  };
  const along = (line, step, fn) => {
    for (let i = 0; i + 1 < line.length; i++) {
      const [x1, y1] = line[i], [x2, y2] = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
      for (let k = 0; k <= n; k++) fn(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n);
    }
  };

  // ---------- an open-air map: a town or a stretch of wild country ----------
  const built = new Map();
  function design(id, map, art, u) {
    const def = map.def, PW = Math.round(map.pixelWidth / A), PH = Math.round(map.pixelHeight / A), f = u / A;
    const town = !!(def.doors && def.doors.length), theme = MAP_THEME[id] || 'meadow', T = THEMES[theme], rnd = seeded(id);
    const things = [], solid = [], water = [], lights = [];
    const spot = (x, y) => [x / A, y / A];
    const add = (name, x, y, extra) => {
      const [, fw, fh] = MAKE[name], img = sprite(name);
      things.push({ img, x, y, ...extra });
      if (fw) solid.push([x - fw / 2, y - fh, x + fw / 2, y]);
    };

    // water from the map data, plus the sea around the shore maps
    for (const [x1, y1, x2, y2] of art.w || []) water.push({ rect: [x1 * f, y1 * f, x2 * f, y2 * f] });
    if (id === 'isle') for (const rect of [[0, 0, PW, 70], [0, PH - 70, PW, PH], [0, 0, 90, PH], [PW - 90, 0, PW, PH]]) water.push({ rect });
    if (id === 'coast' || id === 'harbor') water.push({ rect: [0, PH - 80, PW, PH] });
    for (const [wide, ...pts] of art.wp || []) { const line = []; for (let i = 0; i < pts.length; i += 2) line.push([pts[i] * f, pts[i + 1] * f]); water.push({ line, wide: Math.max(34, wide * f) }); }
    const wetCell = new Uint8Array(Math.ceil(PW / 8) * Math.ceil(PH / 8)), ww = Math.ceil(PW / 8);
    const mark = (grid, x, y, r) => { for (let j = Math.floor((y - r) / 8); j <= (y + r) / 8; j++) for (let i = Math.floor((x - r) / 8); i <= (x + r) / 8; i++) if (i >= 0 && j >= 0 && i < ww && j * ww + i < grid.length && (i * 8 + 4 - x) ** 2 + (j * 8 + 4 - y) ** 2 <= (r + 3) ** 2) grid[j * ww + i] = 1; };
    for (const w of water) {
      if (w.rect) { const [a, b, c, d] = w.rect; for (let y = Math.floor(b / 8); y < d / 8; y++) for (let x = Math.floor(a / 8); x < c / 8; x++) if (x >= 0 && y >= 0 && x < ww) wetCell[y * ww + x] = 1; }
      else along(w.line, 6, (x, y) => mark(wetCell, x, y, w.wide / 2));
    }
    const wet = (x, y) => !!wetCell[Math.floor(y / 8) * ww + Math.floor(x / 8)];

    // the buildings stand with their doors where the doors are
    const houses = [], looks = TOWN[id] || TOWN.default, doors = def.doors || [];
    doors.forEach((door, i) => {
      const x = door.x / A, y = (door.y + 4) / A, kind = door.id.slice(id.length + 1);
      let w = 116;
      for (const other of doors) { const dx = Math.abs(other.x / A - x), dy = Math.abs(other.y / A - y); if (other !== door && dy < 100) w = Math.min(w, Math.max(76, dx - 20)); }
      w = Math.round(w);
      const img = K().house(w, looks.roofs[(i * 3 + id.length) % looks.roofs.length], SIGNS[kind], looks);
      things.push({ img, x, y: y + 2, base: y - 6 });
      solid.push([x - w / 2 + 3, y - 50, x + w / 2 - 3, y - 6]);
      houses.push({ x, y, w, box: [x - w / 2 - 8, y - 112, x + w / 2 + 8, y] });
    });
    const inHouse = (x, y, pad = 0) => houses.some(h => x > h.box[0] - pad && x < h.box[2] + pad && y > h.box[1] - pad && y < h.box[3] + pad);

    // nobody is left standing inside a house
    for (const n of map.npcs) { if (n.rune !== undefined) continue; const [x, y] = spot(n.x, n.y); const h = houses.find(h => Math.abs(x - h.x) < h.w / 2 + 6 && y > h.y - 90 && y < h.y + 12); if (h) n.y = (h.y + 26) * A; }

    // the places roads must reach
    const spawn = spot(map.spawn.x, map.spawn.y), places = [spawn];
    const inside = ([x, y]) => [Math.max(10, Math.min(PW - 10, x)), Math.max(10, Math.min(PH - 10, y))];
    const gateways = [];
    for (const e of map.exits) {
      if (e.door) continue;
      const mid = inside(spot(e.x + e.w / 2, e.y + e.h / 2));
      places.push(mid); gateways.push({ mid, side: e.side });
      const back = map.entry(e.side === 'N' ? 'N' : e.side); places.push(spot(back.x, back.y));
    }
    for (const h of houses) places.push([h.x, h.y + 22]);
    const people = map.npcs.map(n => spot(n.x, n.y)), things2 = map.nodes.map(n => spot(n.x, n.y));
    places.push(...people, ...things2);
    const hunting = [...(def.spawns || []), ...(def.night || [])].map(([, tx, ty]) => [(tx + .5) * 16 / A, (ty + .8) * 16 / A]);
    places.push(...hunting);
    const lines = layRoads(PW, PH, places, (x, y) => (inHouse(x, y, 12) ? 60 : 1) + (wet(x, y) ? 5 : 0) + K().noise(x, y, 90) * .9);
    const WIDE = town ? 38 : 28;

    // ground that must stay clear
    const keep = new Uint8Array(wetCell.length);
    for (const line of lines) along(line, 6, (x, y) => mark(keep, x, y, WIDE / 2 + 5));
    mark(keep, ...spawn, town ? 84 : 60);
    for (const p of hunting) mark(keep, ...p, 58);
    for (const p of [...people, ...things2]) mark(keep, ...p, 26);
    for (const g of gateways) mark(keep, ...g.mid, 46);
    for (const h of houses) for (let y = h.box[1]; y <= h.box[3] + 34; y += 8) for (let x = h.box[0]; x <= h.box[2]; x += 8) mark(keep, x, y, 4);
    const free = (x, y, fw, fh) => {
      for (let j = y - fh - 4; j <= y + 4; j += 6) for (let i = x - fw / 2 - 4; i <= x + fw / 2 + 4; i += 6) {
        if (i < 0 || j < 0 || i >= PW || j >= PH) continue;
        const c = Math.floor(j / 8) * ww + Math.floor(i / 8);
        if (keep[c] || wetCell[c]) return false;
      }
      return true;
    };
    const taken = [];
    const room = (x, y, r) => !taken.some(([a, b, s]) => Math.abs(a - x) < (r + s) && Math.abs(b - y) < (r + s) * .6);
    const place = (name, x, y, r) => { if (!room(x, y, r) || !free(x, y, MAKE[name][1] || 8, MAKE[name][2] || 6)) return false; add(name, x, y); taken.push([x, y, r]); return true; };

    // a town square with a fountain, and the clutter of daily life
    let fountain = null;
    if (town) {
      for (const [dx, dy] of [[0, -58], [84, -30], [-84, -30], [0, 96], [118, 20], [-118, 20]]) {
        const x = spawn[0] + dx, y = spawn[1] + dy;
        if (x < 60 || y < 110 || x > PW - 60 || inHouse(x, y - 20, 34) || wet(x, y) || people.some(p => Math.hypot(p[0] - x, p[1] - y) < 62)) continue;
        fountain = { x, y };
        const spray = [0, 1, 2].map(i => made['fountain' + i] || (made['fountain' + i] = K().fountain(i)));
        things.push({ img: spray[0], x, y, spray }); solid.push([x - 44, y - 40, x + 44, y]); taken.push([x, y - 20, 58]);
        break;
      }
      const clutter = ['barrel', 'crate', 'sack', 'barrel', 'flowers'];
      for (const h of houses) for (const side of [-1, 1]) { if (rnd() < .8) { const name = clutter[Math.floor(rnd() * clutter.length)]; const x = h.x + side * (h.w / 2 + 16), y = h.y - 8; if (!wet(x, y) && !inHouse(x, y - 6, -4) && room(x, y, 8)) { add(name, x, y); taken.push([x, y, 10]); } } }
      for (const name of ['well', 'stallR', 'stallB', 'stallG', 'bench', 'bench', 'sign', 'flowers', 'flowers', 'fence', 'fence'])
        for (let n = 0; n < 60; n++) if (place(name, 90 + rnd() * (PW - 180), 120 + rnd() * (PH - 180), MAKE[name][1] / 2 + 14)) break;
    }
    for (const [sx, sy] of art.lamps || []) { let x = sx * f, y = sy * f + 12; const c = Math.floor(y / 8) * ww + Math.floor(x / 8); if (wet(x, y) || inHouse(x, y - 10) || keep[c] && Math.hypot(x - spawn[0], y - spawn[1]) < 40) continue; add('lamp', x, y); }

    // a thick edge of forest (or cliff, or dune) all round, open where roads leave
    const tall = T.trees, small = T.small, pick = list => list[Math.floor(rnd() * list.length)];
    const edge = (x, y) => { if (free(x, y, 30, 20)) { add(pick(tall), x, y); taken.push([x, y, 14]); } };
    if (id !== 'isle') {
      for (let x = 14; x < PW; x += 30) { edge(x + rnd() * 10 - 5, 40 + rnd() * 8); edge(x + 15, 72 + rnd() * 12); if (id !== 'coast' && id !== 'harbor') edge(x + rnd() * 8 - 4, PH - 4 - rnd() * 6); }
      for (let y = 106; y < PH - 20; y += 32) { edge(18 + rnd() * 8, y); edge(PW - 18 - rnd() * 8, y + 9); }
    }
    // solid strips along the very edge, so nobody slips between trunks
    for (let x = 0; x < PW; x += 16) for (const [a, b] of [[x + 8, 16], [x + 8, PH - 8]]) if (free(a, b + 8, 8, 8)) solid.push([x, b - 16, x + 16, b + 8]);
    for (let y = 0; y < PH; y += 16) for (const a of [8, PW - 8]) if (free(a, y + 12, 8, 8)) solid.push([a - 14, y, a + 14, y + 16]);

    // groves and single things over the open ground
    const groves = Math.round(PW * PH / (town ? 90000 : 42000));
    for (let n = 0; n < groves; n++) {
      const cx = 60 + rnd() * (PW - 120), cy = 110 + rnd() * (PH - 150), kind = pick(tall);
      for (let i = 0; i < (town ? 3 : 7); i++) place(rnd() < .75 ? kind : pick(tall), cx + rnd() * 110 - 55, cy + rnd() * 70 - 35, 17);
    }
    for (let i = 0, count = 0; i < 2000 && count < PW * PH / (town ? 17000 : 14000); i++) if (place(pick(small), 30 + rnd() * (PW - 60), 60 + rnd() * (PH - 90), 16)) count++;

    // ---- paint the ground ----
    const picture = canvas(PW, PH), g = picture.getContext('2d'), R = K().R;
    g.imageSmoothingEnabled = false;
    g.fillStyle = g.createPattern(groundTile(theme), 'repeat'); g.fillRect(0, 0, PW, PH);
    for (let i = 0; i < PW * PH / 26000; i++) { // broad patches, so the texture never looks tiled
      g.fillStyle = rnd() < .5 ? T.ground[0] : T.ground[4]; g.globalAlpha = .16; g.beginPath(); g.ellipse(rnd() * PW, rnd() * PH, 30 + rnd() * 90, 18 + rnd() * 50, 0, 0, 6.29); g.fill();
    }
    g.globalAlpha = 1;
    g.lineCap = 'round'; g.lineJoin = 'round';
    const stroke = (line, width, style) => { g.strokeStyle = style; g.lineWidth = width; trace(g, line); g.stroke(); };
    for (const line of lines) stroke(line, WIDE + 10, T.ground[0]);
    for (const line of lines) stroke(line, WIDE + 4, T.road[1]);
    const paving = g.createPattern(roadTile(theme, town), 'repeat');
    for (const line of lines) stroke(line, WIDE, paving);
    if (town) { // the square
      const [x, y] = fountain ? [fountain.x, fountain.y - 18] : spawn;
      for (const [r, style] of [[92, T.ground[0]], [88, T.road[1]], [84, paving]]) { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, 6.29); g.fill(); }
    }
    // grass, flowers and pebbles
    for (let i = 0; i < PW * PH / 340; i++) {
      const x = Math.floor(rnd() * PW), y = Math.floor(rnd() * PH), c = Math.floor(y / 8) * ww + Math.floor(x / 8);
      if (keep[c] || wetCell[c]) continue;
      if (T.flowers && i % 13 === 0) { const col = ['#f4f0e0', '#f2c84b', '#e8708a', '#9fb8f4', '#c890e8'][Math.floor(rnd() * 5)]; R(g, T.ground[0], x, y + 1, 1, 3); R(g, col, x - 1, y, 3, 1); R(g, col, x, y - 1, 1, 3); R(g, '#e8a030', x, y, 1, 1); }
      else if (T.glow && i % 40 === 0) { R(g, '#ffffff', x, y, 2, 2); R(g, T.water[2], x - 1, y + 2, 4, 1); }
      else { R(g, T.ground[0], x, y, 1, 3); R(g, T.ground[0], x + 2, y + 1, 1, 2); R(g, T.tufts, x + 1, y - 2, 1, 3); }
    }
    if (T.pools) for (let i = 0; i < PW * PH / 40000; i++) { const x = rnd() * PW, y = rnd() * PH; if (!free(x, y + 8, 50, 20)) continue; g.fillStyle = T.water[0]; g.beginPath(); g.ellipse(x, y, 26, 13, 0, 0, 6.29); g.fill(); g.fillStyle = T.water[2]; g.beginPath(); g.ellipse(x, y, 21, 9, 0, 0, 6.29); g.fill(); }
    // rivers, lakes and sea
    const sheen = g.createPattern(waterTile(theme), 'repeat');
    for (const w of water) if (w.line) { stroke(w.line, w.wide + 12, T.water[0]); }
    const shape = ([a, b, c, d], grow) => { g.beginPath(); if (c - a < 260 && d - b < 200 && id !== 'harbor' && id !== 'coast') g.ellipse((a + c) / 2, (b + d) / 2, (c - a) * .6 + grow, (d - b) * .6 + grow, 0, 0, 6.29); else g.rect(a - grow, b - grow, c - a + grow * 2, d - b + grow * 2); g.fill(); };
    for (const w of water) if (w.rect) { g.fillStyle = T.water[0]; shape(w.rect, 6); }
    for (const w of water) if (w.line) stroke(w.line, w.wide, sheen);
    for (const w of water) if (w.rect) { g.fillStyle = sheen; shape(w.rect, 0); }

    // planks wherever a road crosses water, and where the data already has a bridge
    const bridges = [];
    for (const [x1, y1, x2, y2] of art.o || []) bridges.push([x1 * f, y1 * f, x2 * f, y2 * f]);
    for (const [a, b, c, d] of bridges) if (wet((a + c) / 2, (b + d) / 2) || wet(a + 4, (b + d) / 2)) { R(g, '#4c3020', a - 2, b - 2, c - a + 4, d - b + 4); for (let x = a; x < c; x += 7) { R(g, '#a8723f', x, b, 6, d - b); R(g, '#cf9a62', x, b, 1, d - b); } }
    const planks = [];
    for (const line of lines) along(line, 7, (x, y) => { if (wet(x, y)) planks.push([x, y]); });
    for (const [x, y] of planks) R(g, '#4c3020', x - 19, y - 19, 38, 38);
    for (const [x, y] of planks) R(g, '#a8723f', x - 17, y - 17, 34, 34);
    for (const [x, y] of planks) for (let p = -14; p < 16; p += 7) R(g, '#7a4a28', Math.round(x + p), y - 4, 1, 8);

    // shadows go down last, under everything that stands
    for (const t of things) shadow(g, t.img, t.x, t.y);

    const open = [...bridges, ...planks.map(([x, y]) => [x - 16, y - 16, x + 16, y + 16])];
    const blocked = [];
    for (const w of water) if (w.rect) blocked.push(w.rect); else along(w.line, 8, (x, y) => blocked.push([x - w.wide / 2 + 3, y - w.wide / 2 + 3, x + w.wide / 2 - 3, y + w.wide / 2 - 3]));
    const clear = []; // short runs that are always open: doorsteps and the roads out
    for (const h of houses) clear.push([h.x - 15, h.y - 4, h.x + 15, h.y + 30]);
    for (const { mid: [x, y], side } of gateways) clear.push(side === 'N' || side === 'S' ? [x - 24, y - 30, x + 24, y + 30] : [x - 30, y - 24, x + 30, y + 24]);
    for (const e of map.exits) if (!e.door) clear.push([e.x / A, e.y / A, (e.x + e.w) / A, (e.y + e.h) / A]);
    clear.push([spawn[0] - 14, spawn[1] - 16, spawn[0] + 14, spawn[1] + 14]);
    for (const n of map.npcs) { const [x, y] = spot(n.x, n.y); clear.push([x - 9, y - 4, x + 9, y + 16]); }
    return { picture, things, blocked, open, solid, clear, lights, theme, npcs: map.npcs.map(n => n.y) };
  }

  // Put the finished scenery into the map.
  function furnish(map, things, picture, mini) {
    for (const t of things) {
      const w = t.img.width * A, h = t.img.height * A;
      const o = { image: t.img, x: (t.x - t.img.width / 2) * A, y: (t.y - t.img.height + 4) * A, w, h, baseY: (t.base === undefined ? t.y : t.base) * A };
      if (t.spray) Object.defineProperty(o, 'image', { get: () => t.spray[Math.floor(performance.now() / 130) % t.spray.length] });
      map.objects.push(o);
    }
    map.picture = picture;
    if (!mini) {
      mini = canvas(Math.ceil(picture.width / 3), Math.ceil(picture.height / 3));
      const m = mini.getContext('2d'); m.drawImage(picture, 0, 0, mini.width, mini.height);
      for (const t of things) m.drawImage(t.img, (t.x - t.img.width / 2) / 3, (t.y - t.img.height + 4) / 3, t.img.width / 3, t.img.height / 3);
    }
    map.mini = mini;
    return mini;
  }

  function outdoors(id, map, art, g, fill, u) {
    const data = r => r.map(v => v * A / u);
    fill([0, 0, 2016, 1134], 0); // the old walls described the old pictures
    let d = built.get(id);
    if (!d) {
      d = design(id, map, art, u);
      built.set(id, d);
      if (built.size > 4) built.delete(built.keys().next().value); // keep phones' memory free
    } else map.npcs.forEach((n, i) => { n.y = d.npcs[i]; });
    for (const r of d.blocked) fill(data(r), 1);
    for (const r of d.open) fill(data(r), 0);
    for (const r of d.solid) fill(data(r), 1);
    for (const r of d.clear) fill(data(r), 0);
    for (const n of map.nodes) if (n.key.includes(':p')) fill(data([n.x / A - 5, (n.y - 10) / A, n.x / A + 5, n.y / A]), 0);
    d.mini = furnish(map, d.things, d.picture, d.mini);
    // chests and the like that used to be part of the painting
    for (const node of map.nodes) if (!map.objects.some(o => o.node === node)) {
      const p = Aether.tiles.prop(node.kind);
      if (!p || !p.image) continue;
      const w = p.image.width / 2, h = p.image.height / 2;
      map.objects.push({ image: p.image, x: node.x - w / 2, y: node.y + 2 - h, w, h, baseY: node.y - 1, node });
    }
  }

  // ---------- underground ----------
  const DUNGEON = {
    forestdungeon: ['#4a5440', '#2c3428', '#6a7a4a', 'mossrock', 'shroom'], ancienttemple: ['#8a8270', '#4c463c', '#b4ac94', 'broken', 'grave'],
    cavedungeon: ['#565064', '#322e40', '#787088', 'stalag', 'crystalB'], volcano: ['#5a4248', '#38242c', '#8a5a50', 'stalagR', 'crystalR'],
    deserttemple: ['#b89660', '#705838', '#d8bc84', 'broken', 'bones'], swampruins: ['#4c5a50', '#2c3830', '#6e8068', 'grave', 'shroom2'],
    caverns: ['#4a4860', '#2a2838', '#6e6c8c', 'stalag', 'crystalP'], sanctuary: ['#b4b0c4', '#5c5878', '#e4e0f4', 'pillar', 'crystalB']
  };
  function underground(id, map, art, g, fill, u) {
    const [floor, dark, light, big, little] = DUNGEON[id] || DUNGEON.cavedungeon;
    const PW = Math.round(map.pixelWidth / A), PH = Math.round(map.pixelHeight / A), rnd = seeded(id), R = K().R, tone = K().tone;
    const f = u / A, S = 8, cols = Math.ceil(PW / S), rows = Math.ceil(PH / S), wall = new Uint8Array(cols * rows);
    const solidAt = (x, y) => map.isBlocked(x * A, y * A, x * A + 1, y * A + 1);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) wall[j * cols + i] = solidAt(Math.min(PW - 2, i * S + 4), Math.min(PH - 2, j * S + 4)) ? 1 : 0;
    // gates and rune stones stand on floor
    const floorAt = (x1, y1, x2, y2) => { for (let j = Math.floor(y1 / S); j <= y2 / S; j++) for (let i = Math.floor(x1 / S); i <= x2 / S; i++) if (i >= 0 && j >= 0 && i < cols && j < rows) wall[j * cols + i] = 0; };
    for (const [a, b, c, d] of art.gate || []) floorAt(a * f, b * f, c * f - 1, d * f - 1);
    for (const [x, y] of art.runes || []) floorAt(x * f - 6, y * f - 6, x * f + 6, y * f + 4);
    for (const n of map.nodes) floorAt(n.x / A - 4, n.y / A - 12, n.x / A + 4, n.y / A - 2);
    const isWall = (i, j) => i < 0 || j < 0 || i >= cols || j >= rows ? 1 : wall[j * cols + i];
    const picture = canvas(PW, PH), p = picture.getContext('2d');
    // flagstones
    R(p, tone(floor, -.22), 0, 0, PW, PH);
    for (let y = 0, r = 0; y < PH; y += 22, r++) for (let x = -(r % 2) * 16; x < PW; x += 32) {
      const c = tone(floor, rnd() * .18 - .1); R(p, c, x + 1, y + 1, 30, 20); R(p, tone(c, .14), x + 1, y + 1, 30, 1); R(p, tone(c, -.14), x + 1, y + 20, 30, 1);
      if (rnd() < .18) { R(p, tone(c, -.3), x + 8 + rnd() * 10, y + 5 + rnd() * 8, 9, 1); R(p, tone(c, -.3), x + 14, y + 9, 1, 6); }
    }
    for (let i = 0; i < PW * PH / 900; i++) R(p, rnd() < .5 ? dark : light, rnd() * PW, rnd() * PH, 2, 1);
    // rock: dark on top, with a brick face where it meets the floor below
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      if (!isWall(i, j)) continue;
      const x = i * S, y = j * S, face = !isWall(i, j + 1) ? 0 : !isWall(i, j + 2) ? 1 : !isWall(i, j + 3) ? 2 : -1;
      if (face < 0) {
        R(p, tone(dark, -.45), x, y, S, S);
        if ((i * 7 + j * 13) % 11 === 0) R(p, tone(dark, -.2), x + 1, y + 2, 5, 3);
        if (!isWall(i - 1, j) || !isWall(i + 1, j) || !isWall(i, j - 1)) { R(p, dark, x, y, S, S); R(p, light, !isWall(i - 1, j) ? x : !isWall(i + 1, j) ? x + S - 2 : x, y, !isWall(i, j - 1) ? S : 2, !isWall(i, j - 1) ? 2 : S); }
      } else {
        const c = tone(dark, .06 * face); R(p, c, x, y, S, S);
        R(p, tone(c, -.35), x, y + 7, S, 1); R(p, tone(c, -.35), x + ((i + face) % 2 ? 2 : 6), y, 1, 7); R(p, tone(c, .2), x, y, S, 1);
        if (face === 2) R(p, light, x, y, S, 2);
        if (face === 0) { p.fillStyle = 'rgba(10,6,24,0.34)'; p.fillRect(x, y + S, S, 7); }
      }
    }
    // torches along the walls, and rubble in the corners
    const things = [], torches = [0, 1, 2].map(i => made['torch' + i] || (made['torch' + i] = K().torch(i)));
    let lastTorch = [];
    for (let j = 3; j < rows - 1; j++) for (let i = 1; i < cols - 1; i++) {
      const x = i * S + 4, y = j * S;
      if (isWall(i, j) && !isWall(i, j + 1) && i % 11 === 5 && !lastTorch.some(([a, b]) => Math.hypot(a - x, b - y) < 84)) {
        lastTorch.push([x, y]); things.push({ img: torches[0], x, y: y + 6, spray: torches, base: y + 7 }); map.lights.push({ x: x * A, y: (y - 10) * A, r: 62 });
      }
      // decoration sits against a wall, where it never narrows a passage
      if (!isWall(i, j) && isWall(i, j - 1) && (isWall(i - 1, j) || isWall(i + 1, j)) && rnd() < .5) { const name = rnd() < .5 ? big : little; things.push({ img: sprite(name), x, y: y + 7, base: y + 2 }); }
    }
    furnish(map, things, picture);
  }

  for (const [id, art] of Object.entries(Aether.paintedTowns)) {
    if (art.draw) continue; // Linden has its own
    art.top = [];
    art.draw = (map, g, fill, u) => (map.def.dungeon ? underground : outdoors)(id, map, art, g, fill, u);
  }
  Aether.painter = { A, THEMES, seeded, canvas, sprite, furnish, shadow };
})();

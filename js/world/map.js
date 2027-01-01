// The world. Each map is a small description; buildMap() turns it into tiles.
// Exits are in the middle of a side: N, S, E, W. To add a map, copy one entry.
//   spawns: [monster type, x, y]   npcs: [npc id, x, y]   props: [name, x, y]
Aether.maps = {
  linden: { name: 'Linden Village', w: 60, h: 44, ground: 'grass', tree: 'tree', at: [2, 1], safe: true,
    exits: { W: 'greenfield', E: 'coast', N: 'mountain' },
    paint: [['cobble', 22, 16, 16, 12], ['water', 41, 30, 13, 8], ['water', 44, 28, 8, 2], ['plank', 46, 30, 2, 5]],
    houses: [['guild', 36, 10, 'star', 6], ['red', 19, 13, 'sword'], ['blue', 36, 17, 'potion'], ['green', 18, 29, 'bed'], ['slate', 34, 31, 'anvil']],
    spawns: [['slime', 12, 8], ['slime', 16, 6], ['slime', 20, 9], ['slime', 15, 36]],
    npcs: [['maren', 30, 19], ['bren', 41, 15], ['tilda', 22, 18], ['pell', 39, 22], ['hana', 21, 34], ['dorn', 37, 36], ['scholar', 25, 26]],
    props: [['chest', 48, 10], ['lamp', 22, 16], ['lamp', 37, 16], ['lamp', 22, 27], ['lamp', 37, 27], ['stall', 33, 25], ['crate', 24, 15], ['barrel', 25, 15], ['barrel', 39, 34], ['crate', 33, 34],
      ['bush', 21, 19], ['bush', 21, 25], ['bush', 38, 25], ['bush', 38, 26], ['bush', 23, 15], ['bush', 35, 15], ['rock', 44, 9], ['rock', 50, 14], ['rock', 48, 6]],
    fences: [[24, 10, 10]] },
  greenfield: { name: 'Greenfield Forest', w: 52, h: 36, ground: 'grass', tree: 'tree', scatter: ['tree', 0.1], at: [1, 1],
    exits: { E: 'linden', W: 'elderwood', S: 'ruins' }, paint: [['water', 30, 4, 7, 5]],
    spawns: [['slime', 36, 12], ['slime', 40, 24], ['goblin', 14, 8], ['goblin', 18, 11], ['goblin', 12, 26], ['wolf', 34, 27], ['thorn', 16, 29]],
    props: [['chest', 8, 8], ['ore', 44, 8], ['bush', 22, 13], ['bush', 30, 22], ['rock', 10, 14]], fences: [[20, 23, 8]] },
  elderwood: { name: 'Elderwood Village', w: 44, h: 32, ground: 'grass', tree: 'darktree', scatter: ['darktree', 0.07], at: [0, 1], safe: true,
    exits: { E: 'greenfield' }, paint: [['cobble', 14, 11, 16, 10]],
    houses: [['green', 14, 7, 'bed'], ['slate', 26, 7, 'potion'], ['red', 8, 19, 'sword']],
    npcs: [['sela', 22, 17], ['orin', 29, 13], ['mira', 17, 13], ['fenn', 12, 25]],
    props: [['lamp', 14, 11], ['lamp', 29, 20], ['stall', 24, 9], ['barrel', 19, 9], ['crate', 31, 9]] },
  ruins: { name: 'Ancient Ruins', w: 48, h: 40, ground: 'ruin', tree: 'darktree', at: [1, 2],
    exits: { N: 'greenfield' }, paint: [['cobble', 15, 24, 18, 13], ['water', 6, 12, 6, 5], ['water', 36, 12, 6, 5]],
    spawns: [['spirit', 12, 24], ['goblin', 34, 10], ['goblin', 14, 8], ['dragon', 24, 31]],
    props: [['chest', 8, 8], ['chest', 40, 33], ['pillar', 16, 24], ['pillar', 31, 24], ['pillar', 16, 35], ['pillar', 31, 35], ['pillar', 20, 16], ['pillar', 27, 16], ['pillar', 20, 9], ['pillar', 27, 9], ['rock', 9, 30], ['rock', 39, 28]],
    npcs: [['tablet', 24, 18]] },
  mountain: { name: 'Mountain Path', w: 40, h: 40, ground: 'rock', tree: 'pine', scatter: ['pine', 0.05], at: [2, 0],
    exits: { S: 'linden', N: 'stonehelm' }, paint: [['grass', 4, 24, 10, 12], ['snow', 4, 4, 32, 7]],
    spawns: [['wolf', 10, 12], ['wolf', 30, 18], ['wolf', 9, 29], ['golem', 30, 8]],
    props: [['chest', 33, 6], ['ore', 9, 18], ['ore', 28, 30], ['rock', 12, 18], ['rock', 13, 18], ['rock', 26, 26], ['rock', 27, 12], ['rock', 28, 12], ['rock', 8, 22]], fences: [[17, 26, 7]] },
  stonehelm: { name: 'Stonehelm', w: 44, h: 32, ground: 'rock', tree: 'pine', at: [2, -1], safe: true,
    exits: { S: 'mountain', E: 'mines' }, paint: [['cobble', 14, 11, 16, 11], ['snow', 3, 3, 38, 4]],
    houses: [['slate', 12, 8, 'anvil'], ['red', 27, 8, 'bed'], ['blue', 8, 21, 'potion']],
    npcs: [['brakka', 17, 14], ['ulla', 27, 14], ['gimm', 33, 18], ['pip', 15, 25]],
    props: [['lamp', 18, 11], ['lamp', 29, 21], ['crate', 19, 10], ['barrel', 20, 10], ['rock', 36, 24], ['rock', 37, 24]] },
  mines: { name: 'Deep Mines', w: 44, h: 32, ground: 'cave', tree: 'rock', scatter: ['rock', 0.06], at: [3, -1], dark: true,
    exits: { W: 'stonehelm' }, spawns: [['bat', 14, 8], ['bat', 22, 24], ['bat', 30, 10], ['bat', 35, 22], ['golem', 34, 14], ['golem', 26, 25]],
    props: [['chest', 38, 16], ['ore', 16, 14], ['ore', 24, 17], ['crystal', 10, 7], ['crystal', 11, 8], ['crystal', 30, 26], ['crystal', 37, 8], ['crystal', 20, 5], ['crate', 6, 12], ['barrel', 7, 12]] },
  coast: { name: 'Coastal Road', w: 48, h: 30, ground: 'sand', tree: 'palm', at: [3, 1],
    exits: { W: 'linden', E: 'harbor' }, paint: [['grass', 2, 2, 44, 9], ['water', 2, 23, 44, 5]],
    spawns: [['crab', 14, 19], ['crab', 24, 9], ['crab', 32, 20], ['crab', 39, 9]],
    props: [['chest', 6, 14], ['palm', 8, 8], ['palm', 19, 7], ['palm', 30, 8], ['palm', 40, 20], ['rock', 22, 22], ['rock', 23, 22]] },
  harbor: { name: 'Azure Harbor', w: 44, h: 32, ground: 'sand', tree: 'palm', at: [4, 1], safe: true,
    exits: { W: 'coast', S: 'isle' }, paint: [['cobble', 12, 9, 20, 11], ['water', 2, 23, 40, 9], ['plank', 21, 20, 3, 12], ['water', 36, 2, 6, 21]],
    houses: [['blue', 11, 6, 'bed'], ['red', 27, 6, 'potion']],
    npcs: [['nerissa', 18, 13], ['coral', 29, 14], ['jonas', 19, 21], ['vint', 14, 17]],
    props: [['boat', 26, 26], ['boat', 14, 27], ['barrel', 18, 20], ['barrel', 19, 20], ['crate', 26, 20], ['stall', 24, 10], ['lamp', 12, 9], ['lamp', 31, 19], ['palm', 6, 8], ['palm', 33, 20]] },
  isle: { name: 'Gull Isle', w: 40, h: 30, ground: 'water', tree: 'palm', at: [4, 2], island: true,
    exits: { N: 'harbor' }, paint: [['sand', 9, 8, 22, 18], ['sand', 6, 11, 28, 11], ['grass', 13, 12, 14, 9], ['plank', 19, 0, 3, 9]],
    spawns: [['crab', 12, 20], ['crab', 28, 20], ['spirit', 20, 22]], npcs: [['journal', 16, 14]],
    props: [['chest', 26, 18], ['palm', 14, 12], ['palm', 25, 13], ['palm', 24, 19], ['rock', 9, 18], ['crate', 27, 10]] }
};

Aether.roofs = { red: ['#c84b45', '#8a2c30', '#ec7a68'], blue: ['#3f6fc4', '#27468a', '#6f9ee8'], green: ['#3d9a72', '#246a50', '#68c497'],
  slate: ['#6b7189', '#454a60', '#969cb4'], guild: ['#3b5bb0', '#243a7c', '#6d8cdc'] };

Aether.buildMap = function (id) {
  if (Aether.maps[id].indoor) return Aether.buildInterior(id);
  if (Aether.maps[id].dungeon) return Aether.buildDungeon(id);
  const def = Aether.maps[id], T = 16, W = def.w, H = def.h, art = Aether.art, tiles = Aether.tiles;
  const ground = Array.from({ length: H }, () => Array(W).fill(def.ground));
  const solid = Array.from({ length: H }, () => Array(W).fill(0));   // 1 wall, 2 low (jumpable)
  const objects = [], nodes = [], lights = [];
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const paint = (type, x, y, w = 1, h = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inside(i, j)) ground[j][i] = type; };
  const block = (x, y, w = 1, h = 1, v = 1) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inside(i, j)) solid[j][i] = v; };
  const reserved = new Set(); // keep paths, people and monsters free of random trees
  const reserve = (x, y, r = 2) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) reserved.add((x + i) + ',' + (y + j)); };

  for (const p of def.paint || []) paint(...p);

  // Exits: a gap in the border with a path leading to the middle of the map.
  const cx = Math.floor(W / 2) - 1, cy = Math.floor(H / 2) - 1;
  const exits = Object.entries(def.exits).map(([side, to]) => {
    const e = { side, to };
    const strip = side === 'W' ? [0, cy, cx + 3, 3] : side === 'E' ? [cx, cy, W - cx, 3] : side === 'N' ? [cx, 0, 3, cy + 3] : [cx, cy, 3, H - cy];
    for (let j = strip[1]; j < strip[1] + strip[3]; j++) for (let i = strip[0]; i < strip[0] + strip[2]; i++) {
      if (!inside(i, j)) continue;
      reserved.add(i + ',' + j);
      if (ground[j][i] === def.ground && def.ground !== 'water') ground[j][i] = 'path';
    }
    e.x = side === 'W' ? 0 : side === 'E' ? (W - 1) * T : cx * T;
    e.y = side === 'N' ? 0 : side === 'S' ? (H - 1) * T : cy * T;
    e.w = side === 'W' || side === 'E' ? T : 3 * T;
    e.h = side === 'W' || side === 'E' ? 3 * T : T;
    return e;
  });
  // Where you appear when arriving from a side.
  const entry = side => ({ x: (side === 'W' ? 2.5 : side === 'E' ? W - 2.5 : cx + 1.5) * T, y: (side === 'N' ? 3 : side === 'S' ? H - 2.2 : cy + 2) * T });

  const addProp = (name, x, y) => {
    const p = tiles.prop(name);
    const kind = Aether.gathering && Aether.gathering.KINDS[name];
    const node = kind && { kind: name, key: id + ':' + x + ',' + y, x: (x + 0.5) * T, y: (y + 0.7) * T };
    const wide = name === 'fountain' || name === 'boat' ? 3 : name === 'stall' ? 2 : 1;
    block(x, y, wide, name === 'fountain' ? 2 : 1, name === 'fence' ? 2 : 1);
    objects.push({ image: p.image, x: x * T + p.dx, y: y * T + p.dy, w: p.image.width / 2, h: p.image.height / 2,
      baseY: (y + (name === 'fountain' ? 2 : 1)) * T - 3, low: name === 'fence', node });
    if (node) nodes.push(node);
    if (name === 'lamp' || name === 'campfire' || name === 'forge') lights.push({ x: (x + 0.5) * T, y: y * T - (name === 'lamp' ? 10 : 0), r: name === 'lamp' ? 52 : 68 });
    reserve(x, y, node ? 2 : 1);
  };
  for (const [color, x, y, sign, size = 5] of def.houses || []) {
    const image = tiles.house(...Aether.roofs[color], sign, size, def.style);
    objects.push({ image, x: x * T, y: (y + 3) * T - 82, w: size * T, h: 84, baseY: (y + 3) * T - 1 });
    block(x, y, size, 3);
    paint('path', x + Math.floor(size / 2), y + 3, 1, 1);
    for (const at of [1, size - 1]) lights.push({ x: (x + at) * T, y: (y + 3) * T - 20, r: 30 }); // windows
    for (let i = -1; i <= size; i++) for (let j = -3; j <= 4; j++) reserved.add((x + i) + ',' + (y + j));
  }
  if (id === 'linden') addProp('fountain', 28, 23);
  for (const [name, x, y] of def.props || []) addProp(name, x, y);
  for (const [x, y, length] of def.fences || []) for (let i = 0; i < length; i++) if (ground[y][x + i] !== 'water') addProp('fence', x + i, y);
  if (id === 'linden') for (let x = 24; x <= 34; x++) { ground[34][x] = 'water'; solid[34][x] = 2; } // narrow stream
  for (const list of [def.npcs || [], def.spawns || [], def.night || []]) for (const [, x, y] of list) reserve(x, y);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if ((ground[y][x] === 'water' || ground[y][x] === 'lava') && !solid[y][x]) block(x, y);
    if (ground[y][x] === 'swamp' && !solid[y][x]) block(x, y, 1, 1, 2); // jump over bog pools
    if (ground[y][x] === 'grass' && art.noise(x, y, 3) > 0.93) ground[y][x] = 'flower';
    const border = x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
    const gate = exits.some(e => (e.side === 'W' && x < 2 && y >= cy && y < cy + 3) || (e.side === 'E' && x >= W - 2 && y >= cy && y < cy + 3) ||
      (e.side === 'N' && y < 2 && x >= cx && x < cx + 3) || (e.side === 'S' && y >= H - 2 && x >= cx && x < cx + 3));
    if (gate) { solid[y][x] = 0; if (['water', 'lava', 'swamp'].includes(ground[y][x])) ground[y][x] = 'plank'; continue; }
    if (solid[y][x] === 1 || ground[y][x] === 'water') { if (border) block(x, y); continue; }
    if (solid[y][x] === 2) continue;
    const forest = def.scatter && !reserved.has(x + ',' + y) && art.noise(x, y) < def.scatter[1];
    const westWood = id === 'linden' && x < 9 && (y < 18 || y > 27) && !reserved.has(x + ',' + y) && art.noise(x, y) > 0.72;
    if (border) {
      if (def.walls) { if (x === 1 || y === 1 || x === W - 2 || y === H - 2) addProp(def.walls, x, y); else if ((x + y) % 2 === 0) addProp(def.tree, x, y); }
      else if ((x + y) % 2 === 0 || x === 0 || y === 0 || x === W - 1 || y === H - 1) addProp(def.tree, x, y);
      block(x, y);
    }
    else if (forest) addProp(def.scatter[0], x, y);
    else if (westWood) addProp('tree', x, y);
  }

  // Walk up into a doorway to go inside.
  for (const d of def.doors || []) exits.push({ to: d.id, x: d.x - 8, y: d.y, w: 16, h: 10, door: -1 });

  const npcs = (def.npcs || []).map(([npc, x, y]) => {
    const data = Aether.npcs[npc], n = { ...data, id: npc, x: (x + 0.5) * T, y: (y + 0.8) * T };
    if (data.object) { const p = tiles.prop(data.object); n.image = p.image; block(x, y); }
    else n.sheet = Aether.sprites.build({ ...Aether.defaultAppearance, ...data.look, ...Aether.heroArt.villager(id, data) });
    return n;
  });

  // Ground is painted once into one big picture.
  const [picture, g] = art.canvas(W * T, H * T);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles.ground(g, ground[y][x], x, y, x * T, y * T);
  if (def.ground === 'water' || def.paint && def.paint.some(p => p[0] === 'water')) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++)
    if (ground[y][x] === 'water' && ground[y - 1][x] !== 'water') art.rect(g, '#d8f4ff', x * T, y * T, T, 1.5);

  return {
    id, def, name: def.name, ground, solid, objects, picture, exits, entry, npcs, nodes, lights,
    pixelWidth: W * T, pixelHeight: H * T,
    spawn: id === 'linden' ? { x: 29.5 * T, y: 21 * T } : { x: (cx + 1.5) * T, y: (cy + 2) * T },
    isBlocked(left, top, right, bottom, airborne) {
      for (let y = Math.floor(top / T); y <= Math.floor((bottom - 0.001) / T); y++)
        for (let x = Math.floor(left / T); x <= Math.floor((right - 0.001) / T); x++)
          if (x < 0 || y < 0 || x >= W || y >= H || solid[y][x] === 1 || (solid[y][x] === 2 && !airborne)) return true;
      return false;
    }
  };
};

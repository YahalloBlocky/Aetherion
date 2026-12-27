// The insides of buildings. Every village house gets a room of its own.
// To change who works where, edit KEEPERS. To rearrange a room, edit LAYOUTS.
(function () {
  const T = 16, W = 18, H = 12;

  // keeper: where they stand. things: [furniture, x, y]. rug: [x, y, w, h]
  const LAYOUTS = {
    bed: { title: 'Inn', wall: '#c9a06a', keeper: [4, 3], rug: [7, 6, 4, 4],
      things: [['counter', 2, 4], ['counter', 3, 4], ['counter', 4, 4], ['counter', 5, 4], ['fireplace', 8, 1],
        ['bed', 12, 2], ['bed', 14, 2], ['bed', 16, 2], ['table', 3, 7], ['table', 13, 6], ['table', 13, 9], ['plant', 1, 10], ['plant', 16, 10]] },
    anvil: { title: 'Blacksmith', wall: '#8d8f9c', keeper: [11, 3], rug: [7, 7, 4, 3],
      things: [['forge', 2, 2], ['anvil', 5, 5], ['counter', 9, 4], ['counter', 10, 4], ['counter', 11, 4], ['counter', 12, 4],
        ['rack', 14, 2], ['rack', 16, 2], ['barrel', 1, 10], ['crate', 2, 10], ['crate', 16, 10], ['barrel', 15, 6]] },
    sword: { title: 'Weapon Shop', wall: '#b88a6a', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4],
        ['rack', 2, 2], ['rack', 4, 2], ['rack', 13, 2], ['rack', 15, 2], ['rack', 2, 7], ['rack', 15, 7], ['crate', 1, 10], ['barrel', 16, 10]] },
    potion: { title: 'Potion Shop', wall: '#8fae9a', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4],
        ['shelf', 2, 1], ['shelf', 4, 1], ['shelf', 13, 1], ['shelf', 15, 1], ['cauldron', 14, 7], ['plant', 2, 7], ['plant', 1, 10], ['plant', 16, 10]] },
    star: { title: 'Adventurer Guild', wall: '#8f9cc4', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4],
        ['board', 3, 1], ['shelf', 14, 1], ['table', 3, 7], ['table', 13, 7], ['table', 3, 10], ['plant', 16, 10]] },
    armor: { title: 'Armor Shop', wall: '#9a8aa0', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4],
        ['dummyarmor', 2, 2], ['dummyarmor', 4, 2], ['dummyarmor', 13, 2], ['dummyarmor', 15, 2], ['rack', 2, 7], ['crate', 16, 10], ['barrel', 1, 10]] },
    bag: { title: 'General Store', wall: '#c0a078', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4],
        ['shelf', 2, 1], ['shelf', 14, 1], ['crate', 1, 8], ['crate', 1, 9], ['barrel', 1, 10], ['barrel', 16, 8], ['crate', 16, 10], ['table', 13, 7]] },
    mug: { title: 'Tavern', wall: '#a8765a', keeper: [4, 3], rug: [7, 6, 4, 4],
      things: [['counter', 2, 4], ['counter', 3, 4], ['counter', 4, 4], ['counter', 5, 4], ['fireplace', 8, 1], ['barrel', 1, 2], ['barrel', 2, 2],
        ['table', 3, 7], ['table', 3, 10], ['table', 13, 4], ['table', 13, 7], ['table', 13, 10], ['plant', 16, 10]] },
    coin: { title: 'Bank', wall: '#aab0c0', keeper: [8, 3], rug: [7, 6, 4, 4],
      things: [['counter', 5, 4], ['counter', 6, 4], ['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['counter', 10, 4], ['counter', 11, 4], ['counter', 12, 4],
        ['chest', 1, 2], ['chest', 2, 2], ['chest', 15, 2], ['chest', 16, 2], ['pillar', 3, 8], ['pillar', 14, 8]] },
    book: { title: 'Library', wall: '#7a6a8a', keeper: [8, 3], rug: [6, 6, 6, 4],
      things: [['shelf', 2, 1], ['shelf', 4, 1], ['shelf', 12, 1], ['shelf', 14, 1], ['shelf', 2, 5], ['shelf', 4, 5], ['shelf', 12, 5], ['shelf', 14, 5],
        ['shelf', 2, 8], ['shelf', 14, 8], ['table', 7, 8]] },
    temple: { title: 'Temple', wall: '#d8d4c8', keeper: [8, 3], rug: [7, 4, 4, 7],
      things: [['pillar', 3, 3], ['pillar', 14, 3], ['pillar', 3, 7], ['pillar', 14, 7], ['lamp', 6, 2], ['lamp', 11, 2], ['plant', 1, 10], ['plant', 16, 10]] },
    arena: { title: 'Training Hall', wall: '#a89070', keeper: [8, 3], rug: [4, 5, 10, 5],
      things: [['dummyarmor', 5, 6], ['dummyarmor', 12, 6], ['dummyarmor', 8, 8], ['rack', 2, 2], ['rack', 15, 2], ['barrel', 1, 10], ['crate', 16, 10]] },
    gavel: { title: 'Auction House', wall: '#8a5a6a', keeper: [8, 3], rug: [4, 6, 10, 4],
      things: [['counter', 7, 4], ['counter', 8, 4], ['counter', 9, 4], ['chest', 3, 2], ['rack', 14, 2], ['table', 3, 7], ['table', 3, 10], ['table', 13, 7], ['table', 13, 10]] },
    crown: { title: 'Throne Hall', wall: '#6a5aa0', keeper: [6, 4], rug: [7, 3, 4, 8],
      things: [['throne', 8, 1], ['pillar', 3, 3], ['pillar', 14, 3], ['pillar', 3, 7], ['pillar', 14, 7], ['lamp', 5, 2], ['lamp', 12, 2]] },
    home: { title: 'House', wall: '#c8b088', keeper: [8, 4], rug: [7, 6, 4, 3],
      things: [['fireplace', 8, 1], ['bed', 15, 2], ['shelf', 2, 1], ['table', 4, 7], ['plant', 1, 10], ['crate', 16, 10]] }
  };

  // Every house with a keeper gets a room. world/realm.js decides who lives where.
  for (const [village, def] of Object.entries(Aether.maps)) {
    if (!def.keepers) continue;
    const keepers = def.keepers;
    def.doors = [];
    for (const [, x, y, sign, size = 5, key = sign] of def.houses) {
      const keeper = keepers[key];
      if (!keeper) continue;
      const id = village + '_' + key, layout = LAYOUTS[sign || 'home'];
      const door = { id, x: (x + size / 2) * T, y: (y + 3) * T, keeper };
      def.doors.push(door);
      Aether.maps[id] = { name: def.name.split(' ')[0] + ' ' + layout.title, short: layout.title, indoor: true, parent: village, safe: true, exits: {},
        layout: sign || 'home', keeper, outside: { x: door.x, y: door.y + 20 } };
    }
    def.npcs = (def.npcs || []).filter(([npc]) => !Object.values(keepers).includes(npc)); // they work indoors now
  }

  Aether.buildInterior = function (id) {
    const def = Aether.maps[id], layout = LAYOUTS[def.layout], art = Aether.art, tiles = Aether.tiles;
    const ground = Array.from({ length: H }, (_, y) => Array(W).fill(y < 2 ? 'wall' : 'plank'));
    const solid = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => y < 2 || x < 1 || x > W - 2 || y > H - 2 ? 1 : 0));
    for (let x = 8; x <= 9; x++) solid[H - 1][x] = 0; // the doorway

    const [picture, g] = art.canvas(W * T, H * T);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles.ground(g, 'plank', x, y, x * T, y * T);
    const R = (color, x, y, w, h) => art.rect(g, color, x, y, w, h);
    const [rx, ry, rw, rh] = layout.rug;
    R('#7a2b35', rx * T, ry * T, rw * T, rh * T); R('#e2c56a', rx * T + 2, ry * T + 2, rw * T - 4, rh * T - 4); R('#9c3742', rx * T + 4, ry * T + 4, rw * T - 8, rh * T - 8);
    R(layout.wall, 0, 0, W * T, 2 * T); R('#0002', 0, 0, W * T, 6); R('#5a3820', 0, 2 * T - 4, W * T, 4);
    for (let x = T; x < W * T; x += 3 * T) R('#7a4a2c', x, 0, 3, 2 * T - 4);
    for (const x of [6, 11]) { R('#3a2014', x * T, 5, 16, 18); R('#8fd0ff', x * T + 2, 7, 12, 14); R('#d8f4ff', x * T + 3, 8, 5, 5); R('#3a2014', x * T + 7, 6, 2, 16); }
    R('#3a2014', 0, 2 * T, 5, H * T); R('#3a2014', W * T - 5, 2 * T, 5, H * T);
    R('#3a2014', 0, H * T - 8, 8 * T, 8); R('#3a2014', 10 * T, H * T - 8, 8 * T, 8);
    R('#c9a96a', 8 * T + 3, H * T - 13, 2 * T - 6, 9); // door mat

    const objects = [];
    for (const [name, x, y] of layout.things) {
      const p = tiles.prop(name), wide = name === 'counter' || name === 'plant' || name === 'barrel' || name === 'crate' || name === 'anvil' || name === 'cauldron' || name === 'rack' || name === 'bed' ? 1 : 2;
      const tall = name === 'bed' ? 2 : 1;
      const narrow = ['chest', 'dummyarmor', 'lamp', 'pillar'].includes(name);
      for (let j = y; j < y + tall; j++) for (let i = x; i < x + (narrow ? 1 : wide); i++) if (i < W - 1) solid[j][i] = 1;
      objects.push({ image: p.image, x: x * T + p.dx, y: y * T + p.dy, w: p.image.width / 2, h: p.image.height / 2, baseY: (y + tall) * T - 3 });
    }

    const data = Aether.npcs[def.keeper];
    const npcs = [{ ...data, id: def.keeper, x: (layout.keeper[0] + 0.5) * T, y: (layout.keeper[1] + 0.8) * T,
      sheet: Aether.sprites.build({ ...Aether.defaultAppearance, ...data.look }) }];
    const inside = { x: 9 * T, y: (H - 2) * T };
    return {
      id, def, name: def.name, ground, solid, objects, picture, npcs, nodes: [],
      exits: [{ to: def.parent, x: 8 * T, y: H * T - 9, w: 2 * T, h: 12, door: 1, at: def.outside }],
      entry: () => inside, spawn: inside, pixelWidth: W * T, pixelHeight: H * T,
      isBlocked(left, top, right, bottom) {
        for (let y = Math.floor(top / T); y <= Math.floor((bottom - 0.001) / T); y++)
          for (let x = Math.floor(left / T); x <= Math.floor((right - 0.001) / T); x++)
            if (x < 0 || y < 0 || x >= W || y >= H || solid[y][x]) return true;
        return false;
      }
    };
  };

  // Furniture pictures.
  const t = Aether.tiles;
  const furniture = (name, w, h, dx, dy, paint) => t['p_' + name] = function () { return { dx, dy, image: this.make(w, h, paint) }; };
  furniture('dummyarmor', 16, 30, 0, -14, (g, rect, oval) => { oval(g, '#0003', 8, 28, 7, 2); rect(g, '#5a3820', 7, 16, 2, 12); rect(g, '#3f2414', 3, 26, 10, 3); rect(g, '#3c3f4a', 2, 8, 12, 12); rect(g, '#9aa2b4', 3, 9, 10, 10); rect(g, '#d5dae4', 4, 9, 3, 10); oval(g, '#3c3f4a', 8, 5, 5, 5); oval(g, '#b9c1d0', 8, 5, 4, 4); rect(g, '#3c3f4a', 5, 5, 6, 1.5); });
  furniture('throne', 32, 40, 0, -20, (g, rect, oval) => { rect(g, '#3f2414', 6, 0, 20, 38); rect(g, '#d8a93c', 7, 1, 18, 36); rect(g, '#8a2c30', 10, 5, 12, 22); rect(g, '#c0353b', 10, 27, 12, 5); oval(g, '#63e0ee', 16, 3, 2, 2); for (const x of [3, 24]) { rect(g, '#3f2414', x, 24, 5, 14); rect(g, '#f2cf6a', x + 1, 25, 3, 3); } });
  furniture('counter', 16, 22, 0, -6, (g, rect) => { rect(g, '#3f2414', 0, 4, 16, 18); rect(g, '#d9a86a', 0, 4, 16, 5); rect(g, '#f0c88a', 0, 4, 16, 1); rect(g, '#9a6537', 1, 10, 14, 11); rect(g, '#7c4e2b', 7, 10, 1, 11); });
  furniture('table', 32, 22, 0, -6, (g, rect, oval) => { oval(g, '#0003', 16, 19, 16, 3); for (const x of [1, 27]) { rect(g, '#5a3820', x, 8, 4, 12); } rect(g, '#3f2414', 4, 4, 24, 14); rect(g, '#b98250', 5, 5, 22, 10); rect(g, '#dcac72', 5, 5, 22, 2); oval(g, '#e8e4da', 11, 10, 3, 2); oval(g, '#c0353b', 21, 9, 2, 3); });
  furniture('bed', 16, 36, 0, -4, (g, rect) => { rect(g, '#3f2414', 0, 0, 16, 36); rect(g, '#9a6537', 1, 1, 14, 34); rect(g, '#f4efe2', 2, 4, 12, 9); rect(g, '#c0353b', 2, 14, 12, 19); rect(g, '#e8584a', 2, 14, 12, 3); });
  furniture('shelf', 32, 34, 0, -16, (g, rect, oval) => { rect(g, '#3f2414', 1, 0, 30, 32); rect(g, '#7c4e2b', 3, 2, 26, 28); for (const y of [10, 20, 30]) rect(g, '#3f2414', 3, y, 26, 2); for (let i = 0; i < 15; i++) { const x = 5 + (i % 5) * 5, y = 6 + Math.floor(i / 5) * 10; oval(g, ['#e24d7a', '#4fb4ef', '#8cd96a', '#f2a83b'][i % 4], x + 1, y + 1, 2, 3); rect(g, '#f4efe2', x, y - 3, 2, 2); } });
  furniture('fireplace', 32, 34, 0, -14, (g, rect, oval) => { rect(g, '#3c3f4a', 0, 0, 32, 30); rect(g, '#8d857c', 2, 2, 28, 26); rect(g, '#1b1420', 7, 10, 18, 18); oval(g, '#ff7a2c', 16, 23, 7, 6); oval(g, '#ffd34d', 16, 25, 4, 4); rect(g, '#5a3820', 9, 27, 14, 2); rect(g, '#b9b1a6', 0, 0, 32, 4); });
  furniture('forge', 32, 36, 0, -18, (g, rect, oval) => { rect(g, '#2e3038', 0, 8, 32, 26); rect(g, '#5d6270', 2, 10, 28, 22); rect(g, '#23202b', 10, 0, 12, 12); rect(g, '#1b1420', 6, 16, 20, 12); oval(g, '#ff5a2c', 16, 24, 9, 4); oval(g, '#ffd34d', 16, 24, 5, 2.5); rect(g, '#80879a', 0, 8, 32, 3); });
  furniture('anvil', 16, 18, 0, -2, (g, rect, oval) => { oval(g, '#0003', 8, 16, 8, 2); rect(g, '#5a3820', 4, 10, 8, 6); rect(g, '#23202b', 0, 3, 16, 6); rect(g, '#8b93a3', 1, 4, 13, 3); rect(g, '#c6ccd8', 1, 4, 13, 1); });
  furniture('rack', 16, 34, 0, -18, (g, rect) => { rect(g, '#3f2414', 0, 4, 16, 28); rect(g, '#7c4e2b', 1, 5, 14, 26); for (const x of [3, 8, 12]) { rect(g, '#d5dae4', x, 6, 2, 18); rect(g, '#f2cf6a', x - 1, 22, 4, 2); rect(g, '#5a3820', x, 24, 2, 5); } });
  furniture('cauldron', 16, 20, 0, -4, (g, rect, oval) => { oval(g, '#0003', 8, 18, 8, 2); oval(g, '#23202b', 8, 11, 8, 8); oval(g, '#4d525c', 8, 6, 7, 3); oval(g, '#8cffb0', 8, 6, 5, 2); rect(g, '#c8ffd8', 6, 2, 2, 2); rect(g, '#c8ffd8', 10, 0, 1.5, 1.5); });
  furniture('plant', 16, 24, 0, -8, (g, rect, oval) => { oval(g, '#0003', 8, 22, 7, 2); rect(g, '#8a4a2c', 4, 15, 8, 8); rect(g, '#b0673a', 3, 14, 10, 3); oval(g, '#2f7d39', 8, 9, 7, 7); oval(g, '#4aa143', 6, 7, 4, 4); oval(g, '#79c552', 6, 6, 2, 2); });
  furniture('board', 32, 24, 0, -6, (g, rect) => { rect(g, '#3f2414', 1, 0, 30, 22); rect(g, '#a8713f', 3, 2, 26, 18); for (const [x, y] of [[5, 4], [13, 6], [21, 3], [9, 12], [19, 12]]) { rect(g, '#f4efe2', x, y, 6, 6); rect(g, '#c0353b', x + 2, y, 1.5, 1.5); rect(g, '#8a8598', x + 1, y + 3, 4, 0.5); } });
})();

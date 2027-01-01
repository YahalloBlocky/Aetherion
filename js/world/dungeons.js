// Dungeons: rooms joined by corridors, spike traps, two rune stones that open the
// boss door (in the right order), and treasure. Room layouts are in world/realm.js.
Aether.buildDungeon = function (id) {
  const def = Aether.maps[id], T = 16, W = def.w, H = def.h, art = Aether.art, tiles = Aether.tiles;
  const ground = Array.from({ length: H }, () => Array(W).fill('wall'));
  const solid = Array.from({ length: H }, () => Array(W).fill(1));
  const open = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < W && j < H) { ground[j][i] = def.floor; solid[j][i] = 0; } };
  const centre = ([x, y, w, h]) => [Math.floor(x + w / 2), Math.floor(y + h / 2)];
  for (const room of def.rooms) open(...room);

  // Corridors are three tiles wide: across, then down.
  const corridor = ([a, b]) => {
    const [ax, ay] = centre(def.rooms[a]), [bx, by] = centre(def.rooms[b]);
    open(Math.min(ax, bx) - 1, ay - 1, Math.abs(bx - ax) + 3, 3);
    open(bx - 1, Math.min(ay, by) - 1, 3, Math.abs(by - ay) + 3);
  };
  def.links.forEach(corridor);

  // The way out, in the middle of one side of the entrance room.
  const cx = Math.floor(W / 2) - 1, cy = Math.floor(H / 2) - 1;
  const [[side, to]] = Object.entries(def.exits);
  const [ex, ey] = centre(def.rooms[0]);
  if (side === 'S') open(cx, ey, 3, H - ey); else if (side === 'N') open(cx, 0, 3, ey); else if (side === 'W') open(0, cy, ex, 3); else open(ex, cy, W - ex, 3);
  const exit = { side, to, x: side === 'W' ? 0 : side === 'E' ? (W - 1) * T : cx * T, y: side === 'N' ? 0 : side === 'S' ? (H - 1) * T : cy * T,
    w: side === 'W' || side === 'E' ? T : 3 * T, h: side === 'W' || side === 'E' ? 3 * T : T };
  const spawn = { x: (ex + 0.5) * T, y: (ey + 0.8) * T };

  const objects = [], nodes = [], npcs = [];
  const prop = (name, x, y, blocks) => {
    const p = tiles.prop(name), o = { image: p.image, x: x * T + p.dx, y: y * T + p.dy, w: p.image.width / 2, h: p.image.height / 2, baseY: (y + 1) * T - 3 };
    objects.push(o);
    if (blocks) solid[y][x] = 1;
    return o;
  };

  // The boss door: every floor tile just outside the boss room.
  const gates = [], boss = def.rooms[def.rooms.length - 1];
  if (def.gate !== undefined) {
    const [bx, by, bw, bh] = boss;
    for (let y = by - 1; y <= by + bh; y++) for (let x = bx - 1; x <= bx + bw; x++) {
      const inside = x >= bx && x < bx + bw && y >= by && y < by + bh, corner = (x < bx || x >= bx + bw) && (y < by || y >= by + bh);
      if (!inside && !corner && x >= 0 && y >= 0 && x < W && y < H && !solid[y][x]) { const o = prop('gate', x, y, true); gates.push({ x, y, o }); }
    }
  }

  // Treasure, rune stones and traps.
  const chest = (x, y) => {
    const node = { kind: 'chest', key: id + ':' + x + ',' + y, x: (x + 0.5) * T, y: (y + 0.7) * T };
    prop('chest', x, y, true).node = node; nodes.push(node);
  };
  const corner = (i, dx, dy) => { const [x, y, w, h] = def.rooms[i]; return [x + (dx > 0 ? w - 1 - dx : -dx), y + (dy > 0 ? h - 1 - dy : -dy)]; };
  const runes = [];
  if (def.gate !== undefined) {
    chest(...corner(1, -1, -1)); chest(...corner(4, 1, 1));
    [2, 5].forEach((room, order) => {
      const [x, y] = centre(def.rooms[room]), o = prop('rune', x, y, true);
      const rune = { name: 'rune stone ' + (order ? 'II' : 'I'), rune: order, x: (x + 0.5) * T, y: (y + 1) * T, o };
      runes.push(rune); npcs.push(rune);
    });
  } else chest(...corner(def.rooms.length - 1, 1, 1));

  const traps = [];
  for (let i = 0; i < def.spikes; i++) {
    const [a, b] = def.links[i % def.links.length];
    const [ax, ay] = centre(def.rooms[a]), [bx] = centre(def.rooms[b]);
    const x = Math.round(ax + (bx - ax) * (0.35 + 0.15 * (i % 3))), y = ay - 1 + (i % 3);
    if (!solid[y][x] && Math.hypot(x - ex, y - ey) > 7) traps.push({ x, y, offset: (i % 3) * 700 });
  }

  // Monsters: a few in each room, the boss in the last one.
  const spawns = [];
  def.rooms.slice(1, -1).forEach(([x, y, w, h], i) => {
    if (!def.pool.length) return;
    for (let k = 0; k < 2; k++) spawns.push([def.pool[(i + k) % def.pool.length], x + 2 + k * (w - 5), y + 2 + k * (h - 5)]);
  });
  spawns.push([def.boss, ...centre(boss)]);
  def.spawns = spawns;

  const [picture, g] = art.canvas(W * T, H * T);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (ground[y][x] !== 'wall') { tiles.ground(g, ground[y][x], x, y, x * T, y * T); continue; }
    art.rect(g, '#07050c', x * T, y * T, T, T);
    const near = [-1, 0, 1].some(j => [-1, 0, 1].some(i => ground[y + j] && ground[y + j][x + i] && ground[y + j][x + i] !== 'wall'));
    if (!near) continue;
    art.rect(g, def.wallColor, x * T, y * T, T, T);
    art.rect(g, '#ffffff22', x * T, y * T, T, 1.5);
    for (let k = 4; k < T; k += 5) art.rect(g, '#0005', x * T, y * T + k, T, 0.5);
    art.rect(g, '#0005', x * T + ((x + y) % 2 ? 5 : 11), y * T, 0.5, T);
  }

  return {
    id, def, name: def.name, ground, solid, objects, picture, npcs, nodes, exits: [exit],
    entry: () => spawn, spawn, pixelWidth: W * T, pixelHeight: H * T,
    ...Aether.dungeonParts(traps, gates, runes, () => {
      for (const gate of gates) { solid[gate.y][gate.x] = 0; objects.splice(objects.indexOf(gate.o), 1); }
    }),
    isBlocked(left, top, right, bottom) {
      for (let y = Math.floor(top / T); y <= Math.floor((bottom - 0.001) / T); y++)
        for (let x = Math.floor(left / T); x <= Math.floor((right - 0.001) / T); x++)
          if (x < 0 || y < 0 || x >= W || y >= H || solid[y][x]) return true;
      return false;
    }
  };
};

// Rune stones and spike traps work the same in every dungeon.
Aether.dungeonParts = function (traps, gates, runes, openGate) {
  const T = 16, art = Aether.art, tiles = Aether.tiles;
  let pulled = 0, open = !gates.length;
  return {
    traps,
    pull(rune) {
      if (open) return 'The way is already open.';
      if (rune.rune !== pulled) { pulled = 0; for (const r of runes) r.o.image = tiles.prop('rune').image; return 'The stones go dark. Wrong order: start with stone I.'; }
      rune.o.image = tiles.prop('runelit').image;
      if (++pulled < runes.length) return 'The first stone wakes. Find stone II.';
      open = true; openGate();
      return 'Somewhere ahead, a great door grinds open.';
    },
    // Spike traps run on the clock, so everyone sees the same rhythm.
    trapState(trap) { const t = (Date.now() + trap.offset) % 3000; return t < 1700 ? 'down' : t < 2300 ? 'warn' : 'up'; },
    updateTraps(dt, player) {
      for (const trap of traps) {
        trap.wait = Math.max(0, (trap.wait || 0) - dt);
        if (trap.wait || !player.alive || player.z >= 4 || player.dodgeLeft > 0 || this.trapState(trap) !== 'up') continue;
        if (player.x > trap.x * T - 1 && player.x < (trap.x + 1) * T + 1 && player.y > trap.y * T + 2 && player.y < (trap.y + 1) * T + 4) {
          trap.wait = 1; Aether.combat.hurtPlayer(player, 10 + Math.round(Aether.progress.level * 0.8), false);
        }
      }
    },
    drawTraps(g) { for (const trap of traps) { const state = this.trapState(trap), p = tiles.prop('spikes' + state); art.draw(g, p.image, trap.x * T + p.dx, trap.y * T + p.dy); } }
  };
};

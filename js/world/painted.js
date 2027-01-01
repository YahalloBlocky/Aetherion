// Turns the painted pictures (js/art/painted-*.js) into maps you can walk on.
(function () {
  const T = 16, C = 8; // tile size, and the finer grid used for walls
  const plain = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const towns = Aether.paintedTowns;
  const K = 1.5; // the data is measured on a copy 1.5x the size of the file
  const pictures = {};

  // Each picture is downloaded once. A failed download is tried again, waiting a little
  // longer each time, so a weak connection delays a picture instead of losing it.
  function fetchPicture(src, done, failed) {
    let p = pictures[src];
    if (!p) {
      p = pictures[src] = { image: new Image(), waiting: [], ok: false, tries: 0 };
      p.image.onload = () => { p.ok = true; p.waiting.splice(0).forEach(w => w[0](p.image)); };
      p.image.onerror = () => {
        p.tries++;
        if (p.tries === 2) p.waiting.forEach(w => w[1] && w[1]()); // say so, and keep trying
        if (p.tries < 8) setTimeout(() => { p.image.src = ''; p.image.src = src; }, Math.min(8000, 600 * p.tries));
        else delete pictures[src]; // start afresh on the next visit
      };
      p.image.src = src;
    }
    if (p.ok) done(p.image); else p.waiting.push([done, failed]);
  }
  Aether.fetchPicture = fetchPicture;

  // Pictures wanted later are fetched one at a time, after the one on screen.
  const queue = [];
  let busy = false, current = null;
  function fetchNext() {
    if (busy || !queue.length) return;
    if (current && pictures[current] && !pictures[current].ok) { setTimeout(fetchNext, 500); return; }
    const src = queue.shift();
    if (pictures[src]) { fetchNext(); return; }
    busy = true;
    const move = () => { if (busy) { busy = false; setTimeout(fetchNext, 60); } };
    fetchPicture(src, image => { if (image.decode) image.decode().catch(() => {}); move(); }, move);
    setTimeout(move, 6000); // one slow picture must not stop the rest
  }

  // Move doors, people and monsters to where they belong in the picture.
  // This happens once, before the first map is built.
  for (const [id, art] of Object.entries(towns)) {
    const def = Aether.maps[id], u = art.s / K, world = ([x, y]) => [x * u, y * u];
    const tile = ([x, y], dx = 0, dy = 0) => [x * u / T - dx, y * u / T - dy];
    def.painted = true;
    def.w = Math.floor(2016 * u / T); def.h = Math.floor(1134 * u / T);
    for (const door of def.doors || []) {
      const spot = art.doors[door.id.slice(id.length + 1)];
      if (!spot) { console.warn('No doorstep in the picture for', door.id); continue; }
      [door.x, door.y] = world(spot);
      door.y -= 4;
      Aether.maps[door.id].outside = { x: door.x, y: door.y + 24 };
    }
    def.npcs = (def.npcs || []).map(([npc], i) => [npc, ...tile(art.npcs[npc] || [art.spawn[0] - 120 + i * 80, art.spawn[1] + 30], 0.5, 0.8)]);
    if (def.dungeon) def.spawns = [...art.mobs.map((m, i) => [def.pool[i % def.pool.length], ...tile(m)]), [def.boss, ...tile(art.boss)]];
    else def.spawns = (def.spawns || []).map((s, i) => [s[0], ...tile(art.mobs[i % art.mobs.length])]);
    def.night = (def.night || []).map((s, i) => [s[0], ...tile(art.night[i % art.night.length])]);
  }

  const loading = (g, x, y) => { g.fillStyle = '#f4e6c8'; g.font = '22px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Loading map...', x, y); };

  function build(id) {
    const def = Aether.maps[id], art = towns[id], u = art.s / K;
    const width = 2016 * u, height = 1134 * u;
    const W = Math.ceil(width / C), H = Math.ceil(height / C);
    const walls = new Uint8Array(W * H); // 0 open, 1 wall, 2 low (jumpable)
    const ground = Array.from({ length: Math.ceil(height / T) }, () => Array(Math.ceil(width / T)).fill(def.ground));
    const fill = ([x1, y1, x2, y2], v) => {
      for (let y = Math.round(y1 * u / C); y < Math.min(H, Math.round(y2 * u / C)); y++)
        for (let x = Math.round(x1 * u / C); x < Math.min(W, Math.round(x2 * u / C)); x++) walls[y * W + x] = v;
    };
    // Lines with a width, for winding paths and rivers: [width, x1, y1, x2, y2, ...]
    const stroke = ([wide, ...pts], v, water) => {
      for (let i = 0; i + 3 < pts.length; i += 2) {
        const [x1, y1, x2, y2] = pts.slice(i, i + 4), steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 8) || 1;
        for (let k = 0; k <= steps; k++) {
          const x = x1 + (x2 - x1) * k / steps, y = y1 + (y2 - y1) * k / steps, h = wide / 2;
          fill([x - h, y - h, x + h, y + h], v);
          if (water) wet([x - h, y - h, x + h, y + h], 'water');
        }
      }
    };
    const wet = (r, type) => {
      for (let y = Math.floor(r[1] * u / T); y < r[3] * u / T; y++) for (let x = Math.floor(r[0] * u / T); x < r[2] * u / T; x++) if (ground[y] && x >= 0) ground[y][x] = type;
    };
    if (art.a || art.p) { walls.fill(1); for (const r of art.a || []) fill(r, 0); for (const l of art.p || []) stroke([l[0] + 22, ...l.slice(1)], 0); } // a little verge beside each path
    for (const r of art.j || []) fill(r, 2);
    for (const r of art.b || []) fill(r, 1);
    for (const l of art.bp || []) stroke(l, 1);
    for (const l of art.wp || []) stroke(l, 1, true);
    for (const r of art.w || []) {
      fill(r, 1);
      for (let y = Math.floor(r[1] * u / T); y < r[3] * u / T; y++) for (let x = Math.floor(r[0] * u / T); x < r[2] * u / T; x++) if (ground[y]) ground[y][x] = 'water';
    }
    for (const r of art.o || []) {
      fill(r, 0);
      for (let y = Math.floor(r[1] * u / T); y < r[3] * u / T; y++) for (let x = Math.floor(r[0] * u / T); x < r[2] * u / T; x++) if (ground[y]) ground[y][x] = 'plank';
    }

    for (const r of (art.open || {}).a || []) fill(r, 0);
    for (const l of (art.open || {}).p || []) stroke(l, 0);

    // Exits sit where the painted roads leave the picture.
    const inward = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
    const exits = [], arrive = {};
    for (const [side, to] of Object.entries(def.exits)) {
      if (!inward[side]) continue; // a gateway, added by world/square.js
      let at = art.exits[side];
      if (typeof at === 'number') at = side === 'N' ? [at, 0] : side === 'S' ? [at, 1134] : side === 'W' ? [0, at] : [2016, at];
      const [dx, dy] = inward[at[2] || side], x = at[0] * u, y = at[1] * u, across = dx === 0;
      const e = { side, to, w: across ? 56 : 14, h: across ? 14 : 56 };
      e.x = Math.max(0, Math.min(width - e.w, x - e.w / 2 - dx * 7 * (at[0] === 0 || at[0] === 2016 ? -1 : 0)));
      e.y = Math.max(0, Math.min(height - e.h, y - e.h / 2));
      exits.push(e);
      arrive[side] = { x: e.x + e.w / 2 + dx * 34, y: e.y + e.h / 2 + dy * 34 + (across ? 0 : 6) };
      // A road always stays open where it leaves.
      for (let step = 0; step <= 44; step += 4)
        fill([(x + dx * step - (across ? 24 : 8)) / u, (y + dy * step - (across ? 8 : 24)) / u, (x + dx * step + (across ? 24 : 8)) / u, (y + dy * step + (across ? 8 : 24)) / u], 0);
    }
    for (const d of def.doors || []) exits.push({ to: d.id, x: d.x - 10, y: d.y - 4, w: 20, h: 12, door: -1 });

    // Cut a little step into each doorway so you can walk right up to it.
    for (const d of def.doors || []) fill([(d.x - 17) / u, (d.y - 9) / u, (d.x + 17) / u, (d.y + 30) / u], 0);

    const objects = [], nodes = [], lights = [];
    for (const [name, spots] of Object.entries(art.nodes || {})) for (const [sx, sy] of spots) {
      const p = Aether.tiles.prop(name), x = sx * u, y = sy * u;
      const node = { kind: name, key: id + ':p' + Math.round(x) + ',' + Math.round(y), x, y: y + 4 };
      const w = p.image.width / 2, h = p.image.height / 2;
      objects.push({ image: p.image, x: x - w / 2, y: y + 6 - h, w, h, baseY: y + 3, node });
      nodes.push(node);
      fill([(x - 5) / u, (y - 6) / u, (x + 5) / u, (y + 4) / u], 1);
    }
    // Things already painted in the picture: you can use them, nothing extra is drawn.
    for (const [name, spots] of Object.entries(art.pn || {})) for (const [sx, sy] of spots)
      nodes.push({ kind: name, key: id + ':p' + sx + ',' + sy, x: sx * u, y: sy * u + 8 });
    for (const [sx, sy] of art.lamps || []) lights.push({ x: sx * u, y: sy * u, r: 56 });
    for (const d of def.doors || []) lights.push({ x: d.x, y: d.y - 22, r: 30 });

    // Dungeons: a gate shuts the way to the boss until two rune stones are pulled in order.
    const gates = [], runes = [];
    for (const [x1, y1, x2, y2] of art.gate || []) {
      const wide = (x2 - x1) >= (y2 - y1), p = Aether.tiles.prop('gate');
      for (let k = 0, n = Math.ceil((wide ? x2 - x1 : y2 - y1) * u / T); k < n; k++) {
        const x = (wide ? x1 * u + k * T : (x1 + x2) / 2 * u - T / 2), y = (wide ? (y1 + y2) / 2 * u - T / 2 : y1 * u + k * T);
        const o = { image: p.image, x: x + p.dx, y: y + p.dy, w: p.image.width / 2, h: p.image.height / 2, baseY: y + T - 3 };
        objects.push(o); gates.push(o);
      }
      fill([x1, y1, x2, y2], 1);
    }
    const stones = (art.runes || []).map(([sx, sy], order) => {
      const p = Aether.tiles.prop('rune'), x = sx * u, y = sy * u, w = p.image.width / 2, h = p.image.height / 2;
      const o = { image: p.image, x: x - w / 2, y: y + 6 - h, w, h, baseY: y + 3 };
      objects.push(o);
      fill([(x - 6) / u, (y - 6) / u, (x + 6) / u, (y + 4) / u], 1);
      const rune = { name: 'rune stone ' + (order ? 'II' : 'I'), rune: order, x, y: y + 8, o };
      runes.push(rune); return rune;
    });
    const traps = (art.traps || []).map(([x, y], i) => ({ x: x * u / T - 0.5, y: y * u / T - 0.5, offset: (i % 3) * 700 }));

    const people = (def.npcs || []).map(([npc, x, y]) => {
      const data = Aether.npcs[npc], n = { ...data, id: npc, x: (x + 0.5) * T, y: (y + 0.8) * T };
      if (data.object) n.image = Aether.tiles.prop(data.object).image;
      else n.sheet = Aether.sprites.build({ ...Aether.defaultAppearance, ...data.look, ...Aether.heroArt.villager(npc, data) });
      return n;
    });
    const npcs = [...people, ...stones];

    const [picture, g] = plain(2016 / K, 1134 / K);
    g.fillStyle = '#24342c'; g.fillRect(0, 0, picture.width, picture.height);
    loading(g, art.spawn[0] / K, art.spawn[1] / K - 60);
    const slices = (art.top || []).map(([x1, y1, x2, y2]) => {
      const [c, cg] = plain(Math.round((x2 - x1) / K), Math.round((y2 - y1) / K));
      objects.push({ image: c, x: x1 * u, y: y1 * u, w: (x2 - x1) * u, h: (y2 - y1) * u, baseY: 1e9 });
      return [cg, x1 / K, y1 / K, c.width, c.height];
    });

    const map = {
      id, def, name: def.name, painted: true, ground, solid: [], objects, picture, exits, npcs, nodes, lights,
      pixelWidth: width, pixelHeight: height,
      ...(def.dungeon ? Aether.dungeonParts(traps, gates, runes, () => {
        for (const r of art.gate) fill(r, 0);
        for (const o of gates) objects.splice(objects.indexOf(o), 1);
      }) : {}),
      spawn: { x: art.spawn[0] * u, y: art.spawn[1] * u },
      entry: side => arrive[side] || map.spawn,
      dummySpots: art.dummies && art.dummies.map(([x, y]) => [x * u, y * u]),
      sweeperAt: art.sweeper && [art.sweeper[0] * u, art.sweeper[1] * u],
      isBlocked(left, top, right, bottom, airborne) {
        if (left < 0 || top < 0 || right > width || bottom > height) return true;
        for (let y = Math.floor(top / C); y <= Math.floor((bottom - 0.001) / C); y++)
          for (let x = Math.floor(left / C); x <= Math.floor((right - 0.001) / C); x++) {
            const v = walls[y * W + x];
            if (v === 1 || (v === 2 && !airborne)) return true;
          }
        return false;
      }
    };

    if (art.draw) { art.draw(map, g, fill, u); current = null; return map; } // drawn by code

    current = 'img/maps/' + (art.img || id) + '.webp';
    fetchPicture(current, image => {
      g.drawImage(image, 0, 0, picture.width, picture.height);
      for (const [cg, x, y, w, h] of slices) cg.drawImage(image, x, y, w, h, 0, 0, w, h);
      if (map.onPicture) map.onPicture();
    }, () => {
      Aether.journal.toast('The map picture is slow to load. Still trying...');
    });
    return map;
  }

  // Fetch the map pictures you are likely to need next (rooms are drawn by code).
  Aether.preload = map => {
    if (!map) return;
    const next = [map.def.parent, ...Object.values(map.def.exits || {})].filter(id => towns[id]);
    queue.length = 0;
    for (const id of next) if (!towns[id].draw) queue.push('img/maps/' + (towns[id].img || id) + '.webp');
    setTimeout(fetchNext, 300);
  };

  const other = Aether.buildMap;
  Aether.buildMap = id => towns[id] ? build(id) : Aether.maps[id].indoor ? Aether.codeRoom(id) : other(id);
})();

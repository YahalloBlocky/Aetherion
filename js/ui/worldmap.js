// The world map: a painted picture of Aetheria. Every place has a `pos` on a
// 1000 x 560 sheet (world/realm.js). Tap a place to read about it.
Aether.worldmap = {
  W: 1000, H: 560, selected: null,

  here() { const id = Aether.multiplayer.map; return Aether.maps[id].parent || id; },
  ids() { return Object.keys(Aether.maps).filter(id => !Aether.maps[id].indoor && (!Aether.maps[id].hidden || Aether.progress.data.seen[id])); },
  center(id) { const [x, y] = Aether.maps[id].pos; return { x, y }; },
  known(id) {
    const seen = Aether.progress.data.seen;
    return !!seen[id] || (!Aether.maps[id].hidden && Object.entries(Aether.maps).some(([other, m]) => seen[other] && Object.values(m.exits).includes(id)));
  },
  kind(id) { const m = Aether.maps[id]; return m.dungeon ? 'dungeon' : m.safe ? 'town' : 'wild'; },

  // The painted land is drawn once and kept.
  paint() {
    if (this.land) return this.land;
    const c = document.createElement('canvas'); c.width = this.W * 1.2; c.height = this.H * 1.2;
    const g = c.getContext('2d'); g.scale(1.2, 1.2);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); };
    const poly = (col, pts, line) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 0.8; g.lineJoin = 'round'; g.stroke(); } };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const scatter = (cx, cy, n, rx, ry, fn) => { const list = []; for (let i = 0; i < n; i++) list.push([cx + (rnd() - 0.5) * rx * 2, cy + (rnd() - 0.5) * ry * 2]); list.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => fn(x, y)); };
    const tree = (dark, s) => (x, y) => { rect(x - s, y, 2 * s, 4 * s, '#6b4226'); oval(x, y - 2 * s, 4.8 * s, 5.2 * s, '#14321f'); oval(x, y - 2.4 * s, 4 * s, 4.4 * s, dark ? '#1f5a45' : '#35853c'); oval(x - 1.2 * s, y - 3.8 * s, 1.8 * s, 1.8 * s, dark ? '#35806a' : '#6cbb4c'); };
    const pine = (x, y) => { poly('#1f4a38', [[x - 5, y + 2], [x, y - 11], [x + 5, y + 2]], '#10241c'); poly('#f4faff', [[x - 2, y - 6], [x, y - 11], [x + 2, y - 6]]); };
    const peak = (w, h, rock = '#8f96aa', cap = '#f4f7ff') => (x, y) => { poly(rock, [[x - w, y], [x, y - h], [x + w, y]], '#343849'); poly('#0003', [[x, y - h], [x + w, y], [x + w * 0.1, y]]); poly(cap, [[x - w * 0.34, y - h * 0.66], [x, y - h], [x + w * 0.34, y - h * 0.66], [x + w * 0.12, y - h * 0.72], [x, y - h * 0.6], [x - w * 0.14, y - h * 0.74]]); };
    const house = (x, y, roof, wall = '#f1e3c0') => { oval(x, y + 1, 7, 2, '#0003'); rect(x - 5, y - 6, 10, 7, wall); poly(roof, [[x - 7, y - 5], [x, y - 12], [x + 7, y - 5]], '#3a241c'); rect(x - 1.5, y - 3, 3, 4, '#7a4a2c'); };
    const tower = (x, y, h, roof) => { rect(x - 4, y - h, 8, h, '#d9d6cc'); rect(x + 1, y - h, 3, h, '#a8a498'); poly(roof, [[x - 6, y - h], [x, y - h - 10], [x + 6, y - h]], '#333'); };
    const palm = (x, y) => { rect(x - 0.8, y - 7, 1.6, 9, '#8a5a34'); for (const [dx, dy] of [[-6, -5], [6, -5], [-4, -10], [4, -10]]) poly('#3f9a48', [[x, y - 8], [x + dx * 0.6, y + dy - 1], [x + dx, y + dy + 2]]); };
    const water = (x, y, rx, ry) => { oval(x, y, rx + 3, ry + 3, '#d8c890'); oval(x, y, rx, ry, '#3f8fd0'); oval(x - rx * 0.2, y - ry * 0.2, rx * 0.5, ry * 0.4, '#6fb8ea'); };

    const sea = g.createLinearGradient(0, 0, 0, this.H); sea.addColorStop(0, '#4b86c9'); sea.addColorStop(1, '#1f4a86');
    rect(0, 0, this.W, this.H, sea);
    g.strokeStyle = '#bfe4ff55'; g.lineWidth = 1;
    for (let i = 0; i < 280; i++) { const x = rnd() * this.W, y = rnd() * this.H; g.beginPath(); g.arc(x, y, 4, 0.4, 2.7); g.stroke(); }

    // one continent, made of overlapping lumps with a sandy shore
    const land = [[220, 110, 150, 90], [420, 110, 190, 100], [640, 120, 150, 90], [150, 240, 120, 110], [330, 270, 190, 120], [520, 260, 200, 130], [720, 250, 150, 120], [870, 260, 90, 90],
      [190, 420, 130, 100], [360, 440, 160, 90], [530, 440, 170, 100], [690, 390, 140, 90], [800, 470, 80, 55], [370, 520, 110, 40]];
    for (const [grow, color] of [[11, '#e7d79c'], [5, '#d3c07e'], [0, '#6aa94f']]) for (const [x, y, rx, ry] of land) oval(x, y, rx + grow, ry + grow, color);
    for (let i = 0; i < 700; i++) { const [x, y, rx, ry] = land[Math.floor(rnd() * land.length)]; rect(x + (rnd() - 0.5) * rx * 1.3, y + (rnd() - 0.5) * ry * 1.3, 2.5, 1.2, rnd() > 0.5 ? '#80bd5c' : '#579342'); }
    const blot = (x, y, rx, ry, color) => { for (let i = 0; i < 14; i++) oval(x + (rnd() - 0.5) * rx, y + (rnd() - 0.5) * ry, rx * (0.4 + rnd() * 0.3), ry * (0.4 + rnd() * 0.3), color); };
    blot(360, 80, 150, 60, '#e4eef6');   // snowfields
    blot(710, 110, 95, 60, '#6a5250');   // ash lands
    blot(125, 220, 95, 70, '#e2c47c');   // desert
    blot(215, 430, 85, 65, '#5d6e48');   // swamp
    blot(500, 490, 90, 40, '#8d9880');   // old ruins
    blot(640, 280, 80, 55, '#8b8f86');   // mountains
    blot(270, 300, 100, 55, '#3f7a44');  // deep forest
    blot(320, 440, 50, 30, '#c9b47a');   // trading plain

    // rivers from the mountains to the sea
    g.lineCap = 'round';
    for (const path of [[[640, 250], [560, 300], [640, 360], [560, 430], [600, 560]], [[610, 240], [520, 180], [470, 260], [420, 330], [300, 350], [250, 470], [110, 500]]])
      for (const [w, col] of [[8, '#d8c890'], [4.5, '#4f9fe0']]) {
        g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...path[0]);
        for (let i = 1; i < path.length - 1; i++) g.quadraticCurveTo(...path[i], (path[i][0] + path[i + 1][0]) / 2, (path[i][1] + path[i + 1][1]) / 2);
        g.lineTo(...path[path.length - 1]); g.stroke();
      }

    for (let x = 210; x < 560; x += 30) peak(15, 24 + rnd() * 16)(x + rnd() * 12, 48 + rnd() * 16);
    scatter(330, 105, 40, 110, 32, pine);
    scatter(260, 300, 70, 85, 42, tree(true, 1));
    scatter(360, 355, 26, 50, 24, tree(false, 0.9));
    scatter(830, 300, 40, 60, 60, tree(true, 0.85));
    scatter(470, 205, 20, 55, 22, tree(false, 0.85));
    for (const [x, y] of [[560, 300], [610, 290], [660, 290], [700, 320], [585, 345]]) peak(20, 32 + rnd() * 14)(x, y);
    peak(62, 92, '#5a3e3c', '#ff7a2c')(735, 135);
    for (let i = 0; i < 9; i++) oval(735 + Math.sin(i) * 8 + i * 3, 38 - i * 2.5, 9 + i, 6 + i * 0.6, '#6a606a88');
    g.strokeStyle = '#ff7a2c'; g.lineWidth = 3; g.beginPath(); g.moveTo(735, 60); g.quadraticCurveTo(722, 95, 740, 132); g.stroke();
    scatter(125, 225, 14, 70, 50, (x, y) => { g.strokeStyle = '#c9a458'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y + 8, 11, 3.8, 5.6); g.stroke(); });
    water(112, 232, 14, 8); palm(96, 232); palm(128, 228);
    scatter(220, 440, 14, 60, 40, (x, y) => water(x, y, 6 + rnd() * 6, 3));
    water(590, 425, 34, 19);
    for (const [x, y] of [[60, 60], [940, 90], [70, 510], [930, 420], [950, 510]]) { oval(x, y, 30, 18, '#e7d79c'); oval(x, y - 1, 22, 12, '#6aa94f'); palm(x - 6, y + 2); palm(x + 9, y - 1); }

    // roads between connected places
    const done = new Set();
    for (const id of Object.keys(Aether.maps)) if (!Aether.maps[id].indoor && !Aether.maps[id].hidden) for (const to of Object.values(Aether.maps[id].exits)) {
      const key = [id, to].sort().join();
      if (done.has(key) || Aether.maps[to].hidden) continue;
      done.add(key);
      const a = this.center(id), b = this.center(to);
      const mx = (a.x + b.x) / 2 + (a.y - b.y) * 0.1, my = (a.y + b.y) / 2 + (b.x - a.x) * 0.08;
      for (const [w, col, dash] of [[5, '#5a4226', []], [3, '#e2c48a', []], [0.8, '#8a6a42', [3, 4]]]) { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, b.x, b.y); g.stroke(); }
      g.setLineDash([]);
    }

    // a picture for every place
    const roofs = { aurelion: '#3f6fc4', velmora: '#c84b45', silverreach: '#3f6fc4', frostmere: '#f4faff', emberfall: '#8a3a2a', sundara: '#d29b35', mirehaven: '#3d7a52', thornwatch: '#6b7189', dawnspire: '#d8a93c', westreach: '#c8763c', ashenford: '#6a7a68', linden: '#c84b45', elderwood: '#3d9a72', stonehelm: '#6b7189', harbor: '#3f6fc4' };
    for (const id of Object.keys(Aether.maps)) {
      const m = Aether.maps[id];
      if (m.indoor || m.hidden) continue;
      const { x, y } = this.center(id);
      if (id === 'aurelion') { rect(x - 30, y - 12, 60, 18, '#d9d6cc'); for (let i = -30; i < 30; i += 7) rect(x + i, y - 15, 4, 3, '#d9d6cc'); for (const [dx, h] of [[-30, 26], [30, 26], [-13, 30], [13, 30], [0, 44]]) tower(x + dx, y + 6, h, '#3f6fc4'); rect(x - 4, y - 4, 8, 10, '#5a3820'); }
      else if (m.safe) {
        if (id === 'silverreach') water(x + 6, y + 2, 38, 18);
        if (id === 'thornwatch' || id === 'westreach') { for (let i = -28; i <= 28; i += 5) { rect(x + i, y - 16, 4, 9, '#8a5a34'); rect(x + i, y + 6, 4, 9, '#8a5a34'); } }
        for (const [dx, dy] of [[-17, 2], [1, -8], [17, 4]]) house(x + dx, y + dy, roofs[id], id === 'emberfall' ? '#8a7472' : id === 'sundara' ? '#f2d9a0' : '#f1e3c0');
        if (id === 'harbor') { tower(x + 34, y + 12, 26, '#c84b45'); oval(x + 34, y - 18, 7, 5, '#ffe9a8aa'); poly('#8a5a34', [[x - 30, y + 14], [x - 8, y + 14], [x - 13, y + 20], [x - 25, y + 20]], '#333'); poly('#f4efe2', [[x - 19, y], [x - 9, y + 11], [x - 19, y + 11]], '#888'); }
        if (id === 'velmora') { g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.beginPath(); g.arc(x + 28, y - 10, 13, 0, 6.29); g.stroke(); for (let a = 0; a < 6.2; a += 0.78) oval(x + 28 + Math.cos(a) * 13, y - 10 + Math.sin(a) * 13, 2.5, 2.5, ['#c0353b', '#63e0ee'][Math.round(a * 1.3) % 2]); }
        if (id === 'dawnspire') tower(x, y - 6, 28, '#d8a93c');
        if (id === 'elderwood') scatter(x, y - 12, 10, 34, 8, tree(true, 1.2));
        if (id === 'mirehaven') for (let i = -30; i < 30; i += 10) rect(x + i, y + 8, 3, 9, '#6a4a2c');
      } else if (m.dungeon) { oval(x, y + 2, 15, 9, '#4a4452'); poly('#8d857c', [[x - 13, y + 4], [x - 10, y - 10], [x, y - 16], [x + 10, y - 10], [x + 13, y + 4]], '#2e2a34'); oval(x, y - 1, 5.5, 8, '#140d1c'); rect(x - 5.5, y - 1, 11, 6, '#140d1c'); }
      else if (id === 'ruins') { for (const [dx, h] of [[-16, 17], [-4, 10], [9, 20]]) { rect(x + dx - 3, y + 4 - h, 6, h, '#d9d6c4'); rect(x + dx - 4, y + 2 - h, 8, 2.5, '#efecdc'); } }
      else if (id === 'isle') { oval(x, y + 2, 30, 17, '#e7d79c'); oval(x, y, 19, 10, '#6aa94f'); palm(x - 9, y + 3); palm(x + 9, y); }
      else if (id === 'silverlake') { for (let i = -3; i <= 3; i++) rect(x + i * 3, y - 22, 2, 18, i % 2 ? '#e8fbff' : '#9fd8f4'); water(x, y - 2, 18, 7); }
      else oval(x, y, 7, 4, '#d2b27c');
    }
    return (this.land = c);
  },

  draw(canvas) {
    const g = canvas.getContext('2d'), seen = Aether.progress.data.seen;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.paint(), 0, 0, canvas.width, canvas.height);
    const k = canvas.width / this.W;
    g.setTransform(k, 0, 0, k, 0, 0);
    const oval = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); };
    const t = (text, x, y, color, size) => { g.font = `bold ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, x, y); };
    const list = this.ids().sort((a, b) => this.center(a).y - this.center(b).y);
    for (const id of list) if (!this.known(id)) { // clouds over the unknown
      const c = this.center(id), fog = g.createRadialGradient(c.x, c.y, 8, c.x, c.y, 58);
      fog.addColorStop(0, '#dfe6f2f0'); fog.addColorStop(0.65, '#dfe6f2a8'); fog.addColorStop(1, '#dfe6f200');
      oval(c.x, c.y, 62, 46, fog);
    }
    const here = this.here();
    for (const id of list) {
      if (!this.known(id)) continue;
      const c = this.center(id), kind = this.kind(id), picked = id === this.selected, y = c.y + 17;
      oval(c.x, c.y + 3, 4, 3, seen[id] ? '#ffd34d' : '#dfe6f2');
      // Towns are always named. Other places are named when picked, so the map stays readable.
      if (kind !== 'town' && !picked && id !== here) continue;
      const name = seen[id] ? Aether.maps[id].name : '???';
      g.font = 'bold 12px system-ui, sans-serif';
      const w = g.measureText(name).width + 14;
      g.fillStyle = picked ? '#8a2c30' : '#2a1a14e6'; g.strokeStyle = picked ? '#fff' : kind === 'town' ? '#e2c56a' : kind === 'dungeon' ? '#c58bff' : '#8fb4e8'; g.lineWidth = 1.5;
      g.beginPath(); if (g.roundRect) g.roundRect(c.x - w / 2, y - 8, w, 16, 5); else g.rect(c.x - w / 2, y - 8, w, 16); g.fill(); g.stroke();
      t(name, c.x, y + 0.5, '#fff', 12);
    }
    const p = this.center(here);
    g.fillStyle = '#ffd34d'; g.strokeStyle = '#5a3a00'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 10, p.y - 18); g.arc(p.x, p.y - 22, 11, 2.7, 0.44); g.closePath(); g.fill(); g.stroke();
    oval(p.x, p.y - 22, 4.5, 4.5, '#c0353b');
    g.font = 'bold 26px Georgia, serif'; g.textAlign = 'left'; g.strokeStyle = '#2a1a14'; g.lineWidth = 5; g.fillStyle = '#ffe9a8';
    g.strokeText('AETHERIA', 14, this.H - 22); g.fillText('AETHERIA', 14, this.H - 22);
  },

  // Free rides from one town to another you have already visited.
  canTravel(id) {
    const here = Aether.debug.map && Aether.maps[Aether.debug.map.id];
    return !!here && (here.safe || here.indoor) && Aether.maps[id].safe && !Aether.maps[id].indoor && !!Aether.progress.data.seen[id] && id !== this.here();
  },

  about(id) {
    const map = Aether.maps[id], data = Aether.progress.data;
    if (!data.seen[id]) return '<b>Unexplored</b><small>Follow the road to find out what is there.</small>';
    const types = [...new Set([...(map.spawns || []), ...(map.night || [])].map(s => s[0]).concat(map.pool || [], map.boss ? [map.boss] : []))];
    const monsters = types.map(type => { const m = Aether.monsterTypes[type]; return data.beast[type] ? `${m.name} (Lv ${m.level})` : '???'; });
    const people = (map.npcs || []).map(([npc]) => Aether.npcs[npc].name);
    const shops = (map.doors || []).map(d => Aether.maps[d.id].short).filter(n => n !== 'House');
    const sides = { N: 'North', S: 'South', E: 'East', W: 'West' };
    const roads = Object.entries(map.exits).filter(([, to]) => !Aether.maps[to].hidden || data.seen[to]).map(([side, to]) => `${sides[side]}: ${data.seen[to] ? Aether.maps[to].name : '???'}`);
    const row = (label, list) => list.length ? `<small><i>${label}</i> ${list.join(', ')}</small>` : '';
    const label = map.safe ? 'Safe settlement' : map.dungeon ? 'Dungeon' : 'Wild area';
    return `<b>${map.name}</b><small class="${map.safe ? 'up' : 'down'}">${label}${id === this.here() ? ' · you are here' : ''}</small>
      ${this.canTravel(id) ? '<button type="button" data-travel>Take the coach here</button>' : ''}
      ${row('Services:', shops)}${row('People:', people)}${row('Monsters:', monsters)}${row('Roads:', roads)}`;
  },

  open(canvas, info) {
    if (!this.selected || !this.known(this.selected)) this.selected = this.here();
    const show = () => { this.draw(canvas); info.innerHTML = this.about(this.selected); };
    info.onclick = e => {
      if (!e.target.closest('[data-travel]') || !this.canTravel(this.selected)) return;
      Aether.menu.toggle(false);
      Aether.debug.go(this.selected);
    };
    canvas.onclick = e => {
      const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * this.W, y = (e.clientY - r.top) / r.height * this.H;
      const d = id => Math.hypot(this.center(id).x - x, this.center(id).y - y);
      const hit = this.ids().filter(id => this.known(id) && d(id) < 45).sort((a, b) => d(a) - d(b))[0];
      if (hit) { this.selected = hit; show(); }
    };
    show();
  }
};

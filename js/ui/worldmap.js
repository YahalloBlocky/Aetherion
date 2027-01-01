// The world map: your painting of Aetheria. Every place has a `pos` on a
// 1000 x 560 sheet (end of art/painted-wild.js). Tap a place to read about it.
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

  // Your painted map. It loads the first time you open this screen.
  picture(done) {
    if (this.image) return this.image;
    Aether.fetchPicture('img/maps/worldmap.webp', image => { this.image = image; done(); });
    return this.image || null;
  },

  draw(canvas) {
    const g = canvas.getContext('2d'), seen = Aether.progress.data.seen;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2f6896'; g.fillRect(0, 0, canvas.width, canvas.height);
    const land = this.picture(() => this.draw(canvas));
    if (land) g.drawImage(land, 0, 0, canvas.width, canvas.height);
    else { g.fillStyle = '#fff'; g.font = `${Math.round(canvas.width / 40)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('Loading map...', canvas.width / 2, 30); }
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
    const sides = { N: 'North', S: 'South', E: 'East', W: 'West', P: 'Gate' };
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

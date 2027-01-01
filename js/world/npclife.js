// Villagers live their own small lives: they pace their posts, patrol, stroll, stop to
// chat, and gather by the lamps at night. They stay near home, so quest givers can
// always be found, and they stop and face you when you come close.
// Each player sees their own villagers; their positions are not shared online.
Aether.npcLife = {
  CHATTER: ['Fine day.', 'Heard the news?', 'Mind the road.', 'Prices again...', 'Ha! No.', 'So I told him...', 'Wolves, they say.', 'Come by later.'],

  role(n, map) {
    if (n.object || n.rune !== undefined || n.painted) return null;
    const title = (n.title || '') + ' ' + (n.name || '');
    if (map.def.indoor) return { kind: 'post', reach: 12, speed: 16 };
    if (/guard|captain|watch|knight|sentry|warden/i.test(title)) return { kind: 'patrol', reach: 56, speed: 26 };
    if (n.shop || n.smith || n.inn || n.bank) return { kind: 'post', reach: 16, speed: 16 };
    const quests = Object.values(Aether.quests).some(q => q.giver === n.id || q.turnIn === n.id);
    return { kind: 'stroll', reach: quests ? 26 : 60, speed: 22 };
  },

  // Towns also have a guard and a few townsfolk going about their day.
  FOLK: [['guard', 'Sena', 'Town Guard', ['All quiet. Keep your blade sheathed inside the walls.']],
    ['folk1', 'Ilo', 'Townsfolk', ['I was on my way somewhere. I forget where.', 'The beds at the inn are worth the coin.']],
    ['folk2', 'Wren', 'Townsfolk', ['Lovely day for standing about.', 'Do not go past the walls after dark without a potion.']],
    ['folk3', 'Bram', 'Townsfolk', ['My cousin saw a boss once. From very far away.']]],

  // Townsfolk in every town get names of their own.
  nameFor(town, kind) {
    const first = ['Ash', 'Brin', 'Cal', 'Dell', 'Eri', 'Fen', 'Gil', 'Hob', 'Ivy', 'Jun', 'Kit', 'Lark', 'Mott', 'Nim', 'Oak', 'Perr', 'Rue', 'Sib', 'Tam', 'Wick'];
    const last = ['a', 'by', 'en', 'et', 'ian', 'ock', 'ley'];
    const n = Object.keys(Aether.maps).indexOf(town) * this.FOLK.length + this.FOLK.findIndex(f => f[0] === kind);
    return first[n % first.length] + last[(n + Math.floor(n / first.length)) % last.length];
  },

  populate(map) {
    if (map.def.indoor || !map.def.safe || map.def.dungeon || map.npcs.filter(n => !n.object && n.rune === undefined).length === 0) return;
    let seed = [...map.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    for (const [kind, name, title, lines] of this.FOLK) {
      const id = 'town_' + map.id + '_' + kind;
      const data = Aether.npcs[id] = Aether.npcs[id] || { name: this.nameFor(map.id, kind), title, lines, town: map.id,
        look: { hair: ['#73432b', '#2a2533', '#cf6430', '#e8c15a'][kind.length % 4], hairStyle: 'short', shirt: kind === 'guard' ? '#2f55a8' : '#3f8a5a', outfit: kind === 'guard' ? 'coat' : 'tunic', skin: '#f1c4a0' } };
      for (let tries = 0; tries < 40; tries++) {
        seed = (seed * 75 + 74) % 65537;
        const from = map.npcs[seed % map.npcs.length] || map.spawn;
        const angle = (seed % 628) / 100, far = 40 + seed % 90;
        const x = from.x + Math.cos(angle) * far, y = from.y + Math.sin(angle) * far;
        if (map.isBlocked(x - 10, y - 10, x + 10, y + 4) || !this.clear(map, map.spawn, map.spawn)) continue;
        if (map.npcs.some(n => Math.hypot(n.x - x, n.y - y) < 36)) continue;
        Aether.talk[id] = Aether.talk[id] || { hello: lines, topics: [] };
        map.npcs.push({ ...data, id, x, y, sheet: Aether.sprites.build({ ...Aether.defaultAppearance, ...data.look, ...Aether.heroArt.villager(id, data) }) });
        break;
      }
    }
  },

  setup(map) {
    map.living = true;
    this.populate(map);
    map.npcs.forEach((n, i) => {
      n.life = this.role(n, map);
      if (!n.life) return;
      this.free(map, n);
      n.home = { x: n.x, y: n.y };
      n.wait = 1 + (i % 4);
      n.facing = 'down';
    });
  },

  // Someone standing inside a wall or stall is moved to the nearest open ground.
  free(map, n) {
    const open = (x, y) => !map.isBlocked(x - 5, y - 6, x + 5, y);
    if (open(n.x, n.y)) return;
    for (let r = 6; r <= 180; r += 6)
      for (let k = 0; k < 16; k++) {
        const x = n.x + Math.cos(k * Math.PI / 8) * r, y = n.y + Math.sin(k * Math.PI / 8) * r;
        if (open(x, y)) { n.x = x; n.y = y; return; }
      }
  },

  // A straight walk with nothing in the way.
  clear(map, a, b) {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 5));
    for (let k = 1; k <= steps; k++) {
      const x = a.x + (b.x - a.x) * k / steps, y = a.y + (b.y - a.y) * k / steps;
      if (map.isBlocked(x - 5, y - 6, x + 5, y)) return false;
    }
    return true;
  },

  // A diagonal walk keeps the current view instead of flickering between two.
  facing(dx, dy, now) {
    const sideways = now === 'left' || now === 'right';
    return Math.abs(dx) * (sideways ? 1.3 : 1 / 1.3) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  },

  // Evening: home is beside the nearest lamp. Morning: back to the usual place.
  dusk(map, dark) {
    map.npcs.forEach((n, i) => {
      if (!n.life) return;
      n.post = n.post || n.home;
      n.home = n.post;
      if (dark && !map.def.indoor && map.lights.length && n.life.kind === 'stroll') {
        const far = l => Math.hypot(l.x - n.post.x, l.y - n.post.y);
        const lamp = map.lights.reduce((a, b) => far(b) < far(a) ? b : a);
        if (far(lamp) > 90) return;
        for (const [dx, dy] of [[((i % 3) - 1) * 14, 24], [16, 18], [-16, 18], [0, 34]]) {
          const spot = { x: lamp.x + dx, y: lamp.y + dy };
          if (this.clear(map, spot, spot)) { n.home = spot; break; }
        }
      }
      n.goal = n.home;
      if (map.dark === undefined) { n.x = n.home.x; n.y = n.home.y; n.goal = null; }
    });
    map.dark = dark;
  },

  choose(map, n) {
    const role = n.life;
    // A chat with a neighbour who is standing still.
    if (role.kind === 'stroll' && Math.random() < 0.3) {
      const friend = map.npcs.find(o => o !== n && o.life && !o.goal && Math.hypot(o.x - n.x, o.y - n.y) < 110 && Math.hypot(o.x - n.home.x, o.y - n.home.y) < role.reach + 40);
      if (friend) {
        const spot = { x: friend.x + (n.x < friend.x ? -18 : 18), y: friend.y };
        if (this.clear(map, n, spot)) { n.goal = spot; n.friend = friend; friend.wait = 8; return; }
      }
    }
    for (let tries = 0; tries < 6; tries++) {
      let spot;
      if (role.kind === 'patrol') {
        n.leg = -(n.leg || -1);
        spot = tries < 2 ? { x: n.home.x + n.leg * role.reach, y: n.home.y } : { x: n.home.x, y: n.home.y + n.leg * role.reach };
      } else {
        const angle = Math.random() * Math.PI * 2, far = role.reach * (0.3 + Math.random() * 0.7);
        spot = { x: n.home.x + Math.cos(angle) * far, y: n.home.y + Math.sin(angle) * far * 0.7 };
      }
      if (this.clear(map, n, spot)) { n.goal = spot; return; }
    }
    n.wait = 2;
  },

  update(map, dt, player) {
    if (!map.living) this.setup(map);
    const dark = map.def.safe && Aether.sky.isNight();
    if (map.dark !== !!dark) this.dusk(map, !!dark);
    for (const n of map.npcs) {
      if (!n.life) continue;
      n.walking = false;
      if (n.sayFor > 0 && (n.sayFor -= dt) <= 0) n.say = '';
      const near = Math.hypot(player.x - n.x, player.y - n.y);
      if (near < 38) { // notice the player and wait
        n.facing = this.facing(player.x - n.x, player.y - n.y);
        n.say = ''; n.wait = Math.max(n.wait, 1.5);
        continue;
      }
      if (n.goal) {
        const dx = n.goal.x - n.x, dy = n.goal.y - n.y, far = Math.hypot(dx, dy);
        const step = Math.min(far, n.life.speed * dt);
        const x = far ? n.x + dx / far * step : n.x, y = far ? n.y + dy / far * step : n.y;
        if (far < 1 || map.isBlocked(x - 4, y - 5, x + 4, y)) {
          n.goal = null;
          n.wait = n.life.kind === 'patrol' ? 1.5 : 2 + Math.random() * 5;
          const f = n.friend;
          if (f) {
            n.facing = this.facing(f.x - n.x, f.y - n.y); f.facing = this.facing(n.x - f.x, n.y - f.y);
            const line = () => this.CHATTER[Math.floor(Math.random() * this.CHATTER.length)];
            n.say = line(); n.sayFor = 3; f.say = line(); f.sayFor = 4.5;
            n.friend = null;
          }
        } else {
          n.x = x; n.y = y; n.walking = true; n.stride = (n.stride || 0) + step; // feet move with the ground covered
          n.facing = this.facing(dx, dy, n.facing);
        }
      } else if ((n.wait -= dt) <= 0) this.choose(map, n);
    }
  }
};

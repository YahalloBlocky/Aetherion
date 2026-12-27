// Things to do besides fighting: fishing, the arena's target trial, library
// reading, villagers' evening routine and jobs that only exist after dark.
(function () {
  const T = 16;
  for (const [id, name, price, desc] of [
    ['minnow', 'Silver Minnow', 6, 'Small, but somebody will buy it.'],
    ['trout', 'River Trout', 18, 'A good day on the water.'],
    ['moonfish', 'Moonfish', 90, 'Glows faintly. Collectors pay well.']]) Aether.items[id] = { id, name, type: 'material', rarity: price > 50 ? 'rare' : 'common', price, desc };

  // ---- night jobs ----
  const night = (id, giver, title, target, n, exp, gold, ask, offer, thanks, level) => {
    Aether.quests[id] = { title, category: 'Side', giver, turnIn: giver, desc: offer + ' (They only come out after dark.)',
      goals: [{ type: 'kill', target, n }], need: { level }, reward: { exp, gold, items: { hi_potion: 2 } } };
    Aether.questTalk[id] = { ask, offer: [offer], yes: 'Wait for nightfall, and keep your back to something.',
      remind: 'They only show themselves at night.', turn: 'The night is quieter now.', thanks };
  };
  night('n_watch', 'bren', 'First Watch', 'shade', 4, 900, 160, 'Anything that needs doing after dark?',
    'Night Shades have been testing the edges of the fields. Thin them out.', 'Four fewer things scratching at doors. Well done.', 12);
  night('n_lights', 'sela', 'Lights in the Trees', 'wisp', 4, 1800, 260, 'What are those lights at night?',
    'Pale Wisps. They lead travellers into the deep wood. Put them out.', 'Nobody followed a light off the path tonight. Thank you.', 18);
  night('n_moon', 'maren', 'Moonmaw', 'werebeast', 3, 5200, 800, 'You look worried about the moon.',
    'Moonmaws walk the Frontier Road when it is dark. Stop three, if you are strong enough.', 'You came back. I had a candle lit, just in case.', 32);

  // ---- library shelves ----
  const SHELVES = [
    ['"The Five kept the wild places gentle. Root held, Stone bore, Tide carried, Flame woke. The fifth remembered."', '"When the fifth was struck from the wall, the other four could no longer recall why they stayed."'],
    ['"A bestiary note: a Hollow Golem will not strike a sleeping child. No one knows who taught it that."', '"Gold-edged strikes may be turned aside. The rest must simply not be where you are."'],
    ['"Fishers say the Moonfish rises only after sunset."', '"Librarians say fishers will say anything."']];
  for (const id in Aether.npcs) if (/_book$/.test(id)) Aether.talk[id].topics.push(
    ['Read me something about the Guardians.', SHELVES[0]], ['Anything useful for a traveller?', SHELVES[1]], ['Any strange stories?', SHELVES[2]]);

  const NIGHT_LINES = ['Out late? Stay near the lamps.', 'The nights have teeth lately. Mind yourself.', 'I was just heading in. What is it?', 'Quiet, is it not? Too quiet for me.'];

  Aether.activities = {
    FISH: { fish: true, name: 'Fish' },
    fishing: null, trial: null,

    greeting(npc, line) {
      const map = Aether.debug.map;
      if (npc.object || !map || map.def.indoor || !Aether.sky.isNight()) return line;
      return NIGHT_LINES[npc.name.length % NIGHT_LINES.length];
    },

    // Extra things some people can do for you.
    choices(npc) {
      if (!/_arena$/.test(npc.id)) return [];
      const best = (Aether.progress.data.flags || {}).arenaBest || 0;
      return [{ label: 'Set up the trial posts (30 seconds' + (best ? ', best ' + best : '') + ').', go: () => { Aether.menu.toggle(false); this.startTrial(); } }];
    },

    canFish(map, player) {
      if (map.def.indoor || map.def.dungeon) return false;
      const tx = Math.floor(player.x / T), ty = Math.floor((player.y - 2) / T);
      for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if ((map.ground[y] || [])[x] === 'water') return true;
      return false;
    },

    fish() {
      const f = this.fishing, J = Aether.journal;
      if (!f) {
        const p = Aether.debug.player;
        this.fishing = { state: 'wait', time: 2 + Math.random() * 4, x: p.x, y: p.y, hp: p.hp };
        return J.toast('You cast your line. Stand still...');
      }
      this.fishing = null;
      if (f.state !== 'bite') return J.toast('You reeled in too early.');
      const r = Math.random(), moon = Aether.sky.isNight() ? 0.12 : 0.02;
      const id = r < moon ? 'moonfish' : r < 0.4 ? 'trout' : 'minnow';
      Aether.progress.add(id, 1); Aether.progress.changed(true);
      Aether.audio.play(id === 'moonfish' ? 'rare' : 'loot');
      J.toast('You caught a ' + Aether.items[id].name + '!');
    },

    startTrial() {
      this.trial = { time: 30, score: 0 };
      Aether.combat.dummies = [0, 1, 2].map(() => this.post({}));
      Aether.journal.toast('Trial started: break as many posts as you can!');
    },
    post(d) {
      const map = Aether.debug.map, p = Aether.debug.player;
      for (let i = 0; i < 40; i++) {
        const x = (2 + Math.random() * (map.def.w - 4 || 14)) * T, y = (4 + Math.random() * (map.pixelHeight / T - 6)) * T;
        if (!map.isBlocked(x - 6, y - 6, x + 6, y) && Math.hypot(x - p.x, y - p.y) > 30) return Object.assign(d, { x, y, hp: 1, hurt: 0, down: 0, counted: false });
      }
      return Object.assign(d, { x: p.x + 30, y: p.y, hp: 1, hurt: 0, down: 0, counted: false });
    },
    endTrial(finished) {
      const t = this.trial; this.trial = null; Aether.combat.dummies = [];
      if (!finished) return;
      const P = Aether.progress, d = P.data;
      d.flags = d.flags || {};
      const best = d.flags.arenaBest || 0;
      let reward = 0;
      if (t.score >= 5 && !(d.nodes.arena > Date.now())) { reward = Math.min(200, t.score * 6); P.add('gold', reward); d.nodes.arena = Date.now() + 300000; }
      d.flags.arenaBest = Math.max(best, t.score);
      P.changed(true);
      Aether.audio.play('quest');
      Aether.journal.toast('Trial over: ' + t.score + ' posts' + (t.score > best ? ', a new best' : '') + (reward ? '. You earned ' + reward + ' gold.' : '.'));
    },

    // Villagers drift to the lamps in the evening and go back in the morning.
    routine(map, dt) {
      if (map.def.indoor || !map.def.safe) return;
      const dark = Aether.sky.isNight();
      if (map.dark !== dark) {
        const first = map.dark === undefined;
        map.dark = dark;
        map.npcs.forEach((n, i) => {
          if (n.object) return;
          n.day = n.day || { x: n.x, y: n.y };
          let goal = n.day;
          if (dark && map.lights.length) {
            const lamp = map.lights.reduce((a, b) => Math.hypot(b.x - n.day.x, b.y - n.day.y) < Math.hypot(a.x - n.day.x, a.y - n.day.y) ? b : a);
            for (const [dx, dy] of [[((i % 3) - 1) * 14, 24], [16, 18], [-16, 18], [0, 34]]) {
              const x = lamp.x + dx, y = lamp.y + dy;
              if (!map.isBlocked(x - 5, y - 5, x + 5, y)) { goal = { x, y }; break; }
            }
          }
          n.goal = goal;
          if (first) { n.x = goal.x; n.y = goal.y; }
        });
      }
      for (const n of map.npcs) {
        n.walking = false;
        if (!n.goal) continue;
        const dx = n.goal.x - n.x, dy = n.goal.y - n.y, far = Math.hypot(dx, dy);
        if (far < 1) continue;
        const step = Math.min(far, 24 * dt), x = n.x + dx / far * step, y = n.y + dy / far * step;
        if (map.isBlocked(x - 4, y - 4, x + 4, y)) { n.x = n.goal.x; n.y = n.goal.y; continue; } // no clean path
        n.x = x; n.y = y; n.walking = true;
        n.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
    },

    update(dt, map, player, button) {
      this.routine(map, dt);
      if (this.map !== map) { this.map = map; this.fishing = null; if (this.trial) this.endTrial(false); }
      const f = this.fishing;
      if (f) {
        if (Math.hypot(player.x - f.x, player.y - f.y) > 3 || player.hp < f.hp || !player.alive) { this.fishing = null; Aether.journal.toast('You pulled your line in.'); }
        else if ((f.time -= dt) <= 0) {
          if (f.state === 'wait') { f.state = 'bite'; f.time = 1.2; Aether.audio.play('coin'); Aether.journal.toast('A bite! Reel it in!'); }
          else { this.fishing = null; Aether.journal.toast('It got away.'); }
        }
        f.hp = player.hp;
      }
      if (button && !button.hidden && button.dataset.fish) {
        const word = !this.fishing ? 'Fish' : this.fishing.state === 'bite' ? 'Reel in!' : 'Waiting...';
        if (button.textContent !== word) button.textContent = word;
      }
      const t = this.trial;
      if (t) {
        for (const d of Aether.combat.dummies) {
          if (d.down > 0 && !d.counted) { d.counted = true; d.down = 0.3; t.score++; }
          else if (d.counted && d.down <= 0) this.post(d);
        }
        if ((t.time -= dt) <= 0) this.endTrial(true);
      }
    }
  };
})();

// Quest progress, the bestiary and discovered places. All of it is part of the save.
Aether.journal = {
  get data() { return Aether.progress.data; },
  state(id) { const q = this.data.quests[id]; return q ? q.s : 'none'; },

  available(id) {
    const q = Aether.quests[id], need = q.need;
    return q.category !== 'Hidden' && this.state(id) === 'none' &&
      (!need.quest || this.state(need.quest) === 'done') && (!need.cls || need.cls === Aether.progress.data.cls) && Aether.progress.level >= (need.level || 1);
  },
  offers(npc) { return Object.keys(Aether.quests).filter(id => Aether.quests[id].giver === npc && this.available(id)); },
  turnIns(npc) { return Object.keys(Aether.quests).filter(id => Aether.quests[id].turnIn === npc && this.state(id) === 'active' && this.ready(id)); },
  // "!" new quest, "?" ready to hand in
  marker(npc) { if (!this.data) return ''; return this.turnIns(npc).length ? '?' : this.offers(npc).length ? '!' : ''; },

  count(id, i) {
    const goal = Aether.quests[id].goals[i];
    if (goal.type === 'bring') return Math.min(goal.n, this.data.bag[goal.item] || 0);
    return Math.min(goal.n, (this.data.quests[id] && this.data.quests[id].c[i]) || 0);
  },
  ready(id) { return Aether.quests[id].goals.every((g, i) => this.count(id, i) >= g.n); },

  accept(id) {
    if (!this.available(id)) return;
    this.data.quests[id] = { s: 'active', c: Aether.quests[id].goals.map(g => g.type === 'visit' && this.data.seen[g.map] ? 1 : 0) };
    Aether.save.mark(true);
  },

  finish(id) {
    if (this.state(id) !== 'active' || !this.ready(id)) return;
    const q = Aether.quests[id], P = Aether.progress;
    for (const g of q.goals) if (g.type === 'bring') for (let i = 0; i < g.n; i++) P.remove(g.item);
    this.data.quests[id].s = 'done';
    P.add('gold', q.reward.gold || 0);
    if (q.reward.skill && P.classSkills().includes(q.reward.skill)) P.data.skills[q.reward.skill] = P.data.skills[q.reward.skill] || 1;
    for (const [item, n] of Object.entries(q.reward.items || {})) P.add(item, n);
    this.toast('Quest complete: ' + q.title);
    Aether.audio.play('quest');
    P.gainExp(q.reward.exp || 0);
    P.changed(true);
  },

  // Something happened: 'kill', 'talk', 'visit' or 'flawless'.
  event(type, value) {
    const hidden = Aether.quests.untouched;
    if (type === 'flawless' && value === 'thorn' && this.state('untouched') === 'none') {
      this.data.quests.untouched = { s: 'active', c: [1] };
      this.toast('Hidden quest found: ' + hidden.title);
      this.finish('untouched');
    }
    for (const [id, state] of Object.entries(this.data.quests)) {
      if (state.s !== 'active') continue;
      Aether.quests[id].goals.forEach((g, i) => {
        if (g.type !== type || (g.target || g.who || g.map) !== value || state.c[i] >= g.n) return;
        state.c[i]++;
        this.toast(Aether.quests[id].title + ': ' + state.c[i] + '/' + g.n);
        Aether.save.mark(false);
      });
    }
  },

  visit(map) {
    if (Aether.maps[map].indoor) return; // rooms are not places to discover
    if (!this.data.seen[map]) {
      this.data.seen[map] = 1;
      this.toast('Discovered ' + Aether.maps[map].name);
      if (Object.keys(this.data.seen).length > 1) Aether.progress.gainExp(25);
      Aether.save.mark(true);
    }
    this.event('visit', map);
  },
  beast(type, field) {
    const b = this.data.beast[type] = this.data.beast[type] || { s: 0, k: 0 };
    b[field]++;
    Aether.save.mark(false);
  },

  toast(text) {
    const el = document.getElementById('toast');
    this.queue = (this.queue || []).concat(text).slice(-3);
    el.textContent = this.queue.join('\n');
    el.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { el.hidden = true; this.queue = []; }, 3500);
  },

  // Which place a villager or monster is found in.
  whereIs(who) {
    const found = Object.values(Aether.maps).find(d => d.keeper === who || (d.npcs || []).some(n => n[0] === who));
    return found ? found.name : '';
  },
  huntingGround(type) {
    const found = Object.values(Aether.maps).find(d => [...(d.spawns || []), ...(d.night || [])].some(s => s[0] === type)) ||
      Object.values(Aether.maps).find(d => d.boss === type || (d.pool || []).includes(type));
    return found ? found.name : '';
  },
  // Where to go next for an active quest.
  place(id) {
    const q = Aether.quests[id];
    if (this.ready(id)) return this.whereIs(q.turnIn);
    const g = q.goals.find((goal, i) => this.count(id, i) < goal.n);
    if (g.map) return Aether.maps[g.map].name;
    if (g.who) return this.whereIs(g.who);
    if (g.target) return this.huntingGround(g.target);
    return '';
  },

  // Short text for the on-screen tracker.
  tracker() {
    const followed = Aether.settings.data.track;
    const id = (followed && this.state(followed) === 'active' && followed) || Object.keys(this.data.quests).find(k => this.data.quests[k].s === 'active' && Aether.quests[k].category === 'Main') ||
      Object.keys(this.data.quests).find(k => this.data.quests[k].s === 'active');
    if (!id) return this.available('arrival') ? '◆ Talk to Elder Maren' : '';
    const q = Aether.quests[id];
    return '◆ ' + q.title + '\n' + (this.ready(id) ? 'Return to ' + (Aether.npcs[q.turnIn] || {}).name
      : q.goals.map((g, i) => ({ kill: 'Defeat', bring: 'Collect', talk: 'Find', visit: 'Reach', solve: 'Open the way in' }[g.type] || '') + ' ' +
        (g.target ? Aether.monsterTypes[g.target].name : g.item ? Aether.items[g.item].name : g.who ? Aether.npcs[g.who].name : Aether.maps[g.map].name) +
        ' ' + this.count(id, i) + '/' + g.n).join('\n'));
  }
};

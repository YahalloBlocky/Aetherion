// Conversations. They appear in a box at the bottom; you answer by picking a line.
// The world keeps running while you talk.
Aether.dialogue = {
  npc: null, choices: [], timer: null, visits: {},

  init() {
    this.el = document.createElement('div');
    this.el.id = 'talk'; this.el.hidden = true;
    this.el.innerHTML = '<canvas id="talk-face" width="96" height="96"></canvas><div id="talk-words"><div id="talk-name"></div><div id="talk-said"></div><div id="talk-line"></div><div id="talk-reward"></div></div><div id="talk-choices"></div>';
    document.body.append(this.el);
    this.el.querySelector('#talk-words').onclick = () => this.finishTyping();
    window.addEventListener('keydown', e => {
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if (!this.el.hidden && n && !e.repeat && this.choices[n[1] - 1]) this.choices[n[1] - 1].go();
    });
  },

  open(npc) {
    if (!this.el) this.init();
    Aether.menu.talking();
    Aether.journal.event('talk', npc.id);
    this.npc = npc; Aether.panel.who = npc;
    this.story = Object.values(Aether.quests).some(q => q.category === 'Main' && (q.giver === npc.id || q.turnIn === npc.id));
    const data = Aether.talk[npc.id];
    const face = this.el.querySelector('#talk-face');
    face.hidden = !!npc.object;
    this.el.classList.toggle('plain', !!npc.object);
    // Drawn straight onto the box: exporting it as a picture is blocked when the game is opened from a folder.
    if (!npc.object) face.getContext('2d').drawImage(Aether.sprites.portrait({ ...Aether.defaultAppearance, outfit: 'tunic', accessory: 'none', ...npc.look }), 0, 0);
    this.el.hidden = false;
    if (npc.object) return this.pages(npc.lines, '', [this.leave('Close')]);
    const count = this.visits[npc.id] = (this.visits[npc.id] || 0) + 1;
    const hello = count === 1 || data.hello.length < 2 ? data.hello[0] : data.hello[1 + (count - 2) % (data.hello.length - 1)];
    this.say(Aether.activities.greeting(npc, hello), '', this.menuChoices());
  },

  close() {
    const scene = Aether.journal.pendingScene;
    if (scene && this.el && !this.el.hidden) { Aether.journal.pendingScene = null; setTimeout(() => Aether.scenes.once(scene), 50); }
    if (!this.el) return;
    this.el.hidden = true; this.choices = [];
    clearInterval(this.timer);
  },

  leave(label = 'Goodbye') { return { label, cls: 'leave', go: () => Aether.menu.toggle(false) }; },

  // Everything you can say to this person right now.
  menuChoices() {
    const npc = this.npc, J = Aether.journal, Q = Aether.questTalk, data = Aether.talk[npc.id], list = [];
    for (const id of J.turnIns(npc.id)) list.push({ label: '? ' + Q[id].turn, cls: 'quest', go: () => this.turnIn(id) });
    for (const id of J.offers(npc.id)) list.push({ label: '! ' + Q[id].ask, cls: 'quest', go: () => this.offer(id) });
    for (const id of Object.keys(Aether.quests))
      if (Aether.quests[id].giver === npc.id && J.state(id) === 'active' && !J.ready(id))
        list.push({ label: 'About "' + Aether.quests[id].title + '"', cls: 'quest', go: () => this.remind(id) });
    for (const [question, answer] of data.topics) list.push({ label: question, go: () => this.pages(answer, question, this.menuChoices()) });
    if (npc.shop) list.push({ label: 'Show me what you sell.', go: () => Aether.menu.show('npc') });
    if (npc.smith) list.push({ label: 'Can you forge something?', go: () => Aether.menu.show('npc') });
    if (npc.bank) list.push({ label: 'I would like to use my vault.', go: () => Aether.menu.show('bank') });
    if (npc.healer) list.push({ label: 'Please tend my wounds. (' + this.fee() + ' gold)', go: () => this.heal() });
    if (npc.inn) list.push({ label: 'I would like to rest here.', go: () => {
      Aether.progress.rest(Aether.multiplayer.map);
      this.say('Rest well. If the worst happens out there, you will wake up here.', 'I would like to rest here.', this.menuChoices());
    } });
    list.push(...Aether.activities.choices(npc), this.leave());
    return list;
  },

  // Temples restore you, and lift the Voidmark for those who cannot beat it yet.
  fee() { return Aether.progress.level * 3 + (Aether.progress.data.mark ? 200 : 0); },
  heal() {
    const P = Aether.progress, cost = this.fee(), said = 'Please tend my wounds.';
    if (P.data.gold < cost) return this.say('The lamps need oil, child. Come back with ' + cost + ' gold.', said, this.menuChoices());
    P.data.gold -= cost;
    P.player.hp = P.player.maxHp; P.player.stamina = P.player.maxStamina; Aether.combat.mp = Aether.combat.MAX_MP;
    const cursed = P.data.mark;
    P.data.mark = false; P.changed(true);
    this.say(cursed ? 'There. The dark mark is gone. Do try not to earn another.' : 'There. Walk in the light of the Five.', said, this.menuChoices());
  },

  offer(id) {
    const q = Aether.quests[id], words = Aether.questTalk[id], r = q.reward;
    const reward = [r.exp && r.exp + ' EXP', r.gold && r.gold + ' gold', r.skill && 'skill: ' + Aether.skills[r.skill].name, ...Object.entries(r.items || {}).map(([k, n]) => Aether.items[k].name + (n > 1 ? ' x' + n : ''))].filter(Boolean).join(', ');
    this.pages(words.offer, words.ask, [
      { label: 'I will do it.', cls: 'quest', go: () => { Aether.journal.accept(id); this.say(words.yes, 'I will do it.', this.menuChoices()); } },
      { label: 'Not right now.', go: () => this.say('No hurry. Ask me when you are ready.', 'Not right now.', this.menuChoices()) }
    ], q.title + ' · Reward: ' + reward);
  },
  remind(id) {
    const q = Aether.quests[id], J = Aether.journal;
    this.say(Aether.questTalk[id].remind, 'About "' + q.title + '"...', this.menuChoices(), q.goals.map((g, i) => J.count(id, i) + '/' + g.n).join(' · '));
  },
  turnIn(id) {
    const words = Aether.questTalk[id];
    if (words.choice && !words.chosen) { // a story decision before the quest closes
      return this.say(words.thanks, words.turn, words.choice.map(c => ({ label: c.label, cls: 'quest', go: () => {
        Aether.journal.finish(id);
        for (const [item, n] of Object.entries(c.items)) Aether.progress.add(item, n);
        Aether.progress.changed(true);
        this.say(c.thanks, c.label, this.menuChoices(), 'Quest complete: ' + Aether.quests[id].title);
        Aether.journal.pendingScene = c.scene;
      } })));
    }
    Aether.journal.finish(id);
    this.say(words.thanks, words.turn, this.menuChoices(), 'Quest complete: ' + Aether.quests[id].title);
  },

  // Several lines in a row, then the choices.
  pages(list, said, after, note = '') {
    const [first, ...rest] = list;
    this.say(first, said, rest.length ? [{ label: 'Go on...', go: () => this.pages(rest, '', after, note) }] : after, rest.length ? '' : note);
  },

  say(line, said, choices, note = '') {
    const name = this.el.querySelector('#talk-name');
    name.textContent = this.npc.name;
    const title = document.createElement('small'); title.textContent = this.npc.title; name.append(title);
    this.el.querySelector('#talk-said').textContent = said ? 'You: ' + said : '';
    this.el.querySelector('#talk-reward').textContent = note;
    // Words appear a few at a time, like someone speaking. Tap to skip.
    const target = this.el.querySelector('#talk-line');
    let shown = 0;
    clearInterval(this.timer);
    this.line = line; target.textContent = '';
    this.timer = setInterval(() => {
      shown += 2; target.textContent = line.slice(0, shown);
      if (shown >= line.length) clearInterval(this.timer);
    }, 24);
    this.choices = choices;
    const box = this.el.querySelector('#talk-choices');
    box.replaceChildren(...choices.map(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = c.label; b.className = c.cls || '';
      b.onclick = c.go;
      return b;
    }));
    box.scrollTop = 0;
  },
  finishTyping() {
    clearInterval(this.timer);
    this.el.querySelector('#talk-line').textContent = this.line || '';
  }
};

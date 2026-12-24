// Chat, party, friends, block and report. Needs an online account.
//   presence/<id>        {n name, l level, m map, h health%, p party}
//   rooms/<map>/chat     nearby chat      global/chat        world chat
//   parties/<pid>        leader, members, chat               invites/<id>/<pid>
//   inbox/<id>           private messages                    friendReq/<id>/<from>, friends/<id>/<other>
//   reports              write only
Aether.social = {
  online: {}, friends: {}, requests: {}, invites: {}, party: null, partyId: null,
  messages: [], bubbles: new Map(), blocked: [], lastSay: 0,
  BAD: /\b(fuck\w*|shit\w*|bitch\w*|asshole|cunt|nigg\w*|fag\w*|retard\w*|putang\s?ina|gago|tanga|bobo)\b/gi,

  get net() { return Aether.multiplayer; },
  ready() { return this.net.active && this.net.connected; },
  ref(path) { return this.net.db.ref(path); },
  clean(text) { return String(text).slice(0, 120).replace(this.BAD, w => '*'.repeat(w.length)); },
  note(text) { this.add({ channel: 'system', n: 'System', t: text }); },

  init() {
    try { this.blocked = JSON.parse(localStorage.getItem('aetherion.blocked')) || []; } catch { this.blocked = []; }
  },

  // Set up everything that does not depend on the map.
  connected() {
    const id = this.net.id;
    this.presence = this.ref('presence/' + id);
    this.presence.onDisconnect().remove();
    this.lastPresence = ''; this.updatePresence();
    if (this.started) return;
    this.started = true;
    const on = (path, handler) => this.ref(path).on('value', s => { handler(s.val() || {}); Aether.panel.refresh(); }, () => {});
    on('presence', v => { this.online = v; });
    on('friends/' + id, v => { this.friends = v; });
    on('friendReq/' + id, v => { this.requests = v; });
    on('invites/' + id, v => {
      for (const pid in v) if (!this.invites[pid]) Aether.journal.toast(v[pid].n + ' invited you to a party. See Menu > Social.');
      this.invites = v;
    });
    this.ref('inbox/' + id).on('child_added', s => {
      const m = s.val();
      this.add({ channel: 'whisper', u: m.f, n: m.n, t: m.t });
      s.ref.remove(); // delivered
    }, () => {});
    this.since = Date.now() - 2000;
    this.ref('global/chat').limitToLast(10).on('child_added', s => this.add({ channel: 'world', ...s.val() }), () => {});
  },

  watchRoom(room) {
    const since = Date.now() - 3000;
    this.net.watch(room.child('chat').limitToLast(10), 'child_added', s => {
      const m = s.val(), me = this.net.player, o = this.net.others.get(m.u);
      if (m.ts < since) return;
      const near = m.u === this.net.id || Math.hypot(m.x - me.x, m.y - me.y) < 220;
      if (near) { this.add({ channel: 'nearby', ...m }); if (!this.blocked.includes(m.u)) this.bubbles.set(m.u, { text: m.t, until: Date.now() + 4500 }); }
    });
    this.updatePresence();
  },

  updatePresence() {
    if (!this.ready() || !this.presence) return;
    const P = Aether.progress, p = this.net.player;
    const value = { n: P.character.name, l: P.level, m: this.net.map, h: Math.round(p.hp / p.maxHp * 10) * 10, p: this.partyId || '' };
    const text = JSON.stringify(value);
    if (text !== this.lastPresence) { this.lastPresence = text; this.presence.set(value).catch(() => {}); }
  },

  async leave() {
    if (!this.ready()) return;
    if (this.partyId) await this.leaveParty();
    await this.presence.remove().catch(() => {});
  },

  add(message) {
    if (message.u && this.blocked.includes(message.u)) return;
    message.t = this.clean(message.t);
    message.at = message.ts || Date.now();
    this.messages.push(message);
    if (this.messages.length > 60) this.messages.shift();
    Aether.chat.update();
  },

  // One message per 1.2 seconds. The database rules check this too.
  async say(channel, text, to) {
    text = this.clean(text).trim();
    if (!text) return '';
    if (!this.ready()) return 'Chat needs an online account.';
    if (Date.now() - this.lastSay < 1200) return 'Slow down a little.';
    this.lastSay = Date.now();
    const id = this.net.id, n = Aether.progress.character.name, ts = firebase.database.ServerValue.TIMESTAMP;
    const update = { ['lastChat/' + id]: ts };
    const key = this.ref('global/chat').push().key;
    if (channel === 'nearby') update[`rooms/${this.net.map}/chat/${key}`] = { u: id, n, t: text, ts, x: Math.round(this.net.player.x), y: Math.round(this.net.player.y) };
    else if (channel === 'world') update['global/chat/' + key] = { u: id, n, t: text, ts };
    else if (channel === 'party') {
      if (!this.partyId) return 'You are not in a party.';
      update[`parties/${this.partyId}/chat/${key}`] = { u: id, n, t: text, ts };
    } else {
      if (!to) return 'Pick a player: tap a name, then Whisper.';
      update[`inbox/${to}/${key}`] = { f: id, n, t: text, ts };
    }
    try { await this.ref().update(update); } catch { return 'Message not sent.'; }
    if (channel === 'whisper') this.add({ channel: 'whisper', n: 'To ' + this.nameOf(to), t: text });
    return '';
  },

  nameOf(id) { return (this.online[id] && this.online[id].n) || this.friends[id] || 'Player'; },

  block(id) {
    this.blocked = this.blocked.includes(id) ? this.blocked.filter(x => x !== id) : [...this.blocked, id];
    this.messages = this.messages.filter(m => !this.blocked.includes(m.u));
    try { localStorage.setItem('aetherion.blocked', JSON.stringify(this.blocked)); } catch { /* lasts until reload */ }
    Aether.chat.update();
  },
  report(id) {
    if (!this.ready()) return;
    const recent = this.messages.filter(m => m.u === id).slice(-5).map(m => m.t).join(' | ').slice(0, 500);
    this.ref('reports').push({ by: this.net.id, about: id, text: recent, ts: firebase.database.ServerValue.TIMESTAMP })
      .then(() => this.note('Report sent.'), () => this.note('Report failed.'));
  },

  // ---- friends ----
  addFriend(id) {
    if (!this.ready() || this.friends[id]) return;
    this.ref(`friendReq/${id}/${this.net.id}`).set({ n: Aether.progress.character.name }).then(() => this.note('Friend request sent.'), () => this.note('Could not send request.'));
  },
  answerFriend(id, yes) {
    const me = this.net.id, name = this.requests[id] && this.requests[id].n;
    if (!name) return;
    const update = { [`friendReq/${me}/${id}`]: null };
    if (yes) { update[`friends/${me}/${id}`] = name; update[`friends/${id}/${me}`] = Aether.progress.character.name; }
    this.ref().update(update).catch(() => this.note('That did not work.'));
  },
  removeFriend(id) { this.ref().update({ [`friends/${this.net.id}/${id}`]: null, [`friends/${id}/${this.net.id}`]: null }).catch(() => {}); },

  // ---- party (up to 5) ----
  watchParty(pid) {
    if (this.partyOff) this.partyOff();
    this.partyId = pid; this.party = null;
    if (!pid) { this.updatePresence(); return; }
    const ref = this.ref('parties/' + pid);
    const handler = s => {
      this.party = s.val();
      if (this.party && !this.party.leader) return;
      // If the leader left, the first remaining member takes over.
      const members = Object.keys((this.party && this.party.members) || {}).sort();
      if (this.party && !members.includes(this.party.leader) && members[0] === this.net.id) ref.child('leader').set(this.net.id).catch(() => {});
      Aether.panel.refresh();
    };
    ref.on('value', handler, () => {});
    const seen = Date.now() - 3000;
    const chat = ref.child('chat').limitToLast(10);
    const onChat = s => { const m = s.val(); if (m.ts > seen) this.add({ channel: 'party', ...m }); };
    chat.on('child_added', onChat, () => {});
    this.memberRef = ref.child('members/' + this.net.id);
    this.memberRef.onDisconnect().remove();
    this.partyOff = () => { ref.off('value', handler); chat.off('child_added', onChat); };
    this.updatePresence();
  },

  async invite(id) {
    if (!this.ready() || id === this.net.id) return;
    const me = this.net.id, name = Aether.progress.character.name;
    try {
      if (!this.partyId) {
        const pid = this.ref('parties').push().key;
        await this.ref('parties/' + pid).update({ leader: me, ['members/' + me]: name });
        this.watchParty(pid);
      }
      if (Object.keys((this.party && this.party.members) || {}).length >= 5) return this.note('The party is full.');
      await this.ref(`invites/${id}/${this.partyId}`).set({ n: name });
      this.note('Invitation sent to ' + this.nameOf(id) + '.');
    } catch { this.note('Could not invite.'); }
  },
  async answerInvite(pid, yes) {
    const me = this.net.id;
    try {
      if (yes) {
        if (this.partyId) await this.leaveParty();
        await this.ref(`parties/${pid}/members/${me}`).set(Aether.progress.character.name);
        this.watchParty(pid);
      }
      await this.ref(`invites/${me}/${pid}`).remove();
    } catch { this.note('That invitation is no longer valid.'); }
  },
  async leaveParty() {
    const pid = this.partyId;
    if (!pid) return;
    this.memberRef.onDisconnect().cancel();
    this.watchParty(null);
    await this.ref(`parties/${pid}/members/${this.net.id}`).remove().catch(() => {});
  },

  members() { return Object.entries((this.party && this.party.members) || {}); },
  partyNearby() { return this.members().some(([id]) => id !== this.net.id && this.net.others.has(id)); }
};

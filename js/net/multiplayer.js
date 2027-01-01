// Players and monsters on the same map, using Firebase Realtime Database.
//   rooms/<map>/players/<id>  name, look, session (written when joining)
//   rooms/<map>/moves/<id>    "x,y,aim,..." only when it changes
//   rooms/<map>/host          which player runs the monsters
//   rooms/<map>/mon           monster states, only while someone else is here
//   rooms/<map>/beat          the host's "still running" signal, so a frozen host can be replaced
//   rooms/<map>/hits          damage other players deal, read by the host
Aether.multiplayer = {
  SEND_EVERY: 200,   // at most 5 updates a second
  DELAY: 280,        // others are drawn this far in the past, so motion is smooth
  map: 'linden',
  others: new Map(),
  status: 'off',
  active: false,
  hostId: null,
  listeners: [],

  // While online, only the named host runs the monsters. If multiplayer is off or
  // broken, you run your own.
  isHost() { return !this.active || this.broken || !this.connected || this.hostId === this.id; },

  join(userId, character, player) {
    this.onStatus = this.onStatus || (() => {});
    if (!userId) return this.setStatus('Guest: playing alone');
    if (!Aether.firebaseConfig.databaseURL) return this.setStatus('Multiplayer service unavailable');
    this.id = userId;
    this.session = Math.random().toString(36).slice(2, 10);
    this.profile = { n: character.name, a: this.packLook(character.appearance), s: this.session };
    this.player = player;
    this.db = firebase.database();
    this.active = true; this.broken = false; this.everConnected = false; this.map = this.map || 'linden';
    this.setStatus('Connecting...');
    this.db.ref('.info/serverTimeOffset').on('value', s => { this.clockOffset = s.val() || 0; });
    if (!this.watching) {
      this.watching = true;
      // A hidden tab stops running, so it must not stay in charge of the monsters.
      document.addEventListener('visibilitychange', () => {
        if (!this.active) return;
        if (document.hidden) this.releaseHost(); else { this.lastBeat = performance.now(); if (!this.hostId) this.claimHost(); }
      });
      window.addEventListener('offline', () => { if (this.active) this.setStatus('Disconnected (no internet)'); });
      window.addEventListener('online', () => { if (this.active && !this.connected) this.setStatus('Reconnecting...'); });
      setInterval(() => this.heartbeat(), 1500);
    }
    // Runs on first connect and again after every reconnect.
    this.db.ref('.info/connected').on('value', snap => {
      this.connected = snap.val() === true;
      if (!this.active) return;
      if (!this.connected) {
        this.others.clear();
        return this.setStatus(navigator.onLine === false ? 'Disconnected (no internet)' : this.everConnected ? 'Reconnecting...' : 'Connecting...');
      }
      this.enterRoom(this.map);
      Aether.social.connected();
    });
    setTimeout(() => { if (this.active && !this.everConnected) this.fail(); }, 12000);
  },

  // Only for the parts multiplayer cannot work without. It keeps trying.
  fail(error) {
    if (error) console.warn(error);
    if (!this.active) return;
    this.broken = true; this.setStatus('Multiplayer service unavailable');
    clearTimeout(this.retry);
    this.retry = setTimeout(() => { if (this.active && this.broken && this.connected) this.enterRoom(this.map); }, 8000);
  },

  // core = false: chat or duels failing must not make movement and monsters look broken.
  watch(ref, event, handler, core = false) {
    ref.on(event, handler, e => core ? this.fail(e) : console.warn('Multiplayer feature unavailable', e));
    this.listeners.push(() => ref.off(event, handler));
  },

  // Leave the current map's room and join another one.
  async goTo(map) {
    if (map === this.map && this.room) return;
    if (!this.active) { this.map = map; return; }
    this.exitRoom();
    this.map = map;
    if (this.connected) this.enterRoom(map);
  },

  exitRoom() {
    for (const off of this.listeners.splice(0)) off();
    this.stopHosting();
    this.others.clear();
    if (!this.room) return;
    for (const ref of [this.mine, this.myMove]) { ref.onDisconnect().cancel(); ref.remove().catch(() => {}); }
    if (this.hostId === this.id) {
      this.room.child('host').onDisconnect().cancel(); this.room.child('mon').onDisconnect().cancel();
      this.room.child('beat').remove().catch(() => {});
      this.room.child('mon').remove().catch(() => {}); this.room.child('host').remove().catch(() => {});
    }
    this.room = null; this.hostId = null;
  },

  async enterRoom(map) {
    for (const off of this.listeners.splice(0)) off();
    this.stopHosting();
    this.others.clear(); this.pendingMoves = new Map(); this.lastSent = ''; this.lastMon = ''; this.hostId = null;
    this.lastBeat = performance.now(); this.roster = null;
    const room = this.room = this.db.ref('rooms/' + map);
    this.mine = room.child('players/' + this.id);
    this.myMove = room.child('moves/' + this.id);
    try {
      const cleanUp = Promise.all([this.mine.onDisconnect().remove(), this.myMove.onDisconnect().remove()]);
      await this.mine.set(this.profile);
      if (this.room !== room) return;
      this.send(true);
      await cleanUp;
    } catch (error) { return this.fail(error); }
    if (this.room !== room) return;
    this.everConnected = true;
    this.broken = false;
    this.setStatus('Connected');

    // If this account opens somewhere else, the newest one wins.
    this.watch(this.mine, 'value', snap => {
      const value = snap.val();
      // A late "disconnect" from an old connection can remove us while we are still here.
      if (!value && this.connected && this.active && this.room === room) { this.mine.onDisconnect().remove(); this.mine.set(this.profile).catch(e => console.warn(e)); this.lastSent = ''; return; }
      if (value && value.s !== this.session) {
        this.active = false;
        Aether.save.blocked = true;
        for (const off of this.listeners.splice(0)) off();
        this.mine.onDisconnect().cancel(); this.myMove.onDisconnect().cancel();
        this.others.clear();
        this.setStatus('Opened elsewhere. Reload to play here.');
      }
    });
    const players = room.child('players'), moves = room.child('moves');
    this.watch(players, 'child_added', s => this.addOther(s.key, s.val()), true);
    this.watch(players, 'child_changed', s => this.addOther(s.key, s.val()), true);
    this.watch(players, 'child_removed', s => { this.others.delete(s.key); this.refresh(); }, true);
    const move = s => this.receive(s.key, s.val());
    this.watch(moves, 'child_added', move, true);
    this.watch(moves, 'child_changed', move, true);

    // Monsters: the first player in becomes host. If the host leaves or freezes, someone takes over.
    this.watch(room.child('host'), 'value', snap => {
      const value = snap.val();
      this.hostId = value; this.lastBeat = performance.now();
      if (value === this.id && !document.hidden) this.startHosting(room);
      else this.stopHosting();
      if (value === this.id && document.hidden) this.releaseHost();
      else if (!value) this.claimHost();
    });
    this.watch(room.child('beat'), 'value', () => { this.lastBeat = performance.now(); });
    this.watch(room.child('mon'), 'value', s => { if (!this.isHost() && s.val()) { this.lastBeat = performance.now(); Aether.monsters.unpack(s.val()); } });
    Aether.social.watchRoom(room);
    Aether.pvp.listen(room);
  },

  // Every 1.5 seconds: the host says it is alive; others replace a host that went quiet.
  heartbeat() {
    if (!this.active || !this.connected || !this.room || document.hidden) return;
    if (this.hostId === this.id) {
      if (this.others.size) this.room.child('beat').set(firebase.database.ServerValue.TIMESTAMP).catch(() => {});
      return;
    }
    const gone = this.hostId && !this.others.has(this.hostId), quiet = performance.now() - this.lastBeat > 6000;
    if (!this.hostId || ((gone || quiet) && performance.now() - this.lastBeat > 3000)) this.claimHost(this.hostId);
  },

  // applyLocally = false: we only act as host once the database has agreed.
  claimHost(replacing) {
    if (!this.room || document.hidden) return;
    this.room.child('host').transaction(current => !current || current === replacing ? this.id : undefined, () => {}, false).catch(() => {});
  },

  startHosting(room) {
    if (this.hitsRef) return;
    room.child('host').onDisconnect().remove();
    room.child('mon').onDisconnect().remove();
    this.lastMon = '';
    this.hitsRef = room.child('hits');
    this.seenHits = this.seenHits || new Set();
    this.hitsRef.on('child_added', s => {
      if (this.seenHits.has(s.key)) return; // never count one hit twice
      this.seenHits.add(s.key);
      if (this.seenHits.size > 500) this.seenHits.delete(this.seenHits.values().next().value);
      const hit = s.val(), m = Aether.monsters.list[hit.i];
      // Old hits left behind by an earlier visit are thrown away.
      const age = hit.t ? Date.now() + (this.clockOffset || 0) - hit.t : 0;
      if (m && hit.d > 0 && hit.d < 2000 && age < 8000) Aether.monsters.apply(m, hit.d);
      s.ref.remove().catch(() => {});
    }, e => { console.warn(e); this.stopHosting(); this.hostId = null; }); // someone else is host after all
  },

  stopHosting() {
    if (this.hitsRef) this.hitsRef.off('child_added');
    this.hitsRef = null;
  },

  releaseHost() {
    if (!this.room || this.hostId !== this.id) return;
    this.stopHosting();
    this.room.child('host').onDisconnect().cancel();
    this.room.child('mon').onDisconnect().cancel();
    this.hostId = null;
    this.room.child('host').remove().catch(() => {});
  },

  // The rules only accept damage below 2000, so a huge hit is capped, not lost.
  sendHit(i, d) {
    if (this.room) this.room.child('hits').push({ i, d: Math.min(1999, d), by: this.id, t: firebase.database.ServerValue.TIMESTAMP }).catch(e => console.warn(e));
  },

  // The database rules allow 500 characters. Leave out defaults, then boot and leg gear if needed.
  packLook(look) {
    const small = {};
    for (const [key, value] of Object.entries(look))
      if (!Aether.lookOptions[key] || value !== Aether.defaultAppearance[key]) small[key] = value;
    for (const key of ['gf', 'gl', 'gh', 'gc']) if (JSON.stringify(small).length > 500) delete small[key];
    return JSON.stringify(small);
  },

  updateLook(look) {
    if (!this.active) return;
    const a = this.packLook(look);
    if (a === this.profile.a) return;
    this.profile.a = a;
    if (this.mine) this.mine.set(this.profile).catch(() => {});
  },

  async leave() {
    if (!this.active) return;
    this.active = false; clearTimeout(this.retry);
    await Aether.social.leave();
    this.exitRoom();
  },

  setStatus(text) { this.status = text; this.refresh(); },
  refresh() { if (this.onStatus) this.onStatus(this.status, this.others.size); },

  addOther(id, data) {
    if (id === this.id || !data) return;
    let look = {};
    try { look = JSON.parse(data.a); } catch { /* use the default look */ }
    const old = this.others.get(id);
    const clean = Aether.characters.cleanLook(look);
    const other = new Aether.Player(0, 0, clean);
    other.setLook(clean);
    other.id = id;
    other.name = String(data.n).slice(0, 16);
    other.snapshots = old ? old.snapshots : [];
    other.ready = false;
    this.others.set(id, other);
    if (this.pendingMoves.has(id)) this.receive(id, this.pendingMoves.get(id));
    this.refresh();
  },

  receive(id, text) {
    if (id === this.id) return;
    this.pendingMoves.set(id, text);
    const other = this.others.get(id);
    if (!other) return;
    const parts = String(text).split(',');
    const [x, y, aim, jumps, dodges, casts, , castAim, tx, ty, alive] = parts.map(Number);
    if (![x, y, aim, jumps, dodges, casts, castAim, tx, ty].every(Number.isFinite)) return;
    const now = performance.now(), list = other.snapshots, last = list[list.length - 1];
    if (last && now - last.time > 400) list.push({ ...last, time: now - this.SEND_EVERY });
    list.push({ time: now, x, y, aim: aim * Math.PI / 180, jumps, dodges, alive: alive !== 0,
      casts, kind: parts[6], castAim: castAim * Math.PI / 180, tx, ty });
    if (list.length > 12) list.shift();
  },

  // Called every frame: send what changed.
  send(now) {
    if (!this.active || !this.connected || !this.mine) return;
    const p = this.player, time = performance.now();
    const c = Aether.combat.last;
    if (now || time - this.lastTime >= this.SEND_EVERY || !this.lastTime) {
      const degrees = Math.round(p.aim * 180 / Math.PI / 5) * 5;
      const text = [Math.round(p.x), Math.round(p.y), degrees, p.jumps, p.dodges, c.n, c.kind, c.deg, c.x, c.y, p.alive ? 1 : 0].join(',');
      if (text !== this.lastSent) {
        this.lastSent = text; this.lastTime = time;
        // One refused update is not an outage. Try again with the next one.
        this.myMove.set(text).catch(e => { console.warn(e); this.lastSent = ''; });
      }
    }
    if (this.hostId === this.id && this.others.size && time - (this.monTime || 0) >= this.SEND_EVERY) {
      const mon = Aether.monsters.pack();
      if (mon && mon !== this.lastMon) { this.lastMon = mon; this.monTime = time; this.room.child('mon').set(mon).catch(() => {}); }
    }
  },

  // Called every frame: move the other players between the positions received.
  update(dt) {
    const C = Aether.config, when = performance.now() - this.DELAY;
    for (const o of this.others.values()) {
      const list = o.snapshots;
      if (!list.length) continue;
      while (list.length > 1 && list[1].time <= when) list.shift();
      const a = list[0], b = list[1] || a;
      const t = b === a ? 0 : Math.max(0, Math.min(1, (when - a.time) / (b.time - a.time)));
      const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const moved = o.ready ? Math.hypot(x - o.x, y - o.y) : 0;
      o.walkDistance = moved > 0.05 && moved < 40 ? o.walkDistance + moved : 0;
      o.remoteRun = dt > 0 && moved / dt > C.RUN_SPEED * 0.72;
      o.hurtT = Math.max(0, (o.hurtT || 0) - dt);
      o.x = x; o.y = y; o.aim = a.aim; o.alive = a.alive;
      const cos = Math.cos(o.aim), sin = Math.sin(o.aim);
      o.facing = Math.abs(cos) > Math.abs(sin) ? (cos > 0 ? 'right' : 'left') : (sin > 0 ? 'down' : 'up');
      if (o.ready && a.jumps > o.seenJumps) o.jumpTime = 0.0001;
      if (o.ready && a.dodges > o.seenDodges) o.dodgeLeft = C.DODGE_TIME;
      if (o.ready && a.casts > o.seenCasts && /^[a-z]+\*?$/.test(a.kind)) { o.act(a.kind, a.castAim); Aether.combat.spawn(a.kind, o.x, o.y, a.castAim, a.tx, a.ty, false, o); }
      o.animate(dt);
      o.seenCasts = a.casts; o.seenJumps = a.jumps; o.seenDodges = a.dodges; o.ready = true;
      if (o.jumpTime) {
        o.jumpTime += dt;
        const k = o.jumpTime / C.JUMP_TIME;
        o.z = k < 1 ? 4 * C.JUMP_HEIGHT * k * (1 - k) : (o.jumpTime = 0);
      }
      if (o.dodgeLeft > 0) { o.dodgeLeft -= dt; o.trail.push({ x: o.x, y: o.y, life: 0.15 }); }
      for (const ghost of o.trail) ghost.life -= dt;
      o.trail = o.trail.filter(g => g.life > 0);
    }
  }
};

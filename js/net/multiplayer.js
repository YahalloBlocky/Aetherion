// Shows other players, using Firebase Realtime Database.
//
//   rooms/<map>/players/<id>  name, look and session. Written once on joining.
//   rooms/<map>/moves/<id>    "x,y,aim,jumps,dodges". Sent only when it changes.
//
// Keeping the two apart means the big part is downloaded once, and the part that
// changes often stays tiny. That matters on the 10 GB a month free plan.
Aether.multiplayer = {
  SEND_EVERY: 200,   // milliseconds: at most 5 updates a second
  DELAY: 280,        // others are drawn this far in the past, so motion is smooth
  map: 'linden',
  others: new Map(),
  status: 'off',
  active: false,

  join(userId, character, player) {
    this.onStatus = this.onStatus || (() => {});
    if (!userId) return this.setStatus('Guest: playing alone');
    if (!Aether.firebaseConfig.databaseURL) return this.setStatus('Multiplayer not set up');
    this.id = userId;
    this.session = Math.random().toString(36).slice(2, 10);
    this.profile = { n: character.name, a: JSON.stringify(character.appearance), s: this.session };
    this.player = player;
    this.lastSent = ''; this.lastTime = 0;

    const db = firebase.database(), room = db.ref('rooms/' + this.map);
    this.mine = room.child('players/' + userId);
    this.myMove = room.child('moves/' + userId);
    this.active = true;
    this.setStatus('Connecting...');
    const fail = () => this.setStatus('Multiplayer unavailable');

    // Runs on first connect and again after every reconnect.
    db.ref('.info/connected').on('value', async snap => {
      this.connected = snap.val() === true;
      if (!this.active) return;
      if (!this.connected) return this.setStatus(this.everConnected ? 'Reconnecting...' : 'Connecting...');
      try {
        // First tell the server to remove us if the connection drops, then appear.
        // (The server handles these in order, so we only wait for them at the end.)
        const cleanUp = Promise.all([this.mine.onDisconnect().remove(), this.myMove.onDisconnect().remove()]);
        this.lastSent = '';
        await this.mine.set(this.profile);
        this.send(true);
        await cleanUp;
        this.everConnected = true;
        this.setStatus('Online');
      } catch (error) { console.warn(error); fail(); }
    });
    setTimeout(() => { if (this.active && !this.connected) fail(); }, 12000);

    // If this account opens in another tab or device, the newest one wins.
    this.mine.on('value', snap => {
      const value = snap.val();
      if (!this.active) return;
      if (value && value.s !== this.session) {
        this.active = false;
        Aether.save.blocked = true; // the other window owns the save now
        this.mine.onDisconnect().cancel();
        this.myMove.onDisconnect().cancel();
        this.others.clear();
        this.setStatus('Opened elsewhere. Reload to play here.');
      }
    });

    const players = room.child('players'), moves = room.child('moves');
    players.on('child_added', s => this.addOther(s.key, s.val()), fail);
    players.on('child_changed', s => this.addOther(s.key, s.val()));
    players.on('child_removed', s => { this.others.delete(s.key); this.refresh(); });
    this.pendingMoves = new Map();
    const move = s => this.receive(s.key, s.val());
    moves.on('child_added', move, fail);
    moves.on('child_changed', move);
  },

  updateLook(look) {
    if (!this.active) return;
    const a = JSON.stringify(look);
    if (a === this.profile.a) return;
    this.profile.a = a;
    this.mine.set(this.profile).catch(() => {});
  },

  async leave() {
    if (!this.active) return;
    this.active = false;
    try { await Promise.all([this.mine.remove(), this.myMove.remove()]); } catch { /* server cleans up */ }
  },

  setStatus(text) { this.status = text; this.refresh(); },
  refresh() { if (this.onStatus) this.onStatus(this.status, this.others.size); },

  addOther(id, data) {
    if (!this.active || id === this.id || !data) return;
    let look = {};
    try { look = JSON.parse(data.a); } catch { /* use the default look */ }
    const old = this.others.get(id);
    const other = new Aether.Player(0, 0, Aether.characters.cleanLook(look));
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
    const [x, y, aim, jumps, dodges, casts, , castAim, tx, ty] = parts.map(Number);
    if (![x, y, aim, jumps, dodges, casts, castAim, tx, ty].every(Number.isFinite)) return;
    const now = performance.now(), list = other.snapshots, last = list[list.length - 1];
    // After standing still, don't slide slowly from the old spot: hold it until just before now.
    if (last && now - last.time > 400) list.push({ ...last, time: now - this.SEND_EVERY });
    list.push({ time: now, x, y, aim: aim * Math.PI / 180, jumps, dodges,
      casts, kind: parts[6], castAim: castAim * Math.PI / 180, tx, ty });
    if (list.length > 12) list.shift();
  },

  // Called every frame: send our own movement if it changed.
  send(now) {
    if (!this.active || !this.connected) return;
    const p = this.player, time = performance.now();
    const degrees = Math.round(p.aim * 180 / Math.PI / 5) * 5;
    const c = Aether.combat.last;
    const text = [Math.round(p.x), Math.round(p.y), degrees, p.jumps, p.dodges, c.n, c.kind, c.deg, c.x, c.y].join(',');
    if (text === this.lastSent || (!now && time - this.lastTime < this.SEND_EVERY)) return;
    this.lastSent = text; this.lastTime = time;
    this.myMove.set(text).catch(() => this.setStatus('Multiplayer unavailable'));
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
      o.x = x; o.y = y; o.aim = a.aim;
      const cos = Math.cos(o.aim), sin = Math.sin(o.aim);
      o.facing = Math.abs(cos) > Math.abs(sin) ? (cos > 0 ? 'right' : 'left') : (sin > 0 ? 'down' : 'up');

      // A higher counter means they jumped or dodged: replay it here.
      if (o.ready && a.jumps > o.seenJumps) o.jumpTime = 0.0001;
      if (o.ready && a.dodges > o.seenDodges) o.dodgeLeft = C.DODGE_TIME;
      if (o.ready && a.casts > o.seenCasts) Aether.combat.spawn(a.kind, o.x, o.y, a.castAim, a.tx, a.ty, false);
      o.seenCasts = a.casts;
      o.seenJumps = a.jumps; o.seenDodges = a.dodges; o.ready = true;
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

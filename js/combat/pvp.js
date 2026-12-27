// Player versus player. Only in wild areas; settlements, buildings and dungeons are safe.
// The attacker reports a hit; the person hit applies it, so their own dodge, parry,
// block and armor always count. database.rules.json enforces the same area list.
Aether.pvp = {
  PROTECT: 3000, // no fighting for a moment after arriving
  since: 0,

  area(id) {
    const m = Aether.maps[id];
    return !!m && !m.safe && !m.indoor && !m.dungeon;
  },
  here() { const net = Aether.multiplayer; return net.active && !net.broken && this.area(net.map); },
  friend(id) { return Aether.social.members().some(([other]) => other === id); },

  // Players your attacks can touch right now.
  targets() {
    if (!this.here() || performance.now() - this.since < this.PROTECT) return [];
    return [...Aether.multiplayer.others.values()].filter(o => o.ready && o.alive && !this.friend(o.id))
      .map(o => ({ x: o.x, y: o.y, r: 6, pvp: o.id, down: 0, key: o }));
  },

  // Player hits are half strength, so fights last long enough to be played.
  send(target, raw, magic) {
    const net = Aether.multiplayer;
    if (!net.room) return;
    net.room.child('pvp/' + target).push({ d: Math.max(1, Math.min(1999, Math.round(raw * 0.5))), m: !!magic, by: net.id, t: firebase.database.ServerValue.TIMESTAMP })
      .catch(e => console.warn('PvP needs the new database rules', e));
  },

  // Listen for hits on me. A failure here must not break the rest of multiplayer.
  listen(room) {
    const net = Aether.multiplayer;
    this.since = performance.now();
    if (!this.area(net.map)) return;
    const ref = room.child('pvp/' + net.id);
    ref.on('child_added', s => {
      this.receive(s.val());
      s.ref.remove().catch(() => {});
    }, e => console.warn(e));
    net.listeners.push(() => ref.off('child_added'));
  },

  receive(hit) {
    const net = Aether.multiplayer, p = net.player, combat = Aether.combat;
    if (!hit || !this.here() || !p.alive || !(hit.d > 0) || this.friend(hit.by) || !net.others.has(hit.by)) return;
    const age = hit.t ? Date.now() + (net.clockOffset || 0) - hit.t : 0;
    if (age > 3000 || performance.now() - this.since < this.PROTECT) return;
    if (p.dodgeLeft > 0) return combat.reward(p, 'Perfect dodge!');
    if (combat.parry > 0 && !hit.m) return combat.parried(p);
    // No single player hit takes more than a third of your health.
    const stats = Aether.progress.current, limit = p.maxHp * 0.35;
    combat.hurtPlayer(p, Math.min(hit.d, limit * (37 + (hit.m ? stats.mdef : stats.def)) / 40), hit.m);
    if (!p.alive) Aether.journal.toast(net.others.get(hit.by).name + ' defeated you.');
  }
};

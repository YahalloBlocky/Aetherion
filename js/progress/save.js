// One save per account: Firestore characters/{userId}, overwritten each time.
// Guests save in this browser only.
Aether.save = {
  dirty: false, busy: false, blocked: false, timer: null,

  init() {
    setInterval(() => { if (this.dirty) this.now(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.dirty) this.now(); });
    window.addEventListener('pagehide', () => { if (this.dirty) this.now(); });
  },

  // important = save within a few seconds instead of waiting for the minute timer.
  mark(important) {
    this.dirty = true;
    if (important && !this.timer) this.timer = setTimeout(() => this.now(), 4000);
  },

  snapshot() {
    const P = Aether.progress, c = P.character;
    P.data.hp = Math.ceil(P.player.hp); P.data.mp = Math.floor(Aether.combat.mp);
    return { name: c.name, appearance: c.savedAppearance || c.appearance, level: P.level, save: JSON.parse(JSON.stringify(P.data)) };
  },

  // Returns a message. It only says "saved" after the database has confirmed.
  async now() {
    clearTimeout(this.timer); this.timer = null;
    if (!Aether.progress.character || this.blocked) return 'Save failed: the game is open somewhere else.';
    if (this.busy) { this.mark(true); return 'A save is already running. Try again in a moment.'; }
    this.busy = true; this.dirty = false;
    const record = this.snapshot(), userId = Aether.screens.userId;
    try {
      if (!userId) {
        if (!Aether.characters.saveGuest(record)) throw new Error('This browser is blocking storage.');
      } else {
        const write = Aether.firebase.db.collection('characters').doc(userId).set(record);
        const late = new Promise((_, no) => setTimeout(() => no(new Error('No reply from the server yet.')), 10000));
        await Promise.race([write, late]);
      }
      return 'Game saved successfully!';
    } catch (error) {
      this.dirty = true;
      const code = error.code || 'no-reply';
      if (code !== 'permission-denied') this.mark(true); // a weak connection: try again shortly
      console.warn('Save failed', error);
      return 'Save failed. ' + Aether.accounts.explain(error) + ' (' + code + ')';
    } finally { this.busy = false; }
  }
};

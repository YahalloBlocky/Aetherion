// One character per account. Online: Firestore document characters/{userId}.
// Guest mode: this browser's storage only.
Aether.characters = {
  NAME_PATTERN: /^[A-Za-z0-9][A-Za-z0-9 _-]{1,14}[A-Za-z0-9]$/,
  GUEST_KEY: 'aetherion.guest',

  // Keeps only known values, so broken or edited data cannot crash the game.
  cleanLook(look = {}) {
    look = Aether.modernLook(look || {});
    const clean = {};
    for (const [key, choices] of Object.entries(Aether.lookOptions))
      clean[key] = choices.some(c => c.value === look[key]) ? look[key] : choices[0].value;
    for (const key of ['gw', 'gh', 'gc', 'gl', 'gf']) // visible equipment sent by other players
      if (Aether.items && Object.prototype.hasOwnProperty.call(Aether.items, look[key])) clean[key] = look[key];
    if (Aether.classes && Object.prototype.hasOwnProperty.call(Aether.classes, look.cls)) clean.cls = look.cls;
    return clean;
  },

  checkName(name) {
    return this.NAME_PATTERN.test(name) ? '' : 'Name: 3 to 16 letters, numbers, spaces, - or _.';
  },

  // Returns the character, or null if this account has none. Errors are thrown,
  // never treated as "no character", so a bad connection cannot replace a save.
  async load(userId) {
    const doc = await Aether.firebase.db.collection('characters').doc(userId).get({ source: 'server' });
    return doc.exists ? doc.data() : null;
  },

  async create(userId, name, appearance) {
    const ref = Aether.firebase.db.collection('characters').doc(userId);
    const character = { name, appearance, level: 1 };  // progress is added by the first save
    // A transaction only succeeds when the server confirms it.
    return Aether.firebase.db.runTransaction(async t => {
      const existing = await t.get(ref);
      if (existing.exists) return existing.data();
      t.set(ref, character);
      return character;
    });
  },

  // userId null = the guest character in this browser.
  async remove(userId) {
    if (!userId) { localStorage.removeItem(this.GUEST_KEY); return; }
    const gone = Aether.firebase.db.collection('characters').doc(userId).delete();
    const late = new Promise((_, no) => setTimeout(() => no(new Error('No reply from the server yet.')), 10000));
    await Promise.race([gone, late]);
  },

  loadGuest() {
    try { return JSON.parse(localStorage.getItem(this.GUEST_KEY)); } catch { return null; }
  },
  saveGuest(character) {
    try { localStorage.setItem(this.GUEST_KEY, JSON.stringify(character)); return true; } catch { return false; }
  }
};

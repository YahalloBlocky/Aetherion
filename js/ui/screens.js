// The screens before the game: log in / register, then character creation.
Aether.screens = {
  $: id => document.getElementById(id),
  userId: null,   // null = guest

  init(onEnter) {
    this.onEnter = onEnter;
    this.$('auth-form').onsubmit = e => { e.preventDefault(); this.submitAuth('login'); };
    this.$('register-btn').onclick = () => this.submitAuth('register');
    this.$('pass-toggle').onclick = () => {
      const field = this.$('password'), show = field.type === 'password';
      field.type = show ? 'text' : 'password';
      this.$('pass-toggle').textContent = show ? 'Hide' : 'Show';
      this.$('pass-toggle').setAttribute('aria-pressed', show);
    };
    this.$('forgot-btn').onclick = () => this.forgot();
    this.$('guest-btn').onclick = () => this.playGuest();
    this.$('create-form').onsubmit = e => { e.preventDefault(); this.submitCharacter(); };
    this.$('random-btn').onclick = () => this.randomise();
    this.$('turn-btn').onclick = () => {
      const order = ['down', 'left', 'up', 'right'];
      this.previewDir = order[(order.indexOf(this.previewDir) + 1) % 4];
      this.drawPreview();
    };
    this.$('back-btn').onclick = () => this.logout();
    this.$('retry-btn').onclick = () => location.reload();
    this.buildOptions();
    this.start();
  },

  show(name) {
    for (const s of ['loading', 'auth', 'class', 'create']) this.$('screen-' + s).hidden = s !== name;
    document.body.classList.toggle('in-game', name === null);
  },

  status(message) { this.$('loading-text').textContent = message; this.$('retry-btn').hidden = true; this.show('loading'); },
  fail(message) { this.status(message); this.$('retry-btn').hidden = false; },

  async start() {
    if (!Aether.firebase.isConfigured()) {
      this.$('online-fields').hidden = true;
      this.$('setup-note').hidden = false;
      this.show('auth');
      return;
    }
    this.$('guest-btn').hidden = true;
    this.status('Connecting...');
    try { await Aether.firebase.init(); }
    catch (error) { this.fail(error.message); return; }
    let request = 0; // ignore a slow load if the login changed meanwhile
    Aether.accounts.onChange(async user => {
      const mine = ++request;
      this.userId = user ? user.uid : null;
      if (!user) { this.busy(false); this.show('auth'); return; }
      this.status('Loading your character...');
      try {
        const character = await Aether.characters.load(user.uid);
        if (mine !== request) return;
        if (character) this.enter(character); else this.openCreator();
      } catch (error) {
        if (mine === request) this.fail(Aether.accounts.explain(error));
      }
    });
  },

  busy(on) { for (const b of document.querySelectorAll('.screen button')) b.disabled = on; },
  message(id, text) { this.$(id).textContent = text; },

  async submitAuth(kind) {
    if (!Aether.firebase.auth) return;
    const email = this.$('email').value.trim(), password = this.$('password').value;
    if (!email || !password) { this.message('auth-msg', 'Enter your email and password.'); return; }
    this.busy(true); this.message('auth-msg', 'Please wait...');
    try {
      await Aether.accounts[kind](email, password);
      this.$('password').value = ''; this.message('auth-msg', '');
    } catch (error) { this.message('auth-msg', Aether.accounts.explain(error)); }
    this.busy(false);
  },

  async forgot() {
    const email = this.$('email').value.trim();
    if (!email) { this.message('auth-msg', 'Type your email first.'); return; }
    try {
      await Aether.accounts.resetPassword(email);
      this.message('auth-msg', 'If that account exists, a reset email is on its way.');
    } catch (error) { this.message('auth-msg', Aether.accounts.explain(error)); }
  },

  playGuest() {
    const saved = Aether.characters.loadGuest();
    if (saved && saved.name) this.enter(saved); else this.openCreator();
  },

  // New character: pick a class, then design how you look.
  openCreator() {
    this.busy(false);
    Aether.classPicker.open(id => this.design(id));
  },

  design(id) {
    this.cls = id;
    this.look = { ...Aether.defaultAppearance, ...Aether.classes[id].look };
    this.previewDir = 'down';
    this.busy(false);
    this.message('create-msg', '');
    this.refreshOptions();
    this.show('create');
  },

  // Each option row is "< Label: Choice >", which fits small screens.
  buildOptions() {
    const titles = { body: 'Body', skin: 'Skin', hairStyle: 'Hairstyle', hair: 'Hair color', eyes: 'Eyes',
      outfit: 'Clothing', shirt: 'Top color', pants: 'Pants color', accessory: 'Accessory', trim: 'Accessory color' };
    this.rows = {};
    for (const [key, choices] of Object.entries(Aether.lookOptions)) {
      const row = document.createElement('div');
      row.className = 'option';
      row.innerHTML = `<span>${titles[key]}</span><button type="button">&lt;</button><output><i></i><b></b></output><button type="button">&gt;</button>`;
      const [prev, next] = row.querySelectorAll('button');
      const change = by => {
        const i = choices.findIndex(c => c.value === this.look[key]);
        this.look[key] = choices[(i + by + choices.length) % choices.length].value;
        this.refreshOptions();
      };
      prev.onclick = () => change(-1); next.onclick = () => change(1);
      prev.setAttribute('aria-label', 'Previous ' + titles[key]);
      next.setAttribute('aria-label', 'Next ' + titles[key]);
      this.$('options').appendChild(row);
      this.rows[key] = row;
    }
  },

  refreshOptions() {
    for (const [key, choices] of Object.entries(Aether.lookOptions)) {
      const choice = choices.find(c => c.value === this.look[key]);
      this.rows[key].querySelector('b').textContent = choice.label;
      const swatch = this.rows[key].querySelector('i');
      swatch.hidden = choice.value[0] !== '#';
      swatch.style.background = choice.value;
    }
    this.drawPreview();
  },

  drawPreview() {
    const g = this.$('preview').getContext('2d');
    g.clearRect(0, 0, 160, 208);
    g.drawImage(Aether.sprites.frame(this.look, this.previewDir), 0, 0);
  },

  randomise() {
    for (const [key, choices] of Object.entries(Aether.lookOptions))
      this.look[key] = choices[Math.floor(Math.random() * choices.length)].value;
    this.refreshOptions();
  },

  async submitCharacter() {
    const name = this.$('char-name').value.trim();
    const problem = Aether.characters.checkName(name);
    if (problem) { this.message('create-msg', problem); return; }
    let character = { name, appearance: { ...this.look }, level: 1, cls: this.cls };
    if (this.userId) {
      this.busy(true); this.message('create-msg', 'Saving...');
      try { character = await Aether.characters.create(this.userId, name, character.appearance); }
      catch (error) { this.message('create-msg', 'Not saved. ' + Aether.accounts.explain(error)); this.busy(false); return; }
      this.busy(false);
    } else if (!Aether.characters.saveGuest(character)) {
      Aether.journal.toast('This browser is blocking storage.\nYour guest character will be lost when you close it.');
    }
    this.enter({ ...character, cls: this.cls });
  },

  enter(character) {
    // Characters made before classes existed choose one now. Items and level are kept.
    if (!((character.save && character.save.cls) || character.cls))
      return Aether.classPicker.open(cls => this.enter({ ...character, cls }));
    if (document.activeElement) document.activeElement.blur();
    this.show(null);
    // savedAppearance is written back untouched: the database refuses a save that changes it.
    this.onEnter({ ...character, savedAppearance: character.appearance, appearance: Aether.characters.cleanLook(character.appearance) });
  },

  // Deletes the character and starts over. Returns a message if it did not work.
  async resetCharacter() {
    Aether.save.blocked = true; // nothing may save the old character again
    clearTimeout(Aether.save.timer);
    while (Aether.save.busy) await new Promise(done => setTimeout(done, 100));
    try {
      await Aether.characters.remove(this.userId);
    } catch (error) {
      Aether.save.blocked = false;
      return 'Not reset. ' + (error.code === 'permission-denied'
        ? 'The database refused this. Publish the new firestore.rules.' : Aether.accounts.explain(error));
    }
    if (this.userId) await Aether.multiplayer.leave().catch(() => {});
    location.reload(); // back to the start; an account that is still logged in goes to character creation
    return '';
  },

  async logout() {
    // Reloading gives the next account a completely fresh game.
    if (Aether.progress.character && !Aether.save.blocked) {
      const result = await Aether.save.now();
      // If saving failed, warn once; tapping again leaves without saving.
      if (!result.startsWith('Game saved') && !this.leaveAnyway) {
        this.leaveAnyway = true;
        document.getElementById('save-msg').textContent = result + ' Tap again to leave without saving.';
        return;
      }
      Aether.save.blocked = true;
    }
    if (this.userId) { await Aether.multiplayer.leave(); await Aether.accounts.logout(); }
    location.reload();
  }
};

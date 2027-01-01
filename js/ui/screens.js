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
    this.$('guest-btn').onclick = () => this.play();
    this.$('guest-btn').hidden = true;
    this.$('auth-back').onclick = () => this.showTitle();
    this.$('title-play').onclick = () => this.play();
    this.$('title-char').onclick = () => this.showCharacter();
    this.$('title-settings').onclick = () => this.showOptions();
    this.$('title-logout').onclick = () => this.logout();
    this.$('confirm-yes').onclick = () => this.createCharacter();
    this.$('confirm-no').onclick = () => { this.$('confirm-box').hidden = true; };
    this.$('create-form').onsubmit = e => { e.preventDefault(); this.submitCharacter(); };
    this.$('random-btn').onclick = () => this.randomise();
    this.$('turn-btn').onclick = () => {
      const order = ['down', 'left', 'up', 'right'];
      this.previewDir = order[(order.indexOf(this.previewDir) + 1) % 4];
      this.drawPreview();
    };
    this.$('back-btn').onclick = () => this.showTitle();
    this.$('retry-btn').onclick = () => location.reload();
    this.buildOptions();
    this.start();
  },

  show(name) {
    for (const s of ['loading', 'title', 'auth', 'class', 'create']) this.$('screen-' + s).hidden = s !== name;
    document.body.classList.toggle('in-game', name === null);
  },

  status(message) { this.$('loading-text').textContent = message; this.$('retry-btn').hidden = true; this.show('loading'); },
  fail(message) { this.status(message); this.$('retry-btn').hidden = false; },

  async start() {
    if (!Aether.firebase.isConfigured()) { this.showTitle(); return; }
    this.status('Connecting...');
    try { await Aether.firebase.init(); }
    catch (error) { this.fail(error.message); return; }
    let request = 0; // ignore a slow load if the login changed meanwhile
    Aether.accounts.onChange(async user => {
      const mine = ++request;
      this.userId = user ? user.uid : null;
      Aether.settings.login(this.userId);
      this.saved = null;
      if (!user) { this.busy(false); this.showTitle(); return; }
      this.status('Loading your character...');
      try {
        const character = await Aether.characters.load(user.uid);
        if (mine !== request) return;
        this.saved = character;
        const typed = this.fromLogin; this.fromLogin = false;
        if (typed) this.play(); else this.showTitle();
      } catch (error) {
        if (mine === request) this.fail(Aether.accounts.explain(error));
      }
    });
  },

  // ---- title screen ----
  online() { return Aether.firebase.isConfigured(); },
  character() { return this.online() ? this.saved : Aether.characters.loadGuest(); },
  showTitle(part = 'main') {
    this.busy(false);
    const c = this.character(), has = c && c.name, loggedOut = this.online() && !this.userId;
    for (const p of ['main', 'card', 'options']) this.$('title-' + p).hidden = p !== part;
    this.$('title-play').textContent = has ? 'Continue' : loggedOut ? 'Log in / Play' : 'Play';
    this.$('title-logout').hidden = !this.userId;
    this.$('title-note').textContent = !this.online() ? 'Offline mode: your character is saved on this device only.'
      : has ? 'Welcome back, ' + c.name + '.' : '';
    this.show('title');
  },
  play() {
    if (this.online() && !this.userId) return this.show('auth');
    const c = this.character();
    if (c && c.name) this.enter(c); else this.openCreator();
  },
  showCharacter() {
    const c = this.character(), card = this.$('title-card');
    if (this.online() && !this.userId) return this.show('auth');
    if (!c || !c.name) return this.openCreator();
    this.showTitle('card');
    const id = (c.save && c.save.cls) || c.cls;
    const look = { ...Aether.characters.cleanLook((c.save && c.save.look) || c.appearance), cls: id };
    const info = document.createElement('p');
    info.textContent = `Lv ${(c.save && c.save.level) || c.level || 1} ${id ? Aether.classes[id].name : ''}`;
    const name = document.createElement('b'); name.textContent = c.name;
    const back = document.createElement('button'); back.type = 'button'; back.textContent = 'Back'; back.onclick = () => this.showTitle();
    card.replaceChildren(Aether.sprites.frame(look, 'down', 0), name, info, back);
  },
  showOptions() {
    this.showTitle('options');
    const S = Aether.settings, d = S.data;
    const button = (label, key) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { key ? S.change(key) : this.showTitle(); if (key) setTimeout(() => this.showOptions(), key === 'full' ? 300 : 0); }; return b; };
    const row = (label, ...buttons) => { const el = document.createElement('div'); el.className = 'opt-row'; const b = document.createElement('b'); b.textContent = label; el.append(b, ...buttons); return el; };
    const rows = [row('Sound', button(d.mute ? 'Muted' : 'On', 'mute')),
      row(`Master ${Math.round(d.master * 100)}%`, button('-', 'master-down'), button('+', 'master-up')),
      row(`Music ${Math.round(d.music * 100)}%`, button('-', 'music-down'), button('+', 'music-up')),
      row(`Effects ${Math.round(d.sfx * 100)}%`, button('-', 'sfx-down'), button('+', 'sfx-up'))];
    if (document.documentElement.requestFullscreen) rows.push(row('Full screen', button(document.fullscreenElement ? 'Leave' : 'Enter', 'full')));
    this.$('title-options').replaceChildren(...rows, button('Back'));
  },

  busy(on) { for (const b of document.querySelectorAll('.screen button')) b.disabled = on; },
  message(id, text) { this.$(id).textContent = text; },

  async submitAuth(kind) {
    this.fromLogin = true;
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

  // New character: class, looks and name on one screen.
  openCreator() {
    this.busy(false);
    this.look = { ...Aether.defaultAppearance };
    this.touched = new Set();
    this.previewDir = 'down';
    this.message('create-msg', '');
    this.$('confirm-box').hidden = true;
    this.$('create-classes').replaceChildren(...Object.values(Aether.classes).map(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = c.id;
      const icon = document.createElement('img'); icon.src = Aether.icons.item(c.weapon); icon.alt = '';
      b.append(icon, c.name);
      b.onclick = () => this.pickClass(c.id);
      return b;
    }));
    this.pickClass('warrior');
    this.show('create');
  },

  // The class only decides stats, skills and the starting weapon; the outfit is yours.
  pickClass(id) {
    this.cls = id;
    const c = Aether.classes[id];
    for (const [key, value] of Object.entries(Aether.defaultAppearance))
      if (!this.touched.has(key)) this.look[key] = value;
    for (const b of this.$('create-classes').children) b.classList.toggle('on', b.dataset.id === id);
    const names = { hp: 'HP', mp: 'MP', atk: 'Attack', def: 'Defense', matk: 'Magic', mdef: 'Resist', agi: 'Agility', tec: 'Technique' };
    this.$('create-class-info').innerHTML = `<b>${c.name}</b><span>${c.role}</span>
      <span class="up">${Object.entries(c.stats).map(([k, v]) => '+' + v + ' ' + (names[k] || k)).join(' · ')}</span>
      <span>Weapon: ${Aether.items[c.weapon].name}</span>
      <span>Starts with: HP ${100 + (c.stats.hp || 0)} · MP ${100 + (c.stats.mp || 0)} · Attack ${5 + (c.stats.atk || 0) + (Aether.items[c.weapon].stats.atk || 0)} · Defense ${3 + (c.stats.def || 0)} · Magic ${5 + (c.stats.matk || 0) + (Aether.items[c.weapon].stats.matk || 0)} · Resist ${3 + (c.stats.mdef || 0)}</span>
      <span>Skills: ${c.skills.map(k => `<b style="color:${Aether.skills[k].color}" title="${Aether.skills[k].desc}">${Aether.skills[k].name}</b>`).join(', ')}</span>`;
    this.refreshOptions();
  },

  // Colors are swatches; everything else is "< Choice >".
  buildOptions() {
    const titles = { style: 'Outfit', hairStyle: 'Hairstyle', faceShape: 'Face shape', skin: 'Skin', hair: 'Hair color', eyes: 'Eye color', outfit: 'Outfit color', pants: 'Pants', boots: 'Boots', build: 'Build', height: 'Height', head: 'Headwear', extra: 'Accessory', mark: 'Face mark' };
    this.rows = {};
    const set = (key, value) => { this.look[key] = value; this.touched.add(key); this.refreshOptions(); };
    for (const [key, choices] of Object.entries(Aether.lookOptions)) {
      if (choices.length < 2) continue; // nothing to choose
      const row = document.createElement('div'), colors = choices[1].value[0] === '#';
      row.className = 'option' + (colors ? ' swatches' : '');
      if (colors) {
        row.innerHTML = `<span>${titles[key]}</span><div class="sw"></div>`;
        row.lastChild.append(...choices.map(c => {
          const b = document.createElement('button');
          b.type = 'button'; b.dataset.value = c.value;
          b.style.background = c.value === 'original' ? 'linear-gradient(135deg,#fff 0 45%,#c0353b 45% 55%,#fff 55%)' : c.value;
          b.title = c.label; b.setAttribute('aria-label', titles[key] + ': ' + c.label);
          b.onclick = () => set(key, c.value);
          return b;
        }));
      } else {
        row.innerHTML = `<span>${titles[key]}</span><button type="button" aria-label="Previous ${titles[key]}">&lt;</button><output><b></b></output><button type="button" aria-label="Next ${titles[key]}">&gt;</button>`;
        const change = by => {
          const i = choices.findIndex(c => c.value === this.look[key]);
          set(key, choices[(i + by + choices.length) % choices.length].value);
        };
        const [prev, next] = row.querySelectorAll('button');
        prev.onclick = () => change(-1); next.onclick = () => change(1);
      }
      this.$('options').appendChild(row);
      this.rows[key] = row;
    }
  },

  refreshOptions() {
    for (const [key, choices] of Object.entries(Aether.lookOptions)) {
      const row = this.rows[key];
      if (!row) continue;
      if (row.classList.contains('swatches')) for (const b of row.lastChild.children) b.classList.toggle('on', b.dataset.value === this.look[key]);
      else row.querySelector('b').textContent = (choices.find(c => c.value === this.look[key]) || choices[0]).label;
    }
    this.drawPreview();
  },

  drawPreview() {
    const g = this.$('preview').getContext('2d');
    g.clearRect(0, 0, 160, 208);
    g.drawImage(Aether.sprites.frame({ ...this.look, gw: Aether.classes[this.cls].weapon, cls: this.cls }, this.previewDir, 0), 0, 0);
  },

  randomise() {
    for (const [key, choices] of Object.entries(Aether.lookOptions)) {
      this.look[key] = choices[Math.floor(Math.random() * choices.length)].value;
      this.touched.add(key);
    }
    this.refreshOptions();
  },

  // Ask once before the character is made.
  submitCharacter() {
    const name = this.$('char-name').value.trim();
    const problem = Aether.characters.checkName(name);
    if (problem) { this.message('create-msg', problem); return; }
    this.message('create-msg', '');
    if (document.activeElement) document.activeElement.blur();
    this.$('confirm-text').textContent = `${name}, the ${Aether.classes[this.cls].name}. Your name, class and appearance are permanent. Equipment can change at any time.`;
    this.$('confirm-box').hidden = false;
  },

  async createCharacter() {
    this.$('confirm-box').hidden = true;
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

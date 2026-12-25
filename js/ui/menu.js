// The game menu. The world keeps running while it is open.
Aether.menu = {
  open: false,
  debug: false,

  init(onReset) {
    this.el = document.getElementById('menu');
    const open = document.getElementById('menu-btn');
    Aether.pointers.bind(open, { down() {}, move() {}, up: (e, ok) => ok && this.toggle(true) }); // "click" ignores a second finger
    open.addEventListener('keydown', e => { if (e.key === 'Enter') this.toggle(true); });
    document.getElementById('resume-btn').onclick = () => this.toggle(false);
    document.getElementById('reset-btn').onclick = () => { onReset(); this.toggle(false); };
    document.getElementById('logout-btn').onclick = () => Aether.screens.logout();
    this.initWipe();
    const full = document.getElementById('fullscreen-btn'), root = document.documentElement;
    full.hidden = !root.requestFullscreen; // iPhone Safari does not offer this
    full.onclick = () => {
      const change = document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen();
      change.catch(() => { full.textContent = 'Fullscreen not available'; });
      this.toggle(false);
    };
    for (const b of document.querySelectorAll('[data-open]'))
      b.onclick = () => { this.el.hidden = true; Aether.panel.open(b.dataset.open); };
    const saveButton = document.getElementById('save-btn'), message = document.getElementById('save-msg');
    saveButton.onclick = async () => {
      saveButton.disabled = true; message.textContent = 'Saving...';
      message.textContent = await Aether.save.now();
      saveButton.disabled = false;
    };
    window.addEventListener('keydown', e => {
      const tab = ['status', 'inventory', 'equipment', 'skills', 'quests', 'map', 'bestiary', 'social', 'settings'].find(t => Aether.keys.is(t, e.code));
      if (tab && !e.repeat && document.body.classList.contains('playing') && e.target.tagName !== 'INPUT') this.show(tab);
    });
  },

  // "Reset character" asks you to type RESET first, so it can't happen by accident.
  initWipe() {
    const $ = id => document.getElementById(id);
    const word = $('wipe-word'), yes = $('wipe-yes');
    $('wipe-btn').onclick = () => {
      $('wipe-text').textContent = `This deletes ${Aether.progress.character.name} (Lv ${Aether.progress.level}): items, gold, quests and mastery. It cannot be undone.`;
      $('wipe-box').hidden = false; $('wipe-btn').hidden = true;
      $('wipe-box').scrollIntoView({ block: 'nearest' });
    };
    word.oninput = () => { yes.disabled = word.value.trim().toUpperCase() !== 'RESET'; };
    $('wipe-no').onclick = () => this.cancelWipe();
    yes.onclick = async () => {
      yes.disabled = true; $('wipe-no').disabled = true; $('wipe-msg').textContent = 'Deleting...';
      const problem = await Aether.screens.resetCharacter();
      if (problem) { $('wipe-msg').textContent = problem; $('wipe-no').disabled = false; yes.disabled = false; }
    };
  },
  cancelWipe() {
    const $ = id => document.getElementById(id);
    $('wipe-box').hidden = true; $('wipe-btn').hidden = false;
    $('wipe-word').value = ''; $('wipe-yes').disabled = true; $('wipe-no').disabled = false; $('wipe-msg').textContent = '';
  },

  // Open one screen directly. The world keeps running behind it.
  show(tab) { this.toggle(true); this.el.hidden = true; Aether.panel.open(tab); },
  // Stop the controls for a conversation, without showing the menu.
  talking() { this.toggle(true); this.el.hidden = true; },

  toggle(force) {
    this.open = force === undefined ? !this.open : force;
    this.el.hidden = !this.open;
    Aether.panel.close();
    Aether.dialogue.close();
    document.getElementById('save-msg').textContent = '';
    this.cancelWipe();
    Aether.keys.waiting = null;
    document.getElementById('key-help').textContent = Aether.keys.help();
    Aether.input.clear();
    Aether.controls.clear();
    document.body.classList.toggle('playing', !this.open);
    Aether.touch.releaseAll();
    if (document.activeElement) document.activeElement.blur(); // so Space doesn't press a button
  }
};

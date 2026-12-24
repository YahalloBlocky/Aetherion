// The pause menu.
Aether.menu = {
  open: false,
  debug: false,

  init(onReset) {
    this.el = document.getElementById('menu');
    const open = document.getElementById('menu-btn');
    Aether.pointers.bind(open, { down() {}, move() {}, up: (e, ok) => ok && this.toggle(true) }); // "click" ignores a second finger
    open.addEventListener('keydown', e => { if (e.key === 'Enter') this.toggle(true); });
    document.getElementById('fingers-toggle').onchange = e => { this.fingers = e.target.checked; };
    document.getElementById('resume-btn').onclick = () => this.toggle(false);
    document.getElementById('reset-btn').onclick = () => { onReset(); this.toggle(false); };
    document.getElementById('logout-btn').onclick = () => Aether.screens.logout();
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
      if (e.code === 'KeyI' && !e.repeat && document.body.classList.contains('playing') && e.target.tagName !== 'INPUT') {
        this.toggle(true); this.el.hidden = true; Aether.panel.open('inventory');
      }
    });
    document.getElementById('debug-toggle').onchange = e => { this.debug = e.target.checked; };
  },

  toggle(force) {
    this.open = force === undefined ? !this.open : force;
    this.el.hidden = !this.open;
    Aether.panel.close();
    document.getElementById('save-msg').textContent = '';
    Aether.input.clear();
    Aether.controls.clear();
    document.body.classList.toggle('playing', !this.open);
    Aether.touch.releaseAll();
    if (document.activeElement) document.activeElement.blur(); // so Space doesn't press a button
  }
};

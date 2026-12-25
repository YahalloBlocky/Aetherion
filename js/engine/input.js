// Turns keyboard, mouse and touch into one simple "what does the player want" object.
Aether.input = {
  keys: new Set(),
  mouse: { x: 0, y: 0, used: false },
  touchMove: { x: 0, y: 0 },
  touchAim: { x: 0, y: 0, active: false },
  dodgeQueued: false,
  jumpQueued: false,
  menuQueued: false,

  init(canvas) {
    const K = Aether.keys;
    K.init(canvas);
    window.addEventListener('keydown', e => {
      // Never steal keys while the player is typing or before the game starts.
      if (!document.body.classList.contains('in-game') || e.target.tagName === 'INPUT') return;
      if (K.used(e.code) || e.code === 'Space') e.preventDefault();
      if (e.code === 'Escape' && !e.repeat) {
        if (Aether.controls.aim) Aether.controls.clear(); else this.menuQueued = true;
      }
      if (K.is('dodge', e.code) && !e.repeat) this.dodgeQueued = true;
      if (K.is('jump', e.code) && !e.repeat) this.jumpQueued = true;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear()); // no "stuck" keys after alt-tab
    const follow = e => { if (e.pointerType === 'mouse') this.mouse = { x: e.clientX, y: e.clientY, used: true }; };
    canvas.addEventListener('pointermove', follow);
    canvas.addEventListener('pointerdown', follow);
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  },

  // Movement as a vector with length 0..1, so diagonals are not faster.
  moveVector() {
    const down = action => Aether.keys.held(action, this.keys) ? 1 : 0;
    let x = down('right') - down('left');
    let y = down('down') - down('up');
    let walk = !!down('walk');
    if (!x && !y) { x = this.touchMove.x; y = this.touchMove.y; walk = false; }
    const length = Math.hypot(x, y);
    if (length > 1) { x /= length; y /= length; }
    return { x, y, walk };
  },

  clear() {
    this.keys.clear();
    this.dodgeQueued = false;
    this.jumpQueued = false;
  }
};

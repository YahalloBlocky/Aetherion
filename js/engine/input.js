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
    const gameKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyF'];
    window.addEventListener('keydown', e => {
      // Never steal keys while the player is typing or before the game starts.
      if (!document.body.classList.contains('in-game') || e.target.tagName === 'INPUT') return;
      if (gameKeys.includes(e.code)) e.preventDefault();
      if (e.code === 'Escape' && !e.repeat) {
        if (Aether.controls.aim) Aether.controls.clear(); else this.menuQueued = true;
      }
      if (e.code === 'Space' && !e.repeat) this.dodgeQueued = true;
      if (e.code === 'KeyF' && !e.repeat) this.jumpQueued = true;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear()); // no "stuck" keys after alt-tab
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      this.mouse = { x: e.clientX, y: e.clientY, used: true };
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  },

  // Movement as a vector with length 0..1, so diagonals are not faster.
  moveVector() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    let walk = k.has('ShiftLeft') || k.has('ShiftRight');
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

// Dual joysticks. Touch the left half to move, the right half to aim.
// Each stick appears under your thumb and tracks its own finger, so both work at once.
Aether.touch = {
  RADIUS: 46,
  sticks: {},

  init(canvas) {
    this.sticks = {
      move: { el: document.getElementById('stick-move'), id: null, x: 0, y: 0 },
      aim:  { el: document.getElementById('stick-aim'),  id: null, x: 0, y: 0 }
    };
    // Only fingers drive the sticks; the mouse aims directly.
    Aether.pointers.bind(canvas, {
      down: e => {
        if (typeof e.pointerId !== 'string') return;
        const aimRest = this.rest('aim');
        const nearAim = Math.hypot(e.clientX - aimRest.x, e.clientY - aimRest.y) < 70;
        const side = !nearAim && e.clientX < window.innerWidth / 2 ? 'move' : 'aim';
        const stick = this.sticks[side];
        if (stick.id !== null) return;
        stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY;
        if (side === 'aim' && nearAim) Object.assign(stick, aimRest);
        stick.el.classList.remove('rest');
        stick.el.style.left = stick.x + 'px';
        stick.el.style.top = stick.y + 'px';
        stick.el.hidden = false;
        this.update(side, e);
      },
      move: e => { for (const side in this.sticks) if (this.sticks[side].id === e.pointerId) this.update(side, e); },
      up: e => { for (const side in this.sticks) if (this.sticks[side].id === e.pointerId) this.release(side); }
    });
    window.addEventListener('blur', () => this.releaseAll());
    // A resize (browser bar sliding in or out) must not drop sticks you are holding.
    window.addEventListener('resize', () => {
      for (const side in this.sticks) if (this.sticks[side].id === null) this.release(side);
    });
    window.addEventListener('orientationchange', () => this.releaseAll());
    document.addEventListener('gesturestart', e => e.preventDefault());

    // For the "show fingers" test in the menu.
    this.fingers = [];
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
      window.addEventListener(type, e => {
        this.fingers = Array.from(e.touches, t => ({ x: t.clientX, y: t.clientY }));
        if (type === 'touchstart') this.most = Math.max(this.most || 0, e.touches.length);
        if (type === 'touchcancel') {
          this.lost = this.lost || new Set();
          for (const f of e.changedTouches) this.lost.add(f.identifier + '@' + Math.round(e.timeStamp));
          this.cancelled = this.lost.size;
          const el = e.target.closest ? e.target.closest('[id]') : null;
          this.lastCancel = `${e.changedTouches.length} lost, ${e.touches.length} left, on ${el ? el.id : '?'}` +
            (document.hidden ? ', page hidden' : '');
        }
      }, { capture: true, passive: true });
    this.releaseAll();
  },

  // Where each stick sits when not touched. Chosen so no button covers it.
  rest(side) {
    const w = window.innerWidth, h = window.innerHeight;
    if (side === 'move') return { x: 90, y: h - 90 };
    return w > h ? { x: w - 292, y: h - 70 } : { x: w - 76, y: h - 290 };
  },

  update(side, e) {
    const stick = this.sticks[side];
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
    const d = Math.hypot(dx, dy);
    if (d > this.RADIUS) { dx *= this.RADIUS / d; dy *= this.RADIUS / d; }
    stick.el.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
    let x = dx / this.RADIUS, y = dy / this.RADIUS;
    if (Math.hypot(x, y) < 0.15) { x = 0; y = 0; } // dead zone
    if (side === 'move') Aether.input.touchMove = { x, y };
    else Aether.input.touchAim = { x, y, active: x !== 0 || y !== 0 };
  },

  release(side) {
    const stick = this.sticks[side];
    stick.id = null;
    const home = this.rest(side);
    stick.el.style.left = home.x + 'px';
    stick.el.style.top = home.y + 'px';
    stick.el.classList.add('rest');
    stick.el.hidden = !window.matchMedia('(pointer: coarse)').matches;
    stick.el.firstElementChild.style.transform = '';
    if (side === 'move') Aether.input.touchMove = { x: 0, y: 0 };
    else Aether.input.touchAim = { x: 0, y: 0, active: false };
  },

  releaseAll() { this.release('move'); this.release('aim'); }
};

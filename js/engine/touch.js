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
        const near = name => { const r = this.rest(name); return Math.hypot(e.clientX - r.x, e.clientY - r.y) < 70 * this.look(name).size; };
        const side = near('aim') ? 'aim' : near('move') ? 'move' : e.clientX < window.innerWidth / 2 ? 'move' : 'aim';
        if (this.pinchDown(e, !near('aim') && !near('move'))) return;
        const stick = this.sticks[side], look = this.look(side);
        if (stick.id !== null) return;
        stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY;
        // A fixed stick keeps its place; so does the aim stick when you touch it where it rests.
        if (look.fixed || (side === 'aim' && near('aim'))) Object.assign(stick, this.rest(side));
        this.style(side, false);
        stick.el.hidden = false;
        this.update(side, e);
      },
      move: e => {
        if (this.pinchMove(e)) return;
        for (const side in this.sticks) if (this.sticks[side].id === e.pointerId) this.update(side, e);
      },
      up: e => {
        this.pinchUp(e);
        for (const side in this.sticks) if (this.sticks[side].id === e.pointerId) this.release(side);
      }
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

  // Pinch to zoom, like a photo: two fingers on open ground, away from where the sticks
  // rest, and neither one already steering. Thumbs on the sticks keep working as before.
  open: new Map(), // fingers that landed on open ground
  pinch: null,

  pinchDown(e, openGround) {
    if (this.pinch) return this.open.has(e.pointerId);
    if (!openGround || !Aether.zoomControl) return false;
    const first = [...this.open.entries()].find(([, f]) => Math.hypot(f.x - f.x0, f.y - f.y0) < 34);
    this.open.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (!first) return false;
    const [id, a] = first;
    for (const side in this.sticks) if (this.sticks[side].id === id) this.release(side);
    this.pinch = { ids: [id, e.pointerId], apart: Math.max(40, Math.hypot(a.x - e.clientX, a.y - e.clientY)), zoom: Aether.zoomControl.get() };
    return true;
  },

  pinchMove(e) {
    const finger = this.open.get(e.pointerId);
    if (!finger) return false;
    finger.x = e.clientX; finger.y = e.clientY;
    if (!this.pinch || !this.pinch.ids.includes(e.pointerId)) return false;
    const [a, b] = this.pinch.ids.map(id => this.open.get(id));
    if (a && b) Aether.zoomControl.set(this.pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y) / this.pinch.apart);
    return true;
  },

  // The finger left behind after a pinch does nothing until it is lifted.
  pinchUp(e) {
    if (this.pinch && this.pinch.ids.includes(e.pointerId)) this.pinch = null;
    this.open.delete(e.pointerId);
  },

  // Player settings for one stick (size, visibility, sensitivity, dead zone, fixed place).
  look(side) { const d = Aether.settings.data; return d ? d.stick[side] : { size: 1, op: 0.75, sens: 1, dead: 0.15 }; },

  // Where each stick sits when not touched. Chosen so no button covers it.
  rest(side) {
    const w = window.innerWidth, h = window.innerHeight, set = Aether.settings;
    const moved = set.data && set.data.layout[set.way()]['stick-' + side];
    if (moved) {
      const half = 56 * this.look(side).size; // kept on screen after turning the phone
      return { x: Math.max(half, w - Math.max(0, moved[0]) - half), y: Math.max(half, h - Math.max(0, moved[1]) - half) };
    }
    if (side === 'move') return { x: 90, y: h - 90 };
    return w > h ? { x: w - 292, y: h - 70 } : { x: w - 76, y: h - 290 };
  },

  style(side, resting) {
    const stick = this.sticks[side], look = this.look(side), el = stick.el;
    const at = resting ? this.rest(side) : stick;
    el.style.left = at.x + 'px'; el.style.top = at.y + 'px';
    el.style.setProperty('--k', look.size);
    let op = look.hide ? 0 : resting ? look.op * 0.75 : look.op;
    if (Aether.settings.editing) op = Math.max(0.3, op);
    el.style.opacity = op;
    el.classList.toggle('rest', resting);
  },

  update(side, e) {
    const stick = this.sticks[side], look = this.look(side), radius = this.RADIUS * look.size;
    let dx = e.clientX - stick.x, dy = e.clientY - stick.y;
    const d = Math.hypot(dx, dy);
    if (d > radius) { dx *= radius / d; dy *= radius / d; }
    stick.el.firstElementChild.style.transform = `translate(${dx}px, ${dy}px)`;
    let x = dx / radius, y = dy / radius;
    const push = Math.hypot(x, y);
    if (push < Math.max(0.02, look.dead)) { x = 0; y = 0; }
    else { const k = Math.min(1, push * look.sens) / push; x *= k; y *= k; }
    if (side === 'move') Aether.input.touchMove = { x, y };
    else Aether.input.touchAim = { x, y, active: x !== 0 || y !== 0 };
  },

  release(side) {
    const stick = this.sticks[side];
    stick.id = null;
    this.style(side, true);
    stick.el.hidden = !(window.matchMedia('(pointer: coarse)').matches || Aether.settings.editing);
    stick.el.firstElementChild.style.transform = '';
    if (side === 'move') Aether.input.touchMove = { x: 0, y: 0 };
    else Aether.input.touchAim = { x: 0, y: 0, active: false };
  },

  // Settings changed: redraw the sticks that nobody is holding.
  refresh() { for (const side in this.sticks) if (this.sticks[side].id === null) this.release(side); },

  releaseAll() { this.open.clear(); this.pinch = null; this.release('move'); this.release('aim'); }
};

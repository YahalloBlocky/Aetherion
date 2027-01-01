// Attack and skill buttons. Each button follows its own finger, so you can move,
// aim, jump, dodge and cast at the same time.
//
// Hold a skill, drag to aim, release to cast. Release on "Cancel" to abort.
// On a computer: hold the skill key, aim with the mouse, release. Right-click cancels.
Aether.controls = {
  DRAG: 56,            // pixels of drag for full range
  aim: null,           // the skill being aimed
  attackPointer: null, attackAngle: null, mouseAttack: false,
  released: [],        // casts waiting for the next game step

  init(canvas) {
    this.cancelZone = document.getElementById('cancel-zone');
    this.attackButton = document.getElementById('attack-btn');
    this.buttons = [0, 1, 2].map(i => {
      const b = document.getElementById('skill-' + i);
      Aether.pointers.bind(b, { down: e => this.begin(Aether.skillSlots[i], e.pointerId, e), move: e => this.drag(e), up: (e, ok) => this.end(e.pointerId, ok) });
      return b;
    });
    this.parryButton = document.getElementById('parry-btn');
    let parryFinger = null;
    Aether.pointers.bind(this.parryButton, {
      down: e => { parryFinger = e.pointerId; this.blockHeld = true; this.parryPressed = true; },
      move() {},
      up: e => { if (e.pointerId === parryFinger) this.blockHeld = false; }
    });
    // Attack: tap or hold. Drag on the button to aim with the same thumb.
    Aether.pointers.bind(this.attackButton, {
      down: e => { this.attackPointer = e.pointerId; this.attackStart = { x: e.clientX, y: e.clientY }; this.attackAngle = null; this.pressed = true; },
      move: e => {
        if (e.pointerId !== this.attackPointer) return;
        const dx = e.clientX - this.attackStart.x, dy = e.clientY - this.attackStart.y;
        if (Math.hypot(dx, dy) > 12) this.attackAngle = Math.atan2(dy, dx);
      },
      up: e => { if (e.pointerId === this.attackPointer) { this.attackPointer = null; this.attackAngle = null; } }
    });

    // Keyboard and mouse, using the player's own bindings (see engine/keys.js).
    const slot = code => ['skill1', 'skill2', 'skill3'].findIndex(action => Aether.keys.is(action, code));
    window.addEventListener('keydown', e => {
      if (e.repeat || !document.body.classList.contains('playing') || e.target.tagName === 'INPUT') return;
      const i = slot(e.code);
      if (e.code === 'Mouse2' && this.aim && i < 0) { this.aim = null; return; } // right click cancels
      if (i >= 0 && !this.aim) this.begin(Aether.skillSlots[i], 'key' + i, null);
      if (Aether.keys.is('attack', e.code)) { this.mouseAttack = true; this.pressed = true; }
      if (Aether.keys.is('parry', e.code)) { this.blockHeld = true; this.parryPressed = true; }
    });
    window.addEventListener('keyup', e => {
      const i = slot(e.code);
      if (i >= 0) this.end('key' + i, true);
      if (Aether.keys.is('attack', e.code)) this.mouseAttack = false;
      if (Aether.keys.is('parry', e.code)) this.blockHeld = false;
    });
    window.addEventListener('blur', () => this.clear());
  },

  // Put your class's skills on the three buttons.
  setSlots() {
    const paths = {
      slash: 'M20 2l2 2-11 13-2-2zM6 13l5 5-2 2-2-1-3 3-2-2 3-3-1-2z', thrust: 'M22 2l-3 9-2-2-13 13-2-2L15 7l-2-2z',
      shot: 'M21 3l-1 9-3-3-9 9 1 3-3 1-1-3-3-1 1-3 3 1 9-9-3-3z', magic: 'M13 2c1 5 7 7 7 13a8 7 0 01-16 0c0-3 2-5 3-7 1 2 2 3 3 3 0-4 1-6 3-9z',
      heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', shield: 'M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z',
      dash: 'M11 4l9 8-9 8v-5H8V9h3zM2 7h5v2H2zm0 8h5v2H2z', shout: 'M3 9h4l8-6v18l-8-6H3zm15-2l2-2a10 10 0 010 14l-2-2a7 7 0 000-10z',
      fist: 'M5 8h3V5h4v1h3V5h4v6l-3 5v5H8v-4l-4-4z'
    };
    this.buttons.forEach((b, i) => {
      const s = Aether.skills[Aether.skillSlots[i]];
      if (!s) { // nothing unlocked for this button yet
        b.style.color = '#8a93b0'; b.title = 'Empty. Fight to raise your weapon mastery.'; b.setAttribute('aria-label', 'Empty skill');
        b.querySelector('path').setAttribute('d', ''); b.querySelector('span').textContent = '—';
        return;
      }
      b.style.color = s.color; b.title = s.name + ' (' + Aether.keys.label('skill' + (i + 1)) + ')'; b.setAttribute('aria-label', s.name);
      b.querySelector('path').setAttribute('d', paths[s.icon]);
      b.querySelector('span').textContent = s.name.split(' ').pop();
    });
  },

  begin(id, pointer, e) {
    if (!id || this.aim) return; // one skill at a time
    this.aim = { id, pointer, start: e && { x: e.clientX, y: e.clientY }, dragged: false, angle: 0, distance: 0.7, cancel: false };
    if (e) this.cancelZone.hidden = false;
  },

  drag(e) {
    const a = this.aim;
    if (!a || a.pointer !== e.pointerId) return;
    const dx = e.clientX - a.start.x, dy = e.clientY - a.start.y, length = Math.hypot(dx, dy);
    if (length > 10) {
      a.dragged = true; a.angle = Math.atan2(dy, dx);
      a.distance = Math.min(1, length / this.DRAG);
    }
    const r = this.cancelZone.getBoundingClientRect();
    a.cancel = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    this.cancelZone.classList.toggle('hot', a.cancel);
  },

  end(pointer, ok) {
    const a = this.aim;
    if (!a || a.pointer !== pointer) return;
    if (ok && !a.cancel) this.released.push({ ...a });
    this.aim = null;
    this.cancelZone.hidden = true;
    this.cancelZone.classList.remove('hot');
  },

  clear() {
    this.waiting = null; this.attackUntil = 0;
    this.aim = null; this.attackPointer = null; this.attackAngle = null;
    this.mouseAttack = false; this.pressed = false; this.released = [];
    this.blockHeld = false; this.parryPressed = false;
    if (this.cancelZone) this.cancelZone.hidden = true;
  },

  // Fill in angle and distance for casts that were not dragged: use the current aim.
  resolve(a, player, mousePoint) {
    if (a.start && a.dragged) return a;
    a.angle = player.aim;
    if (!a.start && mousePoint) {
      const s = Aether.skills[a.id];
      a.distance = s.range ? Math.min(1, Math.hypot(mousePoint.x - player.x, mousePoint.y - player.y) / s.range) : 0;
    }
    return a;
  },

  // The direction a held button wants you to face, or null.
  facing() { return this.aim && this.aim.dragged ? this.aim.angle : this.attackAngle; },

  update(player, mousePoint) {
    const combat = Aether.combat;
    if (this.parryPressed) { this.parryPressed = false; combat.startParry(player); }
    // A press that comes a moment too early is remembered, not thrown away.
    const now = performance.now();
    for (const cast of this.released.splice(0)) this.waiting = { a: this.resolve(cast, player, mousePoint), until: now + 300 };
    if (this.waiting) {
      const { a, until } = this.waiting;
      if (combat.useSkill(player, a.id, a.angle, a.distance) || now > until) this.waiting = null;
    }
    if (this.pressed) this.attackUntil = now + 250;
    if (this.attackPointer !== null || this.mouseAttack || now < (this.attackUntil || 0)) {
      const ready = combat.attackWait <= 0;
      combat.attack(player);
      if (ready && combat.attackWait > 0) this.attackUntil = 0;
    }
    this.pressed = false;
  },

  draw() {
    const combat = Aether.combat;
    this.buttons.forEach((b, i) => {
      const id = Aether.skillSlots[i], s = Aether.skills[id], left = combat.cooldowns[id] || 0;
      if (!s) { b.querySelector('em').style.height = '0'; b.querySelector('b').textContent = ''; b.classList.add('empty'); return; }
      b.querySelector('em').style.height = (left / s.cooldown * 100) + '%';
      b.querySelector('b').textContent = left > 0 ? Math.ceil(left) : '';
      b.classList.toggle('empty', combat.mp < s.mp || !Aether.progress.usable(id));
    });
    this.parryButton.querySelector('em').style.height = (combat.parryWait / 0.9 * 100) + '%';
  }
};

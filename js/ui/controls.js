// Attack and skill buttons. Each button follows its own finger, so you can move,
// aim, jump, dodge and cast at the same time.
//
// Hold a skill, drag to aim, release to cast. Release on "Cancel" to abort.
// On a computer: hold 1, 2 or 3, aim with the mouse, release. Right-click cancels.
Aether.controls = {
  DRAG: 56,            // pixels of drag for full range
  aim: null,           // the skill being aimed
  attackPointer: null, attackAngle: null, mouseAttack: false,
  released: [],        // casts waiting for the next game step

  init(canvas) {
    this.cancelZone = document.getElementById('cancel-zone');
    this.attackButton = document.getElementById('attack-btn');
    this.buttons = Aether.skillSlots.map((id, i) => {
      const b = document.getElementById('skill-' + i);
      b.title = Aether.skills[id].name + ' (' + (i + 1) + ')';
      Aether.pointers.bind(b, { down: e => this.begin(id, e.pointerId, e), move: e => this.drag(e), up: (e, ok) => this.end(e.pointerId, ok) });
      return b;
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

    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      Aether.input.mouse = { x: e.clientX, y: e.clientY, used: true };
      if (e.button === 0) { this.mouseAttack = true; this.pressed = true; }
      if (e.button === 2) this.aim = null;
    });
    window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 0) this.mouseAttack = false; });
    window.addEventListener('keydown', e => {
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (i >= 0 && !e.repeat && !this.aim && document.body.classList.contains('playing') && e.target.tagName !== 'INPUT')
        this.begin(Aether.skillSlots[i], 'key' + i, null);
    });
    window.addEventListener('keyup', e => {
      const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (i >= 0) this.end('key' + i, true);
    });
    window.addEventListener('blur', () => this.clear());
  },

  begin(id, pointer, e) {
    if (this.aim) return; // one skill at a time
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
    this.aim = null; this.attackPointer = null; this.attackAngle = null;
    this.mouseAttack = false; this.pressed = false; this.released = [];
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
    for (const cast of this.released.splice(0)) {
      const a = this.resolve(cast, player, mousePoint);
      combat.useSkill(player, a.id, a.angle, a.distance);
    }
    if (this.attackPointer !== null || this.mouseAttack || this.pressed) combat.attack(player);
    this.pressed = false;
  },

  draw() {
    const combat = Aether.combat;
    this.buttons.forEach((b, i) => {
      const id = Aether.skillSlots[i], s = Aether.skills[id], left = combat.cooldowns[id];
      b.querySelector('em').style.height = (left / s.cooldown * 100) + '%';
      b.querySelector('b').textContent = left > 0 ? Math.ceil(left) : '';
      b.classList.toggle('empty', combat.mp < s.mp);
    });
  }
};

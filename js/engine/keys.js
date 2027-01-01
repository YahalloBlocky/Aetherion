// Keyboard and mouse bindings for computer players. Saved in this browser.
// Mouse buttons act like keys called Mouse0 (left), Mouse1, Mouse2 and so on.
Aether.keys = {
  KEY: 'aetherion.keys',
  // [action, label, default key]
  ACTIONS: [
    ['up', 'Move up', 'KeyW'], ['down', 'Move down', 'KeyS'], ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'],
    ['walk', 'Walk slowly', 'ShiftLeft'], ['attack', 'Attack', 'Mouse0'], ['skill1', 'Skill 1', 'Digit1'], ['skill2', 'Skill 2', 'Digit2'],
    ['skill3', 'Skill 3', 'Digit3'], ['parry', 'Parry / block', 'KeyQ'], ['dodge', 'Dodge', 'Space'], ['jump', 'Jump', 'KeyF'], ['potion', 'Drink potion', 'KeyR'],
    ['talk', 'Talk', 'KeyE'], ['chat', 'Chat', 'Enter'], ['status', 'Status', 'KeyC'], ['inventory', 'Inventory', 'KeyI'],
    ['equipment', 'Equipment', 'KeyG'], ['skills', 'Skills', 'KeyK'], ['quests', 'Quests', 'KeyJ'], ['map', 'World map', 'KeyM'],
    ['bestiary', 'Bestiary', 'KeyB'], ['social', 'Social', 'KeyO'], ['settings', 'Settings', 'KeyP']
  ],
  ALWAYS: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', walk: 'ShiftRight' },
  map: {},
  waiting: null,       // the action that is waiting for a new key

  init(canvas) {
    this.map = Object.fromEntries(this.ACTIONS.map(a => [a[0], a[2]]));
    try {
      const stored = JSON.parse(localStorage.getItem(this.KEY)) || {};
      for (const action in this.map) if (typeof stored[action] === 'string') this.map[action] = stored[action];
    } catch { /* keep the defaults */ }

    // Turn mouse buttons into Mouse0, Mouse1, Mouse2... key presses.
    const bits = [1, 4, 2, 8, 16], down = new Set();
    const send = (type, button) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Mouse' + button, cancelable: true }));
    const sync = (e, canPress) => {
      if (e.pointerType !== 'mouse') return;
      bits.forEach((bit, button) => {
        if (e.buttons & bit) { if (canPress && !down.has(button) && !this.waiting) { down.add(button); send('keydown', button); } }
        else if (down.delete(button)) send('keyup', button);
      });
    };
    canvas.addEventListener('pointerdown', e => sync(e, true));
    canvas.addEventListener('pointermove', e => sync(e, true)); // a second button while one is held
    window.addEventListener('pointerup', e => sync(e, false));
    window.addEventListener('pointermove', e => sync(e, false));
    canvas.addEventListener('mouseup', e => { if (e.button > 2) e.preventDefault(); }); // no "browser back"

    // While choosing a new key, catch the next press before anything else sees it.
    window.addEventListener('keydown', e => {
      if (!this.waiting) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') this.finish(null);
      else if (e.code && !/^(Meta|F5$|F11$|F12$)/.test(e.code)) this.finish(e.code);
    }, true);
    window.addEventListener('pointerdown', e => {
      if (!this.waiting || e.pointerType !== 'mouse') return;
      e.preventDefault(); e.stopImmediatePropagation();
      const swallow = event => { event.stopImmediatePropagation(); event.preventDefault(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, true), 400);
      this.finish('Mouse' + e.button);
    }, true);
  },

  finish(code) {
    const action = this.waiting;
    this.waiting = null;
    if (code) { this.bind(action, code); Aether.settings.store(); }
    Aether.panel.render();
  },
  // If another action already uses this key, the two swap.
  bind(action, code) {
    const other = Object.keys(this.map).find(a => a !== action && this.map[a] === code);
    if (other) this.map[other] = this.map[action];
    this.map[action] = code;
    this.store();
  },
  reset() {
    this.map = Object.fromEntries(this.ACTIONS.map(a => [a[0], a[2]]));
    this.store();
  },
  store() {
    try { localStorage.setItem(this.KEY, JSON.stringify(this.map)); } catch { /* not kept */ }
    this.refresh();
  },

  is(action, code) {
    return this.map[action] === code || (this.ALWAYS[action] === code && !Object.values(this.map).includes(code));
  },
  held(action, pressed) { for (const code of pressed) if (this.is(action, code)) return true; return false; },
  used(code) { return Object.keys(this.map).some(a => this.is(a, code)); },

  name(code) {
    const special = { Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Space: 'Space', Enter: 'Enter',
      ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', AltLeft: 'L Alt', AltRight: 'R Alt',
      ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right' };
    return special[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ').replace(/^Mouse/, 'Mouse ');
  },
  label(action) { return this.name(this.map[action]); },
  short(action) { return this.label(action).replace('Left click', 'LMB').replace('Right click', 'RMB').replace('Middle click', 'MMB').replace('Space', 'Spc'); },

  help() {
    const k = a => this.label(a);
    return `Move: ${k('up')} ${k('left')} ${k('down')} ${k('right')} or arrows · Attack: ${k('attack')}\n` +
      `Skills: hold ${k('skill1')}, ${k('skill2')}, ${k('skill3')} and release · Parry: ${k('parry')} · Dodge: ${k('dodge')} · Jump: ${k('jump')}\n` +
      `Talk: ${k('talk')} · Chat: ${k('chat')} · Change keys in Settings`;
  },
  // Keep the little key letters on the buttons up to date.
  refresh() {
    const on = { 'attack-btn': 'attack', 'skill-0': 'skill1', 'skill-1': 'skill2', 'skill-2': 'skill3', 'parry-btn': 'parry', 'dodge-btn': 'dodge', 'jump-btn': 'jump' };
    for (const [id, action] of Object.entries(on)) {
      const b = document.getElementById(id), mark = b.querySelector('kbd') || b.appendChild(document.createElement('kbd'));
      mark.textContent = this.short(action);
    }
    const hint = document.getElementById('hint');
    if (!matchMedia('(pointer: coarse)').matches)
      hint.textContent = `${this.label('attack')} attack · ${this.label('parry')} parry · ${this.label('dodge')} dodge · ${this.label('jump')} jump · ${this.label('talk')} talk`;
  }
};

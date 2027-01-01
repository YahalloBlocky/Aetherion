// Settings. Kept in this browser, and for logged-in players also in their account
// (Firestore settings/{userId}), so they follow them to other devices.
Aether.settings = {
  KEY: 'aetherion.settings',
  DEFAULTS: { size: 1, fade: 1, spacing: 1, shake: true, numbers: true, map: true, debug: false, fingers: false, mute: false,
    music: 0.5, sfx: 0.7, master: 1, autoFull: true, updated: 0 },
  STICK: { size: 1, op: 0.75, sens: 1, dead: 0.15, hide: false, fixed: false },
  NOTIFY: { op: 1, size: 1, secs: 3, quest: true, loot: true, level: true, system: true },
  // Everything you can arrange. keep = cannot be hidden, because you would be stuck without it.
  ITEMS: [
    { id: 'attack-btn', name: 'Attack' }, { id: 'skill-0', name: 'Skill 1' }, { id: 'skill-1', name: 'Skill 2' }, { id: 'skill-2', name: 'Skill 3' },
    { id: 'dodge-btn', name: 'Dodge' }, { id: 'jump-btn', name: 'Jump' }, { id: 'parry-btn', name: 'Parry' }, { id: 'potion-btn', name: 'Potion' },
    { id: 'cancel-zone', name: 'Cancel area', keep: true }, { id: 'stick-move', name: 'Move stick', stick: 'move' },
    { id: 'stick-aim', name: 'Aim stick', stick: 'aim' }, { id: 'map-box', name: 'Minimap' }, { id: 'tracker', name: 'Quest box' },
    { id: 'menu-btn', name: 'Menu button', keep: true }, { id: 'chat-btn', name: 'Chat button' }, { id: 'toast', name: 'Notifications', notify: true }
  ],
  status: '', userId: null,

  init() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch { /* start fresh */ }
    this.data = this.clean(stored);
    window.addEventListener('resize', () => this.apply());
    window.addEventListener('online', () => this.push());
    setInterval(() => { if (this.pending()) this.push(); }, 30000);
    this.apply();
  },

  // Accepts only sensible values, whatever was stored or downloaded.
  clean(raw = {}) {
    const num = (v, lo, hi, d) => typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;
    const d = { ...this.DEFAULTS };
    for (const k in d) if (typeof raw[k] === typeof d[k]) d[k] = raw[k];
    d.size = num(d.size, 0.5, 2, 1); d.fade = num(d.fade, 0, 1, 1); d.spacing = num(d.spacing, 0.7, 1.5, 1);
    for (const k of ['music', 'sfx', 'master']) d[k] = num(d[k], 0, 1, this.DEFAULTS[k]);
    d.track = typeof raw.track === 'string' ? raw.track : undefined;
    d.layout = {};
    for (const way of ['land', 'port']) {
      d.layout[way] = {};
      for (const { id } of this.ITEMS) {
        const at = raw.layout && raw.layout[way] && raw.layout[way][id];
        if (Array.isArray(at) && at.every(Number.isFinite)) d.layout[way][id] = [at[0], at[1]];
      }
    }
    d.ui = {};
    for (const { id } of this.ITEMS) {
      const u = (raw.ui && raw.ui[id]) || {};
      d.ui[id] = { size: num(u.size, 0.5, 2, 1), op: num(u.op, 0, 1, 1), hide: u.hide === true };
    }
    d.stick = {};
    for (const side of ['move', 'aim']) {
      const s = (raw.stick && raw.stick[side]) || {}, b = this.STICK;
      d.stick[side] = { size: num(s.size, 0.5, 2, b.size), op: num(s.op, 0, 1, b.op), sens: num(s.sens, 0.5, 2, b.sens),
        dead: num(s.dead, 0, 0.5, b.dead), hide: s.hide === true, fixed: s.fixed === true };
    }
    const n = raw.notify || {}, b = this.NOTIFY;
    d.notify = { op: num(n.op, 0, 1, b.op), size: num(n.size, 0.7, 1.8, b.size), secs: num(n.secs, 1, 10, b.secs),
      quest: n.quest !== false, loot: n.loot !== false, level: n.level !== false, system: n.system !== false };
    return d;
  },

  // ---- saving ----
  store() {
    this.data.updated = Date.now();
    this.keep();
    if (!this.userId) return;
    try { localStorage.setItem(this.KEY + '.pending', this.userId); } catch { /* memory only */ }
    this.unsent = true;
    clearTimeout(this.timer); this.timer = setTimeout(() => this.push(), 2500); // several changes, one write
  },
  keep() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch { /* not kept */ } },
  pending() {
    if (!this.userId) return false;
    try { return this.unsent || localStorage.getItem(this.KEY + '.pending') === this.userId; } catch { return !!this.unsent; }
  },
  async push() {
    if (!this.pending()) return;
    const id = this.userId, sent = this.data.updated;
    const record = { data: JSON.stringify({ settings: this.data, keys: Aether.keys.map, values: !!Aether.panel.values }), updated: sent };
    try {
      await Aether.firebase.db.collection('settings').doc(id).set(record);
      if (id !== this.userId || sent !== this.data.updated) return;
      this.unsent = false; this.status = 'Saved to your account.';
      try { localStorage.removeItem(this.KEY + '.pending'); } catch { /* fine */ }
    } catch (error) {
      console.warn('Settings not saved', error);
      this.status = error.code === 'permission-denied'
        ? 'Kept on this device only. The new firestore.rules must be published.'
        : 'Kept on this device. Will try again soon.';
    }
  },
  // Called when someone logs in or out.
  async login(userId) {
    this.userId = userId; this.unsent = false; this.status = userId ? 'Loading your settings...' : 'Guest: saved in this browser only.';
    if (!userId) return;
    if (this.pending()) return this.push(); // changes made offline on this device win
    try {
      const snap = await Aether.firebase.db.collection('settings').doc(userId).get();
      if (userId !== this.userId) return;
      if (!snap.exists) { this.unsent = true; return this.push(); }
      const got = JSON.parse(snap.data().data);
      this.data = this.clean(got.settings);
      this.keep();
      for (const action in Aether.keys.map) if (got.keys && typeof got.keys[action] === 'string') Aether.keys.map[action] = got.keys[action];
      Aether.keys.store();
      Aether.panel.values = !!got.values;
      this.status = 'Loaded from your account.';
      this.apply(); Aether.audio.volumes();
    } catch (error) {
      console.warn('Settings not loaded', error);
      this.status = 'Could not load account settings. Using this device\'s.';
    }
  },

  // ---- putting it on screen ----
  way() { return innerWidth > innerHeight ? 'land' : 'port'; },

  apply() {
    const d = this.data;
    document.body.classList.toggle('no-map', !d.map);
    Aether.menu.debug = d.debug; Aether.menu.fingers = d.fingers;
    for (const item of this.ITEMS) this.applyItem(item);
    if (Aether.touch && Aether.touch.sticks.move) Aether.touch.refresh();
  },

  applyItem(item) {
    const d = this.data, el = document.getElementById(item.id), at = d.layout[this.way()][item.id];
    if (!el) return;
    if (item.stick) return; // sticks are placed by engine/touch.js
    const u = d.ui[item.id], act = el.classList.contains('act'), editing = !!this.editing;
    el.classList.toggle('user-off', !item.keep && (item.notify ? false : u.hide));
    if (item.notify) {
      el.style.setProperty('--k', d.notify.size); el.style.opacity = d.notify.op;
    } else {
      el.style.setProperty('--k', (act ? d.size : 1) * u.size);
      el.style.opacity = u.op * (act ? d.fade : 1);
    }
    if (act || item.id === 'cancel-zone') {
      el.style.removeProperty('--r'); el.style.removeProperty('--b');
      if (item.id === 'cancel-zone') el.classList.toggle('placed', !!at);
      if (at) this.place(el, at[0], at[1]);
      else if (act && d.spacing !== 1) {
        const css = getComputedStyle(el);
        for (const p of ['--r', '--b']) el.style.setProperty(p, parseFloat(css.getPropertyValue(p)) * d.spacing + 'px');
      }
    } else {
      el.classList.toggle('moved', !!at);
      el.style.right = el.style.bottom = '';
      if (at) this.place(el, at[0], at[1]);
    }
    if (editing) el.style.opacity = Math.max(0.3, parseFloat(el.style.opacity));
  },

  // r and b are distances from the right and bottom edges; always kept on screen.
  place(el, r, bottom) {
    const box = el.getBoundingClientRect(), w = box.width || 60, h = box.height || 40;
    r = Math.round(Math.max(0, Math.min(innerWidth - w, r)));
    bottom = Math.round(Math.max(0, Math.min(innerHeight - h, bottom)));
    if (el.classList.contains('act') || el.id === 'cancel-zone') {
      el.style.setProperty('--r', r + 'px'); el.style.setProperty('--b', bottom + 'px');
      if (el.id === 'cancel-zone') el.classList.add('placed');
    } else {
      el.classList.add('moved'); el.style.right = r + 'px'; el.style.bottom = bottom + 'px';
    }
    return [r, bottom];
  },

  // ---- the Settings tab of the menu ----
  html() {
    const d = this.data, button = (k, label, on) => Aether.panel.button('set', k, label, on ? 'class="on"' : '');
    const row = (label, controls) => `<div class="row-line wrap"><b>${label}</b>${controls}</div>`;
    const toggle = (k, label, on) => row(label, button(k, on ? 'On' : 'Off', on));
    const slider = (path, label, min, max, step, value, unit = '%') =>
      `<label class="row-line slide"><b>${label}</b><input type="range" data-set="${path}" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}"><output>${this.show(value, unit)}</output></label>`;
    const K = Aether.keys, n = d.notify;
    const keys = !matchMedia('(any-pointer: fine)').matches ? '' : `<div class="detail"><b>Keyboard and mouse</b>
        <small>Click a key, then press the new one. Mouse buttons work too. Esc cancels. Arrow keys always move.</small>
        <div class="keys">${K.ACTIONS.map(([id, label]) => `<div class="row-line"><b>${label}</b>${button('key:' + id, K.waiting === id ? 'Press...' : K.label(id), K.waiting === id)}</div>`).join('')}</div>
        ${row('Default keys', button('keys-reset', 'Reset keys'))}</div>`;
    const full = document.documentElement.requestFullscreen
      ? row('Full screen', button('full', document.fullscreenElement ? 'Leave' : 'Enter')) + toggle('autoFull', 'Full screen when I start playing', d.autoFull)
      : '<small>This browser cannot go full screen. On iPhone, use Share, then Add to Home Screen.</small>';
    return `<p class="sync">${this.status}</p>
      <div class="detail"><b>Sound</b>${toggle('mute', 'Mute all', d.mute)}${slider('master', 'Master', 0, 1, 0.05, d.master)}${slider('music', 'Music', 0, 1, 0.05, d.music)}${slider('sfx', 'Effects', 0, 1, 0.05, d.sfx)}</div>
      <div class="detail"><b>Controls</b>
        ${row('Move, resize, fade or hide anything', button('layout', 'Edit layout'))}
        ${slider('size', 'All buttons: size', 0.5, 2, 0.05, d.size)}${slider('fade', 'All buttons: visibility', 0, 1, 0.05, d.fade)}
        ${slider('spacing', 'Default button spacing', 0.7, 1.5, 0.05, d.spacing)}
        ${row('Default controls', button('reset', 'Reset'))}</div>` + keys + `
      <div class="detail"><b>Notifications</b>
        ${slider('notify.size', 'Size', 0.7, 1.8, 0.1, n.size)}${slider('notify.op', 'Visibility', 0, 1, 0.05, n.op)}${slider('notify.secs', 'Seconds on screen', 1, 10, 0.5, n.secs, 's')}
        ${toggle('notify.quest', 'Quest notices', n.quest)}${toggle('notify.loot', 'Loot notices', n.loot)}${toggle('notify.level', 'Level up notices', n.level)}${toggle('notify.system', 'Other notices', n.system)}
        ${toggle('numbers', 'Combat numbers', d.numbers)}<small>Move them with Edit layout.</small></div>
      <div class="detail"><b>Display</b>${full}${toggle('shake', 'Screen shake', d.shake)}${toggle('map', 'Minimap and quest box', d.map)}</div>
      <div class="detail"><b>Testing</b>${toggle('debug', 'Collision boxes and FPS', d.debug)}${toggle('fingers', 'Show fingers detected', d.fingers)}</div>`;
  },
  show(value, unit) { return unit === '%' ? Math.round(value * 100) + '%' : value + unit; },

  set(path, value) {
    const keys = path.split('.'), last = keys.pop();
    keys.reduce((o, k) => o[k], this.data)[last] = value;
    this.store(); this.apply(); Aether.audio.volumes();
  },
  // A slider moved in the menu. Does not redraw the menu, so the drag is not lost.
  slide(input) {
    this.set(input.dataset.set, +input.value);
    input.nextElementSibling.textContent = this.show(+input.value, input.dataset.set === 'notify.secs' ? 's' : '%');
  },

  change(key) {
    const d = this.data;
    if (key === 'layout') return this.edit();
    if (key === 'full') return document.fullscreenElement ? Aether.fullscreen.leave() : Aether.fullscreen.enter();
    if (key.startsWith('key:')) { Aether.keys.waiting = key.slice(4); return; }
    if (key === 'keys-reset') { Aether.keys.reset(); this.store(); return; }
    if (key === 'reset') {
      const fresh = this.clean({});
      Object.assign(d, { layout: fresh.layout, ui: fresh.ui, stick: fresh.stick, size: 1, fade: 1, spacing: 1 });
    } else if (key.startsWith('notify.')) d.notify[key.slice(7)] = !d.notify[key.slice(7)];
    else if (typeof this.DEFAULTS[key] === 'boolean') d[key] = !d[key];
    this.store(); this.apply(); Aether.audio.volumes();
  },

  // ---- the layout editor: tap something to choose it, drag it to move it ----
  edit() {
    Aether.menu.toggle(false);
    this.editing = true;
    const before = JSON.stringify(this.data);
    document.body.classList.add('editing');
    const sheet = document.createElement('div'), box = document.createElement('div'), mark = document.createElement('div');
    sheet.id = 'layout'; box.id = 'editor'; mark.id = 'sel-mark';
    box.innerHTML = `<div class="ed-row"><select aria-label="What to change">${this.ITEMS.map(i => `<option value="${i.id}">${i.name}</option>`).join('')}</select>
      <button type="button" data-do="swap" aria-label="Move this panel">↕</button></div><div id="ed-controls"></div>
      <div class="ed-row"><button type="button" data-do="one">Reset this</button><button type="button" data-do="all">Reset all</button>
      <button type="button" data-do="cancel">Cancel</button><button type="button" data-do="save" class="on">Save</button></div>`;
    document.body.append(sheet, mark, box);
    const cancel = document.getElementById('cancel-zone'), toast = document.getElementById('toast');
    cancel.hidden = false;
    toast.textContent = 'Notifications appear here'; toast.hidden = false;
    let item = this.ITEMS[0];
    const elOf = i => document.getElementById(i.id);
    const outline = () => {
      const r = elOf(item).getBoundingClientRect();
      Object.assign(mark.style, { left: r.left - 3 + 'px', top: r.top - 3 + 'px', width: r.width + 6 + 'px', height: r.height + 6 + 'px' });
    };
    // The panel steps out of the way of whatever is being arranged.
    const SPOTS = ['', 'left', 'right', 'low', 'bottom'];
    const clear = () => {
      const a = elOf(item).getBoundingClientRect(), c = box.getBoundingClientRect();
      return a.right < c.left || a.left > c.right || a.bottom < c.top || a.top > c.bottom;
    };
    const dodge = () => { for (const spot of SPOTS) { box.className = spot; if (clear()) return; } box.className = ''; };
    const controls = () => {
      const d = this.data, bag = item.stick ? d.stick[item.stick] : item.notify ? d.notify : d.ui[item.id];
      const range = (k, label, min, max, unit = '%') => `<label class="slide"><b>${label}</b><input type="range" data-k="${k}" min="${min}" max="${max}" step="0.05" value="${bag[k]}" aria-label="${label}"><output>${this.show(bag[k], unit)}</output></label>`;
      const tick = (k, label, on) => `<label class="tick"><input type="checkbox" data-k="${k}" ${on ? 'checked' : ''}> ${label}</label>`;
      box.querySelector('#ed-controls').innerHTML = range('size', 'Size', 0.5, item.notify ? 1.8 : 2) + range('op', 'Visibility', 0, 1) +
        (item.stick ? range('sens', 'Sensitivity', 0.5, 2) + range('dead', 'Dead zone', 0, 0.5) + tick('fixed', 'Stays in one place', bag.fixed) : '') +
        (item.keep || item.notify ? '' : tick('shown', 'Shown', !bag.hide));
      for (const input of box.querySelectorAll('#ed-controls input')) input.oninput = () => {
        const k = input.dataset.k;
        if (input.type === 'checkbox') bag[k === 'shown' ? 'hide' : k] = k === 'shown' ? !input.checked : input.checked;
        else { bag[k] = +input.value; input.nextElementSibling.textContent = this.show(+input.value, '%'); }
        this.apply(); outline();
      };
      dodge(); outline();
    };
    const select = box.querySelector('select');
    const choose = id => { item = this.ITEMS.find(i => i.id === id); select.value = id; controls(); };
    select.onchange = () => choose(select.value);
    this.apply(); controls();

    let held = null;
    Aether.pointers.bind(sheet, {
      down: e => {
        if (held) return;
        const inside = i => { const el = elOf(i), r = el && el.getBoundingClientRect(); return r && r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
        const hit = inside(item) ? item : this.ITEMS.find(inside);
        if (!hit) return;
        if (hit !== item) choose(hit.id);
        const r = elOf(item).getBoundingClientRect();
        held = { id: e.pointerId, x: e.clientX, y: e.clientY, r: innerWidth - r.right, bottom: innerHeight - r.bottom };
      },
      move: e => {
        if (!held || e.pointerId !== held.id) return;
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4 && !held.moving) return;
        held.moving = true;
        const el = elOf(item), r = held.r - (e.clientX - held.x), b = held.bottom - (e.clientY - held.y);
        const at = item.stick ? [Math.max(0, Math.min(innerWidth - el.offsetWidth, r)), Math.max(0, Math.min(innerHeight - el.offsetHeight, b))] : this.place(el, r, b);
        this.data.layout[this.way()][item.id] = at;
        if (item.stick) Aether.touch.refresh();
        outline();
      },
      up: e => { if (held && e.pointerId === held.id) { held = null; dodge(); } }
    });
    const close = () => {
      this.editing = false;
      sheet.remove(); box.remove(); mark.remove(); cancel.hidden = true; toast.hidden = true;
      document.body.classList.remove('editing'); this.apply();
    };
    box.onclick = e => {
      const what = e.target.dataset && e.target.dataset.do;
      if (!what) return;
      if (what === 'swap') { box.className = SPOTS[(SPOTS.indexOf(box.className) + 1) % SPOTS.length]; return; }
      if (what === 'one' || what === 'all') {
        const fresh = this.clean({});
        if (what === 'all') Object.assign(this.data, { layout: fresh.layout, ui: fresh.ui, stick: fresh.stick, size: 1, fade: 1, spacing: 1,
          notify: { ...this.data.notify, op: 1, size: 1 } });
        else {
          delete this.data.layout[this.way()][item.id];
          if (item.stick) this.data.stick[item.stick] = fresh.stick[item.stick];
          else if (item.notify) Object.assign(this.data.notify, { op: 1, size: 1 });
          else this.data.ui[item.id] = fresh.ui[item.id];
        }
        this.apply(); controls();
      } else if (what === 'cancel') { this.data = JSON.parse(before); close(); }
      else { close(); this.store(); Aether.journal.toast('Layout saved.'); }
    };
  }
};

// Full screen needs a tap or click, so it is asked for right from the Play and Log in buttons.
Aether.fullscreen = {
  wanted: false,
  enter() {
    const el = document.documentElement;
    this.wanted = true;
    if (!el.requestFullscreen || document.fullscreenElement) return;
    el.requestFullscreen({ navigationUI: 'hide' }).then(() => {
      // Desktop: a short press of Esc then opens the menu; holding Esc still leaves full screen.
      if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']).catch(() => {});
    }).catch(() => this.offer());
  },
  leave() { this.wanted = false; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); this.offer(); },
  // Ask on the player's behalf when they have not switched it off.
  auto() { if (Aether.settings.data.autoFull && matchMedia('(pointer: coarse)').matches || Aether.settings.data.autoFull && innerWidth > 900) this.enter(); },
  // A small button to get back, if the browser refused or dropped full screen.
  offer() {
    const b = document.getElementById('full-btn');
    if (b) b.hidden = !(this.wanted && !document.fullscreenElement && document.documentElement.requestFullscreen && document.body.classList.contains('playing'));
  },
  init() {
    const b = document.createElement('button');
    b.id = 'full-btn'; b.type = 'button'; b.hidden = true; b.textContent = '⛶ Full screen';
    b.onclick = () => this.enter();
    document.body.appendChild(b);
    document.addEventListener('fullscreenchange', () => { this.offer(); window.dispatchEvent(new Event('resize')); });
    // The buttons that start a session.
    document.addEventListener('click', e => {
      if (e.target.closest && e.target.closest('#title-play, #guest-btn, #auth-form button[type="submit"], #login-btn, #confirm-yes')) this.auto();
    }, true);
  }
};

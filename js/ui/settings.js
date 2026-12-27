// Settings: saved in this browser, because button layout depends on the device.
Aether.settings = {
  KEY: 'aetherion.settings',
  BUTTONS: ['attack-btn', 'skill-0', 'skill-1', 'skill-2', 'dodge-btn', 'jump-btn', 'parry-btn', 'potion-btn', 'cancel-zone'],
  SIZES: [0.8, 0.9, 1, 1.15, 1.3], FADES: [0.45, 0.65, 0.85, 1],
  DEFAULTS: { size: 1, fade: 1, shake: true, numbers: true, map: true, debug: false, fingers: false, mute: false, music: 0.5, sfx: 0.7, master: 1 },

  init() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch { /* start fresh */ }
    this.data = { ...this.DEFAULTS, ...stored, layout: stored.layout || {} };
    window.addEventListener('resize', () => this.apply());
    this.apply();
  },
  store() { try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch { /* not kept */ } },
  // Portrait and landscape each keep their own button positions.
  way() { return innerWidth > innerHeight ? 'land' : 'port'; },

  apply() {
    const d = this.data, root = document.documentElement.style;
    root.setProperty('--k', d.size); root.setProperty('--fade', d.fade);
    document.body.classList.toggle('no-map', !d.map);
    Aether.menu.debug = d.debug; Aether.menu.fingers = d.fingers;
    const places = d.layout[this.way()] || {};
    for (const id of this.BUTTONS) {
      const b = document.getElementById(id), at = places[id];
      b.style.removeProperty('--r'); b.style.removeProperty('--b');
      if (id === 'cancel-zone') b.classList.toggle('placed', !!at);
      if (at) this.place(b, at[0], at[1]);
    }
  },
  // Keep a button on the screen, whatever size the screen is now.
  place(b, r, bottom) {
    const size = b.offsetWidth || 60;
    r = Math.round(Math.max(0, Math.min(innerWidth - size, r)));
    bottom = Math.round(Math.max(0, Math.min(innerHeight - size, bottom)));
    b.style.setProperty('--r', r + 'px'); b.style.setProperty('--b', bottom + 'px');
    return [r, bottom];
  },

  // The Settings tab of the menu.
  html() {
    const d = this.data, button = (k, label, on) => Aether.panel.button('set', k, label, on ? 'class="on"' : '');
    const row = (label, controls) => `<div class="row-line wrap"><b>${label}</b>${controls}</div>`;
    const toggle = (k, label) => row(label, button(k, d[k] ? 'On' : 'Off', d[k]));
    const K = Aether.keys;
    const keys = !matchMedia('(any-pointer: fine)').matches ? '' : `<div class="detail"><b>Keyboard and mouse</b>
        <small>Click a key, then press the new one. Mouse buttons work too. Esc cancels. Arrow keys always move.</small>
        <div class="keys">${K.ACTIONS.map(([id, label]) => `<div class="row-line"><b>${label}</b>${button('key:' + id, K.waiting === id ? 'Press...' : K.label(id), K.waiting === id)}</div>`).join('')}</div>
        ${row('Default keys', button('keys-reset', 'Reset keys'))}</div>`;
    const volume = (k, label) => row(`${label} ${Math.round(d[k] * 100)}%`, button(k + '-down', 'Quieter') + button(k + '-up', 'Louder'));
    const full = document.documentElement.requestFullscreen ? row('Full screen', button('full', document.fullscreenElement ? 'Leave' : 'Enter')) : '';
    return `<div class="detail"><b>Sound</b>${toggle('mute', 'Mute all')}${volume('master', 'Master')}${volume('music', 'Music')}${volume('sfx', 'Effects')}</div>` + keys + `<div class="detail"><b>Touch controls</b>
        ${row('Move buttons', button('layout', 'Edit layout'))}
        ${row(`Button size ${Math.round(d.size * 100)}%`, button('smaller', 'Smaller') + button('bigger', 'Bigger'))}
        ${row(`Button visibility ${Math.round(d.fade * 100)}%`, button('dimmer', 'Fainter') + button('brighter', 'Stronger'))}
        ${row('Default controls', button('reset', 'Reset'))}
        <small>The two sticks appear wherever your thumbs touch, so they do not need moving.</small></div>
      <div class="detail"><b>Display</b>
        ${full}${toggle('shake', 'Screen shake')}${toggle('numbers', 'Damage numbers')}${toggle('map', 'Minimap and quest box')}</div>
      <div class="detail"><b>Testing</b>
        ${toggle('debug', 'Collision boxes and FPS')}${toggle('fingers', 'Show fingers detected')}</div>`;
  },

  change(key) {
    const d = this.data, step = (list, value, by) => list[Math.max(0, Math.min(list.length - 1, list.indexOf(value) + by))];
    if (key === 'layout') return this.edit();
    if (key === 'full') { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); return; }
    const vol = key.match(/^(master|music|sfx)-(up|down)$/);
    if (vol) { d[vol[1]] = Math.round(Math.max(0, Math.min(1, d[vol[1]] + (vol[2] === 'up' ? 0.1 : -0.1))) * 10) / 10; this.store(); Aether.audio.volumes(); Aether.audio.play('loot'); return; }
    if (key.startsWith('key:')) { Aether.keys.waiting = key.slice(4); return; }
    if (key === 'keys-reset') { Aether.keys.reset(); return; }
    if (key === 'smaller' || key === 'bigger') d.size = step(this.SIZES, d.size, key === 'bigger' ? 1 : -1);
    else if (key === 'dimmer' || key === 'brighter') d.fade = step(this.FADES, d.fade, key === 'brighter' ? 1 : -1);
    else if (key === 'reset') { d.layout = {}; d.size = 1; d.fade = 1; }
    else if (key in this.DEFAULTS) d[key] = !d[key];
    this.store(); this.apply(); Aether.audio.volumes();
  },

  // Drag buttons around. A sheet over the game catches the finger, so nothing fires.
  edit() {
    Aether.menu.toggle(false);
    document.body.classList.add('editing');
    const sheet = document.createElement('div'), bar = document.createElement('div');
    sheet.id = 'layout'; bar.id = 'layout-bar';
    bar.innerHTML = '<span>Drag the buttons and Cancel. The world is still running.</span><button type="button">Reset</button><button type="button">Done</button>';
    document.body.append(sheet, bar);
    const cancel = document.getElementById('cancel-zone');
    cancel.hidden = false;
    if (!cancel.classList.contains('placed')) {
      const r = cancel.getBoundingClientRect();
      this.place(cancel, innerWidth - r.right, innerHeight - r.bottom);
      cancel.classList.add('placed');
    }
    let held = null;
    Aether.pointers.bind(sheet, {
      down: e => {
        if (held) return;
        const b = this.BUTTONS.map(id => document.getElementById(id)).find(el => {
          const r = el.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        });
        if (!b) return;
        const box = b.getBoundingClientRect();
        held = { b, id: e.pointerId, x: e.clientX, y: e.clientY, r: innerWidth - box.right, bottom: innerHeight - box.bottom };
      },
      move: e => {
        if (!held || e.pointerId !== held.id) return;
        const at = this.place(held.b, held.r - (e.clientX - held.x), held.bottom - (e.clientY - held.y));
        (this.data.layout[this.way()] ||= {})[held.b.id] = at;
      },
      up: e => { if (held && e.pointerId === held.id) { held = null; this.store(); } }
    });
    const [reset, done] = bar.querySelectorAll('button');
    reset.onclick = () => { delete this.data.layout[this.way()]; this.store(); this.apply(); };
    done.onclick = () => { sheet.remove(); bar.remove(); cancel.hidden = true; this.apply(); document.body.classList.remove('editing'); this.store(); };
  }
};

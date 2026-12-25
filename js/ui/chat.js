// The chat box. Messages are always added as plain text, never as HTML.
Aether.chat = {
  target: null,

  init() {
    const $ = id => document.getElementById(id);
    this.form = $('chat-form'); this.input = $('chat-input'); this.log = $('chat-log');
    this.channel = { box: $('chat-channel'), now: 'nearby',
      get value() { return this.now; },
      set value(v) { this.now = v; for (const b of this.box.children) b.classList.toggle('on', b.dataset.channel === v); } };
    this.channel.value = 'nearby';
    for (const b of this.channel.box.children) b.onclick = () => {
      this.channel.value = b.dataset.channel;
      const whisper = b.dataset.channel === 'whisper';
      this.input.placeholder = !whisper ? 'Say something' : this.target ? 'Whisper to ' + Aether.social.nameOf(this.target) : 'Pick a player in Social first';
      this.input.focus();
    }; this.noteEl = $('chat-note'); this.button = $('chat-btn');
    this.button.onclick = () => this.open();
    $('chat-close').onclick = () => this.close();
    this.form.onsubmit = async e => {
      e.preventDefault();
      const text = this.input.value;
      this.noteEl.textContent = await Aether.social.say(this.channel.value, text, this.target);
      if (!this.noteEl.textContent) this.input.value = '';
    };
    window.addEventListener('keydown', e => {
      if (Aether.keys.is('chat', e.code) && !e.repeat && this.form.hidden && document.body.classList.contains('playing') && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.open(); }
      if (e.code === 'Escape' && !this.form.hidden) { e.stopImmediatePropagation(); this.close(); }
    }, true);
  },

  open() {
    Aether.input.clear(); Aether.controls.clear();
    this.form.hidden = false; this.button.hidden = true;
    this.noteEl.textContent = Aether.social.ready() ? '' : 'Chat needs an online account.';
    this.input.focus();
    this.update();
  },
  close() { this.form.hidden = true; this.button.hidden = false; this.input.blur(); this.update(); },
  whisper(id) {
    this.target = id; this.channel.value = 'whisper'; this.open();
    this.input.placeholder = 'Whisper to ' + Aether.social.nameOf(id);
  },

  update() {
    if (!this.log) return;
    const open = !this.form.hidden, now = Date.now();
    const recent = Aether.social.messages.filter(m => open || now - m.at < 12000).slice(open ? -8 : -3);
    const marks = { nearby: '', party: '[Party] ', world: '[World] ', whisper: '[Whisper] ', system: '' };
    this.log.replaceChildren(...recent.map(m => {
      const line = document.createElement('div');
      line.className = m.channel;
      line.textContent = `${marks[m.channel]}${m.n}: ${m.t}`;
      return line;
    }));
    this.log.scrollTop = this.log.scrollHeight;
  }
};

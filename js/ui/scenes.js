// Story scenes: a few lines over a dark screen. Tap (or press any key) to continue.
Aether.scenes = {
  queue: [], el: null,
  get open() { return !!this.el; },

  // Shows a scene once per character.
  once(id) {
    const d = Aether.progress.data;
    if (!d || d.flags[id] || !Aether.sceneText[id]) return;
    d.flags[id] = 1;
    Aether.save.mark(true);
    this.queue.push(id);
    if (!this.el) this.next();
  },

  next() {
    const id = this.queue.shift();
    if (!id) return;
    const [title, lines] = Aether.sceneText[id];
    const el = this.el = document.createElement('div');
    el.id = 'scene';
    el.innerHTML = '<div><h2></h2><p></p><small>Tap to continue</small></div><button type="button">Skip</button>';
    el.querySelector('h2').textContent = title;
    const text = el.querySelector('p');
    let at = 0;
    text.textContent = lines[0];
    Aether.menu.talking();
    this.guard = setInterval(() => { Aether.debug.player.safe = 1.5; }, 200); // nothing can hit you mid-story
    Aether.debug.player.safe = 1.5;
    const opened = performance.now();
    const close = () => {
      clearInterval(this.guard);
      window.removeEventListener('keydown', key, true);
      el.remove(); this.el = null;
      if (this.queue.length) this.next(); else Aether.menu.toggle(false);
    };
    const advance = () => {
      if (performance.now() - opened < 350) return; // the tap that opened it does not skip it
      if (++at < lines.length) text.textContent = lines[at]; else close();
    };
    const key = e => { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) advance(); };
    window.addEventListener('keydown', key, true);
    el.addEventListener('click', e => { if (e.target.tagName === 'BUTTON') close(); else advance(); });
    document.body.appendChild(el);
  }
};

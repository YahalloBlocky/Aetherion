// Party bars, status effect chips, drifting lights on the title screen and Exit.
Aether.extras = {
  GEAR_LIMIT: 30,

  init() {
    const make = (id, parent = document.body) => { const el = document.createElement('div'); el.id = id; parent.append(el); return el; };
    this.buffs = make('buffs'); this.party = make('party');
    this.sparks = document.createElement('canvas'); this.sparks.id = 'title-sparks';
    document.getElementById('screen-title').prepend(this.sparks);
    this.motes = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.2, v: 0.012 + Math.random() * 0.03, w: Math.random() * 6 }));
    const exit = document.getElementById('title-exit');
    exit.onclick = () => {
      if (Aether.progress.data) Aether.save.mark(true);
      window.close(); // only works for windows the game opened itself
      setTimeout(() => { document.getElementById('title-note').textContent = 'You can close this tab now. Your progress is saved automatically while you play.'; }, 100);
    };
    setInterval(() => this.refresh(), 400);
    const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still) requestAnimationFrame(t => this.animate(t));
  },

  animate(t) {
    requestAnimationFrame(x => this.animate(x));
    const screen = this.sparks.parentElement;
    if (screen.hidden) return;
    const w = this.sparks.clientWidth, h = this.sparks.clientHeight;
    if (this.sparks.width !== w || this.sparks.height !== h) { this.sparks.width = w; this.sparks.height = h; }
    const g = this.sparks.getContext('2d');
    g.clearRect(0, 0, w, h);
    for (const m of this.motes) {
      const y = (((m.y - t / 1000 * m.v) % 1) + 1) % 1, x = m.x * w + Math.sin(t / 900 + m.w) * 14;
      g.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(t / 700 + m.w));
      g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(x, y * h, m.s, 0, Math.PI * 2); g.fill();
    }
  },

  effects() {
    const b = Aether.combat.buffs || {}, list = [], P = Aether.progress;
    const add = (name, color, time) => list.push({ name, color, time });
    if (b.guard) add('Guard', '#a9c6ff', b.guard.t);
    if (b.shield) add('Shield', '#63e0ff', b.shield.t);
    if (b.boost) add('Power up', '#ffb45e', b.boost.t);
    if (b.rush) add('Haste', '#8cffb0', b.rush.t);
    if (P.data && P.data.mark) add('Voidmark', '#d58bff');
    if (Aether.monsters.nightBoost()) add('Night: foes stronger, +50% EXP', '#9fb4ff');
    return list;
  },

  refresh() {
    if (!document.body.classList.contains('in-game') || !Aether.progress.data) return;
    const chips = this.effects().map(e => `<span style="border-color:${e.color};color:${e.color}">${e.name}${e.time ? ' ' + Math.ceil(e.time) + 's' : ''}</span>`).join('');
    if (chips !== this.lastChips) this.buffs.innerHTML = this.lastChips = chips;
    const S = Aether.social, safe = s => String(s).replace(/[&<>"]/g, '');
    const rows = S.members().filter(([id]) => id !== S.net.id).map(([id]) => {
      const o = S.online[id];
      const away = !o ? 'offline' : o.m !== S.net.map ? (Aether.maps[o.m] ? Aether.maps[o.m].name : 'away') : '';
      return `<div class="${away ? 'away' : ''}"><b>${safe(S.nameOf(id))}${o ? ' · ' + (Number(o.l) || 1) : ''}</b><i><u style="width:${o ? Math.max(0, Math.min(100, Number(o.h) || 0)) : 0}%"></u></i>${away ? `<small>${safe(away)}</small>` : ''}</div>`;
    }).join('');
    if (rows !== this.lastRows) this.party.innerHTML = this.lastRows = rows;
  },

  // Unequipped weapons and armor. Materials and quest items never count, so a
  // full bag can not block a quest.
  isGear(id) { const i = Aether.items[id]; return !!i && Aether.progress.SLOTS.includes(i.type); },
  gearCount() { const bag = Aether.progress.data.bag; return Object.keys(bag).filter(id => this.isGear(id)).reduce((n, id) => n + bag[id], 0); },
  roomFor(id) { return !this.isGear(id) || this.gearCount() < this.GEAR_LIMIT; },
  full() {
    if (Date.now() - (this.warned || 0) < 4000) return;
    this.warned = Date.now();
    Aether.journal.toast('Your bag holds ' + this.GEAR_LIMIT + ' pieces of gear. Sell, discard or bank some.');
  }
};

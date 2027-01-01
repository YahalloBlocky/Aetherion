// The bag: a grid of slots you can rearrange, with equipment slots beside it.
// Tap an item for its card. Drag (mouse), or press and hold then drag (touch), to move,
// equip, unequip or throw away.
Object.assign(Aether.panel, {
  SLOT_NAMES: { weapon: 'Weapon', head: 'Helmet', chest: 'Chest', hands: 'Gloves', legs: 'Legs', feet: 'Boots', accessory: 'Accessory' },
  SLOT_COUNT: 48,

  groupOf(item) { return ['head', 'chest', 'hands', 'legs', 'feet'].includes(item.type) ? 'armor' : item.type; },

  // Where each item sits in the grid. New items fill the first gap; used-up ones leave one.
  order() {
    const d = Aether.progress.data, bag = d.bag;
    const order = d.order = (Array.isArray(d.order) ? d.order : []).map(id => bag[id] ? id : '');
    for (const id in bag) if (bag[id] && !order.includes(id)) {
      const gap = order.indexOf('');
      if (gap < 0) order.push(id); else order[gap] = id;
    }
    while (order.length && !order[order.length - 1]) order.pop();
    return order;
  },

  sortBag() {
    const d = Aether.progress.data, rank = Object.keys(Aether.RARITY);
    this.sortBy = this.SORTS[(this.SORTS.indexOf(this.sortBy) + 1) % this.SORTS.length];
    d.order = this.order().filter(Boolean).sort((a, b) => { const x = Aether.items[a], y = Aether.items[b];
      return (this.sortBy === 'Rarity' ? rank.indexOf(y.rarity) - rank.indexOf(x.rarity) : this.sortBy === 'Type' ? x.type.localeCompare(y.type) : 0) || x.name.localeCompare(y.name); });
    Aether.save.mark(false);
  },

  cell(id, where, extra = '') {
    if (!id) return `<span class="slot empty" data-drop="${where}" ${extra}></span>`;
    const i = Aether.items[id], n = Aether.progress.data.bag[id];
    return `<button type="button" data-act="select" data-arg="${id}" data-drop="${where}" data-drag="${where}" data-item="${id}" class="slot${id === this.selected ? ' on' : ''}" style="border-color:${Aether.RARITY[i.rarity]}" aria-label="${i.name}">
      <img src="${Aether.icons.item(id)}" alt="">${where[0] === 'b' && n > 1 ? `<small>${n}</small>` : ''}</button>`;
  },

  inventory() {
    const P = Aether.progress, order = this.order(), all = this.filter === 'all';
    const worn = P.SLOTS.map(slot => {
      const id = P.data.equip[slot];
      return `<div class="worn" title="${this.SLOT_NAMES[slot]}">${this.cell(id, 'e:' + slot)}<small>${this.SLOT_NAMES[slot]}</small></div>`;
    }).join('');
    const count = Math.max(this.SLOT_COUNT, Math.ceil(order.length / 8) * 8);
    const shown = all ? Array.from({ length: count }, (_, i) => this.cell(order[i] || '', 'b:' + i))
      : order.map((id, i) => [id, i]).filter(([id]) => id && this.groupOf(Aether.items[id]) === this.filter).map(([id, i]) => this.cell(id, 'b:' + i));
    if (!all) while (shown.length < 24) shown.push('<span class="slot empty"></span>');
    if (this.selected && !P.data.bag[this.selected] && !Object.values(P.data.equip).includes(this.selected)) this.selected = null;
    if (this.discarding !== this.selected) this.discarding = null;
    const side = this.selected ? this.detail(Aether.items[this.selected])
      : '<div class="detail"><span>Tap an item to see it.</span><small>Drag to arrange or equip. On touch screens, press and hold first.</small></div>';
    return `<div class="chips filters">${Object.entries(this.FILTERS).map(([k, v]) => this.button('filter', k, v, k === this.filter ? 'class="on"' : '')).join('')}${this.button('sort', '', 'Sort: ' + this.sortBy)}</div>
      <div class="inv"><div class="wear">${worn}</div>
      <div class="pack"><div class="slots">${shown.join('')}</div>
        <p class="gold">● ${P.data.gold} gold · Gear ${Aether.extras.gearCount()}/${Aether.extras.GEAR_LIMIT}</p>
        <div class="trash" data-drop="trash">Drag here to throw away</div></div>${side}</div>`;
  },

  // Dropping one slot on another. from and to look like "b:3" or "e:head".
  drop(from, to, id) {
    const P = Aether.progress, item = Aether.items[id];
    const [a, i] = from.split(':'), [b, j] = (to || '').split(':');
    if (to === 'trash') {
      this.selected = id;
      if (item.type === 'quest') Aether.journal.toast('Quest items cannot be thrown away.');
      else if (a === 'e') Aether.journal.toast('Take it off first.');
      else { this.discarding = id; Aether.journal.toast('Tap "Tap again to throw away" to confirm.'); }
    } else if (a === 'b' && b === 'b') {
      const order = this.order();
      while (order.length <= Math.max(+i, +j)) order.push('');
      [order[+i], order[+j]] = [order[+j], order[+i]];
      Aether.save.mark(false);
    } else if (a === 'b' && b === 'e') {
      if (item.type !== j) Aether.journal.toast(item.name + ' does not go in the ' + this.SLOT_NAMES[j] + ' slot.');
      else if (P.level < (item.level || 1)) Aether.journal.toast(item.name + ' needs level ' + item.level + '.');
      else P.equipItem(id);
    } else if (a === 'e' && b === 'b') {
      P.unequip(i);
      const order = this.order(), at = order.indexOf(id);
      while (order.length <= +j) order.push('');
      if (at >= 0 && !order[+j]) [order[at], order[+j]] = ['', order[at]]; // land where it was dropped
    }
    this.render();
  },

  // A small card that follows the mouse.
  tip(id, x, y) {
    let tip = document.getElementById('tip');
    if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
    if (!id) { tip.hidden = true; return; }
    const item = Aether.items[id];
    tip.innerHTML = `<b style="color:${Aether.RARITY[item.rarity]}">${item.name}</b><small>${item.rarity} ${this.SLOT_NAMES[item.type] || item.type}${item.level ? ' · Lv ' + item.level : ''}</small>
      <span>${item.desc}</span><span>${this.statLine(item.stats)}</span>`;
    tip.hidden = false;
    tip.style.left = Math.min(x + 14, innerWidth - tip.offsetWidth - 6) + 'px';
    tip.style.top = Math.min(y + 14, innerHeight - tip.offsetHeight - 6) + 'px';
  },

  initDrag() {
    let held = null, timer = null;
    const slotAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-drop]'); };
    const lift = () => {
      held.live = true;
      held.ghost = document.createElement('img');
      held.ghost.src = Aether.icons.item(held.id); held.ghost.className = 'ghost';
      document.body.appendChild(held.ghost);
      this.tip(null);
    };
    const carry = (x, y) => {
      held.ghost.style.left = x + 'px'; held.ghost.style.top = y + 'px';
      const over = slotAt(x, y);
      if (held.over !== over) { held.over && held.over.classList.remove('over'); over && over.classList.add('over'); held.over = over; }
    };
    const end = (x, y, cancelled) => {
      clearTimeout(timer);
      const h = held; held = null;
      if (!h || !h.live) return false;
      h.ghost.remove();
      this.dragged = performance.now();
      const over = cancelled ? null : slotAt(x, y);
      if (over) this.drop(h.from, over.dataset.drop, h.id); else this.render();
      return true;
    };
    const start = (target, x, y) => {
      const el = target.closest && target.closest('[data-drag]');
      if (el) held = { from: el.dataset.drag, id: el.dataset.item, x, y };
      return !!el;
    };
    // Mouse: drag straight away.
    this.body.addEventListener('mousedown', e => { if (e.button === 0 && performance.now() - (this.touched || 0) > 800 && start(e.target, e.clientX, e.clientY)) e.preventDefault(); });
    window.addEventListener('mousemove', e => {
      if (held && !held.touch) {
        if (!held.live && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) lift();
        if (held.live) carry(e.clientX, e.clientY);
      } else if (!held && !this.el.hidden && performance.now() - (this.touched || 0) > 800) {
        const el = e.target.closest && e.target.closest('[data-item]');
        this.tip(el && el.dataset.item, e.clientX, e.clientY);
      }
    });
    window.addEventListener('mouseup', e => { if (held && !held.touch) end(e.clientX, e.clientY); });
    // Touch: hold first, so that swiping still scrolls.
    this.body.addEventListener('touchstart', e => {
      this.touched = performance.now(); this.tip(null);
      const t = e.changedTouches[0];
      if (held || !start(e.target, t.clientX, t.clientY)) return;
      held.touch = true; held.finger = t.identifier;
      timer = setTimeout(() => { if (held) { lift(); carry(held.x, held.y); } }, 230);
    }, { passive: true });
    this.body.addEventListener('touchmove', e => {
      const t = held && [...e.changedTouches].find(f => f.identifier === held.finger);
      if (!t) return;
      if (held.live) { e.preventDefault(); carry(t.clientX, t.clientY); }
      else if (Math.hypot(t.clientX - held.x, t.clientY - held.y) > 10) { clearTimeout(timer); held = null; }
    }, { passive: false });
    for (const type of ['touchend', 'touchcancel'])
      this.body.addEventListener(type, e => {
        const t = held && [...e.changedTouches].find(f => f.identifier === held.finger);
        if (t && end(t.clientX, t.clientY, type === 'touchcancel')) e.preventDefault();
      }, { passive: false });
    this.body.addEventListener('contextmenu', e => e.preventDefault());
  }
});

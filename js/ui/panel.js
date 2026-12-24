// Status, Inventory, Equipment and Skills screens.
Aether.panel = {
  tab: 'status', filter: 'all', selected: null,
  FILTERS: { all: 'All', weapon: 'Weapons', armor: 'Armor', accessory: 'Accessories', consumable: 'Consumables', material: 'Materials', quest: 'Quest Items' },

  init() {
    try { this.values = localStorage.getItem('aetherion.values') === '1'; } catch { this.values = false; }
    this.el = document.getElementById('panel');
    this.body = document.getElementById('panel-body');
    this.el.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const P = Aether.progress, arg = b.dataset.arg, J = Aether.journal, S = Aether.social;
      const actions = {
        close: () => Aether.menu.toggle(false),
        tab: () => { this.tab = arg; this.selected = null; },
        filter: () => { this.filter = arg; this.selected = null; },
        select: () => { this.selected = arg; },
        equip: () => P.equipItem(arg), unequip: () => P.unequip(arg),
        use: () => P.use(arg), sell: () => P.sell(arg),
        stat: () => P.spendStat(arg), skill: () => P.upgradeSkill(arg),
        values: () => { this.values = !this.values; try { localStorage.setItem('aetherion.values', this.values ? '1' : '0'); } catch { /* fine */ } },
        buy: () => P.buy(arg), craft: () => P.craft(arg), rest: () => P.rest(Aether.multiplayer.map),
        accept: () => J.accept(arg), finish: () => J.finish(arg),
        invite: () => S.invite(arg), friend: () => S.addFriend(arg), unfriend: () => S.removeFriend(arg),
        friendyes: () => S.answerFriend(arg, true), friendno: () => S.answerFriend(arg, false),
        join: () => S.answerInvite(arg, true), nojoin: () => S.answerInvite(arg, false),
        leaveparty: () => S.leaveParty(), block: () => S.block(arg), report: () => S.report(arg),
        whisper: () => { Aether.menu.toggle(false); Aether.chat.whisper(arg); }
      };
      actions[b.dataset.act]();
      if (b.dataset.act !== 'close' && b.dataset.act !== 'whisper') this.render();
    });
  },

  open(tab) { this.tab = tab; this.selected = null; this.el.hidden = false; this.body.scrollTop = 0; this.render(); },
  // Something changed elsewhere (friends, party, invites).
  refresh() { if (this.el && !this.el.hidden && this.tab === 'social') this.render(); },
  // Player names come from other people, so never insert them as HTML.
  safe(text) { return String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); },
  close() { this.el.hidden = true; },

  button(act, arg, label, extra = '') { return `<button type="button" data-act="${act}" data-arg="${arg}" ${extra}>${label}</button>`; },
  statLine(stats) { return Object.entries(stats || {}).map(([k, v]) => k.toUpperCase() + ' +' + v).join(', '); },

  TABS: { status: 'Status', inventory: 'Inventory', equipment: 'Equipment', skills: 'Skills', quests: 'Quests', map: 'Map', bestiary: 'Bestiary', social: 'Social' },

  render() {
    const tabs = this.tab === 'npc' ? [] : Object.keys(this.TABS);
    document.getElementById('panel-tabs').innerHTML = tabs.map(t =>
      this.button('tab', t, this.TABS[t], t === this.tab ? 'class="on"' : '')).join('') + this.button('close', '', '✕ Close');
    this.body.innerHTML = this[this.tab]();
  },

  status() {
    const P = Aether.progress, s = P.current, d = P.data;
    const type = P.weaponType(), show = this.values;
    return `<p><b>Lv ${P.level} ${P.className()}</b> · EXP ${d.exp}/${P.expNeeded()} · Gold ${d.gold}</p>
      <p>${P.className()} mastery ${P.masteryLevel()} (+${P.masteryLevel(type) - 1}% damage) · Stat points: <b>${d.statPoints}</b>${d.mark ? ' · <span class="down">Voidmark curse</span>' : ''}</p>
      <div class="chips">${this.button('values', '', show ? 'Hide values' : 'Show values', show ? 'class="on"' : '')}</div>
      <div class="grid2">${P.STATS.map(k => `<div class="row-line"><b>${P.NAMES[k]} · Lv ${1 + (d.points[k] || 0)}<small>${show ? 'Value ' + s[k] + ' · ' : ''}${P.HELP[k]}</small></b>
        ${this.button('stat', k, '+', d.statPoints ? '' : 'disabled')}</div>`).join('')}</div>
      ${show ? `<p>From level and gear: ATK ${s.atk} · DEF ${s.def} · MATK ${s.matk} · MDEF ${s.mdef}</p>` : ''}`;
  },

  inventory() {
    const P = Aether.progress;
    const group = item => ['head', 'chest', 'legs', 'feet'].includes(item.type) ? 'armor' : item.type;
    const ids = Object.keys(P.data.bag).filter(id => this.filter === 'all' || group(Aether.items[id]) === this.filter);
    if (!ids.includes(this.selected)) this.selected = null;
    let html = `<div class="chips">${Object.entries(this.FILTERS).map(([k, v]) => this.button('filter', k, v, k === this.filter ? 'class="on"' : '')).join('')}</div>`;
    if (this.selected) html += this.detail(Aether.items[this.selected]);
    html += `<div class="items">${ids.map(id => { const i = Aether.items[id];
      return this.button('select', id, `${i.name}<small>x${P.data.bag[id]}</small>`, `class="item${id === this.selected ? ' on' : ''}" style="border-color:${Aether.RARITY[i.rarity]}"`); }).join('') || '<p>Nothing here yet.</p>'}</div>`;
    return html + `<p>Gold: ${P.data.gold}</p>`;
  },

  detail(item) {
    const P = Aether.progress;
    let compare = '';
    if (P.SLOTS.includes(item.type)) {
      const now = P.stats(), then = P.stats({ ...P.data.equip, [item.type]: item.id });
      compare = P.SHOWN.filter(k => now[k] !== then[k]).map(k =>
        `<span class="${then[k] > now[k] ? 'up' : 'down'}">${k.toUpperCase()} ${now[k]} → ${then[k]}</span>`).join(' ') || 'No stat change';
    }
    const cls = item.weapon ? ' · Class: ' + Aether.CLASS_BY_WEAPON[item.weapon] : '';
    return `<div class="detail"><b style="color:${Aether.RARITY[item.rarity]}">${item.name}</b>
      <small>${item.rarity} ${item.type}${cls}${item.level ? ' · needs Lv ' + item.level : ''}</small>
      <span>${item.desc} ${this.statLine(item.stats)}</span><span>${compare}</span>
      <div class="chips">
        ${P.SLOTS.includes(item.type) ? this.button('equip', item.id, 'Equip', P.level < (item.level || 1) ? 'disabled' : '') : ''}
        ${item.type === 'consumable' ? this.button('use', item.id, 'Use') : ''}
        ${item.type !== 'quest' ? this.button('sell', item.id, 'Sell for ' + item.price) : ''}
      </div></div>`;
  },

  equipment() {
    const P = Aether.progress;
    return `<p><b>${P.className()}</b>. Change your weapon to change class. Mastery is kept.</p>` + P.SLOTS.map(slot => {
      const item = Aether.items[P.data.equip[slot]];
      return `<div class="row-line"><span>${slot}</span><b style="color:${item ? Aether.RARITY[item.rarity] : '#888'}">${item ? item.name : 'empty'}</b>
        <small>${item ? this.statLine(item.stats) : ''}</small>${item ? this.button('unequip', slot, 'Remove') : ''}</div>`;
    }).join('') + '<p>To equip something, pick it in Inventory.</p>';
  },

  skills() {
    const P = Aether.progress;
    const text = { lance: 'Piercing line. Uses MATK.', burst: 'Delayed blast where you aim. Uses MATK.', nova: 'Hits all around you. Uses MATK.' };
    return `<p>Skill points: <b>${P.data.skillPoints}</b>. These three belong to every class for now.</p>` +
      Aether.skillSlots.map(id => {
        const s = Aether.skills[id], rank = P.data.skills[id], need = P.upgradeCost(id).level;
        return `<div class="detail"><b>${s.name} · rank ${rank}/5</b><small>${text[id]}</small>
          <span>Damage ${Math.round(s.damage * (1 + 0.12 * (rank - 1)))} · ${s.mp} MP · ${s.cooldown}s cooldown</span>
          ${rank < 5 ? this.button('skill', id, `Upgrade: +12% damage (1 point, Lv ${need})`, P.data.skillPoints && P.level >= need ? '' : 'disabled') : '<span>Max rank</span>'}</div>`;
      }).join('');
  }
};

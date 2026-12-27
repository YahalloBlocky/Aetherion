// Status, Inventory, Equipment and Skills screens.
Aether.panel = {
  tab: 'status', filter: 'all', selected: null,
  SORTS: ['Type', 'Rarity', 'Name'], sortBy: 'Type', discarding: null,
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
        questtab: () => { this.questTab = arg; },
        track: () => { Aether.settings.data.track = arg; Aether.settings.store(); },
        sort: () => { this.sortBy = this.SORTS[(this.SORTS.indexOf(this.sortBy) + 1) % this.SORTS.length]; },
        discard: () => { // two taps, so nothing is lost by accident
          if (this.discarding !== arg) this.discarding = arg;
          else { this.discarding = null; delete P.data.bag[arg]; P.changed(true); }
        },
        stat: () => P.spendStat(arg), skill: () => P.upgradeSkill(arg),
        learn: () => P.learn(arg), passive: () => P.learnPassive(),
        slot: () => { const [n, id] = arg.split(':'); P.setSlot(+n, id); },
        values: () => { this.values = !this.values; try { localStorage.setItem('aetherion.values', this.values ? '1' : '0'); } catch { /* fine */ } },
        deposit: () => P.deposit(arg), withdraw: () => P.withdraw(arg),
        buy: () => P.buy(arg), craft: () => P.craft(arg), rest: () => P.rest(Aether.multiplayer.map),
        accept: () => J.accept(arg), finish: () => J.finish(arg),
        invite: () => S.invite(arg), friend: () => S.addFriend(arg), unfriend: () => S.removeFriend(arg),
        friendyes: () => S.answerFriend(arg, true), friendno: () => S.answerFriend(arg, false),
        set: () => Aether.settings.change(arg),
        turn: () => { this.dollDir = (this.dollDir + 1) % 4; },
        editlook: () => { this.editLook = !this.editLook; },
        lookprev: () => P.changeLook(arg, -1), looknext: () => P.changeLook(arg, 1),
        join: () => S.answerInvite(arg, true), nojoin: () => S.answerInvite(arg, false),
        leaveparty: () => S.leaveParty(), block: () => S.block(arg), report: () => S.report(arg),
        chat: () => { Aether.menu.toggle(false); Aether.dialogue.open(this.who); },
        whisper: () => { Aether.menu.toggle(false); Aether.chat.whisper(arg); }
      };
      actions[b.dataset.act]();
      if (!['close', 'whisper', 'chat'].includes(b.dataset.act)) this.render();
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

  TABS: { status: 'Status', inventory: 'Inventory', equipment: 'Equipment', skills: 'Skills', quests: 'Quests', map: 'Map', bestiary: 'Bestiary', social: 'Social', settings: 'Settings' },

  render() {
    const tabs = this.tab === 'npc' || this.tab === 'bank' ? [] : Object.keys(this.TABS);
    document.getElementById('panel-tabs').innerHTML = tabs.map(t =>
      this.button('tab', t, `<img src="${Aether.icons.menu(t)}" alt="">` + this.TABS[t], t === this.tab ? 'class="on"' : '')).join('');
    this.body.innerHTML = this[this.tab]();
    const bar = document.getElementById('panel-tabs'), on = bar.querySelector('.on');
    if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - bar.clientWidth / 2);
  },

  bank() {
    const d = Aether.progress.data;
    const rows = (from, act, label) => Object.entries(from).filter(([id, n]) => n && Aether.items[id].type !== 'quest').map(([id, n]) => { const i = Aether.items[id];
      return `<div class="row-line"><img class="icon" src="${Aether.icons.item(id)}" alt="" style="border-color:${Aether.RARITY[i.rarity]}"><b style="color:${Aether.RARITY[i.rarity]}">${i.name}<small>x${n}</small></b>${this.button(act, id, label)}</div>`; }).join('') || '<p>Nothing here.</p>';
    return `<div class="chips">${this.button('chat', '', '&lsaquo; Back to ' + this.who.name)}</div>
      <p><b>In your vault</b></p><div class="grid2">${rows(d.bank, 'withdraw', 'Take')}</div>
      <p><b>In your bag</b></p><div class="grid2">${rows(d.bag, 'deposit', 'Store')}</div>`;
  },

  status() {
    const P = Aether.progress, s = P.current, d = P.data;
    const type = P.weaponType(), show = this.values;
    return `<p><b>Lv ${P.level} ${P.className()}</b> · EXP ${d.exp}/${P.expNeeded()} · Gold ${d.gold}</p>
      <p>${P.weaponName()} mastery ${P.masteryLevel()} (+${P.masteryLevel(type) - 1}% damage) · Stat points: <b>${d.statPoints}</b>${d.mark ? ' · <span class="down">Voidmark curse</span>' : ''}</p>
      <div class="chips">${this.button('values', '', show ? 'Hide values' : 'Show values', show ? 'class="on"' : '')}</div>
      <div class="grid2">${P.STATS.map(k => `<div class="row-line"><img class="stat" src="${Aether.icons.stat(k)}" alt=""><b>${P.NAMES[k]} · Lv ${1 + (d.points[k] || 0)}<small>${show ? 'Value ' + s[k] + ' · ' : ''}${P.HELP[k]}</small></b>
        ${this.button('stat', k, '+', d.statPoints ? '' : 'disabled')}</div>`).join('')}</div>
      ${show ? `<p>From level and gear: ATK ${s.atk} · DEF ${s.def} · MATK ${s.matk} · MDEF ${s.mdef}</p>` : ''}`;
  },

  inventory() {
    const P = Aether.progress;
    const group = item => ['head', 'chest', 'legs', 'feet'].includes(item.type) ? 'armor' : item.type;
    const ids = Object.keys(P.data.bag).filter(id => this.filter === 'all' || group(Aether.items[id]) === this.filter);
    if (!ids.includes(this.selected)) this.selected = null;
    if (this.discarding !== this.selected) this.discarding = null;
    const rank = Object.keys(Aether.RARITY);
    ids.sort((a, b) => { const x = Aether.items[a], y = Aether.items[b];
      return (this.sortBy === 'Rarity' ? rank.indexOf(y.rarity) - rank.indexOf(x.rarity) : this.sortBy === 'Type' ? x.type.localeCompare(y.type) : 0) || x.name.localeCompare(y.name); });
    let html = `<div class="chips">${Object.entries(this.FILTERS).map(([k, v]) => this.button('filter', k, v, k === this.filter ? 'class="on"' : '')).join('')}${this.button('sort', '', 'Sort: ' + this.sortBy)}</div>`;
    const slots = ids.map(id => { const i = Aether.items[id];
      return this.button('select', id, `<img src="${Aether.icons.item(id)}" alt="${i.name}">${P.data.bag[id] > 1 ? `<small>${P.data.bag[id]}</small>` : ''}`,
        `class="slot${id === this.selected ? ' on' : ''}" style="border-color:${Aether.RARITY[i.rarity]}" title="${i.name}"`); }).join('') +
      '<span class="slot empty"></span>'.repeat(Math.max(0, 24 - ids.length));
    const side = this.selected ? this.detail(Aether.items[this.selected]) : '<div class="detail"><span>Tap an item to see it.</span></div>';
    return html + `<div class="bag"><div><div class="slots">${slots}</div><p class="gold">● ${P.data.gold} gold · Gear ${Aether.extras.gearCount()}/${Aether.extras.GEAR_LIMIT}</p></div>${side}</div>`;
  },

  detail(item) {
    const P = Aether.progress;
    let compare = '';
    if (P.SLOTS.includes(item.type)) {
      const now = P.stats(), then = P.stats({ ...P.data.equip, [item.type]: item.id });
      compare = P.SHOWN.filter(k => now[k] !== then[k]).map(k =>
        `<span class="${then[k] > now[k] ? 'up' : 'down'}">${k.toUpperCase()} ${now[k]} → ${then[k]}</span>`).join(' ') || 'No stat change';
    }
    const cls = item.weapon ? ' · ' + Aether.WEAPON_NAMES[item.weapon] + ' weapon, mastery ' + P.masteryLevel(item.weapon) : '';
    return `<div class="detail"><img class="big" src="${Aether.icons.item(item.id)}" alt="" style="border-color:${Aether.RARITY[item.rarity]}"><b style="color:${Aether.RARITY[item.rarity]}">${item.name}</b>
      <small>${item.rarity} ${item.type}${cls}${item.level ? ' · needs Lv ' + item.level : ''}</small>
      <span>${item.desc} ${this.statLine(item.stats)}</span><span>${compare}</span>
      <div class="chips">
        ${P.SLOTS.includes(item.type) ? this.button('equip', item.id, 'Equip', P.level < (item.level || 1) ? 'disabled' : '') : ''}
        ${item.type === 'consumable' ? this.button('use', item.id, 'Use') : ''}
        ${item.type !== 'quest' ? this.button('sell', item.id, 'Sell for ' + item.price) : ''}
        ${item.type !== 'quest' ? this.button('discard', item.id, this.discarding === item.id ? 'Tap again to throw away' : 'Discard', this.discarding === item.id ? 'class="danger"' : '') : ''}
      </div></div>`;
  },

  dollDir: 0, editLook: false,
  LOOK_NAMES: { body: 'Body', skin: 'Skin', hairStyle: 'Hairstyle', hair: 'Hair color', eyes: 'Eyes', outfit: 'Clothing', shirt: 'Top color', pants: 'Pants color', accessory: 'Accessory', trim: 'Accessory color' },

  equipment() {
    const P = Aether.progress;
    const used = Object.keys(P.data.mastery).filter(k => P.data.mastery[k] > 0)
      .map(k => Aether.WEAPON_NAMES[k] + ' ' + P.masteryLevel(k)).join(' · ');
    const slots = P.SLOTS.map(slot => {
      const item = Aether.items[P.data.equip[slot]];
      return `<div class="row-line slim">${item ? `<img class="icon" src="${Aether.icons.item(item.id)}" alt="" style="border-color:${Aether.RARITY[item.rarity]}">` : '<i class="icon"></i>'}
        <b style="color:${item ? Aether.RARITY[item.rarity] : '#8a93b0'}">${item ? item.name : 'No ' + slot}<small>${item ? this.statLine(item.stats) : 'Pick one in Inventory'}</small></b>
        ${item ? this.button('unequip', slot, 'Remove') : ''}</div>`;
    }).join('');
    const look = P.data.look || P.character.appearance;
    const options = Object.entries(Aether.lookOptions).map(([key, choices]) => {
      const choice = choices.find(c => c.value === look[key]) || choices[0];
      return `<div class="option"><span>${this.LOOK_NAMES[key]}</span>${this.button('lookprev', key, '&lt;')}
        <output>${choice.value[0] === '#' ? `<i style="background:${choice.value}"></i>` : ''}<b>${choice.label}</b></output>${this.button('looknext', key, '&gt;')}</div>`;
    }).join('');
    this.animateDoll();
    return `<div class="outfit">
      <div class="doll"><canvas id="doll" width="160" height="208"></canvas>
        ${this.button('turn', '', 'Turn')}${this.button('editlook', '', this.editLook ? 'Show gear' : 'Change look', this.editLook ? 'class="on"' : '')}</div>
      <div class="doll-side">${this.editLook ? options : `<p><b>${P.className()}</b> · Mastery: ${used || 'none yet'}</p>` + slots}</div></div>`;
  },

  // The character breathes and turns on the Equipment screen.
  animateDoll() {
    if (this.dollTimer) return;
    let frame = 0;
    const draw = () => {
      const canvas = document.getElementById('doll');
      if (!canvas || this.el.hidden || this.tab !== 'equipment') { clearInterval(this.dollTimer); this.dollTimer = null; return; }
      const g = canvas.getContext('2d'), dir = ['down', 'left', 'up', 'right'][this.dollDir];
      g.clearRect(0, 0, 160, 208);
      g.drawImage(Aether.sprites.get(Aether.progress.player.sheet, dir, 'idle', frame++ % 4), 0, 0);
    };
    this.dollTimer = setInterval(draw, 280);
    setTimeout(draw, 0);
  },

  skills() {
    const P = Aether.progress, cls = Aether.classes[P.data.cls], slots = P.slots, now = P.weaponType();
    const card = id => {
      const s = Aether.skills[id], have = P.learned(id), rank = P.data.skills[id] || 1, at = slots.indexOf(id);
      const up = s.weapon ? 1 : 1 + 0.12 * (rank - 1);
      const power = s.damage ? `Damage ${Math.round(s.damage * up)}${s.hits ? ' x' + s.hits : ''} · ` : s.heal ? `Heal ${Math.round(s.heal * up)} · ` : s.shield ? `Shield ${Math.round(s.shield * up)} · ` : '';
      let foot = '';
      if (!have) foot = s.weapon ? `<span class="down">Locked: ${P.weaponName(s.weapon)} mastery ${s.mastery} (now ${P.masteryLevel(s.weapon)})</span>`
        : s.quest ? `<span class="down">Locked: ${cls.name} trial from Bren (Lv 12)</span>`
          : this.button('learn', id, `Learn (1 point, Lv ${s.learn})`, P.data.skillPoints && P.level >= s.learn ? '' : 'disabled');
      else if (!P.usable(id)) foot = `<span class="down">Not usable with ${P.weaponName()}</span>`;
      else {
        foot = `<div class="chips put"><small>Button</small>${[0, 1, 2].map(n => this.button('slot', n + ':' + id, n + 1, at === n ? 'class="on"' : '')).join('')}`;
        if (!s.weapon && (s.damage || s.heal || s.shield)) {
          const need = P.upgradeCost(id).level;
          foot += rank < 5 ? this.button('skill', id, `+12% (Lv ${need})`, P.data.skillPoints && P.level >= need ? '' : 'disabled') : '<small>Max rank</small>';
        }
        foot += '</div>';
      }
      return `<div class="detail skillcard${have ? '' : ' locked'}"><b style="color:${s.color}">${s.name}${have && !s.weapon && rank > 1 ? ' · rank ' + rank : ''}</b>
        <small>${s.desc}</small><small>${power}${s.mp} MP · ${s.cooldown}s${s.weapon ? ' · ' + P.weaponName(s.weapon) + ' skill' : s.weapons ? ' · ' + s.weapons.map(w => Aether.WEAPON_NAMES[w]).join(' or ') : ' · any weapon'}</small>${foot}</div>`;
    };
    const passive = cls.passive;
    const others = Object.keys(Aether.WEAPON_NAMES).filter(w => w !== now).map(w => {
      const next = P.weaponSkills(w).map(id => Aether.skills[id]).map(k => `${k.name} (${k.mastery})`).join(', ');
      return `<div class="row-line slim"><b>${P.weaponName(w)} · mastery ${P.masteryLevel(w)}<small>${next}</small></b></div>`;
    }).join('');
    return `<p>Skill points: <b>${P.data.skillPoints}</b> · Buttons: ${slots.map((id, n) => `${n + 1}. ${id ? Aether.skills[id].name : 'empty'}`).join(' · ')}</p>
      <p><b>${P.weaponName()} skills</b> · mastery ${P.masteryLevel()}. Mastery grows when you hit monsters.</p>
      <div class="cards">${P.weaponSkills().map(card).join('')}</div>
      <p><b>${cls.name} skills</b></p><div class="cards">${P.classSkills().map(card).join('')}
        <div class="detail skillcard${P.data.passive ? '' : ' locked'}"><b>${passive.name} (passive)</b><small>${passive.desc}. Always on, with any weapon.</small>
          ${P.data.passive ? '<small class="up">Learned</small>' : this.button('passive', '', `Learn (1 point, Lv ${passive.level})`, P.data.skillPoints && P.level >= passive.level ? '' : 'disabled')}</div></div>
      <p><b>Other weapons</b> · skill (mastery needed). Mastery 10 gives a permanent bonus while held.</p>${others}`;
  },

  settings() { return Aether.settings.html(); }
};

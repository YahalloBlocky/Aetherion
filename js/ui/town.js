// The extra screens: talking to people, quests, world map, bestiary and social.
Object.assign(Aether.panel, {
  talk(npc) {
    this.who = npc;
    this.line = npc.lore ? npc.lines.join('</p><p>') : npc.lines[Math.floor(Math.random() * npc.lines.length)];
    Aether.journal.event('talk', npc.id);
    Aether.menu.show('npc');
  },

  questCard(id, action) {
    const q = Aether.quests[id], r = q.reward, J = Aether.journal;
    const reward = [r.exp && r.exp + ' EXP', r.gold && r.gold + ' gold', ...Object.entries(r.items || {}).map(([k, n]) => Aether.items[k].name + (n > 1 ? ' x' + n : ''))].filter(Boolean).join(', ');
    const progress = action ? '' : q.goals.map((g, i) => J.count(id, i) + '/' + g.n).join(' · ');
    return `<div class="detail"><b>${q.title}</b><small>${q.category} quest ${progress}</small><span>${q.desc}</span><small>Reward: ${reward}</small>
      ${action ? this.button(action, id, action === 'accept' ? 'Accept' : 'Complete quest') : ''}</div>`;
  },

  npc() {
    const n = this.who, P = Aether.progress, J = Aether.journal;
    let html = `<p><b>${n.name}</b> · ${n.title}</p><p>${this.line}</p>`;
    html += J.turnIns(n.id).map(id => this.questCard(id, 'finish')).join('');
    html += J.offers(n.id).map(id => this.questCard(id, 'accept')).join('');
    html += Object.keys(Aether.quests).filter(id => Aether.quests[id].giver === n.id && J.state(id) === 'active' && !J.ready(id)).map(id => this.questCard(id)).join('');
    if (n.inn) html += `<div class="chips">${this.button('rest', '', 'Rest and set respawn here')}</div>`;
    const row = (id, label, act, ok, extra = '') => { const i = Aether.items[id];
      return `<div class="row-line"><b style="color:${Aether.RARITY[i.rarity]}">${i.name}<small>${this.statLine(i.stats) || i.desc}${i.level ? ' · Lv ' + i.level : ''}${extra}</small></b>${this.button(act, id, label, ok ? '' : 'disabled')}</div>`; };
    if (n.shop) html += `<p>Gold: <b>${P.data.gold}</b></p><div class="grid2">${n.shop.map(id => row(id, P.buyPrice(id) + 'g', 'buy', P.data.gold >= P.buyPrice(id), ' · have ' + (P.data.bag[id] || 0))).join('')}</div><p>Sell things from your Inventory.</p>`;
    if (n.smith) html += `<p>Gold: <b>${P.data.gold}</b></p><div class="grid2">${n.smith.map(id => { const r = Aether.recipes[id];
      return row(id, 'Forge', 'craft', P.canCraft(id), ' · needs ' + Object.entries(r.need).map(([k, c]) => `${Aether.items[k].name} ${P.data.bag[k] || 0}/${c}`).join(', ') + ', ' + r.gold + 'g'); }).join('')}</div>`;
    return html;
  },

  quests() {
    const J = Aether.journal, ids = Object.keys(Aether.quests);
    const active = ids.filter(id => J.state(id) === 'active'), done = ids.filter(id => J.state(id) === 'done');
    return `<p><b>Active</b></p>${active.map(id => this.questCard(id)).join('') || '<p>None. Look for ! above people.</p>'}
      <p><b>Completed</b> (${done.length})</p>${done.map(id => `<div class="row-line"><b>${Aether.quests[id].title}<small>${Aether.quests[id].category}</small></b></div>`).join('')}`;
  },

  map() {
    const seen = Aether.progress.data.seen, here = Aether.multiplayer.map;
    const known = id => seen[id] || Object.entries(Aether.maps).some(([other, m]) => seen[other] && Object.values(m.exits).includes(id));
    const cells = Object.entries(Aether.maps).filter(([id]) => known(id)).map(([id, m]) =>
      `<div class="place${seen[id] ? '' : ' unknown'}${id === here ? ' here' : ''}" style="grid-column:${m.at[0] + 1};grid-row:${m.at[1] + 2}">
        ${seen[id] ? m.name : '???'}${id === here ? '<small>You are here</small>' : m.safe && seen[id] ? '<small>Village</small>' : ''}</div>`).join('');
    return `<p>Discovered ${Object.keys(seen).length} of ${Object.keys(Aether.maps).length}. North is up.</p><div class="world">${cells}</div>`;
  },

  bestiary() {
    const beast = Aether.progress.data.beast;
    return `<div class="grid2">${Object.entries(Aether.monsterTypes).map(([id, t]) => {
      const b = beast[id];
      if (!b) return '<div class="detail"><b>???</b><small>Not yet encountered</small></div>';
      return `<div class="detail"><b>${t.name}</b><small>Lv ${t.level}${t.boss ? ' · Boss' : t.unique ? ' · Unique' : t.elite ? ' · Elite' : ''} · ${t.habitat}</small>
        <small>Encountered ${b.s} · Defeated ${b.k}</small>
        <span>${b.k ? t.lore : 'Defeat it to learn more.'}</span>
        <small>Drops: ${b.k >= 3 ? t.drops.filter(d => d[0] !== 'gold').map(d => Aether.items[d[0]].name).join(', ') : '??? (defeat 3)'}</small></div>`;
    }).join('')}</div>`;
  },

  social() {
    const S = Aether.social, net = Aether.multiplayer;
    if (!S.ready()) return '<p>Chat, party and friends need an online account. They do not work as a guest, or before Firebase is set up.</p>';
    const safe = t => this.safe(t), place = id => { const o = S.online[id]; return o ? Aether.maps[o.m] ? Aether.maps[o.m].name : 'online' : 'offline'; };
    const person = (id, name, sub, buttons) => `<div class="row-line wrap"><b>${safe(name)}<small>${sub}</small></b>${buttons}</div>`;
    let html = '';
    for (const [pid, i] of Object.entries(S.invites)) html += person(pid, i.n, 'invites you to a party', this.button('join', pid, 'Join') + this.button('nojoin', pid, 'Decline'));
    for (const [id, r] of Object.entries(S.requests)) html += person(id, r.n, 'wants to be friends', this.button('friendyes', id, 'Accept') + this.button('friendno', id, 'Decline'));
    html += '<p><b>Party</b></p>';
    html += S.members().map(([id, name]) => { const o = S.online[id];
      return person(id, name + (S.party.leader === id ? ' (leader)' : ''), o ? `Lv ${o.l} · HP ${o.h}% · ${place(id)}` : 'offline', ''); }).join('') || '<p>Not in a party. Invite someone below.</p>';
    if (S.partyId) html += `<div class="chips">${this.button('leaveparty', '', 'Leave party')}</div>`;
    html += '<p><b>Players on this map</b></p>';
    html += [...net.others.values()].map(o => person(o.id, o.name, (S.online[o.id] ? 'Lv ' + S.online[o.id].l : ''),
      this.button('invite', o.id, 'Invite') + (S.friends[o.id] ? '' : this.button('friend', o.id, 'Add friend')) + this.button('whisper', o.id, 'Whisper') +
      this.button('block', o.id, S.blocked.includes(o.id) ? 'Unblock' : 'Block') + this.button('report', o.id, 'Report'))).join('') || '<p>Nobody else is here.</p>';
    html += '<p><b>Friends</b></p>';
    html += Object.entries(S.friends).map(([id, name]) => person(id, name, place(id),
      (S.online[id] ? this.button('invite', id, 'Invite') + this.button('whisper', id, 'Whisper') : '') + this.button('unfriend', id, 'Remove'))).join('') || '<p>No friends added yet.</p>';
    const gone = S.blocked.filter(id => !net.others.has(id));
    if (gone.length) html += '<p><b>Blocked</b></p>' + gone.map(id => person(id, S.nameOf(id), '', this.button('block', id, 'Unblock'))).join('');
    return html;
  }
});

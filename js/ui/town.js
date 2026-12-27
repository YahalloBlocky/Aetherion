// The extra screens: talking to people, quests, world map, bestiary and social.
Object.assign(Aether.panel, {
  questCard(id, action) {
    const q = Aether.quests[id], r = q.reward, J = Aether.journal;
    const reward = [r.exp && r.exp + ' EXP', r.gold && r.gold + ' gold', r.skill && 'skill: ' + Aether.skills[r.skill].name, ...Object.entries(r.items || {}).map(([k, n]) => Aether.items[k].name + (n > 1 ? ' x' + n : ''))].filter(Boolean).join(', ');
    const progress = action ? '' : q.goals.map((g, i) => J.count(id, i) + '/' + g.n).join(' · ');
    const active = !action && J.state(id) === 'active';
    const place = active ? J.place(id) : '';
    const next = !active ? '' : J.ready(id) ? `Return to ${(Aether.npcs[q.turnIn] || {}).name}` : 'Go to';
    const followed = Aether.settings.data.track === id;
    return `<div class="detail"><b>${q.title}</b><small>${q.act ? 'Act ' + q.act : q.category + ' quest'} ${progress}${active && q.recommended > 1 ? ' · suggested Lv ' + q.recommended : ''}</small><span>${q.desc}</span><small>Reward: ${reward}</small>
      ${active && place ? `<small class="up">${next}${J.ready(id) ? ' in ' : ': '}${place}</small>` : ''}
      ${active ? `<div class="chips">${this.button('track', id, followed ? 'Following' : 'Follow', followed ? 'class="on"' : '')}</div>` : ''}
      ${action ? this.button(action, id, action === 'accept' ? 'Accept' : 'Complete quest') : ''}</div>`;
  },

  npc() {
    const n = this.who, P = Aether.progress;
    let html = `<div class="chips">${this.button('chat', '', '&lsaquo; Back to ' + n.name)}<p class="gold">● ${P.data.gold} gold</p></div>`;
    const row = (id, label, act, ok, extra = '') => { const i = Aether.items[id];
      return `<div class="row-line"><img class="icon" src="${Aether.icons.item(id)}" alt="" style="border-color:${Aether.RARITY[i.rarity]}"><b style="color:${Aether.RARITY[i.rarity]}">${i.name}<small>${this.statLine(i.stats) || i.desc}${i.level ? ' · Lv ' + i.level : ''}${extra}</small></b>${this.button(act, id, label, ok ? '' : 'disabled')}</div>`; };
    if (n.shop) html += `<div class="grid2">${n.shop.map(id => row(id, P.buyPrice(id) + 'g', 'buy', P.data.gold >= P.buyPrice(id), ' · have ' + (P.data.bag[id] || 0))).join('')}</div><p>Sell things from your Inventory.</p>`;
    if (n.smith) html += `<div class="grid2">${n.smith.map(id => { const r = Aether.recipes[id];
      return row(id, 'Forge', 'craft', P.canCraft(id), ' · needs ' + Object.entries(r.need).map(([k, c]) => `${Aether.items[k].name} ${P.data.bag[k] || 0}/${c}`).join(', ') + ', ' + r.gold + 'g'); }).join('')}</div>`;
    return html;
  },

  questTab: 'active',
  quests() {
    const J = Aether.journal, ids = Object.keys(Aether.quests), tab = this.questTab;
    const active = ids.filter(id => J.state(id) === 'active'), done = ids.filter(id => J.state(id) === 'done');
    const tabs = `<div class="chips">${this.button('questtab', 'active', `Active (${active.length})`, tab === 'active' ? 'class="on"' : '')}${this.button('questtab', 'done', `Completed (${done.length})`, tab === 'done' ? 'class="on"' : '')}</div>`;
    const list = tab === 'active' ? active : done;
    const groups = [...new Set(list.map(id => Aether.quests[id].category))].sort((a, b) => (b === 'Main') - (a === 'Main'));
    const body = groups.map(group => {
      const mine = list.filter(id => Aether.quests[id].category === group);
      return `<p><b>${group} quests</b></p>` + (tab === 'active' ? `<div class="cards">${mine.map(id => this.questCard(id)).join('')}</div>`
        : mine.map(id => `<div class="row-line"><b>${Aether.quests[id].title}<small>${Aether.quests[id].desc}</small></b></div>`).join(''));
    }).join('');
    const none = tab === 'active' ? '<p>No active quests. Look for ! above people.</p>' : '<p>Nothing finished yet.</p>';
    return tabs + (body || none) + (tab === 'done' ? '<p>Some quests are hidden. They reveal themselves by how you play.</p>' : '');
  },

  map() {
    setTimeout(() => {
      const canvas = document.getElementById('atlas');
      if (canvas) Aether.worldmap.open(canvas, document.getElementById('region'));
    }, 0);
    return `<div class="atlas"><canvas id="atlas" width="1200" height="672"></canvas>
      <div><div class="detail" id="region"></div><p>Discovered ${Object.keys(Aether.progress.data.seen).filter(id => !Aether.maps[id].indoor).length} of ${Object.values(Aether.maps).filter(m => !m.indoor).length}. Tap a place to read about it.</p></div></div>`;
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

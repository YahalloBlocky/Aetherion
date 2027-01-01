// Level, stats, bag, equipment, skills and mastery: everything that gets saved.
Aether.progress = {
  MAX_LEVEL: 100,
  SLOTS: ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory'],
  STATS: ['hp', 'mp', 'stm', 'str', 'dex', 'agi', 'vit', 'tec', 'luk'], // what you spend points on
  SHOWN: ['hp', 'mp', 'stm', 'str', 'dex', 'agi', 'vit', 'tec', 'luk', 'atk', 'def', 'matk', 'mdef'],
  NAMES: { hp: 'Health Points', mp: 'Magic Points', stm: 'Stamina', str: 'Strength', dex: 'Dexterity', agi: 'Agility', vit: 'Vitality', tec: 'Technique', luk: 'Luck' },
  HELP: { hp: '+10 max HP', mp: '+6 max MP, magic power', stm: '+5 stamina', str: 'Melee damage',
    dex: 'Handling: speed, damage, arrows', agi: 'Move and dodge speed', vit: 'Defense and recovery', tec: 'Critical hits', luk: 'Drops and gold' },

  newData() {
    return { cls: '', exp: 0, statPoints: 0, skillPoints: 0, points: {}, gold: 0,
      bag: { potion: 3, ether: 2 }, bank: {}, flags: {},
      equip: {}, skills: {}, mastery: {}, hp: 100, mp: 100,
      quests: {}, seen: {}, beast: {}, nodes: {}, loadouts: {}, passive: false, inn: 'linden', mark: false };
  },

  // Rebuilds a save from stored data, ignoring anything unknown or out of range.
  clean(raw) {
    const d = this.newData();
    if (!raw || typeof raw !== 'object') return d;
    const whole = (v, max, fallback = 0) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : fallback;
    d.exp = whole(raw.exp, 1e7); d.statPoints = whole(raw.statPoints, 300); d.skillPoints = whole(raw.skillPoints, 100);
    d.gold = whole(raw.gold, 1e7); d.hp = whole(raw.hp, 99999, 100); d.mp = whole(raw.mp, 99999, 100);
    for (const [k, v] of Object.entries(raw.points || {})) {
      if (this.STATS.includes(k)) d.points[k] = whole(v, 300);
      else d.statPoints = Math.min(300, d.statPoints + whole(v, 300)); // refund stats that no longer exist
    }
    if (raw.bag) {
      d.bag = {};
      for (const [id, n] of Object.entries(raw.bag)) if (Aether.items[id] && whole(n, 999)) d.bag[id] = whole(n, 999);
    }
    for (const [id, n] of Object.entries(raw.bank || {})) if (Aether.items[id] && whole(n, 999)) d.bank[id] = whole(n, 999);
    if (Array.isArray(raw.order)) d.order = raw.order.slice(0, 160).map(id => Aether.items[id] ? id : ''); // bag arrangement
    for (const id of Object.keys(raw.flags || {}).slice(0, 40)) d.flags[id] = 1;
    for (const slot of this.SLOTS) {
      const item = Aether.items[raw.equip && raw.equip[slot]];
      if (item && item.type === slot) d.equip[slot] = item.id;
    }
    if (Object.prototype.hasOwnProperty.call(Aether.classes, raw.cls)) d.cls = raw.cls;
    for (const [id, rank] of Object.entries(raw.skills || {})) {
      if (d.cls && this.classSkills(d.cls).includes(id)) d.skills[id] = Math.max(1, whole(rank, 5, 1));
      else d.skillPoints = Math.min(100, d.skillPoints + Math.max(0, whole(rank, 5, 1) - 1)); // refund old skills
    }
    for (const w in Aether.WEAPON_NAMES) if (raw.mastery && raw.mastery[w]) d.mastery[w] = whole(raw.mastery[w], 1e7);
    for (const [id, v] of Object.entries(raw.quests || {}))
      if (Aether.quests[id] && v && (v.s === 'active' || v.s === 'done'))
        d.quests[id] = { s: v.s, c: Aether.quests[id].goals.map((g, i) => whole(v.c && v.c[i], g.n)) };
    for (const id in Aether.maps) if (raw.seen && raw.seen[id]) d.seen[id] = 1;
    for (const id in Aether.monsterTypes) if (raw.beast && raw.beast[id]) d.beast[id] = { s: whole(raw.beast[id].s, 1e6), k: whole(raw.beast[id].k, 1e6) };
    if (Aether.maps[raw.inn]) d.inn = raw.inn;
    d.mark = raw.mark === true;
    d.passive = raw.passive === true;
    // Three skill buttons for each weapon. Older saves had one set ("slots").
    const loadout = list => Array.from({ length: 3 }, (_, i) => Array.isArray(list) && typeof list[i] === 'string' &&
      Object.prototype.hasOwnProperty.call(Aether.skills, list[i]) ? list[i] : null);
    for (const w in Aether.WEAPON_NAMES) if (raw.loadouts && raw.loadouts[w]) d.loadouts[w] = loadout(raw.loadouts[w]);
    if (raw.slots) { const held = d.equip.weapon ? Aether.items[d.equip.weapon].weapon : 'fists'; d.loadouts[held] = loadout(raw.slots); }
    // Only keep chests and veins that are still empty (at most an hour ahead).
    for (const [key, until] of Object.entries(raw.nodes || {}).slice(0, 200))
      if (/^[a-z]+:\d+,\d+$/.test(key) && until > Date.now() && until < Date.now() + 3600000) d.nodes[key] = until;
    return d;
  },

  // Every skill a class can ever have: 3 starting, 1 learned, 1 from its quest.
  classSkills(cls = this.data.cls) { const c = Aether.classes[cls]; return [...c.skills, ...c.more]; },
  learned(id) {
    const s = Aether.skills[id];
    if (!s) return false;
    if (s.weapon) return this.masteryLevel(s.weapon) >= s.mastery;
    if (Aether.classes[this.data.cls].skills.includes(id)) return true;
    return this.classSkills().includes(id) && !!this.data.skills[id];
  },
  // The weapon in your hand decides what you can use.
  usable(id) {
    const s = Aether.skills[id], type = this.weaponType();
    if (!s) return false;
    if (s.weapon) return s.weapon === type;
    return !s.weapons || s.weapons.includes(type);
  },
  weaponSkills(type = this.weaponType()) {
    return Object.values(Aether.skills).filter(s => s.weapon === type).sort((a, b) => a.mastery - b.mastery).map(s => s.id);
  },
  learn(id) {
    const s = Aether.skills[id];
    if (!this.classSkills().includes(id) || this.data.skills[id] || !s.learn || this.level < s.learn || !this.data.skillPoints) return;
    this.data.skillPoints--; this.data.skills[id] = 1; this.changed(true);
  },
  learnPassive() {
    const p = Aether.classes[this.data.cls].passive;
    if (this.data.passive || this.level < p.level || !this.data.skillPoints) return;
    this.data.skillPoints--; this.data.passive = true; this.changed(true);
  },
  // The three skill buttons for the weapon you hold. Your own choices are kept;
  // empty buttons are filled from what you have unlocked. A button can stay empty.
  fillSlots() {
    const type = this.weaponType(), saved = this.data.loadouts[type] || [];
    const ready = id => this.learned(id) && this.usable(id);
    const [first, second, third, ...more] = this.classSkills();
    const order = [first, second, third, ...this.weaponSkills(), ...more].filter(ready);
    const slots = [0, 1, 2].map(i => saved[i] && ready(saved[i]) ? saved[i] : null);
    for (let i = 0; i < 3; i++) if (!slots[i]) slots[i] = order.find(id => !slots.includes(id)) || null;
    Aether.skillSlots = this.slots = this.data.loadouts[type] = slots;
  },
  // Put a skill on button n (0 to 2). If it is already on another button, they swap.
  setSlot(n, id) {
    if (!this.learned(id) || !this.usable(id)) return;
    const slots = this.slots, other = slots.indexOf(id);
    if (other >= 0) slots[other] = slots[n];
    slots[n] = id;
    Aether.combat.cooldowns[id] = Math.max(Aether.combat.cooldowns[id] || 0, 1); // no swapping to dodge cooldowns
    this.fillSlots(); Aether.controls.setSlots(); this.changed(true);
  },

  load(character, player) {
    this.character = character;
    this.player = player;
    this.level = Math.max(1, Math.min(this.MAX_LEVEL, Math.floor(character.level) || 1));
    this.data = this.clean(character.save);
    const chosen = !this.data.cls && character.cls;
    if (chosen) this.startClass(character.cls);
    for (const id of Aether.classes[this.data.cls].skills) this.data.skills[id] = this.data.skills[id] || 1;
    this.heldType = null;
    Aether.combat.reset();
    this.apply();
    player.stamina = player.maxStamina;
    player.hp = this.data.hp > 0 ? Math.min(this.data.hp, player.maxHp) : player.maxHp;
    Aether.combat.mp = Math.min(this.data.mp, Aether.combat.MAX_MP);
    if (chosen) { player.hp = player.maxHp; Aether.combat.mp = Aether.combat.MAX_MP; Aether.save.mark(true); }
  },

  // First time with a class: get its weapon. A new adventurer also holds it already.
  startClass(id) {
    const d = this.data, weapon = Aether.classes[id].weapon, fresh = !this.character.save;
    d.cls = id;
    if (!d.bag[weapon] && d.equip.weapon !== weapon) d.bag[weapon] = 1;
    if ((fresh || !d.equip.weapon) && d.bag[weapon]) { if (--d.bag[weapon] <= 0) delete d.bag[weapon]; d.equip.weapon = weapon; }
  },

  expNeeded(level = this.level) { return Math.round(40 * Math.pow(level, 1.5)); },
  weaponType() { const item = this.data && Aether.items[this.data.equip.weapon]; return item ? item.weapon : 'fists'; },
  className() { return Aether.classes[this.data.cls].name; },
  weaponName(type = this.weaponType()) { return Aether.WEAPON_NAMES[type]; },
  masteryLevel(type = this.weaponType()) { return Math.min(50, 1 + Math.floor(Math.sqrt((this.data.mastery[type] || 0) / 15))); },

  // equip can be a "what if" set, used to compare items.
  stats(equip = this.data.equip) {
    const l = this.level - 1, p = k => this.data.points[k] || 0;
    const s = { hp: 100 + 12 * l + 10 * p('hp'), mp: 100 + 4 * l + 6 * p('mp'), stm: 100 + 5 * p('stm'),
      str: 5 + p('str'), dex: 5 + p('dex'), agi: 5 + p('agi'), vit: 5 + p('vit'), tec: 5 + p('tec'), luk: 5 + p('luk'),
      atk: 5 + l, def: 3 + l + p('vit'), matk: 5 + l + Math.round(p('mp') * 0.6), mdef: 3 + l + p('vit') };
    for (const slot of this.SLOTS) {
      const item = Aether.items[equip[slot]];
      if (item) for (const [k, v] of Object.entries(item.stats || {})) s[k] += v;
    }
    const bonus = this.data.cls ? Aether.classes[this.data.cls].stats : {};
    for (const [k, v] of Object.entries(bonus)) s[k] += v;
    if (this.data.mark) s.hp = Math.round(s.hp * 0.9); // the Voidmark curse
    const weapon = Aether.items[equip.weapon], type = weapon ? weapon.weapon : 'fists';
    // Passives: your class (once learned) and the weapon (mastery 10).
    const passive = this.data.cls && this.data.passive ? Aether.classes[this.data.cls].passive.stats : {};
    const perk = this.masteryLevel(type) >= 10 ? Aether.weaponPerks[type] : {};
    for (const bonuses of [passive, perk]) for (const [k, v] of Object.entries(bonuses)) s[k] += v;
    this.derive(s, type); // uses the totals, so points, gear and passives all count
    return s;
  },

  // What the totals mean in a fight. Dexterity is the handling stat, for every weapon.
  FINESSE: ['bow', 'crossbow', 'daggers'],   // for these, Dexterity is the damage stat too
  derive(s, type) {
    const dex = Math.max(0, s.dex - 5), finesse = this.FINESSE.includes(type);
    s.atk += finesse ? Math.round(dex * 0.8) : (s.str - 5) + Math.round(dex * 0.35); // 0.8, as Dexterity also gives speed and crits
    s.attackSpeed = Math.min(0.25, dex * 0.004);      // shorter pause between basic attacks
    s.steady = 0.9 + Math.min(0.09, dex * 0.003);     // weakest damage roll; the strongest stays 1.1
    s.shotSpeed = 1 + Math.min(0.2, dex * 0.004);     // faster arrows and bolts are easier to land
    const edge = type === 'daggers' ? dex * 0.002 : finesse ? dex * 0.001 : 0;
    s.crit = Math.min(0.6, s.tec / 100 + edge);
    s.dodgeCost = Aether.config.DODGE_COST * (1 - (type === 'daggers' ? Math.min(0.25, dex * 0.005) : 0));
  },

  // Pushes the stats into the player and combat.
  apply() {
    const s = this.current = this.stats(), p = this.player;
    p.maxHp = s.hp; p.hp = Math.min(p.hp, s.hp);
    p.maxStamina = s.stm; p.stamina = Math.min(p.stamina, s.stm);
    p.speedBonus = 1 + Math.min(0.25, (s.agi - 5) * 0.004);
    p.dodgeCost = s.dodgeCost;
    Aether.combat.MAX_MP = s.mp; Aether.combat.mp = Math.min(Aether.combat.mp, s.mp);
    Aether.combat.weapon = this.weaponType();
    // A different weapon: drop whatever the old one was doing.
    if (this.heldType && this.heldType !== this.weaponType()) { Aether.combat.queue = []; Aether.combat.combo = 0; Aether.controls.clear(); }
    this.heldType = this.weaponType();
    this.fillSlots();
    Aether.controls.setSlots();
    // Appearance is chosen once, at character creation. Only equipment changes it afterwards.
    const look = Aether.characters.cleanLook(this.character.appearance);
    for (const [slot, key] of [['weapon', 'gw'], ['head', 'gh'], ['chest', 'gc'], ['legs', 'gl'], ['feet', 'gf']])
      if (this.data.equip[slot]) look[key] = this.data.equip[slot];
    look.cls = this.data.cls;
    this.look = look;
    p.setLook(look);
  },

  // Call after any change. important = save soon.
  changed(important) {
    this.apply();
    Aether.hud.setCharacter({ name: this.character.name, appearance: this.look, level: this.level });
    Aether.multiplayer.updateLook(this.look);
    Aether.save.mark(important);
  },

  gainExp(amount) {
    if (this.level >= this.MAX_LEVEL) return;
    this.data.exp += amount;
    let up = false;
    while (this.level < this.MAX_LEVEL && this.data.exp >= this.expNeeded()) {
      this.data.exp -= this.expNeeded();
      this.level++; this.data.statPoints += 3; this.data.skillPoints += 1; up = true;
    }
    if (up) {
      this.apply();
      this.player.hp = this.player.maxHp; Aether.combat.mp = Aether.combat.MAX_MP;
      Aether.audio.play('level');
      Aether.combat.float(this.player.x, this.player.y - 38, 'Level up! Lv ' + this.level, '#ffe14d', true);
      Aether.journal.toast('Level up! You are now level ' + this.level + '.', 'level');
      this.player.cheerUntil = performance.now() + 1400;
    }
    this.changed(up);
  },

  // Mastery only comes from actually hitting monsters.
  addMastery(points) {
    const type = this.weaponType(), before = this.masteryLevel(type);
    this.data.mastery[type] = (this.data.mastery[type] || 0) + points;
    if (this.masteryLevel(type) > before) {
      for (const id of this.weaponSkills(type)) {
        const skill = Aether.skills[id];
        if (skill.mastery > before && skill.mastery <= this.masteryLevel(type)) Aether.journal.toast('New ' + this.weaponName(type) + ' skill: ' + skill.name);
      }
      Aether.combat.float(this.player.x, this.player.y - 38, Aether.WEAPON_NAMES[type] + ' mastery ' + this.masteryLevel(type), '#c58bff', true);
      this.changed(true);
    } else Aether.save.mark(false);
  },

  add(id, amount) {
    if (id === 'gold') this.data.gold += amount;
    else this.data.bag[id] = Math.min(999, (this.data.bag[id] || 0) + amount);
    const item = Aether.items[id];
    Aether.save.mark(!!item && item.rarity !== 'common');
  },
  remove(id) { if (--this.data.bag[id] <= 0) delete this.data.bag[id]; },

  equipItem(id) {
    const item = Aether.items[id];
    if (!this.data.bag[id] || !this.SLOTS.includes(item.type) || this.level < (item.level || 1)) return;
    const old = this.data.equip[item.type];
    this.remove(id);
    if (old) this.data.bag[old] = (this.data.bag[old] || 0) + 1;
    this.data.equip[item.type] = id;
    this.changed(true);
  },
  unequip(slot) {
    const id = this.data.equip[slot];
    if (!id) return;
    delete this.data.equip[slot];
    this.data.bag[id] = (this.data.bag[id] || 0) + 1;
    this.changed(true);
  },
  use(id) {
    const item = Aether.items[id], p = this.player;
    if (!this.data.bag[id] || item.type !== 'consumable' || !p.alive) return;
    const hurt = item.heal && p.hp < p.maxHp, drained = item.mana && Aether.combat.mp < Aether.combat.MAX_MP;
    if (!hurt && !drained) return; // nothing to restore
    if (item.heal) p.hp = Math.min(p.maxHp, p.hp + item.heal);
    if (item.mana) Aether.combat.mp = Math.min(Aether.combat.MAX_MP, Aether.combat.mp + item.mana);
    this.remove(id);
    Aether.save.mark(false);
  },
  potions() {
    return Object.keys(this.data.bag).filter(id => Aether.items[id].type === 'consumable' && Aether.items[id].heal)
      .sort((a, b) => Aether.items[a].heal - Aether.items[b].heal);
  },
  quickPotion() {
    const p = this.player, list = this.potions();
    if (!p.alive || p.hp >= p.maxHp || performance.now() < (this.potionReady || 0)) return;
    if (!list.length) return Aether.journal.toast('No healing items left.\nAlchemists and taverns sell them.');
    this.potionReady = performance.now() + 3000;
    this.use(list.find(id => Aether.items[id].heal >= p.maxHp - p.hp) || list[list.length - 1]);
    Aether.audio.play('heal');
  },
  // The bank: one shared vault, reachable from any town.
  deposit(id) {
    const item = Aether.items[id], bank = this.data.bank;
    if (!this.data.bag[id] || item.type === 'quest' || (bank[id] || 0) >= 999) return;
    this.remove(id); bank[id] = (bank[id] || 0) + 1; Aether.save.mark(true);
  },
  withdraw(id) {
    const bank = this.data.bank;
    if (!bank[id] || (this.data.bag[id] || 0) >= 999) return;
    if (!--bank[id]) delete bank[id];
    this.add(id, 1); Aether.save.mark(true);
  },
  sell(id) {
    const item = Aether.items[id];
    if (!this.data.bag[id] || item.type === 'quest') return;
    this.remove(id); this.data.gold += item.price;
    Aether.save.mark(true);
  },
  buyPrice(id) { return Math.max(5, Aether.items[id].price * 3); },
  buy(id) {
    const cost = this.buyPrice(id);
    if (this.data.gold < cost || (this.data.bag[id] || 0) >= 999) return;
    if (!Aether.extras.roomFor(id)) return Aether.extras.full();
    this.data.gold -= cost; this.add(id, 1); Aether.save.mark(true);
  },
  canCraft(id) {
    const r = Aether.recipes[id];
    return this.data.gold >= r.gold && Object.entries(r.need).every(([item, n]) => (this.data.bag[item] || 0) >= n);
  },
  craft(id) {
    if (!this.canCraft(id)) return;
    const r = Aether.recipes[id];
    for (const [item, n] of Object.entries(r.need)) for (let i = 0; i < n; i++) this.remove(item);
    this.data.gold -= r.gold; this.add(id, 1); Aether.save.mark(true);
    Aether.journal.toast('Forged: ' + Aether.items[id].name);
  },
  rest(map) {
    this.data.inn = map;
    this.player.hp = this.player.maxHp; this.player.stamina = this.player.maxStamina; Aether.combat.mp = Aether.combat.MAX_MP;
    Aether.save.mark(false);
    Aether.journal.toast('Rested. Saving...');
    // Saved at once, and only called saved when the database has confirmed it.
    Aether.save.now().then(result => Aether.journal.toast(result.startsWith('Game saved')
      ? 'Saved. You will wake at this inn, also after logging in again.' : result));
  },
  spendStat(k) {
    if (this.data.statPoints < 1 || !this.STATS.includes(k)) return;
    this.data.statPoints--; this.data.points[k] = (this.data.points[k] || 0) + 1;
    this.changed(true);
  },
  upgradeCost(id) { return { points: 1, level: this.data.skills[id] * 2 }; },
  upgradeSkill(id) {
    const rank = this.data.skills[id];
    if (rank >= 5 || this.data.skillPoints < 1 || this.level < this.upgradeCost(id).level) return;
    this.data.skillPoints--; this.data.skills[id]++;
    this.changed(true);
  }
};

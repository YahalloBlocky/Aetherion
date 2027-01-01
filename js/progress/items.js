// All items. To add one, add a line. stats: hp mp atk def matk mdef agi tec.
// price = what a merchant pays you. Any class can use any weapon.
(function () {
  const items = Aether.items = {};
  const add = (id, name, type, rarity, price, desc, extra = {}) =>
    items[id] = { id, name, type, rarity, price, desc, ...extra };

  add('sword', 'Iron Sword', 'weapon', 'common', 5, 'Wide swings.', { weapon: 'sword', stats: { atk: 4 } });
  add('bow', 'Ash Bow', 'weapon', 'common', 5, 'Long shots that can miss.', { weapon: 'bow', stats: { atk: 3, agi: 1 } });
  add('staff', 'Willow Staff', 'weapon', 'common', 5, 'Bursting magic orbs.', { weapon: 'staff', stats: { matk: 5 } });
  add('daggers', 'Twin Knives', 'weapon', 'common', 5, 'Very fast, very short.', { weapon: 'daggers', stats: { atk: 2, tec: 4 } });
  add('mace', 'Pilgrim Mace', 'weapon', 'common', 5, 'A holy focus.', { weapon: 'mace', stats: { atk: 2, matk: 3, mdef: 2 } });
  add('spear', 'Hunting Spear', 'weapon', 'common', 5, 'Long narrow thrusts.', { weapon: 'spear', stats: { atk: 4 } });
  add('bulwark', 'Sword and Shield', 'weapon', 'common', 5, 'Short reach, strong guard.', { weapon: 'bulwark', stats: { atk: 1, def: 6, mdef: 3 } });
  add('gauntlets', 'Iron Gauntlets', 'weapon', 'common', 5, 'Fast, close punches.', { weapon: 'gauntlets', stats: { atk: 3, agi: 2 } });
  add('greatsword', 'Iron Greatsword', 'weapon', 'common', 12, 'Slow, wide and heavy.', { weapon: 'greatsword', level: 4, stats: { atk: 7 } });
  add('axe', 'Woodsman Axe', 'weapon', 'common', 9, 'Hits hard up close.', { weapon: 'axe', level: 3, stats: { atk: 6 } });
  add('crossbow', 'Hand Crossbow', 'weapon', 'common', 12, 'Slow to load, fast to fly.', { weapon: 'crossbow', level: 4, stats: { atk: 5, tec: 2 } });
  add('spellbook', 'Apprentice Tome', 'weapon', 'common', 10, 'Quick small spells.', { weapon: 'spellbook', level: 3, stats: { matk: 5, mp: 10 } });
  add('fang_sword', 'Fangbite Sword', 'weapon', 'rare', 90, 'Goblin fangs set in steel.', { weapon: 'sword', level: 5, stats: { atk: 9, tec: 2 } });
  add('thorn_spear', 'Thornspire', 'weapon', 'epic', 300, 'A crest sharpened into a lance.', { weapon: 'spear', level: 10, stats: { atk: 16, def: 3 } });

  add('leather_gloves', 'Leather Gloves', 'hands', 'common', 7, 'Better grip.', { stats: { def: 1, tec: 2 }, color: '#8a5a34' });
  add('iron_gloves', 'Iron Gloves', 'hands', 'uncommon', 40, 'Knuckles of plate.', { level: 8, stats: { def: 4, atk: 2 }, color: '#aeb6c8' });
  add('dawn_gloves', 'Dawn Gloves', 'hands', 'rare', 180, 'Warm to wear.', { level: 20, stats: { def: 7, atk: 4, tec: 4 }, color: '#f2cf6a' });
  add('leather_cap', 'Leather Cap', 'head', 'common', 8, 'Simple protection.', { stats: { def: 2 }, color: '#8a5a34' });
  add('padded_vest', 'Padded Vest', 'chest', 'uncommon', 20, 'Quilted cloth.', { stats: { def: 4, hp: 15 }, color: '#8d8f9b' });
  add('pelt_legs', 'Pelt Leggings', 'legs', 'uncommon', 24, 'Warm ashmane fur.', { level: 4, stats: { def: 3, agi: 2 }, color: '#6e6a78' });
  add('ash_boots', 'Ash Boots', 'feet', 'rare', 45, 'Light as a wolf step.', { level: 6, stats: { def: 2, agi: 6 }, color: '#b9b6c4' });
  add('dew_ring', 'Dewdrop Ring', 'accessory', 'uncommon', 30, 'Cool to the touch.', { stats: { mp: 20, mdef: 3 } });
  add('thorn_charm', 'Thornback Charm', 'accessory', 'legendary', 500, 'Proof you outlasted the old one.', { level: 8, stats: { hp: 60, def: 6, luk: 5 } });

  add('ore_blade', 'Stonehelm Blade', 'weapon', 'epic', 260, 'Forged from golem iron.', { weapon: 'sword', level: 12, stats: { atk: 18, def: 4 } });
  add('void_blade', 'Voidwing Edge', 'weapon', 'mythical', 2000, 'It hums when something watches.', { weapon: 'sword', level: 10, stats: { atk: 30, matk: 20, tec: 8 } });
  add('stone_ring', 'Stoneheart Ring', 'accessory', 'rare', 70, 'Heavy and steady.', { level: 6, stats: { def: 6, hp: 30 } });
  add('void_scale', 'Void Scale', 'material', 'legendary', 300, 'Cold as the space between stars.');
  add('iron_ore', 'Iron Ore', 'material', 'uncommon', 8, 'Dense and dark.');
  add('shell', 'Tide Shell', 'material', 'common', 5, 'You can hear water in it.');
  add('spirit_antler', 'Spirit Antler', 'material', 'epic', 200, 'Still glowing.');
  add('potion', 'Healing Draught', 'consumable', 'common', 4, 'Restores 45 HP.', { heal: 45 });
  add('ether', 'Mana Draught', 'consumable', 'common', 5, 'Restores 40 MP.', { mana: 40 });
  add('slime_dew', 'Slime Dew', 'material', 'common', 2, 'Sticky and bright.');
  add('goblin_fang', 'Goblin Fang', 'material', 'common', 4, 'Chipped but sharp.');
  add('ash_pelt', 'Ash Pelt', 'material', 'uncommon', 9, 'Smoky grey fur.');
  add('thorn_crest', 'Thorn Crest', 'quest', 'mythical', 0, 'Something is carved into it. Someone should see this.');

  // ---- the wider world ----
  add('hi_potion', 'Greater Draught', 'consumable', 'uncommon', 14, 'Restores 140 HP.', { heal: 140 });
  add('hi_ether', 'Greater Mana Draught', 'consumable', 'uncommon', 16, 'Restores 110 MP.', { mana: 110 });
  add('elixir', 'Dawn Elixir', 'consumable', 'epic', 80, 'Restores almost everything.', { heal: 600, mana: 300 });
  add('bread', 'Road Bread', 'consumable', 'common', 2, 'Restores 25 HP.', { heal: 25 });
  add('stew', 'Hearty Stew', 'consumable', 'common', 7, 'Restores 80 HP and 25 MP.', { heal: 80, mana: 25 });
  add('feast', 'Traveller’s Feast', 'consumable', 'rare', 30, 'Restores 220 HP and 90 MP.', { heal: 220, mana: 90 });

  add('iron_helm', 'Iron Helm', 'head', 'uncommon', 60, 'Dented but loyal.', { level: 10, stats: { def: 6, hp: 15 }, color: '#8b93a3' });
  add('chain_mail', 'Chain Mail', 'chest', 'uncommon', 110, 'A thousand small promises.', { level: 10, stats: { def: 11, hp: 30 }, color: '#9aa2b4' });
  add('iron_greaves', 'Iron Greaves', 'legs', 'uncommon', 80, 'Heavy, steady.', { level: 10, stats: { def: 7, hp: 20 }, color: '#70788a' });
  add('iron_boots', 'Iron Boots', 'feet', 'uncommon', 60, 'You will be heard coming.', { level: 10, stats: { def: 5, hp: 10 }, color: '#70788a' });
  add('dawn_helm', 'Dawnsteel Helm', 'head', 'epic', 420, 'Warm even in Frostmere.', { level: 24, stats: { def: 13, mdef: 8, hp: 60 }, color: '#f2cf6a' });
  add('dawn_mail', 'Dawnsteel Mail', 'chest', 'epic', 650, 'Forged facing east.', { level: 24, stats: { def: 22, mdef: 12, hp: 110 }, color: '#f4efe2' });
  add('dawn_greaves', 'Dawnsteel Greaves', 'legs', 'epic', 480, 'Light for their weight.', { level: 24, stats: { def: 15, mdef: 8, hp: 70 }, color: '#d8a93c' });
  add('dawn_boots', 'Dawnsteel Boots', 'feet', 'epic', 400, 'Sure on ice and sand.', { level: 24, stats: { def: 10, agi: 8, hp: 40 }, color: '#d8a93c' });
  add('might_ring', 'Ring of Might', 'accessory', 'rare', 180, 'Your grip tightens.', { level: 12, stats: { atk: 7, def: 2 } });
  add('sage_ring', 'Ring of the Sage', 'accessory', 'rare', 180, 'Thoughts come in order.', { level: 12, stats: { matk: 7, mp: 40 } });
  add('dawn_ring', 'Dawnspire Signet', 'accessory', 'legendary', 900, 'A star, very small.', { level: 25, stats: { atk: 10, matk: 10, hp: 80, luk: 6 } });

  // Silver (level 12) and Dawnsteel (level 26) versions of every starter weapon.
  for (const base of ['sword', 'bow', 'staff', 'daggers', 'mace', 'spear', 'bulwark', 'gauntlets', 'greatsword', 'axe', 'crossbow', 'spellbook'])
    for (const [key, word, rarity, level, price, times, bonus] of [['silver', 'Silver', 'rare', 12, 140, 1.5, 6], ['dawn', 'Dawnsteel', 'epic', 26, 620, 2.2, 16]]) {
      const b = items[base], stats = {};
      for (const [k, v] of Object.entries(b.stats)) stats[k] = Math.round(v * times);
      if (stats.matk) stats.matk += bonus; else stats.atk = (stats.atk || 0) + bonus;
      add(key + '_' + base, word + ' ' + b.name.split(' ').pop(), 'weapon', rarity, price, b.desc, { weapon: b.weapon, level, stats });
    }

  for (const [id, name, rarity, price, desc] of [
    ['tough_hide', 'Tough Hide', 'common', 6, 'Smells of the plains.'], ['glass_wing', 'Glass Wing', 'uncommon', 11, 'It chimes.'],
    ['spore_cap', 'Spore Cap', 'uncommon', 12, 'Do not sniff it.'], ['shade_cloth', 'Shade Cloth', 'uncommon', 18, 'Darker in daylight.'],
    ['frost_fang', 'Frost Fang', 'rare', 24, 'Numbs the fingers.'], ['ember_core', 'Ember Core', 'rare', 30, 'Still hot.'],
    ['sand_scale', 'Sand Scale', 'rare', 26, 'Gritty and golden.'], ['bog_gel', 'Bog Gel', 'uncommon', 14, 'Never dries.'],
    ['crystal_shard', 'Crystal Shard', 'rare', 40, 'Holds a little light.'], ['root_heart', 'Root Heart', 'legendary', 400, 'It beats once a minute.'],
    ['brood_silk', 'Brood Silk', 'legendary', 450, 'Stronger than rope.'], ['oracle_eye', 'Oracle’s Eye', 'legendary', 520, 'It does not blink.'],
    ['moon_claw', 'Moon Claw', 'mythical', 900, 'Cold silver.'], ['temple_seal', 'Temple Seal', 'legendary', 560, 'The warden’s oath.'],
    ['sand_crown', 'Sand King’s Crown', 'mythical', 900, 'Heavier than it looks.'], ['titan_core', 'Titan Core', 'mythical', 1100, 'A small forge.'],
    ['wyrm_prism', 'Wyrm Prism', 'mythical', 1000, 'Every color at once.'], ['nameless_shard', 'The Cut Name', 'mythical', 0, 'Five letters, almost readable.']
  ]) add(id, name, id === 'nameless_shard' ? 'quest' : 'material', rarity, price, desc);

  // Blacksmiths can make these.
  Aether.recipes = Aether.recipes || {};

  Aether.RARITY = { common: '#d5dbe8', uncommon: '#7ee08a', rare: '#62b7ff', epic: '#c58bff', legendary: '#ffb03a', mythical: '#ff6b8a' };
  Aether.WEAPON_NAMES = { fists: 'Unarmed', sword: 'Sword', bow: 'Bow', staff: 'Staff', daggers: 'Dagger', mace: 'Mace', spear: 'Spear', bulwark: 'Shield', gauntlets: 'Gauntlet', greatsword: 'Greatsword', axe: 'Axe', crossbow: 'Crossbow', spellbook: 'Spellbook' };
})();

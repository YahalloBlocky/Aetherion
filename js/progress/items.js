// All items. To add one, add a line. stats: hp mp atk def matk mdef agi tec.
// price = what a merchant pays you. Weapons decide your class.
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
  add('fang_sword', 'Fangbite Sword', 'weapon', 'rare', 90, 'Goblin fangs set in steel.', { weapon: 'sword', level: 5, stats: { atk: 9, tec: 2 } });
  add('thorn_spear', 'Thornspire', 'weapon', 'epic', 300, 'A crest sharpened into a lance.', { weapon: 'spear', level: 10, stats: { atk: 16, def: 3 } });

  add('leather_cap', 'Leather Cap', 'head', 'common', 8, 'Simple protection.', { stats: { def: 2 }, color: '#8a5a34' });
  add('padded_vest', 'Padded Vest', 'chest', 'uncommon', 20, 'Quilted cloth.', { stats: { def: 4, hp: 15 }, color: '#8d8f9b' });
  add('pelt_legs', 'Pelt Leggings', 'legs', 'uncommon', 24, 'Warm ashmane fur.', { level: 4, stats: { def: 3, agi: 2 }, color: '#6e6a78' });
  add('ash_boots', 'Ash Boots', 'feet', 'rare', 45, 'Light as a wolf step.', { level: 6, stats: { def: 2, agi: 6 }, color: '#b9b6c4' });
  add('dew_ring', 'Dewdrop Ring', 'accessory', 'uncommon', 30, 'Cool to the touch.', { stats: { mp: 20, mdef: 3 } });
  add('thorn_charm', 'Thornback Charm', 'accessory', 'legendary', 500, 'Proof you outlasted the old one.', { level: 8, stats: { hp: 60, def: 6, tec: 5 } });

  add('potion', 'Healing Draught', 'consumable', 'common', 4, 'Restores 45 HP.', { heal: 45 });
  add('ether', 'Mana Draught', 'consumable', 'common', 5, 'Restores 40 MP.', { mana: 40 });
  add('slime_dew', 'Slime Dew', 'material', 'common', 2, 'Sticky and bright.');
  add('goblin_fang', 'Goblin Fang', 'material', 'common', 4, 'Chipped but sharp.');
  add('ash_pelt', 'Ash Pelt', 'material', 'uncommon', 9, 'Smoky grey fur.');
  add('thorn_crest', 'Thorn Crest', 'quest', 'mythical', 0, 'Something is carved into it. Someone should see this.');

  Aether.RARITY = { common: '#d5dbe8', uncommon: '#7ee08a', rare: '#62b7ff', epic: '#c58bff', legendary: '#ffb03a', mythical: '#ff6b8a' };
  Aether.CLASS_BY_WEAPON = { fists: 'Novice', sword: 'Warrior', bow: 'Archer', staff: 'Mage', daggers: 'Assassin', mace: 'Cleric', spear: 'Lancer', bulwark: 'Guardian' };
})();

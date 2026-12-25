// The eight classes. A class gives a starting weapon, three skills and a small stat
// bonus. It does NOT stop you using other weapons: equip anything.
(function () {
  const C = Aether.classes = {};
  const add = (id, name, weapon, role, stats, skills, look) => C[id] = { id, name, weapon, role, stats, skills, look };
  const look = (outfit, shirt, accessory, trim, pants = '#25232e') => ({ outfit, shirt, accessory, trim, pants });
  add('warrior', 'Warrior', 'sword', 'Balanced melee. Attack and defense.', { atk: 3, def: 3 },
    ['powerslash', 'heavystrike', 'guard'], look('coat', '#2c2a38', 'scarf', '#c0353b'));
  add('archer', 'Archer', 'bow', 'Ranged and nimble. Keep your distance.', { atk: 2, agi: 3, tec: 3 },
    ['preciseshot', 'rapidshot', 'backstep'], look('tunic', '#3f8a5a', 'hood', '#3f8a5a', '#6e4f35'));
  add('mage', 'Mage', 'staff', 'Strong spells, weak armor.', { matk: 5, mp: 30 },
    ['firebolt', 'arcaneburst', 'manashield'], look('robe', '#2f55a8', 'none', '#2f55a8'));
  add('assassin', 'Assassin', 'daggers', 'Very fast, critical hits, fragile.', { agi: 4, tec: 6 },
    ['quickslash', 'shadowstep', 'twinstrike'], look('vest', '#6a449c', 'hood', '#6a449c'));
  add('cleric', 'Cleric', 'mace', 'Heals and supports. Magic defense.', { matk: 3, mdef: 4, mp: 20 },
    ['healinglight', 'holybolt', 'blessing'], look('robe', '#e8e4da', 'none', '#d29b35'));
  add('lancer', 'Lancer', 'spear', 'Long reach and charges.', { atk: 3, agi: 2, def: 1 },
    ['piercingthrust', 'spearsweep', 'forwardlunge'], look('armor', '#2f55a8', 'cape', '#2f55a8', '#283660'));
  add('guardian', 'Guardian', 'bulwark', 'Tank. Protects the party and can still fight alone.', { hp: 40, def: 5, mdef: 4 },
    ['shieldbash', 'taunt', 'shieldwall'], look('armor', '#e8e4da', 'cape', '#c0353b', '#3d3a52'));
  add('fighter', 'Fighter', 'gauntlets', 'Fists. Close combos and speed.', { atk: 4, agi: 3, tec: 2 },
    ['ironfist', 'risinguppercut', 'combatrush'], look('vest', '#c0353b', 'headband', '#d29b35', '#6e4f35'));
})();

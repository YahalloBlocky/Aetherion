// People, shops, recipes and quests. All original to Aetheria.
(function () {
  const look = (hair, hairStyle, shirt, outfit = 'tunic', accessory = 'none', trim = '#d29b35', skin = '#f6c9a4') =>
    ({ hair, hairStyle, shirt, outfit, accessory, trim, skin });
  const npc = (name, title, l, lines, extra = {}) => ({ name, title, look: l, lines, ...extra });

  Aether.npcs = {
    maren: npc('Elder Maren', 'Village Elder', look('#d3d6e2', 'long', '#6a449c', 'robe'), ['Welcome to Linden, child. The roads were safe once.', 'Since the Primordial Guardians fell silent, even the slimes grow bold.']),
    bren: npc('Bren', 'Guildmaster', look('#73432b', 'short', '#2f55a8', 'coat', 'cape', '#c0353b'), ['The Adventurer Guild pays for results, not stories.'], { guild: true }),
    tilda: npc('Tilda', 'Weapons', look('#cf6430', 'ponytail', '#c0353b', 'vest'), ['Your class is how you began. Any weapon can still be yours.'], { shop: ['sword', 'bow', 'staff', 'daggers', 'mace', 'spear', 'bulwark', 'gauntlets', 'greatsword', 'axe', 'crossbow', 'spellbook', 'fang_sword'] }),
    pell: npc('Pell', 'Potions', look('#6e4aa8', 'short', '#6a449c', 'robe'), ['Freshly brewed. Mostly.'], { shop: ['potion', 'ether'] }),
    hana: npc('Hana', 'Innkeeper', look('#e8c15a', 'long', '#3f8a5a', 'tunic'), ['A warm bed, and I will remember your face if the worst happens.'], { inn: true }),
    dorn: npc('Dorn', 'Blacksmith', look('#2a2533', 'shaved', '#2c2a38', 'vest', 'headband', '#c0353b', '#a86d46'), ['Bring me parts from the wilds and I will make something of them.'], { smith: ['fang_sword', 'ash_boots', 'ore_blade'] }),
    scholar: npc('Ilo', 'Scholar', look('#d3d6e2', 'short', '#e8e4da', 'coat', 'glasses', '#2f55a8'), ['The Guardians did not die. Something called them, and they answered.']),
    sela: npc('Sela', 'Ranger', look('#3f8a5a', 'ponytail', '#3f8a5a', 'coat', 'scarf', '#d29b35', '#dca070'), ['The forest has been humming at night. The ruins south of Greenfield woke up.']),
    orin: npc('Orin', 'General Store', look('#73432b', 'short', '#d29b35', 'vest'), ['Trade is slow with goblins on the road.'], { shop: ['potion', 'ether', 'leather_cap', 'leather_gloves'] }),
    mira: npc('Mira', 'Innkeeper', look('#2a2533', 'long', '#2f55a8'), ['Elderwood beds are stuffed with moss. You will sleep well.'], { inn: true }),
    fenn: npc('Fenn', 'Woodcutter', look('#cf6430', 'spiky', '#6e4f35', 'vest'), ['I saw a stag with antlers of blue light. It looked at me as if it knew my name.']),
    brakka: npc('Brakka', 'Master Smith', look('#cf6430', 'long', '#2c2a38', 'vest', 'headband'), ['Stonehelm steel. Ore from the mines, muscle from me.'], { smith: ['ore_blade', 'pelt_legs', 'stone_ring'] }),
    ulla: npc('Ulla', 'Innkeeper', look('#e8c15a', 'ponytail', '#c0353b'), ['Sit by the fire. The peak wind bites.'], { inn: true }),
    gimm: npc('Gimm', 'Miner', look('#2a2533', 'shaved', '#d29b35', 'vest'), ['The stone men in the deep mine were not there last winter.']),
    pip: npc('Pip', 'Supplies', look('#73432b', 'short', '#3f8a5a'), ['Ropes, draughts, warm caps.'], { shop: ['potion', 'ether', 'leather_cap', 'padded_vest', 'pelt_legs'] }),
    nerissa: npc('Nerissa', 'Harbor Master', look('#2f9c95', 'long', '#2f55a8', 'coat'), ['The tide brings things up now. Old things.']),
    coral: npc('Coral', 'Merchant', look('#cf6430', 'ponytail', '#e8e4da', 'vest'), ['Goods from across the sea!'], { shop: ['potion', 'ether', 'padded_vest', 'dew_ring'] }),
    jonas: npc('Jonas', 'Fisher', look('#d3d6e2', 'shaved', '#2f55a8', 'vest', 'none', '#d29b35', '#a86d46'), ['Walk the long pier south and you will reach Gull Isle.']),
    vint: npc('Vint', 'Innkeeper', look('#73432b', 'short', '#6a449c'), ['The Salty Lantern has a room for you.'], { inn: true }),
    tablet: { name: 'Guardian Tablet', title: 'Ancient writing', object: 'tablet', lore: true, lines: ['"Five stood watch over Aetheria: of Root, of Stone, of Tide, of Flame, and one whose name is cut away."', '"When the fifth is called from beyond the sky, the others will sleep so that it cannot wake."', 'Below, a scratched line: "The wyrm with void wings is only its herald."'] },
    journal: { name: 'Weathered Journal', title: 'Left by a traveller', object: 'tablet', lore: true, lines: ['"Day 40. The stag that walks here was a companion of the Guardian of Tide."', '"It will not harm you unless you strike first. Remember that."'] }
  };

  // Blacksmith recipes: result -> materials and gold.
  Aether.recipes = {
    fang_sword: { need: { goblin_fang: 5 }, gold: 60 }, ash_boots: { need: { ash_pelt: 4 }, gold: 80 },
    ore_blade: { need: { iron_ore: 5 }, gold: 150 }, pelt_legs: { need: { ash_pelt: 3 }, gold: 40 },
    stone_ring: { need: { iron_ore: 3 }, gold: 60 }, chain_mail: { need: { iron_ore: 6, tough_hide: 3 }, gold: 220 },
    dawn_sword: { need: { ember_core: 4, crystal_shard: 3 }, gold: 900 }, dawn_mail: { need: { crystal_shard: 4, frost_fang: 4 }, gold: 1000 }
  };

  // turnIn: who you hand the quest to, if it is not the one who gave it.
  const q = (title, category, giver, desc, goals, reward, need = {}, turnIn = giver) => ({ title, category, giver, desc, goals, reward, need, turnIn });
  const kill = (target, n) => ({ type: 'kill', target, n }), bring = (item, n) => ({ type: 'bring', item, n }), visit = map => ({ type: 'visit', map, n: 1 });
  const talk = who => ({ type: 'talk', who, n: 1 }), read = who => ({ type: 'talk', who, n: 1 });
  Aether.quests = {
    arrival: q('A New Adventurer', 'Main', 'maren', 'Introduce yourself to the Guildmaster east of the square.', [talk('bren')], { exp: 30, gold: 20 }, {}, 'bren'),
    meadow: q('Restless Meadow', 'Main', 'bren', 'Slimes are crowding the meadow northwest of the village.', [kill('slime', 3)], { exp: 80, gold: 40, items: { potion: 3 } }, { quest: 'arrival' }),
    west: q('Voices in the Wood', 'Main', 'maren', 'Travel west through Greenfield and speak with Sela in Elderwood.', [talk('sela')], { exp: 120, gold: 50 }, { quest: 'meadow' }, 'sela'),
    shrine: q('The Silent Shrine', 'Main', 'sela', 'Find the Guardian Tablet in the Ancient Ruins.', [read('tablet')], { exp: 220, gold: 80, items: { dew_ring: 1 } }, { quest: 'west' }),
    crest: q('What the Thorn Carried', 'Main', 'scholar', 'Old Thornback in Greenfield carries a carved crest. Bring it to Ilo.', [bring('thorn_crest', 1)], { exp: 400, gold: 150 }, { quest: 'shrine' }),
    herald: q('Herald of the Void', 'Boss', 'sela', 'Vharzul nests in the southern court of the ruins. Bring friends.', [kill('dragon', 1)], { exp: 1500, gold: 600, items: { void_blade: 1 } }, { quest: 'crest', level: 10 }),
    dew: q('Dew for the Inn', 'Side', 'hana', 'Hana brews a tonic from slime dew.', [bring('slime_dew', 3)], { exp: 60, gold: 45, items: { potion: 2 } }),
    fangs: q('Fang Trouble', 'Hunting', 'bren', 'Goblins haunt Greenfield Forest.', [kill('goblin', 4)], { exp: 150, gold: 90 }, { level: 3 }),
    wolves: q('Ashmane Cull', 'Hunting', 'brakka', 'Wolves stalk the mountain path.', [kill('wolf', 3)], { exp: 220, gold: 100 }, { level: 6 }),
    bats: q('Wings in the Dark', 'Hunting', 'gimm', 'Clear the bats from the Deep Mines.', [kill('bat', 4)], { exp: 260, gold: 110 }, { level: 7 }),
    ore: q('Ore for the Forge', 'Collection', 'brakka', 'Stone golems carry good iron.', [bring('iron_ore', 3)], { exp: 280, gold: 140, items: { stone_ring: 1 } }, { level: 8 }),
    shells: q('Harbor Charms', 'Collection', 'nerissa', 'Collect shells from the crabs on the coast.', [bring('shell', 4)], { exp: 180, gold: 120 }),
    cartographer: q('The Far Corners', 'Exploration', 'scholar', 'Set foot in Stonehelm, Azure Harbor and Gull Isle.', [visit('stonehelm'), visit('harbor'), visit('isle')], { exp: 350, gold: 200 }),
    thornback: q('The Old One', 'Boss', 'bren', 'Defeat Old Thornback.', [kill('thorn', 1)], { exp: 450, gold: 200 }, { level: 8 }),
    // Class quests: Bren trains every class. Each one teaches a skill.
    ...Object.fromEntries([
      ['warrior', 'The Unbroken Line', kill('golem', 3)], ['archer', 'Eyes of the Hawk', kill('wolf', 6)], ['mage', 'A Spark in the Dark', kill('bat', 8)],
      ['assassin', 'Unseen Blade', kill('goblin', 10)], ['cleric', 'Waters of Mercy', bring('slime_dew', 8)], ['lancer', 'Break the Stone', kill('golem', 3)],
      ['guardian', 'Hold the Shore', kill('crab', 8)], ['fighter', 'Faster than Fangs', kill('wolf', 6)]
    ].map(([cls, title, goal]) => {
      const skill = Aether.classes[cls].more[1];
      return ['class_' + cls, q(title, 'Class', 'bren', 'A trial for a ' + Aether.classes[cls].name + '. It teaches ' + Aether.skills[skill].name + '.', [goal], { exp: 300, skill }, { cls, level: 12 })];
    })),
    // Hidden: it is never offered. It completes by itself.
    untouched: q('Untouchable', 'Hidden', '', 'You felled Old Thornback without taking a single hit.', [{ type: 'flawless', target: 'thorn', n: 1 }], { exp: 500, items: { thorn_charm: 1 } })
  };
})();

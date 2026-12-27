// The creatures of the wider world. One line each: name, level, body shape, colors,
// and how it fights. Numbers come from the level and the kind of fighter it is.
(function () {
  const types = Aether.monsterTypes;
  // attacks, built from the monster's level
  const hit = L => 7 + L * 1.25;
  const A = {
    swipe: L => ({ shape: 'swing', range: 28, arc: 2, windup: 0.55, damage: hit(L) }),
    bite: L => ({ shape: 'swing', range: 24, arc: 1.5, windup: 0.4, damage: hit(L) * 0.8 }),
    rush: L => ({ shape: 'charge', range: 80, width: 16, windup: 0.65, speed: 250, damage: hit(L) * 1.2 }),
    pounce: L => ({ shape: 'charge', range: 56, width: 14, windup: 0.45, speed: 230, damage: hit(L) }),
    shot: L => ({ shape: 'bolt', range: 130, width: 9, windup: 0.6, speed: 150, damage: hit(L) * 0.9 }),
    spell: L => ({ shape: 'bolt', range: 140, width: 11, windup: 0.75, speed: 125, damage: hit(L), magic: true }),
    quake: L => ({ shape: 'ring', range: 46, windup: 0.9, damage: hit(L) * 1.1, magic: true }),
    nova: L => ({ shape: 'ring', range: 80, windup: 1.15, damage: hit(L) * 1.2, magic: true }),
    fall: L => ({ shape: 'meteor', radius: 26, range: 170, windup: 1.05, damage: hit(L) * 1.1, magic: true }),
    sweep: L => ({ shape: 'swing', range: 56, arc: 2.6, windup: 0.85, damage: hit(L) * 1.3 }),
    dash: L => ({ shape: 'charge', range: 130, width: 32, windup: 0.9, speed: 270, damage: hit(L) * 1.4 })
  };
  // kind of fighter: [health, defense, speed, exp, behavior, sight, radius, extra]
  const ROLE = {
    fighter: [1, 1, 44, 1, 'aggressive', 90, 8, {}], fast: [0.7, 0.6, 68, 1, 'aggressive', 95, 7, {}], heavy: [2.2, 1.8, 26, 1.9, 'defensive', 70, 11, {}],
    pack: [0.8, 0.7, 60, 0.9, 'territorial', 85, 8, { pack: true }], ranged: [0.7, 0.6, 38, 1.1, 'aggressive', 130, 8, { kite: true }], lurker: [1, 1, 52, 1.2, 'aggressive', 55, 8, { ambush: true }],
    meek: [0.6, 0.4, 50, 0.7, 'passive', 70, 7, { coward: true }], guard: [1.5, 1.4, 36, 1.4, 'territorial', 80, 10, {}]
  };
  function add(id, name, level, role, body, colors, attacks, drops, habitat, lore, extra = {}) {
    const [hp, def, speed, exp, behavior, sight, r, more] = ROLE[role];
    types[id] = { name, level, hp: Math.round((24 + level * 13) * hp), defense: Math.round(level * 0.4 * def), speed, exp: Math.round((8 + level * 5.5) * exp),
      behavior, sight, r, habitat, body, colors, attacks: attacks.map(a => A[a](level)), lore,
      drops: [['gold', 1, Math.round(3 + level * 1.8)], ...drops], ...more, ...extra };
  }
  const potion = L => ['potion', 0.12, 1];

  add('boar', 'Rootsnout Boar', 5, 'guard', 'beast', ['#8a5a3c', '#b98a62', '#f4eeda'], ['rush', 'bite'], [['tough_hide', 0.5, 1], potion()], 'Greenfield Plains', 'Digs up whatever you buried, then eats it.', { feature: 'tusks' });
  add('hopper', 'Meadow Hopper', 3, 'meek', 'beast', ['#c9b89a', '#efe4cc', '#ff8fa8'], ['pounce'], [['tough_hide', 0.25, 1]], 'Greenfield Plains', 'Runs when hurt. Most sensible creature in Aetheria.', { feature: 'ears' });
  add('otterfang', 'Fang Otter', 12, 'fast', 'beast', ['#5a6a72', '#8fa2aa', '#e8f6ff'], ['pounce', 'bite'], [['tough_hide', 0.4, 1], potion()], 'Silver Falls', 'Steals lures, hooks and occasionally fishermen.');
  add('dragonfly', 'Glassfly', 13, 'fast', 'flyer', ['#2f9c95', '#9ff0e8', '#1b4a58'], ['pounce'], [['glass_wing', 0.4, 1]], 'Silver Falls', 'Its wings ring like a struck glass.');
  add('ram', 'Cliffhorn Ram', 18, 'guard', 'beast', ['#d8d2c4', '#fff', '#8a6a3a'], ['rush', 'swipe'], [['tough_hide', 0.6, 1], potion()], 'Sunward Highlands', 'Has never once backed down from a cliff edge.', { feature: 'horns' });
  add('harpy', 'Gale Harpy', 20, 'ranged', 'flyer', ['#b08a5a', '#e8c898', '#c0353b'], ['shot', 'pounce'], [['glass_wing', 0.5, 1], ['ether', 0.15, 1]], 'Highlands, Frontier Road', 'Throws her own feathers, and grows them back furious.');
  add('sporeling', 'Sporeling', 14, 'pack', 'plant', ['#c0457a', '#ff9ac8', '#d8ccb0'], ['bite', 'quake'], [['spore_cap', 0.6, 1], potion()], 'Enchanted Forest, Rootbound Hollow', 'Where one stands, the ground is already full of others.');
  add('vineweaver', 'Vineweaver', 17, 'ranged', 'plant', ['#3f8c3a', '#8cd96a', '#e24d7a'], ['shot', 'swipe'], [['spore_cap', 0.4, 1], ['ether', 0.2, 1]], 'Enchanted Forest', 'Pretends to be a flower bed until it has your measure.', { feature: 'thorns' });
  add('moth', 'Dusk Moth', 16, 'fast', 'flyer', ['#6e4aa8', '#c8a8ff', '#ffe66d'], ['pounce', 'quake'], [['glass_wing', 0.4, 1]], 'Enchanted Forest', 'The dust on its wings makes you remember other people’s dreams.');
  add('shade', 'Night Shade', 15, 'fast', 'wraith', ['#2a2448', '#6a5ca8', '#ff5ad8'], ['swipe', 'pounce'], [['shade_cloth', 0.4, 1], ['ether', 0.2, 1]], 'Wild country, after dark', 'Only walks when the lamps are lit elsewhere.', { exp: 130 });
  add('wisp', 'Pale Wisp', 19, 'ranged', 'wraith', ['#2f7a8a', '#9ff0ff', '#ffffff'], ['spell'], [['shade_cloth', 0.3, 1], ['ether', 0.4, 1]], 'Fens and old stones, after dark', 'Follow it and you will find something. Not necessarily yourself.', { exp: 160 });
  add('bandit', 'Road Bandit', 22, 'fighter', 'humanoid', ['#6a3a2a', '#e8b088', '#c0353b'], ['swipe', 'shot'], [['silver_daggers', 0.02, 1], ['hi_potion', 0.15, 1]], 'Glass Dunes, Frontier Road', 'Used to be a tax collector. Says the hours are better now.', { feature: 'hood' });
  add('werebeast', 'Moonmaw', 34, 'fighter', 'humanoid', ['#4a3a4a', '#8a7288', '#ffd34d'], ['pounce', 'swipe', 'quake'], [['tough_hide', 0.8, 1], ['hi_potion', 0.3, 1], ['dawn_ring', 0.02, 1]], 'Frontier Road, after dark', 'By day, someone at Thornwatch complains of sore knees.', { feature: 'claws', hp: 900, exp: 520, coward: false });
  add('frostwolf', 'Rimefang', 24, 'pack', 'beast', ['#cfe4f4', '#ffffff', '#63c8ee'], ['rush', 'bite'], [['frost_fang', 0.5, 1], potion()], 'Frost Fields', 'Breathes out snow. Breathes in your warmth.', { feature: 'mane' });
  add('icewisp', 'Frost Sprite', 26, 'ranged', 'elemental', ['#4f9ce0', '#bfefff', '#ffffff'], ['spell', 'quake'], [['frost_fang', 0.4, 1], ['hi_ether', 0.15, 1]], 'Frost Fields', 'A snowflake that decided to hold a grudge.');
  add('yeti', 'Snow Hulk', 29, 'heavy', 'golem', ['#dfe8f4', '#ffffff', '#4f7ac0'], ['sweep', 'quake'], [['frost_fang', 0.8, 1], ['hi_potion', 0.3, 1]], 'Frost Fields', 'Enormous, patient and very bad at sharing caves.');
  add('emberling', 'Emberling', 30, 'pack', 'elemental', ['#d8481c', '#ffb03a', '#fff0a0'], ['pounce', 'bite'], [['ember_core', 0.5, 1]], 'Cinder Road, Forge of Flame', 'A campfire that wants to see the world.');
  add('salamander', 'Cinder Salamander', 32, 'ranged', 'serpent', ['#c0352b', '#ff8b4c', '#ffd34d'], ['spell', 'swipe'], [['ember_core', 0.5, 1], ['hi_ether', 0.15, 1]], 'Cinder Road', 'Sleeps in lava. Wakes cranky.');
  add('magmabeetle', 'Magma Beetle', 33, 'heavy', 'bug', ['#4a2a2a', '#8a4a3a', '#ff7a2c'], ['rush', 'quake'], [['ember_core', 0.7, 1], ['iron_ore', 0.6, 2]], 'Cinder Road, Forge of Flame', 'Its shell is last year’s lava.');
  add('ashwraith', 'Ash Wraith', 38, 'ranged', 'wraith', ['#4a4048', '#a89a9a', '#ff7a2c'], ['spell', 'fall'], [['shade_cloth', 0.6, 1], ['hi_ether', 0.25, 1]], 'Cinder Road after dark', 'What is left when a promise burns.', { exp: 480 });
  add('scorpion', 'Dune Stinger', 26, 'guard', 'bug', ['#c9963c', '#f2cc72', '#8a2c30'], ['swipe', 'rush'], [['sand_scale', 0.6, 1], potion()], 'Glass Dunes', 'Waits under the sand for a polite, slow traveller.');
  add('sandserpent', 'Sand Serpent', 28, 'lurker', 'serpent', ['#d8b35c', '#f8e4a8', '#8a5a2c'], ['rush', 'bite'], [['sand_scale', 0.7, 1]], 'Glass Dunes', 'You will not see it. Watch for the sand that breathes.');
  add('mummy', 'Wrapped Sentry', 31, 'heavy', 'humanoid', ['#d8cfb0', '#f4efe2', '#63e0ee'], ['sweep', 'swipe'], [['shade_cloth', 0.6, 1], ['hi_potion', 0.2, 1]], 'Dunes after dark, Temple of Sand', 'Still on duty. Nobody told him the dynasty ended.', { feature: 'wraps' });
  add('toad', 'Bog Toad', 20, 'guard', 'beast', ['#5a7a3a', '#9cbc5a', '#ffd34d'], ['shot', 'pounce'], [['bog_gel', 0.6, 1], potion()], 'Weeping Fen', 'Spits with real accuracy and no remorse.', { feature: 'frog' });
  add('leech', 'Fen Leech', 19, 'pack', 'serpent', ['#4a2a4a', '#8a5a8a', '#e24d7a'], ['pounce', 'bite'], [['bog_gel', 0.4, 1]], 'Weeping Fen, Drowned Chapel', 'The fen’s way of asking for a donation.');
  add('bogshambler', 'Bog Shambler', 25, 'heavy', 'plant', ['#4a5a32', '#8a9a52', '#ffcc33'], ['sweep', 'quake'], [['bog_gel', 0.9, 2], ['hi_potion', 0.25, 1]], 'Weeping Fen', 'A walking patch of everything the fen swallowed.', { feature: 'thorns' });
  add('drowned', 'Drowned Sailor', 23, 'fighter', 'humanoid', ['#2a5a6a', '#8fd0c0', '#e8fbff'], ['swipe', 'spell'], [['shell', 0.6, 1], ['hi_potion', 0.15, 1]], 'Shores after dark, Drowned Chapel', 'Keeps asking what year it is.', { feature: 'wraps' });
  add('cavespider', 'Silk Stalker', 21, 'lurker', 'bug', ['#3a2a4a', '#6a4a7a', '#ff3b30'], ['shot', 'pounce'], [['shade_cloth', 0.5, 1]], 'Howling Cave, Undercroft', 'Eight eyes, all of them judging.', { feature: 'legs' });
  add('crystalback', 'Crystalback', 36, 'heavy', 'bug', ['#3a3470', '#7a67f0', '#d6ccff'], ['rush', 'nova'], [['crystal_shard', 0.8, 1], ['hi_ether', 0.3, 1]], 'Undercroft Caverns', 'Grows one new spike for every thing it survives.', { feature: 'crystals' });
  add('sentinel', 'Hollow Sentinel', 30, 'guard', 'golem', ['#8a8478', '#b9b1a4', '#ffd34d'], ['sweep', 'quake'], [['iron_ore', 0.7, 2], ['crystal_shard', 0.2, 1]], 'Temples and the Sanctuary', 'Built to keep a door. Has forgotten which side he guards.');
  add('spiritling', 'Lantern Spirit', 28, 'ranged', 'elemental', ['#d29b35', '#ffe9a8', '#ffffff'], ['spell', 'fall'], [['crystal_shard', 0.3, 1], ['hi_ether', 0.3, 1]], 'Temples and the Sanctuary', 'Carries a light for someone who never came back.');

  // ---- dungeon masters: big, two phases. "later" attacks unlock below half health. ----
  function boss(id, name, level, body, colors, now, later, trophy, habitat, lore, extra = {}) {
    types[id] = { name, level, hp: 500 + level * 85, defense: Math.round(level * 0.5), speed: 36, exp: level * 70, behavior: 'aggressive', sight: 130, r: 18,
      habitat, body, colors, size: 2.3, boss: true, attacks: [...now, ...later].map(a => A[a](level)), later: now.length, lore,
      drops: [['gold', 1, level * 14], [trophy, 1, 1], ['hi_potion', 1, 2], ['dawn_ring', 0.06, 1]], ...extra };
  }
  boss('rootmother', 'Rootmother', 18, 'plant', ['#2f6a34', '#8cd96a', '#e24d7a'], ['sweep', 'quake'], ['fall', 'nova'], 'root_heart', 'Rootbound Hollow', 'The first tree the Guardian of Root planted, grown sick with waiting.', { feature: 'thorns' });
  boss('broodqueen', 'Brood Queen', 22, 'bug', ['#2a1a3a', '#6a3a7a', '#ff3b30'], ['sweep', 'shot'], ['dash', 'nova'], 'brood_silk', 'Howling Cave', 'The howling was never the wind.', { feature: 'legs' });
  boss('mireoracle', 'Mire Oracle', 27, 'wraith', ['#1f4a3a', '#6ac8a0', '#ffe66d'], ['spell', 'fall'], ['nova', 'quake'], 'oracle_eye', 'Drowned Chapel', 'She rang the chapel bell as it sank, and never stopped.');
  boss('moonstalker', 'Selkareth, Moon Stalker', 30, 'beast', ['#2a2448', '#8a7ae0', '#ffffff'], ['dash', 'swipe'], ['fall', 'nova'], 'moon_claw', 'The Moonlit Ring', 'A hunter that only accepts challengers who found it unaided.', { feature: 'horns', unique: true, speed: 56 });
  boss('templeguard', 'Aldrun, Temple Warden', 32, 'golem', ['#7d8a76', '#b8c4a8', '#63e0ee'], ['sweep', 'quake'], ['dash', 'fall'], 'temple_seal', 'Ancient Temple', 'He swore to hold the door until the Guardians returned. He is still holding it.');
  boss('sandking', 'The Sand King', 36, 'humanoid', ['#c9963c', '#f2d98a', '#c0353b'], ['sweep', 'spell'], ['nova', 'fall', 'dash'], 'sand_crown', 'Temple of Sand', 'The fifth note of the singing sand is his snoring.', { feature: 'crown' });
  boss('cindertitan', 'Cinder Titan', 42, 'golem', ['#4a2a2a', '#8a3a2a', '#ffb03a'], ['sweep', 'quake'], ['fall', 'nova', 'dash'], 'titan_core', 'Forge of Flame', 'The Guardian of Flame’s forge-servant, left to run without its master.');
  boss('crystalwyrm', 'Prism Wyrm', 40, 'serpent', ['#4a3bb8', '#9a8aff', '#8ff6ff'], ['sweep', 'spell'], ['dash', 'nova', 'fall'], 'wyrm_prism', 'Undercroft Caverns', 'Everything it eats, it remembers as light.', { feature: 'crystals' });
  boss('nameless', 'The Nameless Fifth', 50, 'wraith', ['#14102a', '#5a3aa0', '#ffd34d'], ['sweep', 'spell', 'quake'], ['nova', 'fall', 'dash'], 'nameless_shard', 'Guardian Sanctuary', 'The Guardian whose name was cut from every stone. It asks to be remembered.', { feature: 'crown', size: 2.8, hp: 6200, unique: true });
})();

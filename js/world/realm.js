// The wider world: settlements, wild areas and dungeons, placed as on the world map.
// Every place is a short description. To move a road, change `exits` on BOTH sides.
(function () {
  const M = Aether.maps, N = Aether.npcs;

  // ---- people ----
  const HAIR = ['#73432b', '#2a2533', '#e8c15a', '#cf6430', '#d3d6e2', '#6e4aa8', '#2f9c95', '#3f8a5a'];
  const SHIRT = ['#2f55a8', '#c0353b', '#3f8a5a', '#6a449c', '#d29b35', '#e8e4da', '#2c2a38', '#2f9c95'];
  const SKIN = ['#f6c9a4', '#dca070', '#a86d46'];
  const look = n => ({ hair: HAIR[n % 8], hairStyle: ['short', 'long', 'ponytail', 'spiky', 'shaved'][(n * 3) % 5], shirt: SHIRT[(n * 5 + 2) % 8],
    outfit: ['tunic', 'vest', 'coat', 'robe'][(n * 7) % 4], accessory: ['none', 'none', 'headband', 'scarf', 'glasses'][(n * 2) % 5], trim: '#d29b35', skin: SKIN[n % 3] });

  // What each kind of building offers. tier 1 to 3 = how good the shelves are.
  const SHOPS = {
    sword: [['sword', 'bow', 'staff', 'daggers', 'mace', 'spear', 'bulwark', 'gauntlets', 'greatsword', 'axe', 'crossbow', 'spellbook'],
      ['silver_sword', 'silver_bow', 'silver_staff', 'silver_daggers', 'silver_mace', 'silver_spear', 'silver_bulwark', 'silver_gauntlets', 'silver_greatsword', 'silver_axe', 'silver_crossbow', 'silver_spellbook'],
      ['dawn_sword', 'dawn_bow', 'dawn_staff', 'dawn_daggers', 'dawn_mace', 'dawn_spear', 'dawn_bulwark', 'dawn_gauntlets', 'dawn_greatsword', 'dawn_axe', 'dawn_crossbow', 'dawn_spellbook']],
    armor: [['leather_cap', 'padded_vest', 'leather_gloves', 'pelt_legs'], ['iron_helm', 'chain_mail', 'iron_gloves', 'iron_greaves', 'iron_boots'], ['dawn_helm', 'dawn_mail', 'dawn_gloves', 'dawn_greaves', 'dawn_boots']],
    bag: [['potion', 'ether'], ['potion', 'ether', 'hi_potion', 'hi_ether'], ['hi_potion', 'hi_ether', 'elixir']],
    potion: [['potion', 'ether'], ['potion', 'ether', 'hi_potion', 'hi_ether'], ['hi_potion', 'hi_ether', 'elixir']],
    mug: [['bread', 'stew'], ['bread', 'stew', 'feast'], ['stew', 'feast']],
    gavel: [['dew_ring'], ['might_ring', 'sage_ring'], ['dawn_ring', 'might_ring', 'sage_ring']]
  };
  const ROLES = {
    bed: { title: 'Innkeeper', extra: () => ({ inn: true }), line: 'The beds are clean and the soup is hot.' },
    anvil: { title: 'Blacksmith', extra: t => ({ smith: [['fang_sword', 'ash_boots', 'stone_ring'], ['ore_blade', 'pelt_legs', 'stone_ring', 'chain_mail'], ['dawn_sword', 'dawn_mail', 'ore_blade']][t - 1] }), line: 'Bring me materials and gold, leave with steel.' },
    sword: { title: 'Weapons', extra: t => ({ shop: SHOPS.sword[t - 1] }), line: 'Pick one up. Feel the weight before you pay.' },
    armor: { title: 'Armorer', extra: t => ({ shop: SHOPS.armor[t - 1] }), line: 'A dent in the plate is better than a dent in you.' },
    bag: { title: 'General Store', extra: t => ({ shop: SHOPS.bag[t - 1] }), line: 'Everything you forgot to pack.' },
    potion: { title: 'Alchemist', extra: t => ({ shop: SHOPS.potion[t - 1] }), line: 'Red for wounds, blue for the head.' },
    mug: { title: 'Tavern Keeper', extra: t => ({ shop: SHOPS.mug[t - 1] }), line: 'Sit down. Nobody fights well on an empty stomach.' },
    star: { title: 'Guild Clerk', extra: () => ({ guild: true }), line: 'The board is full. It is always full.' },
    coin: { title: 'Banker', extra: () => ({ bank: true }), line: 'Your goods are safe here, and in every bank of ours.' },
    book: { title: 'Librarian', extra: () => ({}), line: 'Softly. The older books startle.' },
    temple: { title: 'Priest', extra: () => ({ healer: true }), line: 'The Five may be silent. We still keep their lamps.' },
    arena: { title: 'Arena Master', extra: () => ({}), line: 'The posts hit back with nothing but your own shame. Practise.' },
    gavel: { title: 'Auctioneer', extra: t => ({ shop: SHOPS.gavel[t - 1] }), line: 'Rare pieces, fixed prices. I dislike shouting.' },
    crown: { title: 'Chancellor', extra: () => ({}), line: 'The throne waits. So do I.' },
    home: { title: 'Resident', extra: () => ({}), line: 'Oh! You could have knocked. Never mind, tea?' }
  };
  // Names are built from two halves, so the whole world has no repeats.
  const FIRST = ['Al', 'Be', 'Cas', 'Da', 'Em', 'Fi', 'Gor', 'Hes', 'I', 'Jo', 'Kel', 'Lu', 'Ma', 'Nes', 'Or', 'Pe', 'Quil', 'Rus', 'San', 'To', 'Ul', 'Ves', 'Wren', 'Ya', 'Ze', 'Bram', 'Cy', 'Dov', 'El', 'Fer'];
  const LAST = ['da', 'ro', 'sin', 'lia', 'ric', 'ra', 'ta', 'vo', 'na', 'ren', 'ek', 'rin', 'tra', 'vin', 'wyn', 'mar', 'len'];
  let count = 0;
  function person(id, title, lines, extra, lore, topics) {
    const n = count++, name = FIRST[n % FIRST.length] + LAST[(n * 7) % LAST.length];
    N[id] = { name, title, look: look(n), lines, ...extra };
    Aether.talk[id] = { hello: [lines[0], 'Good to see you again.'], bye: ['Safe roads.', 'Come back soon.', 'Watch the ground.'][n % 3], topics: topics || [['Tell me about ' + lore[0] + '.', lore[1]]] };
    return id;
  }

  // ---- settlements ----
  // slots: where buildings stand (top-left tile). Each town has its own street plan.
  const PLANS = {
    castle: [[8, 8], [15, 8], [44, 8], [51, 8], [8, 15], [15, 15], [44, 15], [51, 15], [8, 28], [15, 28], [44, 28], [51, 28], [8, 36], [15, 36], [44, 36], [51, 36], [36, 36], [22, 8]],
    ring: [[18, 9], [25, 6], [38, 9], [10, 16], [46, 16], [8, 28], [48, 28], [16, 34], [26, 37], [38, 34], [20, 16], [38, 16], [20, 29], [38, 29], [47, 7], [8, 7]],
    fort: [[9, 9], [17, 9], [40, 9], [48, 9], [9, 16], [48, 16], [9, 29], [48, 29], [9, 36], [17, 36], [40, 36], [48, 36], [20, 17], [37, 17]],
    boardwalk: [[8, 7], [20, 12], [38, 7], [50, 12], [8, 17], [38, 16], [12, 28], [24, 32], [38, 29], [50, 33], [20, 39], [38, 39], [48, 17], [8, 36]],
    courtyard: [[14, 10], [22, 8], [36, 8], [44, 10], [12, 17], [46, 17], [12, 28], [46, 28], [14, 35], [22, 37], [36, 37], [44, 35], [22, 16], [36, 29]],
    terraces: [[8, 8], [18, 8], [36, 8], [48, 8], [12, 16], [42, 16], [8, 28], [20, 28], [36, 28], [50, 28], [14, 37], [44, 37], [24, 16], [34, 37]],
    street: [[6, 15], [13, 15], [20, 15], [36, 15], [43, 15], [50, 15], [6, 28], [13, 28], [20, 28], [36, 28], [43, 28], [50, 28], [20, 8], [36, 36]]
  };
  const EVERY = ['bed', 'anvil', 'sword', 'armor', 'bag', 'potion', 'mug', 'star', 'coin'];
  const ROOFS = Object.keys(Aether.roofs);

  function town(id, name, o) {
    const slots = PLANS[o.plan], kinds = [...EVERY, ...(o.extra || []), '', ''];
    const houses = kinds.slice(0, slots.length).map((kind, i) => [o.roofs[i % o.roofs.length], slots[i][0], slots[i][1], kind, 5]);
    const keepers = {};
    let homes = 0;
    const list = houses.map(h => {
      const kind = h[3], key = kind || 'home' + (++homes), role = ROLES[kind || 'home'];
      keepers[key] = person(id + '_' + key, role.title, [role.line], role.extra(o.tier), o.lore);
      return [...h, key];
    });
    M[id] = { name, w: 64, h: 48, safe: true, ground: o.ground, tree: o.tree, exits: o.exits, pos: o.pos, style: o.style,
      paint: o.paint || [], houses: list, keepers, props: o.props || [], walls: o.walls, npcs: [] };
    (o.people || []).forEach(([x, y, title, line, topic, answer], i) => {
      const nid = person(id + '_p' + i, title, [line], {}, o.lore, topic && [[topic, answer]]);
      M[id].npcs.push([nid, x, y]);
    });
  }

  const lamps = [['lamp', 27, 20], ['lamp', 36, 20], ['lamp', 27, 27], ['lamp', 36, 27]];
  town('aurelion', 'Aurelion', { tier: 2, plan: 'castle', extra: ['book', 'temple', 'arena', 'gavel', 'crown'], ground: 'grass', tree: 'tree', walls: 'rampart',
    roofs: ['blue', 'guild', 'slate'], style: { wall: '#e8e8ee', beam: '#7a86a8' }, pos: [500, 250], exits: { S: 'greenfield', W: 'highlands', N: 'frostfields' },
    paint: [['cobble', 6, 6, 52, 36], ['grass', 24, 8, 4, 6], ['grass', 36, 8, 4, 6]], props: [...lamps, ['fountain', 27, 30], ['stall', 22, 26], ['stall', 39, 26], ['tree', 25, 10], ['tree', 37, 10], ['barrel', 23, 27], ['crate', 41, 27]],
    lore: ['the throne', ['The last queen rode north to ask the Guardians why they were silent.', 'Her horse came back. The council has ruled "in trust" ever since.']],
    people: [[26, 24, 'Guard', 'The gates stay open. Trouble seldom knocks anyway.', 'Anything unusual lately?', ['Frost on the north road in midsummer. Make of that what you like.']], [38, 24, 'Town Crier', 'Hear ye! Mostly hear about turnips.', 'What is the news?', ['Sundara reports the sand is singing. Emberfall reports the mountain is not.']]] });
  town('velmora', 'Velmora', { tier: 2, plan: 'ring', extra: ['book', 'arena', 'gavel'], ground: 'grass', tree: 'tree', roofs: ['red', 'green', 'blue', 'guild'], style: { wall: '#ffe9c9', beam: '#c0353b' },
    pos: [760, 360], exits: { S: 'coast', N: 'thornroad' }, paint: [['cobble', 22, 17, 20, 14], ['path', 16, 23, 32, 3], ['water', 50, 38, 12, 8]],
    props: [...lamps, ['fountain', 30, 28], ['stall', 24, 19], ['stall', 37, 19], ['stall', 24, 28], ['stall', 37, 28], ['barrel', 26, 30], ['crate', 41, 32], ['lamp', 16, 22], ['lamp', 47, 22]],
    lore: ['the festival', ['Velmora celebrates every night that nothing eats us.', 'Lately we celebrate a little harder. You work it out.']],
    people: [[26, 22, 'Bard', 'A coin for a song, two for silence.', 'Sing me something.', ['Five lamps on a hill, and one is put out; nobody asks what the dark is about.']], [39, 22, 'Juggler', 'Do not distract me. Seriously. Knives.']] });
  town('silverreach', 'Silverreach', { tier: 2, plan: 'courtyard', extra: ['book', 'temple', 'gavel'], ground: 'grass', tree: 'tree', roofs: ['blue', 'slate'], style: { wall: '#eef4ff', beam: '#3f6fc4' },
    pos: [590, 405], exits: { W: 'silverlake' }, paint: [['cobble', 19, 14, 26, 20], ['water', 44, 2, 18, 8], ['water', 57, 10, 5, 32], ['water', 40, 43, 22, 3]],
    props: [...lamps, ['fountain', 30, 29], ['boat', 58, 20], ['boat', 58, 34], ['stall', 25, 26], ['barrel', 40, 20], ['bush', 20, 20], ['bush', 43, 28]],
    lore: ['the lake', ['On still nights you can see a second town in the water.', 'Its lamps are arranged like ours, except one building. We have nothing that stands there.']],
    people: [[24, 22, 'Fisher', 'The lake is in a mood.'], [40, 24, 'Scholar', 'I am mapping the reflection. Please do not splash.', 'A reflection?', ['A town that is not there. Or not there yet.']]] });
  town('frostmere', 'Frostmere', { tier: 3, plan: 'terraces', ground: 'snow', tree: 'pine', roofs: ['slate', 'blue'], style: { wall: '#c9a27c', beam: '#5a3820', top: 'snow' },
    pos: [300, 75], exits: { S: 'frostfields' }, paint: [['cobble', 24, 20, 16, 8], ['water', 3, 3, 10, 4], ['water', 52, 40, 9, 5]], props: [...lamps, ['campfire', 28, 24], ['campfire', 36, 24], ['barrel', 25, 22], ['crate', 38, 22], ['rock', 16, 23], ['rock', 47, 23]],
    lore: ['the long winter', ['It used to end. The Guardian of Stone would turn the mountains and let the spring through.', 'Now we count firewood.']],
    people: [[26, 26, 'Hunter', 'Walk where I walk. The snow has holes.'], [37, 26, 'Elder', 'My bones say storm. My bones are rarely wrong.', 'What lives out there?', ['White things that do not leave tracks. Carry fire.']]] });
  town('emberfall', 'Emberfall', { tier: 3, plan: 'fort', ground: 'ash', tree: 'deadtree', roofs: ['red', 'slate'], style: { wall: '#6d5a5a', beam: '#3a2a2e' },
    pos: [690, 95], exits: { S: 'ashpath' }, paint: [['cobble', 24, 19, 16, 10], ['lava', 2, 2, 60, 2], ['lava', 2, 4, 3, 16], ['lava', 59, 30, 3, 16]],
    props: [...lamps, ['campfire', 28, 24], ['forge', 36, 24], ['crate', 25, 21], ['barrel', 38, 21], ['rock', 20, 23], ['ore', 43, 23]],
    lore: ['the mountain', ['We built on its shoulder because the Guardian of Flame kept it asleep.', 'It has started to snore differently.']],
    people: [[26, 27, 'Ash Sweeper', 'Sweep, and by noon it is back. Honest work.'], [37, 27, 'Smoke Reader', 'The plume bends north. Bad.', 'Bad how?', ['Something under the mountain is turning over in its sleep.']]] });
  town('sundara', 'Sundara', { tier: 3, plan: 'courtyard', extra: ['temple', 'gavel'], ground: 'sand', tree: 'palm', roofs: ['red', 'green'], style: { wall: '#e8c58a', beam: '#a8713f', top: 'flat' },
    pos: [105, 215], exits: { E: 'dunes' }, paint: [['cobble', 20, 15, 24, 18], ['water', 28, 28, 9, 5], ['grass', 26, 27, 13, 1], ['grass', 26, 33, 13, 2]],
    props: [...lamps, ['palm', 26, 29], ['palm', 38, 29], ['stall', 22, 19], ['stall', 40, 19], ['barrel', 21, 30], ['crate', 42, 30], ['stall', 22, 26]],
    lore: ['the singing sand', ['At dusk the dunes hum in five notes. It used to be five.', 'Now one note is wrong, and the temple doors have opened.']],
    people: [[24, 23, 'Water Seller', 'Drink first, haggle after.'], [40, 23, 'Caravaner', 'Three camels out, two back. The third found something.', 'Found what?', ['A door in a dune where there was no door.']]] });
  town('mirehaven', 'Mirehaven', { tier: 2, plan: 'boardwalk', ground: 'mud', tree: 'deadtree', roofs: ['green', 'slate'], style: { wall: '#8a7a5a', beam: '#4a3a22' },
    pos: [170, 400], exits: { E: 'mirefen' }, paint: [['plank', 6, 23, 56, 3], ['plank', 30, 8, 3, 34], ['swamp', 3, 41, 26, 4], ['swamp', 45, 3, 16, 3], ['swamp', 3, 12, 4, 6]],
    props: [['lamp', 27, 22], ['lamp', 36, 22], ['lamp', 27, 27], ['lamp', 36, 27], ['campfire', 27, 30], ['barrel', 34, 30], ['crate', 35, 31], ['mushroom', 22, 22], ['mushroom', 44, 27]],
    lore: ['the fen', ['The fen keeps what it is given. Boats, boots, a whole chapel.', 'This month it has started giving things back.']],
    people: [[24, 27, 'Eel Catcher', 'Mind the third plank. It is a liar.'], [42, 22, 'Herbalist', 'Everything here is medicine or poison. Mostly both.', 'What came back?', ['A bell. It rings underwater at night.']]] });
  town('thornwatch', 'Thornwatch', { tier: 2, plan: 'fort', extra: ['arena'], ground: 'grass', tree: 'darktree', walls: 'palisade', roofs: ['slate', 'red'], style: { wall: '#a8713f', beam: '#3f2414' },
    pos: [870, 255], exits: { S: 'thornroad' }, paint: [['path', 18, 18, 28, 12]], props: [...lamps, ['campfire', 28, 27], ['crate', 24, 20], ['crate', 25, 20], ['barrel', 40, 20], ['fence', 40, 27], ['fence', 41, 27]],
    lore: ['the frontier', ['East of the wall the map is polite guesswork.', 'We hold the gate so the guesswork stays over there.']],
    people: [[26, 23, 'Sentry', 'Eyes up after dark.', 'What happens after dark?', ['Different things hunt. Bigger ones. They pay better, if you live.']], [38, 23, 'Scout', 'I saw antlers above the treeline.']] });
  town('dawnspire', 'Dawnspire', { tier: 3, plan: 'terraces', extra: ['temple'], ground: 'rock', tree: 'pine', roofs: ['guild', 'blue'], style: { wall: '#f4efe2', beam: '#d29b35' },
    pos: [220, 165], exits: { E: 'highlands' }, paint: [['cobble', 22, 19, 20, 10], ['grass', 6, 21, 14, 5], ['grass', 44, 21, 14, 5], ['snow', 3, 3, 58, 3]],
    props: [...lamps, ['pillar', 24, 20], ['pillar', 39, 20], ['pillar', 24, 27], ['pillar', 39, 27], ['bush', 10, 24], ['bush', 52, 24]],
    lore: ['the watchers', ['Dawnspire was built to watch the sky, not the road.', 'The order was: if the fifth star brightens, ring everything. It has started to.']],
    people: [[28, 25, 'Astronomer', 'One star is closer than yesterday.'], [36, 25, 'Novice', 'I ring the small bell. They do not trust me with the large one.']] });
  town('westreach', 'Westreach', { tier: 1, plan: 'street', ground: 'sand', tree: 'tree', roofs: ['red', 'green', 'blue'], style: { wall: '#f2d9a0', beam: '#8a5a34' },
    pos: [320, 440], exits: { E: 'plains', W: 'mirefen' }, paint: [['cobble', 4, 21, 56, 7]], props: [...lamps, ['stall', 24, 20], ['stall', 38, 20], ['stall', 24, 27], ['stall', 38, 27], ['crate', 27, 30], ['crate', 28, 30], ['barrel', 34, 30], ['barrel', 35, 30], ['lamp', 8, 21], ['lamp', 55, 27]],
    lore: ['the market', ['Every road west goes through us, and pays a little for the privilege.', 'Lately the carts from the fen arrive with no drivers.']],
    people: [[22, 24, 'Carter', 'Wheel, axle, patience. In that order.'], [42, 24, 'Trader', 'Buy low, sell to adventurers.']] });
  town('ashenford', 'Ashenford', { tier: 3, plan: 'ring', extra: ['book', 'temple'], ground: 'ruin', tree: 'darktree', roofs: ['slate', 'green'], style: { wall: '#b8b0a0', beam: '#5a6a58' },
    pos: [430, 505], exits: { E: 'ruins', S: 'sanctuary' }, paint: [['cobble', 24, 19, 16, 10], ['water', 2, 14, 5, 5], ['water', 57, 30, 5, 5]],
    props: [...lamps, ['pillar', 25, 20], ['pillar', 38, 20], ['pillar', 25, 27], ['pillar', 38, 27], ['pillar', 14, 24], ['pillar', 49, 24], ['rock', 16, 11]],
    lore: ['the old settlement', ['We are the descendants of the people who built the Guardians their houses.', 'We remember the fifth name. We agreed not to say it.']],
    people: [[28, 25, 'Keeper', 'The south door has waited a long time.', 'What is south?', ['The Sanctuary. It opens for those who have walked the four corners.']], [35, 25, 'Child', 'Gran says do not count to five out loud.']] });

  // ---- the four older villages get the rest of their facilities ----
  const add = (village, tier, list, lore) => {
    const def = M[village];
    def.keepers = def.keepers || {};
    for (const [kind, x, y, roof] of list) {
      const key = kind || 'home' + Object.keys(def.keepers).filter(k => k.startsWith('home')).length, role = ROLES[kind || 'home'];
      def.keepers[key] = person(village + '_' + key, role.title, [role.line], role.extra(tier), lore);
      def.houses.push([roof, x, y, kind, 5, key]);
    }
  };
  // Who already works in the houses each village started with.
  const stay = (village, table) => { M[village].keepers = table; M[village].houses = M[village].houses.map(h => [h[0], h[1], h[2], h[3], h[4] || 5, h[3]]); };
  N.marin = { name: 'Marin', title: 'Innkeeper', inn: true, look: look(3), lines: ['The Gull and Anchor. Beds are dry, mostly.'] };
  Aether.talk.marin = { hello: ['Welcome to the Gull and Anchor.', 'Back from the sea?'], bye: 'Dry socks to you.', topics: [['Busy season?', ['Sailors will not sail. So, very.']]] };
  stay('linden', { sword: 'tilda', potion: 'pell', bed: 'hana', anvil: 'dorn', star: 'bren' });
  stay('elderwood', { bed: 'mira', potion: 'orin', sword: 'fenn' });
  stay('stonehelm', { anvil: 'brakka', bed: 'ulla', potion: 'pip' });
  stay('harbor', { bed: 'marin', potion: 'coral' });

  M.linden.spawns = [];  // settlements are safe: the slimes live in Greenfield now
  M.greenfield.spawns.push(['slime', 42, 14], ['slime', 44, 26], ['slime', 34, 14]);
  add('linden', 1, [['bag', 16, 6, 'green'], ['armor', 23, 5, 'slate'], ['mug', 44, 16, 'red'], ['coin', 11, 15, 'blue'], ['', 36, 37, 'green'], ['', 10, 35, 'red']],
    ['the village', ['Linden has one fountain, eleven doors and no walls. We like it that way.']]);
  const grow = (village, w, h, shift) => { // bigger village: keep what is there, add streets around it
    const def = M[village], move = list => (list || []).forEach(p => { p[1] += shift[0]; p[2] += shift[1]; });
    move(def.paint); move(def.houses); move(def.props); move(def.npcs); def.w = w; def.h = h;
  };
  grow('elderwood', 64, 46, [10, 8]); grow('stonehelm', 64, 46, [10, 8]); grow('harbor', 64, 46, [10, 8]);
  add('elderwood', 1, [['anvil', 8, 12, 'slate'], ['star', 48, 13, 'guild'], ['bag', 8, 26, 'red'], ['armor', 49, 27, 'slate'], ['mug', 40, 34, 'red'], ['coin', 18, 34, 'blue'], ['', 8, 35, 'green'], ['', 51, 36, 'green']],
    ['the old trees', ['The oldest oak was planted by the Guardian of Root, the story goes.', 'It dropped all its leaves the night the Five went quiet.']]);
  add('stonehelm', 2, [['sword', 8, 14, 'red'], ['star', 48, 14, 'guild'], ['armor', 8, 34, 'slate'], ['bag', 48, 34, 'green'], ['mug', 20, 36, 'red'], ['coin', 38, 36, 'blue'], ['temple', 48, 27, 'slate'], ['', 8, 23, 'slate']],
    ['the mines', ['Every shaft below level nine is closed.', 'The closed ones have started knocking back.']]);
  add('harbor', 2, [['anvil', 8, 13, 'slate'], ['sword', 54, 9, 'red'], ['star', 8, 6, 'guild'], ['armor', 54, 17, 'slate'], ['bag', 5, 35, 'green'], ['mug', 20, 7, 'red'], ['coin', 40, 7, 'blue'], ['gavel', 6, 29, 'guild']],
    ['the tide', ['Twice a day the sea goes out. Last week it went out three times.']]);
  M.harbor.exits = { W: 'coast', S: 'isle' };

  // ---- world map positions and new roads for the older places ----
  const old = { linden: [430, 372], greenfield: [378, 330], elderwood: [295, 285], ruins: [505, 470], mountain: [560, 325], stonehelm: [655, 262], mines: [715, 298], coast: [650, 448], harbor: [815, 478], isle: [908, 525] };
  for (const [id, pos] of Object.entries(old)) M[id].pos = pos;
  const road = (id, more) => Object.assign(M[id].exits, more);
  road('linden', { S: 'silverlake' }); road('greenfield', { N: 'aurelion' }); road('elderwood', { W: 'enchanted' }); road('ruins', { W: 'ashenford', E: 'ancienttemple' });
  road('mountain', { E: 'cavedungeon' }); road('stonehelm', { N: 'ashpath' }); road('mines', { E: 'caverns' }); road('coast', { N: 'velmora' });

  // ---- wild areas ----
  // A seeded scatter, so every player sees the same trees and monsters.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function wild(id, name, o) {
    seed = [...id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483000 + 1;
    const w = 60, h = 44, used = [];
    const spot = () => {
      for (let tries = 0; tries < 200; tries++) {
        const x = 5 + Math.floor(random() * (w - 10)), y = 5 + Math.floor(random() * (h - 10));
        if (Math.abs(x - w / 2) < 6 && Math.abs(y - h / 2) < 6) continue;
        if ((o.paint || []).some(([t, px, py, pw, ph]) => ['water', 'lava', 'swamp'].includes(t) && x > px - 2 && x < px + pw + 1 && y > py - 2 && y < py + ph + 1)) continue;
        if (used.some(([a, b]) => Math.hypot(a - x, b - y) < 5)) continue;
        used.push([x, y]); return [x, y];
      }
      return [8, 8];
    };
    const spawns = [], night = [], props = [];
    for (const [type, n] of o.monsters) for (let i = 0; i < n; i++) spawns.push([type, ...spot()]);
    for (const [type, n] of o.night || []) for (let i = 0; i < n; i++) night.push([type, ...spot()]);
    for (const [prop, n] of o.things) for (let i = 0; i < n; i++) props.push([prop, ...spot()]);
    M[id] = { name, w, h, ground: o.ground, tree: o.tree, scatter: [o.tree, o.dense || 0.05], exits: o.exits, pos: o.pos, paint: o.paint || [], spawns, night, props, npcs: [] };
  }
  wild('highlands', 'Sunward Highlands', { ground: 'grass', tree: 'pine', pos: [315, 195], exits: { E: 'aurelion', W: 'dawnspire' }, paint: [['rock', 8, 6, 20, 10], ['rock', 36, 28, 18, 10], ['water', 40, 6, 8, 7]],
    monsters: [['ram', 4], ['harpy', 3], ['wolf', 3]], night: [['shade', 3]], things: [['rock', 14], ['ore', 3], ['chest', 2], ['herb', 4]] });
  wild('frostfields', 'Frost Fields', { ground: 'snow', tree: 'pine', pos: [400, 140], exits: { S: 'aurelion', N: 'frostmere' }, paint: [['water', 8, 8, 12, 8], ['water', 38, 26, 14, 9]],
    monsters: [['frostwolf', 5], ['icewisp', 3], ['yeti', 2]], night: [['shade', 2], ['frostwolf', 2]], things: [['rock', 8], ['crystal', 5], ['chest', 2], ['campfire', 1]] });
  wild('ashpath', 'Cinder Road', { ground: 'ash', tree: 'deadtree', pos: [650, 180], exits: { S: 'stonehelm', N: 'emberfall', E: 'volcano' }, paint: [['lava', 6, 6, 8, 12], ['lava', 42, 26, 12, 8], ['lava', 44, 6, 5, 9]],
    monsters: [['emberling', 4], ['salamander', 3], ['magmabeetle', 3]], night: [['ashwraith', 3]], things: [['rock', 12], ['ore', 6], ['chest', 2]] });
  wild('enchanted', 'Enchanted Forest', { ground: 'grass', tree: 'darktree', dense: 0.12, pos: [215, 290], exits: { E: 'elderwood', W: 'dunes', N: 'forestdungeon', S: 'hiddenarena' }, paint: [['water', 40, 8, 9, 7], ['water', 8, 28, 7, 8]],
    monsters: [['sporeling', 4], ['vineweaver', 3], ['moth', 3]], night: [['shade', 3], ['wisp', 2]], things: [['mushroom', 10], ['herb', 8], ['crystal', 3], ['chest', 2]] });
  wild('dunes', 'Glass Dunes', { ground: 'sand', tree: 'palm', dense: 0.015, pos: [165, 240], exits: { E: 'enchanted', W: 'sundara', N: 'deserttemple' }, paint: [['water', 26, 30, 9, 6], ['grass', 24, 28, 13, 2], ['grass', 24, 36, 13, 2]],
    monsters: [['scorpion', 4], ['sandserpent', 3], ['bandit', 3]], night: [['mummy', 3]], things: [['rock', 10], ['palm', 6], ['chest', 3], ['bones', 6]] });
  wild('mirefen', 'Weeping Fen', { ground: 'mud', tree: 'deadtree', dense: 0.08, pos: [240, 425], exits: { E: 'westreach', W: 'mirehaven', S: 'swampruins' }, paint: [['swamp', 8, 8, 12, 9], ['swamp', 36, 8, 14, 7], ['swamp', 10, 30, 10, 8], ['swamp', 40, 30, 11, 9]],
    monsters: [['toad', 4], ['leech', 4], ['bogshambler', 2]], night: [['wisp', 4]], things: [['mushroom', 8], ['herb', 6], ['bones', 3], ['chest', 2]] });
  wild('plains', 'Greenfield Plains', { ground: 'grass', tree: 'tree', dense: 0.015, pos: [400, 418], exits: { E: 'silverlake', W: 'westreach' }, paint: [['path', 4, 20, 52, 3]],
    monsters: [['slime', 5], ['boar', 3], ['hopper', 4]], night: [['wolf', 3], ['shade', 2]], things: [['bush', 12], ['herb', 6], ['fence', 6], ['chest', 2], ['crate', 2]] });
  wild('silverlake', 'Silver Falls', { ground: 'grass', tree: 'tree', dense: 0.06, pos: [505, 418], exits: { N: 'linden', E: 'silverreach', W: 'plains' }, paint: [['rock', 36, 3, 20, 6], ['water', 42, 3, 5, 14], ['water', 34, 15, 20, 10], ['water', 8, 28, 14, 10], ['plank', 33, 21, 22, 3]],
    monsters: [['slime', 3], ['otterfang', 3], ['dragonfly', 3]], night: [['wisp', 3]], things: [['bush', 8], ['herb', 6], ['rock', 8], ['chest', 2]] });
  wild('thornroad', 'Frontier Road', { ground: 'grass', tree: 'darktree', dense: 0.09, pos: [810, 310], exits: { S: 'velmora', N: 'thornwatch' }, paint: [['path', 28, 3, 3, 38], ['water', 6, 10, 9, 7]],
    monsters: [['bandit', 4], ['boar', 3], ['harpy', 2]], night: [['werebeast', 2], ['shade', 3]], things: [['bush', 8], ['crate', 3], ['campfire', 1], ['chest', 2]] });
  for (const id of ['greenfield', 'mountain', 'coast', 'ruins', 'isle']) M[id].night = [];
  M.greenfield.night = [['shade', 16, 26], ['shade', 38, 28], ['wisp', 26, 9]];
  M.mountain.night = [['shade', 22, 22], ['frostwolf', 12, 10]];
  M.coast.night = [['drowned', 18, 14], ['drowned', 34, 14]];
  M.ruins.night = [['wisp', 14, 22], ['wisp', 34, 22]];
  M.isle.night = [['drowned', 20, 18]];

  // ---- dungeons ----
  // rooms: [x, y, width, height]. The first room is the entrance, the last is the boss.
  // links: which rooms have a corridor. gate: the corridor that needs the runes.
  function dungeon(id, name, o) {
    M[id] = { name, w: 56, h: 44, dungeon: true, floor: o.floor, wallColor: o.wall, ground: o.floor, tree: 'rock', dark: !!o.dark, exits: o.exits, pos: o.pos,
      rooms: o.rooms, links: o.links, gate: o.gate, pool: o.pool, boss: o.boss, spikes: o.spikes || 5, npcs: [], spawns: [], props: [] };
  }
  // Four floor plans, reused with different monsters, traps and colors.
  const PLAN = {
    south: { rooms: [[22, 34, 12, 8], [6, 30, 11, 9], [6, 16, 11, 9], [22, 20, 12, 9], [39, 24, 12, 10], [39, 14, 10, 7], [18, 3, 20, 12]], links: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [3, 6]], gate: 5 },
    north: { rooms: [[22, 2, 12, 8], [39, 5, 11, 9], [39, 19, 11, 9], [22, 15, 12, 9], [5, 10, 12, 10], [6, 25, 10, 7], [17, 30, 22, 12]], links: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [3, 6]], gate: 5 },
    west: { rooms: [[2, 17, 10, 10], [15, 4, 11, 9], [30, 4, 11, 9], [17, 18, 11, 9], [15, 31, 12, 10], [31, 31, 9, 8], [38, 14, 16, 16]], links: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [3, 6]], gate: 5 }
  };
  dungeon('forestdungeon', 'Rootbound Hollow', { ...PLAN.south, floor: 'moss', wall: '#1f3a28', exits: { S: 'enchanted' }, pos: [190, 330], pool: ['sporeling', 'vineweaver', 'moth'], boss: 'rootmother' });
  dungeon('ancienttemple', 'Ancient Temple', { ...PLAN.west, floor: 'brick', wall: '#4a5448', exits: { W: 'ruins' }, pos: [560, 508], pool: ['sentinel', 'spiritling', 'goblin'], boss: 'templeguard', spikes: 9 });
  dungeon('cavedungeon', 'Howling Cave', { ...PLAN.west, floor: 'cave', wall: '#221e2a', dark: true, exits: { W: 'mountain' }, pos: [610, 352], pool: ['bat', 'cavespider', 'golem'], boss: 'broodqueen' });
  dungeon('volcano', 'Forge of Flame', { ...PLAN.west, floor: 'ash', wall: '#3a1a16', exits: { W: 'ashpath' }, pos: [745, 130], pool: ['emberling', 'magmabeetle', 'salamander'], boss: 'cindertitan', spikes: 10 });
  dungeon('deserttemple', 'Temple of Sand', { ...PLAN.south, floor: 'brick', wall: '#8a6a3a', exits: { S: 'dunes' }, pos: [130, 175], pool: ['mummy', 'scorpion', 'sentinel'], boss: 'sandking', spikes: 10 });
  dungeon('swampruins', 'Drowned Chapel', { ...PLAN.north, floor: 'moss', wall: '#2a3a34', exits: { N: 'mirefen' }, pos: [215, 482], pool: ['drowned', 'leech', 'toad'], boss: 'mireoracle' });
  dungeon('caverns', 'Undercroft Caverns', { ...PLAN.west, floor: 'cave', wall: '#15182a', dark: true, exits: { W: 'mines' }, pos: [772, 248], pool: ['bat', 'crystalback', 'cavespider'], boss: 'crystalwyrm' });
  dungeon('hiddenarena', 'The Moonlit Ring', { rooms: [[22, 2, 12, 7], [14, 14, 28, 24]], links: [[0, 1]], floor: 'moss', wall: '#101a2e', exits: { N: 'enchanted' }, pos: [255, 340], pool: [], boss: 'moonstalker', spikes: 0 });
  M.hiddenarena.hidden = true;
  dungeon('sanctuary', 'Guardian Sanctuary', { ...PLAN.north, floor: 'brick', wall: '#3a3a6a', exits: { N: 'ashenford' }, pos: [355, 528], pool: ['sentinel', 'spiritling', 'ashwraith'], boss: 'nameless', spikes: 8 });
})();

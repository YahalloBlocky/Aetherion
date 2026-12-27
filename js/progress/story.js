// The longer story: "The Cut Name". Main chapters first, then work in every town.
(function () {
  const Q = Aether.quests, W = Aether.questTalk;
  const kill = (target, n = 1) => ({ type: 'kill', target, n }), bring = (item, n) => ({ type: 'bring', item, n });
  const visit = map => ({ type: 'visit', map, n: 1 }), talk = who => ({ type: 'talk', who, n: 1 }), solve = map => ({ type: 'solve', map, n: 1 });
  function quest(id, category, giver, title, desc, goals, reward, words, need = {}, turnIn = giver) {
    Q[id] = { title, category, giver, desc, goals, reward, need, turnIn };
    const [ask, offer, yes, remind, turn, thanks] = words;
    W[id] = { ask, offer, yes, remind, turn, thanks };
  }
  const main = (id, ...rest) => quest(id, 'Main', ...rest);

  main('capital', 'maren', 'The Road to the Capital', 'Carry word of the humming to the librarian in Aurelion, north of Greenfield.',
    [visit('aurelion'), talk('aurelion_book')], { exp: 260, gold: 120, items: { hi_potion: 3 } },
    ['Who would know about the fifth Guardian?', ['Nobody in Linden. The library in Aurelion might.', 'North through Greenfield. Tell the librarian what the tablet said.'], 'Mind your manners in the capital.', 'Aurelion is north of Greenfield. Find the library.', 'Elder Maren sent me about the tablet.', 'Called from beyond the sky... Sit down. There were five names, and somebody took a chisel to one.'],
    { quest: 'shrine' }, 'aurelion_book');
  main('root', 'aurelion_book', 'What the Roots Know', 'The oldest tree in the west has grown sick. Its hollow lies north of the Enchanted Forest.',
    [kill('rootmother')], { exp: 1100, gold: 300, items: { might_ring: 1 } },
    ['Where do we begin?', ['Each silent Guardian left something behind, and each thing has gone wrong.', 'Start with Root. West past Elderwood, then north into the hollow.'], 'Wake the two stones in order. It is always in order.', 'The Rootbound Hollow, north of the Enchanted Forest.', 'The Rootmother is at rest.', 'Then one corner is quiet. Did you hear it say anything? ... "Remember." I was afraid of that.'],
    { quest: 'capital', level: 12 });
  main('stone', 'stonehelm_temple', 'The Knocking Below', 'Something howls in the cave east of the Mountain Path. Open the way and end it.',
    [solve('cavedungeon'), kill('broodqueen')], { exp: 1700, gold: 420, items: { chain_mail: 1 } },
    ['The librarian sent me. What of Stone?', ['Stone held the deep places shut. Hear that knocking?', 'The cave east of the mountain path. Wake the stones, open the door, finish what is behind it.'], 'Carry a light.', 'The Howling Cave, east of the Mountain Path.', 'The knocking has stopped.', 'So it has. My lamp burned blue for a moment. Stone noticed you.'],
    { quest: 'root', level: 18 });
  main('tide', 'mirehaven_p1', 'The Bell Under Water', 'The sunken chapel south of the Weeping Fen has started ringing.',
    [kill('mireoracle')], { exp: 2400, gold: 520, items: { sage_ring: 1 } },
    ['I hear a bell at night.', ['So does everyone. We pretend it is frogs.', 'The chapel sank when Tide went quiet. Someone down there is still ringing.'], 'Jump the bog pools. Do not swim.', 'South of the Weeping Fen, below the chapel.', 'The bell is silent.', 'First quiet night in a month. She was ringing for someone to come. Poor thing.'],
    { quest: 'stone', level: 23 });
  main('warden', 'aurelion_book', 'The Warden’s Oath', 'The Ancient Temple east of the ruins keeps a record. Its warden will not give it up politely.',
    [solve('ancienttemple'), kill('templeguard')], { exp: 3600, gold: 700, items: { dawn_helm: 1 } },
    ['Three corners are quiet. Now what?', ['Now we need the record the masons kept. It is in the Ancient Temple.', 'Take it to the Keeper at Ashenford. Only she can read it.'], 'Aldrun was a good man once. Be quick about it.', 'The Ancient Temple, east of the ruins. Then Ashenford, west of them.', 'I took the record from the temple.', 'This is the mason’s hand. It says the fifth was not cast out. It was asked to hold the door, alone.'],
    { quest: 'tide', level: 28 }, 'ashenford_p0');
  main('sand', 'sundara_temple', 'The Fifth Note', 'Sundara’s dunes sing one wrong note. Its source sleeps in the Temple of Sand.',
    [kill('sandking')], { exp: 4400, gold: 850, items: { dawn_greaves: 1 } },
    ['The sand sounds wrong.', ['Five notes, one for each. The fifth went silent for years, then came back sour.', 'North of the Glass Dunes is where it comes from.'], 'May the sand hold you up.', 'The Temple of Sand, north of the Glass Dunes.', 'The king sleeps again.', 'Listen. Four clean notes, and a fifth, very faint. Not wrong any more. Waiting.'],
    { quest: 'warden', level: 32 });
  main('flame', 'emberfall_p1', 'The Master’s Forge', 'A servant of the Guardian of Flame still works the forge under the mountain.',
    [solve('volcano'), kill('cindertitan')], { exp: 5800, gold: 1000, items: { dawn_mail: 1 } },
    ['What is stirring under the mountain?', ['The Flame’s smith. Nobody told it to stop, and it has been making things.', 'East off the Cinder Road. Mind the floor.'], 'Come back with your eyebrows.', 'The Forge of Flame, east of the Cinder Road.', 'The forge is cold.', 'The plume stands straight. What was it making? ... A key. Five-sided.'],
    { quest: 'sand', level: 38 });
  main('star', 'dawnspire_p0', 'A Star Coming Closer', 'Something in the Undercroft is drinking the light meant for the fifth star.',
    [kill('crystalwyrm')], { exp: 6500, gold: 1100, items: { dawn_boots: 1 } },
    ['Tell me about that star.', ['It is not a star. It is a lantern, and it is trying to come home.', 'Something under the Deep Mines is eating its light.'], 'I will watch from here. Loudly.', 'The Undercroft Caverns, east of the Deep Mines.', 'The wyrm is gone.', 'There it is. Bright as a coin. Go to Ashenford. It is time.'],
    { quest: 'flame', level: 40 });
  main('sanctuary', 'ashenford_p0', 'Say the Name', 'Walk into the Guardian Sanctuary south of Ashenford and face the Nameless Fifth.',
    [kill('nameless')], { exp: 12000, gold: 3000, items: { elixir: 5, dawn_ring: 1 } },
    ['I am ready for the Sanctuary.', ['My grandmothers swore never to say it. They swore because they were ashamed.', 'It held the door alone while the others left, and we cut its name out. Go and let it be angry. Then decide what we owe it.'], 'Whatever you decide, decide it kindly.', 'South of Ashenford, past the sealed door.', 'It is over. It asked to be remembered.', 'Then it is your choice. Do we carve the name again, or let it rest without one?'],
    { quest: 'star', level: 44 });
  W.sanctuary.choice = [
    { label: 'Carve the name. It was owed.', scene: 'carve', thanks: 'Vaelun. There. My mouth remembers it. All five stones are warm tonight.', items: { nameless_shard: 1 } },
    { label: 'Let it rest, unnamed.', scene: 'unnamed', thanks: 'Then we will leave a fifth lamp burning, and say nothing, and mean it kindly this time.', items: { elixir: 5 } }
  ];

  // ---- work in every town: hunts, gathering, deliveries, exploring ----
  const side = (id, giver, title, desc, goals, reward, words, need, turnIn) => quest(id, 'Side', giver, title, desc, goals, reward, words, need, turnIn);
  const hunt = (id, giver, title, target, n, reward, plea, thanks, need) => {
    const name = Aether.monsterTypes[target].name;
    side(id, giver, title, `Defeat ${n} ${name}.`, [kill(target, n)], reward,
      ['Any trouble lately?', [plea, `Deal with ${n} of them and I will pay.`], 'Good. Come back in one piece.', `Still ${name} out there.`, 'It is done.', thanks], need);
  };
  const fetch = (id, giver, title, item, n, reward, plea, thanks, need) => {
    const name = Aether.items[item].name;
    side(id, giver, title, `Bring ${n} ${name}.`, [bring(item, n)], reward,
      ['Can I fetch something for you?', [plea, `${n} ${name}, if you can.`], 'You are a treasure.', `I am still waiting on ${n} ${name}.`, 'Here you are.', thanks], need);
  };
  const errand = (id, giver, who, title, reward, plea, thanks, need) => side(id, giver, title, `Deliver a message to ${Aether.npcs[who].name}.`, [talk(who)], reward,
    ['Need anything delivered?', [plea, `Find ${Aether.npcs[who].name}.`], 'Do not read it.', `${Aether.npcs[who].name} has not had my message.`, `${giver === who ? '' : 'I have a message for you.'}`, thanks], need, who);

  hunt('s_boar', 'linden_mug', 'Uprooted', 'boar', 3, { exp: 160, gold: 70, items: { stew: 2 } }, 'Boars in the plains have eaten my whole turnip order.', 'Turnips are saved. Stew is on me.');
  fetch('s_herbs', 'linden_bag', 'Hide and Seek', 'tough_hide', 4, { exp: 180, gold: 90 }, 'I sew packs and I am out of leather.', 'Fine hides. Here.');
  hunt('s_capital', 'aurelion_star', 'The Frost Road', 'frostwolf', 4, { exp: 2200, gold: 320 }, 'Rimefangs have cut the north road.', 'The carts roll again.', { level: 20 });
  errand('s_letter', 'aurelion_p1', 'velmora_p0', 'A Song for the Capital', { exp: 400, gold: 150 }, 'The crown wants a festival song. Ask the bard in Velmora.', 'A commission? I shall be insufferable.');
  hunt('s_harpy', 'velmora_star', 'Feathers in the Fireworks', 'harpy', 4, { exp: 1600, gold: 300 }, 'Harpies keep diving at the lanterns.', 'The show goes on.', { level: 16 });
  errand('s_reflection', 'silverreach_p1', 'aurelion_book', 'Notes on a Reflection', { exp: 500, gold: 180 }, 'Take my sketch of the second town to the library.', 'This building in the water... it is a fifth temple.');
  fetch('s_wings', 'silverreach_bag', 'Chimes', 'glass_wing', 4, { exp: 900, gold: 220 }, 'Wind chimes, from glassfly wings. They sell before I hang them.', 'Listen to that.', { level: 10 });
  fetch('s_fangs', 'frostmere_star', 'Cold Iron', 'frost_fang', 5, { exp: 2600, gold: 480, items: { hi_potion: 3 } }, 'Our smith tempers blades with rime fangs.', 'These will hold an edge all winter.', { level: 22 });
  hunt('s_yeti', 'frostmere_p1', 'The Big Ones', 'yeti', 3, { exp: 3400, gold: 600 }, 'Something broke the woodshed. And the wood.', 'We will sleep tonight.', { level: 26 });
  hunt('s_beetle', 'emberfall_star', 'Shells on the Road', 'magmabeetle', 4, { exp: 4200, gold: 650 }, 'Beetles on the Cinder Road are melting cart wheels.', 'Wheels stay round. Excellent.', { level: 30 });
  fetch('s_core', 'emberfall_anvil', 'A Proper Fire', 'ember_core', 5, { exp: 3800, gold: 700 }, 'My forge needs hotter coals than the mountain lends.', 'Now that is a fire.', { level: 30 });
  hunt('s_sting', 'sundara_star', 'Watch Your Feet', 'scorpion', 5, { exp: 2800, gold: 450 }, 'Stingers under every dune.', 'My camels thank you.', { level: 22 });
  errand('s_water', 'sundara_p0', 'westreach_p1', 'The Water Price', { exp: 800, gold: 260 }, 'Tell the trader in Westreach the price has doubled.', 'Doubled! I will take all of it.');
  hunt('s_leech', 'mirehaven_potion', 'Medicine', 'leech', 5, { exp: 1800, gold: 300, items: { hi_ether: 2 } }, 'Too many leeches even for me, and I like leeches.', 'A healthy amount of leeches again.', { level: 15 });
  fetch('s_gel', 'mirehaven_star', 'Caulking', 'bog_gel', 5, { exp: 1700, gold: 280 }, 'The boardwalk leaks. Bog gel seals it.', 'Dry feet for everyone.', { level: 15 });
  hunt('s_bandit', 'thornwatch_star', 'Toll Collectors', 'bandit', 5, { exp: 2400, gold: 500 }, 'Bandits are charging tolls on our own road.', 'Road is free. Pay is here.', { level: 18 });
  hunt('s_moon', 'thornwatch_p0', 'Bad Knees', 'werebeast', 2, { exp: 5200, gold: 900, items: { elixir: 1 } }, 'Moonmaws, after dark only. Two of them.', 'By morning two neighbours will be complaining. Say nothing.', { level: 28 });
  hunt('s_ram', 'dawnspire_star', 'Right of Way', 'ram', 4, { exp: 1900, gold: 320 }, 'The rams own the only path up.', 'We may visit ourselves again.', { level: 14 });
  fetch('s_shade', 'dawnspire_temple', 'Lamp Wicks', 'shade_cloth', 4, { exp: 2100, gold: 340 }, 'Night shade cloth makes wicks that never gutter.', 'The lamps will last the year.', { level: 14 });
  hunt('s_toad', 'westreach_star', 'Spitting Distance', 'toad', 4, { exp: 1400, gold: 260 }, 'Toads are spitting on the western carts.', 'Cleanest carts in a week.', { level: 14 });
  errand('s_carts', 'westreach_p0', 'mirehaven_p0', 'No Driver', { exp: 700, gold: 200 }, 'Ask the eel catcher in Mirehaven about my empty carts.', 'Drivers got off for the bell and never got back on.');
  fetch('s_prism', 'ashenford_book', 'Old Light', 'crystal_shard', 5, { exp: 4800, gold: 800 }, 'The reading lamps here are older than the capital.', 'I can see the small print again.', { level: 30 });
  hunt('s_grove', 'elderwood_star', 'Spore Season', 'sporeling', 6, { exp: 1300, gold: 240 }, 'Sporelings are creeping in from the deep wood.', 'The air is clean. Mostly.', { level: 10 });
  hunt('s_deep', 'stonehelm_star', 'Silk in the Shafts', 'cavespider', 4, { exp: 2300, gold: 380 }, 'My miners will not go near the webs.', 'Back to work, all of them.', { level: 16 });
  side('s_gull', 'harbor_star', 'Every Shore', 'See the four far corners: Frostmere, Sundara, Mirehaven and Thornwatch.',
    [visit('frostmere'), visit('sundara'), visit('mirehaven'), visit('thornwatch')], { exp: 3000, gold: 600, items: { feast: 3 } },
    ['Any exploring jobs?', ['The Guild wants someone who has actually seen the edges.', 'Frostmere, Sundara, Mirehaven, Thornwatch.'], 'Send no postcards. Just come back.', 'Four corners. North, west, southwest, east.', 'I have seen all four.', 'Then you know more than our maps. Well walked.']);
  side('s_moonring', 'silverreach_book', 'The Moonlit Ring', 'An old hunter left no grave, only a ring of stones south of the Enchanted Forest.',
    [kill('moonstalker')], { exp: 4000, gold: 700, items: { moon_claw: 1 } },
    ['Any old legends?', ['One about a hunter who challenges only those who find it unaided.', 'South of the singing trees. That is all the book says.'], 'I hope it is only a story.', 'South of the Enchanted Forest.', 'The story is true.', 'I will write a new page. You are on it.'], { level: 24 });
})();

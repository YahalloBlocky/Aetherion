// The whole main story in order: four acts and an epilogue.
// This file joins the chapters from the older files with new ones, sets how much EXP
// each gives, and holds the story scenes.
(function () {
  const Q = Aether.quests, W = Aether.questTalk;
  const kill = (target, n = 1) => ({ type: 'kill', target, n });
  const visit = map => ({ type: 'visit', map, n: 1 }), talk = who => ({ type: 'talk', who, n: 1 });
  function chapter(id, giver, turnIn, title, desc, goals, gold, items, words) {
    Q[id] = { title, category: 'Main', giver, turnIn, desc, goals, need: {}, reward: { gold, items } };
    const [ask, offer, yes, remind, turn, thanks] = words;
    W[id] = { ask, offer, yes, remind, turn, thanks };
  }

  chapter('m_wood', 'sela', 'sela', 'Teeth in the Trees', 'The goblins have grown bold since the humming began. Thin them out so Sela can scout south.',
    [kill('goblin', 4)], 70, { potion: 3 },
    ['Can we reach the ruins?', ['Not yet. Goblins hold the southern trails, and they were never this organised.', 'Drop four of them and I will mark you a safe way.'], 'They shout before they swing. Listen.', 'Four Bramble Goblins, in Greenfield.', 'The trail is open.', 'Good. They were wearing old mason’s marks on strings. Someone is teaching them. Go to the tablet.']);
  chapter('m_report', 'sela', 'maren', 'What the Tablet Said', 'Carry the words of the Guardian Tablet back to Elder Maren.',
    [talk('maren')], 90, { ether: 3 },
    ['I have read the tablet.', ['Then do not tell me. Tell Maren. She has been waiting sixty years to be wrong about something.'], 'Walk, do not run. She likes to finish her tea.', 'Elder Maren is in Linden.', 'The tablet speaks of a fifth.', 'So. “Five kept the door. Four walked home.” My grandmother sang that line and was slapped for it.']);
  chapter('m_court', 'aurelion_book', 'aurelion_crown', 'An Audience', 'The librarian cannot open the sealed shelves alone. Ask the Chancellor in Aurelion.',
    [talk('aurelion_crown')], 200, { hi_potion: 2 },
    ['Can you prove any of this?', ['The proof is on a shelf I am forbidden to touch. The Chancellor holds that key.', 'The throne hall. Be polite, and do not sit on anything.'], 'Good luck.', 'The Chancellor waits in the throne hall of Aurelion.', 'I need the sealed shelves opened.', 'The fifth shelf? It has been shut since the founding. ... Very well. But you will fetch me an eyewitness first.']);
  chapter('m_ferry', 'aurelion_crown', 'nerissa', 'The Oldest Sailor', 'Nerissa of Azure Harbor has sailed further than any living person. Ask what she has seen.',
    [talk('nerissa')], 250, { feast: 1 },
    ['Who has seen anything?', ['A ferry mistress in Azure Harbor claims she saw a light walk across the sea.', 'South and east, by the coast road. Ask her.'], 'Take an umbrella. It is a harbor.', 'Find Nerissa in Azure Harbor.', 'The Chancellor asks what you saw.', 'A lantern, high as a mountain, going west. Then the old tree there fell sick. Write that down.']);
  chapter('m_shore', 'nerissa', 'aurelion_book', 'Proof by the Sea', 'The tide crabs are carrying carved stones ashore. Gather what they guard and report to the library.',
    [kill('crab', 4), talk('aurelion_book')], 300, { hi_ether: 2 },
    ['Did the light leave anything?', ['Stones. Carved ones. The crabs think they are eggs.', 'Crack four crabs on the coast road, then take what you find to your librarian.'], 'Sideways, mind.', 'Four Tide Crabs, then the library in Aurelion.', 'Carved stones from the shore.', 'These are pieces of a Guardian’s seal. Root’s. The old tree is not sick. It is calling.']);
  chapter('m_breath', 'aurelion_book', 'sela', 'The Wood Breathes', 'With Root’s servant at rest, see how the forest has changed. Speak with Sela.',
    [talk('sela')], 350, { elixir: 1 },
    ['What happens to the forest now?', ['I only know books. Your ranger knows trees.', 'Go and ask Sela what she hears.'], 'Tell her the library says hello.', 'Sela is in Elderwood.', 'What do you hear?', 'Quiet. Proper quiet. And under it, far east, something knocking. The dwarf-priests of Stonehelm will know it.']);
  chapter('m_song', 'aurelion_book', 'velmora_p0', 'The Song That Was Cut', 'A bard in Velmora is said to know the lost verse about the Five.',
    [talk('velmora_p0'), kill('harpy', 3)], 450, { hi_potion: 3 },
    ['Is there any other record?', ['Stone does not write. But singers forget to obey.', 'Caslia of Velmora. She knows a verse with a hole in it.'], 'Do not let her charge you.', 'Find Caslia in Velmora, and drive off 3 Gale Harpies in the highlands.', 'I have come for the verse.', 'The harpies were singing it back at me, so thank you. “Four lit their lamps and went to bed. One held the dark, and was not fed.”']);
  chapter('m_mirror', 'velmora_p0', 'silverreach_p1', 'The City in the Water', 'The lake at Silverreach reflects a building that is not there.',
    [talk('silverreach_p1')], 420, { hi_ether: 2 },
    ['Where does the verse lead?', ['A woman in Silverreach draws a temple that only exists upside down.', 'Go and look in the lake with her.'], 'Do not fall in.', 'Tolia is in Silverreach.', 'Show me the reflection.', 'There. Five lamps on the steps, four lit. When a bell rings in the south, the fourth one gutters. Go to the fen.']);
  chapter('m_frost', 'aurelion_book', 'frostmere_p0', 'The Mason’s Grandchild', 'The mason who cut the name has family in Frostmere. Clear their road of rimefangs.',
    [kill('frostwolf', 4), talk('frostmere_p0')], 700, { feast: 2 },
    ['Who did the cutting?', ['A mason called Iren. His line went north to get as far from it as they could.', 'Frostmere. The wolves have the road.'], 'Wear something.', 'Defeat 4 Rimefangs and find Besin in Frostmere.', 'I am asking about Iren the mason.', 'We never speak of him. ... He kept one thing: a note. “I was ordered. I left the first letter.” It is a V.']);
  chapter('m_wing', 'ashenford_p0', 'ashenford_p0', 'Herald of the Fifth', 'Vharzul the Voidwing has woken in the southern court of the ruins. It flies for the Nameless.',
    [kill('dragon')], 1200, { elixir: 3 },
    ['The sky over the ruins is wrong.', ['The record woke its herald. Vharzul has slept on that court for three hundred years.', 'South of the ruins. Jump the rings. Run from the falling stars.'], 'Come back. I mean it.', 'Vharzul, in the southern court of the Ancient Ruins.', 'The Voidwing has fallen.', 'It did not come to kill us. It came to ask why nobody came. ... I am ashamed. Keep going.']);
  chapter('m_watch', 'thornwatch_p0', 'thornwatch_p0', 'Thornwatch Holds', 'Bandits mean to sell the four seals to the highest bidder. Stop them at the frontier.',
    [kill('bandit', 5)], 1100, { hi_potion: 4 },
    ['Has anyone else been asking about seals?', ['Road Bandits. Paying good coin for carved stone, and taking it when nobody sells.', 'Five of them, in the Glass Dunes. Make it loud.'], 'Hit first.', 'Five Road Bandits in the Glass Dunes.', 'They will not be buying anything.', 'Their buyer’s letter is unsigned. “The door must stay forgotten.” Somebody alive still fears a name.']);
  chapter('m_key', 'emberfall_p1', 'westreach_p1', 'The Five-Sided Key', 'The Flame’s forge was making a key. Have a trader in Westreach appraise the mould.',
    [talk('westreach_p1')], 1500, { elixir: 2 },
    ['What opens with a five-sided key?', ['I do not know. Zera in Westreach has sold one of everything.', 'Show her the mould.'], 'Count your fingers after.', 'Find Zera in Westreach.', 'What does this key open?', 'The Sanctuary under Ashenford. But it will not turn while the fifth star is dark. Ask the watchers at Dawnspire.']);
  chapter('m_lamps', 'aurelion_book', 'maren', 'Five Lamps', 'Before the last door, gather those who helped you, so the Nameless does not hear one voice alone.',
    [talk('sela'), talk('stonehelm_temple'), talk('nerissa'), talk('emberfall_p1'), talk('maren')], 2000, { elixir: 4, feast: 3 },
    ['What do we need for the last door?', ['Not a weapon. Witnesses. It held the door alone; it should not be answered alone.', 'Elderwood, Stonehelm, Azure Harbor, Emberfall, and last of all home to Maren.'], 'I will light the first lamp here.', 'Speak with Sela, the priest of Stonehelm, Nerissa, Pemar of Emberfall and Elder Maren.', 'They are all lighting lamps.', 'Sixty years I told that tablet’s story as a riddle. Tonight I tell it as an apology. Go. We are with you.']);
  chapter('m_home', 'ashenford_p0', 'maren', 'Where You Started', 'Go home to Linden and tell Elder Maren how it ended.',
    [talk('maren')], 3000, { elixir: 5 },
    ['What now?', ['Now? Somebody is waiting up for you.', 'Go home.'], 'And thank you.', 'Elder Maren, in Linden.', 'It is finished.', 'Sit. Eat. Then tell it slowly, and leave nothing out. Especially the name.']);

  // The order of the story: [quest, level you should reach by finishing it, act]
  const ACTS = ['I · The Humming', 'II · The Cut Name', 'III · Four Silent Corners', 'IV · The Lantern', 'Epilogue'];
  const ORDER = [
    ['arrival', 2, 0], ['meadow', 4, 0], ['west', 6, 0], ['m_wood', 9, 0], ['shrine', 11, 0], ['m_report', 12, 0], ['crest', 14, 0],
    ['capital', 15, 1], ['m_court', 16, 1], ['m_ferry', 17, 1], ['m_shore', 18, 1], ['root', 22, 1], ['m_breath', 23, 1],
    ['stone', 26, 2], ['m_song', 27, 2], ['m_mirror', 28, 2], ['tide', 31, 2], ['m_frost', 32, 2], ['warden', 35, 2], ['m_wing', 37, 2],
    ['sand', 39, 2], ['m_watch', 40, 2], ['flame', 43, 2], ['m_key', 44, 2],
    ['star', 46, 3], ['m_lamps', 47, 3], ['sanctuary', 50, 3],
    ['m_home', 51, 4]
  ];
  // EXP: the story gives most of what you need; fights on the way give the rest.
  const total = level => { let sum = 0; for (let l = 1; l < level; l++) sum += Math.round(40 * Math.pow(l, 1.5)); return sum; };
  let previous = null, reached = 1;
  for (const [id, level, act] of ORDER) {
    const q = Q[id];
    q.need = previous ? { quest: previous } : {};
    q.act = ACTS[act];
    q.recommended = reached;
    q.reward.exp = Math.max(30, Math.round((total(level) - total(reached)) * 0.8));
    previous = id; reached = level;
  }
  Aether.story = ORDER.map(o => o[0]);

  // ---- story scenes: shown once, at the right moment ----
  Aether.sceneText = {
    intro: ['AETHERION', ['Long ago, five Guardians stood at a door in the sky, and kept the dark on the far side of it.', 'Then the door grew quiet. Four walked home, and the world built temples to them.', 'Of the fifth, nothing is said. Where its name was carved, there is only a scar in the stone.', 'Three nights ago, the old stones began to hum.', 'You arrive in Linden Village with a new weapon, very little money, and excellent timing.']],
    'quest:crest': ['End of Act I', ['The crest fits the tablet like a tooth fits a jaw.', 'Whatever was cut from the stones, someone in Linden’s own past helped to cut it.', 'The road north leads to Aurelion, where the old records are kept.']],
    'quest:m_breath': ['End of Act II', ['Root is at rest. For the first time in years, the forest sleeps.', 'Four more corners of the world are still awake, and each is grieving in its own way.']],
    'quest:m_key': ['End of Act III', ['Stone, Tide, Sand and Flame are quiet. The key is made.', 'Only the light is missing: the fifth star, trying to come home.']],
    sanctuary: ['The Nameless Fifth', ['“Another one. Come to close the door on me again?”', '“Four of them went home. Did they tell you I asked them to stay?”', '“I held it. I held it until I forgot what I was called. Show me you remember how to stand.”']],
    carve: ['The Name', ['You carve five letters by lamplight: V, A, E, L, U, N.', 'Across Aetheria, old stones warm like bread. In Silverreach the fifth lamp lights, in the water and out of it.', 'Vaelun does not thank you. It only says its own name, once, and rests.']],
    unnamed: ['The Fifth Lamp', ['You set down the chisel.', 'Instead, in every town, a fifth lamp is lit and left burning, with no words under it.', 'Some nights people sit beside it and simply stay. It turns out that was what it had asked for.']],
    ending: ['The End', ['The humming has stopped. Or rather, it has become something people sing.', 'Maren tells the story to the children, all five Guardians of it.', 'The door in the sky stays shut. Someone keeps it, and this time somebody checks on them.', 'And there is still a great deal of Aetheria you have not seen.', 'AETHERION — a story of five Guardians. Thank you for playing.', 'Side quests, dungeons, night hunts and hidden challenges remain open. Your journey goes on.']]
  };
})();

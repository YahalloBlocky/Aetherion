// Weapons and skills are just data. Change a number here to rebalance.
// Weapon shape: arc = melee swing, shot = projectile.
Aether.weapons = {
  fists:     { name: 'Fists',     shape: 'arc',  range: 18, arc: 1.4,  cooldown: 0.4,  damage: 8,  color: '#ffffff' },
  sword:     { name: 'Sword',     shape: 'arc',  range: 32, arc: 2.0,  cooldown: 0.42, damage: 14, color: '#4fa8ff' },
  daggers:   { name: 'Daggers',   shape: 'arc',  range: 21, arc: 1.3,  cooldown: 0.22, damage: 8,  color: '#c9a0ff' },
  spear:     { name: 'Spear',     shape: 'arc',  range: 50, arc: 0.45, cooldown: 0.55, damage: 17, color: '#9ff0e0' },
  gauntlets: { name: 'Gauntlets', shape: 'arc',  range: 20, arc: 1.5,  cooldown: 0.26, damage: 10, color: '#ffb45e' },
  mace:      { name: 'Mace',      shape: 'arc',  range: 28, arc: 1.6,  cooldown: 0.6,  damage: 15, color: '#fff3a8', magic: true },
  bulwark:   { name: 'Shield',    shape: 'arc',  range: 24, arc: 1.8,  cooldown: 0.55, damage: 12, color: '#a9c6ff' },
  bow:       { name: 'Bow',       shape: 'shot', range: 180, speed: 310, size: 2, cooldown: 0.55, damage: 16, color: '#ffe08a' },
  staff:     { name: 'Staff',     shape: 'shot', range: 130, speed: 170, size: 4, splash: 22, cooldown: 0.8, damage: 20, color: '#c58bff', magic: true },
  greatsword: { name: 'Greatsword', shape: 'arc', range: 42, arc: 2.5, cooldown: 0.85, damage: 27, color: '#ff8f6b' },
  axe:       { name: 'Axe',       shape: 'arc',  range: 30, arc: 1.7,  cooldown: 0.65, damage: 21, color: '#ffd0a0' },
  crossbow:  { name: 'Crossbow',  shape: 'shot', range: 200, speed: 430, size: 2, cooldown: 0.95, damage: 29, color: '#d8f0a0' },
  spellbook: { name: 'Spellbook', shape: 'shot', range: 145, speed: 210, size: 3, cooldown: 0.45, damage: 12, color: '#8fe3ff', magic: true, orb: true }
};

// Skill shapes: arc, shot, line, circle, self (around you), support (no hit area).
// Extras: hits (repeats), dash (move; negative = backwards), stun, taunt (seconds),
// heal, shield (soaks damage), guard (cuts damage), boost (more attack), rush (faster).
Aether.skills = {};
(function () {
  const add = (id, name, icon, color, mp, cooldown, desc, more) =>
    Aether.skills[id] = { id, name, icon, color, mp, cooldown, desc, damage: 0, range: 0, ...more };
  // Warrior
  add('powerslash', 'Power Slash', 'slash', '#6fb8ff', 15, 4, 'A wide, long sword wave.', { shape: 'arc', range: 46, arc: 2.3, damage: 30 });
  add('heavystrike', 'Heavy Strike', 'slash', '#ff9a5a', 22, 7, 'A slow, crushing blow that stuns.', { shape: 'arc', range: 32, arc: 1.2, damage: 48, stun: 0.9 });
  add('guard', 'Guard', 'shield', '#a9c6ff', 12, 9, 'Take half damage for 3 seconds.', { shape: 'support', guard: 0.5, time: 3 });
  // Archer
  add('preciseshot', 'Precise Shot', 'shot', '#ffd34d', 18, 5, 'One very fast, long, strong arrow.', { shape: 'shot', range: 260, speed: 470, size: 2, damage: 42 });
  add('rapidshot', 'Rapid Shot', 'shot', '#ffe98a', 20, 6, 'Three quick arrows.', { shape: 'shot', range: 180, speed: 340, size: 2, damage: 14, hits: 3, gap: 0.12 });
  add('backstep', 'Backstep', 'dash', '#9df59d', 10, 5, 'Leap away from where you aim.', { shape: 'support', dash: -55 });
  // Mage
  add('firebolt', 'Firebolt', 'magic', '#ff7a3c', 15, 2.5, 'A fireball that bursts on impact.', { shape: 'shot', magic: true, range: 175, speed: 220, size: 4, splash: 24, damage: 32 });
  add('arcaneburst', 'Arcane Burst', 'magic', '#c05cff', 35, 6, 'A delayed blast where you aim.', { shape: 'circle', magic: true, range: 115, radius: 32, delay: 0.4, damage: 50 });
  add('manashield', 'Mana Shield', 'shield', '#63e0ff', 30, 14, 'Soaks up to 40 damage for 8 seconds.', { shape: 'support', shield: 40, time: 8 });
  // Assassin
  add('quickslash', 'Quick Slash', 'slash', '#d9a8ff', 8, 2, 'A fast cut.', { shape: 'arc', range: 28, arc: 1.8, damage: 20 });
  add('shadowstep', 'Shadow Step', 'dash', '#8a5cff', 20, 6, 'Dash through, then slash.', { shape: 'arc', dash: 62, range: 30, arc: 6.3, damage: 26 });
  add('twinstrike', 'Twin Strike', 'slash', '#ff7ad9', 18, 5, 'Two heavy cuts.', { shape: 'arc', range: 27, arc: 1.5, damage: 23, hits: 2, gap: 0.12 });
  // Cleric
  add('healinglight', 'Healing Light', 'heal', '#8cffb0', 30, 6, 'Heal everyone in the circle, you included.', { shape: 'circle', magic: true, range: 110, radius: 38, delay: 0, heal: 35 });
  add('holybolt', 'Holy Bolt', 'magic', '#fff3a8', 12, 2, 'A bolt of light.', { shape: 'shot', magic: true, range: 175, speed: 250, size: 3, damage: 30 });
  add('blessing', 'Blessing', 'shout', '#ffe14d', 35, 20, 'You and nearby allies hit 20% harder for 12 seconds.', { shape: 'support', radius: 90, boost: 1.2, time: 12 });
  // Lancer
  add('piercingthrust', 'Piercing Thrust', 'thrust', '#9ff0e0', 15, 4, 'A thrust that goes through enemies.', { shape: 'line', range: 85, width: 12, speed: 520, damage: 34 });
  add('spearsweep', 'Spear Sweep', 'slash', '#5fd8c8', 20, 6, 'Sweep the spear all around the front.', { shape: 'arc', range: 52, arc: 3.6, damage: 26 });
  add('forwardlunge', 'Forward Lunge', 'dash', '#7df9ff', 18, 6, 'Charge forward, hitting everything on the way.', { shape: 'line', dash: 58, during: true, range: 84, width: 16, speed: 270, damage: 34 });
  // Guardian
  add('shieldbash', 'Shield Bash', 'shield', '#a9c6ff', 12, 5, 'Step in and stun with your shield.', { shape: 'arc', dash: 18, range: 28, arc: 1.7, damage: 20, stun: 1.6 });
  add('taunt', 'Taunt', 'shout', '#ff6b6b', 15, 10, 'Nearby monsters attack you for 6 seconds.', { shape: 'self', radius: 120, taunt: 6 });
  add('shieldwall', 'Shield Wall', 'shield', '#ffd76a', 28, 14, 'You and close allies take 70% less damage for 4 seconds.', { shape: 'support', radius: 45, guard: 0.7, time: 4 });
  // Fighter
  add('ironfist', 'Iron Fist', 'fist', '#ffb45e', 8, 2, 'A hard punch.', { shape: 'arc', range: 25, arc: 1.5, damage: 26 });
  add('risinguppercut', 'Rising Uppercut', 'fist', '#ff7a3c', 18, 5, 'Launches and stuns.', { shape: 'arc', range: 27, arc: 1.7, damage: 36, stun: 1.1 });
  add('combatrush', 'Combat Rush', 'dash', '#ff5a5a', 20, 14, 'Move and attack faster for 6 seconds.', { shape: 'support', rush: 1.25, time: 6 });
  // Not on a button: what a successful parry does to whoever is close.
  add('riposte', 'Parry', 'shield', '#ffe9a8', 0, 0, '', { shape: 'self', radius: 46, stun: 1.3 });
})();

// More skills: learned with skill points, earned from class quests, or unlocked by
// weapon mastery. 'weapon' means it only works while holding that weapon.
(function () {
  const add = (id, name, icon, color, mp, cooldown, desc, more) =>
    Aether.skills[id] = { id, name, icon, color, mp, cooldown, desc, damage: 0, range: 0, ...more };
  // class skills (learn = level needed, quest = comes from your class quest)
  add('cleave', 'Great Cleave', 'slash', '#8fd0ff', 22, 7, 'A huge swing around your front.', { learn: 8, shape: 'arc', range: 44, arc: 4, damage: 40 });
  add('warcry', 'War Cry', 'shout', '#ffb45e', 25, 20, 'You and close allies hit 30% harder for 10 seconds.', { quest: true, shape: 'support', radius: 80, boost: 1.3, time: 10 });
  add('fanshot', 'Fan Shot', 'shot', '#d8ff7a', 24, 7, 'Five arrows spread wide.', { learn: 8, shape: 'shot', range: 160, speed: 320, size: 2, damage: 17, spread: 5 });
  add('skyvolley', 'Sky Volley', 'shot', '#ffd34d', 38, 14, 'Arrows rain on an area, three times.', { quest: true, shape: 'circle', range: 160, radius: 40, delay: 0.5, damage: 26, hits: 3, gap: 0.3 });
  add('frostnova', 'Frost Nova', 'magic', '#8fe3ff', 26, 10, 'Ice bursts around you and freezes.', { learn: 8, shape: 'self', magic: true, radius: 50, damage: 28, stun: 1.8 });
  add('starfall', 'Starfall', 'magic', '#ff9ad8', 55, 18, 'A great star lands where you aim.', { quest: true, shape: 'circle', magic: true, range: 140, radius: 52, delay: 0.9, damage: 110 });
  add('fanofknives', 'Fan of Knives', 'shot', '#d9a8ff', 18, 6, 'Seven short knives.', { learn: 8, shape: 'shot', range: 90, speed: 360, size: 2, damage: 13, spread: 7 });
  add('execution', 'Execution', 'slash', '#ff5ac8', 40, 14, 'Step in with one terrible cut.', { quest: true, shape: 'arc', dash: 34, range: 30, arc: 1.6, damage: 90 });
  add('smite', 'Smite', 'magic', '#ffe98a', 22, 6, 'Light strikes the spot you choose.', { learn: 8, shape: 'circle', magic: true, range: 130, radius: 28, delay: 0.3, damage: 46, stun: 0.8 });
  add('sanctuary', 'Sanctuary', 'heal', '#c8ffd8', 55, 25, 'A large blessing that heals and shields.', { quest: true, shape: 'circle', magic: true, range: 100, radius: 62, delay: 0, heal: 55, shield: 30, time: 8 });
  add('dragonleap', 'Dragon Leap', 'dash', '#7df9ff', 24, 9, 'Leap in and shake the ground.', { learn: 8, shape: 'self', dash: 70, radius: 38, damage: 34, stun: 0.7 });
  add('skypiercer', 'Sky Piercer', 'thrust', '#c9fff4', 40, 14, 'A lance of force across the field.', { quest: true, shape: 'line', range: 180, width: 20, speed: 560, damage: 70 });
  add('groundslam', 'Ground Slam', 'shield', '#ffd76a', 22, 10, 'Slam the earth, stunning all around.', { learn: 8, shape: 'self', radius: 48, damage: 26, stun: 1.6 });
  add('aegis', 'Aegis of Five', 'shield', '#fff0b0', 50, 30, 'You and your party gain a 60 damage shield.', { quest: true, shape: 'support', radius: 110, shield: 60, time: 10 });
  add('cyclonekick', 'Cyclone Kick', 'fist', '#ffd0a0', 20, 7, 'A spinning kick that hits all around.', { learn: 8, shape: 'arc', range: 34, arc: 6.3, damage: 30, hits: 2, gap: 0.14 });
  add('hundredfists', 'Hundred Fists', 'fist', '#ff5a5a', 42, 15, 'A storm of punches.', { quest: true, shape: 'arc', range: 28, arc: 1.5, damage: 17, hits: 8, gap: 0.08 });

  // weapon techniques: unlocked at weapon mastery 5
  const tech = (weapon, id, name, icon, color, mp, cooldown, desc, more) => add(id, name, icon, color, mp, cooldown, desc, { weapon, mastery: 5, ...more });
  tech('sword', 'bladewave', 'Blade Wave', 'slash', '#6fb8ff', 18, 7, 'Send your swing flying.', { shape: 'line', range: 130, width: 16, speed: 380, damage: 36 });
  tech('daggers', 'flurry', 'Knife Flurry', 'slash', '#c9a0ff', 16, 7, 'Four cuts in a blink.', { shape: 'arc', range: 24, arc: 1.5, damage: 11, hits: 4, gap: 0.07 });
  tech('spear', 'skewer', 'Skewer', 'thrust', '#9ff0e0', 20, 8, 'A long thrust that pins them.', { shape: 'line', range: 96, width: 10, speed: 600, damage: 34, stun: 1.2 });
  tech('gauntlets', 'shockpalm', 'Shock Palm', 'fist', '#ffb45e', 18, 8, 'A palm strike that staggers all close by.', { shape: 'self', radius: 34, damage: 26, stun: 1.5 });
  tech('mace', 'consecrate', 'Consecrate', 'magic', '#fff3a8', 24, 9, 'Holy ground that strikes three times.', { shape: 'circle', magic: true, range: 80, radius: 36, delay: 0.25, damage: 18, hits: 3, gap: 0.35 });
  tech('bulwark', 'ramcharge', 'Ram Charge', 'shield', '#a9c6ff', 18, 9, 'Charge behind your shield.', { shape: 'line', dash: 66, during: true, range: 88, width: 18, speed: 260, damage: 28, stun: 1.2 });
  tech('bow', 'arrowrain', 'Arrow Rain', 'shot', '#ffe08a', 24, 9, 'Arrows fall where you aim.', { shape: 'circle', range: 160, radius: 34, delay: 0.6, damage: 42 });
  tech('staff', 'meteor', 'Meteor', 'magic', '#ff7a3c', 34, 11, 'A slow, heavy meteor.', { shape: 'circle', magic: true, range: 130, radius: 38, delay: 0.8, damage: 68 });
  tech('greatsword', 'earthsplitter', 'Earth Splitter', 'slash', '#ff8f6b', 26, 10, 'Break the ground around you.', { shape: 'self', radius: 54, damage: 55, stun: 0.8 });
  tech('axe', 'whirlwind', 'Whirlwind', 'slash', '#ffd0a0', 24, 9, 'Spin the axe three times.', { shape: 'arc', range: 36, arc: 6.3, damage: 19, hits: 3, gap: 0.16 });
  tech('crossbow', 'blastbolt', 'Blast Bolt', 'shot', '#ffb45e', 22, 8, 'A bolt that explodes.', { shape: 'shot', range: 200, speed: 320, size: 3, splash: 34, damage: 46 });
  tech('spellbook', 'runestorm', 'Rune Storm', 'magic', '#8fe3ff', 30, 10, 'Runes burst four times.', { shape: 'circle', magic: true, range: 120, radius: 34, delay: 0.2, damage: 16, hits: 4, gap: 0.22 });
})();
// Every weapon has its own skills. You learn them by fighting with that weapon:
// mastery 1, then mastery 3, then the technique above at mastery 5.
(function () {
  const skill = (weapon, mastery, id, name, icon, color, mp, cooldown, desc, more) =>
    Aether.skills[id] = { id, name, icon, color, mp, cooldown, desc, damage: 0, range: 0, weapon, mastery, ...more };
  const set = (weapon, first, second) => { skill(weapon, 1, ...first); skill(weapon, 3, ...second); };

  set('fists', ['jab', 'Jab', 'fist', '#ffffff', 6, 2, 'A quick straight punch.', { shape: 'arc', range: 22, arc: 1.4, damage: 18 }],
    ['frontkick', 'Front Kick', 'fist', '#dde6ff', 12, 5, 'A kick that staggers.', { shape: 'arc', range: 28, arc: 1.2, damage: 26, stun: 0.6 }]);
  set('sword', ['quickcut', 'Quick Cut', 'slash', '#6fb8ff', 10, 3, 'A fast forward slash.', { shape: 'arc', range: 36, arc: 1.9, damage: 24 }],
    ['crosscut', 'Cross Cut', 'slash', '#9fd0ff', 18, 6, 'Two crossing slashes.', { shape: 'arc', range: 34, arc: 2.2, damage: 22, hits: 2, gap: 0.14 }]);
  set('greatsword', ['heavycleave', 'Heavy Cleave', 'slash', '#ff8f6b', 18, 6, 'A slow, very heavy swing.', { shape: 'arc', range: 46, arc: 2.4, damage: 46 }],
    ['chargedstrike', 'Charged Strike', 'slash', '#ffb08f', 28, 9, 'Step in and crush.', { shape: 'arc', dash: 26, range: 42, arc: 1.3, damage: 66, stun: 0.8 }]);
  set('daggers', ['pierce', 'Quick Stabs', 'slash', '#c9a0ff', 9, 3, 'Two quick stabs.', { shape: 'arc', range: 23, arc: 1.2, damage: 13, hits: 2, gap: 0.08 }],
    ['evasivecut', 'Evasive Cut', 'dash', '#e0c4ff', 15, 6, 'Cut, and hop backwards.', { shape: 'arc', dash: -40, during: true, range: 28, arc: 1.9, damage: 24 }]);
  set('spear', ['thrust', 'Long Thrust', 'thrust', '#9ff0e0', 12, 4, 'A thrust that goes through.', { shape: 'line', range: 76, width: 10, speed: 520, damage: 28 }],
    ['polesweep', 'Pole Sweep', 'slash', '#6fe0cc', 18, 6, 'Sweep the front.', { shape: 'arc', range: 52, arc: 3.2, damage: 24 }]);
  set('gauntlets', ['onetwo', 'One Two', 'fist', '#ffb45e', 8, 3, 'Left, then right.', { shape: 'arc', range: 24, arc: 1.5, damage: 16, hits: 2, gap: 0.1 }],
    ['roundhouse', 'Roundhouse', 'fist', '#ffd0a0', 18, 6, 'A wide kick.', { shape: 'arc', range: 32, arc: 4, damage: 30, stun: 0.6 }]);
  set('mace', ['crush', 'Crush', 'slash', '#fff3a8', 12, 5, 'A blow that stuns.', { shape: 'arc', magic: true, range: 30, arc: 1.4, damage: 30, stun: 0.8 }],
    ['radiantswing', 'Radiant Swing', 'magic', '#fff8c8', 20, 7, 'Light bursts around you.', { shape: 'self', magic: true, radius: 40, damage: 28 }]);
  set('bulwark', ['bash', 'Bash', 'shield', '#a9c6ff', 10, 4, 'Strike with the shield.', { shape: 'arc', range: 27, arc: 1.7, damage: 18, stun: 1 }],
    ['guardstance', 'Guard Stance', 'shield', '#c8daff', 14, 10, 'Take much less damage for 4 seconds.', { shape: 'support', guard: 0.55, time: 4 }]);
  set('bow', ['pinshot', 'Pin Shot', 'shot', '#ffe08a', 10, 4, 'An arrow that briefly pins.', { shape: 'shot', range: 200, speed: 380, size: 2, damage: 24, stun: 0.7 }],
    ['doublearrow', 'Double Arrow', 'shot', '#ffedb0', 18, 6, 'Two arrows side by side.', { shape: 'shot', range: 170, speed: 340, size: 2, damage: 22, spread: 2 }]);
  set('crossbow', ['heavybolt', 'Heavy Bolt', 'shot', '#d8f0a0', 14, 5, 'A bolt that goes through.', { shape: 'line', range: 190, width: 8, speed: 520, damage: 40 }],
    ['scatterbolt', 'Scatter Bolts', 'shot', '#eaffc0', 20, 8, 'Three bolts at once.', { shape: 'shot', range: 140, speed: 380, size: 2, damage: 22, spread: 3 }]);
  set('staff', ['sparkbolt', 'Spark', 'magic', '#c58bff', 10, 3, 'A quick bolt of force.', { shape: 'shot', magic: true, range: 160, speed: 280, size: 3, damage: 24 }],
    ['frostring', 'Frost Ring', 'magic', '#8fe3ff', 24, 9, 'Ice around you that freezes.', { shape: 'self', magic: true, radius: 44, damage: 22, stun: 1.4 }]);
  set('spellbook', ['glyph', 'Glyph', 'magic', '#8fe3ff', 12, 4, 'A rune bursts where you aim.', { shape: 'circle', magic: true, range: 120, radius: 24, delay: 0.25, damage: 28 }],
    ['pagestorm', 'Page Storm', 'magic', '#c4f1ff', 20, 7, 'Five flying pages.', { shape: 'shot', magic: true, range: 120, speed: 250, size: 3, damage: 14, spread: 5 }]);

  // Class skills only work with these weapons. Skills not listed work with any weapon.
  const needs = (weapons, ...ids) => { for (const id of ids) Aether.skills[id].weapons = weapons; };
  needs(['sword', 'greatsword', 'axe'], 'powerslash', 'heavystrike', 'cleave');
  needs(['bow', 'crossbow'], 'preciseshot', 'rapidshot', 'fanshot', 'skyvolley');
  needs(['staff', 'spellbook'], 'firebolt', 'arcaneburst', 'frostnova', 'starfall');
  needs(['daggers'], 'quickslash', 'twinstrike', 'fanofknives', 'execution');
  needs(['daggers', 'sword'], 'shadowstep');
  needs(['mace', 'staff', 'spellbook'], 'healinglight', 'holybolt', 'smite', 'sanctuary');
  needs(['spear'], 'piercingthrust', 'spearsweep', 'forwardlunge', 'dragonleap', 'skypiercer');
  needs(['bulwark'], 'shieldbash', 'shieldwall', 'aegis');
  needs(['bulwark', 'mace', 'axe', 'greatsword'], 'groundslam');
  needs(['gauntlets', 'fists'], 'ironfist', 'risinguppercut', 'cyclonekick', 'hundredfists');
})();
// The axe had only its technique above.
(function () {
  const skill = (mastery, id, name, color, mp, cooldown, desc, more) =>
    Aether.skills[id] = { id, name, icon: 'slash', color, mp, cooldown, desc, damage: 0, range: 0, weapon: 'axe', mastery, ...more };
  skill(1, 'chop', 'Chop', '#ffd0a0', 11, 4, 'A hard downward chop.', { shape: 'arc', range: 32, arc: 1.3, damage: 32 });
  skill(3, 'sunder', 'Sunder', '#ffbb77', 22, 8, 'A wide, stunning swing.', { shape: 'arc', range: 36, arc: 2.6, damage: 36, stun: 0.9 });
})();
// Weapon passive: a permanent bonus while holding a weapon you have mastery 10 in.
Aether.weaponPerks = { sword: { atk: 4 }, daggers: { tec: 6 }, spear: { atk: 3, agi: 2 }, gauntlets: { agi: 4 }, mace: { matk: 4, mdef: 3 },
  bulwark: { def: 6 }, bow: { tec: 4, atk: 2 }, staff: { matk: 6 }, greatsword: { atk: 6 }, axe: { atk: 5 }, crossbow: { tec: 6 }, spellbook: { mp: 30 }, fists: { atk: 2 } };
Aether.skillSlots = ['powerslash', 'heavystrike', 'guard']; // replaced by your class's skills

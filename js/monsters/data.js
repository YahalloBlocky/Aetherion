// Monster types. Attack shapes: swing (arc), charge (dash), ring (ground wave: jump it),
// meteor (lands where you stand). windup is your warning time.
(function () {
  const swing = (range, arc, windup, damage) => ({ shape: 'swing', range, arc, windup, damage });
  const charge = (range, width, windup, speed, damage) => ({ shape: 'charge', range, width, windup, speed, damage });
  const ring = (range, windup, damage) => ({ shape: 'ring', range, windup, damage, magic: true });
  const meteor = (radius, windup, damage) => ({ shape: 'meteor', radius, range: 170, windup, damage, magic: true });
  const m = (name, level, hp, defense, speed, exp, behavior, sight, r, habitat, attacks, drops, lore, extra = {}) =>
    ({ name, level, hp, defense, speed, exp, behavior, sight, r, habitat, attacks, drops, lore, ...extra });

  Aether.monsterTypes = {
    slime: m('Dew Slime', 2, 40, 0, 26, 14, 'passive', 70, 7, 'Linden meadows, Greenfield', [charge(34, 14, 0.6, 140, 8)],
      [['gold', 1, 3], ['slime_dew', 0.6, 1], ['potion', 0.12, 1], ['dew_ring', 0.04, 1]], 'They drink moonlight that pools on grass. Calm, until struck.'),
    goblin: m('Bramble Goblin', 6, 75, 2, 44, 30, 'aggressive', 85, 7, 'Greenfield, Ancient Ruins', [swing(28, 2, 0.55, 14)],
      [['gold', 1, 7], ['goblin_fang', 0.5, 1], ['leather_cap', 0.12, 1], ['padded_vest', 0.08, 1], ['ether', 0.12, 1], ['fang_sword', 0.04, 1]], 'Once shy foragers. Something in the ruins taught them to take.'),
    wolf: m('Ashmane Wolf', 11, 100, 3, 64, 55, 'territorial', 75, 8, 'Greenfield, Mountain Path', [charge(80, 16, 0.6, 260, 20), swing(24, 1.6, 0.4, 13)],
      [['gold', 1, 12], ['ash_pelt', 0.45, 1], ['pelt_legs', 0.1, 1], ['ash_boots', 0.06, 1], ['potion', 0.15, 1]], 'Their manes smoulder. Packs guard old Guardian waymarks.'),
    bat: m('Gloom Bat', 9, 55, 1, 70, 38, 'aggressive', 90, 6, 'Deep Mines', [charge(56, 12, 0.45, 230, 14)],
      [['gold', 1, 9], ['ether', 0.2, 1]], 'They navigate by the hum of the crystals.'),
    golem: m('Stone Golem', 14, 240, 8, 22, 130, 'defensive', 60, 11, 'Deep Mines, Mountain Path', [ring(44, 0.9, 24), swing(30, 1.8, 0.7, 22)],
      [['gold', 1, 30], ['iron_ore', 0.85, 1], ['stone_ring', 0.08, 1]], 'Rubble that remembers being a wall for the Guardian of Stone.'),
    crab: m('Tide Crab', 8, 90, 7, 34, 36, 'defensive', 60, 8, 'Coastal Road, Gull Isle', [swing(22, 2.6, 0.5, 15), charge(40, 18, 0.55, 150, 14)],
      [['gold', 1, 10], ['shell', 0.7, 1], ['potion', 0.12, 1]], 'Sideways in all things, including their grudges.'),
    spirit: m('Forest Spirit', 24, 420, 6, 56, 420, 'passive', 90, 10, 'Ancient Ruins, Gull Isle', [charge(90, 18, 0.7, 250, 28), ring(52, 0.9, 30)],
      [['gold', 1, 90], ['spirit_antler', 1, 1]], 'A unique beast that walked beside the Guardian of Tide. It only fights those who begin it.', { rare: true, unique: true }),
    thorn: m('Old Thornback', 16, 420, 5, 30, 260, 'territorial', 90, 13, 'Southwest Greenfield', [ring(58, 0.95, 28), swing(36, 2.4, 0.8, 22), charge(90, 26, 0.9, 210, 30)],
      [['gold', 1, 60], ['thorn_crest', 1, 1], ['thorn_charm', 0.25, 1], ['thorn_spear', 0.2, 1]], 'A hundred winters old. The carving on its crest matches the ruins.', { elite: true }),
    dragon: m('Vharzul, the Voidwing', 30, 2400, 9, 38, 1800, 'aggressive', 110, 22, 'Southern court of the Ancient Ruins',
      [swing(58, 2.2, 0.85, 34), ring(84, 1.1, 36), charge(120, 34, 0.9, 260, 40), meteor(26, 1.1, 32)],
      [['gold', 1, 400], ['void_scale', 1, 2], ['void_blade', 0.15, 1]], 'Herald of the fifth Guardian, the one whose name was cut away.', { boss: true })
  };
})();

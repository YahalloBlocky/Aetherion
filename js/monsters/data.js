// Monster types. attack shape: swing (arc), charge (dash in a line), ring (ground wave: jump it).
// windup is your warning time: the red shape shows where the hit will land.
Aether.monsterTypes = {
  slime:  { name: 'Dew Slime', exp: 14, level: 2, hp: 40, defense: 0, speed: 26, behavior: 'passive', sight: 70, r: 7,
            attacks: [{ shape: 'charge', range: 34, width: 14, windup: 0.6, speed: 140, damage: 8 }],
            drops: [['gold', 1, 3], ['slime_dew', 0.6, 1], ['potion', 0.12, 1], ['dew_ring', 0.04, 1]] },
  goblin: { name: 'Bramble Goblin', exp: 30, level: 6, hp: 75, defense: 2, speed: 44, behavior: 'aggressive', sight: 85, r: 7,
            attacks: [{ shape: 'swing', range: 28, arc: 2.0, windup: 0.55, damage: 14 }],
            drops: [['gold', 1, 7], ['goblin_fang', 0.5, 1], ['leather_cap', 0.12, 1], ['padded_vest', 0.08, 1], ['ether', 0.12, 1], ['fang_sword', 0.04, 1]] },
  wolf:   { name: 'Ashmane Wolf', exp: 55, level: 11, hp: 100, defense: 3, speed: 64, behavior: 'territorial', sight: 75, r: 8,
            attacks: [{ shape: 'charge', range: 80, width: 16, windup: 0.6, speed: 260, damage: 20 },
                      { shape: 'swing', range: 24, arc: 1.6, windup: 0.4, damage: 13 }],
            drops: [['gold', 1, 12], ['ash_pelt', 0.45, 1], ['pelt_legs', 0.1, 1], ['ash_boots', 0.06, 1], ['potion', 0.15, 1]] },
  thorn:  { name: 'Old Thornback', exp: 260, level: 16, hp: 420, defense: 5, speed: 30, behavior: 'territorial', sight: 90, r: 13,
            elite: true,
            attacks: [{ shape: 'ring', range: 58, windup: 0.95, damage: 28, magic: true },
                      { shape: 'swing', range: 36, arc: 2.4, windup: 0.8, damage: 22 },
                      { shape: 'charge', range: 90, width: 26, windup: 0.9, speed: 210, damage: 30 }],
            drops: [['gold', 1, 60], ['thorn_crest', 1, 1], ['thorn_charm', 0.25, 1], ['thorn_spear', 0.2, 1]] }
};
// [type, tile x, tile y]
Aether.monsterSpawns = [
  ['slime', 34, 7], ['slime', 38, 6], ['slime', 42, 7], ['goblin', 18, 6], ['goblin', 21, 8],
  ['wolf', 19, 38], ['wolf', 34, 39], ['thorn', 52, 9]
];

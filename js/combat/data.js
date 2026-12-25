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
  staff:     { name: 'Staff',     shape: 'shot', range: 130, speed: 170, size: 4, splash: 22, cooldown: 0.8, damage: 20, color: '#c58bff', magic: true }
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
Aether.skillSlots = ['powerslash', 'heavystrike', 'guard']; // replaced by your class's skills

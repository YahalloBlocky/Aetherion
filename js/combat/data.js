// Weapons and skills are just data. Change a number here to rebalance.
// shape: arc = melee swing, shot = projectile, line / circle / self = skill shapes.
Aether.weapons = {
  fists:   { name: 'Fists',  shape: 'arc',  range: 18, arc: 1.4,  cooldown: 0.4,  damage: 8,  color: '#ffffff' },
  mace:    { name: 'Mace',   shape: 'arc',  range: 28, arc: 1.6,  cooldown: 0.6,  damage: 15, color: '#fff3a8', magic: true },
  bulwark: { name: 'Shield', shape: 'arc',  range: 24, arc: 1.8,  cooldown: 0.55, damage: 12, color: '#a9c6ff' },
  sword:   { name: 'Sword',   shape: 'arc',  range: 32, arc: 2.0,  cooldown: 0.42, damage: 14, color: '#eaf4ff' },
  daggers: { name: 'Daggers', shape: 'arc',  range: 21, arc: 1.3,  cooldown: 0.22, damage: 8,  color: '#c9a0ff' },
  spear:   { name: 'Spear',   shape: 'arc',  range: 50, arc: 0.45, cooldown: 0.55, damage: 17, color: '#9ff0e0' },
  bow:     { name: 'Bow',     shape: 'shot', range: 180, speed: 310, size: 2, cooldown: 0.55, damage: 16, color: '#ffe08a' },
  staff:   { name: 'Staff',   shape: 'shot', range: 130, speed: 170, size: 4, splash: 22, cooldown: 0.8, damage: 20, color: '#c58bff', magic: true }
};
Aether.skills = {
  lance: { magic: true, name: 'Frost Lance', shape: 'line',   range: 160, width: 14, speed: 280, mp: 20, cooldown: 3, damage: 30, color: '#8fe3ff' },
  burst: { magic: true, name: 'Ember Burst', shape: 'circle', range: 115, radius: 30, delay: 0.4, mp: 35, cooldown: 6, damage: 45, color: '#ff9a3c' },
  nova:  { magic: true, name: 'Arc Nova',    shape: 'self',   range: 0,   radius: 48, mp: 30, cooldown: 5, damage: 28, color: '#b47cff' }
};
Aether.skillSlots = ['lance', 'burst', 'nova'];

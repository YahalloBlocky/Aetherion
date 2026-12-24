// All the numbers you might want to tweak live here. Speeds are pixels per second.
const Aether = {};

Aether.config = {
  TILE: 16,
  STEP: 1 / 120,          // the game logic always advances in steps this long (seconds)
  RUN_SPEED: 92,
  WALK_SPEED: 46,
  ACCELERATION: 900,      // how fast you reach top speed
  DECELERATION: 1100,     // how fast you stop
  DODGE_SPEED: 260,
  DODGE_TIME: 0.18,
  DODGE_COOLDOWN: 0.8,
  JUMP_TIME: 0.45,        // seconds in the air
  JUMP_HEIGHT: 15,
  JUMP_COOLDOWN: 0.12,    // short pause after landing
  DODGE_COST: 25,         // stamina
  JUMP_COST: 15,
  CAMERA_SHARPNESS: 10,   // higher = camera sticks closer to the player
  VIEW_SIZE: 210          // about this many game pixels fit the short side of the screen
};

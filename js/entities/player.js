// Movement, dodging, facing and animation for one character.
Aether.Player = class {
  constructor(x, y, appearance) {
    this.sheet = Aether.sprites.build(appearance);
    this.halfWidth = 5;
    this.height = 6;           // collision box covers only the feet
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x; this.y = y; this.previousX = x; this.previousY = y;
    this.vx = 0; this.vy = 0;
    this.aim = Math.PI / 2;    // angle in radians; this is "down"
    this.facing = 'down';
    this.walkDistance = 0;
    this.dodgeLeft = 0;
    this.cooldownLeft = 0;
    this.trail = [];
    this.maxHp = this.maxHp || 100; this.hp = this.maxHp;
    this.maxStamina = this.maxStamina || 100; this.stamina = this.maxStamina; this.alive = true; this.safe = 0;
    this.z = 0; this.previousZ = 0;   // height above the ground
    this.jumpTime = 0;                // seconds since take-off, 0 = on the ground
    this.jumpWait = 0;
    this.jumps = this.jumps || 0;     // counters tell other players what we did
    this.dodges = this.dodges || 0;
  }

  startJump() {
    if (this.jumpTime || this.jumpWait > 0 || this.dodgeLeft > 0 || this.stamina < Aether.config.JUMP_COST) return false;
    this.stamina -= Aether.config.JUMP_COST; this.tired = 0.8;
    this.jumpTime = 0.0001;
    this.jumps++;
    this.takeOff = { x: this.x, y: this.y };
    return true;
  }

  updateJump(dt, map) {
    const C = Aether.config;
    this.previousZ = this.z;
    this.jumpWait = Math.max(0, this.jumpWait - dt);
    if (!this.jumpTime) return;
    this.jumpTime += dt;
    const t = this.jumpTime / C.JUMP_TIME;
    if (t < 1) { this.z = 4 * C.JUMP_HEIGHT * t * (1 - t); return; }
    this.z = 0; this.jumpTime = 0; this.jumpWait = C.JUMP_COOLDOWN;
    this.land(map);
  }

  // If you come down on top of a fence or stream, slip to the nearest free spot.
  land(map) {
    const free = (x, y) => !map.isBlocked(x - this.halfWidth, y - this.height, x + this.halfWidth, y);
    if (free(this.x, this.y)) return;
    for (let d = 1; d <= 10; d++)
      for (const [dx, dy] of [[0, -d], [0, d], [-d, 0], [d, 0]])
        if (free(this.x + dx, this.y + dy)) { this.x += dx; this.y += dy; return; }
    this.x = this.takeOff.x; this.y = this.takeOff.y;
  }

  startDodge(move) {
    if (this.cooldownLeft > 0 || this.jumpTime || this.stamina < Aether.config.DODGE_COST) return false;
    this.stamina -= Aether.config.DODGE_COST; this.tired = 0.8;
    // Dodge where you are moving; if standing still, dodge where you aim.
    const length = Math.hypot(move.x, move.y);
    this.dodgeX = length ? move.x / length : Math.cos(this.aim);
    this.dodgeY = length ? move.y / length : Math.sin(this.aim);
    this.dodgeLeft = Aether.config.DODGE_TIME;
    this.cooldownLeft = Aether.config.DODGE_COOLDOWN;
    this.dodges++;
    return true;
  }

  // aimAngle is null when the player is not aiming with mouse or right stick.
  update(dt, move, aimAngle, map) {
    const C = Aether.config;
    this.previousX = this.x; this.previousY = this.y;
    this.cooldownLeft = Math.max(0, this.cooldownLeft - dt);

    if (this.dodgeLeft > 0) {
      this.dodgeLeft -= dt;
      this.vx = this.dodgeX * C.DODGE_SPEED * (this.speedBonus || 1);
      this.vy = this.dodgeY * C.DODGE_SPEED * (this.speedBonus || 1);
      this.trail.push({ x: this.x, y: this.y, life: 0.15 });
      if (this.dodgeLeft <= 0) { this.vx = this.dodgeX * C.RUN_SPEED; this.vy = this.dodgeY * C.RUN_SPEED; }
    } else {
      const speed = (move.walk ? C.WALK_SPEED : C.RUN_SPEED) * (this.speedBonus || 1);
      const dx = move.x * speed - this.vx, dy = move.y * speed - this.vy;
      const rate = (move.x || move.y ? C.ACCELERATION : C.DECELERATION) * dt;
      const gap = Math.hypot(dx, dy);
      const part = gap > rate ? rate / gap : 1;
      this.vx += dx * part; this.vy += dy * part;
    }

    this.moveAxis(this.vx * dt, 0, map);
    this.moveAxis(0, this.vy * dt, map);
    this.updateJump(dt, map);

    for (const ghost of this.trail) ghost.life -= dt;
    this.trail = this.trail.filter(g => g.life > 0);

    if (aimAngle !== null) this.aim = aimAngle;
    else if (move.x || move.y) this.aim = Math.atan2(move.y, move.x);
    const cos = Math.cos(this.aim), sin = Math.sin(this.aim);
    this.facing = Math.abs(cos) > Math.abs(sin) ? (cos > 0 ? 'right' : 'left') : (sin > 0 ? 'down' : 'up');

    const moved = Math.hypot(this.x - this.previousX, this.y - this.previousY);
    this.walkDistance = moved > 0.01 ? this.walkDistance + moved : 0;
  }

  // Moving one axis at a time lets you slide along walls instead of sticking.
  moveAxis(dx, dy, map) {
    const nx = this.x + dx, ny = this.y + dy, w = this.halfWidth;
    const air = this.jumpTime > 0;
    if (!map.isBlocked(nx - w, ny - this.height, nx + w, ny, air)) { this.x = nx; this.y = ny; return; }
    // Touching a wall: creep up to it.
    const sx = Math.sign(dx) * 0.1, sy = Math.sign(dy) * 0.1;
    for (let i = Math.floor((Math.abs(dx) + Math.abs(dy)) / 0.1); i > 0; i--) {
      if (map.isBlocked(this.x + sx - w, this.y + sy - this.height, this.x + sx + w, this.y + sy, air)) break;
      this.x += sx; this.y += sy;
    }
    if (dx) this.vx = 0; else this.vy = 0;
  }

  draw(g, x, y, z = 0) {
    const frame = z ? 1 : this.walkDistance ? 1 + Math.floor(this.walkDistance / 9) % 4 : 0;
    const image = this.sheet[this.facing][frame];
    for (const ghost of this.trail) {
      g.globalAlpha = ghost.life * 2.5;
      g.drawImage(image, Math.round(ghost.x) - 12, Math.round(ghost.y) - 29, 24, 30);
    }
    g.globalAlpha = 1;
    Aether.art.oval(g, '#0004', x, y - 0.5, 8, 2.5);
    g.drawImage(image, x - 12, y - 29 - Math.round(z), 24, 30);
  }
};

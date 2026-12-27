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
    this.action = null; this.weaponType = this.weaponType || 'fists';
    this.maxHp = this.maxHp || 100; this.hp = this.maxHp;
    this.maxStamina = this.maxStamina || 100; this.stamina = this.maxStamina; this.alive = true; this.safe = 0;
    this.z = 0; this.previousZ = 0;   // height above the ground
    this.jumpTime = 0;                // seconds since take-off, 0 = on the ground
    this.jumpWait = 0;
    this.jumps = this.jumps || 0;     // counters tell other players what we did
    this.dodges = this.dodges || 0;
  }

  // Changes the pictures when your look or gear changes.
  setLook(look) {
    this.sheet = Aether.sprites.build(look);
    const gear = Aether.items && Aether.items[look.gw];
    this.weaponType = gear ? gear.weapon : 'fists';
    this.look = look;
  }

  // Start an attack or casting move. It is only visual; combat.js decides what gets hit.
  act(kind, angle) {
    const finisher = kind.endsWith('*'), name = kind.replace('*', '');
    const skill = Aether.skills[name];
    // Melee skills swing your weapon; spells and shouts use the casting pose.
    const type = name === 'parry' ? 'parry' : Aether.weapons[name] ? name : skill && (skill.shape === 'arc' || skill.shape === 'line') && !skill.magic ? this.weaponType : 'cast';
    this.combo = finisher ? 0 : (this.combo || 0) + 1;
    this.action = { type, angle, t: 0, time: type === 'cast' ? 0.35 : type === 'parry' ? 0.22 : skill ? 0.3 : finisher ? 0.28 : 0.18, finisher, flip: this.combo % 2 ? 1 : -1 };
    // Punches always take turns, finisher included.
    if (type === 'fists' || type === 'gauntlets') this.action.flip = this.hand = this.hand === 1 ? -1 : 1;
  }

  animate(dt) {
    if (this.action && (this.action.t += dt) >= this.action.time) this.action = null;
  }

  startJump() {
    if (this.jumpTime || this.jumpWait > 0 || this.dodgeLeft > 0 || this.stamina < Aether.config.JUMP_COST) return false;
    this.stamina -= Aether.config.JUMP_COST; this.tired = 0.8;
    this.jumpTime = 0.0001;
    this.jumps++;
    if (this === Aether.debug.player) Aether.audio.play('jump');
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
    if (this === Aether.debug.player) Aether.audio.play('land');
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
    if (this === Aether.debug.player) Aether.audio.play('dodge');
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
      const speed = (move.walk ? C.WALK_SPEED : C.RUN_SPEED) * (this.speedBonus || 1) * (this.rush || 1);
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

    this.animate(dt);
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
    const S = Aether.sprites, a = this.action, now = performance.now();
    const facing = this.facing;
    const attacking = a && a.type !== 'cast';
    const anim = z || this.walkDistance ? 'walk' : 'idle';
    const frame = z ? 2 : this.walkDistance ? Math.floor(this.walkDistance / 5.5) % S.WALK : Math.floor(now / 280) % S.IDLE;
    const fists = attacking && (a.type === 'fists' || a.type === 'gauntlets');
    const image = S.get(this.sheet, facing, anim, frame, fists ? 'both' : attacking);
    const k = a ? Math.min(1, a.t / a.time) : 0;
    let dx = 0, dy = 0;
    if (attacking) { // step into the hit
      const lunge = Math.sin(k * Math.PI) * (a.type === 'spear' ? 5 : 3);
      dx = Math.cos(a.angle) * lunge; dy = Math.sin(a.angle) * lunge * 0.7;
    }

    for (const ghost of this.trail) {                       // dodge: blue afterimages and speed lines
      g.globalAlpha = Math.min(0.6, ghost.life * 3);
      S.place(g, image, ghost.x, ghost.y);
      g.fillStyle = '#cfeaff';
      for (let i = 0; i < 3; i++) g.fillRect(ghost.x - 10 + i * 3, ghost.y - 28 + i * 9, 16 - i * 2, 0.7);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(10,6,30,0.3)';
    g.beginPath(); g.ellipse(x, y - 0.5, 9 - z * 0.15, 3 - z * 0.05, 0, 0, 6.29); g.fill();

    if (a && a.type === 'cast') this.magicCircle(g, x, y, k);
    const behind = attacking && Math.sin(a.angle) < -0.3;
    if (behind) this.drawAttack(g, x + dx, y + dy - z, k);
    // Squash and stretch: lean into swings, stretch when jumping.
    g.save();
    g.translate(x + dx, y + dy - z);
    if (attacking) g.rotate(Math.cos(a.angle) * Math.sin(k * Math.PI) * 0.14);
    if (z) g.scale(0.96, 1.05);
    S.place(g, image, 0, 0);
    g.restore();
    if (attacking && !behind) this.drawAttack(g, x + dx, y + dy - z, k);
  }

  // The weapon arm during an attack: wind up, swing, follow through.
  drawAttack(g, x, y, k) {
    const S = Aether.sprites, a = this.action, col = S.colors(this.look);
    if (a.type === 'fists' || a.type === 'gauntlets') return this.drawPunch(g, x, y, k);
    const type = a.type === 'parry' ? this.weaponType : a.type;
    const sx = x + (this.facing === 'left' ? -1 : this.facing === 'right' ? 1 : this.facing === 'up' ? -5 : 5), sy = y - 16;
    const stab = type === 'spear' || type === 'daggers' || type === 'fists' || type === 'gauntlets';
    const shoot = ['bow', 'staff', 'crossbow', 'spellbook'].includes(type);
    const ease = t => 1 - (1 - t) ** 3;
    let angle = a.angle, reach = 6, start = null;
    if (a.type === 'parry') angle = a.angle - 1.25;
    else if (stab) { reach = 4 + Math.sin(Math.min(1, k * 1.4) * Math.PI) * 9; angle += a.flip * 0.12; }
    else if (shoot) reach = 7 - Math.sin(k * Math.PI) * 3;
    else {
      const wide = a.finisher ? 2.5 : 1.8;
      start = a.angle - wide * a.flip;
      angle = start + wide * 2 * a.flip * ease(Math.max(0, Math.min(1, (k - 0.12) / 0.55)));
    }
    if (start !== null && k > 0.14) { // the bright smear left by the blade
      const color = Aether.weapons[type] ? Aether.weapons[type].color : '#9fd0ff';
      g.save(); g.globalCompositeOperation = 'lighter';
      const long = type === 'mace' ? 24 : 29;
      for (const [r, width, alpha, c] of [[long - 4, 11, 0.45, color], [long - 1, 4, 0.8, color], [long, 1.4, 0.9, '#ffffff']]) {
        g.strokeStyle = c; g.lineWidth = width; g.globalAlpha = alpha * (1 - k * k); g.lineCap = 'round';
        g.beginPath(); g.arc(sx, sy, r, start + (angle - start) * 0.25, angle, a.flip < 0); g.stroke();
      }
      g.restore();
    }
    const hx = sx + Math.cos(angle) * reach, hy = sy + Math.sin(angle) * reach;
    S.limb(g, sx, sy, hx, hy, 3, col.sleeve);
    g.save(); g.translate(hx, hy); g.rotate(angle);
    if (type === 'fists' || type === 'gauntlets') g.translate(-7, 0);
    S.weapon(g, type);
    g.restore();
    if (type !== 'fists' && type !== 'gauntlets') S.ball(g, hx, hy, 1.6, 1.6, this.look.skin, 0.8);
    if (stab && k > 0.2 && k < 0.8) { // speed streaks on a thrust
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.strokeStyle = Aether.weapons[type].color; g.lineWidth = 1;
      for (const off of [-3, 3]) { const px = -Math.sin(angle) * off, py = Math.cos(angle) * off; g.beginPath(); g.moveTo(hx + px, hy + py); g.lineTo(hx + px + Math.cos(angle) * 18, hy + py + Math.sin(angle) * 18); g.stroke(); }
      g.restore();
    }
  }

  // Left, right, left: one fist strikes while the other guards.
  drawPunch(g, x, y, k) {
    const S = Aether.sprites, a = this.action, col = S.colors(this.look), mitts = a.type === 'gauntlets';
    const side = this.facing === 'left' || this.facing === 'right';
    const out = Math.sin(Math.min(1, k * 1.3) * Math.PI); // out and back
    const cos = Math.cos(a.angle), sin = Math.sin(a.angle);
    const arm = hand => {
      const punching = hand === a.flip;
      const sx = x + (side ? hand * 1.5 : hand * (this.facing === 'up' ? 10 : 7.5)), sy = y - 16 + (side ? hand * 1.2 : 0);
      const reach = punching ? 5 + out * 13 : 4;
      const hx = sx + cos * reach - (punching || side ? 0 : hand * 1.5), hy = sy + sin * reach + (punching ? 0 : 2);
      S.limb(g, sx, sy, hx, hy, 3, col.sleeve);
      if (mitts) { S.ball(g, hx, hy, 3.4, 3.3, "#c9d1e3"); S.ball(g, hx - 0.8, hy - 0.8, 0.8, 0.7, '#fff', 0); }
      else S.ball(g, hx, hy, 2, 2, this.look.skin, 0.9);
      if (punching && out > 0.5) { // impact streaks
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = out; g.strokeStyle = Aether.weapons[a.type].color; g.lineWidth = 1.2;
        for (const off of [-3.5, 0, 3.5]) { const px = -sin * off, py = cos * off; g.beginPath(); g.moveTo(hx + px - cos * 9, hy + py - sin * 9); g.lineTo(hx + px - cos * 3, hy + py - sin * 3); g.stroke(); }
        g.beginPath(); g.arc(hx + cos * 2, hy + sin * 2, 3 + out * 2.5, a.angle - 1.1, a.angle + 1.1); g.stroke();
        g.restore();
      }
    };
    arm(-a.flip); arm(a.flip); // the punching arm on top
  }

  // A glowing rune circle under the caster.
  magicCircle(g, x, y, k) {
    const t = performance.now() / 300, fade = Math.sin(Math.min(1, k) * Math.PI);
    g.save(); g.globalCompositeOperation = 'lighter';
    g.translate(x, y - 1); g.scale(1, 0.45);
    g.strokeStyle = '#b98cff'; g.lineWidth = 1.4; g.globalAlpha = fade;
    for (const r of [17, 13]) { g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.stroke(); }
    g.lineWidth = 0.8;
    for (let n = 0; n < 2; n++) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) { const a = t * (n ? -1 : 1) + i * 2.094 + n; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 13, Math.sin(a) * 13); }
      g.stroke();
    }
    g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = '#e6d6ff';
    for (let i = 0; i < 8; i++) { const p = (k + i / 8) % 1; g.globalAlpha = fade * (1 - p); g.fillRect(x + Math.cos(i * 2.4) * 13, y - 3 - p * 34, 1, 3.5); }
    g.restore();
  }
};

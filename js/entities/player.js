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
    this.action = { type, angle, t: 0, time: type === 'cast' ? 0.42 : type === 'parry' ? 0.22 : skill ? 0.36 : finisher ? 0.34 : 0.26, finisher, flip: this.combo % 2 ? 1 : -1 };
    // Punches always take turns, finisher included.
    if (type === 'fists' || type === 'gauntlets') this.action.flip = this.hand = this.hand === 1 ? -1 : 1;
  }

  animate(dt) {
    this.hurtT = Math.max(0, (this.hurtT || 0) - dt);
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
    if (this.cooldownLeft > 0 || this.jumpTime || this.stamina < (this.dodgeCost || Aether.config.DODGE_COST)) return false;
    this.stamina -= this.dodgeCost || Aether.config.DODGE_COST; this.tired = 0.8;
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

  // Which way the body is turned, including the four diagonals.
  heading() {
    // While striking, face the target; otherwise face where you aim or move.
    const angle = this.action ? this.action.angle : this.aim;
    const c = Math.cos(angle), s = Math.sin(angle);
    const diagonal = Math.abs(c) > 0.38 && Math.abs(s) > 0.38 ? (c > 0 ? 1 : -1) : 0;
    const dir = diagonal ? (s > 0 ? 'down' : 'up') : Math.abs(c) > Math.abs(s) ? (c > 0 ? 'right' : 'left') : (s > 0 ? 'down' : 'up');
    // The painted attack pictures face sideways, so they are only used near level.
    return { dir, diagonal, c, s, flat: Math.abs(s) < 0.87 };
  }

  // Everything about how the character looks this instant.
  pose(z) {
    const A = Aether.heroArt, sheet = this.sheet, cls = A.of(sheet.look), a = this.action, now = performance.now();
    if (!cls) return null;
    const type = this.weaponType || 'fists', native = A.native(cls, type), set = Aether.heroFrames[cls];
    const head = this.heading(), side = head.c < 0, flat = head.flat;
    const body = (walking, i, run) => head.diagonal && !flat && head.s < 0 ? A.quarter(sheet, cls, head.s < 0, walking, i, head.diagonal) :
      A.move(sheet, cls, head.dir, walking ? 'walk' : 'idle', i, run);
    const sheetPose = (name, k, flip) => A.frame(sheet, cls, name, Math.min(set.a[name].length - 1, Math.floor(Math.max(0, k) * set.a[name].length)), !!flip);
    const p = { image: null, weapon: true, dir: head.dir, head, dy: 0, sx: 1, sy: 1, skew: 0, swing: 0, state: 'idle', k: 0, frame: 0 };
    const stand = () => head.diagonal ? A.quarter(sheet, cls, head.s < 0, false, Math.floor(now / 280) % 4, head.diagonal) : A.move(sheet, cls, head.dir, 'idle', Math.floor(now / 280) % 4);
    if (this.alive === false) { p.image = sheetPose('dead', 0, side); p.weapon = false; p.state = 'dead'; return p; }
    if (this.dodgeLeft > 0) {
      p.state = 'dodge';
      const k = 1 - this.dodgeLeft / Aether.config.DODGE_TIME;
      const level = Math.abs(this.vx || 0) >= Math.abs(this.vy || 0);
      if (native && level) { p.image = sheetPose('dodge', k, (this.vx || 0) < 0); p.weapon = false; }
      else { p.image = body(true, 1, true); p.sy = 0.85; p.skew = (this.vx || 0) < 0 ? 0.25 : -0.25; }
      return p;
    }
    if (a) {
      const k = p.k = Math.min(0.999, a.t / a.time);
      if (a.type === 'parry') {
        p.state = 'parry';
        if (native && flat) { p.image = sheetPose('guard', k, side); p.weapon = false; } else p.image = stand();
        return p;
      }
      if (a.type === 'cast') {
        p.state = 'cast';
        if (native && flat) { p.image = sheetPose('cast', k, side); p.weapon = false; }
        else { p.image = stand(); p.dy = -Math.sin(k * Math.PI) * 2.5; p.sy = 1 + Math.sin(k * Math.PI) * 0.05; }
        return p;
      }
      p.state = 'attack';
      if (native && flat) { p.image = sheetPose(a.finisher ? 'skill' : 'attack', k, side); p.weapon = false; }
      else {
        // Wind up, step through, recover: seen from the front or back.
        const strike = k > 0.22 && k < 0.7;
        p.image = body(strike, 1, true);
        p.sy = k < 0.22 ? 1 + k * 0.2 : strike ? (head.s > 0 ? 0.93 : 1.07) : 1;
        p.skew = -head.c * Math.sin(k * Math.PI) * 0.12;
        p.painted = false;
      }
      return p;
    }
    if (this === Aether.debug.player && Aether.combat.blocking) {
      p.state = 'guard';
      if (native && flat) { p.image = sheetPose('guard', 0.99, side); p.weapon = false; } else { p.image = stand(); p.sy = 0.96; }
      return p;
    }
    if (this.hurtT > 0 && native && flat) { p.image = sheetPose('hurt', 0, side); p.weapon = false; p.state = 'hurt'; return p; }
    const speed = Math.hypot(this.vx || 0, this.vy || 0), moving = !!this.walkDistance || !!z;
    const run = this.remoteRun || speed > Aether.config.RUN_SPEED * 0.72;
    const quarter = (walking, i) => A.quarter(sheet, cls, head.s < 0, walking, i, head.diagonal);
    if (!moving) { // breathing
      p.image = head.diagonal ? quarter(false, Math.floor(now / 280) % 4) : stand(); p.sy = 1 + Math.sin(now / 420) * 0.015; p.sx = 2 - p.sy - (1 - p.sy) * 0.5;
    } else {
      p.state = run ? 'run' : 'walk';
      p.frame = z ? 2 : Math.floor(this.walkDistance / (run ? 11 : 8)) % 4;
      p.image = head.diagonal ? quarter(true, p.frame) : A.move(sheet, cls, head.dir, 'walk', p.frame, run);
      p.dy = z ? 0 : -[0, 1, 0, 1][p.frame] * (run ? 1 : 0.5);
      p.swing = [1, 0, -1, 0][p.frame];
      if (run && !head.diagonal && (head.dir === 'left' || head.dir === 'right')) p.skew = head.dir === 'right' ? -0.07 : 0.07; // lean into the run
    }
    return p;
  }

  // The puppet hero: what he is doing this instant.
  rigState(z) {
    const a = this.action, type = this.weaponType || 'fists', now = performance.now();
    const speed = Math.hypot(this.vx || 0, this.vy || 0);
    const gear = key => Aether.items && Aether.items[this.sheet.look[key]];
    const s = { t: now / 1000, weapon: type, aim: a ? a.angle : this.aim, moving: !!this.walkDistance, phase: (this.walkDistance || 0) * Math.PI / 15,
      run: this.remoteRun || speed > Aether.config.RUN_SPEED * 0.72, air: z, rising: z > (this.lastZ || 0),
      both: type === 'daggers' || type === 'gauntlets', helm: gear('gh') && (gear('gh').color || '#d9a441'), chest: gear('gc') && (gear('gc').color || '#aab4cc') };
    this.lastZ = z;
    if (z > 1) this.wasAir = true; else if (this.wasAir) { this.wasAir = false; this.landedAt = now; }
    const landed = (now - (this.landedAt || -1000)) / 180;
    if (landed < 1) s.land = landed;
    if (this.alive === false) { s.action = 'dead'; s.k = 1; }
    else if (this.dodgeLeft > 0) { s.action = 'dodge'; s.k = 1 - this.dodgeLeft / Aether.config.DODGE_TIME; if (this.vx || this.vy) s.aim = Math.atan2(this.vy, this.vx); }
    else if (a) {
      s.k = Math.min(0.999, a.t / a.time); s.action = a.type === 'cast' || a.type === 'parry' ? a.type : a.finisher ? 'skill' : 'attack';
      s.swing = a.flip; s.thrust = ['spear', 'fists', 'gauntlets', 'daggers', 'bow', 'crossbow', 'spellbook'].includes(type);
      if (type === 'fists' || type === 'gauntlets') s.hand = a.flip;
    } else if (this === Aether.debug.player && Aether.combat.blocking) { s.action = 'parry'; s.k = 0.5; }
    else if (this.hurtT > 0) { s.action = 'hurt'; s.k = 1 - this.hurtT / 0.3; }
    else if (now < this.cheerUntil && !s.moving && !z) { s.action = 'cheer'; s.k = 1 - (this.cheerUntil - now) / 1400; }
    return s;
  }

  drawPuppet(g, x, y, z) {
    const A = Aether.heroArt, a = this.action, type = this.weaponType || 'fists', k = a ? Math.min(1, a.t / a.time) : 0;
    const s = this.rigState(z);
    const held = (cx, hx, hy, angle, side, unit) => {
      if (type === 'fists' || s.action === 'dodge' || s.action === 'dead') return;
      const low = side < 0 ? 2.05 : 1.1;
      const rest = { spear: -1.45, staff: -1.5, bow: 0, spellbook: 0, bulwark: 0, crossbow: 1.4, greatsword: side < 0 ? -2 : -1.15, gauntlets: 1.57 }[type];
      cx.save(); cx.translate(hx, hy); cx.scale(1 / unit, 1 / unit);
      Aether.heldArt.draw(cx, type, 0, 0, angle !== null ? angle : rest === undefined ? low : rest, type === 'gauntlets' ? 0.8 : 1);
      cx.restore();
    };
    for (const ghost of this.trail) {
      g.globalAlpha = Math.min(0.35, ghost.life * 2);
      A.live(g, this.sheet, ghost.x, ghost.y, { ...s, action: null }, {});
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(10,6,30,0.3)';
    g.beginPath(); g.ellipse(x, y - 0.5, 10 - z * 0.15, 3.4 - z * 0.05, 0, 0, 6.29); g.fill();
    if (a && a.type === 'cast') this.magicCircle(g, x, y, k);
    g.save();
    if (this.hurtT > 0) g.filter = 'brightness(1.6) sepia(1) saturate(4) hue-rotate(-40deg)';
    A.live(g, this.sheet, x, y - z, s, this.memory || (this.memory = {}), held);
    g.restore();
    if (a && a.type !== 'cast') this.drawSwing(g, null, x + Math.cos(a.angle) * 3, y - z, k);
  }

  draw(g, x, y, z = 0) {
    if (Aether.heroArt.of(this.sheet.look) === 'village') return this.drawPuppet(g, x, y, z);
    const S = Aether.sprites, a = this.action;
    const p = this.pose(z);
    const k = a ? Math.min(1, a.t / a.time) : 0;
    const striking = a && a.type !== 'cast' && a.type !== 'parry';
    let dx = 0, dy = 0;
    if (striking && p) { // step into the hit; front and back views draw back first
      const lunge = p.painted === false ? (k < 0.22 ? -2.5 * k / 0.22 : k < 0.5 ? -2.5 + 9 * (k - 0.22) / 0.28 : 6.5 * (1 - (k - 0.5) / 0.5))
        : Math.sin(k * Math.PI) * (this.weaponType === 'spear' ? 5 : 3);
      dx = Math.cos(a.angle) * lunge; dy = Math.sin(a.angle) * lunge * 0.8;
    }
    if (!p) return;
    const now = performance.now();
    if (z > 1) this.wasAir = true; else if (this.wasAir) { this.wasAir = false; this.landedAt = now; }
    const landed = (now - (this.landedAt || -1000)) / 160; // knees give on landing
    if (landed < 1) { const e = Math.sin(landed * Math.PI); p.sy *= 1 - 0.13 * e; p.sx *= 1 + 0.1 * e; }
    if (striking && p.painted !== false) { // gather, then snap out
      const coil = k < 0.22 ? Math.sin(k / 0.22 * Math.PI / 2) : Math.max(0, 1 - (k - 0.22) / 0.12);
      const snap = k > 0.24 && k < 0.6 ? Math.sin((k - 0.24) / 0.36 * Math.PI) : 0;
      p.sx *= 1 - 0.05 * coil + 0.07 * snap; p.sy *= 1 + 0.02 * coil - 0.04 * snap;
    }

    for (const ghost of this.trail) {                       // dodge: blue afterimages and speed lines
      g.globalAlpha = Math.min(0.6, ghost.life * 3);
      S.place(g, p.image, ghost.x, ghost.y);
      g.fillStyle = '#cfeaff';
      for (let i = 0; i < 3; i++) g.fillRect(ghost.x - 10 + i * 3, ghost.y - 28 + i * 9, 16 - i * 2, 0.7);
    }
    g.globalAlpha = 1;
    g.fillStyle = 'rgba(10,6,30,0.3)';
    g.beginPath(); g.ellipse(x, y - 0.5, 9 - z * 0.15, 3 - z * 0.05, 0, 0, 6.29); g.fill();

    if (a && a.type === 'cast') this.magicCircle(g, x, y, k);
    const fx = x + dx, fy = y + dy - z;
    const behind = p.weapon && this.weaponBehind(p);
    if (behind) this.drawHeld(g, p, fx, fy + p.dy, k);
    g.save();
    g.translate(fx, fy + p.dy);
    g.transform(p.sx, 0, p.skew, z ? p.sy * 1.05 : p.sy, 0, 0);
    if (this.hurtT > 0) g.filter = 'brightness(1.7) sepia(1) saturate(4) hue-rotate(-40deg)';
    S.place(g, p.image, this.hurtT > 0 ? Math.sin(performance.now() / 18) * 1.2 : 0, 0);
    g.filter = 'none';
    if (p.state !== 'dead' && p.state !== 'dodge') this.drawArmor(g, p);
    g.restore();
    if (p.weapon && !behind) this.drawHeld(g, p, fx, fy + p.dy, k);
    if (a && (a.type === 'parry' || (striking && p.weapon))) this.drawSwing(g, p, fx, fy, k);
  }

  weaponBehind(p) {
    if (p.state === 'attack') return Math.sin(this.action.angle) < -0.35;
    const t = this.weaponType; // carried behind the back while walking sideways
    if ((p.dir === 'left' || p.dir === 'right') && p.state !== 'guard' && p.state !== 'parry' && ['sword', 'mace', 'axe', 'greatsword'].includes(t)) return true;
    if (p.state === 'guard' || p.state === 'parry') return p.dir === 'up';
    return p.dir === 'up';
  }

  // An arm from the shoulder to a hand, for the views the sheets have no drawing of.
  drawArm(g, x1, y1, x2, y2) {
    const look = this.sheet.look, cls = Aether.heroArt.of(look);
    const sleeve = look.outfit && look.outfit[0] === '#' ? look.outfit :
      { warrior: '#8d96ac', archer: '#4c7a4a', mage: '#3d5a96', assassin: '#4d3a6c', cleric: '#e8e0cc', lancer: '#5a7aa8', guardian: '#9aa6bc', fighter: '#c98a63' }[cls];
    const skin = look.skin && look.skin[0] === '#' ? look.skin : '#eeb088';
    g.save(); g.lineCap = 'round';
    const elbow = [(x1 + x2) / 2 + (x1 - x2) * 0.04, (y1 + y2) / 2 + 1.4];
    for (const [color, width] of [['#1a1224', 4], [sleeve, 2.8]]) {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(x1, y1); g.lineTo(...elbow); g.lineTo(x2, y2); g.stroke();
    }
    g.fillStyle = '#1a1224'; g.beginPath(); g.arc(x2, y2, 2.2, 0, 6.29); g.fill();
    g.fillStyle = skin; g.beginPath(); g.arc(x2, y2, 1.6, 0, 6.29); g.fill();
    g.restore();
  }

  // The hands and weapon of a strike or cast that has no painted picture.
  drawStrike(g, p, x, y, k) {
    const W = Aether.heldArt, type = this.weaponType || 'fists', a = this.action, angle0 = a.angle;
    const c = Math.cos(angle0), s = Math.sin(angle0), cy = y - 15;
    // Shoulders: the hand on the side of the swing does the work.
    const shoulder = which => [x + which * 5.5, y - 17];
    const main = a.flip * (s < 0 ? -1 : 1) > 0 ? 1 : -1;
    if (p.state === 'cast') {
      const lift = Math.sin(k * Math.PI);
      const hand = [x + main * 6 + c * 5, cy - 3 - lift * 9];
      this.drawArm(g, ...shoulder(main), ...hand);
      return W.draw(g, type, ...hand, type === 'bulwark' || type === 'spellbook' ? 0 : -1.57 + c * 0.4);
    }
    const thrust = Math.sin(Math.min(1, Math.max(0, (k - 0.15) / 0.7)) * Math.PI);
    const along = (reach, side = 0) => [x + c * reach - s * side, cy + s * reach * 0.85 + c * side * 0.6];
    // Keep each hand on its own side of the body, so the arms never cross.
    const own = (reach, who, gap) => along(reach, -who * gap * (s >= 0 ? 1 : -1));
    if (Aether.weapons[type] && Aether.weapons[type].shape === 'shot') {
      const grip = along(10 - thrust * 2);
      this.drawArm(g, ...shoulder(1), ...grip);
      this.drawArm(g, ...own(-1, -1, 5.5).map((v, i) => i ? v - 2 : v), ...along(5 - thrust * 3));
      W.draw(g, type, ...grip, type === 'spellbook' ? 0 : angle0);
      return;
    }
    if (type === 'fists' || type === 'gauntlets' || type === 'daggers') { // one hand out, one held back
      const out = own(4 + thrust * 11, main, 3 - thrust * 2), back = own(2, -main, 6);
      for (const [hand, who] of [[back, -main], [out, main]]) {
        const from = shoulder(who); // only the forearm: the body already has arms
        this.drawArm(g, from[0] + (hand[0] - from[0]) * 0.5, from[1] + (hand[1] - from[1]) * 0.5, ...hand);
        if (type !== 'fists') W.draw(g, type, ...hand, angle0, hand === out ? 1.2 : 1);
      }
      return;
    }
    if (type === 'spear' || type === 'staff') {
      const grip = along(2 + thrust * 10);
      this.drawArm(g, ...shoulder(-main), ...own(thrust * 8 - 2, -main, 2));
      this.drawArm(g, ...shoulder(main), ...grip);
      return W.draw(g, type, ...grip, angle0);
    }
    const wide = a.finisher ? 1.5 : 1.1, t = 1 - (1 - Math.max(0, Math.min(1, (k - 0.1) / 0.6))) ** 3;
    const angle = angle0 + (t * 2 - 1) * wide * a.flip;
    const grip = [x + Math.cos(angle) * 8, cy + Math.sin(angle) * 6.5];
    this.drawArm(g, ...shoulder(Math.cos(angle) >= 0 ? 1 : -1), ...grip);
    W.draw(g, type, ...grip, angle);
  }

  // The held weapon: at the hip and hand while moving.
  drawHeld(g, p, x, y, k) {
    const W = Aether.heldArt, type = this.weaponType || 'fists';
    const dir = p.dir, side = dir === 'left' || dir === 'right', s = dir === 'left' ? -1 : 1;
    const both = type === 'daggers' || type === 'gauntlets';
    const a = this.action;
    if (a && (p.state === 'attack' || p.state === 'cast')) return this.drawStrike(g, p, x, y, k);
    if (type === 'fists') return;
    if (p.state === 'parry' || p.state === 'guard') {
      const c = p.head.c, n = p.head.s, hx = x + c * 7, hy = y - 13 + n * 4;
      this.drawArm(g, x - 5, y - 17, hx, hy);
      return W.draw(g, type, hx, hy, type === 'bulwark' || type === 'spellbook' || type === 'bow' ? 0 : Math.atan2(n, c) - 1.45);
    }
    const sway = p.swing * 1.6;
    // [hand x, hand y] for the main hand, and the off hand for pairs
    const long = type === 'spear' || type === 'staff';
    const hand = side ? [s * (long ? 7.5 : -2 + sway), long ? -10 : -11] : dir === 'down' ? [long ? -10 : -7.5, -11.5 + sway * 0.4] : [long ? 10 : 7.5, -11.5 + sway * 0.4];
    const off = side ? [-s * (2 + sway), -12] : dir === 'down' ? [7.5, -11.5 - sway * 0.4] : [-7.5, -11.5 - sway * 0.4];
    const down = side ? (s > 0 ? Math.PI - 0.9 : 0.9) : dir === 'down' ? 2.05 : 1.1;
    const rest = {
      sword: down, mace: down, axe: down, daggers: down, greatsword: side ? (s > 0 ? -2.25 : -0.9) : dir === 'down' ? -2 : -1.15,
      spear: -1.57 + (side ? s * 0.18 : 0), staff: -1.57 + (side ? s * 0.12 : 0), bow: side ? (s > 0 ? 0.15 : Math.PI - 0.15) : 0,
      crossbow: side ? (s > 0 ? 0.35 : Math.PI - 0.35) : 1.4, spellbook: 0, bulwark: 0, gauntlets: side ? (s > 0 ? 0 : Math.PI) : 1.57
    }[type];
    if (both) W.draw(g, type, x + off[0], y + off[1], type === 'daggers' ? Math.PI - rest : rest, type === 'gauntlets' ? 0.7 : side ? 0.85 : 1);
    W.draw(g, type, x + hand[0], y + hand[1], rest, type === 'gauntlets' ? 0.75 : 1);
  }

  // Equipped armor that shows on top of the painted body.
  drawArmor(g, p) {
    const look = this.sheet.look, item = key => Aether.items && Aether.items[look[key]];
    const head = item('gh'), chest = item('gc');
    if (p.state === 'attack' || p.state === 'guard' || p.state === 'parry' || p.state === 'cast') return;
    const side = p.dir === 'left' || p.dir === 'right', cls = Aether.heroArt.of(look);
    if (head && cls !== 'guardian') { // a circlet in the helmet's color
      g.fillStyle = head.color || '#d9a441';
      g.fillRect(side ? -5 : -6, -30.2, side ? 10 : 12, 1.3);
      if (p.dir !== 'up') { g.fillStyle = '#fff'; g.fillRect(p.dir === 'left' ? -5 : p.dir === 'right' ? 4 : -0.7, -30.2, 1.4, 1.3); }
    }
    if (chest) { // shoulder guards
      g.fillStyle = '#1a1224';
      for (const at of side ? [p.dir === 'left' ? 1 : -4] : [-7.8, 4.2]) g.fillRect(at, -18.6, 3.6, 3);
      g.fillStyle = chest.color || '#aab4cc';
      for (const at of side ? [p.dir === 'left' ? 1 : -4] : [-7.8, 4.2]) g.fillRect(at + 0.5, -18.2, 2.6, 2);
    }
  }

  // The bright path a weapon leaves, shaped by the weapon.
  drawSwing(g, p, x, y, k) {
    const a = this.action, type = this.weaponType || 'fists', w = Aether.weapons[type];
    if (!w) return;
    const cx = x, cy = y - 15, fade = Math.max(0, 1 - k * k);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    if (a.type === 'parry') {
      g.strokeStyle = '#ffe9a8'; g.globalAlpha = fade; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, 15, a.angle - 1.1, a.angle + 1.1); g.stroke();
    } else if (w.shape === 'shot') {
      if (k < 0.5) { g.globalAlpha = 1 - k * 2; g.fillStyle = w.color; g.beginPath(); g.arc(cx + Math.cos(a.angle) * 14, cy + Math.sin(a.angle) * 11, 2 + k * 8, 0, 6.29); g.fill(); }
    } else if (type === 'spear' || type === 'gauntlets' || type === 'fists') {
      g.strokeStyle = w.color; g.globalAlpha = fade * 0.8;
      const reach = type === 'spear' ? 30 : 17, c = Math.cos(a.angle), s = Math.sin(a.angle);
      for (const off of [-3, 0, 3]) { g.lineWidth = off ? 0.8 : 2.2; g.beginPath(); g.moveTo(cx + c * 8 - s * off, cy + s * 8 + c * off); g.lineTo(cx + c * reach * Math.min(1, k * 2.2) - s * off * 0.4, cy + s * reach * Math.min(1, k * 2.2) + c * off * 0.4); g.stroke(); }
      if (k > 0.35) { g.lineWidth = 1.2; g.beginPath(); g.arc(cx + c * reach, cy + s * reach, 2 + k * 5, a.angle - 1.3, a.angle + 1.3); g.stroke(); }
    } else if (k > 0.12) {
      // A crescent out toward the target: thick in the middle, pointed at both ends.
      const wide = a.finisher ? 1.5 : 1.1, t = 1 - (1 - Math.max(0, Math.min(1, (k - 0.12) / 0.5))) ** 3;
      const from = a.angle - wide * a.flip, to = from + wide * 2 * a.flip * t;
      const r = Math.min(24, Math.max(15, w.range * 0.6)), thick = type === 'daggers' ? 3.5 : 6;
      const at = (angle, reach) => [cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach * 0.82];
      for (const [color, size, alpha] of [[w.color, 1, 0.7], ['#ffffff', 0.45, 0.9]]) {
        g.fillStyle = color; g.globalAlpha = alpha * Math.max(0, 1 - (k - 0.3) / 0.6);
        g.beginPath();
        for (let i = 0; i <= 14; i++) g[i ? 'lineTo' : 'moveTo'](...at(from + (to - from) * i / 14, r));
        for (let i = 14; i >= 0; i--) g.lineTo(...at(from + (to - from) * i / 14, r - thick * size * Math.sin(Math.PI * i / 14)));
        g.fill();
      }
    }
    g.restore();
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

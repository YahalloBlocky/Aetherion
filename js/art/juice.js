// Extra life and feedback laid on top of the game: dodge afterimages, running and
// landing dust, hit flashes, drifting cloud shadows, butterflies, a fade between
// areas and buttons that visibly react. Nothing here changes how the game plays.
(function () {
  const vfx = Aether.vfx, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- dodge afterimages ----
  const drawPlayer = Aether.Player.prototype.draw, SIZE = 96, SCALE = 4;
  Aether.Player.prototype.draw = function (g, x, y, z) {
    const now = performance.now();
    this.ghosts = (this.ghosts || []).filter(q => now - q.at < 220);
    for (const q of this.ghosts) {
      g.save(); g.globalAlpha *= 0.45 * (1 - (now - q.at) / 220);
      g.drawImage(q.image, q.x - SIZE / 2, q.y - SIZE * 0.75, SIZE, SIZE);
      g.restore();
    }
    if (this.dodgeLeft > 0 && now - (this.ghostAt || 0) > 45) {
      this.ghostAt = now;
      const image = document.createElement('canvas'); image.width = image.height = SIZE * SCALE;
      const c = image.getContext('2d');
      c.setTransform(SCALE, 0, 0, SCALE, (SIZE / 2 - x) * SCALE, (SIZE * 0.75 - y) * SCALE);
      c.imageSmoothingEnabled = false;
      drawPlayer.call(this, c, x, y, z);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,215,255,0.75)'; c.fillRect(0, 0, image.width, image.height);
      this.ghosts.push({ image, x, y, at: now });
    }
    return drawPlayer.call(this, g, x, y, z);
  };

  // ---- hit flashes ----
  const flashes = [], burst = vfx.burst;
  vfx.burst = function (x, y, kind, amount = 1) {
    if ((kind === 'steel' || kind === 'crit') && amount >= 0.5 && flashes.length < 12)
      flashes.push({ x, y, life: 0.14, max: 0.14, turn: Math.random() * 3, size: kind === 'crit' ? 17 : 11, color: kind === 'crit' ? '#ffd34d' : '#ffffff' });
    return burst.call(this, x, y, kind, amount);
  };

  // ---- dust, butterflies, area fade ----
  const flies = [];
  let fade, lastMap, stepWait = 0, airborne = false;
  const update = vfx.update;
  vfx.update = function (dt) {
    update.call(this, dt);
    const p = Aether.debug && Aether.debug.player, map = Aether.debug && Aether.debug.map;
    for (let i = flashes.length - 1; i >= 0; i--) if ((flashes[i].life -= dt) <= 0) flashes.splice(i, 1);
    if (!p || !map) return;

    if (map !== lastMap) {
      if (lastMap && !calm()) {
        if (!fade) { fade = document.createElement('div'); fade.id = 'area-fade'; document.body.appendChild(fade); }
        fade.classList.remove('go'); void fade.offsetWidth; fade.classList.add('go');
      }
      lastMap = map; flies.length = 0;
      const d = map.def;
      if (!d.indoor && !d.dungeon && !['snow', 'ash', 'sand', 'mud'].includes(d.ground))
        for (let i = 0; i < 7; i++) flies.push({ x: p.x + (Math.random() - 0.5) * 360, y: p.y + (Math.random() - 0.5) * 220, a: Math.random() * 6.28, t: Math.random() * 9, color: ['#ffffff', '#ffd86b', '#9fd8ff', '#ffb0d0'][i % 4] });
    }

    const moving = Math.hypot(p.x - p.previousX, p.y - p.previousY) > 0.6;
    if (moving && !p.jumpTime && (stepWait -= dt) <= 0) { stepWait = p.dodgeLeft > 0 ? 0.05 : 0.24; burst.call(vfx, p.x, p.y - 1, 'dust', p.dodgeLeft > 0 ? 0.5 : 0.2); }
    if (airborne && !p.jumpTime) burst.call(vfx, p.x, p.y - 1, 'dust', 1.4);
    airborne = !!p.jumpTime;

    for (const f of flies) {
      f.t += dt; f.a += (Math.random() - 0.5) * 5 * dt;
      f.x += Math.cos(f.a) * 14 * dt; f.y += (Math.sin(f.a) * 9 + Math.sin(f.t * 5) * 6) * dt;
      // one left far behind comes back in from the other side
      if (Math.abs(f.x - p.x) > 260) f.x = p.x - Math.sign(f.x - p.x) * 250;
      if (Math.abs(f.y - p.y) > 160) f.y = p.y - Math.sign(f.y - p.y) * 150;
    }
  };

  const draw = vfx.draw;
  vfx.draw = function (g) {
    draw.call(this, g);
    g.save();
    if (!Aether.sky.isNight()) for (const f of flies) {
      const wing = 0.5 + Math.abs(Math.sin(f.t * 14)) * 1.8;
      g.fillStyle = '#0002'; g.fillRect(f.x - 1, f.y + 10, 2, 1);
      g.fillStyle = f.color;
      for (const side of [-1, 1]) { g.beginPath(); g.ellipse(f.x + side * wing * 0.8, f.y, wing, 1.7, side * 0.5, 0, 6.29); g.fill(); }
      g.fillStyle = '#2a1c28'; g.fillRect(f.x - 0.4, f.y - 1.5, 0.8, 3);
    }
    for (const f of flashes) {
      const k = f.life / f.max, r = f.size * (1.25 - k * 0.5);
      g.globalAlpha = k; g.fillStyle = f.color; g.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = f.turn + i * Math.PI / 8, d = i % 2 ? r * 0.18 : i % 4 ? r * 0.55 : r;
        g.lineTo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d);
      }
      g.fill();
    }
    g.restore();
  };

  // ---- cloud shadows over open country ----
  const cloud = document.createElement('canvas'); cloud.width = cloud.height = 128;
  const c = cloud.getContext('2d'), soft = c.createRadialGradient(64, 64, 8, 64, 64, 64);
  soft.addColorStop(0, 'rgba(10,20,50,0.16)'); soft.addColorStop(1, 'rgba(10,20,50,0)');
  c.fillStyle = soft; c.fillRect(0, 0, 128, 128);
  const sky = Aether.sky.draw;
  Aether.sky.draw = function (g, map, camX, camY, view, ...rest) {
    if (!Aether.sky.isNight()) {
      const t = performance.now() / 1000, wide = map.pixelWidth + 360;
      for (let i = 0; i < 5; i++) {
        const x = (i * 397 + t * (7 + i)) % wide - 180, y = (i * 263) % map.pixelHeight;
        if (x + 180 > camX && x - 180 < camX + view.width && y + 80 > camY && y - 80 < camY + view.height) g.drawImage(cloud, x - 180, y - 80, 360, 160);
      }
    }
    return sky.call(this, g, map, camX, camY, view, ...rest);
  };

  // ---- buttons that answer your finger ----
  const held = new Map(), target = node => node && node.closest && node.closest('button, .act');
  const press = (id, node) => { const b = target(node); if (b) { held.set(id, b); b.classList.add('pressed'); } };
  const lift = id => { const b = held.get(id); if (b) { held.delete(id); b.classList.remove('pressed'); } };
  const fingers = (e, fn) => { for (const t of e.changedTouches) fn(t.identifier, t.target); };
  const opts = { capture: true, passive: true };
  addEventListener('touchstart', e => fingers(e, press), opts);
  addEventListener('touchend', e => fingers(e, lift), opts);
  addEventListener('touchcancel', e => fingers(e, lift), opts);
  addEventListener('mousedown', e => press('mouse', e.target), opts);
  addEventListener('mouseup', () => lift('mouse'), opts);

  // a skill flashes the moment it is ready again
  const watched = new WeakSet();
  setInterval(() => {
    for (const shade of document.querySelectorAll('.act em')) {
      if (watched.has(shade)) continue;
      watched.add(shade);
      let cooling = false;
      new MutationObserver(() => {
        const left = parseFloat(shade.style.height) || 0, b = shade.parentNode;
        if (cooling && !left) { b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready'); }
        cooling = left > 0;
      }).observe(shade, { attributes: true, attributeFilter: ['style'] });
    }
  }, 1000);
})();

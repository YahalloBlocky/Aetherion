// Starts the game and runs the loop: read input -> update -> draw.
(function () {
  const C = Aether.config, input = Aether.input, camera = Aether.camera;
  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d');
  const dodgeButton = document.getElementById('dodge-btn');
  const map = Aether.createTestMap();
  const player = new Aether.Player(map.spawn.x, map.spawn.y, Aether.defaultAppearance);
  let character = null; // set after logging in; the game waits until then
  const sweeper = new Aether.Sweeper(43 * C.TILE, 18.5 * C.TILE);
  const jumpButton = document.getElementById('jump-btn');
  const net = Aether.multiplayer;
  const monsters = Aether.monsters, death = document.getElementById('death');
  const combat = Aether.combat, controls = Aether.controls, hud = Aether.hud;
  const labels = document.getElementById('labels'), lg = labels.getContext('2d');
  const view = { width: 0, height: 0, cssScale: 1 };
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  // Draw at a small resolution and scale by a whole number, so pixels stay crisp.
  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const scale = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) * ratio / C.VIEW_SIZE));
    view.width = canvas.width = Math.ceil(innerWidth * ratio / scale);
    view.height = canvas.height = Math.ceil(innerHeight * ratio / scale);
    view.cssScale = scale / ratio;
    canvas.style.width = view.width * view.cssScale + 'px';
    canvas.style.height = view.height * view.cssScale + 'px';
    g.imageSmoothingEnabled = false;
    labels.width = Math.ceil(innerWidth * ratio); labels.height = Math.ceil(innerHeight * ratio);
    labels.style.width = innerWidth + 'px'; labels.style.height = innerHeight + 'px';
    view.ratio = ratio;
    camera.follow(player, view, map, 0, true);
  }

  function aimAngle() {
    if (input.touchAim.active) return Math.atan2(input.touchAim.y, input.touchAim.x);
    if (!isTouch && input.mouse.used) {
      const x = input.mouse.x / view.cssScale + camera.x, y = input.mouse.y / view.cssScale + camera.y;
      return Math.atan2(y - (player.y - 10), x - player.x);
    }
    return null;
  }

  const mousePoint = () => !isTouch && input.mouse.used
    ? { x: input.mouse.x / view.cssScale + camera.x, y: input.mouse.y / view.cssScale + camera.y } : null;

  function revive() {
    player.reset(map.spawn.x, map.spawn.y);
    Aether.save.mark(true);
    death.hidden = true;
    camera.follow(player, view, map, 0, true);
  }

  function update(dt) {
    const move = player.alive ? input.moveVector() : { x: 0, y: 0 };
    if (!player.alive) {
      input.jumpQueued = input.dodgeQueued = false; controls.clear();
      if ((combat.deadFor -= dt) <= 0) { revive(); return; }
    }
    death.hidden = player.alive;
    if (!player.alive) document.getElementById('death-count').textContent = 'Waking in the village in ' + Math.ceil(combat.deadFor);
    if (input.dodgeQueued) { player.startDodge(move); input.dodgeQueued = false; }
    if (input.jumpQueued) { player.startJump(); input.jumpQueued = false; }
    const held = controls.facing();
    player.update(dt, move, held === null ? aimAngle() : held, map);
    controls.update(player, mousePoint());
    monsters.update(dt, player);
    combat.update(dt, player);
    sweeper.update(dt, player);
  }

  // Text is drawn on a second, full-resolution canvas so it stays sharp.
  function text(value, x, y, color, size, pill) {
    const sx = (x - Math.round(camera.x)) * view.cssScale, sy = (y - Math.round(camera.y)) * view.cssScale;
    lg.font = `bold ${size}px system-ui, sans-serif`; lg.textAlign = 'center'; lg.textBaseline = 'middle';
    if (pill) {
      const w = lg.measureText(value).width + 12;
      lg.fillStyle = '#141d35dd'; lg.beginPath();
      if (lg.roundRect) lg.roundRect(sx - w / 2, sy - 9, w, 18, 6); else lg.rect(sx - w / 2, sy - 9, w, 18);
      lg.fill();
    } else { lg.strokeStyle = '#000'; lg.lineWidth = 3; lg.strokeText(value, sx, sy); }
    lg.fillStyle = color; lg.fillText(value, sx, sy);
  }

  let fps = 60;
  function draw(blend, frameTime) {
    // Blend between the last two logic steps so motion is smooth on any screen.
    const px = player.previousX + (player.x - player.previousX) * blend;
    const py = player.previousY + (player.y - player.previousY) * blend;
    camera.follow({ x: px, y: py }, view, map, frameTime, false);
    const camX = Math.round(camera.x), camY = Math.round(camera.y);

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#16241c';
    g.fillRect(0, 0, view.width, view.height);
    g.translate(-camX, -camY);
    g.drawImage(map.picture, 0, 0);

    // Only draw what is on screen, sorted so lower things cover higher things.
    const visible = map.objects.filter(o =>
      o.x + o.image.width > camX && o.x < camX + view.width &&
      o.y + o.image.height > camY && o.y < camY + view.height);
    const pz = player.previousZ + (player.z - player.previousZ) * blend;
    visible.push({ baseY: py, isPlayer: true });
    // While jumping, draw the player above low obstacles.
    const depth = o => o.low && pz > 0 ? o.baseY - 24 : o.baseY;
    visible.sort((a, b) => depth(a) - depth(b));
    for (const o of net.others.values()) if (o.ready) visible.push({ baseY: o.y, other: o });
    for (const m of monsters.list) if (m.state !== 'dead') visible.push({ baseY: m.y, monster: m });
    for (const d of combat.dummies) visible.push({ baseY: d.y, dummy: d });
    visible.sort((a, b) => depth(a) - depth(b));
    sweeper.draw(g);
    combat.drawGround(g);
    monsters.drawWarnings(g);
    monsters.drawLoot(g);
    if (controls.aim && character) {
      const a = controls.resolve({ ...controls.aim }, player, mousePoint());
      combat.drawIndicator(g, player, px, py, a);
    }

    for (const o of visible) {
      if (o.monster) { monsters.draw(g, o.monster); continue; }
      if (o.dummy) { combat.drawDummy(g, o.dummy); continue; }
      if (o.other) { const q = o.other; q.draw(g, Math.round(q.x), Math.round(q.y), q.z); continue; }
      if (o.isPlayer) { player.draw(g, Math.round(px), Math.round(py), pz); continue; }
      // Fade trees and houses that hide the player.
      const hides = o.baseY > py && px > o.x && px < o.x + o.image.width && py - 8 > o.y && o.image.height > 20;
      g.globalAlpha = hides ? 0.55 : 1;
      g.drawImage(o.image, o.x, o.y);
      g.globalAlpha = 1;
    }

    combat.drawShots(g);

    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, labels.width, labels.height);
    lg.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
    for (const o of net.others.values()) if (o.ready) text(o.name, o.x, o.y - 28 - o.z, '#fff', 11, true);
    if (character) text(character.name, px, py - 28 - pz, '#9df59d', 11, true);
    text('Training dummies', 25.4 * C.TILE, 17.2 * C.TILE, '#fff', 11, true);
    for (const m of monsters.list)
      if (m.state !== 'dead' && Math.hypot(m.x - px, m.y - py) < 130)
        text(m.t.name + ' · Lv ' + m.t.level, m.x, m.y - (m.type === 'thorn' ? 43 : 34), m.t.elite ? '#ffd34d' : '#fff', 10, true);
    for (const n of combat.numbers) text(n.text, n.x, n.y, n.color || (n.critical ? '#ffd34d' : '#fff'), n.critical ? 16 : 14);
    if (Aether.menu.fingers) {
      const fingers = Aether.touch.fingers;
      lg.lineWidth = 3; lg.strokeStyle = '#ffd34d';
      for (const f of fingers) { lg.beginPath(); lg.arc(f.x, f.y, 40, 0, 6.29); lg.stroke(); }
      const t = Aether.touch;
      const app = (navigator.userAgent.match(/(wv|SamsungBrowser|Firefox|EdgA|OPR|Chrome|Safari)[^ ;)]*/g) || ['?']).slice(0, 2).join(' ');
      const lines = [`Fingers: ${fingers.length} · Most: ${t.most || 0} · Cancelled: ${t.cancelled || 0}`,
        `Last cancel: ${t.lastCancel || 'none'}`,
        `${window.self !== window.top ? 'Embedded in another page' : 'Own page'} · ${document.fullscreenElement ? 'fullscreen' : 'not fullscreen'} · ${app}`];
      lg.fillStyle = '#000d'; lg.fillRect(innerWidth / 2 - 160, innerHeight - 54, 320, 52);
      lg.fillStyle = '#fff'; lg.font = 'bold 11px system-ui'; lg.textAlign = 'center';
      lines.forEach((line, i) => lg.fillText(line, innerWidth / 2, innerHeight - 42 + i * 15));
    }

    // Aim marker
    for (let d = 16; d <= 28; d += 6) {
      const x = Math.round(px + Math.cos(player.aim) * d), y = Math.round(py - 10 + Math.sin(player.aim) * d - pz);
      Aether.art.rect(g, '#221a24', x - 1, y - 1, 3, 3);
      Aether.art.rect(g, '#ffd36a', x, y);
    }

    if (Aether.menu.debug) {
      g.strokeStyle = '#f33';
      g.strokeRect(player.x - player.halfWidth, player.y - player.height, player.halfWidth * 2, player.height);
      for (let y = 0; y < map.solid.length; y++) for (let x = 0; x < map.solid[y].length; x++)
        if (map.solid[y][x]) g.strokeRect(x * C.TILE + 0.5, y * C.TILE + 0.5, C.TILE - 1, C.TILE - 1);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fff'; g.font = '8px monospace';
      g.fillText(Math.round(fps) + ' fps', 4, view.height / 2);
    }
    controls.draw();
    hud.draw(player, net.others);
    dodgeButton.querySelector('em').style.height = (player.cooldownLeft / C.DODGE_COOLDOWN * 100) + '%';
  }

  let last = performance.now(), waiting = 0;
  function loop(now) {
    const frameTime = Math.min(0.1, (now - last) / 1000); // cap after switching tabs
    last = now;
    if (frameTime > 0) fps += (1 / frameTime - fps) * 0.05;
    if (input.menuQueued) { input.menuQueued = false; if (character) Aether.menu.toggle(); }
    const paused = !character || Aether.menu.open;
    if (!paused) {
      waiting += frameTime;
      while (waiting >= C.STEP) { update(C.STEP); waiting -= C.STEP; }
    }
    net.send();
    net.update(frameTime);
    draw(paused ? 1 : waiting / C.STEP, frameTime);
    requestAnimationFrame(loop);
  }

  input.init(canvas);
  combat.init(map);
  Aether.panel.init();
  Aether.save.init();
  monsters.init(map);
  controls.init(canvas);
  hud.init(map);
  Aether.touch.init(canvas);
  Aether.menu.init(() => { const hp = player.hp;
    player.reset(map.spawn.x, map.spawn.y); player.hp = hp; /* moving home is not a free heal */ camera.follow(player, view, map, 0, true); });
  Aether.pointers.bind(jumpButton, { down: () => { input.jumpQueued = true; }, move() {}, up() {} });
  Aether.pointers.bind(dodgeButton, { down: () => { input.dodgeQueued = true; }, move() {}, up() {} });
  document.getElementById('hint').textContent = isTouch
    ? 'Left thumb: move · Right thumb: aim' : 'WASD move · Click attack · Hold 1-3 skills · Space dodge · F jump';
  Aether.screens.init(chosen => {
    character = chosen;
    Aether.progress.load(chosen, player);
    hud.setCharacter({ name: chosen.name, appearance: Aether.progress.look, level: Aether.progress.level });
    document.body.classList.add('playing');
    document.getElementById('logout-btn').textContent = Aether.screens.userId ? 'Log out' : 'Leave to title';
    input.clear();
    net.onStatus = (status, count) => {
      document.getElementById('net-status').textContent = status + (status === 'Online' ? ' · ' + (count + 1) + ' here' : '');
    };
    net.join(Aether.screens.userId, { name: chosen.name, appearance: Aether.progress.look }, player);
  });
  window.addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);

  Aether.debug = { player, map, view }; // handy in the browser console
})();

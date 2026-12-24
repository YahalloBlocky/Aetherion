// Starts the game and runs the loop: read input -> update -> draw.
(function () {
  const C = Aether.config, input = Aether.input, camera = Aether.camera;
  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d');
  const dodgeButton = document.getElementById('dodge-btn');
  const jumpButton = document.getElementById('jump-btn');
  const talkButton = document.getElementById('talk-btn');
  const net = Aether.multiplayer, social = Aether.social, journal = Aether.journal;
  const monsters = Aether.monsters, death = document.getElementById('death');
  const combat = Aether.combat, controls = Aether.controls, hud = Aether.hud;
  const labels = document.getElementById('labels'), lg = labels.getContext('2d');
  const view = { width: 0, height: 0, cssScale: 1, art: 2 };
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  let map = null, sweeper = null, near = null;
  let character = null; // set after logging in; the game waits until then
  const player = new Aether.Player(0, 0, Aether.defaultAppearance);

  // Draw the world at a small resolution and scale by a whole number, so pixels stay crisp.
  // Each game unit is DETAIL art pixels.
  function resize() {
    const ratio = window.devicePixelRatio || 1, detail = Aether.art.DETAIL;
    const scale = Math.max(1, Math.round(Math.min(innerWidth, innerHeight) * ratio / (C.VIEW_SIZE * detail)));
    canvas.width = Math.ceil(innerWidth * ratio / scale);
    canvas.height = Math.ceil(innerHeight * ratio / scale);
    view.width = canvas.width / detail; view.height = canvas.height / detail;
    view.cssScale = scale * detail / ratio;   // screen pixels per game unit
    canvas.style.width = canvas.width * scale / ratio + 'px';
    canvas.style.height = canvas.height * scale / ratio + 'px';
    g.imageSmoothingEnabled = false;
    labels.width = Math.ceil(innerWidth * ratio); labels.height = Math.ceil(innerHeight * ratio);
    labels.style.width = innerWidth + 'px'; labels.style.height = innerHeight + 'px';
    view.ratio = ratio;
    if (map) camera.follow(player, view, map, 0, true);
  }

  // Change to another map. from = the side you arrive on.
  function loadMap(id, from) {
    map = Aether.buildMap(id);
    combat.load(map); monsters.load(map); hud.setMap(map);
    sweeper = id === 'linden' ? new Aether.Sweeper(43 * C.TILE, 18.5 * C.TILE) : null;
    const at = from ? map.entry(from) : map.spawn, hp = player.hp, stamina = player.stamina;
    player.reset(at.x, at.y);
    player.hp = hp; player.stamina = stamina;
    controls.released = [];
    camera.follow(player, view, map, 0, true);
    near = null; talkButton.hidden = true;
    net.goTo(id);
    journal.visit(id);
    Aether.debug.map = map;
  }

  function aimAngle() {
    if (input.touchAim.active) return Math.atan2(input.touchAim.y, input.touchAim.x);
    if (!isTouch && input.mouse.used) {
      const x = input.mouse.x / view.cssScale + camera.x, y = input.mouse.y / view.cssScale + camera.y;
      return Math.atan2(y - (player.y - 12), x - player.x);
    }
    return null;
  }

  const mousePoint = () => !isTouch && input.mouse.used
    ? { x: input.mouse.x / view.cssScale + camera.x, y: input.mouse.y / view.cssScale + camera.y } : null;

  // You wake at the last inn you rested in.
  function revive() {
    loadMap(Aether.progress.data.inn);
    const host = map.npcs.find(n => n.inn);
    if (host && map.id !== 'linden') player.reset(host.x, host.y + 18); else player.reset(map.spawn.x, map.spawn.y);
    Aether.combat.mp = Aether.combat.MAX_MP;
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
    if (!player.alive) document.getElementById('death-count').textContent =
      'Waking in ' + Aether.maps[Aether.progress.data.inn].name + ' in ' + Math.ceil(combat.deadFor);
    if (input.dodgeQueued) { player.startDodge(move); input.dodgeQueued = false; }
    if (input.jumpQueued) { player.startJump(); input.jumpQueued = false; }
    const held = controls.facing();
    player.update(dt, move, held === null ? aimAngle() : held, map);
    const exit = player.alive && map.exits.find(e => player.x > e.x && player.x < e.x + e.w && player.y > e.y && player.y < e.y + e.h);
    if (exit) return loadMap(exit.to, { N: 'S', S: 'N', E: 'W', W: 'E' }[exit.side]);
    controls.update(player, mousePoint());
    monsters.update(dt, player);
    combat.update(dt, player);
    if (sweeper) sweeper.update(dt, player);
  }

  // Show a Talk button when someone is close.
  function findNear() {
    const found = character && player.alive && !Aether.menu.open && map.npcs.find(n => Math.hypot(n.x - player.x, n.y - player.y) < 28);
    if (found === near && talkButton.hidden === !found) return;
    near = found || null;
    talkButton.hidden = !near;
    if (near) talkButton.textContent = (near.object ? 'Read ' : 'Talk to ') + near.name + (isTouch ? '' : ' (E)');
  }
  const talk = () => { if (near && !Aether.menu.open) Aether.panel.talk(near); };

  // Text is drawn on a second, full-resolution canvas so it stays sharp.
  function text(value, x, y, color, size, pill) {
    const sx = (x - camera.drawX) * view.cssScale, sy = (y - camera.drawY) * view.cssScale;
    lg.font = `bold ${size}px system-ui, sans-serif`; lg.textAlign = 'center'; lg.textBaseline = 'middle';
    if (pill) {
      const w = lg.measureText(value).width + 12, h = size + 7;
      lg.fillStyle = '#141d35dd'; lg.beginPath();
      if (lg.roundRect) lg.roundRect(sx - w / 2, sy - h / 2, w, h, 6); else lg.rect(sx - w / 2, sy - h / 2, w, h);
      lg.fill();
    } else { lg.strokeStyle = '#000'; lg.lineWidth = 3; lg.strokeText(value, sx, sy); }
    lg.fillStyle = color; lg.fillText(value, sx, sy);
  }
  function bubble(id, x, y) {
    const b = social.bubbles.get(id);
    if (!b || b.until < Date.now()) return;
    text(b.text.length > 40 ? b.text.slice(0, 39) + '…' : b.text, x, y - 44, '#fff7d6', 11, true);
  }

  let fps = 60;
  function draw(blend, frameTime) {
    // Blend between the last two logic steps so motion is smooth on any screen.
    const px = player.previousX + (player.x - player.previousX) * blend;
    const py = player.previousY + (player.y - player.previousY) * blend;
    camera.follow({ x: px, y: py }, view, map, frameTime, false);
    const d = view.art;
    const camX = camera.drawX = Math.round(camera.x * d) / d, camY = camera.drawY = Math.round(camera.y * d) / d;
    const snap = v => Math.round(v * d) / d;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#16241c';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(d, 0, 0, d, -camX * d, -camY * d);
    g.drawImage(map.picture, 0, 0, map.pixelWidth, map.pixelHeight);

    // Only draw what is on screen, sorted so lower things cover higher things.
    const visible = map.objects.filter(o => o.x + o.w > camX && o.x < camX + view.width && o.y + o.h > camY && o.y < camY + view.height);
    const pz = player.previousZ + (player.z - player.previousZ) * blend;
    visible.push({ baseY: py, isPlayer: true });
    for (const o of net.others.values()) if (o.ready) visible.push({ baseY: o.y, other: o });
    for (const m of monsters.list) if (m.state !== 'dead') visible.push({ baseY: m.y, monster: m });
    for (const dummy of combat.dummies) visible.push({ baseY: dummy.y, dummy });
    for (const npc of map.npcs) visible.push({ baseY: npc.y, npc });
    // While jumping, draw the player above low obstacles.
    const depth = o => o.low && pz > 0 ? o.baseY - 24 : o.baseY;
    visible.sort((a, b) => depth(a) - depth(b));
    if (sweeper) sweeper.draw(g);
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
      if (o.npc) {
        const n = o.npc;
        if (n.object) g.drawImage(n.image, n.x - 8, n.y - 21, 16, 24);
        else { Aether.art.oval(g, '#0004', n.x, n.y - 0.5, 8, 2.5); g.drawImage(n.image, n.x - 12, n.y - 29, 24, 30); }
        continue;
      }
      if (o.other) { const q = o.other; q.draw(g, snap(q.x), snap(q.y), q.z); continue; }
      if (o.isPlayer) { player.draw(g, snap(px), snap(py), pz); continue; }
      // Fade trees and houses that hide the player.
      const hides = o.baseY > py && px > o.x && px < o.x + o.w && py - 10 > o.y && o.h > 24;
      g.globalAlpha = hides ? 0.55 : 1;
      g.drawImage(o.image, o.x, o.y, o.w, o.h);
      g.globalAlpha = 1;
    }

    combat.drawShots(g);

    if (map.def.dark) { // the mines: light only around you
      const light = g.createRadialGradient(px, py - 10, 40, px, py - 10, 150);
      light.addColorStop(0, '#0000'); light.addColorStop(1, '#07040ccc');
      g.fillStyle = light; g.fillRect(camX, camY, view.width, view.height);
    }

    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, labels.width, labels.height);
    lg.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
    for (const npc of map.npcs) {
      if (Math.hypot(npc.x - px, npc.y - py) > 170) continue;
      const mark = journal.marker(npc.id);
      text(npc.name, npc.x, npc.y - (npc.object ? 27 : 34), '#bfe8ff', 11, true);
      if (mark) text(mark, npc.x, npc.y - (npc.object ? 37 : 45), '#ffe14d', 20);
    }
    for (const o of net.others.values()) if (o.ready) { text(o.name, o.x, o.y - 33 - o.z, '#fff', 11, true); bubble(o.id, o.x, o.y - o.z); }
    if (character) { text(character.name, px, py - 33 - pz, '#9df59d', 11, true); bubble(net.id, px, py - pz); }
    if (combat.dummies.length) text('Training dummies', 25.4 * C.TILE, 17.2 * C.TILE, '#fff', 11, true);
    let boss = null;
    for (const m of monsters.list) {
      if (m.state === 'dead') continue;
      const distance = Math.hypot(m.x - px, m.y - py);
      if (m.t.boss && distance < 230) boss = m;
      if (distance > 130) continue;
      const top = m.y - (m.t.boss ? 82 : m.type === 'spirit' ? 56 : m.type === 'thorn' ? 46 : 34);
      text(m.t.name + ' · Lv ' + m.t.level, m.x, top, m.t.elite || m.t.unique ? '#ffd34d' : '#fff', 10, true);
      if (m.hp < m.maxHp && !m.t.boss) {
        const sx = (m.x - camX) * view.cssScale, sy = (top - camY) * view.cssScale + 11;
        lg.fillStyle = '#000b'; lg.fillRect(sx - 23, sy, 46, 6);
        lg.fillStyle = '#e4483c'; lg.fillRect(sx - 22, sy + 1, 44 * m.hp / m.maxHp, 4);
      }
    }
    if (boss) {
      const w = Math.min(360, innerWidth * 0.5), x = (innerWidth - w) / 2, y = innerWidth > innerHeight ? 22 : 190;
      lg.fillStyle = '#000c'; lg.fillRect(x - 3, y - 3, w + 6, 16);
      lg.fillStyle = boss.hp < boss.maxHp / 2 ? '#c23cff' : '#d93a48'; lg.fillRect(x, y, w * boss.hp / boss.maxHp, 10);
      lg.font = 'bold 12px system-ui'; lg.textAlign = 'center'; lg.fillStyle = '#fff'; lg.strokeStyle = '#000'; lg.lineWidth = 3;
      const name = boss.t.name + (boss.hp < boss.maxHp / 2 ? ' (enraged)' : '');
      lg.strokeText(name, innerWidth / 2, y - 11); lg.fillText(name, innerWidth / 2, y - 11);
    }
    for (const n of combat.numbers) text(n.text, n.x, n.y, n.color || (n.critical ? '#ffd34d' : '#fff'), n.critical ? 16 : 14);
    if (Aether.menu.fingers) drawFingers();

    // Aim marker
    for (let r = 18; r <= 30; r += 6) {
      const x = snap(px + Math.cos(player.aim) * r), y = snap(py - 12 + Math.sin(player.aim) * r - pz);
      Aether.art.rect(g, '#221a24', x - 1, y - 1, 3, 3);
      Aether.art.rect(g, '#ffd36a', x, y);
    }

    if (Aether.menu.debug) {
      g.strokeStyle = '#f33'; g.lineWidth = 0.5;
      g.strokeRect(player.x - player.halfWidth, player.y - player.height, player.halfWidth * 2, player.height);
      for (let y = 0; y < map.solid.length; y++) for (let x = 0; x < map.solid[y].length; x++)
        if (map.solid[y][x]) g.strokeRect(x * C.TILE + 0.5, y * C.TILE + 0.5, C.TILE - 1, C.TILE - 1);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#fff'; g.font = '16px monospace';
      g.fillText(Math.round(fps) + ' fps', 8, canvas.height / 2);
    }
    controls.draw();
    hud.draw(player, net.others);
    dodgeButton.querySelector('em').style.height = (player.cooldownLeft / C.DODGE_COOLDOWN * 100) + '%';
  }

  function drawFingers() {
    const t = Aether.touch;
    lg.lineWidth = 3; lg.strokeStyle = '#ffd34d';
    for (const f of t.fingers) { lg.beginPath(); lg.arc(f.x, f.y, 40, 0, 6.29); lg.stroke(); }
    const app = (navigator.userAgent.match(/(wv|SamsungBrowser|Firefox|EdgA|OPR|Chrome|Safari)[^ ;)]*/g) || ['?']).slice(0, 2).join(' ');
    const lines = [`Fingers: ${t.fingers.length} · Most: ${t.most || 0} · Cancelled: ${t.cancelled || 0}`,
      `Last cancel: ${t.lastCancel || 'none'}`,
      `${window.self !== window.top ? 'Embedded in another page' : 'Own page'} · ${document.fullscreenElement ? 'fullscreen' : 'not fullscreen'} · ${app}`];
    lg.fillStyle = '#000d'; lg.fillRect(innerWidth / 2 - 160, innerHeight - 54, 320, 52);
    lg.fillStyle = '#fff'; lg.font = 'bold 11px system-ui'; lg.textAlign = 'center';
    lines.forEach((line, i) => lg.fillText(line, innerWidth / 2, innerHeight - 42 + i * 15));
  }

  let last = performance.now(), waiting = 0, slow = 0;
  function loop(now) {
    const frameTime = Math.min(0.1, (now - last) / 1000); // cap after switching tabs
    last = now;
    if (frameTime > 0) fps += (1 / frameTime - fps) * 0.05;
    if (input.menuQueued) { input.menuQueued = false; if (character) Aether.menu.toggle(); }
    const paused = !character || Aether.menu.open;
    if (!paused) {
      waiting += frameTime;
      while (waiting >= C.STEP) { update(C.STEP); waiting -= C.STEP; }
    } else if (character && net.active && net.others.size && net.isHost()) {
      monsters.update(frameTime, { x: -999, y: -999, alive: false }); // others are still playing
    }
    net.send();
    net.update(frameTime);
    if ((slow += frameTime) > 0.5) { // things that don't need to run every frame
      slow = 0;
      if (character) {
        document.getElementById('tracker').textContent = journal.tracker();
        social.updatePresence();
        Aether.chat.update();
      }
    }
    findNear();
    draw(paused ? 1 : waiting / C.STEP, frameTime);
    requestAnimationFrame(loop);
  }

  Aether.debug = { player, view }; // handy in the browser console
  input.init(canvas);
  combat.init();
  combat.reset();
  Aether.panel.init();
  Aether.chat.init();
  social.init();
  Aether.save.init();
  controls.init(canvas);
  hud.init();
  Aether.touch.init(canvas);
  Aether.menu.init(() => { player.x = player.previousX = map.spawn.x; player.y = player.previousY = map.spawn.y; camera.follow(player, view, map, 0, true); });
  Aether.pointers.bind(jumpButton, { down: () => { input.jumpQueued = true; }, move() {}, up() {} });
  Aether.pointers.bind(dodgeButton, { down: () => { input.dodgeQueued = true; }, move() {}, up() {} });
  Aether.pointers.bind(talkButton, { down() {}, move() {}, up: (e, ok) => ok && talk() });
  window.addEventListener('keydown', e => { if (e.code === 'KeyE' && !e.repeat && e.target.tagName !== 'INPUT') talk(); });
  document.getElementById('hint').textContent = isTouch
    ? 'Left thumb: move · Right thumb: aim' : 'WASD move · Click attack · Hold 1-3 skills · Space dodge · F jump · E talk';
  window.addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  resize();
  // A backdrop for the title screens, without touching any save.
  map = Aether.buildMap('linden');
  combat.load(map); monsters.map = map; hud.setMap(map);
  player.reset(map.spawn.x, map.spawn.y);
  camera.follow(player, view, map, 0, true);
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
    loadMap(Aether.progress.data.inn);
    const host = map.npcs.find(n => n.inn);
    if (host && map.id !== 'linden') player.reset(host.x, host.y + 18);
    net.join(Aether.screens.userId, { name: chosen.name, appearance: Aether.progress.look }, player);
    Aether.debug.map = map;
  });
  requestAnimationFrame(loop);
})();

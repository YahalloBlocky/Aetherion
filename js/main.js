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
  let map = null, sweeper = null, near = null, stride = 0;
  let character = null; // set after logging in; the game waits until then
  const player = new Aether.Player(0, 0, Aether.defaultAppearance);

  // The world is drawn at the screen's own resolution, so characters stay sharp.
  // view.art = screen pixels per game unit. Scenery keeps its pixel-art edges.
  // How close the camera sits to your character. Kept on this device.
  const MIN = 0.65, MAX = 2.4, limit = v => Math.max(MIN, Math.min(MAX, v));
  let zoomLevel = 1;
  try { zoomLevel = limit(+localStorage.getItem('aether.zoom') || 1); } catch {}
  let zoomGoal = zoomLevel; // the camera glides toward this
  const zoomBox = document.createElement('div');
  zoomBox.id = 'zoom';
  zoomBox.innerHTML = '<button type="button" data-step="1" aria-label="Zoom in">+</button><button type="button" data-step="-1" aria-label="Zoom out">−</button>';
  function zoomTo(value) {
    value = limit(value);
    if (Math.abs(value - zoomGoal) < 0.002) return;
    zoomGoal = value;
    try { localStorage.setItem('aether.zoom', value.toFixed(2)); } catch {}
  }
  // Called each frame before drawing, so the zoom flows instead of jumping.
  function stepZoom(dt) {
    if (zoomLevel === zoomGoal) return;
    const gap = Math.log(zoomGoal / zoomLevel);
    zoomLevel = Math.abs(gap) < 0.003 ? zoomGoal : zoomLevel * Math.exp(gap * (1 - Math.exp(-dt * 14)));
    resize();
  }
  const setZoom = step => zoomTo(zoomGoal * (step > 0 ? 1.25 : 1 / 1.25));
  Aether.zoomControl = { get: () => zoomGoal, set: zoomTo };
  function placeZoom() {
    const chat = document.getElementById('chat-btn');
    if (!chat) return;
    if (!zoomBox.isConnected) document.body.appendChild(zoomBox);
    const r = chat.getBoundingClientRect();
    zoomBox.hidden = !r.width; // shown with the chat button, beside it
    zoomBox.style.left = (r.right + 8) + 'px';
    zoomBox.style.top = r.top + 'px';
  }
  for (const b of zoomBox.children) Aether.pointers.bind(b, { down: () => setZoom(+b.dataset.step), move() {}, up() {} });
  addEventListener('wheel', e => {
    if (e.target.tagName !== 'CANVAS') return;
    e.preventDefault(); // a trackpad pinch must zoom the game, not the page
    zoomTo(zoomGoal * Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016)));
  }, { passive: false });
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === '=' || e.key === '+') setZoom(1); else if (e.key === '-') setZoom(-1);
  });
  setInterval(placeZoom, 700); // the map box appears and moves with the screen

  function resize() {
    const ratio = window.devicePixelRatio || 1, detail = Aether.art.DETAIL;
    // Painted maps are shown a little further out, so more of each picture is in view.
    const wide = map && map.painted;
    let zoom = Math.max(wide ? 1 : detail, Math.min(innerWidth, innerHeight) * ratio / (wide ? C.VIEW_SIZE * 1.4 : C.VIEW_SIZE));
    if (!wide && Math.abs(zoom / detail - Math.round(zoom / detail)) < 0.12) zoom = Math.round(zoom / detail) * detail;
    zoom *= zoomLevel;
    // Outdoors the view never goes past the picture's edge. Rooms keep the same zoom as
    // outdoors, with dark around them if the screen is bigger than the room.
    if (wide && !map.def.indoor) zoom = Math.max(zoom, innerWidth * ratio / map.pixelWidth, innerHeight * ratio / map.pixelHeight);
    const wideTo = Math.ceil(innerWidth * ratio), highTo = Math.ceil(innerHeight * ratio);
    if (canvas.width !== wideTo || canvas.height !== highTo) { canvas.width = wideTo; canvas.height = highTo; }
    view.width = canvas.width / zoom; view.height = canvas.height / zoom;
    view.cssScale = zoom / ratio;   // screen pixels per game unit
    view.art = zoom;
    g.imageSmoothingEnabled = zoomLevel !== zoomGoal;
    if (zoomLevel === zoomGoal) placeZoom();
    if (labels.width !== canvas.width || labels.height !== canvas.height) { labels.width = canvas.width; labels.height = canvas.height; }
    view.ratio = ratio;
    if (map) camera.follow(player, view, map, 0, true);
  }

  // Change to another map. from = the side you arrive on.
  function loadMap(id, from, spot) {
    map = Aether.buildMap(id);
    resize();
    combat.load(map); monsters.load(map); hud.setMap(map);
    if (from || spot) Aether.audio.play('door');
    sweeper = map.sweeperAt ? new Aether.Sweeper(...map.sweeperAt) : id === 'linden' ? new Aether.Sweeper(43 * C.TILE, 18.5 * C.TILE) : null;
    if (map.painted) map.onPicture = () => hud.setMap(map);
    if (Aether.preload) Aether.preload(map);
    const at = spot || (from ? map.entry(from) : map.spawn), hp = player.hp, stamina = player.stamina;
    player.reset(at.x, at.y);
    player.hp = hp; player.stamina = stamina;
    controls.released = [];
    camera.follow(player, view, map, 0, true);
    near = null; talkButton.hidden = true;
    if (map.def.dungeon) journal.toast(map.pull ? map.name + ': wake the two rune stones to open the last door.' : map.name);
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
  // Appear at the inn last rested in: inside it when it is a building, beside the innkeeper otherwise.
  // If that place no longer exists, the starting village is used.
  function wake() {
    loadMap(Aether.maps[Aether.progress.data.inn] ? Aether.progress.data.inn : 'linden');
    const host = map.npcs.find(n => n.inn);
    if (host && map.id !== 'linden' && !map.def.indoor) player.reset(host.x, host.y + 18);
    else player.reset(map.spawn.x, map.spawn.y);
    camera.follow(player, view, map, 0, true);
  }
  function revive() {
    wake();
    Aether.combat.mp = Aether.combat.MAX_MP;
    Aether.save.mark(true);
    death.hidden = true;
    camera.follow(player, view, map, 0, true);
  }

  function update(dt) {
    // Menus never pause the world. They only stop YOUR controls.
    const busy = Aether.menu.open;
    if (busy) { input.jumpQueued = input.dodgeQueued = false; if (controls.aim || controls.released.length) controls.clear(); controls.blockHeld = false; }
    const move = player.alive && !busy ? input.moveVector() : { x: 0, y: 0 };
    if (!player.alive) {
      input.jumpQueued = input.dodgeQueued = false; controls.clear();
      if (Aether.menu.open) Aether.menu.toggle(false); // show the death screen
      if ((combat.deadFor -= dt) <= 0) { revive(); return; }
    }
    death.hidden = player.alive;
    if (!player.alive) document.getElementById('death-count').textContent =
      'Waking in ' + Aether.maps[Aether.progress.data.inn].name + ' in ' + Math.ceil(combat.deadFor);
    // A dodge pressed just before it is ready happens as soon as it is.
    if (input.dodgeQueued) input.dodgeQueued = !player.startDodge(move) && player.cooldownLeft > 0 && player.cooldownLeft < 0.18;
    if (input.jumpQueued) { player.startJump(); input.jumpQueued = false; }
    const held = controls.facing();
    if ((move.x || move.y) && !player.jumpTime && player.dodgeLeft <= 0) {
      if ((stride += dt) > 0.28) { stride = 0; const row = map.ground[Math.floor((player.y - 2) / C.TILE)]; if (row) Aether.audio.step(row[Math.floor(player.x / C.TILE)]); }
    } else stride = 0.2;
    player.update(dt, move, busy ? null : held === null ? aimAngle() : held, map);
    const exit = player.alive && map.exits.find(e => player.x > e.x && player.x < e.x + e.w && player.y > e.y && player.y < e.y + e.h &&
      (!e.door || move.y * e.door > 0.3)); // doors only open when you walk into them
    if (exit) {
      // Going indoors: appear by the inside door. Coming out: in front of the house.
      if (exit.door) return loadMap(exit.to, null, exit.at);
      return loadMap(exit.to, { N: 'S', S: 'N', E: 'W', W: 'E' }[exit.side], exit.at);
    }
    if (!busy) controls.update(player, mousePoint());
    monsters.update(dt, player);
    combat.update(dt, player);
    if (map.updateTraps) map.updateTraps(dt, player);
    if (sweeper) sweeper.update(dt, player);
    Aether.activities.update(dt, map, player, talkButton);
  }

  // Show a button when someone, or something to collect, is close.
  function findNear() {
    let found = null;
    if (character && player.alive && !Aether.menu.open) {
      found = map.npcs.find(n => Math.hypot(n.x - player.x, n.y - player.y) < 28) ||
        map.nodes.find(n => Math.hypot(n.x - player.x, n.y - player.y) < 24 && Aether.gathering.ready(n)) ||
        (Aether.activities.fishing || Aether.activities.canFish(map, player) ? Aether.activities.FISH : null);
    }
    if (found === near && talkButton.hidden === !found) return;
    near = found || null;
    talkButton.dataset.fish = near && near.fish ? '1' : '';
    talkButton.hidden = !near;
    if (near) talkButton.textContent = (near.fish ? 'Fish' : near.kind ? Aether.gathering.KINDS[near.kind].verb : (near.rune !== undefined ? 'Touch ' : near.object ? 'Read ' : 'Talk to ') + near.name) +
      (isTouch ? '' : ' (' + Aether.keys.label('talk') + ')');
  }
  const talk = () => {
    if (!near || Aether.menu.open) return;
    if (near.fish) return Aether.activities.fish();
    if (near.kind) return Aether.gathering.collect(near);
    if (near.rune === undefined) return Aether.dialogue.open(near);
    const answer = map.pull(near);
    journal.toast(answer);
    Aether.audio.play(answer.includes('grinds') ? 'gate' : 'click');
    if (!map.solved && answer.includes('grinds open')) { map.solved = true; journal.event('solve', map.id); }
  };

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
    text(b.text.length > 40 ? b.text.slice(0, 39) + '…' : b.text, x, y - 56, '#fff7d6', 11, true);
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
    g.fillStyle = map.def.indoor ? '#120c10' : '#16241c';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(d, 0, 0, d, -camX * d, -camY * d);
    g.imageSmoothingEnabled = !!map.painted;
    g.drawImage(map.picture, 0, 0, map.pixelWidth, map.pixelHeight);
    g.imageSmoothingEnabled = false;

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
    const shake = combat.shake > 0 && Aether.settings.data.shake ? combat.shake * 14 : 0;
    if (shake) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    combat.drawGround(g);
    if (map.drawTraps) map.drawTraps(g);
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
        if (n.rune !== undefined) continue;
        if (n.painted) continue; // drawn in the room picture
        if (n.object) g.drawImage(n.image, n.x - 8, n.y - 21, 16, 24);
        else {
          Aether.art.oval(g, '#0004', n.x, n.y - 0.5, 9, 3);
          if (n.art) { const b = 1 + Math.sin(performance.now() / 450 + n.id.length) * 0.014; g.drawImage(n.image, n.x - n.art[0] / 2, n.y - n.art[1] * b, n.art[0], n.art[1] * b); continue; }
          if (Aether.heroArt.of(n.sheet.look) === 'village') {
            const turn = { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 };
            Aether.heroArt.live(g, n.sheet, n.x, n.y, { aim: turn[n.walking || n.facing === 'up' ? n.facing : 'down'], moving: !!n.walking, phase: (n.stride || 0) * Math.PI / 15, t: performance.now() / 1000, seed: (n.id.length * 7 + n.id.charCodeAt(0)) % 17, work: Aether.folk.work(n, player) }, n.memory || (n.memory = {}));
            continue;
          }
          Aether.motion.person(g, Aether.sprites.get(n.sheet, n.walking || n.facing === 'up' ? n.facing : 'down', n.walking ? 'walk' : 'idle', n.walking ? Math.floor(n.stride / 6) % 4 : Math.floor(performance.now() / 420 + n.id.length) % 4), n.x, n.y, n.walking, n.stride || 0, n.id.length);
        }
        continue;
      }
      if (o.other) { const q = o.other; q.draw(g, snap(q.x), snap(q.y), q.z); continue; }
      if (o.isPlayer) { player.draw(g, snap(px), snap(py), pz); combat.drawAuras(g, snap(px), snap(py) - pz); continue; }
      // Fade trees and houses that hide the player.
      const hides = o.baseY > py && px > o.x && px < o.x + o.w && py - 10 > o.y && o.h > 24;
      g.globalAlpha = hides ? 0.55 : 1;
      let image = o.image;
      const full = !o.node || Aether.gathering.ready(o.node);
      if (!full) { if (o.node.kind === 'chest') image = Aether.tiles.prop('chestopen').image; else g.globalAlpha = 0.5; }
      g.drawImage(image, o.x, o.y, o.w, o.h);
      g.globalAlpha = 1;
      if (o.node && full && character) { // a twinkle says "you can collect this"
        const t = (performance.now() / 900 + o.x * 0.13) % 1, size = Math.sin(t * Math.PI) * 3;
        const sx = o.node.x + 4, sy = o.y + 4;
        g.fillStyle = '#fff6c0'; g.fillRect(sx - size, sy - 0.4, size * 2, 0.8); g.fillRect(sx - 0.4, sy - size, 0.8, size * 2);
      }
    }

    combat.drawShots(g);
    monsters.drawBolts(g);
    if (!map.def.indoor && !map.def.dungeon) Aether.sky.draw(g, map, camX, camY, view, px, py);

    if (map.def.dark) { // the mines: light only around you
      const light = g.createRadialGradient(px, py - 10, 40, px, py - 10, 150);
      light.addColorStop(0, '#0000'); light.addColorStop(1, '#07040ccc');
      g.fillStyle = light; g.fillRect(camX, camY, view.width, view.height);
    }

    lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, labels.width, labels.height);
    lg.setTransform(view.ratio, 0, 0, view.ratio, 0, 0);
    for (const npc of map.npcs) {
      if (npc.rune !== undefined || Math.hypot(npc.x - px, npc.y - py) > 170) continue;
      const mark = journal.marker(npc.id);
      text(npc.name, npc.x, npc.y - (npc.object ? 27 : 44), '#bfe8ff', 11, true);
      if (mark) text(mark, npc.x, npc.y - (npc.object ? 37 : 55), '#ffe14d', 20);
      else if (npc.say) text(npc.say, npc.x, npc.y - 56, '#ffffff', 10, true);
    }
    for (const d of map.def.doors || []) { // name over each door, plus "!" if someone inside has news
      if (Math.hypot(d.x - px, d.y - py) > 110) continue;
      const mark = journal.marker(d.keeper);
      text(Aether.maps[d.id].short, d.x, d.y - 62, '#ffe9a8', 11, true);
      if (mark) text(mark, d.x, d.y - 74, '#ffe14d', 20);
    }
    for (const o of net.others.values()) if (o.ready) { text(o.name, o.x, o.y - 44 - o.z, Aether.pvp.here() && !Aether.pvp.friend(o.id) ? '#ff9a8a' : '#fff', 11, true); bubble(o.id, o.x, o.y - o.z); }
    if (character) { text(character.name, px, py - 44 - pz, '#9df59d', 11, true); bubble(net.id, px, py - pz); }
    if (combat.dummies.length) text('Training dummies', combat.dummies.reduce((sum, d) => sum + d.x, 0) / combat.dummies.length, Math.min(...combat.dummies.map(d => d.y)) - 34, '#fff', 11, true);
    let boss = null;
    for (const m of monsters.list) {
      if (m.state === 'dead') continue;
      const distance = Math.hypot(m.x - px, m.y - py);
      if (m.t.boss && distance < 230) boss = m;
      if (distance > 130) continue;
      const top = m.y - (m.t.body ? (m.t.boss ? 40 * m.t.size : 40) : m.t.boss ? 82 : m.type === 'spirit' ? 56 : m.type === 'thorn' ? 46 : 34);
      text(m.t.name + ' · Lv ' + m.t.level, m.x, top, m.t.elite || m.t.unique ? '#ffd34d' : '#fff', 10, true);
      if (m.hp < m.maxHp && !m.t.boss) {
        const sx = (m.x - camX) * view.cssScale, sy = (top - camY) * view.cssScale + 11;
        lg.fillStyle = '#000b'; lg.fillRect(sx - 23, sy, 46, 6);
        lg.fillStyle = '#e4483c'; lg.fillRect(sx - 22, sy + 1, 44 * m.hp / m.maxHp, 4);
      }
    }
    // the quest box makes room for the boss's health bar
    document.body.classList.toggle('boss-fight', !!boss);
    if (boss) {
      // on a phone held sideways the bar fits between the portrait and the minimap
      const w = Math.min(360, innerWidth - (innerWidth > innerHeight ? 420 : 40)), x = (innerWidth - w) / 2, y = innerWidth > innerHeight ? 22 : 190;
      lg.fillStyle = '#000c'; lg.fillRect(x - 3, y - 3, w + 6, 16);
      lg.fillStyle = boss.hp < boss.maxHp / 2 ? '#c23cff' : '#d93a48'; lg.fillRect(x, y, w * boss.hp / boss.maxHp, 10);
      lg.font = 'bold 12px system-ui'; lg.textAlign = 'center'; lg.fillStyle = '#fff'; lg.strokeStyle = '#000'; lg.lineWidth = 3;
      const name = boss.t.name + (boss.hp < boss.maxHp / 2 ? ' (enraged)' : '');
      lg.strokeText(name, innerWidth / 2, y - 11); lg.fillText(name, innerWidth / 2, y - 11);
    }
    if (Aether.settings.data.numbers) for (const n of combat.numbers) text(n.text, n.x, n.y, n.color || (n.critical ? '#ffd34d' : '#fff'), n.critical ? 16 : 14);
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
    stepZoom(frameTime);
    if (input.menuQueued) { input.menuQueued = false; if (character) Aether.menu.toggle(); }
    const paused = !character;
    if (!paused) {
      waiting += frameTime;
      while (waiting >= C.STEP) {
        if (combat.freeze > 0) combat.freeze -= C.STEP; else update(C.STEP); // hit-stop: a tiny freeze on big hits
        waiting -= C.STEP;
      }
    }
    net.send();
    net.update(frameTime);
    if ((slow += frameTime) > 0.5) { // things that don't need to run every frame
      slow = 0;
      document.getElementById('clock').textContent = Aether.sky.phase() + (Aether.pvp.here() ? ' · PvP' : '');
      Aether.audio.update(character ? map : null, player);
      if (character) {
        document.getElementById('tracker').textContent = journal.tracker();
        social.updatePresence();
        Aether.chat.update();
      }
    }
    findNear();
    if (character && map.id === 'sanctuary' && !paused && journal.state('sanctuary') === 'active' && Aether.monsters.list.some(m => m.t.boss && Math.hypot(m.x - player.x, m.y - player.y) < 200)) Aether.scenes.once('sanctuary');
    draw(paused ? 1 : waiting / C.STEP, frameTime);
    requestAnimationFrame(loop);
  }

  Aether.debug = { player, view, go: id => loadMap(id) }; // handy in the browser console
  input.init(canvas);
  Aether.title.draw();
  for (const b of document.querySelectorAll('[data-open]'))
    b.insertAdjacentHTML('afterbegin', `<img src="${Aether.icons.menu(b.dataset.open)}" alt="">`);
  document.getElementById('save-btn').insertAdjacentHTML('afterbegin', `<img src="${Aether.icons.menu('save')}" alt="">`);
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
  const tapOpens = (id, tab) => Aether.pointers.bind(document.getElementById(id), { down() {}, move() {}, up: (e, ok) => ok && character && Aether.menu.show(tab) });
  tapOpens('map-box', 'map'); tapOpens('tracker', 'quests');
  Aether.settings.init();
  Aether.fullscreen.init();
  Aether.audio.init();
  Aether.extras.init();
  Aether.pointers.bind(talkButton, { down() {}, move() {}, up: (e, ok) => ok && talk() });
  Aether.pointers.bind(document.getElementById('potion-btn'), { down: () => character && Aether.progress.quickPotion(), move() {}, up() {} });
  window.addEventListener('keydown', e => { if (Aether.keys.is('potion', e.code) && !e.repeat && e.target.tagName !== 'INPUT' && document.body.classList.contains('playing')) Aether.progress.quickPotion(); });
  window.addEventListener('keydown', e => { if (Aether.keys.is('talk', e.code) && !e.repeat && e.target.tagName !== 'INPUT') talk(); });
  if (isTouch) document.getElementById('hint').textContent = 'Left thumb: move · Right thumb: aim';
  Aether.keys.refresh();
  window.addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  resize();
  // A backdrop for the title screens, without touching any save.
  map = Aether.buildMap('linden');
  combat.load(map); monsters.map = map; hud.setMap(map);
  if (Aether.preload) Aether.preload(map);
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
      document.getElementById('net-status').textContent = status + (status === 'Connected' ? (count ? ' · ' + count + (count === 1 ? ' other here' : ' others here') : ' · no one else here') : '');
    };
    wake(); // at the inn last rested in
    Aether.scenes.once(Aether.journal.state('arrival') === 'none' ? 'intro' : '-');
    net.join(Aether.screens.userId, { name: chosen.name, appearance: Aether.progress.look }, player);
    Aether.debug.map = map;
  });
  requestAnimationFrame(loop);
})();

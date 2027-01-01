// What makes each villager look like nobody else: hat, hair, face and clothes,
// drawn on top of the hero puppet. Measurements are picture pixels from each part's joint.
(function () {
  const INK = '#17121f';
  const HATS = ['none', 'cap', 'wide', 'hood', 'kerchief', 'straw', 'tall', 'circlet', 'helm'];
  const LOCKS = ['none', 'long', 'ponytail', 'bun', 'braids'];
  const FACES = ['none', 'beard', 'none', 'longbeard', 'none', 'moustache', 'glasses'];
  const WOMEN = /^(maren|tilda|hana|sela|mira|ulla|nerissa|coral)\b/;
  const BODIES = ['none', 'apron', 'robe', 'cloak', 'belt'];
  const HAIR = ['#3c3a4c', '#6b4030', '#9a5a3a', '#e8c15a', '#c0343c', '#3b64c4', '#2f9a62', '#d8dbe6', '#d0703a', '#7a4a8c', '#8b8f9c'];
  const CLOTH = ['#c8454a', '#3f6fd0', '#4a9a66', '#8058b8', '#d8a038', '#2f9c95', '#e8e4da', '#5a5668', '#b0603a', '#c85c8a', '#6e8438', '#38507c', '#8c2f3c'];
  const SKIN = ['#ffd9c0', '#e8ad82', '#c98a5e', '#9d6644', '#6e4533'];
  const PANTS = ['#8a6440', '#c09560', '#5c7a48', '#44609c', '#a83c40', '#e4e0d6', '#4a4658'];
  const SHAPES = HATS.length * LOCKS.length * FACES.length * BODIES.length;
  const pick = (list, n) => list[n % list.length];

  // Give villager number n their own shapes and colors. Roles keep their uniform.
  function look(n, role) {
    let code = (n * 607 + 41) % SHAPES; // 607 shares no factor with SHAPES, so none repeat
    const take = list => { const v = list[code % list.length]; code = Math.floor(code / list.length); return v; };
    const kit = { hat: take(HATS), locks: take(LOCKS), face: take(FACES), body: take(BODIES) };
    const who = (role || '').toLowerCase();
    if (/guard|captain|watch|warden|sentinel/.test(who)) Object.assign(kit, { hat: 'helm', body: 'cloak' });
    else if (/smith|forge|cook|tavern|inn|baker/.test(who)) kit.body = 'apron';
    else if (/priest|elder|sage|scholar|librar|chancellor/.test(who)) kit.body = 'robe';
    if (/elder/.test(who)) Object.assign(kit, { hat: 'none', face: 'longbeard' });
    if (WOMEN.test(who)) { // these villagers were written as women
      if (kit.face !== 'glasses') kit.face = 'none';
      if (kit.locks === 'none') kit.locks = pick(LOCKS.slice(1), n);
    }
    const wear = /guard|captain|watch|warden|sentinel/.test(who) ? ['armor'] : /smith|forge/.test(who) ? ['vest', 'leather'] :
      /priest|temple|healer/.test(who) ? ['shrine', 'robe'] : /elder|sage|scholar|librar|mage/.test(who) ? ['robe', 'kimono'] :
      /chancellor|noble|king|queen|bank|auction/.test(who) ? ['noble', 'coat'] : WOMEN.test(who) ? ['dress', 'tunic', 'kimono', 'hoodie', 'leather'] :
      ['tunic', 'coat', 'leather', 'hoodie', 'kimono', 'vest'];
    const style = wear[(n * 7 + 3) % wear.length];
    const hairStyle = pick(['short', 'bob', 'long', 'ponytail', 'bun', 'braids', 'curly', 'spiky', 'bald'], n * 4 + (WOMEN.test(who) ? 2 : 0));
    kit.locks = 'none';
    kit.color = pick(CLOTH, n * 5 + 3); kit.trim = pick(CLOTH, n * 3 + 8); kit.hairColor = pick(HAIR, n * 4 + 1);
    return { kit, hairStyle: WOMEN.test(who) && /bald|spiky/.test(hairStyle) ? 'long' : hairStyle,
      faceShape: pick(['round', 'oval', 'square', 'pointed', 'broad', 'classic'], n * 5 + 1), cls: 'warrior', style, hair: kit.hairColor, outfit: pick(CLOTH, n * 2), skin: pick(SKIN, n * 3), pants: pick(PANTS, n), scarf: pick(CLOTH, n * 7 + 5),
      eyes: pick(['#3f7fe0', '#e0a020', '#24a55c', '#8a48c8', '#a07038'], n), height: pick(['average', 'short', 'tall'], n), build: pick(['athletic', 'athletic', 'slim', 'muscular'], n + 1),
      head: 'none', extra: 'none', mark: pick(['none', 'none', 'scar', 'none', 'mole', 'bandage'], n) };
  }

  const shape = (g, color, pts) => {
    g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
    g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); g.fillStyle = color; g.fill();
  };
  const box = (g, color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };

  // Drawn before the part, so it shows from behind it.
  function behind(g, view, part, k) {
    if (view !== 'front') return;
    const h = k.hairColor;
    if (part === 'head') {
      if (k.locks === 'long') shape(g, h, [[-27, -36], [31, -36], [35, 14], [20, 8], [6, 16], [-8, 8], [-30, 13]]);
      if (k.locks === 'ponytail') shape(g, h, [[20, -38], [42, -28], [46, 0], [36, 14], [30, -6]]);
      if (k.locks === 'bun') shape(g, h, [[-9, -62], [-3, -72], [11, -72], [17, -62], [10, -54], [-3, -54]]);
      if (k.hat === 'hood') shape(g, k.color, [[-34, -8], [-36, -40], [-18, -63], [14, -66], [38, -44], [38, -6], [18, 6], [-16, 6]]);
    }
    if (part === 'torso' && k.body === 'cloak') shape(g, k.trim, [[-19, -27], [21, -27], [31, 11], [-29, 11]]);
  }

  // Drawn after the part, on top of it.
  function over(g, view, part, k) {
    const front = view === 'front', h = k.hairColor;
    if (part === 'torso') {
      if (k.body === 'apron' && front) { shape(g, '#e6dcc4', [[-11, -19], [11, -19], [15, 8], [-15, 8]]); box(g, k.trim, -13, -6, 26, 4); box(g, '#b9a888', -6, 0, 12, 5); }
      if (k.body === 'robe') { shape(g, k.color, [[-15, -23], [15, -23], [23, 12], [-23, 12]]); box(g, k.trim, -3, -22, 6, 34); box(g, k.trim, -22, 7, 44, 4); }
      if (k.body === 'belt') { box(g, INK, -17, -5, 34, 8); box(g, '#8a5a30', -15, -3, 30, 4); box(g, '#f0c53a', -4, -4, 8, 6); shape(g, '#8a5a30', [[9, 0], [21, 0], [21, 10], [9, 10]]); }
      if (k.body === 'cloak') { if (front) { box(g, k.trim, -17, -28, 34, 6); box(g, '#f0c53a', -3, -28, 6, 6); } else shape(g, k.trim, [[-19, -28], [19, -28], [29, 11], [-27, 11]]); }
      return;
    }
    if (part !== 'head') return;
    if (!front) { // seen from behind: long hair and braids hang over the back
      if (k.locks === 'long') shape(g, h, [[-27, -32], [25, -32], [29, 12], [12, 8], [0, 16], [-14, 8], [-29, 12]]);
      if (k.locks === 'ponytail') shape(g, h, [[-7, -34], [7, -34], [11, 2], [0, 18], [-9, 2]]);
      if (k.locks === 'bun') shape(g, h, [[-9, -56], [-3, -66], [9, -66], [15, -56], [9, -46], [-3, -46]]);
    } else {
      if (k.face === 'beard') shape(g, h, [[-17, -7], [-8, -2], [-1, -5], [7, -2], [15, -7], [11, 6], [-1, 12], [-13, 6]]);
      if (k.face === 'longbeard') shape(g, h, [[-17, -8], [-1, -3], [15, -8], [12, 8], [3, 22], [-1, 17], [-6, 24], [-15, 7]]);
      if (k.face === 'moustache' || k.face === 'longbeard') shape(g, h, [[-12, -5], [-2, -8], [8, -5], [13, 0], [2, -3], [-6, -3], [-16, 1]]);
      if (k.face === 'glasses') { g.lineWidth = 2.5; g.strokeStyle = '#f0c53a'; g.strokeRect(-17, -19, 12, 11); g.strokeRect(1, -19, 12, 11); box(g, '#f0c53a', -5, -15, 6, 2); }
    }
    if (k.locks === 'braids') for (const x of front ? [-27, 27] : [-18, 16])
      for (let i = 0; i < 4; i++) shape(g, h, [[x - 4, -20 + i * 9], [x + 5, -17 + i * 9], [x + 1, -9 + i * 9], [x - 6, -13 + i * 9]]);
    const c = k.color;
    if (k.hat === 'cap') { shape(g, c, [[-27, -37], [-23, -54], [-6, -63], [15, -61], [28, -48], [29, -37]]); shape(g, k.trim, front ? [[-33, -37], [12, -40], [10, -33], [-32, -30]] : [[-24, -40], [26, -40], [24, -34], [-22, -34]]); }
    if (k.hat === 'wide') { shape(g, c, [[-19, -40], [-12, -62], [14, -62], [22, -40]]); shape(g, c, [[-42, -37], [-20, -45], [22, -45], [45, -37], [20, -31], [-18, -31]]); box(g, k.trim, -17, -47, 37, 5); shape(g, '#fff', [[14, -46], [30, -70], [33, -58], [20, -45]]); }
    if (k.hat === 'straw') { shape(g, '#e3bd5c', [[-17, -40], [-10, -58], [13, -58], [20, -40]]); shape(g, '#e3bd5c', [[-40, -34], [-16, -46], [19, -46], [42, -34], [18, -30], [-16, -30]]); box(g, c, -15, -46, 33, 5); box(g, '#c2983e', -28, -36, 10, 2); box(g, '#c2983e', 20, -36, 10, 2); }
    if (k.hat === 'tall') { shape(g, c, [[-17, -44], [-22, -78], [2, -72], [25, -78], [20, -44]]); box(g, k.trim, -18, -51, 39, 7); shape(g, c, [[-30, -42], [32, -42], [28, -35], [-26, -35]]); }
    if (k.hat === 'kerchief') { shape(g, c, [[-30, -28], [-24, -52], [-4, -62], [20, -56], [31, -30], [14, -42], [-10, -43]]); shape(g, c, front ? [[27, -34], [42, -26], [38, -16], [28, -26]] : [[-6, -34], [8, -34], [14, -14], [1, -22], [-10, -14]]); box(g, '#fff9', -10, -53, 5, 4); box(g, '#fff9', 8, -50, 5, 4); }
    if (k.hat === 'circlet') { box(g, INK, -27, -36, 55, 8); box(g, '#f0c53a', -25, -34, 51, 4); if (front) shape(g, k.trim, [[-1, -41], [5, -33], [-1, -27], [-7, -33]]); }
    if (k.hat === 'hood') { shape(g, k.color, [[-31, -26], [-31, -44], [-14, -61], [13, -63], [33, -46], [33, -24], [21, -39], [1, -46], [-19, -39]]); }
    if (k.hat === 'helm') { shape(g, '#aab6c8', [[-30, -24], [-28, -48], [-12, -63], [12, -63], [29, -48], [31, -24], [19, -33], [-19, -33]]); box(g, '#e9eef6', -20, -52, 9, 8); box(g, '#f0c53a', -26, -37, 53, 5); shape(g, c, [[-3, -63], [1, -77], [20, -72], [8, -62]]); }
  }

  // What each class wears, over the player's own hair and colors.
  const CLASS = {
    archer: { body: 'cloak', trim: '#2f7a46' }, mage: { body: 'robe', color: '#3b54a8', trim: '#f0c53a' },
    assassin: { body: 'cloak', trim: '#4a3468' }, cleric: { body: 'robe', color: '#e8e4da', trim: '#d8a038', hat: 'circlet' },
    lancer: { body: 'belt', hat: 'kerchief', color: '#2f9c95' }, guardian: { body: 'cloak', trim: '#38507c', hat: 'circlet' },
    fighter: { body: 'belt', hat: 'kerchief', color: '#d96a24' }
  };
  const classKit = cls => CLASS[cls] ? { hat: 'none', locks: 'none', face: 'none', color: '#3f6fd0', trim: '#c8454a', hairColor: '#332c48', ...CLASS[cls] } : null;

  // A player's own picks of hat, clothing and face, over what their class wears.
  function kitFor(look) {
    if (look.kit) return look.kit;
    const base = null, pickIn = (list, v) => list.includes(v) ? v : null;
    const hat = pickIn(HATS.slice(1), look.head), body = pickIn(BODIES.slice(1), look.extra);
    const face = pickIn(['beard', 'longbeard', 'moustache'], look.mark) || (look.extra === 'glasses' ? 'glasses' : null);
    if (!hat && !body && !face) return null;
    const own = (v, d) => v && v[0] === '#' ? v : d;
    const kit = { hat: 'none', locks: 'none', face: 'none', body: 'none', color: '#3f6fd0', trim: '#c8454a', hairColor: own(look.hair, '#332c48'), ...base };
    if (hat) kit.hat = hat;
    if (body) kit.body = body;
    if (face) kit.face = face;
    if (hat || body) kit.color = own(look.outfit, kit.color);
    return kit;
  }

  // What someone is doing right now, going by their job. They wave when you come close.
  function work(n, player) {
    const who = (n.id + ' ' + (n.title || '') + ' ' + (n.role || '')).toLowerCase(), near = Math.hypot(n.x - player.x, n.y - player.y);
    const offset = (n.id.length * 7 + n.id.charCodeAt(0)) % 17, turn = (performance.now() / 1000 + offset) % 12;
    if (near < 70 && near > 34) return turn % 4 < 1.6 ? 'wave' : null;
    if (near <= 34) return 'chat';
    if (/smith|forge/.test(who)) return 'hammer';
    if (/guard|captain|watch|warden|sentinel|hunter|scout/.test(who)) return 'lookout';
    if (/child|kid|apprentice/.test(who)) return turn < 5 ? 'hop' : null;
    if (/farm|keeper|inn|cook|baker|gardener/.test(who)) return turn < 6 ? 'sweep' : null;
    if (/merchant|trader|vendor|shop|bard/.test(who)) return turn < 5 ? 'chat' : null;
    return null;
  }

  Aether.folk = { look, behind, over, classKit, work, kitFor };
})();

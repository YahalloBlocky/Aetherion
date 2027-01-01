// How people are drawn: one moving puppet, with outfit, hair and colors chosen per person.
// Your choice in character creation recolors skin, hair and outfit using the
// matching layer pictures, so custom characters keep exactly the same art.
(function () {
  const S = Aether.sprites, RES = 4, HEIGHT = 36; // standing height in game units
  const RIG = 37 / 101; // game units per picture pixel of the puppet
  const CLASSES = ['warrior', 'archer', 'mage', 'assassin', 'cleric', 'lancer', 'guardian', 'fighter'];
  // Weapons already painted into each sheet's attack pictures.
  const NATIVE = { warrior: ['sword'], archer: ['bow'], mage: ['staff'], assassin: ['daggers'],
    cleric: ['mace', 'staff'], lancer: ['spear'], guardian: ['bulwark', 'sword'], fighter: ['gauntlets', 'fists'] };

  const tones = list => [{ label: 'As painted', value: 'original' }, ...list.map(([label, value]) => ({ label, value }))];
  const words = list => list.map(([value, label]) => ({ value, label }));
  const WIDTH = { slim: 0.91, muscular: 1.11 }, TALL = { short: 0.93, tall: 1.07 };
  Aether.lookOptions = {
    style: Object.entries(Aether.outfits.LIST).map(([value, o]) => ({ value, label: o.label })),
    skin: tones([['Fair', '#ffd9c0'], ['Warm', '#e8ad82'], ['Tan', '#c98a5e'], ['Brown', '#9d6644'], ['Deep', '#6e4533']]),
    hair: tones([['Jet black', '#3c3a4c'], ['Dark brown', '#6b4030'], ['Chestnut', '#9a5a3a'], ['Golden blonde', '#e8c15a'], ['Crimson', '#c0343c'], ['Royal blue', '#3b64c4'], ['Emerald', '#2f9a62'], ['Silver white', '#d8dbe6']]),
    eyes: tones([['Blue', '#3f7fe0'], ['Amber', '#e0a020'], ['Emerald', '#24a55c'], ['Ruby', '#d0303c'], ['Violet', '#8a48c8'], ['Hazel', '#a07038'], ['Silver', '#c4ccd8'], ['Obsidian', '#20182c']]),
    outfit: tones([['Red', '#c8454a'], ['Blue', '#3f6fd0'], ['Green', '#4a9a66'], ['Purple', '#8058b8'], ['Gold', '#d8a038'], ['Teal', '#2f9c95'], ['White', '#e8e4da'], ['Charcoal', '#5a5668']]),
    pants: tones([['Brown', '#8a6440'], ['Tan', '#c09560'], ['Green', '#5c7a48'], ['Blue', '#44609c'], ['Red', '#a83c40'], ['White', '#e4e0d6']]),
    boots: tones([['Leather', '#96603a'], ['Black', '#45414f'], ['Steel', '#aab6c8'], ['Red', '#b04044'], ['Green', '#56784c']]),
    hairStyle: words([['spiky', 'Spiky'], ['short', 'Short'], ['bob', 'Bob'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['braids', 'Braids'], ['curly', 'Curly'], ['mohawk', 'Mohawk'], ['twintails', 'Twin tails'], ['topknot', 'Top knot'], ['wavy', 'Wavy'], ['swept', 'Side swept'], ['afro', 'Afro'], ['bald', 'Bald']]),
    faceShape: words([['classic', 'Classic'], ['round', 'Round'], ['oval', 'Oval'], ['square', 'Square'], ['pointed', 'Pointed'], ['broad', 'Broad']]),
    build: words([['athletic', 'Athletic'], ['slim', 'Slim'], ['muscular', 'Muscular']]),
    height: words([['average', 'Average'], ['short', 'Short'], ['tall', 'Tall']]),
    head: words([['none', 'None'], ['bandana', 'Red bandana'], ['headband', 'Headband'], ['feather', 'Feather band'], ['cap', 'Cap'], ['wide', 'Plumed hat'], ['straw', 'Straw hat'], ['hood', 'Hood'], ['tall', 'Wizard hat'], ['circlet', 'Circlet'], ['kerchief', 'Kerchief'], ['helm', 'Helmet']]),
    extra: words([['none', 'None'], ['scarf', 'Explorer scarf'], ['cape', 'Cape'], ['patch', 'Eye patch'], ['earrings', 'Earrings'], ['glasses', 'Glasses'], ['cloak', 'Cloak'], ['robe', 'Robe'], ['apron', 'Apron'], ['belt', 'Belt and pouch']]),
    mark: words([['none', 'None'], ['scar', 'Eye scar'], ['bandage', 'Cheek bandage'], ['mole', 'Beauty mark'], ['paint', 'War paint'], ['moustache', 'Moustache'], ['beard', 'Beard'], ['longbeard', 'Long beard']])
  };
  Aether.defaultAppearance = Object.fromEntries(Object.entries(Aether.lookOptions).map(([k, c]) => [k, c[0].value]));

  // Characters made before this kept different choices. Carry their colors over.
  Aether.modernLook = function (look = {}) {
    if (look.style) return look;
    const near = (key, hex) => {
      if (!hex || hex[0] !== '#') return 'original';
      const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
      const from = rgb(hex), gap = c => rgb(c.value).reduce((n, v, i) => n + (v - from[i]) ** 2, 0);
      return Aether.lookOptions[key].slice(1).reduce((a, b) => gap(b) < gap(a) ? b : a).value;
    };
    const custom = look.art === 'custom';
    return { ...look, style: 'class', skin: custom ? near('skin', look.skin) : 'original',
      hair: custom ? near('hair', look.hair) : 'original', outfit: custom ? near('outfit', look.shirt) : 'original' };
  };

  const A = Aether.heroArt = {
    images: {}, waiting: [], composed: new Map(), HEIGHT, RES,
    load() {
      HeroRig.load('img/rig/');
      HeroRig.whenReady(() => { this.composed.clear(); this.waiting.forEach(fn => fn()); });
    },
    ready(name) { const i = this.images[name]; return !!(i && i.complete && i.naturalWidth); },
    // Everyone is the same moving puppet; outfit, hair and colors are what differ.
    of(look) { return look && HeroRig.ready() ? 'village' : null; },
    native(cls, type) { return (NATIVE[cls] || []).includes(type); },

    // Colored parts for one look, with face marks and hats drawn onto the head.
    puppet(look) {
      const colored = { ...look };
      return HeroRig.parts(colored, (g, view, name, info) => {
        if (name !== 'head' || view !== 'front') return;
        const [fx, fy] = HERO_RIG_DATA.parts.front.foot, [ox, oy] = info.o;
        Aether.heroFrames.village = { tall: HERO_RIG_DATA.tall, f: [[0, 0, info.r[2], info.r[3], fx - ox, fy - oy]] };
        Aether.heroFaces.village = [[18 - ox, 42 - oy, 35, 19, 0]];
        this.wear(g, { ...look, extra: look.extra === 'cape' || look.extra === 'scarf' ? 'none' : look.extra }, 'village', 0);
      });
    },
    // Draw the hero live, feet at (x, y) in game units.
    live(g, sheet, x, y, state, memory, held) {
      const look = sheet.look, smooth = g.imageSmoothingEnabled;
      g.save(); g.imageSmoothingEnabled = true;
      g.translate(x, y);
      g.scale(RIG * (WIDTH[look.build] || 1), RIG * (TALL[look.height] || 1));
      HeroRig.draw(g, this.puppet(look), memory, { ...state, kit: Aether.folk.kitFor(look), cape: look.extra === 'cape' ? '#a8323c' : null }, held && ((...a) => held(...a, RIG)));
      g.restore(); g.imageSmoothingEnabled = smooth;
    },
    // A still picture of the puppet, for menus and previews.
    still(sheet, dir, walking, i) {
      const key = 'rig' + dir + walking + (i % 8);
      let c = sheet.cache.get(key);
      if (c) return c;
      c = document.createElement('canvas'); c.width = S.W * RES; c.height = S.H * RES;
      c.ox = S.W / 2; c.oy = S.FOOT; c.uw = S.W; c.uh = S.H;
      const g = c.getContext('2d'); g.scale(RES, RES);
      this.live(g, sheet, c.ox, c.oy, { aim: { down: Math.PI / 2, up: -Math.PI / 2, left: Math.PI, right: 0 }[dir], moving: walking, phase: i * Math.PI / 2, t: i * 0.6 }, {}, this.holding(sheet.look.gw));
      sheet.cache.set(key, c);
      return c;
    },

    // The weapon resting in the hand, for menu pictures.
    holding(item) {
      const type = ((Aether.items || {})[item] || {}).weapon;
      if (!type || type === 'fists' || !Aether.heldArt) return null;
      return (g, x, y, angle, side, unit) => {
        const rest = { spear: -1.45, staff: -1.5, bow: 0, spellbook: 0, bulwark: 0, crossbow: 1.4, greatsword: -1.15, gauntlets: 1.57 }[type];
        g.save(); g.translate(x, y); g.scale(1 / unit, 1 / unit);
        Aether.heldArt.draw(g, type, 0, 0, rest === undefined ? (side < 0 ? 2.05 : 1.1) : rest, type === 'gauntlets' ? 0.8 : 1);
        g.restore();
      };
    },

    // One picture from the sheet with the chosen colors laid over it.
    paint(look, cls, index) {
      const picks = ['skin', 'hair', 'outfit', 'pants', 'boots', 'eyes'].filter(k => look[k] && look[k][0] === '#' && this.ready(cls + '_' + k));
      const key = cls + index + picks.map(k => k + look[k]).join('') + (look.tint || '') + (look.head || '') + (look.extra || '') + (look.mark || '');
      let c = this.composed.get(key);
      if (c) return c;
      const [x, y, w, h] = Aether.heroFrames[cls].f[index];
      c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d');
      if (look.tint && 'filter' in g) g.filter = `hue-rotate(${look.tint}deg)`;
      g.drawImage(this.images[cls], x, y, w, h, 0, 0, w, h);
      g.filter = 'none';
      for (const k of picks) {
        const layer = this.images[cls + '_' + k], t = document.createElement('canvas');
        t.width = w; t.height = h;
        const tg = t.getContext('2d');
        tg.drawImage(layer, x, y, w, h, 0, 0, w, h);
        tg.globalCompositeOperation = 'multiply'; tg.fillStyle = look[k]; tg.fillRect(0, 0, w, h);
        tg.globalCompositeOperation = 'destination-in'; tg.drawImage(layer, x, y, w, h, 0, 0, w, h);
        g.drawImage(t, 0, 0);
      }
      this.wear(g, look, cls, index);
      if (this.composed.size > 1500) this.composed.clear();
      this.composed.set(key, c);
      return c;
    },

    // Accessories and face marks, placed on the face found in that picture.
    wear(g, look, cls, index) {
      const { tall, f } = Aether.heroFrames[cls], [, , w, , ax, ay] = f[index];
      const face = Aether.heroFaces && Aether.heroFaces[cls][index], u = tall / 36;
      const box = (x, y, bw, bh, color) => { g.fillStyle = color; g.fillRect(x, y, bw, bh); };
      const shape = (color, points) => {
        g.beginPath(); points.forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](x, y)); g.closePath();
        g.fillStyle = color; g.fill(); g.strokeStyle = '#1a1224'; g.lineWidth = u * 0.7; g.stroke();
      };
      if (look.extra === 'cape') { // behind the body
        g.save(); g.globalCompositeOperation = 'destination-over';
        const top = ay - tall * 0.45, turn = face ? face[4] : 0, mid = ax - turn * u * 3, half = turn ? u * 5 : u * 8.5;
        shape('#a8323c', [[mid - half * 0.55, top], [mid + half * 0.55, top], [mid + half, ay - u * 4], [mid, ay - u * 2.5], [mid - half, ay - u * 4]]);
        g.restore();
      }
      if (!face) return;
      const [x, y, fw, fh, turn] = face, mid = x + fw / 2, front = turn === 0;
      const eyeY = y + fh * 0.5, near = front ? mid - fw * 0.2 : mid + turn * fw * 0.22;
      if (look.mark === 'scar') { g.strokeStyle = '#8e2f2f'; g.lineWidth = u * 0.7; g.beginPath(); g.moveTo(near - u * 1.3, eyeY - u * 2); g.lineTo(near + u * 0.8, eyeY + u * 2.2); g.stroke(); }
      if (look.mark === 'bandage') { const bx = front ? mid + fw * 0.14 : near - u; box(bx, eyeY + u * 1.6, u * 2.6, u * 1.3, '#f3e2bd'); box(bx + u * 0.9, eyeY + u * 1.6, u * 0.8, u * 1.3, '#c9a97a'); }
      if (look.mark === 'mole') box(front ? mid + fw * 0.2 : near, eyeY + u * 2, u * 0.9, u * 0.9, '#43261c');
      if (look.mark === 'paint') for (const side of front ? [-1, 1] : [turn]) { const px = front ? mid + side * fw * 0.22 - u : near - u; box(px, eyeY + u * 1.2, u * 2, u * 0.8, '#c3262e'); box(px, eyeY + u * 2.5, u * 2, u * 0.8, '#c3262e'); }
      if (look.extra === 'patch') { g.strokeStyle = '#17111f'; g.lineWidth = u * 0.7; g.beginPath(); g.moveTo(x - u, eyeY - u * 2.4); g.lineTo(x + fw + u, eyeY + u * 0.4); g.stroke(); g.fillStyle = '#17111f'; g.beginPath(); g.ellipse(near, eyeY, u * 1.7, u * 1.5, 0, 0, 6.29); g.fill(); }
      if (look.extra === 'earrings') for (const side of front ? [-1, 1] : [-turn]) { g.strokeStyle = '#ffd657'; g.lineWidth = u * 0.7; g.beginPath(); g.arc(mid + side * (fw * (front ? 0.55 : 0.35)), y + fh * 0.82, u * 0.9, 0, 6.29); g.stroke(); }
      if (look.extra === 'scarf') {
        const at = y + fh + u * 0.2, l = x - u * 0.6, r = x + fw + u * 0.6, tail = front ? -1 : -turn;
        shape('#c9a46a', [[l, at - u], [r, at - u], [r - u, at + u * 2], [l + u, at + u * 2]]);
        shape('#b08a52', [[mid + tail * u * 2, at + u], [mid + tail * u * 5, at + u * 6], [mid + tail * u * 2.5, at + u * 6.5], [mid + tail * u * 0.5, at + u * 1.5]]);
      }
      const brow = y - u * 1.1, l = x - u * 1.2, r = x + fw + u * 1.2, back = front ? 1 : -turn, end = back > 0 ? r : l;
      if (look.head === 'bandana') {
        shape('#c4333a', [[l, brow + u * 0.6], [l + u, brow - u * 3.4], [mid, brow - u * 5], [r - u, brow - u * 3.4], [r, brow + u * 0.6], [mid, brow - u * 0.6]]);
        shape('#a32831', [[end, brow - u], [end + back * u * 4, brow + u * 1.5], [end + back * u * 1.5, brow + u * 2.6]]);
      }
      if (look.head === 'headband' || look.head === 'feather') {
        const color = look.head === 'feather' ? '#8a5a30' : '#3f74d8';
        shape(color, [[l, brow - u * 1.4], [r, brow - u * 1.4], [r, brow + u * 0.4], [l, brow + u * 0.4]]);
        if (look.head === 'headband') shape(color, [[end, brow - u], [end + back * u * 3.5, brow + u * 1.2], [end + back * u * 1.2, brow + u * 2.2]]);
        else { shape('#f1ead8', [[end - back * u, brow - u], [end + back * u * 1.5, brow - u * 8], [end + back * u * 2.6, brow - u * 4.5]]); box(end + back * u * 1.2 - u * 0.5, brow - u * 8, u, u * 2, '#c4333a'); }
      }
    },

    // The canvas always holds the 40 x 52 box, grown where an effect sticks out;
    // ox and oy say where the feet are.
    frame(sheet, cls, anim, i, flip) {
      const set = Aether.heroFrames[cls], list = set.a[anim];
      const n = ((i % list.length) + list.length) % list.length;
      const key = 'art' + cls + anim + n + (flip ? 'f' : '') + (sheet.look.build || '') + (sheet.look.height || '');
      let c = sheet.cache.get(key);
      if (c) return c;
      const [, , w, h, ax, ay] = set.f[list[n]], k = HEIGHT / set.tall;
      const fx = flip ? w - ax : ax;
      const left = Math.max(S.W / 2, fx * k), right = Math.max(S.W / 2, (w - fx) * k);
      const up = Math.max(S.FOOT, ay * k), down = Math.max(S.H - S.FOOT, (h - ay) * k);
      c = document.createElement('canvas');
      c.width = Math.ceil((left + right) * RES); c.height = Math.ceil((up + down) * RES);
      c.ox = left; c.oy = up; c.uw = c.width / RES; c.uh = c.height / RES;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.translate(left * RES, up * RES);
      if (flip) g.scale(-1, 1);
      g.scale(WIDTH[sheet.look.build] || 1, TALL[sheet.look.height] || 1); // build and height, from the feet
      const painted = this.paint(sheet.look, cls, list[n]);
      if (anim !== 'stand') g.drawImage(painted, -ax * k * RES, -ay * k * RES, w * k * RES, h * k * RES);
      else // the sheets have no standing side view, so draw the feet in under the body
        for (const [from, to, squeeze] of [[0, 0.76, 1], [0.76, 0.84, 0.85], [0.84, 1, 0.66]]) {
          const top = Math.round(h * from), tall = Math.round(h * to) - top;
          g.drawImage(painted, 0, top, w, tall, -ax * k * squeeze * RES, (top - ay) * k * RES, w * k * squeeze * RES, tall * k * RES + 0.6);
        }
      sheet.cache.set(key, c);
      return c;
    },
    // The sheets have no diagonal drawings. Heading down-left or down-right shows the
    // side view; heading up-left or up-right shows the back view. Both are clean art.
    quarter(sheet, cls, up, walking, i, diagonal) {
      const dir = up ? 'up' : diagonal < 0 ? 'left' : 'right';
      return this.move(sheet, cls, dir, walking ? 'walk' : 'idle', i);
    },
    // Standing and walking. run = the faster leaning stride.
    move(sheet, cls, dir, anim, i, run) {
      if (dir === 'left' || dir === 'right') {
        const flip = dir === 'right';
        if (anim !== 'walk') { // standing: the picture with the feet together
          Aether.heroFrames[cls].a.stand = [Aether.heroStand[cls]];
          return this.frame(sheet, cls, 'stand', 0, flip);
        }
        // The knight's running pictures have a sword drawn in, so he keeps the steady stride.
        return this.frame(sheet, cls, run && cls !== 'guardian' ? 'run' : 'side', i, flip);
      }
      if (anim === 'walk') return this.frame(sheet, cls, dir, i, false);
      return dir === 'down' ? this.frame(sheet, cls, 'idle', i >> 1, false) : this.frame(sheet, cls, 'up', 0, false);
    }
  };

  // Every villager gets a number, and the number decides their own look (see folk.js).
  A.villager = function (id, data) {
    if (!this.roll) this.roll = Object.keys(Aether.npcs).filter(k => !/^town_/.test(k)).sort();
    let n = this.roll.indexOf(id);
    if (n < 0) { // townsfolk are made as each town is visited; their number comes from the town
      const town = Object.keys(Aether.maps).indexOf(data.town);
      const kind = id.slice(id.lastIndexOf('_') + 1), at = Aether.npcLife.FOLK.findIndex(f => f[0] === kind);
      n = this.roll.length + Math.max(0, town) * Aether.npcLife.FOLK.length + Math.max(0, at);
    }
    return Aether.folk.look(n, id + ' ' + (data.title || ''));
  };

  // These replace the old code-drawn person everywhere a character is shown.
  const place = S.place, plain = () => {
    const c = document.createElement('canvas'); c.width = S.W * RES; c.height = S.H * RES;
    c.ox = S.W / 2; c.oy = S.FOOT; c.uw = S.W; c.uh = S.H; return c; // empty until the sheet arrives
  };
  S.get = function (sheet, dir, anim, i, run) {
    const cls = A.of(sheet.look);
    if (cls === 'village') return A.still(sheet, dir, anim === 'walk', i);
    return cls ? A.move(sheet, cls, dir, anim, i, run === true) : plain();
  };
  S.frame = function (look, dir, i = 0) {
    const cls = A.of(look);
    if (cls === 'village') return A.still(this.build(look), dir, !!i, i);
    return cls ? A.move(this.build(look), cls, dir, i ? 'walk' : 'idle', i) : plain();
  };
  S.place = function (g, image, x, y) {
    if (!image.ox) return place.call(this, g, image, x, y);
    const smooth = g.imageSmoothingEnabled;
    g.imageSmoothingEnabled = true;
    g.drawImage(image, x - image.ox, y - image.oy, image.uw, image.uh);
    g.imageSmoothingEnabled = smooth;
  };
  S.portrait = function (look) {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'), cls = A.of(look);
    g.fillStyle = '#31405e'; g.fillRect(0, 0, 96, 96);
    if (!cls) return c;
    if (cls === 'village') { // the head and shoulders
      g.imageSmoothingQuality = 'high';
      g.translate(48, 124); g.scale(1.18, 1.18);
      HeroRig.draw(g, A.puppet(look), {}, { aim: Math.PI / 2, t: 0, kit: Aether.folk.kitFor(look) });
      return c;
    }
    const set = Aether.heroFrames[cls], index = set.a.idle[0], [, , , , ax] = set.f[index], side = set.tall * 0.62;
    g.imageSmoothingQuality = 'high';
    g.drawImage(A.paint(look, cls, index), ax - side / 2, 0, side, side, 0, 0, 96, 96);
    return c;
  };
  A.load();
})();

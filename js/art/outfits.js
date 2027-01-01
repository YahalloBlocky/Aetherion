// The clothes, drawn by code for each moving part of the character.
// Positions are the same picture pixels the puppet uses; one "block" is 2 of them.
Aether.outfits = (() => {
  const B = 2, INK = '#17121f';
  const tone = (hex, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16); return Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))).toString(16).padStart(2, '0'); }).join('');

  // ---------- a tiny block painter ----------
  function painter() {
    const cells = new Map();
    const put = (x, y, c) => cells.set(x + ',' + y, c);
    const api = {
      // a filled shape; shade: lighter on the upper left, darker on the right
      poly(points, color, shade = true) {
        const ys = points.map(p => p[1]), xs = points.map(p => p[0]), left = Math.min(...xs), wide = Math.max(...xs) - left || 1;
        for (let y = Math.floor(Math.min(...ys) / B); y <= Math.max(...ys) / B; y++) {
          const at = (y + 0.5) * B, cross = [];
          points.forEach((a, i) => { const b = points[(i + 1) % points.length]; if ((a[1] <= at) !== (b[1] <= at)) cross.push(a[0] + (at - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
          cross.sort((a, b) => a - b);
          for (let i = 0; i + 1 < cross.length; i += 2) for (let x = Math.round(cross[i] / B); x < Math.round(cross[i + 1] / B); x++) {
            const t = ((x + 0.5) * B - left) / wide;
            put(x, y, !shade ? color : t < 0.22 ? tone(color, 0.16) : t > 0.72 ? tone(color, -0.24) : color);
          }
        }
        return api;
      },
      box(x, y, w, h, color) { return api.poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], color, false); },
      // a limb from a to b
      limb(a, b, r0, r1, color) {
        const dx = b[0] - a[0], dy = b[1] - a[1], len = dx * dx + dy * dy || 1, r = Math.max(r0, r1);
        for (let y = Math.floor((Math.min(a[1], b[1]) - r) / B); y <= (Math.max(a[1], b[1]) + r) / B; y++)
          for (let x = Math.floor((Math.min(a[0], b[0]) - r) / B); x <= (Math.max(a[0], b[0]) + r) / B; x++) {
            const px = (x + 0.5) * B, py = (y + 0.5) * B, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / len));
            const ox = px - a[0] - dx * t, oy = py - a[1] - dy * t, rr = r0 + (r1 - r0) * t;
            if (ox * ox + oy * oy > rr * rr) continue;
            const lit = (ox + oy * 0.5) / rr;
            put(x, y, lit < -0.4 ? tone(color, 0.16) : lit > 0.35 ? tone(color, -0.24) : color);
          }
        return api;
      },
      // turn the blocks into a picture with a dark line round it
      done(origin) {
        const keys = [...cells.keys()].map(k => k.split(',').map(Number));
        const c = document.createElement('canvas');
        if (!keys.length) { c.width = c.height = 1; c.dx = c.dy = 0; return c; }
        const x0 = Math.min(...keys.map(k => k[0])) - 1, y0 = Math.min(...keys.map(k => k[1])) - 1;
        c.width = (Math.max(...keys.map(k => k[0])) - x0 + 2) * B; c.height = (Math.max(...keys.map(k => k[1])) - y0 + 2) * B;
        c.dx = x0 * B - origin[0]; c.dy = y0 * B - origin[1];
        const g = c.getContext('2d');
        g.fillStyle = INK;
        for (const [x, y] of keys) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has((x + i) + ',' + (y + j))) g.fillRect((x + i - x0) * B, (y + j - y0) * B, B, B);
        for (const [x, y] of keys) { g.fillStyle = cells.get(x + ',' + y); g.fillRect((x - x0) * B, (y - y0) * B, B, B); }
        return c;
      }
    };
    return api;
  }

  // ---------- the wardrobe ----------
  // main / pants / boots are the colors you get if you don't choose your own.
  const LIST = {
    class:   { label: 'Vanguard jacket', main: '#e9e7f0', pants: '#2f2e4a', boots: '#6a4232', inner: '#2b2c49', accent: '#c93a40', scarf: true },
    coat:    { label: 'Long coat', main: '#7a4a38', pants: '#3c3a4e', boots: '#4a3228', inner: '#e4dccb', accent: '#e0b04a' },
    tunic:   { label: 'Adventurer tunic', main: '#4c8c5c', pants: '#8a6a48', boots: '#6a4232', inner: '#e8e0cc', accent: '#e0b04a' },
    armor:   { label: 'Knight armor', main: '#3f62a8', pants: '#545068', boots: '#9aa6bc', inner: '#aab6ca', accent: '#f0c04a' },
    robe:    { label: 'Mage robe', main: '#3d4fa0', pants: '#2f2e4a', boots: '#4a3228', inner: '#232a5a', accent: '#f0c04a' },
    hoodie:  { label: 'Ranger hoodie', main: '#3f7a52', pants: '#4a4658', boots: '#7a5238', inner: '#2e5a3e', accent: '#e8e0cc', scarf: true },
    vest:    { label: 'Brawler vest', main: '#c96a2c', pants: '#39364c', boots: '#3a3440', inner: '#e8e0cc', accent: '#a8323c' },
    dress:   { label: 'Battle dress', main: '#a03c6c', pants: '#3c3a4e', boots: '#6a4232', inner: '#f0e8dc', accent: '#f0c04a' },
    kimono:  { label: 'Wanderer kimono', main: '#dcd8e6', pants: '#34344e', boots: '#4a3228', inner: '#8a2f3c', accent: '#8a2f3c' },
    leather: { label: 'Leather gear', main: '#8c5c36', pants: '#5a4a3a', boots: '#3f2c22', inner: '#3c3040', accent: '#d8a84a' },
    noble:   { label: 'Noble suit', main: '#2c2c44', pants: '#24243a', boots: '#1e1a24', inner: '#f2eee6', accent: '#e0b04a' },
    shrine:  { label: 'Healer garb', main: '#f0ece2', pants: '#8a8698', boots: '#8a6a48', inner: '#d8d2c2', accent: '#3f8ac8' }
  };

  const colors = (look) => {
    const o = LIST[look.style] || LIST.class, own = (v, d) => v && v[0] === '#' ? v : d;
    return { ...o, id: LIST[look.style] ? look.style : 'class', main: own(look.outfit, o.main), pants: own(look.pants, o.pants), boots: own(look.boots, o.boots), skin: own(look.skin, '#f6c7a2') };
  };
  const LONG = { coat: 99, robe: 102, dress: 99, shrine: 101, kimono: 95, noble: 94 };

  function torso(p, o, c, front) {
    const id = o.id, bare = id === 'vest';
    p.box(c - 7, front ? 55 : 57, 14, 8, tone(o.skin, -0.12)); // the neck
    const body = (color, hem = 88, flare = 13) => p.poly([[c - 10, 61], [c + 10, 61], [c + 17, 67], [c + 13, 78], [c + 12, 82], [c + flare, hem], [c - flare, hem], [c - 12, 82], [c - 13, 78], [c - 17, 67]], color);
    const belt = (y = 82, color = '#6e4428') => { p.box(c - 13, y, 26, 4, color); if (front) { p.box(c - 3, y, 6, 4, '#f0c04a'); } else p.box(c + 4, y, 6, 8, tone(color, -0.2)); };
    const shoulders = color => { for (const s of [-1, 1]) p.poly([[c + s * 7, 61], [c + s * 17, 65], [c + s * 17, 73], [c + s * 11, 70]], color); };
    const vee = (color, deep = 74, wide = 7) => front && p.poly([[c - wide, 61], [c + wide, 61], [c, deep]], color, false);
    const split = color => front && p.box(c - 1, 70, 2, 12, color);

    if (id === 'class') {
      if (front) body(o.inner);
      else p.poly([[c - 8, 61], [c + 8, 61], [c + 13, 68], [c + 10, 82], [c + 13, 88], [c - 13, 88], [c - 10, 82], [c - 13, 68]], o.inner);
      if (front) { // an open white jacket over the dark vest
        for (const s of [-1, 1]) {
          p.poly([[c + s * 6, 61], [c + s * 17, 66], [c + s * 13, 82], [c + s * 8, 80]], o.main);
          p.poly([[c + s * 9, 84], [c + s * 14, 83], [c + s * 19, 95], [c + s * 13, 97]], o.main);
          p.box(s < 0 ? c - 16 : c + 12, 92, 4, 2, o.accent);
        }
        p.box(c - 2, 63, 4, 4, '#8a2a34'); p.box(c - 2, 73, 4, 4, '#c4ccd8');
      }
      shoulders(o.accent); belt(81);
      if (!front) { p.poly([[c - 12, 86], [c + 12, 86], [c + 14, 93], [c - 14, 93]], o.inner); }
    } else if (id === 'coat' || id === 'noble') {
      body(o.main, LONG[id], id === 'coat' ? 18 : 15);
      vee(o.inner, id === 'noble' ? 76 : 72);
      if (front) {
        for (const s of [-1, 1]) p.limb([c + s * 8, 62], [c + s * 2, 76], 3, 2, tone(o.main, 0.18));
        if (id === 'noble') { p.box(c - 2, 64, 4, 10, '#a8323c'); for (const y of [79, 85]) p.box(c + 3, y, 2, 2, o.accent); }
        else for (const y of [76, 88, 94]) p.box(c + 3, y, 3, 3, o.accent);
        p.box(c - 1, 84, 2, LONG[id] - 84, tone(o.main, -0.45));
      } else p.box(c - 1, 86, 2, LONG[id] - 86, tone(o.main, -0.45));
      belt(81, id === 'noble' ? o.accent : '#4a2e20'); shoulders(tone(o.main, -0.12));
    } else if (id === 'tunic') {
      body(o.main, 94, 15); vee(o.inner, 70, 6);
      if (front) for (const y of [71, 75]) p.box(c - 3, y, 6, 2, '#5a3a24');
      p.box(c - 15, 91, 30, 3, o.accent); belt(82);
      p.limb([c - 11, 63], [c + 11, 84], 2, 2, '#6e4428');
    } else if (id === 'armor') {
      body(o.inner, 86, 12);
      p.poly([[c - 8, 72], [c + 8, 72], [c + 10, 98], [c, 102], [c - 10, 98]], o.main);
      if (front) { p.poly([[c - 11, 63], [c + 11, 63], [c + 8, 75], [c, 78], [c - 8, 75]], tone(o.inner, 0.14)); p.poly([[c, 82], [c + 5, 88], [c, 95], [c - 5, 88]], o.accent, false); p.box(c - 1, 64, 2, 12, tone(o.inner, -0.3)); }
      for (const s of [-1, 1]) { p.limb([c + s * 12, 65], [c + s * 18, 69], 6, 5, tone(o.inner, 0.08)); p.box(c + s * 14 - 2, 63, 4, 2, '#eef4ff'); p.box(c + s * 16 - 2, 72, 4, 2, o.accent); }
      belt(81, '#5a4030');
    } else if (id === 'robe' || id === 'shrine') {
      body(o.main, LONG[id], 20);
      if (front) {
        p.poly([[c - 4, 63], [c + 4, 63], [c + 6, LONG[id]], [c - 6, LONG[id]]], o.inner, false);
        for (const s of [-1, 1]) p.limb([c + s * 5, 63], [c + s * 7, LONG[id] - 2], 1.6, 1.6, o.accent);
        if (id === 'shrine') { p.box(c - 2, 68, 4, 12, o.accent); p.box(c - 6, 72, 12, 4, o.accent); }
        else p.poly([[c, 66], [c + 4, 70], [c, 74], [c - 4, 70]], '#6ad0ff', false);
      }
      p.box(c - 20, LONG[id] - 4, 40, 3, o.accent);
      p.box(c - 13, 81, 26, 4, id === 'shrine' ? o.accent : '#5a3a24');
      p.poly([[c - 12, 60], [c + 12, 60], [c + 18, 70], [c + 9, 68], [c, front ? 64 : 76], [c - 9, 68], [c - 18, 70]], tone(o.main, -0.14));
    } else if (id === 'hoodie') {
      body(o.main, 90, 15);
      p.box(c - 15, 87, 30, 3, o.inner);
      if (front) { p.poly([[c - 9, 76], [c + 9, 76], [c + 11, 85], [c - 11, 85]], tone(o.main, -0.14)); for (const s of [-1, 1]) { p.box(c + s * 4 - 1, 64, 2, 9, o.accent); } }
      p.poly(front ? [[c - 13, 60], [c + 13, 60], [c + 9, 67], [c, 69], [c - 9, 67]] : [[c - 14, 60], [c + 14, 60], [c + 10, 74], [c, 80], [c - 10, 74]], o.inner);
    } else if (bare) {
      body(o.skin, 86, 12);
      for (const s of [-1, 1]) p.poly([[c + s * 5, 61], [c + s * 15, 65], [c + s * 13, 84], [c + s * 5, 84]], o.main);
      if (!front) body(o.main, 84, 12);
      if (front) { p.box(c - 3, 72, 6, 2, tone(o.skin, -0.2)); p.box(c - 1, 68, 2, 12, tone(o.skin, -0.2)); }
      p.box(c - 13, 81, 26, 6, o.accent); p.poly([[c + 5, 86], [c + 11, 86], [c + 13, 97], [c + 7, 96]], o.accent);
    } else if (id === 'dress') {
      body(o.main, 82, 12);
      p.poly([[c - 11, 82], [c + 11, 82], [c + 21, 99], [c - 21, 99]], o.main);
      for (const x of [-12, -4, 4, 12]) p.limb([c + x * 0.6, 85], [c + x * 1.3, 97], 1.2, 1.2, tone(o.main, -0.22));
      p.box(c - 21, 96, 42, 3, o.inner);
      if (front) { vee(o.inner, 70, 6); p.box(c - 2, 70, 4, 4, o.accent); }
      belt(80, '#5a2c3c'); for (const s of [-1, 1]) p.limb([c + s * 12, 65], [c + s * 16, 68], 5, 4, o.inner);
    } else if (id === 'kimono') {
      body(o.main, LONG.kimono, 14);
      if (front) { p.limb([c - 10, 62], [c + 6, 80], 2.6, 2.6, o.inner); p.limb([c + 10, 62], [c - 1, 73], 2.6, 2.6, o.inner); }
      p.box(c - 13, 79, 26, 8, o.accent); p.box(c - 13, 82, 26, 2, '#f0c04a');
      if (!front) p.poly([[c - 7, 76], [c + 7, 76], [c + 5, 90], [c - 5, 90]], tone(o.accent, -0.1));
    } else { // leather
      body(o.main, 90, 13); vee(o.inner, 70, 6);
      p.limb([c - 13, 64], [c + 12, 84], 2.4, 2.4, '#4a2c1c'); p.limb([c + 13, 64], [c - 12, 84], 2.4, 2.4, '#4a2c1c');
      if (front) { p.box(c - 3, 72, 6, 5, o.accent); split(tone(o.main, -0.3)); }
      shoulders(tone(o.main, -0.18)); belt(83, '#3a2418');
      p.box(front ? c + 8 : c - 14, 85, 8, 8, '#6e4428');
    }
  }

  function arm(p, o, at, hand) {
    const id = o.id, dx = hand[0] - at[0], dy = hand[1] - at[1], mid = k => [at[0] + dx * k, at[1] + dy * k];
    const wrist = mid(0.74), end = mid(1);
    const glove = color => p.limb(wrist, end, 4, 4.6, color);
    const skinHand = () => p.limb(mid(0.9), end, 3.8, 4.4, o.skin);
    if (id === 'class') { p.limb(at, mid(0.74), 6, 5.4, o.main); p.limb(at, mid(0.04), 6.4, 6, o.accent); glove(o.inner); skinHand(); }
    else if (id === 'vest') { p.limb(at, end, 5.4, 4.4, o.skin); p.limb(mid(0.6), mid(0.86), 4.8, 4.8, o.accent); skinHand(); }
    else if (id === 'tunic') { p.limb(at, mid(0.45), 6.4, 6, o.main); p.limb(mid(0.45), wrist, 4.6, 4.2, o.skin); glove('#6e4428'); skinHand(); }
    else if (id === 'armor') { p.limb(at, mid(0.45), 6, 5, o.pants); p.limb(mid(0.4), wrist, 5.4, 5.4, o.inner); p.limb(mid(0.72), end, 5.6, 5.2, tone(o.inner, 0.1)); p.limb(mid(0.4), mid(0.46), 5.8, 5.8, o.accent); }
    else if (id === 'robe' || id === 'shrine' || id === 'kimono') { p.limb(at, wrist, 5.4, 9, o.main); p.limb(mid(0.66), mid(0.76), 8.6, 9, id === 'kimono' ? o.inner : o.accent); skinHand(); }
    else if (id === 'dress') { p.limb(at, mid(0.3), 7, 6, o.inner); p.limb(mid(0.3), mid(0.6), 4.6, 4.2, o.skin); p.limb(mid(0.6), wrist, 4.8, 4.8, o.main); skinHand(); }
    else if (id === 'leather') { p.limb(at, mid(0.4), 5.6, 5, o.inner); p.limb(mid(0.4), wrist, 5.2, 5.4, o.main); glove('#4a2c1c'); skinHand(); }
    else if (id === 'noble') { p.limb(at, wrist, 5.8, 5, o.main); p.limb(mid(0.64), mid(0.72), 5.6, 5.6, o.accent); glove('#f2eee6'); }
    else { p.limb(at, wrist, 6.2, 5.6, o.main); p.limb(mid(0.62), mid(0.74), 5.8, 5.8, tone(o.main, -0.3)); if (id === 'coat') glove('#3a2820'); skinHand(); }
  }

  function leg(p, o, x) {
    const id = o.id, loose = id === 'class' || id === 'kimono' || id === 'hoodie';
    p.limb([x, 86], [x, 96], 6.2, loose ? 7.6 : 5.2, o.pants);
    const high = id === 'armor' || id === 'noble' || id === 'dress';
    p.limb([x, high ? 91 : 96], [x, 101], 5.6, 5.8, o.boots);
    p.poly([[x - 7, 99], [x + 6, 99], [x + 7, 104], [x - 8, 104]], o.boots);
    p.box(x - 6, high ? 90 : 95, 12, 2, id === 'armor' ? o.accent : tone(o.boots, 0.22));
  }

  // One part of the puppet in this look's clothes. Returns a picture with its offset (dx, dy).
  function part(view, name, info, look) {
    const o = colors(look), p = painter(), front = view === 'front', c = front ? 38 : 47;
    if (name === 'torso') torso(p, o, c, front);
    else if (name.startsWith('arm')) arm(p, o, info.p, info.hand);
    else if (name.startsWith('leg')) leg(p, o, info.p[0] + (info.p[0] < c ? 1 : -1));
    else return null;
    return p.done(info.o);
  }
  const showsScarf = look => look.extra === 'scarf' || !!(LIST[look.style] || LIST.class).scarf;

  return { LIST, part, showsScarf };
})();

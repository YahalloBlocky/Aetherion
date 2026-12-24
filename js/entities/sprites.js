// Chibi characters, built in layers from an "appearance" object.
// Each frame is 48 x 60 art pixels, shown 24 x 30 game units.
(function () {
  const colors = list => list.map(([label, value]) => ({ label, value }));
  const words = list => list.map(v => ({ label: v[0].toUpperCase() + v.slice(1), value: v }));
  const cloth = colors([['Red', '#c0353b'], ['Blue', '#2f55a8'], ['Green', '#3f8a5a'], ['Purple', '#6a449c'],
    ['Gold', '#d29b35'], ['White', '#e8e4da'], ['Black', '#2c2a38']]);
  Aether.lookOptions = {
    body: [{ label: 'Slim', value: 'slim' }, { label: 'Broad', value: 'broad' }],
    skin: colors([['Light', '#f6c9a4'], ['Fair', '#ffdfc6'], ['Tan', '#dca070'], ['Brown', '#a86d46'], ['Deep', '#734732']]),
    hairStyle: words(['spiky', 'short', 'long', 'ponytail', 'shaved']),
    hair: colors([['Black', '#2a2533'], ['Brown', '#73432b'], ['Blond', '#e8c15a'], ['Ginger', '#cf6430'], ['Silver', '#d3d6e2'], ['Teal', '#2f9c95'], ['Violet', '#6e4aa8']]),
    eyes: colors([['Blue', '#3566c4'], ['Brown', '#7a4220'], ['Green', '#1f8a4c'], ['Red', '#b52e2e'], ['Violet', '#7a3cb0']]),
    outfit: words(['coat', 'tunic', 'vest', 'robe']),
    shirt: colors([['Black', '#2c2a38'], ['Blue', '#2f55a8'], ['Red', '#c0353b'], ['Green', '#3f8a5a'], ['Purple', '#6a449c'], ['Gold', '#d29b35'], ['White', '#e8e4da']]),
    pants: colors([['Slate', '#3d3a52'], ['Brown', '#6e4f35'], ['Navy', '#283660'], ['Olive', '#545c35'], ['Black', '#25232e']]),
    accessory: words(['scarf', 'none', 'headband', 'glasses', 'cape']),
    trim: cloth
  };
})();
Aether.defaultAppearance = Object.fromEntries(Object.entries(Aether.lookOptions).map(([k, c]) => [k, c[0].value]));

Aether.sprites = {
  DIRECTIONS: ['down', 'up', 'left', 'right'],
  build(look) {
    const sheet = {};
    for (const dir of this.DIRECTIONS) sheet[dir] = [0, 1, 2, 3, 4].map(f => this.frame(look, dir, f));
    return sheet;
  },

  // Lighten (amount > 0) or darken a "#rrggbb" color.
  shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const mix = v => Math.round(amount > 0 ? v + (255 - v) * amount : v * (1 + amount));
    return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
  },

  frame(look, dir, frame) {
    const c = document.createElement('canvas');
    c.width = 48; c.height = 60;
    const g = c.getContext('2d');
    const r = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
    const oval = (color, x, y, rx, ry) => Aether.art.oval(g, color, x, y, rx, ry);
    const gear = k => Aether.items && Aether.items[look[k]];
    const shirt = gear('gc') ? gear('gc').color : look.shirt, pants = gear('gl') ? gear('gl').color : look.pants;
    const boots = gear('gf') ? gear('gf').color : '#4a2f22';
    const s = (col, a) => this.shade(col, a);
    const ink = '#1b1420', left = dir === 'left', side = left || dir === 'right', back = dir === 'up';
    const step = frame === 1 ? 1 : frame === 3 ? -1 : 0, bob = frame === 2 || frame === 4 ? -2 : 0;
    const wide = look.body === 'broad' ? 2 : 0;
    const cape = () => {
      if (look.accessory !== 'cape') return;
      const x = side ? (left ? 24 : 8) : 12, w = side ? 16 : 24;
      r(ink, x - 2, 31 + bob, w + 4, 25); r(look.trim, x, 32 + bob, w, 22); r(s(look.trim, -0.3), x, 48 + bob, w, 6);
      r(s(look.trim, 0.25), x + 2, 33 + bob, 2, 18);
    };
    if (!back) cape();

    // legs
    const legs = side ? [[19 - step * 5, 0], [24 + step * 5, 0]] : [[16, step > 0 ? 3 : 0], [26, step < 0 ? 3 : 0]];
    for (const [x, lift] of legs) {
      r(ink, x - 2, 44, 10, 15 - lift); r(pants, x, 44, 6, 8 - lift); r(s(pants, 0.18), x, 44, 2, 7 - lift);
      r(boots, x, 51 - lift, 6, 6); r(s(boots, 0.3), x, 51 - lift, 6, 2);
      if (side) r(boots, left ? x - 2 : x + 6, 54 - lift, 2, 3);
    }

    // torso
    const tx = (side ? 17 : 14) - wide, tw = (side ? 14 : 20) + wide * 2, ty = 31 + bob;
    r(ink, tx - 2, ty - 1, tw + 4, 17);
    r(shirt, tx, ty, tw, 15); r(s(shirt, 0.2), tx, ty, 3, 14); r(s(shirt, -0.3), tx + tw - 3, ty, 3, 15);
    if (look.outfit === 'coat') {
      r(ink, tx - 2, ty + 14, tw + 4, 7); r(shirt, tx, ty + 14, tw, 5);
      if (dir === 'down') { r('#e9e4d8', 21, ty, 6, 9); r(shirt, 23, ty + 2, 2, 7); r(look.trim, tx, ty, 3, 19); r(look.trim, tx + tw - 3, ty, 3, 19); }
      if (side) r(look.trim, left ? tx : tx + tw - 2, ty, 2, 19);
    }
    if (look.outfit === 'vest' && dir === 'down') { r('#e9e4d8', 20, ty, 8, 12); r('#c9c2b2', 23, ty, 2, 12); }
    if (look.outfit === 'robe') {
      r(ink, tx - 3, ty + 14, tw + 6, 11); r(shirt, tx - 1, ty + 14, tw + 2, 9); r(s(shirt, -0.3), tx - 1, ty + 20, tw + 2, 3);
      if (!back) r('#f2cf6a', side ? (left ? tx + 1 : tx + tw - 3) : 23, ty, 2, 23);
    }
    if (look.outfit !== 'robe') { r('#3a2618', tx, ty + 11, tw, 3); r('#f2cf6a', side ? (left ? tx + 2 : tx + tw - 5) : 22, ty + 11, 4, 3); }

    // arms
    const arm = (x, swing) => {
      const y = ty + 1 + swing;
      r(ink, x - 2, y - 1, 9, 17); r(shirt, x, y, 5, 10); r(s(shirt, 0.2), x, y, 2, 9); r(look.trim, x, y + 8, 5, 2);
      r(look.skin, x, y + 10, 5, 4); r(s(look.skin, -0.2), x, y + 13, 5, 1);
    };
    if (side) arm(21 + step * 4, 0); else { arm(8 - wide, step * 2); arm(35 + wide, -step * 2); }
    if (back) cape();

    // head
    const hy = bob;
    oval(ink, 24, 18 + hy, 17, 16);
    oval(look.skin, 24, 19 + hy, 15, 14);
    if (!back) r(s(look.skin, -0.12), 14, 29 + hy, 20, 2);

    // hair
    const h = look.hair, hl = s(h, 0.28), hd = s(h, -0.35), style = look.hairStyle;
    const tuft = (x, y, dx, dy, w) => { // a pointed lock of hair
      for (let t = 0; t <= 1; t += 0.1) r(t > 0.55 ? h : hd, Math.round(x + dx * t - w * (1 - t) / 2), Math.round(y + dy * t), Math.max(1, Math.round(w * (1 - t))), 2);
    };
    if (style === 'shaved') { oval(s(h, 0.1), 24, 11 + hy, 12, 6); oval(look.skin, 24, 16 + hy, 13, 7); }
    else {
      oval(ink, 24, 12 + hy, 17, 11);
      oval(h, 24, 12 + hy, 16, 10);
      if (back) { oval(h, 24, 20 + hy, 16, 12); r(hd, 12, 27 + hy, 24, 3); }
      else if (side) { r(h, left ? 25 : 9, 12 + hy, 14, 18); r(hd, left ? 33 : 9, 26 + hy, 6, 4); tuft(left ? 14 : 34, 10 + hy, left ? -4 : 4, 11, 9); }
      else {
        r(h, 8, 14 + hy, 5, 14); r(h, 35, 14 + hy, 5, 14);
        tuft(15, 11 + hy, -3, 11, 9); tuft(23, 10 + hy, 2, 12, 10); tuft(32, 11 + hy, 3, 10, 9);
      }
      oval(hl, 19, 7 + hy, 6, 2); r(hl, 28, 6 + hy, 5, 2);
      if (style === 'spiky') { tuft(14, 8 + hy, -9, -5, 9); tuft(21, 5 + hy, -3, -7, 9); tuft(30, 5 + hy, 6, -6, 9); tuft(36, 10 + hy, 9, -1, 8); tuft(11, 16 + hy, -7, 4, 7); tuft(37, 16 + hy, 7, 4, 7); }
      if (style === 'long') {
        if (back) { r(ink, 7, 18 + hy, 34, 24); r(h, 9, 18 + hy, 30, 22); r(hl, 14, 20 + hy, 3, 18); r(hd, 28, 24 + hy, 2, 16); }
        else if (side) { r(h, left ? 29 : 8, 18 + hy, 11, 24); r(hd, left ? 36 : 8, 22 + hy, 3, 20); }
        else { r(h, 6, 18 + hy, 7, 22); r(h, 35, 18 + hy, 7, 22); r(hd, 6, 34 + hy, 4, 6); r(hd, 38, 34 + hy, 4, 6); }
      }
      if (style === 'ponytail') {
        if (back) { r('#f2cf6a', 20, 24 + hy, 8, 3); tuft(24, 27 + hy, 0, 18, 12); }
        else if (side) { r('#f2cf6a', left ? 37 : 8, 16 + hy, 3, 6); tuft(left ? 41 : 7, 19 + hy, left ? 3 : -3, 20, 9); }
        else tuft(39, 18 + hy, 5, 17, 8);
      }
    }

    // face
    const eye = x => {
      r(ink, x, 19 + hy, 6, 2); r('#fff', x, 21 + hy, 6, 6); r(look.eyes, x + 1, 21 + hy, 4, 6);
      r(s(look.eyes, -0.5), x + 2, 22 + hy, 2, 4); r('#fff', x + 1, 22 + hy, 2, 2);
    };
    if (dir === 'down') {
      eye(14); eye(28); r(s(look.skin, -0.3), 22, 29 + hy, 4, 1);
      r('#f08a8a88', 11, 27 + hy, 4, 2); r('#f08a8a88', 33, 27 + hy, 4, 2);
    } else if (side) { eye(left ? 11 : 31); r(s(look.skin, -0.3), left ? 12 : 33, 30 + hy, 3, 1); }

    // accessories
    if (look.accessory === 'scarf') {
      r(ink, 12, 30 + hy, 24, 7); r(look.trim, 14, 31 + hy, 20, 4); r(s(look.trim, 0.25), 14, 31 + hy, 20, 1);
      const tailX = side ? (left ? 32 : 8) : back ? 27 : 32;
      r(ink, tailX - 1, 33 + hy, 10, 13 + step * 2); r(look.trim, tailX, 34 + hy, 8, 11 + step * 2); r(s(look.trim, -0.3), tailX + 4, 34 + hy, 4, 11 + step * 2);
    }
    if (look.accessory === 'headband') { r(look.trim, 9, 14 + hy, 30, 3); r(s(look.trim, 0.3), 9, 14 + hy, 30, 1); }
    if (look.accessory === 'glasses' && !back) for (const x of side ? [left ? 10 : 30] : [13, 27]) {
      r('#dfe8fa', x, 20 + hy, 8, 1); r('#dfe8fa', x, 27 + hy, 8, 1); r('#dfe8fa', x, 20 + hy, 1, 8); r('#dfe8fa', x + 7, 20 + hy, 1, 8);
    }
    const cap = gear('gh');
    if (cap) { oval(ink, 24, 9 + hy, 16, 8); oval(cap.color, 24, 9 + hy, 15, 7); r(s(cap.color, -0.35), 9, 12 + hy, 30, 3); r(s(cap.color, 0.3), 15, 5 + hy, 10, 2); }

    // weapon
    const weapon = gear('gw') && gear('gw').weapon;
    if (weapon) {
      const x = left ? 4 : 42, y = 22 + bob, steel = '#e6ecfa', wood = '#8a5a34';
      const stick = (color, top, len) => { r(ink, x - 1, top - 1, 4, len + 2); r(color, x, top, 2, len); };
      if (weapon === 'bow') { for (let i = 0; i <= 26; i += 2) r(wood, x + (left ? -1 : 1) * Math.round(Math.sin(i / 26 * 3.14) * 4), y + i, 2, 2); r('#eee', x, y, 1, 26); }
      else if (weapon === 'staff') { stick(wood, y, 32); oval('#b98cff66', x + 1, y - 3, 6, 6); oval('#e0c4ff', x + 1, y - 3, 3, 3); }
      else if (weapon === 'spear') { stick(wood, y - 6, 38); r(steel, x - 1, y - 12, 4, 8); r(steel, x, y - 15, 2, 4); r('#c0353b', x - 1, y - 4, 4, 3); }
      else if (weapon === 'daggers') { stick(steel, y + 14, 12); r(ink, 46 - x, y + 13, 4, 14); r(steel, 47 - x, y + 14, 2, 12); }
      else if (weapon === 'mace') { stick(wood, y + 8, 22); oval(ink, x + 1, y + 6, 5, 5); oval('#f2cf6a', x + 1, y + 6, 4, 4); }
      else { stick(steel, y - 4, 28); r('#fff', x, y - 4, 1, 26); r(ink, x - 4, y + 23, 10, 4); r('#f2cf6a', x - 3, y + 24, 8, 2); r(wood, x, y + 26, 2, 6); }
      if (weapon === 'bulwark') { const sx = left ? 32 : 2; r(ink, sx, 33 + bob, 14, 18); oval(ink, sx + 7, 50 + bob, 7, 5); r('#4a6fc0', sx + 2, 35 + bob, 10, 15); oval('#4a6fc0', sx + 7, 49 + bob, 5, 4); r('#f2cf6a', sx + 6, 36 + bob, 2, 15); r('#f2cf6a', sx + 3, 40 + bob, 8, 2); }
    }
    return c;
  }
};

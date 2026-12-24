// Builds the character in layers: cape, legs, torso, arms, head, hair, accessory.
// Each new choice is one entry here plus a few rectangles below.
(function () {
  const colors = list => list.map(([label, value]) => ({ label, value }));
  const words = list => list.map(v => ({ label: v[0].toUpperCase() + v.slice(1), value: v }));
  const cloth = colors([['Blue', '#3f6fc4'], ['Red', '#b8453f'], ['Green', '#3f8a5a'], ['Purple', '#7450a8'],
    ['Gold', '#d29b35'], ['White', '#e8e4da'], ['Black', '#34303c']]);

  Aether.lookOptions = {
    body: [{ label: 'Slim', value: 'slim' }, { label: 'Broad', value: 'broad' }],
    skin: colors([['Light', '#f1c29b'], ['Fair', '#ffdcc0'], ['Tan', '#d99a6c'], ['Brown', '#a56b45'], ['Deep', '#704530']]),
    hairStyle: words(['short', 'long', 'spiky', 'ponytail', 'shaved']),
    hair: colors([['Brown', '#6b3f2a'], ['Black', '#2b2430'], ['Blond', '#e3bd5a'], ['Ginger', '#c4622d'], ['Silver', '#c9cbd6'], ['Teal', '#2f9c95']]),
    eyes: colors([['Navy', '#27324a'], ['Brown', '#5a321c'], ['Green', '#1f7a45'], ['Red', '#a32a2a'], ['Violet', '#6b35a0']]),
    outfit: words(['tunic', 'vest', 'robe']),
    shirt: cloth,
    pants: colors([['Slate', '#4a4358'], ['Brown', '#6e4f35'], ['Navy', '#2c3a63'], ['Olive', '#5b6338'], ['Black', '#2c2933']]),
    accessory: words(['none', 'headband', 'glasses', 'cape']),
    trim: cloth
  };
})();

Aether.defaultAppearance = Object.fromEntries(
  Object.entries(Aether.lookOptions).map(([key, choices]) => [key, choices[0].value]));

Aether.sprites = {
  DIRECTIONS: ['down', 'up', 'left', 'right'],

  // Returns sheet[direction][frame]. Frame 0 = standing, 1-4 = walking.
  build(look) {
    const sheet = {};
    for (const dir of this.DIRECTIONS)
      sheet[dir] = [0, 1, 2, 3, 4].map(frame => this.frame(look, dir, frame));
    return sheet;
  },

  frame(look, dir, frame) {
    const [c, g] = Aether.art.canvas(16, 22), { rect } = Aether.art;
    const gear = key => Aether.items && Aether.items[look[key]];
    // Equipped armor recolours the clothes.
    look = { ...look, shirt: gear('gc') ? gear('gc').color : look.shirt, pants: gear('gl') ? gear('gl').color : look.pants };
    const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
    const y = frame === 2 || frame === 4 ? -1 : 0;
    const side = dir === 'left' || dir === 'right';
    const left = dir === 'left';
    const broad = look.body === 'broad' ? 1 : 0;
    const boots = gear('gf') ? gear('gf').color : '#3a271c', ink = '#221a24';
    const cape = () => {
      if (look.accessory !== 'cape') return;
      const x = side ? (left ? 8 : 3) : 3, w = side ? 5 : 10;
      rect(g, ink, x - 1, 10 + y, w + 2, 10);
      rect(g, look.trim, x, 11 + y, w, 8);
    };
    if (dir !== 'up') cape(); // behind the body, except when seen from behind

    // legs
    const legs = side ? [[6 - step * 2, 0], [8 + step * 2, 0]] : [[5, step > 0 ? 1 : 0], [9, step < 0 ? 1 : 0]];
    for (const [x, lift] of legs) {
      rect(g, ink, x - 1, 16, 4, 6 - lift);
      rect(g, look.pants, x, 16, 2, 3 - lift);
      rect(g, boots, x, 19 - lift, 2, 2);
    }

    // torso
    const tx = side ? 5 - broad : 4 - broad, tw = side ? 6 + broad * 2 : 8 + broad * 2;
    rect(g, ink, tx - 1, 10 + y, tw + 2, 8);
    rect(g, look.shirt, tx, 11 + y, tw, 6);
    if (look.outfit === 'tunic') rect(g, '#6e4f35', tx, 15 + y, tw, 1);
    if (look.outfit === 'vest' && dir === 'down') rect(g, '#e8e4da', 7, 11 + y, 2, 5);
    if (look.outfit === 'robe') {
      rect(g, ink, tx - 1, 17 + y, tw + 2, 4);
      rect(g, look.shirt, tx, 17 + y, tw, 3);
      if (dir === 'down') rect(g, '#f6d365', 7, 11 + y, 2, 9);
    }

    // arms
    if (side) {
      rect(g, ink, 6 + step, 11 + y, 4, 6); rect(g, look.shirt, 7 + step, 11 + y, 2, 4);
      rect(g, look.skin, 7 + step, 15 + y, 2, 1);
    } else {
      for (const [x, swing] of [[2 - broad, step], [12 + broad, -step]]) {
        const s = Math.max(0, swing);
        rect(g, ink, x, 11 + y, 2, 6);
        rect(g, look.shirt, x, 11 + y + s, 2, 3);
        rect(g, look.skin, x, 14 + y + s, 2, 2);
      }
    }
    if (dir === 'up') cape();

    // head
    rect(g, ink, 3, 1 + y, 10, 10); rect(g, ink, 4, y, 8, 12);
    rect(g, look.skin, 4, 2 + y, 8, 8);

    // hair
    const style = look.hairStyle;
    if (style !== 'shaved') {
      rect(g, look.hair, 4, 1 + y, 8, 4);
      if (dir === 'up') rect(g, look.hair, 4, 1 + y, 8, 8);
      else if (side) rect(g, look.hair, left ? 9 : 4, 4 + y, 3, 5);
      else { rect(g, look.hair, 4, 5 + y, 1, 3); rect(g, look.hair, 11, 5 + y, 1, 3); }
    } else rect(g, look.hair, 5, 2 + y, 6, 1);
    if (style === 'long') {
      if (dir === 'up') rect(g, look.hair, 3, 4 + y, 10, 10);
      else if (side) rect(g, look.hair, left ? 10 : 3, 4 + y, 3, 10);
      else { rect(g, look.hair, 3, 4 + y, 2, 9); rect(g, look.hair, 11, 4 + y, 2, 9); }
    }
    if (style === 'spiky') for (const x of [3, 6, 9, 12]) rect(g, look.hair, x, y, 1, 3);
    if (style === 'ponytail') {
      if (dir === 'up') rect(g, look.hair, 7, 8 + y, 2, 6);
      else if (side) rect(g, look.hair, left ? 12 : 2, 4 + y, 2, 7);
    }

    // face
    if (dir === 'down') { rect(g, look.eyes, 6, 6 + y, 1, 2); rect(g, look.eyes, 9, 6 + y, 1, 2); }
    else if (side) rect(g, look.eyes, left ? 5 : 10, 6 + y, 1, 2);

    // accessories
    if (look.accessory === 'headband') rect(g, look.trim, 4, 4 + y, 8, 1);
    if (look.accessory === 'glasses' && dir !== 'up') {
      if (side) rect(g, ink, left ? 4 : 9, 5 + y, 3, 1);
      else {
        const rim = '#dfe6f2';
        for (const x of [5, 7, 8, 10]) rect(g, rim, x, 6 + y, 1, 2);
        rect(g, rim, 6, 8 + y, 1, 1); rect(g, rim, 9, 8 + y, 1, 1);
      }
    }
    if (gear('gh')) { // cap
      rect(g, gear('gh').color, 4, 1 + y, 8, 3); rect(g, ink, 4, y, 8, 1);
    }
    const weapon = gear('gw') && gear('gw').weapon;
    if (weapon) { // held on one side
      const x = left ? 1 : 14, top = 8 + y;
      const steel = '#dfe6f2', wood = '#8a5a34';
      if (weapon === 'bow') { rect(g, wood, x, top + 1, 1, 9); rect(g, wood, x + (left ? 1 : -1), top, 1, 1); rect(g, wood, x + (left ? 1 : -1), top + 10, 1, 1); }
      else if (weapon === 'staff' || weapon === 'spear') { rect(g, wood, x, top - 2, 1, 14); rect(g, weapon === 'staff' ? '#c58bff' : steel, x - 1, top - 4, 3, 3); }
      else if (weapon === 'daggers') { rect(g, steel, x, top + 4, 1, 4); rect(g, steel, 15 - x, top + 4, 1, 4); }
      else if (weapon === 'mace') { rect(g, wood, x, top + 3, 1, 7); rect(g, '#f6d365', x - 1, top + 1, 3, 3); }
      else { rect(g, steel, x, top, 1, 8); rect(g, wood, x - 1, top + 8, 3, 1); rect(g, wood, x, top + 9, 1, 2); }
      if (weapon === 'bulwark') { const s = left ? 11 : 1; rect(g, ink, s, 11 + y, 5, 7); rect(g, '#7f9fd8', s + 1, 12 + y, 3, 5); rect(g, '#f6d365', s + 2, 13 + y, 1, 3); }
    }
    return c;
  }
};

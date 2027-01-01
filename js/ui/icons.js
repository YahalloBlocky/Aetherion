// Small pictures for items and menu entries, drawn by code.
Aether.icons = {
  cache: {},
  make(key, paint) {
    if (this.cache[key]) return this.cache[key];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.scale(2, 2); g.lineJoin = g.lineCap = 'round';
    const poly = (fill, points, line = '#141022') => {
      g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      g.fillStyle = fill; g.fill();
      if (line) { g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); }
    };
    const dot = (fill, x, y, r, line = '#141022') => { g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.5; g.stroke(); } };
    const stroke = (color, w, points) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = color; g.lineWidth = w; g.stroke(); };
    paint({ g, poly, dot, stroke });
    return (this.cache[key] = c.toDataURL());
  },

  item(id) {
    const item = Aether.items[id];
    return this.make('item-' + id, ({ g, poly, dot, stroke }) => {
      const tone = { common: '#cfd8ea', uncommon: '#8fe08a', rare: '#6fb8ff', epic: '#c58bff', legendary: '#ffb84d', mythical: '#ff6b8a' }[item.rarity];
      const wood = '#a8713f', gold = '#f2cf6a', w = item.weapon;
      const blade = (tip) => { poly('#eef3ff', [[9, 20], [tip, 32 - tip - 3], [tip + 3, 32 - tip - 3], [29 - (29 - tip) + 3, 32 - tip], [12, 23]]); stroke(tone, 1.5, [[11, 20], [tip, 32 - tip - 1]]); stroke(gold, 3, [[6, 18], [14, 26]]); stroke(wood, 3.5, [[9, 23], [4, 28]]); };
      if (w === 'sword' || w === 'bulwark') { blade(25); if (w === 'bulwark') poly('#4a6fc0', [[16, 15], [29, 15], [28, 25], [22.5, 30], [17, 25]]), stroke(gold, 2, [[22.5, 17], [22.5, 27]]); }
      else if (w === 'daggers') { blade(22); g.save(); g.translate(32, 0); g.scale(-1, 1); blade(19); g.restore(); }
      else if (w === 'bow') { stroke(wood, 3, [[8, 4], [20, 7], [25, 14], [26, 26]]); stroke('#eee', 1, [[8, 4], [26, 26]]); stroke('#eef3ff', 1.5, [[5, 27], [22, 10]]); poly(tone, [[21, 7], [26, 6], [25, 11]]); }
      else if (w === 'staff') { stroke(wood, 3.5, [[6, 28], [21, 11]]); dot(tone, 23, 8, 6); dot('#fff', 21, 6, 2, null); }
      else if (w === 'spear') { stroke(wood, 3, [[4, 28], [22, 10]]); poly('#eef3ff', [[19, 9], [29, 3], [23, 13]]); stroke('#c0353b', 3, [[18, 11], [21, 14]]); }
      else if (w === 'greatsword') { poly('#c9d3ea', [[9, 17], [24, 2], [30, 2], [30, 8], [15, 23]]); stroke('#ff8f6b', 2, [[13, 19], [27, 5]]); stroke(gold, 4, [[6, 14], [18, 26]]); stroke(wood, 4, [[11, 21], [4, 28]]); }
      else if (w === 'axe') { stroke(wood, 4, [[5, 28], [21, 8]]); poly('#c9d3ea', [[16, 8], [12, 3], [21, 2], [29, 7], [31, 16], [26, 19], [23, 13], [20, 12]]); stroke(tone, 1.5, [[20, 4], [28, 14]]); }
      else if (w === 'crossbow') { stroke(wood, 4, [[5, 27], [23, 9]]); stroke(wood, 3, [[11, 6], [22, 6], [27, 11], [26, 21]]); stroke('#eee', 1, [[11, 6], [13, 19], [26, 21]]); poly(tone, [[22, 6], [29, 3], [26, 10]]); }
      else if (w === 'spellbook') { poly('#3f4fa8', [[6, 5], [24, 3], [27, 26], [9, 29]]); poly('#f2ead2', [[9, 27], [27, 24], [27, 27], [10, 30]]); dot(tone, 16, 15, 5); dot('#8fe3ff', 16, 15, 2.5, null); }
      else if (w === 'gauntlets') { poly('#c7cfe0', [[8, 29], [7, 15], [10, 8], [23, 8], [26, 13], [26, 19], [22, 22], [22, 29]]); for (const x of [13, 17, 21]) stroke('#5a6480', 1.5, [[x, 9], [x, 15]]); stroke(tone, 3, [[9, 25], [21, 25]]); }
      else if (w === 'mace') { stroke(wood, 4, [[6, 27], [19, 13]]); dot(gold, 22, 10, 7); dot(tone, 22, 10, 2.5, null); }
      else if (item.type === 'head') { poly(item.color || tone, [[5, 21], [7, 11], [16, 6], [25, 11], [27, 21]]); poly('#0004', [[3, 20], [29, 20], [29, 25], [3, 25]]); }
      else if (item.type === 'chest') { poly(item.color || tone, [[9, 5], [14, 8], [18, 8], [23, 5], [29, 11], [25, 16], [23, 14], [23, 28], [9, 28], [9, 14], [7, 16], [3, 11]]); stroke(gold, 1.5, [[16, 10], [16, 27]]); }
      else if (item.type === 'hands') { poly(item.color || tone, [[8, 29], [7, 15], [4, 11], [7, 8], [10, 12], [10, 4], [14, 4], [15, 11], [16, 3], [20, 3], [20, 11], [22, 5], [26, 6], [24, 16], [23, 29]]); stroke(gold, 2, [[9, 24], [23, 24]]); }
      else if (item.type === 'legs') { poly(item.color || tone, [[8, 4], [24, 4], [26, 29], [18, 29], [16, 14], [14, 29], [6, 29]]); stroke(gold, 2, [[9, 7], [23, 7]]); }
      else if (item.type === 'feet') { poly(item.color || tone, [[8, 5], [17, 5], [17, 17], [27, 21], [28, 28], [8, 28]]); stroke('#0006', 2, [[9, 24], [27, 24]]); }
      else if (item.type === 'accessory') { g.beginPath(); g.arc(16, 19, 9, 0, 6.29); g.strokeStyle = '#141022'; g.lineWidth = 6; g.stroke(); g.strokeStyle = gold; g.lineWidth = 3.5; g.stroke(); poly(tone, [[16, 3], [22, 9], [16, 15], [10, 9]]); }
      else if (item.type === 'consumable') { poly('#dfe8fa', [[13, 4], [19, 4], [19, 11], [13, 11]]); dot('#dfe8fa', 16, 20, 10); dot(item.mana ? '#3f8cff' : '#e8405c', 16, 21, 7.5, null); dot('#fff', 13, 18, 2, null); poly(wood, [[12, 2], [20, 2], [20, 5], [12, 5]]); }
      else if (item.type === 'quest') { poly('#8aa05a', [[16, 2], [27, 9], [24, 25], [16, 30], [8, 25], [5, 9]]); stroke('#eee6b8', 2, [[16, 8], [16, 24]]); stroke('#eee6b8', 2, [[10, 13], [16, 18], [22, 13]]); }
      else if (id === 'slime_dew') { poly('#4fb4f0', [[16, 3], [25, 18], [23, 26], [16, 29], [9, 26], [7, 18]]); dot('#fff', 13, 19, 2.5, null); }
      else if (id === 'ash_pelt') poly('#8a8598', [[6, 5], [13, 9], [19, 9], [26, 5], [23, 14], [28, 27], [19, 23], [16, 29], [13, 23], [4, 27], [9, 14]]);
      else if (id === 'shell') { poly('#ffc7b8', [[16, 27], [4, 14], [9, 7], [16, 5], [23, 7], [28, 14]]); for (const x of [8, 13, 19, 24]) stroke('#c47a6a', 1, [[16, 25], [x, 9]]); }
      else if (id === 'iron_ore') { poly('#6d7280', [[5, 22], [9, 10], [18, 6], [27, 13], [26, 25], [13, 28]]); dot('#e6b07a', 13, 17, 2.5, null); dot('#e6b07a', 20, 13, 2, null); dot('#e6b07a', 20, 22, 2, null); }
      else if (id === 'goblin_fang') poly('#f4eeda', [[8, 6], [20, 5], [27, 28], [14, 17]]);
      else poly(tone, [[16, 3], [26, 13], [19, 29], [13, 29], [6, 13]]), stroke('#fff', 1.2, [[16, 6], [16, 26]]);
    });
  },

  stat(key) {
    return this.make('stat-' + key, ({ g, poly, dot, stroke }) => {
      if (key === 'hp') poly('#ff5d6c', [[16, 28], [4, 16], [3, 10], [8, 5], [13, 6], [16, 10], [19, 6], [24, 5], [29, 10], [28, 16]]), dot('#ffd0d5', 9, 10, 2, null);
      else if (key === 'mp') poly('#4f9dff', [[16, 3], [25, 17], [24, 25], [16, 29], [8, 25], [7, 17]]), dot('#d5e8ff', 12, 20, 2.5, null);
      else if (key === 'stm') poly('#ffd34d', [[19, 2], [6, 18], [14, 18], [12, 30], [26, 12], [18, 12]]);
      else if (key === 'str') { poly('#ffb45e', [[5, 27], [4, 17], [9, 15], [9, 7], [15, 5], [17, 9], [14, 11], [15, 17], [23, 14], [29, 19], [27, 27], [18, 29]]); stroke('#8a4a20', 1.5, [[15, 17], [13, 21]]); }
      else if (key === 'dex') { stroke('#141022', 5, [[6, 27], [23, 10]]); stroke('#c9955c', 2.5, [[6, 27], [23, 10]]); poly('#eef3ff', [[18, 8], [29, 3], [24, 14]]); poly('#7ee08a', [[3, 23], [9, 23], [6, 28], [3, 29]]); poly('#7ee08a', [[9, 29], [9, 23], [4, 27]]); }
      else if (key === 'agi') { poly('#8fe3ff', [[8, 5], [18, 5], [18, 17], [28, 22], [28, 28], [9, 28]]); stroke('#e8fbff', 2, [[2, 10], [7, 10]]); stroke('#e8fbff', 2, [[1, 16], [7, 16]]); stroke('#e8fbff', 2, [[3, 22], [7, 22]]); }
      else if (key === 'vit') { poly('#8fe08a', [[16, 3], [28, 8], [25, 23], [16, 30], [7, 23], [4, 8]]); stroke('#fff', 3.5, [[16, 10], [16, 22]]); stroke('#fff', 3.5, [[10, 16], [22, 16]]); }
      else if (key === 'tec') { dot('#e8405c', 16, 16, 12); dot('#fff', 16, 16, 8, null); dot('#e8405c', 16, 16, 4, null); stroke('#141022', 1.5, [[16, 1], [16, 8]]); stroke('#141022', 1.5, [[24, 16], [31, 16]]); }
      else { for (const [x, y] of [[11, 11], [21, 11], [11, 20], [21, 20]]) dot('#5fd06a', x, y, 6.2); dot('#2f8a44', 16, 15.5, 3, null); stroke('#2f8a44', 2.5, [[17, 19], [20, 30]]); }
    });
  },

  menu(name) {
    return this.make('menu-' + name, ({ poly, dot, stroke }) => {
      const c = '#9fd0ff';
      if (name === 'status') { dot(c, 16, 10, 6); poly(c, [[6, 29], [8, 20], [24, 20], [26, 29]]); }
      else if (name === 'inventory') { poly(c, [[6, 12], [26, 12], [28, 29], [4, 29]]); stroke(c, 3, [[11, 12], [11, 5], [21, 5], [21, 12]]); stroke('#24365c', 2, [[9, 20], [23, 20]]); }
      else if (name === 'equipment') poly(c, [[16, 3], [28, 8], [25, 23], [16, 30], [7, 23], [4, 8]]);
      else if (name === 'skills') poly('#ffd76a', [[16, 2], [20, 12], [30, 13], [22, 19], [25, 29], [16, 23], [7, 29], [10, 19], [2, 13], [12, 12]]);
      else if (name === 'quests') { poly('#f2e3bd', [[7, 4], [25, 4], [25, 28], [7, 28]]); for (const y of [11, 17, 23]) stroke('#7a4a2c', 2, [[11, y], [21, y]]); }
      else if (name === 'map') { poly('#8fd89a', [[3, 7], [12, 4], [20, 8], [29, 5], [29, 25], [20, 28], [12, 24], [3, 27]]); dot('#e8405c', 18, 15, 4); }
      else if (name === 'bestiary') { poly('#c58bff', [[5, 6], [15, 9], [16, 9], [27, 6], [27, 26], [16, 29], [5, 26]]); stroke('#141022', 1.5, [[16, 9], [16, 28]]); }
      else if (name === 'social') { dot(c, 11, 11, 5); dot('#8fe08a', 22, 12, 5); poly(c, [[2, 27], [5, 18], [17, 18], [20, 27]]); poly('#8fe08a', [[15, 28], [17, 20], [28, 20], [30, 28]]); }
      else if (name === 'settings') { for (const [y, x] of [[8, 20], [16, 10], [24, 18]]) { stroke(c, 3, [[4, y], [28, y]]); dot('#ffd76a', x, y, 4); } }
      else { poly(c, [[4, 4], [24, 4], [28, 8], [28, 28], [4, 28]]); poly('#141d35', [[9, 4], [22, 4], [22, 12], [9, 12]]); poly('#141d35', [[9, 18], [23, 18], [23, 28], [9, 28]]); }
    });
  }
};

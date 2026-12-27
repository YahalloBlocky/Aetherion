// More scenery: town walls and the things found in the wild.
(function () {
  const t = Aether.tiles;
  const prop = (name, w, h, dx, dy, paint) => t['p_' + name] = function () { return { dx, dy, image: this.make(w, h, paint) }; };
  prop('deadtree', 32, 42, -8, -26, (g, rect, oval) => {
    oval(g, '#0003', 16, 39, 10, 3); rect(g, '#2e2420', 13, 14, 6, 26); rect(g, '#5a4a40', 14, 15, 3, 24);
    for (const [x, y, dx, n] of [[13, 24, -1, 9], [18, 19, 1, 9], [14, 15, -1, 6], [17, 14, 1, 5]])
      for (let i = 0; i < n; i++) rect(g, i > n - 3 ? '#5a4a40' : '#2e2420', x + dx * i, y - i, 3, 2.5);
  });
  prop('mushroom', 16, 18, 0, -2, (g, rect, oval) => {
    oval(g, '#0003', 8, 16, 7, 2); rect(g, '#d8ccb0', 6, 9, 4, 7); oval(g, '#6a1f4a', 8, 8, 7.5, 5); oval(g, '#c0457a', 8, 7.5, 6.5, 4);
    for (const [x, y] of [[5, 6], [10, 7], [8, 4]]) rect(g, '#ffe0f0', x, y, 2, 1.5);
  });
  prop('herb', 16, 16, 0, 0, (g, rect, oval) => {
    oval(g, '#0003', 8, 14, 7, 2); for (const [x, y] of [[5, 10], [11, 10], [8, 8], [8, 12]]) oval(g, '#3f9142', x, y, 3, 2.5);
    for (const [x, y] of [[5, 6], [11, 7], [8, 4]]) { rect(g, '#2f6a34', x, y + 1, 0.5, 5); oval(g, '#a8e8ff', x, y, 1.8); rect(g, '#fff', x - 0.5, y - 0.5); }
  });
  prop('bones', 16, 14, 0, 2, (g, rect, oval) => {
    oval(g, '#e8e0cc', 5, 7, 3.5, 3); rect(g, '#2e2420', 3.5, 6, 1.5, 1.5); rect(g, '#2e2420', 6, 6, 1.5, 1.5);
    for (let i = 0; i < 9; i++) rect(g, '#d8cfb8', 6 + i, 6 + i * 0.6, 1.5, 1.5); rect(g, '#d8cfb8', 2, 11, 9, 1.5);
  });
  prop('campfire', 16, 22, 0, -6, (g, rect, oval) => {
    oval(g, '#ffb03a33', 8, 12, 8, 10); for (const x of [2, 6, 10, 13]) oval(g, '#70685e', x, 19, 2.5, 2);
    rect(g, '#5a3820', 2, 16, 12, 2.5); oval(g, '#ff6a2c', 8, 12, 4.5, 6); oval(g, '#ffd34d', 8, 14, 2.5, 3.5); rect(g, '#fff6c0', 7.5, 13, 1, 3);
  });
  prop('rampart', 16, 30, 0, -14, (g, rect) => {
    rect(g, '#3c3f4a', 0, 4, 16, 26); rect(g, '#9aa0ae', 0, 5, 16, 23); rect(g, '#c3c9d5', 0, 5, 16, 2);
    for (let y = 11; y < 28; y += 6) { rect(g, '#6f7787', 0, y, 16, 0.5); rect(g, '#6f7787', (y % 12 ? 5 : 11), y - 6, 0.5, 6); }
    for (const x of [1, 9]) { rect(g, '#3c3f4a', x, 0, 6, 6); rect(g, '#b9c1d0', x + 0.5, 0.5, 5, 5); }
  });
  prop('palisade', 16, 30, 0, -14, (g, rect) => {
    for (let x = 0; x < 16; x += 5.33) {
      rect(g, '#2e1c10', x, 5, 5.33, 25); rect(g, '#8a5a34', x + 0.5, 6, 4, 23); rect(g, '#b07a46', x + 1, 6, 1, 23);
      for (let i = 0; i < 4; i++) rect(g, '#b07a46', x + 2.5 - i * 0.7, 2 + i, 1 + i * 1.3, 1);
    }
    rect(g, '#3f2414', 0, 13, 16, 2.5);
  });
  prop('spikesdown', 16, 16, 0, 0, (g, rect, oval) => { rect(g, '#0004', 1, 1, 14, 14); for (const x of [4, 11]) for (const y of [4, 11]) oval(g, '#1b1420', x, y, 1.8); });
  prop('spikeswarn', 16, 16, 0, 0, (g, rect, oval) => { rect(g, '#ff3b3055', 1, 1, 14, 14); for (const x of [4, 11]) for (const y of [4, 11]) { oval(g, '#1b1420', x, y, 1.8); rect(g, '#d5dae4', x - 0.5, y - 2, 1, 2); } });
  prop('spikesup', 16, 20, 0, -4, (g, rect) => { rect(g, '#0004', 1, 5, 14, 14); for (const x of [4, 11]) for (const y of [8, 15]) for (let i = 0; i < 7; i++) rect(g, i < 2 ? '#fff' : '#9aa2b4', x - i * 0.25, y - 7 + i, 0.5 + i * 0.5, 1); });
  const lever = (lit) => (g, rect, oval) => {
    oval(g, '#0003', 8, 20, 7, 2); rect(g, '#3c3f4a', 3, 6, 10, 15); rect(g, '#80879a', 4, 7, 8, 13);
    oval(g, lit ? '#8ff6ff' : '#4a4452', 8, 12, 3, 3.5); if (lit) oval(g, '#8ff6ff44', 8, 12, 7, 8);
  };
  prop('rune', 16, 22, 0, -6, lever(false));
  prop('runelit', 16, 22, 0, -6, lever(true));
  prop('gate', 16, 30, 0, -14, (g, rect) => { rect(g, '#1b1420', 0, 0, 16, 30); for (const x of [2, 7, 12]) rect(g, '#8b93a3', x, 1, 2.5, 28); rect(g, '#f2cf6a', 0, 8, 16, 2); rect(g, '#f2cf6a', 0, 20, 16, 2); });
})();

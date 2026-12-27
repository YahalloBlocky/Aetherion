// The painted backdrop behind the title, loading and creation screens:
// a crystal castle over forests and a lake.
Aether.title = {
  draw() {
    const c = document.createElement('canvas');
    c.width = 480; c.height = 270;
    const g = c.getContext('2d'), noise = Aether.art.noise;
    const poly = (fill, points) => { g.fillStyle = fill; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
    const sky = g.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, '#141238'); sky.addColorStop(0.5, '#3b3a78'); sky.addColorStop(1, '#c98a9a');
    g.fillStyle = sky; g.fillRect(0, 0, 480, 270);
    for (let i = 0; i < 70; i++) { g.fillStyle = '#ffffffaa'; g.fillRect(noise(i, 1) * 480, noise(i, 2) * 90, 1, 1); }
    for (let i = 0; i < 90; i++) {   // clouds
      const x = noise(i, 3) * 480, y = 80 + noise(i, 4) * 70;
      Aether.art.oval(g, i % 3 ? '#b9a0d833' : '#f0c0d044', x, y, 10 + noise(i, 5) * 22, 4 + noise(i, 6) * 6);
    }
    poly('#7d9fd8', [[0, 190], [50, 120], [95, 160], [150, 105], [215, 175], [300, 130], [360, 165], [430, 100], [480, 150], [480, 270], [0, 270]]);
    // the moon, and two islands that float
    for (const [rad, fill] of [[30, '#bfe8ff18'], [23, '#bfe8ff30'], [16, '#eefaff']]) Aether.art.oval(g, fill, 418, 42, rad, rad);
    for (const [x, y] of [[411, 37], [423, 47], [421, 36]]) Aether.art.oval(g, '#c4dcef', x, y, 3, 3);
    for (const [x, y, w] of [[62, 72, 30], [448, 100, 20]]) {
      poly('#4a3a58', [[x - w, y], [x + w, y], [x + w * 0.35, y + w * 0.8], [x, y + w * 1.15], [x - w * 0.45, y + w * 0.6]]);
      Aether.art.oval(g, '#3f7a62', x, y, w, w * 0.22);
      poly('#d8c8b0', [[x - 5, y - 3], [x - 5, y - 15], [x, y - 21], [x + 5, y - 15], [x + 5, y - 3]]);
      g.fillStyle = '#aee4ff99'; g.fillRect(x + w * 0.4, y + 3, 2, w * 1.6);
    }
    // the castle on its rock
    const spire = (x, base, w, h) => {
      poly('#b9d6ff', [[x - w, base], [x - w, base - h * 0.6], [x, base - h], [x, base]]);
      poly('#7fa6e8', [[x, base], [x, base - h], [x + w, base - h * 0.6], [x + w, base]]);
      poly('#e8f6ff', [[x - w * 0.5, base - h * 0.6], [x, base - h * 1.18], [x, base - h * 0.75]]);
      g.fillStyle = '#4f74c8'; for (let y = base - h * 0.55; y < base - 4; y += 9) g.fillRect(x - 1, y, 2, 4);
    };
    poly('#5a78b0', [[282, 200], [318, 150], [430, 148], [468, 200]]);
    for (const [x, b, w, h] of [[318, 158, 8, 45], [430, 158, 8, 50], [338, 155, 10, 70], [408, 155, 10, 74], [357, 153, 11, 92], [392, 153, 11, 100], [375, 156, 14, 128]]) spire(x, b, w, h);
    poly('#cfe2ff', [[312, 165], [312, 146], [440, 146], [440, 165]]);
    for (let x = 314; x < 438; x += 9) { g.fillStyle = '#e8f6ff'; g.fillRect(x, 142, 5, 5); g.fillStyle = '#5a78b0'; g.fillRect(x + 1, 152, 3, 7); }
    // forests and lake
    poly('#2f6a6a', [[0, 185], [110, 170], [230, 205], [330, 190], [480, 180], [480, 270], [0, 270]]);
    g.fillStyle = '#4f9fe0'; g.beginPath(); g.ellipse(250, 228, 150, 22, 0, 0, 6.29); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = '#d8f4ffaa'; g.fillRect(130 + noise(i, 7) * 240, 215 + noise(i, 8) * 28, 8, 1); }
    for (let i = 0; i < 260; i++) {
      const x = noise(i, 9) * 480, y = 195 + noise(i, 10) * 80;
      if (Math.hypot((x - 250) / 165, (y - 228) / 28) < 1) continue;
      Aether.art.oval(g, ['#1f5a40', '#2c7a48', '#3f9450'][i % 3], x, y, 7 + noise(i, 11) * 7);
    }
    // broken columns in the foreground
    for (const [x, h] of [[24, 70], [52, 46], [436, 58], [462, 84]]) {
      g.fillStyle = '#6a5a72'; g.fillRect(x, 262 - h, 11, h);
      g.fillStyle = '#8a7a90'; g.fillRect(x, 262 - h, 4, h); g.fillRect(x - 3, 258 - h, 17, 6);
    }
    for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? '#ffe2a0cc' : '#aee4ffcc'; g.fillRect(noise(i, 12) * 480, 120 + noise(i, 13) * 140, 2, 2); }
    document.querySelectorAll('.screen').forEach(el => { el.style.backgroundImage = `url(${c.toDataURL()})`; });
  }
};

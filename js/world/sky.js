// Day and night. Everyone's clock is the same, so everyone sees the same sky.
// One full day is 24 real minutes: 3 morning, 10 day, 3 sunset, 8 night.
Aether.sky = {
  LENGTH: 24 * 60 * 1000,
  force: null, // set to 0..1 in the console to try a time of day
  time() { return this.force !== null ? this.force : (Date.now() % this.LENGTH) / this.LENGTH; },
  phase() { const t = this.time(); return t < 0.125 ? 'Morning' : t < 0.542 ? 'Day' : t < 0.667 ? 'Sunset' : 'Night'; },
  isNight() { return this.phase() === 'Night'; },

  // Color of the air: [time, r, g, b, strength], blended from one to the next.
  KEYS: [[0, 255, 170, 120, 0.22], [0.125, 255, 240, 200, 0], [0.52, 255, 240, 200, 0], [0.6, 255, 110, 60, 0.24], [0.69, 20, 30, 90, 0.5], [0.93, 14, 22, 76, 0.54], [1, 255, 170, 120, 0.22]],
  tint() {
    const t = this.time(), k = this.KEYS, i = k.findIndex((key, n) => n && t <= key[0]), a = k[i - 1], b = k[i], f = (t - a[0]) / (b[0] - a[0]);
    return a.map((v, n) => v + (b[n] - v) * f).slice(1);
  },

  // Darken the picture, then let lamps and campfires glow through.
  draw(g, map, camX, camY, view, px, py) {
    const [r, gr, b, a] = this.tint();
    if (a < 0.01) return;
    g.fillStyle = `rgba(${r | 0},${gr | 0},${b | 0},${a})`;
    g.fillRect(camX, camY, view.width, view.height);
    const dark = Math.max(0, Math.min(1, (this.time() - 0.6) / 0.1)) * (this.time() < 0.98 ? 1 : 0.4);
    if (!dark) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const glow = (x, y, radius, color) => {
      if (x < camX - radius || y < camY - radius || x > camX + view.width + radius || y > camY + view.height + radius) return;
      const light = g.createRadialGradient(x, y, 2, x, y, radius);
      light.addColorStop(0, color); light.addColorStop(1, '#0000');
      g.fillStyle = light; g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    g.globalAlpha = dark;
    for (const l of map.lights || []) glow(l.x, l.y, l.r, '#6a4a14');
    glow(px, py - 12, 46, '#2a2410'); // your own lantern
    g.restore();
  }
};

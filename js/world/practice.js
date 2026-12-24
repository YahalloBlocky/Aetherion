// A training post with a low swinging pole: jump over it, like a boss's leg sweep.
Aether.Sweeper = class {
  constructor(x, y) {
    this.x = x; this.y = y; this.length = 38;
    this.reset();
  }
  reset() { this.angle = 0; this.streak = 0; this.wasUnder = false; this.hitTime = 0; }

  update(dt, player) {
    this.angle = (this.angle + 2.4 * dt) % (Math.PI * 2);
    this.hitTime = Math.max(0, this.hitTime - dt);
    // Distance from the player's feet to the pole (a line from the post outwards).
    const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
    const px = player.x - this.x, py = player.y - 3 - this.y;
    const along = Math.max(6, Math.min(this.length, px * cos + py * sin));
    const under = Math.hypot(px - cos * along, py - sin * along) < 6;
    if (under && player.z < 5 && !this.hitTime) {
      this.hitTime = 0.6; this.streak = 0;
    } else if (!under && this.wasUnder && !this.hitTime) this.streak++;
    this.wasUnder = under;
  }

  draw(g) {
    const { rect } = Aether.art;
    for (let d = 2; d <= this.length; d += 2) {
      const x = Math.round(this.x + Math.cos(this.angle) * d), y = Math.round(this.y + Math.sin(this.angle) * d);
      rect(g, '#0003', x - 1, y, 3, 2);
      rect(g, this.hitTime ? '#e4483c' : '#8a5a34', x - 1, y - 4, 3, 3);
    }
    rect(g, '#221a24', this.x - 4, this.y - 10, 8, 12);
    rect(g, '#b07a46', this.x - 3, this.y - 9, 6, 10);
    g.font = '7px monospace'; g.textAlign = 'center'; g.fillStyle = '#fff';
    g.fillText(this.hitTime ? 'Hit!' : 'Jumped: ' + this.streak, this.x, this.y - 14);
    g.textAlign = 'left';
  }
};

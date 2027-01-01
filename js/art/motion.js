// Life in between the drawn frames: breathing, a bounce in each step, and monster
// poses that crouch, lunge and hop. Everything is anchored at the feet.
Aether.motion = {
  // A person standing or walking. step = distance walked, for a bounce that matches the feet.
  person(g, image, x, y, walking, step, seed = 0) {
    const t = performance.now() / 1000 + seed;
    const hop = walking ? Math.abs(Math.sin(step * Math.PI / 12)) * 0.9 : 0;
    const breath = walking ? 0 : Math.sin(t * 2.4) * 0.012;
    g.save();
    g.translate(x, y - hop);
    g.scale(1 - breath * 0.6, 1 + breath);
    Aether.sprites.place(g, image, 0, 0);
    g.restore();
  },

  // Called inside the monster's own drawing space (feet at 0,0, facing +x).
  monster(g, m) {
    const now = performance.now() / 1000;
    const s = m.motion || (m.motion = { x: m.x, y: m.y, at: now, born: now, step: 0, walk: 0, state: m.state, since: now });
    const dt = Math.min(0.1, now - s.at), moved = Math.hypot(m.x - s.x, m.y - s.y);
    if (now - s.at > 0.5) s.born = now; // came into view again
    s.step += Math.min(moved, 8); s.x = m.x; s.y = m.y; s.at = now;
    s.walk += ((moved > dt * 6 ? 1 : 0) - s.walk) * Math.min(1, dt * 10); // eases in and out
    if (m.state !== s.state) { s.was = s.state; s.state = m.state; s.since = now; }
    let sx = 1, sy = 1, dx = 0, dy = 0, lean = 0;

    const breath = Math.sin(now * 2.6 + m.i) * 0.025 * (1 - s.walk);
    sy += breath; sx -= breath * 0.7;

    const stride = s.step * Math.PI / Math.max(9, m.r * 1.2), air = Math.abs(Math.sin(stride)) * s.walk;
    dy -= air * 2.6;
    sy += (air - 0.5 * s.walk) * 0.08; sx -= (air - 0.5 * s.walk) * 0.08;
    lean += Math.sin(stride) * 0.05 * s.walk;

    const held = now - s.since;
    if (m.state === 'windup') { // gather strength, trembling just before the blow
      const a = m.t.attacks[m.attack] || m.t.attacks[0], done = Math.max(0, Math.min(1, 1 - m.timer / a.windup));
      const e = done * done * (3 - 2 * done);
      sx += 0.14 * e; sy -= 0.14 * e; dx -= 3.5 * e; lean -= 0.09 * e;
      if (done > 0.65) dx += Math.sin(now * 55) * 0.7;
    } else if (m.state === 'strike' || (m.state === 'recover' && s.was === 'windup' && held < 0.28)) {
      const e = m.state === 'strike' ? 1 : Math.sin(Math.PI * held / 0.28);
      dx += 6 * e; sx += 0.16 * e; sy -= 0.1 * e; lean += 0.12 * e;
    }

    const age = (now - s.born) / 0.35;
    if (age < 1) { const k = 0.3 + 0.7 * age + Math.sin(age * Math.PI) * 0.18; sx *= k; sy *= k; }

    g.translate(dx, dy);
    g.rotate(lean);
    g.scale(sx, sy);
  }
};

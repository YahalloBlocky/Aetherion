// Draws the creatures from species.js. Each body shape is one function, colored
// by the species: [main, light, accent]. Features add horns, tusks, crowns...
Aether.bodies = {
  draw(g, m, t, bob) {
    const { rect, oval } = Aether.art, [c, light, acc] = m.t.colors, ink = '#1b1420', f = m.t.feature;
    const tint = x => m.hurt > 0 ? '#ffffff' : x;
    const O = (x, a, b, rx, ry) => oval(g, tint(x), a, b, rx, ry), R = (x, a, b, w, h) => rect(g, tint(x), a, b, w, h);
    const ball = (x, y, rx, ry, main = c, hi = light) => { oval(g, ink, x, y, rx + 1, ry + 1); O(main, x, y, rx, ry); O(hi, x - rx * 0.3, y - ry * 0.35, rx * 0.45, ry * 0.4); };
    const limb = (x, y, h, color = c) => { R(ink, x - 0.5, y - 0.5, 4.5, h + 1); R(color, x, y, 3.5, h); };
    const eyes = (x, y, color = acc) => { R(ink, x - 0.5, y - 0.5, 3.5, 3); R(color, x, y, 2.5, 2); R(ink, x + 4.5, y - 0.5, 3, 3); R(color, x + 5, y, 2, 2); };
    const spike = (x, y, h, color) => { for (let i = 0; i < h; i++) { const w = 0.8 + i * 0.55; R(ink, x - w / 2 - 0.5, y - h + i, w + 1, 1); R(color, x - w / 2, y - h + i, w, 1); } };
    let head = [9, -17]; // where hats and horns go

    if (m.t.body === 'beast') {
      const walk = m.state === 'chase' || m.state === 'wander' ? Math.sin(t * 12) : 0;
      [-9, -4, 3, 7].forEach((x, i) => limb(x, -7 + (i % 2 ? walk : -walk) * 0.5, 7));
      ball(-1, -11, 10.5, 7);
      ball(-12, -13 + bob, 3, 3);
      ball(9, -15 + bob, 6.5, 6); ball(14, -13 + bob, 3.5, 3);
      for (const x of [5, 10]) { R(ink, x, -24 + bob, 3.5, 5); R(c, x + 0.5, -23 + bob, 2.5, 3.5); }
      eyes(8, -18 + bob); R(ink, 16.5, -14 + bob, 1.5, 1.5);
      head = [9, -21 + bob];
      if (f === 'tusks') for (const x of [12, 16]) { R(acc, x, -11 + bob, 1.5, 4); R(acc, x + 1, -12 + bob, 1.5, 2); }
      if (f === 'ears') for (const x of [5, 10]) { R(ink, x - 0.5, -33 + bob, 4.5, 12); R(c, x, -32 + bob, 3.5, 10); R(acc, x + 1, -30 + bob, 1.5, 7); }
      if (f === 'mane') for (let i = 0; i < 6; i++) spike(-4 + i * 2.6, -16 - (i % 2) * 2, 6, acc);
      if (f === 'frog') { for (const x of [7, 12]) { ball(x, -22 + bob, 3, 3); R(ink, x, -23 + bob, 2, 2.5); R(acc, x, -23 + bob, 2, 1); } R(ink, 8, -11 + bob, 10, 1); }
    } else if (m.t.body === 'humanoid') {
      limb(-5, -6, 6, light); limb(2, -6, 6, light);
      ball(0, -12, 7, 7);
      const reach = m.state === 'windup' ? -6 : m.state === 'recover' ? 4 : 0;
      limb(-10, -16, 8); limb(7, -16 + reach * 0.5, 8);
      ball(1, -24 + bob, 7, 6.5, light, '#ffffff66');
      head = [1, -30 + bob];
      if (f === 'hood' || f === 'claws') { ball(0, -28 + bob, 7.5, 4); if (f === 'claws') for (const x of [-6, 4]) spike(x + 1, -28 + bob, 7, c); }
      eyes(1, -25 + bob, f === 'claws' || f === 'wraps' ? acc : ink);
      if (f === 'wraps') for (let y = -28; y < -6; y += 4.5) R('#0003', -7, y + bob, 15, 0.8);
      if (f === 'claws') for (const x of [-11, 8]) for (let i = 0; i < 3; i++) R(acc, x + i * 1.5, -8, 0.8, 3);
      else { R(ink, 10.5, -24 + reach, 3, 18); R('#d5dae4', 11, -23 + reach, 2, 12); R(acc, 9, -11 + reach, 6, 1.5); }
    } else if (m.t.body === 'flyer') {
      const flap = Math.sin(t * 13) * 6, y = -22 + bob;
      for (const s of [-1, 1]) for (let i = 1; i < 10; i++) { R(ink, s * i * 1.8 - 1.2, y - 2 - flap * i / 9, 3, 10 - i * 0.6); R(i % 3 ? light : c, s * i * 1.8 - 0.6, y - 1 - flap * i / 9, 1.8, 8 - i * 0.6); }
      ball(0, y + 2, 5.5, 7);
      ball(1, y - 6, 4.5, 4);
      eyes(-1, y - 7);
      for (const x of [-3, 2]) R(ink, x, y + 9, 1.5, 4);
      head = [1, y - 9];
    } else if (m.t.body === 'plant') {
      for (let i = 0; i < 5; i++) { const x = -10 + i * 5; R(ink, x - 0.5, -5, 3.5, 6); R(c, x, -5 + Math.sin(t * 5 + i), 2.5, 5); }
      ball(0, -12, 8, 8, acc === '#ffcc33' ? c : '#3f7a3a', '#8cbc5a');
      ball(1, -22 + bob, 12, 8);
      for (const [x, y] of [[-6, -25], [2, -27], [8, -23], [-2, -20]]) O(light, x, y + bob, 2.2, 1.6);
      eyes(-1, -15, '#fff6c0'); R(ink, -1, -10, 8, 1.5);
      head = [1, -29 + bob];
      if (f === 'thorns') for (const x of [-10, -4, 4, 10]) spike(x, -26 + bob + Math.abs(x) * 0.3, 7, acc);
    } else if (m.t.body === 'wraith') {
      const y = -20 + bob * 2;
      oval(g, acc + '22', 0, y, 17, 19);
      for (let i = 0; i < 5; i++) { const x = -8 + i * 4; for (let j = 0; j < 9; j++) R(j > 6 ? light : c, x + Math.sin(t * 4 + i + j * 0.5) * 1.5, y + 3 + j * 1.6, 3.5 - j * 0.3, 2); }
      ball(0, y, 9, 10);
      for (const s of [-1, 1]) ball(s * 11, y + 3 + Math.sin(t * 3 + s) * 2, 3, 3);
      ball(1, y - 8, 6.5, 6); oval(g, ink, 2.5, y - 7, 4.5, 4);
      eyes(0, y - 9);
      head = [1, y - 13];
    } else if (m.t.body === 'serpent') {
      for (let i = 11; i >= 0; i--) { const x = 6 - i * 3.2, y = -6 + Math.sin(t * 5 + i * 0.7) * 2.5; ball(x, y, 5.5 - i * 0.32, 5 - i * 0.3); }
      for (let i = 0; i < 3; i++) ball(9 + i * 2, -10 - i * 5 + bob, 5.5, 5.5);
      ball(15, -23 + bob, 7, 5.5); ball(20, -21 + bob, 4, 3);
      eyes(13, -26 + bob); if (Math.sin(t * 6) > 0.4) R('#ff4d6a', 23, -20 + bob, 5, 1);
      head = [15, -28 + bob];
      if (f === 'crystals') for (let i = 0; i < 6; i++) spike(4 - i * 6, -9 - (i < 2 ? 4 : 0), 9, acc);
    } else if (m.t.body === 'bug') {
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const x = s * (6 + i * 2.4), lift = Math.sin(t * 11 + i + s) * 1.5; R(ink, x - 1, -9 + lift - i * 0.6, 2, 9 - lift); R(c, x - 0.5, -9 + lift - i * 0.6, 1, 8 - lift); }
      ball(-3, -13, 11, 9);
      R('#0004', -3, -21, 0.8, 16);
      ball(9, -11 + bob, 6, 5);
      eyes(8, -13 + bob); for (const x of [12, 15]) R(ink, x, -7 + bob, 1.5, 4);
      head = [9, -16 + bob];
      if (f === 'legs') { ball(-7, -17, 7, 6); O(acc, -7, -18, 2.5, 3.5); for (const x of [7, 10, 13]) R(acc, x, -15 + bob, 1, 1); }
      if (f === 'crystals') for (const [x, h] of [[-10, 9], [-4, 13], [2, 10]]) spike(x, -18, h, acc);
      if (!f) { O(acc, -5, -15, 3, 2); R(ink, 13, -18 + bob, 1.5, 6); R(ink, 17, -20 + bob, 1.5, 4); }
    } else if (m.t.body === 'golem') {
      for (const x of [-9, 2]) { R(ink, x, -9, 8, 9); R(c, x + 1, -8, 6, 7); }
      const lift = m.state === 'windup' ? -8 : 0;
      ball(-12, -14 + lift, 5, 6.5); ball(0, -17, 11, 10); ball(12, -14 + lift, 5, 6.5);
      ball(1, -29 + bob, 6, 5);
      eyes(-1, -30 + bob);
      R(acc, -2, -20, 3, 6); R('#fff', -1, -19, 1, 3);
      head = [1, -33 + bob];
    } else { // elemental: a floating heart of fire, frost or light
      const y = -16 + bob * 2;
      oval(g, light + '33', 0, y, 15, 15);
      for (let i = 0; i < 6; i++) { const a = t * 2 + i * 1.047; spike(Math.cos(a) * 11, y + Math.sin(a) * 8 + 3, 6, i % 2 ? c : light); }
      ball(0, y, 7.5, 8);
      O(acc, 0, y + 2, 3.5, 3.5);
      eyes(-2, y - 3, ink);
      head = [0, y - 9];
    }
    if (f === 'horns') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) R(i > 3 ? '#fff' : acc, head[0] + s * (2 + i), head[1] - i * 1.4, 2.5, 2.5);
    if (f === 'crown') { R(ink, head[0] - 7, head[1] - 3, 14, 5); R('#ffd34d', head[0] - 6, head[1] - 2, 12, 3); for (const x of [-6, -1, 4]) spike(head[0] + x + 1, head[1] - 1, 6, '#ffd34d'); }
    if (m.t.boss && m.hp < m.maxHp / 2) oval(g, acc + '33', 0, -18, 24 + Math.sin(t * 8) * 2, 22);
  }
};

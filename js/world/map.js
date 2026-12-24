// The test map: ground tiles, solid objects and collision checks.
// To add a map, write another function like createTestMap().
Aether.createTestMap = function () {
  const T = Aether.config.TILE, W = 60, H = 44;
  const ground = Array.from({ length: H }, () => Array(W).fill('grass'));
  const solid = Array.from({ length: H }, () => Array(W).fill(0));
  const objects = []; // things drawn in front of or behind the player

  const paint = (type, x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ground[j][i] = type;
  };
  const block = (x, y, w = 1, h = 1) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j][i] = 1;
  };

  paint('path', 2, 21, 56, 3);
  paint('path', 28, 6, 3, 32);
  paint('cobble', 23, 17, 13, 11);           // village square
  paint('water', 40, 29, 14, 9);
  paint('water', 43, 27, 8, 2);
  paint('path', 45, 29, 2, 5);             // a little pier
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (ground[y][x] === 'water') block(x, y);
    else if (ground[y][x] === 'grass' && Aether.art.noise(x, y, 3) > 0.94) ground[y][x] = 'flower';
  }

  const images = {
    tree: Aether.tiles.tree(), rock: Aether.tiles.rock(),
    red: Aether.tiles.house('#c4524a', '#8f332f'),
    blue: Aether.tiles.house('#4f74b8', '#33508a'),
    green: Aether.tiles.house('#4f9a7a', '#2f6d55')
  };

  // Fountain in the middle of the square.
  objects.push({ image: Aether.tiles.fountain(), x: 28 * T, y: 26 * T - 52, baseY: 26 * T - 3 });
  block(28, 24, 3, 2);
  const lamp = Aether.tiles.lamp(), bush = Aether.tiles.bush();
  for (const [x, y] of [[23, 17], [35, 17], [23, 27], [35, 27]]) {
    block(x, y);
    objects.push({ image: lamp, x: x * T, y: (y + 1) * T - 33, baseY: (y + 1) * T - 2 });
  }
  for (const [x, y] of [[22, 19], [22, 20], [22, 25], [36, 19], [36, 25], [36, 26], [24, 16], [34, 16]]) {
    block(x, y);
    objects.push({ image: bush, x: x * T, y: y * T, baseY: (y + 1) * T - 2 });
  }

  // Low obstacles (value 2) block walking but not jumping.
  const [fence, fg] = Aether.art.canvas(16, 16);
  Aether.art.rect(fg, '#0003', 0, 13, 16, 2);
  for (const x of [2, 11]) { Aether.art.rect(fg, '#4a3022', x, 4, 4, 11); Aether.art.rect(fg, '#b07a46', x + 1, 5, 2, 9); }
  for (const y of [7, 11]) Aether.art.rect(fg, '#8a5a34', 0, y, 16, 2);
  const addFence = (x, y) => {
    solid[y][x] = 2;
    objects.push({ image: fence, x: x * T, y: y * T, baseY: (y + 1) * T - 3, low: true });
  };
  for (let x = 25; x <= 33; x++) addFence(x, 10);          // across the north path
  for (let x = 24; x <= 34; x++) { ground[34][x] = 'water'; solid[34][x] = 2; } // narrow stream

  // baseY is the object's "feet": used to decide what is drawn in front.
  const house = (img, x, y) => {
    objects.push({ image: images[img], x: x * T, y: (y - 2) * T + 8, baseY: (y + 3) * T });
    block(x, y, 5, 3);
    paint('path', x + 2, y + 3, 1, 1);
  };
  house('red', 18, 14); house('blue', 35, 14); house('green', 18, 28);
  paint('path', 20, 17, 3, 1); paint('path', 36, 17, 1, 4); paint('path', 20, 31, 8, 1);

  const tree = (x, y) => {
    if (solid[y][x] || ground[y][x] !== 'grass' && ground[y][x] !== 'flower') return;
    block(x, y);
    objects.push({ image: images.tree, x: x * T - 8, y: (y + 1) * T - 39, baseY: (y + 1) * T - 3 });
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const border = x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
    const forest = x < 14 && (y < 18 || y > 26) && Aether.art.noise(x, y) > 0.72;
    if (border) { if ((x + y) % 2 === 0 || x === 0 || y === 0 || x === W - 1 || y === H - 1) tree(x, y); block(x, y); }
    else if (forest) tree(x, y);
  }
  for (const [x, y] of [[44, 9], [45, 9], [50, 14], [48, 6], [38, 34], [25, 36], [26, 36], [54, 19]]) {
    block(x, y);
    objects.push({ image: images.rock, x: x * T, y: y * T, baseY: (y + 1) * T - 2 });
  }

  // Paint the ground once into one big picture, which is much faster than every frame.
  const [picture, g] = Aether.art.canvas(W * T, H * T);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) Aether.tiles.ground(g, ground[y][x], x, y, x * T, y * T);

  return {
    ground, solid, objects, picture,
    pixelWidth: W * T, pixelHeight: H * T,
    spawn: { x: 29.5 * T, y: 22 * T },
    // Does a box (given by its edges) touch a solid tile or leave the map?
    isBlocked(left, top, right, bottom, airborne) {
      for (let y = Math.floor(top / T); y <= Math.floor((bottom - 0.001) / T); y++)
        for (let x = Math.floor(left / T); x <= Math.floor((right - 0.001) / T); x++)
          if (x < 0 || y < 0 || x >= W || y >= H || solid[y][x] === 1 || (solid[y][x] === 2 && !airborne)) return true;
      return false;
    }
  };
};

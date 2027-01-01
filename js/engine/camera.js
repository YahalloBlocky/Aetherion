// Smoothly follows a target and never shows anything outside the map.
Aether.camera = {
  x: 0, y: 0,

  clamp(value, viewSize, mapSize) {
    if (mapSize <= viewSize) return (mapSize - viewSize) / 2;
    return Math.max(0, Math.min(mapSize - viewSize, value));
  },

  follow(target, view, map, dt, snap) {
    const goalX = this.clamp(target.x - view.width / 2, view.width, map.pixelWidth);
    const goalY = this.clamp(target.y - 8 - view.height / 2, view.height, map.pixelHeight); // room for the buttons at the bottom edge
    const t = snap ? 1 : 1 - Math.exp(-Aether.config.CAMERA_SHARPNESS * dt);
    this.x += (goalX - this.x) * t;
    this.y += (goalY - this.y) * t;
  }
};

// How tough monsters are. Your gear and stats grow quickly, so monsters grow with their level.
(function () {
  for (const t of Object.values(Aether.monsterTypes)) {
    const L = t.level;
    t.hp = Math.round(t.hp * (1 + L * 0.06) * (t.boss ? 1.6 : 1));
    for (const a of t.attacks) a.damage = Math.round(a.damage * (1 + Math.max(0, L - 5) * (t.boss ? 0.045 : 0.03)));
  }
})();

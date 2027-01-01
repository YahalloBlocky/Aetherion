// Things in the world you can collect from. Stand next to one and press the button.
// A chest, crate or ore vein fills up again after a few minutes.
Aether.gathering = {
  // gold: [least, most]. drops: [item, chance, amount]
  KINDS: {
    chest: { verb: 'Open chest', minutes: 10, gold: [30, 80], drops: [['potion', 1, 1], ['ether', 0.4, 1], ['dew_ring', 0.04, 1]] },
    crate: { verb: 'Search crate', minutes: 5, gold: [3, 12], drops: [['potion', 0.2, 1]] },
    barrel: { verb: 'Search barrel', minutes: 5, gold: [2, 10], drops: [['ether', 0.2, 1]] },
    ore: { verb: 'Mine ore', minutes: 3, drops: [['iron_ore', 1, 1], ['iron_ore', 0.3, 1]] },
    crystal: { verb: 'Mine crystal', minutes: 3, drops: [['ether', 0.6, 1], ['iron_ore', 0.5, 1]] },
    herb: { verb: 'Pick herbs', minutes: 4, drops: [['potion', 0.45, 1]] },
    mushroom: { verb: 'Pick mushrooms', minutes: 4, drops: [['ether', 0.4, 1]] },
    bones: { verb: 'Search bones', minutes: 5, gold: [4, 18], drops: [['iron_ore', 0.2, 1]] }
  },
  ready(node) { const d = Aether.progress.data; return !d || !(d.nodes[node.key] > Date.now()); },

  collect(node) {
    const kind = this.KINDS[node.kind], P = Aether.progress, J = Aether.journal;
    if (!this.ready(node)) {
      const minutes = Math.ceil((P.data.nodes[node.key] - Date.now()) / 60000);
      return J.toast('Nothing left here. Come back in about ' + minutes + ' min.');
    }
    const found = {};
    if (kind.gold) found.gold = Math.round(kind.gold[0] + Math.random() * (kind.gold[1] - kind.gold[0]));
    for (const [item, chance, n] of kind.drops) if (Math.random() < chance) found[item] = (found[item] || 0) + n;
    for (const [item, n] of Object.entries(found)) P.add(item, n);
    Aether.audio.play(node.kind === 'ore' || node.kind === 'crystal' ? 'mine' : 'chest');
    P.data.nodes[node.key] = Date.now() + kind.minutes * 60000;
    const list = Object.entries(found).map(([item, n]) => item === 'gold' ? n + ' gold' : Aether.items[item].name + (n > 1 ? ' x' + n : ''));
    J.toast(list.length ? 'You got ' + list.join(', ') : 'You found nothing this time.');
    P.changed(true);
  }
};

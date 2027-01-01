// The "Choose your class" screen. done(id) is called with the chosen class.
Aether.classPicker = {
  open(done) {
    const $ = id => document.getElementById(id);
    let chosen = 'warrior';
    const show = () => {
      const c = Aether.classes[chosen];
      for (const b of $('class-list').children) b.classList.toggle('on', b.dataset.id === chosen);
      $('class-detail').innerHTML = `<b>${c.name} · ${Aether.items[c.weapon].name}</b><span>${c.role}</span>
        <span>${c.skills.map(id => `<b style="color:${Aether.skills[id].color}">${Aether.skills[id].name}</b>: ${Aether.skills[id].desc}`).join('<br>')}</span>`;
      $('class-ok').textContent = 'Play as ' + c.name;
    };
    $('class-list').replaceChildren(...Object.values(Aether.classes).map(c => {
      const b = document.createElement('button');
      b.type = 'button'; b.dataset.id = c.id;
      b.append(Aether.sprites.frame({ ...Aether.defaultAppearance, ...c.look, gw: c.weapon, cls: Object.keys(Aether.classes).find(k => Aether.classes[k] === c) }, 'down', 0), c.name);
      b.onclick = () => { chosen = c.id; show(); };
      return b;
    }));
    $('class-ok').onclick = () => done(chosen);
    $('class-back').onclick = () => Aether.screens.showTitle();
    show();
    Aether.screens.show('class');
  }
};

// One way to listen for a press on anything.
//
// Fingers use raw TOUCH events: when a phone browser thinks two fingers are a gesture it
// cancels "pointer" events, but touch events keep coming. The mouse uses pointer events.
Aether.pointers = {
  bind(el, { down, move, up }) {
    const touch = (name, fn, ok) => el.addEventListener(name, e => {
      if (e.cancelable) e.preventDefault(); // no zoom, scroll or long-press menu
      for (const t of e.changedTouches)
        fn({ pointerId: 'touch' + t.identifier, clientX: t.clientX, clientY: t.clientY, button: 0 }, ok);
    }, { passive: false });
    touch('touchstart', down);
    touch('touchmove', move);
    touch('touchend', up, true);
    touch('touchcancel', up, false);

    const mouse = (name, fn, ok) => el.addEventListener(name, e => {
      if (e.pointerType !== 'mouse') return;
      if (name === 'pointerdown') {
        e.preventDefault();
        if (e.button > 0) return;
        try { el.setPointerCapture(e.pointerId); } catch { /* already released */ }
      }
      fn(e, ok);
    });
    mouse('pointerdown', down);
    mouse('pointermove', move);
    mouse('pointerup', up, true);
    mouse('pointercancel', up, false);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
};

// A voice for every skill, sounds where skills land, monster cries and
// place ambience. All made by code, on top of audio.js.
(function () {
  const A = Aether.audio;
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };

  // What a skill is made of decides how it sounds.
  A.element = function (s) {
    const n = (s.id + ' ' + s.name).toLowerCase();
    if (s.heal) return 'heal';
    if (s.shield || s.guard) return 'ward';
    if (s.boost || s.rush || s.taunt) return 'buff';
    if (/fire|flame|meteor|ember|burn/.test(n)) return 'fire';
    if (/frost|ice|glacial|snow/.test(n)) return 'ice';
    if (/lightning|thunder|shock|storm|volt/.test(n)) return 'lightning';
    if (/holy|light|smite|sanct|radiant|aegis/.test(n)) return 'holy';
    if (/star|arcane|glyph|page|spark|bolt/.test(n) && s.magic) return 'arcane';
    return s.magic ? 'arcane' : 'steel';
  };
  const ELEMENTS = {
    heal:   { cast: (a, o, t, f) => [1, 1.25, 1.5, 2].forEach((m, i) => a.tone(o, t + i * 0.07, f * m, 0.35, { type: 'sine', gain: 0.16 })), hit: (a, o, t, f) => a.tone(o, t, f * 2, 0.2, { type: 'sine', gain: 0.1 }) },
    ward:   { cast: (a, o, t, f) => { a.tone(o, t, f / 2, 0.45, { type: 'triangle', gain: 0.22 }); a.tone(o, t + 0.05, f * 1.5, 0.4, { type: 'sine', gain: 0.1 }); }, hit: (a, o, t, f) => a.tone(o, t, f, 0.12, { type: 'triangle', gain: 0.12 }) },
    buff:   { cast: (a, o, t, f) => { a.tone(o, t, f / 2, 0.3, { type: 'sawtooth', gain: 0.1, to: f * 1.5 }); a.hiss(o, t, 0.3, { from: 400, to: 3000, gain: 0.12 }); }, hit: (a, o, t, f) => a.tone(o, t, f / 2, 0.1, { type: 'square', gain: 0.08 }) },
    fire:   { cast: (a, o, t, f) => { a.hiss(o, t, 0.4, { from: 200, to: 1600, gain: 0.35, type: 'lowpass', attack: 0.06 }); a.tone(o, t, f / 3, 0.3, { type: 'sawtooth', gain: 0.08, to: f }); }, hit: (a, o, t, f) => { a.hiss(o, t, 0.3, { from: 1800, to: 120, gain: 0.4, type: 'lowpass' }); a.tone(o, t, f / 5, 0.25, { type: 'sine', gain: 0.25, to: 35 }); } },
    lightning: { cast: (a, o, t, f) => { for (let i = 0; i < 4; i++) a.hiss(o, t + i * 0.035, 0.05, { from: 3000 + i * 1500, gain: 0.3, q: 7 }); a.tone(o, t, f * 6, 0.18, { type: 'sawtooth', gain: 0.07, to: f }); }, hit: (a, o, t, f) => { a.hiss(o, t, 0.22, { from: 8000, to: 300, gain: 0.45 }); a.tone(o, t, f / 3, 0.2, { type: 'square', gain: 0.14, to: 30 }); } },
    ice:    { cast: (a, o, t, f) => [3, 4, 5.3].forEach((m, i) => a.tone(o, t + i * 0.04, f * m, 0.22, { type: 'triangle', gain: 0.09 })), hit: (a, o, t, f) => { a.hiss(o, t, 0.18, { from: 7000, to: 3000, gain: 0.25, q: 4 }); a.tone(o, t, f * 4, 0.1, { type: 'triangle', gain: 0.1, to: f * 2 }); } },
    holy:   { cast: (a, o, t, f) => [1, 1.5, 2, 3].forEach(m => a.tone(o, t, f * m, 0.5, { type: 'sine', gain: 0.09, attack: 0.08 })), hit: (a, o, t, f) => { a.tone(o, t, f * 3, 0.3, { type: 'sine', gain: 0.14 }); a.hiss(o, t, 0.12, { from: 5000, gain: 0.14 }); } },
    arcane: { cast: (a, o, t, f) => { a.tone(o, t, f, 0.28, { type: 'sine', gain: 0.2, to: f * 2.6 }); a.tone(o, t + 0.03, f * 1.5, 0.25, { type: 'square', gain: 0.04, to: f * 4 }); }, hit: (a, o, t, f) => { a.tone(o, t, f * 2, 0.18, { type: 'sine', gain: 0.18, to: f / 2 }); a.hiss(o, t, 0.12, { from: 2500, to: 600, gain: 0.2 }); } },
    steel:  { cast: (a, o, t, f) => { a.tone(o, t + 0.03, f * 2, 0.14, { type: 'triangle', gain: 0.1, to: f }); a.hiss(o, t, 0.14, { from: f * 3, to: f * 9, gain: 0.2, q: 2 }); }, hit: (a, o, t, f) => { a.hiss(o, t, 0.1, { from: f * 6, to: f, gain: 0.3 }); a.tone(o, t, f / 2, 0.08, { type: 'square', gain: 0.08, to: f / 4 }); } }
  };
  A.pitch = id => 220 * 2 ** ((hash(id) % 15) / 12);

  // Each skill: a cast and an impact of its own (element plus its own pitch).
  for (const s of Object.values(Aether.skills)) {
    const e = ELEMENTS[A.element(s)], f = A.pitch(s.id);
    A.SOUNDS['cast_' + s.id] = (a, o, t) => e.cast(a, o, t, f);
    A.SOUNDS['hit_' + s.id] = (a, o, t) => e.hit(a, o, t, f);
  }
  A.skill = function (id, weapon) {
    const s = Aether.skills[id];
    if (!s) return this.play(id);
    if (s.magic === false || this.element(s) === 'steel') this.play(Aether.weapons[weapon] ? weapon : 'sword');
    this.play('cast_' + id, 0.08);
  };

  Object.assign(A.SOUNDS, {
    heal: (a, o, t) => ELEMENTS.heal.cast(a, o, t, 440),
    buff: (a, o, t) => ELEMENTS.buff.cast(a, o, t, 392),
    debuff: (a, o, t) => { a.tone(o, t, 520, 0.3, { type: 'square', gain: 0.08, to: 110 }); a.tone(o, t + 0.08, 390, 0.25, { type: 'square', gain: 0.06, to: 90 }); },
    whiff: (a, o, t) => a.tone(o, t, 180, 0.12, { type: 'triangle', gain: 0.09, to: 120 }),
    impact: (a, o, t) => a.hiss(o, t, 0.07, { from: 900, to: 300, gain: 0.2 }),
    coin: (a, o, t) => { a.tone(o, t, 1568, 0.06, { gain: 0.07 }); a.tone(o, t + 0.05, 2093, 0.12, { gain: 0.07 }); },
    rare: (a, o, t) => [1047, 1319, 1568, 2093].forEach((f, i) => a.tone(o, t + i * 0.08, f, 0.35, { type: 'triangle', gain: 0.14 })),
    phase: (a, o, t) => { a.tone(o, t, 70, 1.2, { type: 'sawtooth', gain: 0.22, to: 150, attack: 0.2 }); a.hiss(o, t, 1.2, { from: 200, to: 1800, gain: 0.3, attack: 0.3 }); },
    clang: (a, o, t) => [880, 1420, 2310].forEach(f => a.tone(o, t, f, 0.22, { type: 'triangle', gain: 0.08 })),
    murmur: (a, o, t) => { for (let i = 0; i < 4; i++) a.hiss(o, t + i * 0.13 + Math.random() * 0.05, 0.16, { from: 250 + Math.random() * 500, gain: 0.09, q: 6, attack: 0.04 }); }
  });

  // Monsters: the body shape chooses the voice, the species chooses the pitch.
  const VOICES = {
    slime: (a, o, t, f, big) => a.tone(o, t, f, 0.18, { type: 'sine', gain: 0.18, to: f * 0.4 }),
    wolf: (a, o, t, f) => { a.tone(o, t, f, 0.3, { type: 'sawtooth', gain: 0.1, to: f * 0.6 }); a.hiss(o, t, 0.25, { from: 500, gain: 0.14, q: 4 }); },
    goblin: (a, o, t, f) => { a.tone(o, t, f * 2, 0.08, { type: 'square', gain: 0.07, to: f * 3 }); a.tone(o, t + 0.1, f * 2.4, 0.09, { type: 'square', gain: 0.07, to: f }); },
    skeleton: (a, o, t) => { for (let i = 0; i < 4; i++) a.hiss(o, t + i * 0.045, 0.03, { from: 2600, gain: 0.16, q: 8 }); },
    bird: (a, o, t, f) => a.tone(o, t, f * 8, 0.2, { type: 'square', gain: 0.05, to: f * 5 }),
    bug: (a, o, t, f) => a.tone(o, t, f * 3, 0.25, { type: 'sawtooth', gain: 0.05, to: f * 3.3 }),
    spirit: (a, o, t, f) => a.tone(o, t, f * 3, 0.45, { type: 'sine', gain: 0.1, to: f * 4.5, attack: 0.12 }),
    big: (a, o, t, f) => { a.tone(o, t, f / 2, 0.5, { type: 'sawtooth', gain: 0.16, to: f / 4, attack: 0.05 }); a.hiss(o, t, 0.4, { from: 300, to: 100, gain: 0.3, type: 'lowpass' }); }
  };
  A.voiceOf = function (type, boss) {
    const t = Aether.monsterTypes[type] || {}, n = (type + ' ' + (t.body || t.shape || t.sprite || '')).toLowerCase();
    if (boss || t.boss || t.elite) return 'big';
    for (const [kind, re] of [['slime', /slime|ooze|jelly|blob/], ['wolf', /wolf|hound|boar|bear|cat|lynx|beast|fox|rat/], ['skeleton', /skel|bone|wight|husk|revenant/],
      ['bird', /hawk|bat|crow|bird|harpy|gull|wing/], ['bug', /beetle|spider|wasp|scorp|moth|crab|bug/], ['spirit', /wisp|spirit|ghost|shade|wraith|elemental|sprite/]])
      if (re.test(n)) return kind;
    return 'goblin';
  };
  A.cry = function (type, boss) {
    const kind = this.voiceOf(type, boss), name = 'cry_' + type;
    if (!this.SOUNDS[name]) this.SOUNDS[name] = (a, o, t) => VOICES[kind](a, o, t, a.pitch(type) * 0.8);
    this.play(name, 0.5);
  };

  // Extra music moods.
  Object.assign(A.MOODS, {
    plains: { root: 55, scale: 'dorian', chords: [0, 3, 4, 0], beat: 0.34, lead: 'triangle', bells: 0.45 },
    volcanic: { root: 41, scale: 'phrygian', chords: [0, 1, 6, 0], beat: 0.4, lead: 'sawtooth', bells: 0.3, drums: 0.45 }
  });
  const moodFor = A.moodFor;
  A.moodFor = function (map) {
    const d = map.def;
    if (!d.dungeon && !d.safe && !Aether.sky.isNight()) {
      if (d.ground === 'ash') return 'volcanic';
      if (d.ground === 'grass' || d.ground === 'flower') return /wood|forest|grove/i.test(d.name) ? 'forest' : 'plains';
    }
    return moodFor.call(this, map);
  };

  // Water, forges, taverns, crowds and rain.
  const water = new Set(['water', 'deep', 'river', 'fall', 'waterfall']);
  A.nearWater = function (map, p) {
    let near = 0;
    const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16);
    for (let y = ty - 5; y <= ty + 5; y += 2) for (let x = tx - 7; x <= tx + 7; x += 2)
      if (water.has((map.ground[y] || [])[x])) near++;
    return near;
  };
  const ambience = A.ambience;
  A.ambience = function (t) {
    ambience.call(this, t);
    const map = Aether.debug && Aether.debug.map, p = Aether.debug && Aether.debug.player;
    if (!map || !p || !document.body.classList.contains('playing')) return;
    const d = map.def, r = Math.random(), o = this.airOut;
    const near = this.nearWater(map, p);
    if (near && r < 0.22) this.hiss(o, t, 1.3, { from: 500, to: 1200, gain: Math.min(0.16, 0.02 + near * 0.008), attack: 0.5 });
    if (d.indoor && d.layout === 'anvil' && Math.random() < 0.09) this.play('clang', 1.1);
    if (d.indoor && d.layout === 'mug' && Math.random() < 0.14) this.SOUNDS.murmur(this, o, t);
    if (!d.indoor && d.safe && this.mood === 'city' && Math.random() < 0.08) this.SOUNDS.murmur(this, o, t);
    if (this.raining(map) && Math.random() < 0.9) this.hiss(o, t, 0.25, { from: 3500 + Math.random() * 2500, gain: 0.07, q: 0.6, attack: 0.05 });
  };
  // Marshes and woods get a passing shower: three minutes in every eleven.
  A.raining = function (map) {
    const d = map.def;
    if (d.indoor || d.dungeon || d.dark || !['mud', 'moss'].includes(d.ground)) return false;
    return Math.floor(Date.now() / 60000) % 11 < 3;
  };
})();

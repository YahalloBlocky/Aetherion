// All sound, made by code with the Web Audio API: no files to download and
// nothing borrowed. Music is a small tune generator with a mood for each place.
Aether.audio = {
  ctx: null, mood: '', beatNo: 0, next: 0, last: {}, voices: 0,

  // Phones only allow sound after a touch or a key press.
  init() {
    const wake = () => {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.sfxOut = this.ctx.createGain(); this.musicOut = this.ctx.createGain(); this.airOut = this.ctx.createGain();
        const limit = this.ctx.createDynamicsCompressor(); // many sounds at once never get harsh
        for (const n of [this.sfxOut, this.musicOut, this.airOut]) n.connect(limit);
        limit.connect(this.ctx.destination);
        const noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this.noiseBuffer = noise;
        this.volumes();
        this.timer = setInterval(() => this.tick(), 120);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    };
    for (const e of ['pointerdown', 'touchend', 'keydown', 'click']) window.addEventListener(e, wake, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (this.ctx) document.hidden ? this.ctx.suspend() : this.ctx.resume(); });
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) this.play('click'); }, true);
  },

  volumes() {
    if (!this.ctx) return;
    const d = Aether.settings.data, mute = d.mute ? 0 : (d.master ?? 1), t = this.ctx.currentTime;
    this.sfxOut.gain.setTargetAtTime(mute * (d.sfx ?? 0.7), t, 0.05);
    this.musicOut.gain.setTargetAtTime(mute * (d.music ?? 0.5) * 0.55, t, 0.3);
    this.airOut.gain.setTargetAtTime(mute * (d.sfx ?? 0.7) * 0.5, t, 0.3);
  },

  // ---- building blocks ----
  tone(out, at, freq, length, { type = 'square', gain = 0.2, to = null, attack = 0.005 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g); g.connect(out); this.voices++;
    o.onended = () => { this.voices--; g.disconnect(); };
    o.start(at); o.stop(at + length + 0.02);
  },
  hiss(out, at, length, { from = 2000, to = from, gain = 0.2, type = 'bandpass', q = 1, attack = 0.005 } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuffer; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(Math.max(30, to), at + length);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    s.connect(f); f.connect(g); g.connect(out); this.voices++;
    s.onended = () => { this.voices--; g.disconnect(); };
    s.start(at, Math.random() * 0.5); s.stop(at + length + 0.02);
  },

  // ---- sound effects ----
  // gap: the same sound cannot restart faster than this (seconds).
  play(name, gap = 0.04) {
    if (!this.ctx || this.ctx.state !== 'running' || Aether.settings.data.mute || this.voices > 28) return;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] || 0) < gap) return;
    this.last[name] = now;
    const make = this.SOUNDS[name];
    if (make) make(this, this.sfxOut, now);
  },

  SOUNDS: {
    // each weapon has its own voice
    sword: (a, o, t) => { a.hiss(o, t, 0.16, { from: 900, to: 4200, gain: 0.35, q: 2 }); a.tone(o, t + 0.02, 1400, 0.09, { type: 'triangle', gain: 0.06, to: 700 }); },
    greatsword: (a, o, t) => { a.hiss(o, t, 0.3, { from: 300, to: 2000, gain: 0.45, q: 1.5 }); a.tone(o, t, 130, 0.28, { type: 'sawtooth', gain: 0.1, to: 60 }); },
    axe: (a, o, t) => { a.hiss(o, t, 0.22, { from: 400, to: 1600, gain: 0.4, q: 2 }); a.tone(o, t + 0.06, 190, 0.14, { type: 'square', gain: 0.1, to: 80 }); },
    daggers: (a, o, t) => { a.hiss(o, t, 0.08, { from: 2500, to: 6500, gain: 0.25, q: 3 }); a.hiss(o, t + 0.07, 0.08, { from: 3000, to: 7000, gain: 0.2, q: 3 }); },
    spear: (a, o, t) => { a.hiss(o, t, 0.12, { from: 1400, to: 5000, gain: 0.3, q: 5 }); },
    mace: (a, o, t) => { a.hiss(o, t, 0.18, { from: 500, to: 1400, gain: 0.3 }); a.tone(o, t + 0.05, 520, 0.2, { type: 'triangle', gain: 0.14 }); },
    bulwark: (a, o, t) => { a.hiss(o, t, 0.12, { from: 800, to: 2400, gain: 0.3 }); a.tone(o, t + 0.04, 240, 0.12, { type: 'square', gain: 0.07 }); },
    fists: (a, o, t) => { a.hiss(o, t, 0.08, { from: 600, to: 1500, gain: 0.35 }); a.tone(o, t, 150, 0.09, { type: 'sine', gain: 0.3, to: 70 }); },
    gauntlets: (a, o, t) => { a.tone(o, t, 180, 0.12, { type: 'sine', gain: 0.35, to: 60 }); a.hiss(o, t, 0.07, { from: 1800, gain: 0.2 }); },
    bow: (a, o, t) => { a.tone(o, t, 420, 0.14, { type: 'triangle', gain: 0.25, to: 130 }); a.hiss(o, t + 0.02, 0.18, { from: 3000, to: 900, gain: 0.18, q: 3 }); },
    crossbow: (a, o, t) => { a.tone(o, t, 220, 0.08, { type: 'square', gain: 0.18, to: 90 }); a.hiss(o, t, 0.14, { from: 4000, to: 1200, gain: 0.22 }); },
    staff: (a, o, t) => { a.tone(o, t, 330, 0.3, { type: 'sine', gain: 0.22, to: 880 }); a.tone(o, t, 495, 0.3, { type: 'triangle', gain: 0.08, to: 1320 }); },
    spellbook: (a, o, t) => { a.hiss(o, t, 0.1, { from: 5000, to: 2000, gain: 0.12 }); a.tone(o, t + 0.02, 660, 0.18, { type: 'sine', gain: 0.18, to: 1100 }); },
    cast: (a, o, t) => { [392, 523, 784].forEach((f, i) => a.tone(o, t + i * 0.05, f, 0.3, { type: 'triangle', gain: 0.14 })); a.hiss(o, t, 0.35, { from: 500, to: 5000, gain: 0.1 }); },
    hit: (a, o, t) => { a.hiss(o, t, 0.09, { from: 1800, to: 500, gain: 0.35 }); a.tone(o, t, 200, 0.08, { type: 'square', gain: 0.09, to: 90 }); },
    crit: (a, o, t) => { a.hiss(o, t, 0.16, { from: 3500, to: 500, gain: 0.45 }); a.tone(o, t, 260, 0.14, { type: 'square', gain: 0.14, to: 70 }); a.tone(o, t + 0.02, 1760, 0.12, { type: 'triangle', gain: 0.1 }); },
    parry: (a, o, t) => { [1568, 2093, 3136].forEach(f => a.tone(o, t, f, 0.35, { type: 'triangle', gain: 0.14 })); a.hiss(o, t, 0.08, { from: 6000, gain: 0.3 }); },
    block: (a, o, t) => { a.tone(o, t, 300, 0.14, { type: 'square', gain: 0.14, to: 200 }); a.hiss(o, t, 0.1, { from: 900, gain: 0.3 }); },
    dodge: (a, o, t) => a.hiss(o, t, 0.2, { from: 500, to: 2600, gain: 0.22, q: 0.7, attack: 0.04 }),
    jump: (a, o, t) => a.tone(o, t, 240, 0.14, { type: 'square', gain: 0.07, to: 520 }),
    land: (a, o, t) => a.hiss(o, t, 0.08, { from: 350, gain: 0.25, type: 'lowpass' }),
    hurt: (a, o, t) => { a.tone(o, t, 220, 0.22, { type: 'sawtooth', gain: 0.2, to: 80 }); a.hiss(o, t, 0.1, { from: 700, gain: 0.3 }); },
    death: (a, o, t) => [330, 262, 208, 156].forEach((f, i) => a.tone(o, t + i * 0.18, f, 0.35, { type: 'triangle', gain: 0.2 })),
    kill: (a, o, t) => { a.hiss(o, t, 0.25, { from: 2000, to: 200, gain: 0.25 }); a.tone(o, t, 500, 0.2, { type: 'square', gain: 0.07, to: 120 }); },
    warn: (a, o, t) => a.tone(o, t, 140, 0.3, { type: 'sawtooth', gain: 0.1, to: 200, attack: 0.1 }),
    spell: (a, o, t) => a.tone(o, t, 500, 0.3, { type: 'sine', gain: 0.14, to: 180 }),
    level: (a, o, t) => [523, 659, 784, 1047, 1319].forEach((f, i) => a.tone(o, t + i * 0.09, f, 0.4, { type: 'square', gain: 0.1 })),
    quest: (a, o, t) => [587, 740, 880, 1175].forEach((f, i) => a.tone(o, t + i * 0.12, f, 0.45, { type: 'triangle', gain: 0.18 })),
    loot: (a, o, t) => { a.tone(o, t, 988, 0.08, { gain: 0.08 }); a.tone(o, t + 0.07, 1319, 0.16, { gain: 0.08 }); },
    chest: (a, o, t) => { a.hiss(o, t, 0.25, { from: 300, to: 900, gain: 0.3, q: 4 }); [784, 988, 1319].forEach((f, i) => a.tone(o, t + 0.2 + i * 0.07, f, 0.25, { type: 'triangle', gain: 0.14 })); },
    mine: (a, o, t) => { a.tone(o, t, 1200, 0.07, { type: 'square', gain: 0.1, to: 500 }); a.hiss(o, t, 0.12, { from: 2500, to: 400, gain: 0.3 }); },
    click: (a, o, t) => a.tone(o, t, 660, 0.05, { type: 'square', gain: 0.05 }),
    door: (a, o, t) => { a.hiss(o, t, 0.2, { from: 250, to: 500, gain: 0.3, q: 3 }); a.tone(o, t + 0.12, 90, 0.12, { type: 'sine', gain: 0.25 }); },
    gate: (a, o, t) => { a.hiss(o, t, 1.1, { from: 150, to: 80, gain: 0.45, type: 'lowpass' }); a.tone(o, t, 60, 1, { type: 'sawtooth', gain: 0.1 }); },
    step_grass: (a, o, t) => a.hiss(o, t, 0.06, { from: 2600, gain: 0.07 }),
    step_stone: (a, o, t) => { a.hiss(o, t, 0.04, { from: 1500, gain: 0.09, q: 4 }); a.tone(o, t, 160, 0.03, { type: 'sine', gain: 0.05 }); },
    step_wood: (a, o, t) => a.tone(o, t, 210, 0.06, { type: 'triangle', gain: 0.12, to: 130 }),
    step_sand: (a, o, t) => a.hiss(o, t, 0.09, { from: 900, gain: 0.08, type: 'lowpass', attack: 0.02 }),
    step_snow: (a, o, t) => a.hiss(o, t, 0.1, { from: 5000, to: 1500, gain: 0.07, attack: 0.02 }),
    step_water: (a, o, t) => a.hiss(o, t, 0.12, { from: 700, to: 1800, gain: 0.1, q: 3 })
  },
  step(ground) {
    const kind = { grass: 'grass', flower: 'grass', moss: 'grass', plank: 'wood', sand: 'sand', ash: 'sand', path: 'sand', snow: 'snow', mud: 'water', swamp: 'water' }[ground] || 'stone';
    this.play('step_' + kind, 0.2);
  },

  // ---- music and ambience ----
  // root: note number. scale: the notes used. chords: steps of the scale. beat: seconds.
  MOODS: {
    title: { root: 50, scale: 'minor', chords: [0, 5, 3, 4], beat: 0.42, lead: 'triangle', bells: 0.5 },
    create: { root: 53, scale: 'major', chords: [0, 3, 4, 3], beat: 0.36, lead: 'triangle', bells: 0.4 },
    village: { root: 55, scale: 'major', chords: [0, 4, 5, 3], beat: 0.32, lead: 'triangle', bells: 0.55 },
    city: { root: 50, scale: 'major', chords: [0, 3, 1, 4], beat: 0.28, lead: 'square', bells: 0.55, drums: 0.35 },
    forest: { root: 52, scale: 'dorian', chords: [0, 3, 0, 6], beat: 0.4, lead: 'sine', bells: 0.35 },
    mountain: { root: 48, scale: 'minor', chords: [0, 5, 6, 0], beat: 0.46, lead: 'triangle', bells: 0.3 },
    desert: { root: 52, scale: 'phrygian', chords: [0, 1, 0, 6], beat: 0.34, lead: 'square', bells: 0.45, drums: 0.3 },
    snow: { root: 57, scale: 'minor', chords: [0, 2, 5, 4], beat: 0.5, lead: 'sine', bells: 0.45 },
    swamp: { root: 45, scale: 'phrygian', chords: [0, 1, 0, 3], beat: 0.52, lead: 'sine', bells: 0.25 },
    dungeon: { root: 43, scale: 'phrygian', chords: [0, 0, 1, 0], beat: 0.55, lead: 'sine', bells: 0.2 },
    night: { root: 50, scale: 'minor', chords: [0, 3, 5, 4], beat: 0.55, lead: 'sine', bells: 0.3 },
    boss: { root: 41, scale: 'phrygian', chords: [0, 1, 0, 4], beat: 0.19, lead: 'sawtooth', bells: 0.6, drums: 0.9 },
    story: { root: 53, scale: 'dorian', chords: [0, 2, 3, 0], beat: 0.6, lead: 'sine', bells: 0.5 },
    victory: { root: 55, scale: 'major', chords: [0, 3, 4, 0], beat: 0.22, lead: 'square', bells: 0.85, drums: 0.4 }
  },
  SCALES: { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10] },
  // Each mood plays through its own fader, so one melts into the next.
  setMood(mood) {
    if (mood === this.mood) return;
    this.mood = mood; this.beatNo = 0;
    this.fadeTrack();
  },
  fadeTrack() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, old = this.track;
    this.track = this.ctx.createGain();
    this.track.gain.setValueAtTime(0.0001, t); this.track.gain.linearRampToValueAtTime(1, t + 1.6);
    this.track.connect(this.musicOut);
    if (old) {
      old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0.0001, t + 1.6);
      setTimeout(() => old.disconnect(), 2200);
    }
  },

  // Which mood fits where you are standing?
  moodFor(map) {
    const d = map.def;
    if (d.dungeon) return 'dungeon';
    if (d.safe) return d.indoor ? this.moodFor({ def: Aether.maps[d.parent] }) : ['aurelion', 'velmora', 'silverreach', 'harbor', 'westreach'].includes(map.id) ? 'city' : 'village';
    if (Aether.sky.isNight()) return 'night';
    return { snow: 'snow', sand: 'desert', mud: 'swamp', ash: 'mountain', rock: 'mountain', cave: 'dungeon', ruin: 'story' }[d.ground] || 'forest';
  },

  tick() {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (Aether.settings.data.mute) return;
    const m = this.MOODS[this.mood] || this.MOODS.village, scale = this.SCALES[m.scale];
    if (!this.track) this.fadeTrack();
    const out = this.track;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    const note = (degree, octave = 0) => 440 * 2 ** ((m.root + scale[((degree % 7) + 7) % 7] + 12 * (Math.floor(degree / 7) + octave) - 69) / 12);
    while (this.next < c.currentTime + 0.3) {
      const t = this.next, s = this.beatNo++, chord = m.chords[Math.floor(s / 8) % m.chords.length];
      if (s % 8 === 0) for (const k of [0, 2, 4]) this.tone(out, t, note(chord + k), m.beat * 8, { type: 'sine', gain: 0.07, attack: m.beat });
      if (s % 4 === 0) this.tone(out, t, note(chord, -1), m.beat * 2.2, { type: 'triangle', gain: 0.16, attack: 0.02 });
      // a melody that repeats every 32 steps, so it sounds like a tune and not noise
      const r = Aether.art.noise(s % 32, this.mood.length, 3);
      if (r < m.bells) this.tone(out, t, note(chord + [0, 2, 4, 5, 7, 2, 4, 1][Math.floor(r / m.bells * 8)], 1), m.beat * (s % 2 ? 1 : 1.8), { type: m.lead, gain: m.lead === 'sine' || m.lead === 'triangle' ? 0.1 : 0.035, attack: 0.02 });
      if (m.drums) {
        if (s % 4 === 0) this.tone(out, t, 110, 0.14, { type: 'sine', gain: 0.3 * m.drums, to: 45 });
        if (s % 4 === 2) this.hiss(out, t, 0.1, { from: 2000, gain: 0.2 * m.drums });
      }
      this.next += m.beat;
    }
    this.ambience(c.currentTime);
  },
  // Birds by day, crickets by night, wind, water drips and waves.
  ambience(t) {
    const map = Aether.debug && Aether.debug.map;
    if (!map || !document.body.classList.contains('playing')) return;
    const d = map.def, r = Math.random(), o = this.airOut, night = Aether.sky.isNight();
    if (d.indoor) { if (d.layout === 'bed' || d.layout === 'mug' || d.layout === 'anvil') if (r < 0.2) this.hiss(o, t, 0.05, { from: 2500 + Math.random() * 2000, gain: 0.12 }); return; }
    if (d.dungeon || d.dark) { if (r < 0.03) this.tone(o, t, 900 + Math.random() * 600, 0.25, { type: 'sine', gain: 0.12, to: 400 }); return; }
    if (['snow', 'rock', 'sand', 'ash'].includes(d.ground)) { if (r < 0.05) this.hiss(o, t, 2.2, { from: 250, to: 700, gain: 0.12, attack: 0.9 }); }
    else if (night) { if (r < 0.12) for (let i = 0; i < 3; i++) this.tone(o, t + i * 0.07, 4200, 0.04, { type: 'sine', gain: 0.05 }); }
    else if (r < 0.05) { const f = 1800 + Math.random() * 1500; this.tone(o, t, f, 0.1, { type: 'sine', gain: 0.07, to: f * 1.4 }); this.tone(o, t + 0.14, f * 1.2, 0.08, { type: 'sine', gain: 0.05, to: f }); }
    if (['coast', 'harbor', 'isle'].includes(map.id) && r > 0.95) this.hiss(o, t, 2.4, { from: 400, to: 1100, gain: 0.16, attack: 1.1 });
  },

  // Called by the game loop: footsteps, music choice and boss themes.
  update(map, player) {
    if (!this.ctx) return;
    if (!map) return this.setMood(document.getElementById('screen-create') && !document.getElementById('screen-create').hidden ? 'create' : 'title');
    if (performance.now() < (this.holdUntil || 0)) return;
    const boss = Aether.monsters.list.some(m => m.t.boss && m.state !== 'dead' && m.state !== 'idle' && m.state !== 'wander' && Math.hypot(m.x - player.x, m.y - player.y) < 230);
    this.setMood(boss ? 'boss' : Aether.dialogue.el && !Aether.dialogue.el.hidden && Aether.dialogue.story ? 'story' : this.moodFor(map));
  },
  fanfare(mood, seconds) { this.setMood(mood); this.holdUntil = performance.now() + seconds * 1000; }
};

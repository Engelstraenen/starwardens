// Klang: echte CC0-Aufnahmen (sfxmint, CC0) + WebAudio-Synthese als Rückfall.
// Adaptive Musik in Ebenen (Erkunden / Kampf / Boss) im pentatonischen Yu-Modus auf D.
// SFX bewusst weich und leise unter Regen und Musik.
const SCALE = [0, 3, 5, 7, 10];                 // D F G A C
const D4 = 293.66, HARP = 441, FLUTE = 522;      // Grundtöne der Proben
const midiF = (deg, oct = 0) => { const n = Math.floor(deg / 5), s = SCALE[((deg % 5) + 5) % 5]; return D4 * Math.pow(2, (s + 12 * (n + oct)) / 12); };
const R = (a, b) => a + Math.random() * (b - a);

export const AU = {
  c: null, m: null, nb: null, on: true, buf: {}, ready: false,
  bus: {}, layers: {}, mood: 'title', low: 0,
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; const c = this.c = new C();
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25; comp.connect(c.destination);
      this.m = c.createGain(); this.m.gain.value = this.on ? 1.15 : 0; this.m.connect(comp);
      for (const [k, v] of [['sfx', .9], ['amb', .7], ['mus', .55]]) { const g = c.createGain(); g.gain.value = v; g.connect(this.m); this.bus[k] = g; }
      // Hall für Musik und Glocke (synthetische Impulsantwort)
      const len = c.sampleRate * 2.6, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .35; this.verb.connect(vg); vg.connect(this.m);
      const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b;
      this.load();
    } catch (e) { this.c = null; }
  },
  async load() {
    try {
      const r = await fetch('assets/audio/sounds.json'); const j = await r.json();
      await Promise.all(Object.entries(j).map(async ([k, b64]) => {
        const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        try { this.buf[k] = await new Promise((res, rej) => this.c.decodeAudioData(u.buffer, res, rej)); } catch (e) { }
      }));
      this.ready = true; this.startAmb(); this.startMusic();
    } catch (e) { this.ready = false; }
  },
  toggle() { this.on = !this.on; if (this.m) this.m.gain.setTargetAtTime(this.on ? 1.15 : 0, this.c.currentTime, .05); },

  // ---------- Grundbausteine ----------
  play(k, o = {}) {
    const c = this.c, b = this.buf[k]; if (!c || !b) return null;
    if (o.layer && !o.loop && this.lv && !this.lv[o.layer] && this.layers[o.layer].gain.value < .004) return null;   // stumme Ebene: nichts planen
    const t = c.currentTime + (o.at || 0), s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    if (o.loop) { s.loop = true; if (o.ls !== undefined) { s.loopStart = o.ls; s.loopEnd = o.le; } }
    const g = c.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol ?? .5, t + (o.fade || .005));
    let node = s; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; node.connect(f); node = f; }
    node.connect(g); g.connect(o.layer ? this.layers[o.layer] : this.bus[o.bus || 'sfx']); if (o.verb) { const vs = c.createGain(); vs.gain.value = o.verb; g.connect(vs); vs.connect(this.verb); }
    s.start(t, o.off || 0, o.dur);
    if (o.dur && !o.loop) { const e = t + o.dur / (o.rate || 1); g.gain.setValueAtTime(o.vol ?? .5, Math.max(t, e - .05)); g.gain.linearRampToValueAtTime(0, e); }
    return { s, g };
  },
  noise(dur, type, f0, f1, g, q = 1, t0 = 0) { const c = this.c; if (!c) return; const t = c.currentTime + t0, s = c.createBufferSource(); s.buffer = this.nb; const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); const ga = c.createGain(); ga.gain.setValueAtTime(g, t); ga.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(ga); ga.connect(this.bus.sfx); s.start(t); s.stop(t + dur + .05); },
  tone(f0, f1, dur, g, type = 'sine', t0 = 0, bus = 'sfx') { const c = this.c; if (!c) return; const t = c.currentTime + t0, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); const ga = c.createGain(); ga.gain.setValueAtTime(.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + .008); ga.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(ga); ga.connect(this.bus[bus]); o.start(t); o.stop(t + dur + .05); },

  // ---------- Atmosphäre ----------
  startAmb() {
    this.play('wind', { loop: true, vol: .13, bus: 'amb', fade: 3, rate: .7, lp: 1400 });   // Wind in der Schlucht
    this.heart = this.play('heart', { loop: true, vol: 0, bus: 'amb' });
    const gust = () => { if (!this.c) return; this.play('wind', { vol: R(.05, .1), bus: 'amb', rate: R(.8, 1.05), fade: 1.2 }); setTimeout(gust, R(9000, 20000)); }; setTimeout(gust, 4000);
  },
  /** Regen: helles Rauschen mit dumpfem Prasseln darunter */
  regen(an) { const c = this.c; if (!c || !this.nb || !this.bus.amb || !this.rg && !an) return; if (!this.rg) { const g = c.createGain(); g.gain.value = 0; g.connect(this.bus.amb); for (const [typ, f, v, r] of [['highpass', 3200, .05, 1], ['bandpass', 620, .085, .8]]) { const s = c.createBufferSource(), q = c.createBiquadFilter(), k = c.createGain(); s.buffer = this.nb; s.loop = true; s.playbackRate.value = r; q.type = typ; q.frequency.value = f; q.Q.value = .5; k.gain.value = v; s.connect(q); q.connect(k); k.connect(g); s.start(); } this.rg = { g }; } if (this.rg.an !== an) { this.rg.an = an; this.rg.g.gain.setTargetAtTime(an ? 1 : 0, c.currentTime, .9); } },
  /** Aufwind: tiefes Rauschen und ein pfeifender Zweiklang. nah 0 bis 1, drin = Solaris wird getragen */
  windNah(nah, drin) { const c = this.c; if (!c || !this.nb || !this.bus.amb) return; if (!this.auf) { if (nah < .01) return;
      const g = c.createGain(), pf = c.createGain(), bp = c.createBiquadFilter(), n = c.createBufferSource(); g.gain.value = 0; pf.gain.value = 0; n.buffer = this.nb; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = .9; n.connect(bp); bp.connect(g); n.start();
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .31; lg.gain.value = 130; lfo.connect(lg); lg.connect(bp.frequency); lfo.start(); const o = [587.3, 880].map((f, i) => { const q = c.createOscillator(), v = c.createGain(); q.type = 'sine'; q.frequency.value = f; v.gain.value = i ? .35 : .6; lg.connect(q.detune); q.connect(v); v.connect(pf); q.start(); return q; }); pf.connect(g); g.connect(this.bus.amb); this.auf = { g, pf, bp, o }; }
    const a = this.auf, t = c.currentTime; a.g.gain.setTargetAtTime(nah * nah * (drin ? .75 : .42), t, .25); a.pf.gain.setTargetAtTime(drin ? .16 : .07, t, .3); a.bp.frequency.setTargetAtTime(drin ? 900 : 420, t, .4); a.o[0].frequency.setTargetAtTime(drin ? 880 : 587.3, t, .5); a.o[1].frequency.setTargetAtTime(drin ? 1174.7 : 880, t, .5); },
  setLow(v) { if (this.heart) { const g = v ? .22 : 0; if (Math.abs(g - this.low) > .01) { this.heart.g.gain.setTargetAtTime(g, this.c.currentTime, .4); this.low = g; } } },

  // ---------- Musik ----------
  // Ebenen: drone (immer), harp (Erkunden), drums+ostinato (Kampf), boss (Drone2, Chor, schwere Trommeln)
  startMusic() {
    const c = this.c;
    for (const k of ['base', 'explore', 'combat', 'boss']) { const g = c.createGain(); g.gain.value = 0; g.connect(this.bus.mus); this.layers[k] = g; }
    this.layers.base.gain.setTargetAtTime(1, c.currentTime, 2);
    // Drone auf D (Probe liegt auf ~C3)
    const dr = this.play('drone', { loop: true, vol: .18, rate: 146.83 / 131, fade: 3 , layer: 'base' });
    const d2 = this.play('drone2', { loop: true, vol: .14, rate: .7, ls: .2, le: 3.9 , layer: 'boss' });
    // Trommeln starten erst beim Moduswechsel, taktgenau (siehe drums())
    this.bpm = 62; this.beat = 0; this.next = c.currentTime + .2; this.deg = 5;
    this.timer = setInterval(() => this.sched(), 90);
    this.setMood(this.mood === 'title' ? 'explore' : this.mood);
  },
  note(k, deg, oct, t, vol, layer, o = {}) {
    const base = k === 'harp' ? HARP : FLUTE, f = midiF(deg, oct);
    this.play(k, Object.assign({ rate: f / base, vol, at: t - this.c.currentTime, verb: .45, layer }, o));
  },
  sched() {
    const c = this.c; if (!c || !this.ready) return;
    const spb = 60 / this.bpm / 2;   // Achtel
    while (this.next < c.currentTime + .4) {
      const t = this.next, b = this.beat, bar = Math.floor(b / 8), inBar = b % 8;
      // Erkunden: Guqin-artige Zupftöne, Schritt-Melodie mit Pausen
      if ((inBar === 0 || inBar === 3 || inBar === 6) && Math.random() < .72) {
        this.deg = Math.max(0, Math.min(11, this.deg + [-2, -1, -1, 1, 1, 2, 0][(Math.random() * 7) | 0]));
        this.note('harp', this.deg, -1, t, R(.16, .24), 'explore');
        if (Math.random() < .25) this.note('harp', this.deg + 2, -1, t + spb * .5, .12, 'explore');
      }
      if (inBar === 0 && bar % 4 === 0) this.note('harp', 0, -2, t, .22, 'explore');           // tiefe Grundnote
      if (bar % 8 === 6 && inBar === 0) for (let i = 0; i < 4; i++) this.note('flute', [7, 6, 5, 4][i] + (Math.random() < .3 ? 1 : 0), -1, t + i * spb * 2, .1, 'explore', { dur: .45 });
      if (bar % 16 === 0 && inBar === 0) { this.play('bell', { vol: .07, rate: .6, at: t - c.currentTime, verb: .8 , layer: 'base' }); }
      // Kampf: schnelles Ostinato über den Trommeln
      { const pat = [0, 4, 3, 4, 0, 4, 5, 3]; this.note('harp', pat[inBar] + (bar % 4 === 3 ? 1 : 0), 0, t, inBar % 2 ? .1 : .15, 'combat', { verb: .2 }); }
      if (inBar === 0 && bar % 2 === 0) { this.play('boom', { vol: .12, rate: .9, at: t - c.currentTime, lp: 600 , layer: 'combat' }); }
      // Boss: Chor-Fläche, Glocke, tiefe Flötenrufe
      if (inBar === 0 && bar % 2 === 0) { this.play('choir', { vol: .12, rate: midiF(bar % 4 ? 3 : 0, -1) / 392, at: t - c.currentTime, fade: .8, verb: .6 , layer: 'boss' }); }
      if (inBar === 4 && bar % 2 === 1) { this.play('bell', { vol: .1, rate: .45, at: t - c.currentTime, verb: 1 , layer: 'boss' }); }
      if (inBar % 2 === 0) this.note('harp', [0, 0, 1, 0][(inBar / 2) | 0], -1, t, .16, 'boss', { verb: .15 });
      this.next += spb; this.beat++;
    }
  },
  setMood(m) {
    this.mood = m; const c = this.c; if (!c || !this.layers.base) return;
    const L = { explore: [1, 1, 0, 0], combat: [1, .35, 1, 0], boss: [1, 0, .7, 1], calm: [.6, .6, 0, 0], win: [.8, .9, 0, 0], dead: [.5, 0, 0, 0] }[m] || [1, 1, 0, 0];
    this.lv = {}; ['base', 'explore', 'combat', 'boss'].forEach((k, i) => this.lv[k] = L[i]);
    ['base', 'explore', 'combat', 'boss'].forEach((k, i) => this.layers[k].gain.setTargetAtTime(L[i], c.currentTime, m === 'combat' || m === 'boss' ? .4 : 1.6));
    if (m === 'combat' || m === 'boss') this.drums(m); else { this.bpm = 62; if (this.dr) { const d = this.dr; d.g.gain.setTargetAtTime(0, c.currentTime, .8); setTimeout(() => { try { d.s.stop(); } catch (e) { } }, 4000); this.dr = null; } }
  },
  // Kriegstrommel-Schleife (ein Takt = 2,88 s bei Rate 1) taktgenau zum Melodie-Raster starten
  drums(m) {
    const c = this.c, rate = m === 'boss' ? .82 : 1, bar = 2.88 / rate;
    if (this.dr) { const d = this.dr; d.g.gain.setTargetAtTime(0, c.currentTime, .15); setTimeout(() => { try { d.s.stop(); } catch (e) { } }, 1500); }
    this.bpm = 60 / (bar / 8 * 2); this.beat = 0;
    this.dr = this.play('drums', { loop: true, vol: m === 'boss' ? .4 : .32, rate, ls: .33, le: 3.21, off: .33, at: Math.max(0, this.next - c.currentTime), layer: m === 'boss' ? 'boss' : 'combat', lp: m === 'boss' ? 1400 : undefined });
  },
};

// ---------- Effekte ----------
export function sfx(n) {
  if (!AU.c) return; const a = AU, s = a.ready;
  const r = (lo, hi) => R(lo, hi);
  switch (n) {
    case 'swing': if (s) { a.play('whoosh', { vol: .22, rate: r(.95, 1.25) }); } else a.noise(.18, 'bandpass', 3400, 700, .07, 1.2); break;
    case 'donner': a.noise(2.6, 'lowpass', 190, 45, .3, .5); a.noise(1.1, 'lowpass', 420, 90, .1, .6, .12); break;
    case 'fluegel': if (s) { a.play('whoosh', { vol: .3, rate: r(.44, .5) }); a.play('whoosh', { vol: .12, rate: r(.68, .76), at: .05 }); } a.noise(.3, 'lowpass', 520, 120, s ? .07 : .12); break;
    case 'swingH': if (s) { a.play('whoosh', { vol: .28, rate: r(.7, .82) }); a.play('arrow', { vol: .08, rate: .7 }); } else a.noise(.25, 'bandpass', 2400, 500, .08, 1.2); break;
    case 'hit': if (s) { a.play('clash', { vol: .2, rate: r(.75, 1) }); a.play('stab', { vol: .2, rate: r(.6, .8) }); a.play('slam', { vol: .1, rate: 1.4 }); a.tone(120, 55, .14, .05); } else { a.noise(.14, 'lowpass', 1400, 200, .14); a.tone(130, 50, .16, .09); } break;
    case 'hitH': if (s) { a.play('clash', { vol: .28, rate: r(.5, .65) }); a.play('rock', { vol: .12, rate: 1.2, dur: .6 }); a.play('slam', { vol: .2 }); } else { a.noise(.2, 'lowpass', 1200, 150, .16); a.tone(100, 40, .2, .1); } break;
    case 'kill': if (s) { a.play('burst', { vol: .18, rate: r(.9, 1.2), dur: .8 }); a.play('clash', { vol: .16, rate: .5 }); a.play('chain', { vol: .1, rate: .8, dur: .6 }); a.play('body', { vol: .24, at: .35, lp: 1800 }); } else { a.noise(.3, 'lowpass', 2000, 150, .17); a.tone(90, 35, .35, .14); } break;
    case 'exec': if (s) { a.play('boom', { vol: .26, rate: 1.1, dur: 1.4 }); a.play('stab', { vol: .32, rate: .65 }); a.play('gore', { vol: .2, dur: .7 }); } break;
    case 'clash': if (s) { a.play('clash', { vol: .26, rate: r(1.2, 1.4) }); a.tone(1900, 1850, .3, .02, 'triangle'); } else { a.tone(1900, 1850, .35, .04, 'triangle'); a.noise(.08, 'highpass', 4000, 3000, .06); } break;
    case 'parry': if (s) { a.play('clash', { vol: .3, rate: 1.7 }); a.play('bell', { vol: .16, rate: 2, verb: .6, dur: 1.4 }); a.tone(2200, 2150, .7, .025, 'triangle'); } else { a.tone(2200, 2150, .9, .065, 'triangle'); a.tone(3310, 3290, .7, .035); } break;
    case 'hurt': if (s) { a.play('stab', { vol: .26, rate: .75 }); a.play('body', { vol: .14, rate: 1.2, lp: 1500 }); a.tone(140, 60, .2, .05); } else { a.noise(.22, 'lowpass', 900, 120, .17); a.tone(150, 60, .22, .09); } break;
    case 'dodge': if (s) { a.play('whoosh', { vol: .16, rate: .7 }); a.play('chain', { vol: .07, rate: 1.2 }); } else a.noise(.26, 'bandpass', 500, 1700, .06, .8); break;
    case 'warn': a.tone(3000, 2990, .18, .018); break;
    case 'danger': if (s) { a.play('bell', { vol: .16, rate: .5, dur: 1.2, verb: .5 }); a.tone(110, 70, .6, .06); } else { a.tone(110, 70, .8, .13); a.tone(220, 140, .55, .035, 'triangle'); } break;
    case 'drum': if (s) a.play('drums', { vol: .34, off: .33, dur: .34, rate: .9 }); else { a.tone(85, 42, .7, .26); a.noise(.06, 'lowpass', 800, 200, .11); } break;
    case 'ult': if (s) { a.play('riser', { vol: .26 }); a.play('burst', { vol: .28, at: 1.05 }); for (let i = 0; i < 9; i++) a.play('whoosh', { vol: .12, rate: r(1.1, 1.5), at: .5 + i * .12 }); } else { for (let i = 0; i < 9; i++) a.noise(.18, 'bandpass', 4200, 800, .05, 1.2, .5 + i * .12); a.tone(60, 30, 1.8, .2); } break;
    case 'break': if (s) { a.play('bell', { vol: .18, rate: 1.4, dur: 1.2, verb: .5 }); a.play('clash', { vol: .18, rate: .9 }); } else { a.tone(420, 120, .4, .075, 'triangle'); a.noise(.25, 'bandpass', 1200, 300, .08); } break;
    case 'throw': if (s) a.play('arrow', { vol: .2, rate: r(.8, .95) }); else a.noise(.35, 'bandpass', 900, 2400, .05); break;
    case 'slam': if (s) { a.play('boom', { vol: .3, dur: 2 }); a.play('slam', { vol: .3 }); a.play('rock', { vol: .06 }); } else { a.tone(70, 30, .7, .24); a.noise(.55, 'lowpass', 600, 80, .18); } break;
    case 'crow': if (s) a.play('crow', { vol: .07, rate: r(.9, 1.15), dur: 1.2, lp: 3500 }); else a.tone(900, 600, .12, .018, 'sawtooth'); break;
    case 'appear': if (s) { a.play('reveal', { vol: .16 }); a.play('wind', { vol: .06, rate: 1.3, dur: 1.5 }); } else { a.noise(.6, 'lowpass', 300, 1200, .06); a.tone(55, 45, .8, .06); } break;
    case 'level': if (s) { a.play('bell', { vol: .16, rate: 1.5, verb: .7, dur: 2 }); [0, 2, 4].forEach((d, i) => a.play('harp', { vol: .16, rate: midiF(d + 5) / HARP, at: i * .09, verb: .5 })); } else [523, 659, 784].forEach((f, i) => a.tone(f, f, .9, .03, 'triangle', i * .09)); break;
    case 'heal': if (s) { [0, 2, 4, 7].forEach((d, i) => a.play('harp', { vol: .12, rate: midiF(d + 3) / HARP, at: i * .07, verb: .5 })); } else a.tone(392, 523, .6, .03, 'triangle'); break;
    case 'step': if (s) { a.play(Math.random() < .5 ? 'mud' : 'step', { vol: r(.05, .08), rate: r(.85, 1.15), lp: 2200 }); } break;
    case 'gate': if (s) a.play('gate', { vol: .14, rate: .8, lp: 2500 }); break;
    case 'boss': if (s) { a.play('dun', { vol: .26 }); a.play('dragon', { vol: .14, rate: .7, at: .6, lp: 1800 }); } break;
    case 'roar': if (s) a.play('roar', { vol: .18, rate: r(.7, .85), lp: 2000 }); break;
    case 'equip': if (s) { a.play('chain', { vol: .08, rate: r(1.1, 1.3), dur: .4 }); a.play('step', { vol: .06, rate: 1.4 }); } else a.noise(.1, 'bandpass', 1800, 900, .04); break;
    case 'kette': if (s) { a.play('chain', { vol: .2, rate: r(1.35, 1.55), dur: .5 }); a.play('whoosh', { vol: .16, rate: 1.5 }); } else a.noise(.18, 'bandpass', 2600, 1200, .06); break;
    case 'einrast': if (s) { a.play('clash', { vol: .2, rate: r(1.5, 1.7), dur: .5 }); a.play('chain', { vol: .12, rate: 1.8, dur: .25 }); } else a.tone(1900, 1500, .12, .04, 'triangle'); break;
    case 'zug2': if (s) { a.play('chain', { vol: .22, rate: .95, dur: .7 }); a.play('whoosh', { vol: .2, rate: .9 }); } else a.noise(.3, 'bandpass', 1400, 2800, .06); break;
    case 'equipW': if (s) { a.play('whoosh', { vol: .12, rate: 1.3 }); a.play('clash', { vol: .1, rate: 1.9, dur: .5 }); } else a.tone(1600, 1580, .3, .02, 'triangle'); break;
    case 'salvage': if (s) { a.play('bone', { vol: .1, rate: 1.2 }); a.play('chain', { vol: .06, rate: .9, dur: .4 }); } else a.noise(.15, 'lowpass', 1500, 300, .06); break;
    case 'tick': a.tone(1400, 1380, .05, .012, 'triangle'); break;
    case 'bag': if (s) a.play('chain', { vol: .07, rate: .8, dur: .5 }); else a.noise(.2, 'bandpass', 900, 500, .04); break;
    case 'drop': if (s) { a.play('step', { vol: .07, rate: 1.5 }); a.play('bell', { vol: .05, rate: 2.2, dur: .8, verb: .5 }); } else a.tone(900, 880, .2, .02, 'triangle'); break;
    case 'dropC': if (s) a.play('step', { vol: .06, rate: 1.6 }); break;
    case 'coin': a.tone(r(2400, 2800), 2600, .09, .012, 'triangle'); a.tone(r(3200, 3600), 3400, .07, .008, 'triangle', .04); break;
    case 'loot': if (s) { [0, 4].forEach((d, i) => a.play('harp', { vol: .1, rate: midiF(d + 7) / HARP, at: i * .07, verb: .4 })); } else a.tone(784, 784, .3, .02, 'triangle'); break;
    case 'lootU': if (s) { a.play('bell', { vol: .14, rate: 1.2, verb: .9, dur: 2.4 }); [0, 2, 4, 7, 9].forEach((d, i) => a.play('harp', { vol: .12, rate: midiF(d + 5) / HARP, at: i * .08, verb: .7 })); } else [523, 659, 784, 1046].forEach((f, i) => a.tone(f, f, .8, .025, 'triangle', i * .08)); break;
    case 'chest': if (s) { a.play('gate', { vol: .12, rate: 1.3, lp: 2500 }); a.play('reveal', { vol: .12 }); } break;
    case 'zap': if (s) { a.play('burst', { vol: .1, rate: 1.6, dur: .5 }); } else a.noise(.2, 'highpass', 3000, 2000, .06); break;
    case 'fire': if (s) a.play('fire', { vol: .08, dur: .8 }); break;
    case 'riser': if (s) a.play('riser', { vol: .2, rate: 1.4 }); else a.noise(.6, 'bandpass', 400, 2400, .06); break;
    case 'zug': if (s) { a.play('rock', { vol: .16, rate: .5, fade: 1 }); a.play('chain', { vol: .08, rate: .4 }); a.play('wind', { vol: .2, rate: .6, fade: .8 }); } break;
    case 'win': if (s) { a.play('bell', { vol: .2, rate: 1, verb: 1, dur: 2.2 }); a.play('bell', { vol: .14, rate: 1.5, at: .4, verb: 1, dur: 2 }); } break;
    case 'lose': if (s) { a.play('boom', { vol: .2, rate: .6 }); a.play('bell', { vol: .12, rate: .4, at: .5, verb: 1 }); } break;
  }
}

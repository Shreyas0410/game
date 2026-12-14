// Every sound is synthesised, with random pitch so repeats don't grate.
class Sound {
  constructor() { this.on = true; }
  start() {
    if (this.c) return this.c.resume();
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), comp = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = .7; this.out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 2, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (const ch of [0, 1]) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3; }
    this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = c.createGain(); vg.gain.value = .35; this.verb.connect(vg).connect(this.out);
    this.music = c.createGain(); this.music.gain.value = .5; this.music.connect(this.out); this.music.connect(this.verb);
    for (const [f, g] of [[55, .1], [55.4, .09], [82.5, .045], [110.3, .03]]) { const o = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 260; a.gain.value = g; o.connect(l).connect(a).connect(this.music); o.start(); }
    const w = c.createBufferSource(), wf = c.createBiquadFilter(), wg = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); w.buffer = b; w.loop = true; wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .8; wg.gain.value = .05; lfo.frequency.value = .11; lg.gain.value = 220; lfo.connect(lg).connect(wf.frequency); w.connect(wf).connect(wg).connect(this.out); w.start(); lfo.start();
    this.beat = 0; this.next = c.currentTime + .2;
  }
  mute(m) { this.on = !m; if (this.out) this.out.gain.value = m ? 0 : .7; }
  // A minor-key line that thickens as the fight does.
  tick(heat) {
    if (!this.c) return; const t = this.c.currentTime; if (this.next < t - 1) this.next = t;
    while (this.next < t + .15) {
      const s = this.beat++ % 32, at = this.next - t, tune = { 0: 220, 5: 261.6, 8: 246.9, 14: 196, 16: 174.6, 21: 220, 24: 207.7 };
      if (tune[s]) this.tone(tune[s] * (heat > .6 ? 1 : .5), 1.8, .07, 'triangle', at, 1, this.music);
      if (heat > .2 && s % 8 === 0) this.thump(at, .32); if (heat > .5 && (s % 8 === 3 || s % 8 === 6)) this.thump(at, .17); if (heat > .6 && s % 4 === 2) this.hiss(.05, 5200, .035, at);
      this.next += heat > .6 ? .17 : .21;
    }
  }
  tone(f, d, g, type = 'sine', at = 0, slide = 1, dest = this.out) { const c = this.c, t = c.currentTime + Math.max(0, at), o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a); a.connect(dest); if (d > .5) a.connect(this.verb); o.start(t); o.stop(t + d + .05); }
  hiss(d, f, g, at = 0, f2 = f, q = 1.2) { const c = this.c, t = c.currentTime + Math.max(0, at), s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(a).connect(this.out); s.start(t, Math.random()); s.stop(t + d + .05); }
  thump(at, g, f = 92) { this.tone(f, .28, g, 'sine', at, .42); }
  bell(f, g, d = 4) { for (const [r, a] of [[.5, .5], [1, 1], [1.19, .6], [1.5, .45], [2, .4], [2.74, .25], [4.1, .12]]) this.tone(f * r, d / Math.sqrt(r), g * a, 'sine'); }
  play(e) {
    if (!this.c || !this.on) return; const r = .9 + Math.random() * .22;
    switch (e.type) {
      case 'swing': this.hiss(.16, 900 * r, e.n === 2 ? .3 : .2, 0, 2600 * r); break;
      case 'hit': this.thump(0, e.big ? .6 : .38, 150 * r); this.hiss(.09, (e.kind === 'bell' ? 3200 : 1500) * r, e.big ? .5 : .32, 0, 500); if (e.kind === 'bell') this.bell(300 * r, .05, .8); if (!e.lit && e.team) this.hiss(.2, 300, .15); break;
      case 'dodge': this.hiss(.2, 500 * r, .22, 0, 1500); break;
      case 'perfect': this.tone(880, .7, .14, 'triangle'); this.tone(1318, .9, .1, 'triangle', .05); break;
      case 'gutter': this.tone(520 * r, .5, .07, 'triangle', 0, .6); break;
      case 'snuff': this.hiss(.45, 3400 * r, .34, 0, 700); this.thump(0, .5, 120); this.tone(660 * r, .6, .07, 'triangle', .04); break;
      case 'recallStart': this.tone(330, .9, .09, 'sine', 0, 1.5); break;
      case 'recall': [440, 554, 659, 880].forEach((f, i) => this.tone(f, 1.6, .1, 'triangle', i * .07)); break;
      case 'flare': this.hiss(.9, 300, .6, 0, 3800, .5); this.thump(0, .8, 80); this.tone(440, 1.4, .12, 'triangle'); break;
      case 'burn': this.hiss(2, 240, .6, 0, 4200, .4); this.bell(220, .18, 5); this.tone(110, 3, .2, 'sawtooth', 0, .5); break;
      case 'brazier': this.hiss(.7, 400, .4, 0, 2400, .6); this.tone(330, 1, .09, 'triangle'); break;
      case 'douse': this.hiss(.9, 3000, .4, 0, 300); this.tone(196, 1.2, .12, 'triangle', 0, .7); break;
      case 'toll': this.bell(98, .3, 5); this.thump(0, .7, 60); break;
      case 'slam': this.thump(0, .9, 70); this.hiss(.4, 400, .5, 0, 120); break;
      case 'stagger': this.bell(392, .16, 2.4); break;
      case 'shoot': e.kind === 'arrow' ? this.hiss(.1, 2400 * r, .12, 0, 4200) : this.tone(300 * r, .4, .08, 'sine', 0, 1.6); break;
      case 'splash': this.hiss(.2, 700 * r, .2, 0, 200); break;
      case 'gate': this.thump(0, .6, 74); this.hiss(.12, 600, .3); break;
      case 'fall': this.tone(196 * r, 1, .13, 'triangle', 0, .5); break;
      case 'summon': this.tone(294, .25, .1, 'triangle'); this.tone(392, .4, .1, 'triangle', .1); break;
      case 'deny': this.tone(140, .12, .1, 'square'); break;
      case 'wave': this.bell(147, .16, 4); break;
      case 'end': e.result === 'won' ? [220, 277, 330, 440].forEach((f, i) => this.tone(f, 3, .12, 'triangle', .5 + i * .22)) : [220, 208, 165, 110].forEach((f, i) => this.tone(f, 2.4, .14, 'triangle', i * .4)); break;
    }
  }
}

// View, input and page. Reads the battle, never changes its rules.
const $ = id => document.getElementById(id), GROUND = 432, rnd = (a, b) => a + Math.random() * (b - a);

class View {
  constructor(canvas) {
    this.gfx = new Compositor(canvas); this.over = $('over'); this.oc = this.over.getContext('2d');
    this.reset(); this.setStyle(STYLES[location.hash.slice(1)] ? location.hash.slice(1) : 'engraving');
  }
  reset() { this.rigs = new Map(); this.fx = []; this.cam = 100; this.t = 0; this.shake = 0; this.flash = 0; this.hush = 0; this.trail = []; this.floats = []; }
  setStyle(key) { this.gfx.use(key); this.style = STYLES[key]; document.body.dataset.style = key; document.body.style.setProperty('--hot', this.style.hud); }
  layout() {
    const box = $('stage').getBoundingClientRect(), ar = box.width / box.height, vw = clamp(VH * ar, 880, 1250), w = Math.min(box.width, box.height * vw / VH), h = w * VH / vw, dpr = Math.min(devicePixelRatio || 1, 2);
    Object.assign($('frame').style, { width: w + 'px', height: h + 'px' }); $('frame').style.setProperty('--u', h / 540 + 'px');
    this.gfx.resize(vw, Math.round(clamp(h * dpr, 360, 1000))); this.over.width = w * dpr; this.over.height = h * dpr; this.ok = h / VH * dpr;
  }
  puff(n, f) { for (let i = 0; i < n; i++) if (this.fx.length < 260) this.fx.push({ life: 0, g: 0, drag: 1, ...f(i) }); }
  sparks(x, y, n, dir, col, sp = 380) { this.puff(n, () => { const a = rnd(-1.1, 1.1) + (dir < 0 ? PI : 0), s = rnd(.25, 1) * sp; return { k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 700, max: rnd(.18, .45), r: rnd(1, 2.6), c: col }; }); }
  chunks(x, y, n, dir, col) { this.puff(n, () => ({ k: 'chunk', x, y, vx: dir * rnd(30, 260) + rnd(-60, 60), vy: rnd(-260, -40), g: 900, max: rnd(.5, .9), r: rnd(2, 5.5), rot: rnd(0, 6), c: col })); }
  smoke(x, y, n, r = 14) { this.puff(n, () => ({ k: 'smoke', x: x + rnd(-14, 14), y: y + rnd(-20, 20), vx: rnd(-18, 18), vy: rnd(-75, -25), drag: 1, max: rnd(.7, 1.5), r: rnd(.6, 1.3) * r })); }
  say(x, text, gold) { this.floats.push({ x, text, gold, t: 0 }); }
  on(e) {
    const s = this.style, y = GROUND + 14 - (e.y || 60), pl = s.pal;
    switch (e.type) {
      case 'hit': this.sparks(e.x, y, e.big ? 16 : 8, e.dir, e.lit ? s.spark : s.cold, e.big ? 560 : 380); if (e.team) this.chunks(e.x, y, e.big ? 8 : 4, e.dir, e.kind === 'bell' ? pl.bronze : pl.wax); this.shake = Math.max(this.shake, e.big ? 7 : e.kind === 'hero' ? 8 : 2.5); this.fx.push({ k: 'star', x: e.x, y, life: 0, max: .1, r: e.big ? 46 : 28, vx: 0, vy: 0, g: 0, drag: 1, rot: rnd(0, 3) }); break;
      case 'snuff': this.smoke(e.x, GROUND - 50, 12, 20); this.chunks(e.x, GROUND - 40, 12, 0, pl.wax); this.puff(e.kind === 'bell' ? 24 : 8, () => ({ k: 'ember', x: e.x, y: GROUND - 50, vx: rnd(-140, 140), vy: rnd(-260, -120), max: rnd(.6, 1), r: rnd(2, 3.6), c: s.ember })); this.shake = 6; this.say(e.x, '+' + (e.kind === 'bell' ? 50 : 9) + ' Ember'); break;
      case 'recall': this.puff(26, () => ({ k: 'ember', x: e.x + rnd(-20, 20), y: GROUND - rnd(0, 90), vx: rnd(-30, 30), vy: rnd(-150, -40), max: rnd(.7, 1.6), r: rnd(1.5, 3.4), c: s.ember })); this.ring(e.x, 130); this.flash = .16; this.say(e.x, e.name, true); break;
      case 'flare': this.ring(e.x, 380); this.flash = .5; this.shake = 12; this.sparks(e.x, GROUND - 90, 30, 1, s.spark, 800); this.sparks(e.x, GROUND - 90, 30, -1, s.spark, 800); break;
      case 'burn': this.ring(e.x, 1100); this.flash = .95; this.shake = 14; this.puff(40, () => ({ k: 'ember', x: e.x + rnd(-14, 14), y: GROUND - rnd(0, 100), vx: rnd(-60, 60), vy: rnd(-320, -60), max: rnd(1, 2.2), r: rnd(1.5, 4), c: s.ember })); this.say(e.x, e.name + ' is forgotten', true); break;
      case 'toll': this.shake = 9; break; case 'slam': this.shake = 14; this.smoke(e.x, GROUND, 10, 18); break;
      case 'brazier': this.flash = .12; this.puff(18, () => ({ k: 'ember', x: e.x, y: GROUND - 80, vx: rnd(-70, 70), vy: rnd(-220, -60), max: rnd(.5, 1.2), r: rnd(1.5, 3), c: s.ember })); this.say(e.x, 'Ground held', true); break;
      case 'douse': this.smoke(e.x, GROUND - 80, 12, 18); this.hush = 1; this.say(e.x, 'Brazier lost'); break;
      case 'dodge': this.smoke(e.x, GROUND + 10, 4, 10); break; case 'perfect': this.say(e.x, 'Perfect dodge', true); this.ring(e.x, 70); break;
      case 'splash': this.sparks(e.x, GROUND + 10 - (e.y || 0), 7, 1, s.cold, 200); this.smoke(e.x, GROUND - (e.y || 0), 3, 8); break;
      case 'summon': this.say(e.x, e.name, true); break; case 'fall': this.smoke(e.x, GROUND, 6, 14); this.say(e.x, e.name + ' has fallen'); break;
      case 'stagger': this.say(e.x, 'The bell cracks', true); this.shake = 10; break; case 'gate': this.shake = 5; this.smoke(250, GROUND - 40, 3, 12); break;
    }
  }
  ring(x, r) { this.fx.push({ k: 'ring', x, y: GROUND - 30, r, life: 0, max: .55, vx: 0, vy: 0, g: 0, drag: 1 }); }

  glow(c, x, y, r, col, a = 1) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(.35, shade(col, .55)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  flame(c, x, y, s, seed = 0) {
    const [a, b, d] = this.style.flame, t = this.t;
    this.glow(c, x, y - s * .5, s * 3.1, d, .55);
    for (const [k, col, o] of [[1, d, 0], [.72, b, 1], [.42, a, 2]]) {
      const h = s * 2 * k * (1 + .16 * Math.sin(t * 11 + seed + o) + .1 * Math.sin(t * 23 + seed)), w = s * .62 * k, l = Math.sin(t * 7 + seed + o * .7) * s * .3;
      c.fillStyle = col; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 1.3, y - h * .45, x + l, y - h); c.quadraticCurveTo(x + w * 1.3, y - h * .4, x + w, y); c.quadraticCurveTo(x, y + s * .3, x - w, y); c.fill();
    }
  }
  drawUnit(u, B, dt) {
    let r = this.rigs.get(u.id); const target = poseFor(u, this.t);
    if (!r) this.rigs.set(u.id, r = { pose: target, cloth: new Cloth(), x: u.x, face: u.face });
    const k = 1 - Math.exp(-dt * (u.state === 'atk' || u.state === 'toll' ? 60 : u.state === 'dodge' ? 40 : 20)); r.pose = mix(r.pose, target, k);
    const J = solve(u.kind, r.pose); if (u.kind === 'hero') r.cloth.step(J, (u.x - r.x) * u.face, this.t); r.x = u.x;
    const c = this.gfx.ac, e = this.gfx.ec, x = u.x - this.cam, y = GROUND + u.depth; if (x < -220 || x > this.gfx.vw + 220) return;
    const { parts, glow } = costume(u, J, r.cloth, this.t);
    let alpha = 1, sy = 1; if (u.state === 'die' && u.kind !== 'hero') { const q = clamp(u.t / 1.1); if (u.team === 1) { sy = 1 - q * .75; alpha = 1 - q * q; } else alpha = 1 - clamp(q * 1.6 - .6); }
    if (u.state === 'burn') { alpha = 1 - clamp(u.t / .9); sy = 1 + u.t * .25; } if (u.state === 'gutter') alpha = .82 + .18 * Math.sin(this.t * 24);
    const sw = u.kind === 'bell' ? 78 : u.kind === 'runner' ? 42 : 28, lean = clamp((x + this.cam - 150) * .03, 0, 26);
    c.globalAlpha = alpha * (this.style.key === 'engraving' ? .13 : .42); c.fillStyle = '#05050a'; c.beginPath(); c.ellipse(x + lean, y + 3, sw + lean, 6, 0, 0, 7); c.fill();
    const jit = u.state === 'gutter' || (u.flash && B.freeze > 0) ? rnd(-1.6, 1.6) : 0;
    c.save(); c.globalAlpha = alpha; c.translate(x + jit, y); c.scale(u.face, sy); c.lineJoin = 'round'; paintActor(c, u, parts, J, this.style); c.restore();
    const enemy = u.team === 1, col = enemy ? (u.kind === 'bell' ? this.style.flame[2] : this.style.flame[1]) : this.style.flame[1];
    this.after.push(() => {
    for (const [gx, gy, gr] of glow) this.glow(e, x + gx * u.face, y + gy * sy, gr * 1.5, col, alpha * .9);
    if (u.state === 'gutter') this.flame(e, x + J.head.x * u.face, y + J.head.y - 14, u.kind === 'bell' ? 15 : 8 * (1 - clamp(u.t / 5) * .6), u.id);
    });
    if (u.kind === 'hero') {
      this.lan = { x: u.x + J.lan.x * u.face, y: y + J.lan.y }; const a = COMBO[u.combo];
      const live = (u.state === 'atk' && u.t > a.at - .07 && u.t < a.at + .09); if (live) this.trail.push([u.x + J.tip.x * u.face, y + J.tip.y, u.x + J.base.x * u.face, y + J.base.y]); if (!live || this.trail.length > 9) this.trail.shift();
    }
    if (u.recalled || (u.name && u.kind !== 'hero')) { const a = clamp(.55 * alpha); this.label(x, y - (u.kind === 'bell' ? 225 : 128), u.name.split(' ')[0], u.recalled ? 'gold' : '', a); if (u.hp < u.max && u.active) this.bar(x, y - 122, 34, u.hp / u.max, u.recalled); }
    else if (enemy && u.active && u.hp < u.max && u.kind !== 'bell') this.bar(x, y - (u.kind === 'runner' ? 84 : 122), 34, u.hp / u.max);
  }
  label(x, y, s, kind, a = 1, size = 13) { const c = this.oc; c.globalAlpha = a; c.font = `600 ${Math.max(size, 11 / this.ok * Math.min(devicePixelRatio || 1, 2))}px Alegreya, Georgia, serif`; c.textAlign = 'center'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(8,6,8,.85)'; c.strokeText(s, x, y); c.fillStyle = kind === 'gold' ? this.style.hud : '#f3ead8'; c.fillText(s, x, y); c.globalAlpha = 1; }
  bar(x, y, w, v, gold) { const c = this.oc; c.fillStyle = 'rgba(8,6,8,.8)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 5); c.fillStyle = gold ? this.style.hud : '#f3ead8'; c.fillRect(x - w / 2, y, w * clamp(v), 3); }

  draw(B, dt) {
    const g = this.gfx, vw = g.vw, h = B.hero, s = this.style, w = B.freeze > 0 ? 0 : B.slow > 0 ? dt * .35 : dt; this.t += dt;
    const boss = B.units.find(u => u.kind === 'bell' && u.team === 1), goal = clamp(h.x - vw * .42 + h.face * 50 + (boss && Math.abs(boss.x - h.x) < 700 ? (boss.x - h.x) * .22 : 0), 0, WORLD - vw + 60);
    this.cam += (goal - this.cam) * (1 - Math.exp(-dt * 3.6)); this.shake *= Math.exp(-dt * 11); this.flash *= Math.exp(-dt * 6.5); this.hush += ((B.isLit(h.x) && !(B.over?.result === 'lost') ? 0 : 1) - this.hush) * Math.min(1, dt * 2);
    g.begin(); const c = g.ac, e = g.ec, o = this.oc; o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, this.over.width, this.over.height); o.setTransform(this.ok, 0, 0, this.ok, 0, 0);
    const fl = .94 + .06 * Math.sin(this.t * 9) * Math.sin(this.t * 3.1), warm = [1, .74, .42], out = B.over?.result === 'lost' ? clamp(1 - B.over.t / 1.5) : 1, L = [];
    L.push({ x: 150 - this.cam, y: 96, r: 600, i: fl * 1.05 * out, c: warm }); if (150 - this.cam > -80 && out > .05) this.flame(e, 150 - this.cam, 112, 17 * out, 1);
    for (const b of B.braziers) if (b.lit) { const x = b.x - this.cam; L.push({ x, y: 340, r: 330, i: fl, c: warm }); if (x > -90 && x < vw + 90) this.flame(e, x, 358, 15, b.x); if (Math.random() < dt * 7) this.puff(1, () => ({ k: 'ember', x: b.x + rnd(-10, 10), y: 335, vx: rnd(-14, 14), vy: rnd(-90, -40), max: rnd(.8, 1.7), r: rnd(1, 2.2), c: s.ember })); if (b.hp < 70) this.bar(x, 322, 44, b.hp / 70, true); }
    if (B.flareLight > 0) L.push({ x: h.x - this.cam, y: 320, r: B.flareLight > 2.2 ? 1500 : 560, i: clamp(B.flareLight) * .95, c: [1, .84, .56] });
    if (this.lan) L.push({ x: this.lan.x - this.cam, y: this.lan.y + 40, r: 190, i: h.state === 'die' ? .2 : .85, c: warm });
    for (const u of B.units) if (u.recalled && L.length < 12) L.push({ x: u.x - this.cam, y: 370, r: 110, i: .5, c: warm });
    for (const q of B.shots) if (q.type === 'wax' && L.length < 14) L.push({ x: q.x - this.cam, y: GROUND - q.y, r: 90, i: .5, c: [.6, .85, .9] });

    for (const r of B.rings) for (const d of [-1, 1]) { const x = r.x + d * r.r - this.cam, a = 1 - r.r / 660; for (let i = 0; i < 4; i++) { e.globalAlpha = a * (1 - i * .23); e.strokeStyle = s.flame[i ? 2 : 1]; e.lineWidth = 7 - i; e.beginPath(); e.ellipse(x - d * i * 13, GROUND - 22, 10, 62 - i * 8, 0, 0, 7); e.stroke(); } e.globalAlpha = 1; L.length < 14 && L.push({ x, y: 400, r: 110, i: a * .6, c: warm }); }
    this.after = []; for (const u of [...B.units].sort((a, b) => a.depth - b.depth)) this.drawUnit(u, B, w);
    e.globalCompositeOperation = 'destination-out'; e.globalAlpha = .85; e.drawImage(g.act, 0, 0, vw, VH); e.globalAlpha = 1; e.globalCompositeOperation = 'lighter'; // bodies hide the fires behind them
    for (const f of this.after) f();
    for (const id of this.rigs.keys()) if (!B.units.some(u => u.id === id)) this.rigs.delete(id);

    for (const q of B.shots) { const x = q.x - this.cam, y = GROUND + 12 - q.y, a = Math.atan2(-q.vy, q.vx); if (q.type === 'wax') { this.glow(e, x, y, 20, s.cold, .9); c.fillStyle = s.pal.drip; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } else { c.strokeStyle = s.pal.steel; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - Math.cos(a) * 22, y - Math.sin(a) * 22); c.lineTo(x, y); c.stroke(); this.glow(e, x, y, 9, s.flame[1], .7); } }
    if (this.trail.length > 1) { const T = this.trail; for (let i = 1; i < T.length; i++) { const [a, b, p, q] = T[i - 1], [a2, b2, p2, q2] = T[i], k = i / T.length; e.globalAlpha = k * .62; e.fillStyle = s.flame[k > .75 ? 0 : 1]; e.beginPath(); e.moveTo(a - this.cam, b); e.lineTo(a2 - this.cam, b2); e.lineTo(lerp(a2, p2, k * .8) - this.cam, lerp(b2, q2, k * .8)); e.lineTo(lerp(a, p, k * .7) - this.cam, lerp(b, q, k * .7)); e.fill(); } e.globalAlpha = 1; }
    if (h.state === 'recall') { const t = B.guttering(), k = clamp(h.t / .85); if (t) { const x = t.x - this.cam; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI + this.t * 2, r = 70 * (1 - k) + 14; this.glow(e, x + Math.cos(a) * r, GROUND - 50 + Math.sin(a) * r, 9, s.flame[1], .9); } this.label(x, GROUND - 130, 'Saying the name', 'gold', 1, 15); this.bar(x, GROUND - 122, 70, k, true); } }
    this.drawFx(c, e, w);
    for (const u of B.units) if (u.state === 'gutter' && u.team === 1 && !B.over && h.state !== 'recall') this.label(u.x - this.cam, GROUND - (u.kind === 'bell' ? 175 : 108), 'Snuff or recall', 'gold', .85 + .15 * Math.sin(this.t * 8), u.kind === 'bell' ? 19 : 14);
    for (const f of this.floats) { f.t += dt; this.label(clamp(f.x - this.cam, 70, vw - 70), GROUND - 150 - f.t * 26, f.text, f.gold ? 'gold' : '', clamp(2.2 - f.t * 1.2), 17); } this.floats = this.floats.filter(f => f.t < 1.85).slice(-6);
    const sk = this.shake > .2 ? [rnd(-1, 1) * this.shake, rnd(-1, 1) * this.shake * .6] : [0, 0];
    g.render({ cam: this.cam, t: this.t, lights: L, flash: this.flash, hush: this.hush, shake: sk });
  }
  drawFx(c, e, dt) {
    for (const f of this.fx) {
      f.life += dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'chunk' && f.y > GROUND + 18) { f.y = GROUND + 18; f.vy *= -.3; f.vx *= .6; }
      const k = 1 - f.life / f.max, x = f.x - this.cam; if (k <= 0) continue;
      if (f.k === 'spark') { e.globalAlpha = clamp(k * 1.5); e.strokeStyle = f.c; e.lineWidth = f.r * 1.5; e.beginPath(); e.moveTo(x, f.y); e.lineTo(x - f.vx * .03, f.y - f.vy * .03); e.stroke(); }
      else if (f.k === 'ember') { f.vx += Math.sin(this.t * 5 + f.r * 9) * 60 * dt; this.glow(e, x, f.y, f.r * 3.4, f.c, clamp(k * 1.4)); }
      else if (f.k === 'star') { e.globalAlpha = k; e.fillStyle = this.style.flame[0]; e.beginPath(); for (let i = 0; i < 8; i++) { const a = f.rot + i * PI / 4, r = i % 2 ? f.r * .22 : f.r * (i % 4 ? .7 : 1.1); e.lineTo(x + Math.cos(a) * r, f.y + Math.sin(a) * r); } e.fill(); }
      else if (f.k === 'ring') { const q = ease(1 - k); e.globalAlpha = k; e.strokeStyle = this.style.flame[1]; e.lineWidth = 12 * k + 1; e.beginPath(); e.ellipse(x, f.y, f.r * q, f.r * q * .34, 0, 0, 7); e.stroke(); }
      else if (f.k === 'chunk') { c.save(); c.globalAlpha = clamp(k * 3); c.translate(x, f.y); c.rotate(f.rot + f.life * 9); c.fillStyle = f.c; c.fillRect(-f.r, -f.r * .6, f.r * 2, f.r * 1.2); c.restore(); }
      else { c.globalAlpha = k * .3; c.fillStyle = this.style.key === 'paper' ? '#cdb6b0' : this.style.key === 'engraving' ? '#777' : '#8a94a0'; c.beginPath(); c.arc(x, f.y, f.r * (1.6 - k * .7), 0, 7); c.fill(); }
      e.globalAlpha = c.globalAlpha = 1;
    }
    this.fx = this.fx.filter(f => f.life < f.max);
  }
}

class App {
  constructor() {
    this.view = new View($('game')); this.sound = new Sound(); this.battle = new Battle(); this.state = 'menu'; this.acc = 0; this.last = 0; this.keys = {}; this.stick = 0;
    this.pickers(); this.controls(); new ResizeObserver(() => this.view.layout()).observe($('stage')); this.view.layout(); this.frames = []; requestAnimationFrame(t => this.loop(t));
  }
  pickers() {
    for (const box of [$('styles'), $('styles2')]) { box.innerHTML = Object.entries(STYLES).map(([k, s]) => `<button data-k="${k}" aria-pressed="false">${s.name}</button>`).join(''); box.onclick = e => { const k = e.target.dataset.k; if (k) this.pick(k); }; }
    this.pick(this.view.style.key);
  }
  pick(k) { if (this.view.style.key !== k) this.view.setStyle(k); document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('note').textContent = STYLES[k].note; }
  play() { this.battle = new Battle(); this.view.reset(); this.state = 'play'; this.sound.start(); $('menu').hidden = $('result').hidden = $('paused').hidden = true; $('hud').hidden = false; this.banner('The Lamp still burns', 'Hold the gate. Fight inside the light.'); }
  pause(p) { if (this.state !== (p ? 'play' : 'pause')) return; this.state = p ? 'pause' : 'play'; $('paused').hidden = !p; this.stick = 0; this.keys = {}; if (this.sound.c) p ? this.sound.c.suspend() : this.sound.c.resume(); }
  banner(a, b) { $('bt').textContent = a; $('bs').textContent = b; const el = $('banner'); el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); }
  act(a, down = true) {
    const i = this.battle.input; if (a === 'alt') i.hold = down; if (!down || this.state !== 'play') return;
    if (a === 'attack') i.attack = true; else if (a === 'dodge') i.dodge = true; else if (a === 'alt') i.alt = true; else if (a === 'ward' || a === 'bow') this.battle.summon(a); else if (a === 'brazier') this.battle.lightBrazier(); else if (a === 'burn') this.battle.burnName();
  }
  controls() {
    const map = { KeyJ: 'attack', KeyX: 'attack', Space: 'dodge', KeyK: 'dodge', KeyL: 'alt', KeyE: 'alt', Digit1: 'ward', Digit2: 'bow', Digit3: 'brazier', KeyF: 'brazier', Digit4: 'burn' };
    addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') return this.pause(this.state === 'play'); if (this.state !== 'play') return; this.keys[e.code] = 1; if (map[e.code] && !e.repeat) this.act(map[e.code]); if (map[e.code] || e.code.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', e => { this.keys[e.code] = 0; if (map[e.code]) this.act(map[e.code], false); });
    document.querySelectorAll('[data-act]').forEach(b => { b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); this.act(b.dataset.act); }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); this.act(b.dataset.act, false); }; });
    const z = $('zone'), k = $('knob'); let id = null, ox = 0;
    z.onpointerdown = e => { if (this.state !== 'play') return; if (e.pointerType === 'mouse' && e.button === 0 && !matchMedia('(pointer:coarse)').matches) return this.act('attack'); id = e.pointerId; z.setPointerCapture(id); ox = e.clientX; const r = z.getBoundingClientRect(); k.parentNode.style.left = e.clientX - r.left + 'px'; k.parentNode.style.top = e.clientY - r.top + 'px'; k.parentNode.classList.add('on'); };
    z.onpointermove = e => { if (e.pointerId !== id) return; const d = clamp(e.clientX - ox, -46, 46); this.stick = Math.abs(d) < 8 ? 0 : clamp(d / 34, -1, 1); k.style.transform = `translateX(${d}px)`; };
    z.onpointerup = z.onpointercancel = e => { if (e.pointerId !== id) return; id = null; this.stick = 0; k.style.transform = ''; k.parentNode.classList.remove('on'); };
    $('play').onclick = $('again').onclick = $('restart').onclick = () => this.play(); $('resume').onclick = () => this.pause(false); $('pause').onclick = () => this.pause(true);
    $('mute').onclick = () => { const m = this.sound.on; this.sound.mute(m); $('mute').textContent = m ? 'Sound off' : 'Sound on'; };
    addEventListener('blur', () => this.pause(true)); document.addEventListener('visibilitychange', () => document.hidden && this.pause(true)); addEventListener('contextmenu', e => e.preventDefault());
  }
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const raw = (now - this.last) / 1000, dt = Math.min(.05, raw); this.last = now; this.frames.push(raw); if (this.frames.length > 120) this.frames.shift();
    if (this.state !== 'pause') this.advance(dt); if (!document.hidden) this.view.draw(this.battle, this.state === 'pause' ? 0 : dt);
  }
  advance(dt) {
    const B = this.battle; if (this.state === 'play') {
      const K = this.keys; B.input.move = clamp(this.stick + (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), -1, 1);
      this.acc += dt; while (this.acc >= 1 / 60) { B.step(1 / 60); this.acc -= 1 / 60; }
      for (const e of B.events) { this.view.on(e); this.sound.play(e); if (e.type === 'wave') this.banner(e.title, ['Snuff the fallen for Ember, or recall them by name.', 'Runners go for your light. Put soldiers near it.', 'Dodge through the tolls. He leaves gaps between strokes.'][e.n - 1]); } B.events.length = 0;
      this.hud(B); this.sound.tick(B.over ? 0 : clamp(B.foes().length / 6 + (B.units.some(u => u.kind === 'bell') ? .5 : 0))); if (B.over && B.over.t > (B.over.result === 'won' ? 2.4 : 1.6)) this.finish(B);
    }
  }
  hud(B) {
    const h = B.hero, w = (id, v) => $(id).style.transform = `scaleX(${clamp(v)})`, g = B.guttering(), boss = B.units.find(u => u.kind === 'bell' && u.team === 1);
    w('hp', h.hp / h.max); w('flame', B.flame / 100); w('gate', B.keep.hp / B.keep.max); $('ember').textContent = Math.floor(B.ember); $('boss').hidden = !boss; if (boss) w('bossbar', boss.hp / boss.max);
    const set = (a, label, on, hot) => { const b = document.querySelector(`[data-act=${a}]`), t = b.firstElementChild; if (t.textContent !== label) t.textContent = label; b.classList.toggle('off', !on); b.classList.toggle('hot', !!hot); };
    set('attack', g ? 'Snuff' : 'Strike', true, g); set('alt', g ? 'Recall' : 'Flare', g ? B.ember >= 10 : B.flame >= 100, g || B.flame >= 100); set('ward', 'Warden', B.canSummon('ward')); set('bow', 'Bowman', B.canSummon('bow'));
    const br = B.brazierInReach(); set('brazier', 'Light brazier', br && B.ember >= 20, br); set('burn', B.tally.burned.length ? 'Name burned' : 'Burn a name', B.canBurn());
  }
  finish(B) {
    if (this.state !== 'play') return; this.state = 'done'; const won = B.over.result === 'won', T = B.tally, row = (a, l) => l.length ? `<p><b>${a}</b> ${l.join(', ')}</p>` : '';
    $('rt').textContent = won ? 'The bell is quiet' : 'The Lamp is out'; $('rl').textContent = B.over.line; $('rn').innerHTML = `<p><b>Snuffed</b> ${T.snuffed}</p>` + row('Called back', T.recalled) + row('Fallen', T.lost) + row('Burned', T.burned.map(() => '—')) + (T.burned.length ? '<p class="dim">You burned a name. Nobody here can tell you whose.</p>' : '');
    $('hud').hidden = true; $('result').hidden = false; $('again').focus();
  }
}
try { window.app = new App(); } catch (e) { $('menu').innerHTML = '<h1>Candlewake</h1><p></p>'; $('menu').lastChild.textContent = e.message; console.error(e); }

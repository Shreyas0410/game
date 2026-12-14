// One round. Rules only: nothing here draws. Every enemy arrives once and is introduced by name.
const DOOR = 330, FORGE = 1262, HOLD = 2350, SPAWN = 4060;
const KIND = { // good
  mull: { n: 'Mull', side: 1, hp: 420, v: 165, stride: 268, gun: { r: 620, d: 34, cd: 1.25, hits: 3 }, hit: { r: 150, d: 36, cd: .55, act: 'melee', hits: 3, push: 190 }, role: 'Hero. Gun at range, shovel up close.' },
  marda: { n: 'Marda', side: 1, hp: 1, v: 0, role: 'Smith. Every hammer blow is one iron.' },
  spearman: { n: 'Spearman', side: 1, hp: 100, v: 120, stride: 268, cost: 10, wait: 1.6, hit: { r: 205, d: 15, cd: .75, hits: 2, push: 40 }, role: 'Cheap. Long reach.' },
  fen: { n: 'Archer', side: 1, hp: 70, v: 118, stride: 268, cost: 12, wait: 2, gun: { r: 640, d: 17, cd: 1.0, shot: 1 }, role: 'Shoots over the line.' },
  footman: { n: 'Footman', side: 1, hp: 190, v: 112, stride: 268, cost: 14, wait: 2.2, hit: { r: 140, d: 20, cd: .7, hits: 1, push: 70 }, role: 'Sword and shield. Holds the line.' },
  knight: { n: 'Knight', side: 1, hp: 380, v: 98, stride: 268, cost: 30, wait: 5, hit: { r: 190, d: 44, cd: .95, hits: 3, push: 200 }, s: 1.07, role: 'Slow, heavy, hits three at once.' },
  // evil
  skeleton: { n: 'Skeleton soldier', side: -1, hp: 70, v: 72, stride: 268, hit: { r: 140, d: 11, cd: .9, hits: 1, push: 30 }, role: 'From The Long Watch' },
  zombie: { n: 'Zombie', side: -1, hp: 85, v: 46, stride: 190, hit: { r: 105, d: 12, cd: 1, hits: 1, push: 30 }, role: 'From Hearthgrave' },
  zombie2: { n: 'Zombie', side: -1, hp: 85, v: 50, stride: 190, hit: { r: 105, d: 12, cd: 1, hits: 1, push: 30 }, role: 'From Hearthgrave' },
  drowned: { n: 'Drowned sailor', side: -1, hp: 150, v: 42, stride: 190, hit: { r: 110, d: 17, cd: 1.1, hits: 1, push: 50 }, role: 'From False Light' },
  wolf: { n: 'Werewolf', side: -1, hp: 95, v: 190, stride: 285, hit: { r: 120, d: 15, cd: .55, hits: 1, push: 60 }, s: 1.02, role: 'From Both Sides of the Wall' },
  noble: { n: 'Vampire noble', side: -1, hp: 150, v: 84, stride: 215, hit: { r: 125, d: 20, cd: .8, hits: 1, push: 40, heal: 14 }, role: 'From Below Stairs' },
  saint: { n: 'Porcelain saint', side: -1, hp: 190, v: 52, stride: 115, hit: { r: 330, d: 13, cd: 1.6, hits: 4, push: 90, holy: 1 }, s: 1.06, role: 'From The Debt of Saints' },
  root: { n: 'Root-man', side: -1, hp: 950, v: 40, stride: 250, hit: { r: 190, d: 46, cd: 1.3, hits: 4, push: 280 }, s: 1.42, boss: 1, role: 'From Green Wood' },
};
const GOOD = ['mull', 'marda', 'footman', 'spearman', 'knight', 'fen'], EVIL = ['skeleton', 'zombie', 'drowned', 'zombie2', 'noble', 'wolf', 'saint', 'root'];
const ROUND = [[1, 'skeleton', 2], [7, 'skeleton', 2], [14, 'zombie', 2], [17, 'zombie2', 2], [28, 'drowned', 2], [36, 'skeleton', 2], [41, 'wolf', 3], [52, 'noble', 1], [55, 'noble', 1], [61, 'zombie', 2], [66, 'saint', 1], [72, 'drowned', 1], [75, 'wolf', 2], [82, 'root', 1], [85, 'skeleton', 3], [92, 'zombie2', 2], [97, 'saint', 1], [101, 'noble', 1]];
const SMITHY = { beat: [1.3, .8, .5, .32], cap: [30, 60, 100, 160], cost: [15, 35, 70] };
let ID = 0;

class Fighter {
  constructor(kind, x) {
    const d = KIND[kind];
    Object.assign(this, { id: ++ID, kind, d, side: d.side, x, lane: kind === 'mull' ? 22 : 4 + (ID * 13) % 40, hp: d.hp, max: d.hp, state: 'walk', t: 0, dist: Math.random() * 200, gcd: 0, mcd: 0, flash: 0, kx: 0 });
  }
  go(s) { this.state = s; this.t = 0; this.done = false; }
  get alive() { return this.state !== 'die'; }
}

class Battle {
  constructor() {
    this.u = []; this.ev = []; this.shots = []; this.time = 0; this.stop = 0; this.over = null; this.iron = 14; this.level = 0; this.beat = 0; this.door = 300; this.move = 0; this.auto = false; this.seen = new Set(); this.skill = 0; this.kills = 0;
    this.q = ROUND.map(r => [...r]); this.cards = ['spearman', 'fen', 'footman', 'knight'].map(k => ({ k, left: 0 }));
    this.hero = this.add('mull', 1750); this.add('footman', 2050); this.add('fen', 1620);
  }
  emit(t, o = {}) { this.ev.push({ t, ...o }); }
  add(k, x) { const f = new Fighter(k, x); this.u.push(f); return f; }
  foes() { return this.u.filter(f => f.side < 0 && f.alive); }
  army() { return this.u.filter(f => f.side > 0 && f !== this.hero && f.alive); }

  // ---- player commands
  canCall(c) { return !this.over && c.left <= 0 && this.iron >= KIND[c.k].cost && this.army().length < 14; }
  call(i) { const c = this.cards[i]; if (!this.canCall(c)) return this.emit('deny'); this.iron -= KIND[c.k].cost; c.left = KIND[c.k].wait; const f = this.add(c.k, FORGE + 130); this.emit('call', { x: f.x, k: c.k }); }
  heat() { if (this.level > 2 || this.iron < SMITHY.cost[this.level]) return this.emit('deny'); this.iron -= SMITHY.cost[this.level++]; this.emit('heat'); }
  blast() {
    const h = this.hero; if (this.skill > 0 || !h.alive || this.over) return this.emit('deny');
    this.skill = 12; h.go('gun'); h.done = true; this.stop = .08;
    for (const f of this.foes()) if (f.x > h.x - 40 && f.x < h.x + 760) this.hurt(f, 85, 420, h);
    this.emit('blast', { x: h.x });
  }

  near(a, r) { let b = null, bd = r; for (const o of this.u) if (o.side !== a.side && o.alive) { const d = (o.x - a.x) * a.side; if (d > -70 && Math.abs(d) < bd) { bd = Math.abs(d); b = o; } } return b; }
  hurt(f, d, push) {
    if (!f.alive || this.over) return;
    f.hp -= d; f.flash = .1; f.kx = -f.side * push * (f.d.boss ? .06 : f.kind === 'knight' ? .3 : f === this.hero ? .35 : 1); this.emit('hit', { x: f.x, big: d > 30, side: f.side, k: f.kind });
    if (f.hp <= 0) { f.go('die'); if (f.side < 0) this.kills++; this.emit('die', { x: f.x, k: f.kind }); if (f === this.hero) this.end(false); }
  }
  end(win) { if (this.over) return; this.over = { win, t: 0 }; this.emit('end', { win }); }

  step(dt) {
    if (this.stop > 0) { this.stop -= dt; return; }
    this.time += dt; if (this.over) this.over.t += dt; if (this.auto) this.think();
    if (!this.over) {
      while (this.q.length && this.q[0][0] <= this.time) { const [, k, n] = this.q.shift(); for (let i = 0; i < n; i++) this.add(k, SPAWN + i * 120); }
      for (const f of this.foes()) if (f.x < 3560 && !this.seen.has(f.d.n)) { this.seen.add(f.d.n); this.emit('meet', { k: f.kind, x: f.x }); }
      this.beat += dt; if (this.beat > SMITHY.beat[this.level]) { this.beat = 0; if (this.iron < SMITHY.cap[this.level]) this.iron++; this.emit('strike'); }
      for (const c of this.cards) c.left = Math.max(0, c.left - dt);
      this.skill = Math.max(0, this.skill - dt); if (!this.q.length && !this.foes().length) this.end(true);
    }
    for (const f of this.u) {
      f.t += dt; f.gcd -= dt; f.mcd -= dt; f.flash = Math.max(0, f.flash - dt); const x0 = f.x;
      if (f.kx) { f.x += f.kx * dt; f.kx *= Math.exp(-8 * dt); if (Math.abs(f.kx) < 5) f.kx = 0; }
      const x1 = f.x; this.act(f, dt); f.dist += (f.x - x1) * f.side; f.x = Math.max(DOOR, Math.min(SPAWN + 400, f.x)); f.moved = f.x - x0;
    }
    for (const s of this.shots) {
      s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 520 * dt;
      const f = this.u.find(o => o.side !== s.side && o.alive && Math.abs(o.x - s.x) < 34 && s.y > GROUND - 270 * (o.d.s || 1) && s.y < GROUND + 10);
      if (f) { this.hurt(f, s.d, 40); s.dead = true; } else if (s.y > GROUND + 30) s.dead = true;
    }
    this.shots = this.shots.filter(s => !s.dead && s.t < 4);
    const a = this.u.filter(f => f.alive && f !== this.hero).sort((p, q) => p.x - q.x);
    for (let i = 1; i < a.length; i++) { const o = (a[i].d.boss || a[i - 1].d.boss ? 105 : 76) - (a[i].x - a[i - 1].x); if (o > 0 && a[i].side === a[i - 1].side) { const k = Math.min(o, 70 * dt) * .5; a[i].x += k; a[i - 1].x -= k; } }
    this.u = this.u.filter(f => f.alive || f.t < 3.2 || f === this.hero);
  }

  act(f, dt) {
    const d = f.d; if (f.state === 'die') return;
    if (this.over) { if (f.state !== 'idle') f.go('idle'); return; }
    if (f.state === 'hit') { if (f.t > .3 && !f.done) { f.done = true; this.strike(f); } if (f.t > .62) { f.go('idle'); f.mcd = d.hit.cd; } return; }
    if (f.state === 'gun') { if (f.t > (d.gun.shot ? .42 : .12) && !f.done) { f.done = true; this.fire(f); } if (f.t > .62) { f.go('idle'); f.gcd = d.gun.cd; } return; }
    const led = f === this.hero, walking = led && this.move; if (walking) { f.x += this.move * d.v * 1.55 * dt; if (f.state !== 'walk') f.go('walk'); }
    const o = this.near(f, Math.max(d.gun ? d.gun.r : 0, d.hit ? d.hit.r : 0)), r = o ? Math.abs(o.x - f.x) - (o.d.boss ? 40 : 0) : 1e9, rest = () => { if (f.state !== 'idle' && !walking) f.go('idle'); };
    if (d.hit && r < d.hit.r) { if (f.mcd <= 0) { f.go('hit'); this.emit('swing', { k: f.kind, x: f.x }); } else rest(); return; }
    if (d.gun && r < d.gun.r && o.x > f.x) { if (f.gcd <= 0) { f.aim = o; f.go('gun'); } else rest(); return; }
    if (led) return rest();
    if (f.side < 0 && f.x < DOOR + 110) { if (f.mcd <= 0) f.go('hit'); else rest(); return; }
    let goal = DOOR; if (f.side > 0) { const n = this.foes().sort((p, q) => p.x - q.x)[0], line = HOLD + (f.kind === 'fen' ? -260 : 0) - (f.id % 5) * 34; goal = n && n.x < line + 700 ? n.x - 60 : line; }
    if (Math.abs(goal - f.x) < 14) return rest();
    f.x += Math.sign(goal - f.x) * d.v * dt; if (f.state !== 'walk') f.go('walk');
  }
  strike(f) {
    const H = f.d.hit; let n = 0;
    for (const o of this.u.filter(o => o.side !== f.side && o.alive && (o.x - f.x) * f.side > -60 && (o.x - f.x) * f.side < H.r + 40).sort((p, q) => Math.abs(p.x - f.x) - Math.abs(q.x - f.x)).slice(0, H.hits)) { this.hurt(o, H.d, H.push); n++; }
    if (H.holy) this.emit('holy', { x: f.x }); if (n && H.heal) f.hp = Math.min(f.max, f.hp + H.heal); if (n && f === this.hero) this.stop = .05;
    if (!n && f.side < 0 && f.x < DOOR + 130) { this.door = Math.max(0, this.door - H.d); this.emit('door'); if (!this.door) this.end(false); }
  }
  fire(f) {
    const G = f.d.gun, o = f.aim;
    if (G.shot) { const T = Math.max(.25, Math.abs(o.x - f.x) / 1150), y0 = GROUND - 205; this.shots.push({ x: f.x + 60, y: y0, vx: (o.x - o.d.v * T * (o.state === 'walk') - f.x - 60) / T, vy: (GROUND - 150 - y0 - 260 * T * T) / T, d: G.d, side: f.side, t: 0 }); return this.emit('loose', { x: f.x }); }
    this.emit('bang', { x: f.x }); this.foes().filter(e => e.x > f.x - 20 && e.x < f.x + G.r).sort((p, q) => p.x - q.x).slice(0, G.hits).forEach((e, i) => this.hurt(e, G.d * (1 - i * .25), 120));
  }
  think() { // plays the round by itself, so you can watch the art instead of the buttons
    const h = this.hero, f = this.foes().filter(o => o.x < 3700).sort((a, b) => a.x - b.x)[0], k = Math.floor(this.time * 2);
    if (k !== this.k) {
      this.k = k; const n = this.army().length;
      if (this.level < 2 && this.iron >= SMITHY.cost[this.level] && n > 2 + this.level) this.heat();
      else if (!(this.level < 2 && n > 4 + this.level * 2 && this.iron < 45)) { const c = [3, 2, 1, 0].find(i => this.canCall(this.cards[i]) && !(i === 0 && n > 4)); if (c !== undefined) this.call(c); }
      if (this.skill <= 0 && this.foes().filter(o => Math.abs(o.x - h.x - 250) < 330).length > 2) this.blast();
    }
    const want = f ? Math.max(700, Math.min(2420, f.x - 330)) : 2150; this.move = Math.abs(want - h.x) > 70 ? Math.sign(want - h.x) : 0; if (h.hp < h.max * .35 && f && f.x - h.x < 420) this.move = -1;
  }
}

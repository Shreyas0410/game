// Battle rules only: no drawing, no DOM. The view reads state and drains `events`.
const WORLD = 2400, GATE_X = 235, SOLDIER_CAP = 6;

const DEF = {
  hero:   { team: 0, hp: 220, speed: 235, range: 120, r: 20 },
  ward:   { team: 0, hp: 150, speed: 80,  range: 78,  dmg: 9,  wind: .32, rec: .5, cd: .7,  r: 22, cost: 25 },
  bow:    { team: 0, hp: 60,  speed: 85,  range: 400, dmg: 12, wind: .5,  rec: .4, cd: 1.1, r: 16, cost: 30, shot: 'arrow' },
  husk:   { team: 1, hp: 66,  speed: 52,  range: 58,  dmg: 17, wind: .6,  rec: .5, cd: .7,  r: 18 },
  runner: { team: 1, hp: 40,  speed: 150, range: 56,  dmg: 13, wind: .36, rec: .4, cd: .5,  r: 18 },
  weeper: { team: 1, hp: 46,  speed: 46,  range: 380, dmg: 18, wind: .85, rec: .6, cd: 1.9, r: 16, shot: 'wax' },
  bell:   { team: 1, hp: 1150, speed: 36, range: 165, dmg: 36, wind: .85, rec: .8, cd: 1.2, r: 58 },
};
const COMBO = [
  { dur: .34, at: .11, dmg: 15, knock: 120, reach: 122, lunge: 150 },
  { dur: .34, at: .11, dmg: 15, knock: 140, reach: 126, lunge: 170 },
  { dur: .54, at: .21, dmg: 32, knock: 330, reach: 142, lunge: 260 },
];
const NAMES = ['Osk Tanner', 'Hild Marrow', 'Ned Fallow', 'Agnes Pike', 'Col Sedge', 'Ruth Ember', 'Jory Flint', 'Maud Carrow', 'Piers Loam', 'Tess Hollin'];
const CALLED = ['Edda', 'Wat', 'Lettice', 'Hob', 'Joan', 'Giles', 'Sib', 'Rafe', 'Marjory', 'Dunn'];
const WAVES = [
  { title: 'They are walking in', spawn: [[0, 'husk'], [1.2, 'husk'], [5, 'husk'], [5.8, 'husk'], [7, 'husk'], [12, 'husk'], [12.8, 'husk'], [13.5, 'runner']] },
  { title: 'Guard the braziers', spawn: [[0, 'runner'], [.5, 'runner'], [1, 'husk'], [1.5, 'weeper'], [2, 'husk'], [8, 'husk'], [8.5, 'husk'], [9, 'runner'], [9.5, 'weeper'], [10, 'husk'], [17, 'runner'], [17.4, 'runner'], [18, 'weeper'], [18.5, 'husk'], [19, 'husk'], [20, 'husk']] },
  { title: 'The Late Bell', spawn: [[0, 'bell'], [1, 'husk'], [2, 'husk'], [3, 'husk'], [12, 'runner'], [13, 'runner'], [14, 'weeper']], loop: [[0, 'husk'], [1, 'husk'], [2, 'weeper'], [9, 'runner'], [9.5, 'runner'], [10, 'husk']] },
];
let uid = 0;

class Unit {
  constructor(kind, x, depth) {
    const d = DEF[kind];
    Object.assign(this, { id: ++uid, kind, d, team: d.team, x, depth, hp: d.hp, max: d.hp, face: d.team ? -1 : 1, state: 'idle', t: 0, cd: Math.random() * .5, flash: 0, stun: 0, poise: 0, dist: Math.random() * 60, name: '' });
  }
  set(state) { this.state = state; this.t = 0; this.done = false; }
  get active() { return !['gutter', 'die', 'burn'].includes(this.state); }
}

class Battle {
  constructor() {
    this.events = []; this.units = []; this.shots = []; this.rings = [];
    this.time = 0; this.freeze = 0; this.slow = 0; this.over = null; this.flareLight = 0;
    this.ember = 45; this.flame = 35; this.keep = { hp: 300, max: 300, cd: 1 };
    this.braziers = [{ x: 900, lit: true, hp: 70 }, { x: 1420, lit: false, hp: 0 }];
    this.hero = this.add('hero', 560, 15); this.hero.name = 'Ansa'; this.hero.combo = 0;
    this.names = [...NAMES].sort(() => Math.random() - .5); this.called = [...CALLED];
    this.tally = { snuffed: 0, recalled: [], lost: [], burned: [] };
    this.wave = -1; this.waveT = 0; this.gap = 3.5; this.queue = [];
    this.input = { move: 0, attack: false, dodge: false, alt: false, hold: false };
    this.summon('ward', true); this.summon('bow', true);
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  add(kind, x, depth = 2 + Math.random() * 30) { const u = new Unit(kind, x, depth); this.units.push(u); return u; }

  // ---- light: the central rule. Ground is either held or it isn't.
  isLit(x) {
    return this.flareLight > 0 || x < 660 || Math.abs(x - this.hero.x) < 150 || this.braziers.some(b => b.lit && Math.abs(x - b.x) < 290);
  }

  // ---- player commands
  soldiers() { return this.units.filter(u => u.team === 0 && u.kind !== 'hero' && u.active); }
  canSummon(kind) { return !this.over && this.ember >= DEF[kind].cost && this.soldiers().filter(s => !s.recalled).length < SOLDIER_CAP; }
  summon(kind, free) {
    if (!free && !this.canSummon(kind)) return this.emit('deny');
    if (!free) this.ember -= DEF[kind].cost;
    const u = this.add(kind, free ? (kind === 'ward' ? 660 : 470) : GATE_X + 10);
    u.name = this.names.length ? this.names.pop() : 'A stranger';
    this.emit('summon', { x: u.x, name: u.name });
  }
  brazierInReach() { return this.braziers.find(b => !b.lit && Math.abs(b.x - this.hero.x) < 110); }
  lightBrazier() {
    const b = this.brazierInReach();
    if (!b || this.ember < 20 || this.over) return this.emit('deny');
    this.ember -= 20; b.lit = true; b.hp = 70; this.emit('brazier', { x: b.x });
  }
  canBurn() { return !this.over && !this.tally.burned.length && this.soldiers().some(s => !s.recalled); }
  burnName() {
    if (!this.canBurn()) return this.emit('deny');
    const s = this.soldiers().filter(u => !u.recalled)[0];
    this.tally.burned.push(s.name); s.set('burn'); this.flareLight = 10; this.freeze = .25;
    this.hero.hp = this.hero.max; this.flame = 100; this.ember = Math.min(150, this.ember + 40); // the strongest move in the game, so it has to tempt
    for (const f of this.foes()) f.kind === 'bell' ? this.stagger(f) : this.gutter(f);
    this.emit('burn', { x: s.x, name: s.name });
  }
  foes() { return this.units.filter(u => u.team === 1 && u.active); }
  guttering() {
    const h = this.hero;
    return this.units.filter(u => u.state === 'gutter' && u.team === 1 && Math.abs(u.x - h.x) < (u.kind === 'bell' ? 150 : 105)).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  }

  // ---- damage
  hurt(u, dmg, dir, knock, src) {
    if (!u.active || this.over) return;
    if (u.kind === 'hero') {
      if (u.state === 'dodge' && u.t < .3) {
        if (!u.perfect) { u.perfect = true; this.flame = Math.min(100, this.flame + 25); this.slow = .45; this.emit('perfect', { x: u.x }); }
        return;
      }
      if (u.inv > 0) return;
      u.inv = .55; u.set('hurt'); this.freeze = .07;
    }
    const lit = this.isLit(u.x);
    if (u.team === 1 && !lit) dmg *= .4;
    if (u.kind === 'bell' && u.stun > 0) dmg *= 1.8;
    if (src === this.hero) u.angry = true;
    u.hp -= dmg; u.flash = .12; u.kx = dir * knock * (u.kind === 'bell' ? .05 : u.kind === 'ward' ? .3 : 1);
    this.emit('hit', { x: u.x - dir * u.d.r * .6, y: u.kind === 'runner' ? 35 : u.kind === 'bell' ? 110 : 70, dir, big: dmg > 25, lit, team: u.team, kind: u.kind });
    if (u.team === 1 && u.kind !== 'bell' && src === this.hero && u.hp > 0 && (u.state !== 'atk' || dmg > 25)) u.set('hurt'); // only heavy blows interrupt a swing
    if (u.kind === 'bell' && !u.stun && lit) { u.poise += dmg; if (u.poise > 230) this.stagger(u); }
    if (u.hp <= 0) u.team === 1 ? this.gutter(u) : this.fall(u);
  }
  stagger(b) { b.poise = 0; b.stun = 3.6; b.set('stun'); this.emit('stagger', { x: b.x }); }
  gutter(u) { u.hp = 0; u.stun = 0; u.set('gutter'); this.emit('gutter', { x: u.x, kind: u.kind }); }
  fall(u) {
    u.set('die'); this.emit('fall', { x: u.x, name: u.name });
    if (u.kind === 'hero') this.end('lost', 'Ansa fell in the dark.');
    else if (!u.recalled) this.tally.lost.push(u.name);
  }
  snuff(u) {
    u.set('die'); u.how = 'snuff'; this.tally.snuffed++; this.ember = Math.min(150, this.ember + (u.kind === 'bell' ? 50 : 9));
    this.emit('snuff', { x: u.x, kind: u.kind });
    for (const f of this.foes()) if (Math.abs(f.x - u.x) < 130) this.hurt(f, 12, Math.sign(f.x - u.x) || 1, 260, this.hero);
    if (u.kind === 'bell') this.end('won', '“Sergeant Redd. You’re late. Come in, come in.”');
  }
  recall(u) {
    const boss = u.kind === 'bell';
    u.team = 0; u.recalled = true; u.name = boss ? 'Gaffer Toll' : this.called.pop() || 'Someone';
    u.hp = u.max = u.d.hp * 2; u.face = 1; this.hero.hp = Math.min(this.hero.max, this.hero.hp + 14); u.set('idle');
    this.tally.recalled.push(u.name); this.emit('recall', { x: u.x, name: u.name });
    if (boss) this.end('won', '“Was that the last of them? Good. …I’ll hold the door.”');
  }
  end(result, line) {
    if (this.over) return;
    this.over = { result, line, t: 0 }; this.slow = 1.2; this.emit('end', { result });
    if (result === 'won') for (const f of this.foes()) { f.set('die'); f.how = 'snuff'; }
  }

  // ---- step
  step(dt) {
    if (this.freeze > 0) { this.freeze -= dt; return; }
    if (this.slow > 0) { this.slow -= dt; dt *= .35; }
    this.time += dt; if (this.over) this.over.t += dt;
    this.flareLight = Math.max(0, this.flareLight - dt);
    this.stepWaves(dt); this.stepKeep(dt);
    for (const u of this.units) {
      u.t += dt; u.flash = Math.max(0, u.flash - dt); u.cd -= dt; u.inv = Math.max(0, (u.inv || 0) - dt);
      const x0 = u.x;
      if (u.kx) { u.x += u.kx * dt; u.kx *= Math.exp(-9 * dt); if (Math.abs(u.kx) < 4) u.kx = 0; }
      if (u.kind === 'hero') this.stepHero(u, dt); else this.stepUnit(u, dt);
      u.x = Math.max(u.team === 1 ? GATE_X - 5 : 150, Math.min(WORLD + 60, u.x)); u.dist += Math.abs(u.x - x0);
    }
    this.separate(dt); this.stepShots(dt); this.stepRings(dt);
    this.units = this.units.filter(u => u.kind === 'hero' || !(['die', 'burn'].includes(u.state) && u.t > 1.3));
  }
  stepWaves(dt) {
    if (this.over) return;
    if (this.wave >= 0) {
      this.waveT += dt;
      while (this.queue.length && this.queue[0][0] <= this.waveT) {
        const k = this.queue.shift()[1], u = this.add(k, Math.min(WORLD + 40, Math.max(this.hero.x + 900, 1900)));
        if (k === 'bell') u.depth = 8;
      }
      const W = WAVES[this.wave]; // a boss keeps calling people in until he is answered
      if (W.loop && !this.queue.length && this.foes().some(f => f.kind === 'bell')) this.queue = W.loop.map(([t, k]) => [this.waveT + 8 + t, k]);
      if (this.queue.length || this.foes().length || this.wave >= WAVES.length - 1) return;
    }
    if ((this.gap -= dt) <= 0) {
      this.wave++; this.waveT = 0; this.gap = 4; this.queue = WAVES[this.wave].spawn.map(s => [...s]);
      this.emit('wave', { n: this.wave + 1, title: WAVES[this.wave].title });
    }
  }
  stepKeep(dt) {
    this.keep.cd -= dt;
    if (this.keep.cd > 0 || this.over) return;
    const t = this.foes().filter(f => f.x < 820).sort((a, b) => a.x - b.x)[0];
    if (t) { this.keep.cd = 2; this.shoot('arrow', 215, 235, t, 10, 0); }
  }
  stepHero(h, dt) {
    const i = this.input;
    if (h.state === 'die' || this.over) { if (h.state !== 'die' && h.state !== 'idle') h.set('idle'); i.attack = i.dodge = i.alt = false; return; }
    if (h.state === 'hurt' && h.t > .24) h.set('idle');
    if (i.attack) { h.buffer = .22; i.attack = false; }
    h.buffer = Math.max(0, (h.buffer || 0) - dt);
    const free = h.state === 'idle' || h.state === 'run';
    if (i.dodge) {
      i.dodge = false;
      if (h.state !== 'dodge' && h.state !== 'hurt' && (h.dcd || 0) <= this.time) {
        h.set('dodge'); h.perfect = false; h.dcd = this.time + .55;
        h.vx = (i.move ? Math.sign(i.move) : -h.face) * 640; this.emit('dodge', { x: h.x });
      }
    }
    if (h.state === 'dodge') { h.x += h.vx * dt; h.vx *= Math.exp(-4 * dt); if (h.t > .34) h.set('idle'); return; }
    const g = this.guttering();
    if (h.state === 'recall') {
      if (!g || !i.hold) { h.set('idle'); this.emit('recallStop'); return; }
      h.face = Math.sign(g.x - h.x) || 1; g.t = Math.min(g.t, 1);
      if (h.t > .85) { this.ember -= 10; h.set('idle'); this.recall(g); }
      return;
    }
    if (i.alt) {
      i.alt = false;
      if (free && g) { if (this.ember >= 10) { h.set('recall'); this.emit('recallStart', { x: g.x }); } else this.emit('deny'); return; }
      if (free && this.flame >= 100) { h.set('flare'); this.flame = 0; return; }
      if (!g) this.emit('deny');
    }
    if (h.state === 'flare') {
      if (h.t > .3 && !h.done) {
        h.done = true; this.flareLight = Math.max(this.flareLight, 2.2); this.freeze = .09; this.emit('flare', { x: h.x });
        for (const f of this.foes()) if (Math.abs(f.x - h.x) < 360) this.hurt(f, 44, Math.sign(f.x - h.x) || 1, 420, h);
      }
      if (h.t > .6) h.set('idle');
      return;
    }
    if (h.state === 'atk') {
      const c = COMBO[h.combo];
      if (h.t < c.at + .05) h.x += h.face * c.lunge * dt;
      if (h.t >= c.at && !h.done) { h.done = true; this.heroSwing(h, c); }
      if (h.t > c.dur * .72 && h.buffer > 0) return this.startAttack(h, (h.combo + 1) % 3);
      if (h.t > c.dur) { h.set('idle'); h.chain = this.time + .28; }
      return;
    }
    if (h.state === 'hurt') return;
    if (h.buffer > 0) return this.startAttack(h, this.time < (h.chain || 0) ? (h.combo + 1) % 3 : 0);
    if (Math.abs(i.move) > .15) { h.face = Math.sign(i.move); h.x += i.move * h.d.speed * dt; if (h.state !== 'run') h.set('run'); }
    else if (h.state === 'run') h.set('idle');
  }
  startAttack(h, n) {
    h.buffer = 0;
    const g = this.guttering(), bias = d => Math.abs(d) + (Math.sign(d) === h.face ? 0 : 60);
    const near = this.foes().map(f => f.x - h.x).filter(d => Math.abs(d) < 175).sort((a, b) => bias(a) - bias(b))[0];
    if (g && !(Math.abs(near) < 70)) h.face = Math.sign(g.x - h.x) || h.face;
    else if (this.input.move) h.face = Math.sign(this.input.move);
    else if (near) h.face = Math.sign(near);
    h.combo = n; h.set('atk'); this.emit('swing', { x: h.x, n });
  }
  heroSwing(h, c) {
    let hit = 0;
    for (const u of this.units) {
      if (u.team !== 1) continue;
      const d = (u.x - h.x) * h.face;
      if (d < -28 || d > c.reach + u.d.r) continue;
      if (u.state === 'gutter') { if (u.t > .12) { this.snuff(u); hit++; } }
      else if (u.active) { this.hurt(u, c.dmg, h.face, c.knock, h); hit++; }
    }
    if (hit) { this.freeze = h.combo === 2 ? .085 : .045; this.flame = Math.min(100, this.flame + 5 + hit * 2); }
  }
  targetFor(u) {
    let best = null, score = 1e9;
    const walker = u.kind === 'husk' && u.id % 2 && !u.angry; // half of them only want the light: until struck, only a Warden stops them
    const consider = (t, w) => { const s = Math.abs(t.x - u.x) * w; if (s < score) { score = s; best = t; } };
    for (const o of this.units) if (o.team !== u.team && o.active && !(walker && (o.kind !== 'ward' || u.x - o.x < -10 || u.x - o.x > 60))) consider(o, u.kind === 'runner' ? 1.8 : 1);
    if (u.team === 1) {
      for (const b of this.braziers) if (b.lit && !walker) consider({ x: b.x, brazier: b, d: { r: 10 } }, u.kind === 'runner' ? .5 : 1.3);
      consider({ x: GATE_X - 30, keep: true, d: { r: 10 } }, 1.05);
    }
    return best && { t: best, dist: Math.abs(best.x - u.x) };
  }
  stepUnit(u, dt) {
    const d = u.d;
    if (u.state === 'die' || u.state === 'burn') return;
    if (u.state === 'gutter') { if (u.kind !== 'bell' && u.t > (this.flareLight ? 9 : 5)) { u.set('die'); u.how = 'fade'; } return; }
    if (u.stun > 0) { u.stun -= dt; if (u.stun <= 0) { u.stun = 0; u.set('idle'); } return; }
    if (u.state === 'hurt') { if (u.t > .3) u.set('idle'); return; }
    if (u.team === 1 && !this.isLit(u.x) && u.hp < u.max) u.hp = Math.min(u.max, u.hp + 3 * dt);
    if (this.over) { if (u.state !== 'idle') u.set('idle'); return; }
    if (u.state === 'toll') {
      const at = [.9, 1.9, 2.6][u.tolls];
      if (at && u.t >= at) { u.tolls++; this.rings.push({ x: u.x, r: 40, hit: new Set() }); this.emit('toll', { x: u.x }); }
      if (u.t > 3.3) { u.set('idle'); u.cd = 1.4; }
      return;
    }
    if (u.state === 'atk') {
      if (u.t >= d.wind && !u.done) { u.done = true; this.unitStrike(u); }
      if (u.t > d.wind + d.rec) { u.set('idle'); u.cd = d.cd; }
      return;
    }
    const g = this.targetFor(u), hold = u.kind === 'ward' ? 760 : u.recalled ? 900 : 620;
    if (u.kind === 'bell' && u.team === 1 && (u.tollT = (u.tollT ?? 5) - dt) < 0 && u.x < this.hero.x + 620) { u.tollT = 8.5; u.tolls = 0; u.set('toll'); return; }
    if (g && g.dist < d.range + (d.shot ? 0 : g.t.d.r)) {
      u.face = Math.sign(g.t.x - u.x) || u.face;
      if (u.cd <= 0) { u.target = g.t; u.set('atk'); } else if (u.state !== 'idle') u.set('idle');
      return;
    }
    const goal = u.team === 1 ? (g ? g.t.x : 0) : (g && g.dist < 420 && Math.abs(g.t.x - hold) < 420 ? g.t.x : hold + (u.id % 4) * 28);
    if (Math.abs(goal - u.x) < 8) { if (u.state !== 'idle') u.set('idle'); if (u.team === 0) u.face = 1; return; }
    u.face = Math.sign(goal - u.x); u.x += u.face * d.speed * (u.recalled ? 1.4 : 1) * dt; if (u.state !== 'run') u.set('run');
  }
  unitStrike(u) {
    const t = u.target, dmg = u.d.dmg * (u.recalled ? 1.6 : 1) * (u.team === 0 && !this.isLit(u.x) ? .6 : 1);
    if (u.d.shot) return this.shoot(u.d.shot, u.x + u.face * 22, u.kind === 'weeper' ? 105 : 78, t, dmg, u.team);
    if (u.kind === 'bell') this.emit('slam', { x: u.x + u.face * 120 });
    if (t.keep) { this.keep.hp = Math.max(0, this.keep.hp - dmg); this.emit('gate'); if (!this.keep.hp) this.end('lost', 'The gate is open. The Lamp is out.'); return; }
    if (t.brazier) { const b = t.brazier; if (b.lit && (b.hp -= dmg) <= 0) { b.lit = false; this.emit('douse', { x: b.x }); } return; }
    for (const o of this.units) {
      if (o.team === u.team || !o.active) continue;
      const dx = (o.x - u.x) * u.face;
      if (dx > -20 && dx < u.d.range + 22 + o.d.r) { this.hurt(o, dmg, u.face, u.kind === 'bell' ? 420 : 110, u); if (u.kind !== 'bell') break; }
    }
  }
  shoot(type, x, y, t, dmg, team) {
    const tx = t.x + (t.state === 'run' ? t.face * t.d.speed * .25 : 0), dur = Math.max(.25, Math.abs(tx - x) / (type === 'wax' ? 330 : 720));
    const g = type === 'wax' ? 620 : 260;
    this.shots.push({ type, x, y, team, dmg, vx: (tx - x) / dur, vy: (55 - y + .5 * g * dur * dur) / dur, g, life: 0 });
    this.emit('shoot', { x, kind: type });
  }
  stepShots(dt) {
    for (const s of this.shots) {
      s.life += dt; s.x += s.vx * dt; s.vy -= s.g * dt; s.y += s.vy * dt;
      const u = s.y < 125 && this.units.find(o => o.team !== s.team && o.active && Math.abs(o.x - s.x) < o.d.r + 8 && s.y < (o.kind === 'runner' ? 70 : 115));
      if (u) { this.hurt(u, s.dmg, Math.sign(s.vx), 60, s); s.dead = true; if (s.type === 'wax') this.emit('splash', { x: s.x, y: s.y }); }
      else if (s.y <= 0) { s.dead = true; this.emit(s.type === 'wax' ? 'splash' : 'stick', { x: s.x, y: 2 }); }
    }
    this.shots = this.shots.filter(s => !s.dead);
  }
  stepRings(dt) {
    for (const r of this.rings) {
      r.r += 430 * dt;
      for (const u of this.units) if (u.team === 0 && u.active && !r.hit.has(u) && Math.abs(Math.abs(u.x - r.x) - r.r) < 16) {
        r.hit.add(u);
        if (u.kind === 'hero') this.hurt(u, 26, Math.sign(u.x - r.x) || -1, 240, null); else { u.stun = 1.3; u.set('stun'); }
      }
    }
    this.rings = this.rings.filter(r => r.r < 640);
  }
  separate(dt) {
    const a = this.units.filter(u => u.active && u.kind !== 'hero').sort((p, q) => p.x - q.x);
    for (let i = 1; i < a.length; i++) {
      const p = a[i - 1], q = a[i], gap = (p.d.r + q.d.r) * .72 - (q.x - p.x);
      if (gap > 0 && p.team === q.team) { const k = Math.min(gap, 60 * dt) * .5; p.x -= k; q.x += k; }
    }
  }
}

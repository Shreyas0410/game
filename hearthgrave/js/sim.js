// Battle rules only: no drawing, no DOM. The view reads state and drains `events`.
// The fortress runs left to right: tower (top), chapel (middle), smithy yard, gate, road. The dead come from the right.
const WORLD = 3200, FORGE_X = 1330, GATE = 2130, CAP = 14;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const STEPS = [[430, 540, 170, 85], [900, 1010, 85, 0]]; // stairs: from x, to x, from height, to height
let FLAT = false; // raids are fought on level streets
function floorAt(x) { if (FLAT) return 0; for (const [a, b, h, k] of STEPS) { if (x < a) return h; if (x < b) return h + (k - h) * (x - a) / (b - a); } return 0; }

const DEF = {
  // heroes fight on their own: gun at range, hand weapon up close
  mull:    { team: 0, hp: 260, speed: 210, r: 18, gun: { range: 340, dmg: 20, cd: 1.2, wind: .16, rec: .3, pellets: 3 }, melee: { range: 92, dmg: 25, cd: .5, wind: .15, rec: .24, cleave: 3, knock: 260 } },
  fen:     { team: 0, hp: 170, speed: 235, r: 15, gun: { range: 520, dmg: 26, cd: .72, wind: .28, rec: .16, pellets: 1, shot: 'arrow' }, melee: { range: 70, dmg: 18, cd: .36, wind: .1, rec: .16, cleave: 1, knock: 90 } },
  // iron soldiers
  militia: { team: 0, hp: 48,  speed: 88,  r: 14, cost: 6,  wait: 1.2, melee: { range: 70, dmg: 8,  cd: .8, wind: .28, rec: .3, cleave: 1, knock: 50 } },
  footman: { team: 0, hp: 135, speed: 78,  r: 16, cost: 14, wait: 2.2, melee: { range: 64, dmg: 15, cd: .7, wind: .28, rec: .32, cleave: 1, knock: 90 } },
  bowman:  { team: 0, hp: 46,  speed: 84,  r: 14, cost: 12, wait: 2,   gun: { range: 400, dmg: 12, cd: 1.15, wind: .45, rec: .25, pellets: 1, shot: 'arrow' } },
  knight:  { team: 0, hp: 340, speed: 62,  r: 20, cost: 32, wait: 5,   melee: { range: 84, dmg: 34, cd: 1.05, wind: .42, rec: .4, cleave: 3, knock: 240 } },
  crane:   { team: 0, hp: 720, speed: 80,  r: 20, cost: 55, wait: 14, unique: true, melee: { range: 104, dmg: 40, cd: .8, wind: .3, rec: .35, cleave: 4, knock: 260 } },
  // the dead of the town
  shamble: { team: 1, hp: 74,  speed: 44, r: 15, coin: 2, melee: { range: 54, dmg: 12,  cd: .9, wind: .5, rec: .4, cleave: 1, knock: 40 } },
  fresh:   { team: 1, hp: 48,  speed: 122, r: 14, coin: 2, melee: { range: 52, dmg: 11,  cd: .55, wind: .3, rec: .3, cleave: 1, knock: 40 } },
  spitter: { team: 1, hp: 62,  speed: 40, r: 15, coin: 4, gun: { range: 350, dmg: 18, cd: 2.1, wind: .6, rec: .4, pellets: 1, shot: 'bile' } },
  butcher: { team: 1, hp: 620, speed: 36, r: 26, coin: 15, siege: true, melee: { range: 78, dmg: 36, cd: 1.3, wind: .75, rec: .5, cleave: 3, knock: 260 } },
  bride:   { team: 1, hp: 4200, speed: 38, r: 24, coin: 120, siege: true, boss: true, melee: { range: 100, dmg: 30, cd: 1, wind: .6, rec: .45, cleave: 5, knock: 300 } },
  nest:    { team: 1, hp: 420, speed: 0, r: 40, coin: 35, siege: true, melee: { range: 0, dmg: 0, cd: 9, wind: 1, rec: 1, cleave: 0, knock: 0 } },
};
const SMITH = { period: [1.5, .74, .42, .27], cap: [30, 60, 100, 160], cost: [15, 35, 70] };
const SKILLS = {
  mull: [{ id: 'grape', name: 'Grapeshot', cd: 11 }, { id: 'grave', name: 'Open grave', cd: 22 }],
  fen: [{ id: 'volley', name: 'Volley', cd: 14 }, { id: 'fire', name: 'Fire arrow', cd: 10 }],
};
const UPGRADES = [
  { id: 'gun', name: 'Gun and bow', text: '+25% ranged damage', cost: 40 }, { id: 'shovel', name: 'Shovel and knife', text: '+25% close damage', cost: 40 },
  { id: 'heart', name: 'Stout heart', text: '+25% hero health', cost: 35 }, { id: 'armour', name: 'Better iron', text: 'Soldiers +20% health and damage', cost: 55 },
  { id: 'bellows', name: 'Bellows', text: 'The smith starts each night one level higher', cost: 60, max: 2 }, { id: 'walls', name: 'Stonework', text: 'Gate, forge and chapel +40% strength', cost: 45 },
  { id: 'tower', name: 'Tower archer', text: 'One more bow on the wall', cost: 50, max: 3 },
];
const NIGHTS = [
  { title: 'First night', unlock: 'militia', spawn: [[1, 'shamble', 1], [5, 'shamble', 2], [13, 'shamble', 2], [21, 'shamble', 3], [31, 'fresh', 1], [35, 'shamble', 5, 1]] },
  { title: 'Second night', unlock: 'footman', spawn: [[1, 'shamble', 3], [9, 'fresh', 2], [15, 'shamble', 3], [23, 'spitter', 1], [26, 'shamble', 4], [36, 'fresh', 4, 1], [40, 'shamble', 5]] },
  { title: 'Third night', unlock: 'bowman', hero: 'fen', spawn: [[1, 'shamble', 4], [8, 'spitter', 2], [12, 'fresh', 3], [20, 'butcher', 1, 1], [22, 'shamble', 4], [32, 'fresh', 5], [40, 'spitter', 3], [44, 'shamble', 7, 1]] },
  { title: 'Fourth night', unlock: 'knight', spawn: [[1, 'shamble', 5], [7, 'fresh', 4], [14, 'butcher', 1], [18, 'spitter', 3], [24, 'shamble', 7, 1], [36, 'butcher', 2], [40, 'fresh', 6], [50, 'spitter', 3], [53, 'shamble', 9, 1]] },
  { title: 'The bride comes home', unlock: 'crane', spawn: [[1, 'shamble', 6], [8, 'fresh', 5], [16, 'bride', 1, 1], [20, 'shamble', 5], [34, 'spitter', 3], [42, 'butcher', 1], [56, 'fresh', 6], [70, 'shamble', 7]] },
];
// By day you go out and take the town back. Each nest calls up the dead until it is burned out.
const RAIDS = [
  { title: 'Mill Lane', nests: [[1150, 300, ['shamble']], [1900, 380, ['shamble', 'fresh']], [2750, 520, ['shamble', 'fresh', 'spitter']]] },
  { title: 'The Market Cross', nests: [[1050, 380, ['shamble', 'fresh']], [1750, 450, ['fresh', 'spitter', 'shamble']], [2300, 480, ['shamble', 'shamble', 'fresh']], [2900, 700, ['spitter', 'shamble', 'shamble', 'fresh', 'butcher']]] },
];
const STAGES = [{ night: 0 }, { night: 1 }, { raid: 0, after: 1 }, { night: 2 }, { night: 3 }, { raid: 1, after: 3 }, { night: 4 }];
const TOWN = ['Tom Barley', 'Agnes Pike', 'Old Wat', 'Hob Miller', 'Joan Thatcher', 'Peg Larkin', 'Ned Cooper', 'Sib Harrow', 'Giles Fenn', 'Maud Baker', 'Col Sedge', 'Edda Rook', 'Will Tanner', 'Lettice Marl', 'Rafe Dunn', 'Bess Otter', 'Hugh Penny', 'Ruth Candle'];
let uid = 0;

class Unit {
  constructor(kind, x, up = 1) {
    const d = DEF[kind];
    Object.assign(this, { id: ++uid, kind, d, team: d.team, x, depth: 4 + Math.random() * 30, hp: d.hp * up, max: d.hp * up, up, face: d.team ? -1 : 1, state: 'idle', t: 0, gcd: 0, mcd: 0, flash: 0, stun: 0, kx: 0, dist: Math.random() * 50, burn: 0, look: Math.floor(Math.random() * 4) });
  }
  set(s) { this.state = s; this.t = 0; this.done = false; }
  get alive() { return this.state !== 'die' && this.state !== 'rise' && this.state !== 'meet'; }
}

class Battle {
  constructor(meta) {
    this.meta = meta = meta || { stage: 0, coins: 0, up: {} }; const st = STAGES[meta.stage]; this.raid = st.raid === undefined ? null : RAIDS[st.raid]; FLAT = !!this.raid; meta.night = this.raid ? st.after : st.night; this.night = NIGHTS[meta.night];
    this.events = []; this.units = []; this.shots = []; this.drops = []; this.graves = [];
    this.time = 0; this.freeze = 0; this.slow = 0; this.over = null;
    const w = 1 + .4 * this.lv('walls'), part = (id, name, x, hp) => ({ id, name, x, hp: hp * w, max: hp * w });
    this.parts = { gate: part('gate', 'Gate', GATE, 260), forge: part('forge', 'Forge', FORGE_X, 240), chapel: part('chapel', 'Chapel', 700, 220), tower: part('tower', 'Tower', 150, 300) };
    this.smith = { level: Math.min(3, this.lv('bellows')), iron: 8, t: 0, relight: 0 };
    this.heroes = ['mull', ...(meta.night >= 2 ? ['fen'] : [])].map((k, i) => { const h = this.add(k, (this.raid ? 420 : 1500) - i * (this.raid ? 90 : 190), 1 + .25 * this.lv('heart')); h.depth = 20 - i * 8; h.hero = true; h.skill = SKILLS[k].map(s => ({ ...s, left: 0 })); h.post = h.x; return h; });
    this.lead = 0; this.input = { move: 0, dodge: false };
    this.cards = NIGHTS.slice(0, meta.night + 1).map(n => ({ kind: n.unlock, left: 0 }));
    const more = [1.2, 1.6, 1.9, 1.9, 1.9][meta.night]; this.queue = this.night.spawn.map(([t, kind, n, rush]) => ({ t: t < 3 ? t : t * 1.3, kind, n: kind === 'butcher' || kind === 'bride' ? n : Math.round(n * more), rush })); this.length = this.queue[this.queue.length - 1].t + 4; this.forgeX = this.raid ? 240 : FORGE_X;
    if (this.raid) { this.queue = []; this.parts = { forge: part('forge', 'Wagon', this.forgeX, 520) }; this.nests = this.raid.nests.map(([x, hp, kinds], i) => { const n = this.add('nest', x); n.depth = 6; n.hp = n.max = hp; n.kinds = kinds; n.no = i; n.next = 1 + i; n.name = 'nest'; return n; }); }
    this.roll = [...TOWN].sort(() => Math.random() - .5); this.towerCd = 1; this.healCd = 4; this.orders = 'advance';
    this.tally = { slept: 0, lost: 0, met: 0, coins: 0 };
  }
  lv(id) { return this.meta.up[id] || 0; }
  emit(type, o = {}) { this.events.push({ type, ...o }); }
  add(kind, x, up) { const u = new Unit(kind, x, up); this.units.push(u); return u; }
  get hero() { return this.heroes[this.lead]; }
  foes() { return this.units.filter(u => u.team === 1 && u.alive); }
  troops() { return this.units.filter(u => u.team === 0 && !u.hero && u.alive); }

  // ---- the smith
  get cap() { return SMITH.cap[this.smith.level]; }
  canForge() { return !this.over && this.parts.forge.hp > 0 && this.smith.level < 3 && this.smith.iron >= SMITH.cost[this.smith.level]; }
  upgradeSmith() { if (!this.canForge()) return this.emit('deny'); this.smith.iron -= SMITH.cost[this.smith.level++]; this.emit('smithUp', { x: this.forgeX, level: this.smith.level + 1 }); }
  stepSmith(dt) {
    const s = this.smith, f = this.parts.forge;
    if (f.hp <= 0) { // a cold forge makes nothing until a hero stands there and relights it
      s.relight = Math.abs(this.hero.x - this.forgeX) < 90 && !this.foes().some(e => Math.abs(e.x - this.forgeX) < 110) ? s.relight + dt : 0;
      if (s.relight > 3) { f.hp = f.max * .5; s.relight = 0; s.level = Math.max(0, s.level - 1); this.emit('relight', { x: this.forgeX }); }
      return;
    }
    s.t += dt; if (s.t >= SMITH.period[s.level]) { s.t = 0; if (s.iron < this.cap) { s.iron++; this.emit('strike', { x: this.forgeX, iron: 1 }); } else this.emit('strike', { x: this.forgeX, iron: 0 }); }
  }
  // ---- calling up soldiers
  canCall(c) { const d = DEF[c.kind]; return !this.over && this.parts.forge.hp > 0 && c.left <= 0 && this.smith.iron >= d.cost && this.troops().length < CAP && !(d.unique && this.units.some(u => u.kind === c.kind && u.alive)); }
  call(i) {
    const c = this.cards[i]; if (!c || !this.canCall(c)) return this.emit('deny');
    this.smith.iron -= DEF[c.kind].cost; c.left = DEF[c.kind].wait;
    const u = this.add(c.kind, this.forgeX + (this.raid ? 60 : -10), 1 + .2 * this.lv('armour')); u.name = c.kind === 'crane' ? 'Sir Crane' : this.roll[uid % this.roll.length]; u.set('rise'); this.emit('call', { x: u.x, name: u.name, kind: c.kind }); if (!this.raid) this.emit('stir', { x: 2330 + Math.random() * 800 });
  }
  // ---- heroes
  swap() { if (this.heroes.length < 2 || this.over) return; const next = 1 - this.lead; if (!this.heroes[next].alive) return this.emit('deny'); this.hero.post = this.hero.x; this.lead = next; this.emit('swap', { x: this.hero.x }); }
  useSkill(i) {
    const h = this.hero, s = h.skill[i]; if (!s || s.left > 0 || !h.alive || this.over) return this.emit('deny');
    const foes = this.foes(), near = foes.filter(f => Math.abs(f.x - h.x) < 560).sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x));
    if (near[0]) h.face = Math.sign(near[0].x - h.x) || 1;
    if (s.id === 'grape') { h.set('blast'); for (const f of foes) { const d = (f.x - h.x) * h.face; if (d > -20 && d < 380) this.hurt(f, 70 * (1 + .25 * this.lv('gun')), h.face, 620, h); } this.freeze = .09; }
    if (s.id === 'grave') { const x = clamp(near[0] ? near[0].x : h.x + h.face * 150, 1040, 3100); this.graves.push({ x, t: 0, n: 0 }); h.set('dig'); }
    if (s.id === 'volley') { const x = near[0] ? near[0].x : h.x + h.face * 260; for (let k = 0; k < 16; k++) this.shots.push({ type: 'arrow', x: x - 200 + Math.random() * 120, y: 620 + k * 46, vx: 190, vy: -720, g: 0, dmg: 20, team: 0, life: 0, rain: true }); h.set('blast'); }
    if (s.id === 'fire') { h.set('blast'); this.shoot('fire', h.x + h.face * 20, floorAt(h.x) + 70, near[0] || { x: h.x + h.face * 400 }, 30, 0); }
    s.left = s.cd; this.emit('skill', { id: s.id, x: h.x, face: h.face });
  }
  stepHero(h, dt, led) {
    for (const s of h.skill) s.left = Math.max(0, s.left - dt);
    if (h.state === 'die') { if (this.heroes.every(o => o.state === 'die')) this.end('lost', 'Nobody left to dig.'); else if (led) { const n = this.heroes.findIndex(o => o.alive); if (n >= 0) this.lead = n; } return; }
    if (this.over) { if (h.state !== 'idle') h.set('idle'); return; }
    h.hp = Math.min(h.max, h.hp + dt * 1.2); const i = this.input;
    if (led && i.dodge) { i.dodge = false; if ((h.dcd || 0) <= this.time && h.state !== 'dodge') { h.set('dodge'); h.dcd = this.time + .9; h.vx = (i.move ? Math.sign(i.move) : -h.face) * 620; this.emit('dodge', { x: h.x }); } }
    if (h.state === 'dodge') { h.x += h.vx * dt; h.vx *= Math.exp(-4 * dt); if (h.t > .36) h.set('idle'); return; }
    if (h.state === 'hurt') { if (h.t > .2) h.set('idle'); else return; }
    if ((h.state === 'blast' || h.state === 'dig') && h.t < .5) return;
    let mv = led ? i.move : 0;
    if (!led) { const f = this.nearest(h, 620), goal = f && Math.abs(f.x - h.post) < 640 ? (Math.abs(f.x - h.x) > h.d.gun.range * .85 ? f.x : Math.abs(f.x - h.x) < 130 ? h.x - Math.sign(f.x - h.x) * 100 : h.x) : h.post; if (Math.abs(goal - h.x) > 12) mv = Math.sign(goal - h.x); }
    const busy = h.state === 'shoot' || h.state === 'atk'; if (Math.abs(mv) > .12) { h.x += mv * h.d.speed * (busy ? .5 : 1) * dt; if (!busy) { h.face = Math.sign(mv); if (h.state !== 'run') h.set('run'); } } else if (h.state === 'run' || h.state === 'blast' || h.state === 'dig') h.set('idle');
    this.fight(h);
  }
  // One rule for everyone: hand weapon if something is close, gun if something is in range.
  fight(u) {
    const M = u.d.melee, G = u.d.gun;
    if (u.state === 'atk') { if (u.t >= M.wind && !u.done) { u.done = true; this.swing(u, M); } if (u.t > M.wind + M.rec) { u.set('idle'); u.mcd = M.cd; } return true; }
    if (u.state === 'shoot') { if (u.t >= G.wind && !u.done) { u.done = true; this.fire(u, G); } if (u.t > G.wind + G.rec) { u.set('idle'); u.gcd = G.cd; } return true; }
    const n = this.nearest(u, Math.max(G ? G.range : 0, M ? M.range + 20 : 0)); if (!n) return false; const d = Math.abs(n.x - u.x) - n.d.r * .6;
    if (M && d < M.range) { u.face = Math.sign(n.x - u.x) || u.face; if (u.mcd <= 0) { u.aim = n; u.set('atk'); this.emit('swing', { x: u.x, kind: u.kind }); } return true; }
    if (G && d < G.range && (!u.hero || d > M.range)) { u.face = Math.sign(n.x - u.x) || u.face; if (u.gcd <= 0) { u.aim = n; u.set('shoot'); } return !u.hero; }
    return false;
  }
  nearest(u, r) { let b = null, bd = r; for (const o of this.units) if (o.team !== u.team && o.alive && !o.seeks && !u.seeks && !(u.kind === 'fen' && o.kind === 'bride')) { const d = Math.abs(o.x - u.x) - o.d.r * .6; if (d < bd) { bd = d; b = o; } } return b; }
  power(u, what) { return u.kind === 'nest' ? 0 : u.hero ? 1 + .25 * this.lv(what) : u.team === 0 ? u.up : 1 + .16 * this.meta.night; }
  swing(u, M) {
    let n = 0; const list = this.units.filter(o => o.team !== u.team && o.alive && (o.x - u.x) * u.face > -22 && (o.x - u.x) * u.face < M.range + 14 + o.d.r).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x));
    for (const o of list) { if (n++ >= M.cleave) break; this.hurt(o, M.dmg * this.power(u, 'shovel'), u.face, M.knock, u); }
    if (n && u.hero) this.freeze = .045; if (!n && u.team === 1 && u.part) this.hitPart(u.part, M.dmg * (u.d.siege ? 1.6 : 1));
  }
  fire(u, G) {
    const y = floorAt(u.x) + 62;
    if (G.shot) return this.shoot(G.shot, u.x + u.face * 18, y, u.aim, G.dmg * this.power(u, 'gun'), u.team);
    const list = this.foes().filter(o => (o.x - u.x) * u.face > -10 && (o.x - u.x) * u.face < G.range + 30).sort((a, b) => Math.abs(a.x - u.x) - Math.abs(b.x - u.x)).slice(0, G.pellets);
    this.emit('bang', { x: u.x + u.face * 52, y, face: u.face }); list.forEach((o, i) => this.hurt(o, G.dmg * this.power(u, 'gun') * (1 - i * .22), u.face, 170, u));
  }
  shoot(type, x, y, t, dmg, team) {
    const tx = t.x + (t.state === 'run' ? t.face * t.d.speed * .3 : 0), ty = floorAt(tx) + 48, T = Math.max(.22, Math.abs(tx - x) / (type === 'bile' ? 300 : 780)), g = type === 'bile' ? 640 : 240;
    this.shots.push({ type, x, y, vx: (tx - x) / T, vy: (ty - y + .5 * g * T * T) / T, g, dmg, team, life: 0 }); this.emit('shot', { x, kind: type });
  }
  hurt(u, dmg, dir, knock, src) {
    if (!u.alive || this.over || u.seeks || (u.sought && !u.hero)) return; if (u.hero && (u.state === 'dodge' || u.inv > 0)) return;
    u.hp -= dmg; u.flash = .11; u.kx = dir * knock * (u.d.siege ? .12 : u.kind === 'knight' || u.kind === 'crane' ? .25 : u.hero ? .5 : 1);
    this.emit('hit', { x: u.x, y: floorAt(u.x) + (u.kind === 'butcher' ? 70 : 50), dir, big: dmg > 28, team: u.team, kind: u.kind, hero: !!u.hero });
    if (u.hero) { u.inv = .4; if (dmg > 20) u.set('hurt'); } else if (u.team === 1 && !u.d.siege && src && src.hero && u.state !== 'hurt' && knock > 100) u.set('hurt');
    if (u.hp <= 0) this.kill(u, dir, src);
  }
  kill(u, dir, src) {
    u.hp = 0; u.set('die'); u.kx = dir * 190;
    if (u.team === 1) {
      this.tally.slept++; for (let left = u.d.coin; left > 0; left -= 10) this.drops.push({ x: u.x + (Math.random() - .5) * 40, v: Math.min(10, left), t: 0, vy: 160 + Math.random() * 80, y: 20 });
      this.emit('sleep', { x: u.x, name: u.name, hero: !!(src && src.hero), kind: u.kind }); if (u.kind === 'nest') { this.emit('nest', { x: u.x, no: u.no }); if (!this.nests.some(n => n.alive)) this.end('won', pick(['Somebody has hung out washing. Nobody asks who.', 'One more street with lamps in it.'])); } if (u.d.boss) this.end('won', '“I knocked, love. You were always going to open it.”');
    } else { if (!u.hero) this.tally.lost++; this.emit('fall', { x: u.x, name: u.name || u.kind, hero: u.hero }); }
  }
  hitPart(p, dmg) { if (p.hp <= 0) return; p.hp = Math.max(0, p.hp - dmg); this.emit('batter', { x: p.x, id: p.id }); if (!p.hp) { this.emit('partLost', { x: p.x, id: p.id, name: p.name }); if (p.id === 'tower') this.end('lost', 'The light in the tower window goes out.'); if (this.raid) this.end('lost', 'The wagon burns. They walk back in the dark.'); } }
  end(result, line) { if (this.over) return; this.over = { result, line, t: 0 }; if (result === 'won') { for (const f of this.units) if (f.team === 1 && f.alive) f.set('die'); for (const d of this.drops) this.bank(d); this.drops = []; } this.slow = 1; this.emit('end', { result }); }
  bank(d) { this.meta.coins += d.v; this.tally.coins += d.v; this.emit('coin', { x: d.x, v: d.v }); }

  // ---- step
  step(dt) {
    if (this.freeze > 0) { this.freeze -= dt; return; } if (this.slow > 0) { this.slow -= dt; dt *= .4; }
    this.time += dt; if (this.over) this.over.t += dt;
    if (!this.over) { this.stepWave(); this.stepSmith(dt); this.stepFort(dt); for (const c of this.cards) c.left = Math.max(0, c.left - dt); }
    for (const u of this.units) {
      u.t += dt; u.flash = Math.max(0, u.flash - dt); u.gcd -= dt; u.mcd -= dt; u.inv = Math.max(0, (u.inv || 0) - dt); const x0 = u.x;
      if (u.burn > 0 && u.alive) { u.burn -= dt; u.hp -= 14 * dt; if (u.hp <= 0) this.kill(u, 1, this.hero); }
      if (u.kx) { u.x += u.kx * dt; u.kx *= Math.exp(-8 * dt); if (Math.abs(u.kx) < 4) u.kx = 0; }
      if (u.hero) this.stepHero(u, dt, u === this.hero); else if (u.team === 0) this.stepTroop(u, dt); else this.stepDead(u, dt);
      if (u.team === 1 && !this.raid && this.parts.gate.hp > 0 && x0 >= GATE + 30 && u.x < GATE + 30) u.x = GATE + 30;
      u.x = clamp(u.x, 110, WORLD + 60); u.dist += Math.abs(u.x - x0);
    }
    this.crowd(dt); this.stepShots(dt); this.stepDrops(dt); this.stepGraves(dt); this.units = this.units.filter(u => u.hero || !((u.state === 'die' && u.kind !== 'nest' && u.t > 2.2) || (u.state === 'meet' && u.t > 3)));
  }
  stepWave() {
    if (this.raid) return;
    while (this.queue.length && this.queue[0].t <= this.time) {
      const g = this.queue.shift(), up = 1 + .2 * this.meta.night; if (g.rush) this.emit('rush', { kind: g.kind });
      for (let k = 0; k < g.n; k++) { const u = this.add(g.kind, WORLD - 20 + k * 34 + Math.random() * 20, g.kind === 'bride' ? 1 : up); u.name = g.kind === 'bride' ? 'Elsbeth' : this.roll[(uid * 7) % this.roll.length]; }
      // Late on, one of them is looking for somebody in particular.
      const t = this.troops().reverse().find(s => s.kind !== 'crane' && !s.sought); if (this.meta.night >= 1 && g.kind === 'shamble' && t && !this.sought) { const z = this.units[this.units.length - 1]; z.name = t.name; z.seeks = t; t.sought = this.sought = true; }
    }
    if (!this.queue.length && !this.foes().length && !this.over) this.end('won', pick(['Four of you at breakfast. Nobody counts aloud.', 'Dawn. Mull goes out with the shovel before anyone is up.', 'The window in the tower is still lit.']));
  }
  stepFort(dt) {
    if (this.raid) { // the wagon rolls up behind you, but never past a standing nest
      const next = this.nests.find(n => n.alive), goal = Math.min(this.hero.x - 260, next ? next.x - 420 : WORLD), f = this.parts.forge;
      this.rolling = goal > this.forgeX + 6; if (this.rolling) f.x = this.forgeX += 62 * dt; return;
    }
    this.towerCd -= dt; if (this.towerCd <= 0) { const t = this.foes().filter(f => f.x > 900 && f.x < GATE + 420).sort((a, b) => a.x - b.x)[0]; if (t) { this.towerCd = 2; for (let k = 0; k <= this.lv('tower'); k++) this.shoot('arrow', GATE - 30 - k * 24, 215, t, 10, 0); } }
    // Sister Quill, in the chapel, mends whoever stands near her and slowly everyone else.
    this.healCd -= dt; if (this.healCd <= 0 && this.parts.chapel.hp > 0) { this.healCd = 3; let any = false; for (const u of this.units) if (u.team === 0 && u.alive && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + (Math.abs(u.x - 700) < 260 ? 26 : 4)); any = true; } if (any) this.emit('heal', { x: 700 }); }
  }
  stepTroop(u, dt) {
    if (u.state === 'rise') { if (u.t > .9) u.set('idle'); return; } if (u.state === 'meet' || u.state === 'die') return;
    if (u.stun > 0) { u.stun -= dt; if (u.state !== 'idle') u.set('idle'); return; } if (this.over) { if (u.state !== 'idle') u.set('idle'); return; }
    if (this.fight(u)) return;
    const f = this.nearest(u, 460), next = this.raid && this.nests.find(n => n.alive), rally = this.orders === 'hold' ? this.hero.x - this.hero.face * 60 : next ? next.x - 60 : GATE + 330; let goal = f && !(this.orders === 'hold' && Math.abs(f.x - rally) > 420) ? f.x : rally - (u.id % 6) * 26;
    this.walk(u, goal, dt);
  }
  walk(u, goal, dt) { if (Math.abs(goal - u.x) < 8) { if (u.state !== 'idle') u.set('idle'); return; } u.face = Math.sign(goal - u.x); u.x += u.face * u.d.speed * dt; if (u.state !== 'run') u.set('run'); }
  stepNest(u, dt) {
    if (u.state === 'die' || this.over) return; u.kx = 0; if (u.state !== 'idle') u.set('idle');
    if (Math.min(...this.heroes.map(h => Math.abs(h.x - u.x))) > 900 && u.no > 0) return;
    if ((u.next -= dt) > 0 || this.foes().length > 13 + this.nests.length) return;
    u.next = u.kinds.length > 2 ? 3.6 : 3.3; const z = this.add(pick(u.kinds), u.x - 46, 1 + .1 * this.meta.night); z.name = this.roll[(uid * 7) % this.roll.length]; z.set('rise'); this.emit('crawl', { x: z.x });
  }
  stepDead(u, dt) {
    if (u.kind === 'nest') return this.stepNest(u, dt);
    if (u.state === 'die' || u.state === 'meet') return; if (this.over) { if (u.state !== 'idle') u.set('idle'); return; }
    if (u.state === 'rise') { if (u.t > 1) u.set('idle'); return; } if (u.state === 'hurt') { if (u.t > .28) u.set('idle'); return; }
    if (u.seeks) { // finds the armour that has his name, and both lie down
      if (!u.seeks.alive) u.seeks = null; else if (Math.abs(u.seeks.x - u.x) < 46) { const s = u.seeks; for (const o of [u, s]) { o.set('meet'); o.kx = 0; } u.face = Math.sign(s.x - u.x) || 1; s.face = -u.face; this.tally.met++; this.slow = .9; return this.emit('meet', { x: (u.x + s.x) / 2, name: u.name }); }
    }
    if (u.kind === 'bride') {
      u.wail = (u.wail ?? 6) - dt;
      if (u.state === 'wail') { if (u.t > .7 && !u.done) { u.done = true; this.emit('wail', { x: u.x }); for (const s of this.troops()) if (Math.abs(s.x - u.x) < 420) s.stun = 1.6; for (let k = 0; k < 3; k++) { const z = this.add('shamble', clamp(u.x + (k - 1) * 90, 300, WORLD), 1.3); z.name = this.roll[(uid * 5) % this.roll.length]; z.set('rise'); } } if (u.t > 1.5) { u.set('idle'); u.wail = 9; } return; }
      if (u.wail <= 0 && (u.state === 'idle' || u.state === 'run')) return u.set('wail');
    }
    if (u.seeks) { u.x -= 30 * dt * Math.sign(u.x - u.seeks.x); return this.walk(u, u.seeks.x, dt); }
    u.part = null; const P = this.raid ? { gate: { hp: 0 }, chapel: { hp: 0 }, tower: { hp: 0 }, forge: this.parts.forge } : this.parts, left = p => p.hp > 0 && u.x - p.x > -30 && u.x - p.x < (p.id === 'tower' ? 60 : u.d.r + 46);
    for (const p of [P.gate, P.forge, P.chapel, P.tower]) if (left(p) && (p.id === 'gate' || p.id === 'tower' || u.d.siege || u.id % 2)) u.part = p;
    if (u.state === 'atk' || u.state === 'shoot' || this.nearest(u, u.d.gun ? u.d.gun.range : u.d.melee.range + 14)) { if (this.fight(u)) return; }
    if (u.part) { if (u.d.melee) { if (u.mcd <= 0) { u.face = -1; u.set('atk'); } else if (u.state !== 'idle') u.set('idle'); } else { if (u.state !== 'idle') u.set('idle'); if (u.gcd <= 0) { u.gcd = 1.6; this.hitPart(u.part, 8); } } return; }
    const f = this.nearest(u, 190); this.walk(u, f && f.x > u.x && f.hero ? f.x : 130, dt); if (u.state === 'run' && f && Math.abs(f.x - u.x) < 40) u.set('idle');
  }
  stepShots(dt) {
    for (const s of this.shots) {
      s.life += dt; s.x += s.vx * dt; s.vy -= s.g * dt; s.y += s.vy * dt; const h = s.y - floorAt(s.x);
      const u = h < 100 && h > -10 && this.units.find(o => o.team !== s.team && o.alive && Math.abs(o.x - s.x) < o.d.r + 7 && h < (o.kind === 'butcher' || o.kind === 'bride' ? 130 : 95));
      if (u) { s.dead = true; this.hurt(u, s.dmg, Math.sign(s.vx), 60, s); } else if (h <= 0) s.dead = true;
      if (s.dead && s.type === 'fire') { this.emit('boom', { x: s.x, y: Math.max(0, h) }); for (const o of this.foes()) if (Math.abs(o.x - s.x) < 130) { o.burn = 4; this.hurt(o, 24, Math.sign(o.x - s.x) || 1, 260, this.hero); } } else if (s.dead) this.emit('land', { x: s.x, kind: s.type });
    }
    this.shots = this.shots.filter(s => !s.dead && s.life < 6);
  }
  stepDrops(dt) { for (const d of this.drops) { d.t += dt; d.vy -= 700 * dt; d.y = Math.max(0, d.y + d.vy * dt); if (d.y === 0 && d.vy < 0) d.vy *= -.4; if (d.t > .4) for (const h of this.heroes) if (h.alive && Math.abs(h.x - d.x) < 52) { d.got = true; this.bank(d); break; } } this.drops = this.drops.filter(d => !d.got && d.t < 14); }
  stepGraves(dt) { for (const g of this.graves) { g.t += dt; if (g.t > .35 && g.t < 5) for (const f of this.foes()) if (Math.abs(f.x - g.x) < 46 && g.n < 5) { if (f.d.siege) { if (!g.big) { g.big = true; this.hurt(f, 120, 1, 0, this.hero); } } else { g.n++; f.sunk = true; this.kill(f, 0, this.hero); f.kx = 0; f.x = g.x; } } } this.graves = this.graves.filter(g => g.t < 6); }
  crowd(dt) { const a = this.units.filter(u => u.alive && !u.hero).sort((p, q) => p.x - q.x); for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], o = (p.d.r + q.d.r) * .95 - (q.x - p.x); if (o > 0 && p.team === q.team) { const k = Math.min(o, 70 * dt) * .5; p.x -= k; q.x += k; } } }
}

// The round from battle.js, drawn by World. The rules file is the playground's, unchanged.
import * as THREE from 'three';
import { World, CAST, MOODS, S } from './world.js';

const $ = i => document.getElementById(i), rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const WORLD = 3975, Y = px => (GROUND - px) * S, Z = lane => .25 + lane * .033;

Sound.prototype.say = function (e) {
  if (!this.c || !this.on) return; const r = rnd(.9, 1.1);
  switch (e.t) {
    case 'strike': this.tone(1480 * r, .22, .03, 'triangle'); this.tone(2230 * r, .14, .018); break;
    case 'bang': this.hiss(.5, 900, .6, 0, 120, .5); this.thump(0, .8, 110); break; case 'blast': this.hiss(.9, 700, .9, 0, 90, .4); this.thump(0, 1, 80); break;
    case 'loose': this.hiss(.1, 2400 * r, .1, 0, 4200); break; case 'swing': if (['mull', 'knight', 'root'].includes(e.k)) this.hiss(.18, 800 * r, .14, 0, 2300); break;
    case 'hit': this.hiss(.08, (e.side < 0 ? 800 : 2200) * r, e.big ? .34 : .13, 0, 300); if (e.big) this.thump(0, .35, 120); break;
    case 'die': if (e.k === 'skeleton') for (let i = 0; i < 5; i++) this.tone(rnd(700, 1500), .06, .05, 'square', i * .05); else this.tone(300 * r, .5, .06, 'triangle', 0, .5); break;
    case 'call': this.tone(196, .4, .1, 'triangle'); break; case 'heat': [330, 440, 660].forEach((f, i) => this.tone(f, .5, .12, 'triangle', i * .09)); break; case 'deny': this.tone(140, .12, .08, 'square'); break;
    case 'holy': [880, 1109, 1319].forEach(f => this.tone(f * r, 1, .03, 'sine')); break; case 'door': this.thump(0, .6, 70); break; case 'meet': this.bell(e.k === 'root' ? 82 : 147, .16, 3); break;
    case 'end': (e.win ? [220, 277, 330, 440] : [220, 208, 165, 110]).forEach((f, i) => this.tone(f, 2.4, .12, 'triangle', i * .25)); break;
  }
};

class Game {
  constructor() {
    this.W = new World($('game')); this.snd = new Sound(); this.mode = 'fight'; this.keys = {}; this.hold = 0; this.words = []; this.cam = 1500; this.t = 0; this.shake = 0; this.last = 0; this.pen = $('over').getContext('2d'); this.figs = new Map(); this.arrows = []; this.rings = [];
    this.ui(); this.start();
  }
  async start() {
    try { await this.W.load(k => $('load').style.setProperty('--k', k)); } catch (e) { $('load').textContent = 'The models could not be loaded: ' + e.message; console.error(e); return; }
    new ResizeObserver(() => this.fit()).observe($('stage')); this.fit(); this.faces(); this.restart(true); this.lineup(); this.W.R.compile(this.W.scene, this.W.cam); $('load').hidden = true; requestAnimationFrame(t => this.loop(t));
  }
  fit() {
    const b = $('stage').getBoundingClientRect(), bar = parseFloat(getComputedStyle($('frame')).getPropertyValue('--bar')), H = b.height - bar, ar = clamp(b.width / H, 1.15, 2.4), h = Math.min(H, b.width / ar), w = h * ar, d = Math.min(devicePixelRatio || 1, 2);
    const f = $('frame').style; f.width = w + 'px'; f.height = h + bar + 'px'; f.setProperty('--u', h / 600 + 'px'); this.W.size(w, h, d); $('over').width = w * d; $('over').height = h * d; this.k = h * d / 750; this.px = h / 750; this.slim = innerWidth < 600; this.big = clamp(.52 * 750 / h, 1, 1.7);
  }
  restart(auto) {
    this.B = new Battle(); this.B.auto = auto; this.words = []; this.mode = 'fight'; this.card = null; $('again').hidden = true; $('auto').setAttribute('aria-pressed', auto); this.tab('fight'); this.cam = 1500;
    for (const [, o] of this.figs) this.W.scene.remove(o); this.figs.clear(); for (const a of this.arrows) a.visible = false;
  }
  tab(m) { document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); $('hud').hidden = m !== 'fight'; $('lineup').hidden = m !== 'line'; if (m === 'line') $('again').hidden = true; if (this.parade) this.parade.visible = m === 'line'; for (const [, o] of this.figs) o.visible = m === 'fight'; }
  ui() {
    $('moods').innerHTML = Object.entries(MOODS).map(([k, m]) => `<button data-m="${k}" aria-pressed="${k === 'moon'}">${m.name}</button>`).join('');
    $('moods').onclick = e => { const k = e.target.dataset.m; if (!k) return; this.W.setMood(k); document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === k)); };
    document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (b.dataset.mode === 'line') { this.mode = 'line'; this.card = null; this.words = []; this.tab('line'); } else if (this.mode === 'line') { this.mode = 'fight'; this.tab('fight'); } });
    $('auto').onclick = () => { const a = this.B.auto = !this.B.auto; if (!a) this.B.move = 0; $('auto').setAttribute('aria-pressed', a); };
    $('sound').onclick = () => { this.loud = !this.loud; if (this.loud) this.snd.start(); this.snd.mute(!this.loud); $('sound').setAttribute('aria-pressed', this.loud); };
    $('hq').onclick = () => { this.W.quality = this.W.quality > .6 ? .5 : 1; this.lockQ = true; $('hq').setAttribute('aria-pressed', this.W.quality > .6); this.fit(); };
    $('again').onclick = () => this.restart(false); $('play').onclick = () => { if (!this.B) return; this.restart(false); $('stage').scrollIntoView({ block: 'nearest' }); };
    $('hud').addEventListener('pointerdown', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { e.preventDefault(); this.act(a); } });
    const z = $('field'), set = e => { const r = z.getBoundingClientRect(), h = this.B.hero, p = this.W.toScreen(h.x * S, 1, Z(h.lane)), dx = e.clientX - r.left - p.x; if (Math.abs(dx) > 16) this.hold = Math.sign(dx); };
    z.onpointerdown = e => { this.down = true; z.setPointerCapture(e.pointerId); this.take(); set(e); }; z.onpointermove = e => this.down && set(e); z.onpointerup = z.onpointercancel = () => { this.down = false; this.hold = 0; };
    const map = { Digit1: 'c0', Digit2: 'c1', Digit3: 'c2', Digit4: 'c3', KeyU: 'heat', KeyE: 'blast' }, go = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'];
    addEventListener('keydown', e => { if (this.mode !== 'fight' || e.ctrlKey || e.metaKey) return; this.keys[e.code] = 1; if (go.includes(e.code)) { this.take(); e.preventDefault(); } if (map[e.code] && !e.repeat) this.act(map[e.code]); });
    addEventListener('keyup', e => this.keys[e.code] = 0); addEventListener('blur', () => { this.keys = {}; this.hold = 0; });
  }
  take() { if (this.B.auto) { this.B.auto = false; $('auto').setAttribute('aria-pressed', false); } }
  act(a) { if (this.mode !== 'fight') return; if (a[0] === 'c') this.B.call(+a[1]); else if (a === 'heat') this.B.heat(); else this.B.blast(); }
  faces() {
    $('cards').innerHTML = this.B?.cards ? '' : ''; const ks = ['spearman', 'fen', 'footman', 'knight'];
    $('cards').innerHTML = ks.map((k, i) => `<button data-a="c${i}"><img alt="" src="${this.W.portrait(k)}"><b>${KIND[k].cost}</b><i></i><span>${KIND[k].n}</span></button>`).join(''); $('sface').src = this.W.portrait('marda'); this.cardEl = [...$('cards').children];
  }

  // ---- the line-up: everyone on one screen, good on the left facing evil on the right
  lineup() {
    const g = this.parade = new THREE.Group(); g.visible = false; this.W.scene.add(g); this.tags = []; const cx = 2172 * S, span = 9.6;
    for (const [list, a, b, side] of [[GOOD, -span, -.6, 1], [EVIL, .6, span, -1]]) list.forEach((k, i) => {
      const rank = k === 'root' ? 0 : k === 'saint' ? 1 : i % 2, o = this.W.model(k), n = list.length, z = rank ? .1 : 1.5; o.userData.f = [a / span, b / span, (i + .5) / n]; o.position.set(0, 0, z); o.rotation.y = side * (Math.PI / 2 - .55); o.scale.setScalar((KIND[k].s || 1) * (k === 'root' ? .9 : 1)); o.userData.k = k; o.userData.sd = side; g.add(o); this.tags.push({ o, n: KIND[k].n, side });
    });
  }

  // ---- loop
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const raw = (now - this.last) / 1000 || 0, dt = Math.min(.05, raw); this.last = now; if (document.hidden) return; this.tick(dt); this.render(dt);
    this.pace = (this.pace || .016) + (Math.min(.1, raw) - (this.pace || .016)) * .04; this.eased ??= now;
    if (!this.lockQ && this.pace > .031 && this.W.quality > .5 && now - this.eased > 2500) { this.eased = now; this.W.quality = Math.max(.5, this.W.quality * .8); $('hq').setAttribute('aria-pressed', this.W.quality > .6); this.fit(); } // slower phones get a smaller picture, not a slower game
  }
  tick(dt) {
    this.t += dt; const B = this.B; this.W.tick(dt); if (this.mode === 'line') { this.lineT = (this.lineT || 0) + dt; return; }
    if (!B.auto) B.move = clamp(this.hold + (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0), -1, 1); this.acc = (this.acc || 0) + dt; while (this.acc > 1 / 60) { B.step(1 / 60); this.acc -= 1 / 60; }
    for (const e of B.ev) { this.snd.say(e); this.on(e); } B.ev.length = 0; if (this.loud) this.snd.tick(B.over ? 0 : clamp(B.foes().length / 10));
    const want = clamp(B.hero.x - this.W.vw * .36, 0, WORLD - this.W.vw); this.cam += (want - this.cam) * (1 - Math.exp(-dt * 3)); this.shake *= Math.exp(-dt * 9); this.W.forgeHeat += (1 - this.W.forgeHeat) * (1 - Math.exp(-dt * 2));
    for (const w of this.words) w.t += dt; this.words = this.words.filter(w => w.t < 1.4); if (this.card && (this.card.t += dt) > 3.4) this.card = null;
    this.hud(B); if (B.over && B.over.t > 1.6 && $('again').hidden) { $('again').hidden = false; $('again').textContent = B.over.win ? 'Round won. Play it yourself' : 'The keep fell. Try again'; }
  }
  // ---- what happens on each event from the rules
  on(e) {
    const W = this.W, F = W.fire, D = W.dust, hy = 1.3;
    const spark = (n, x, y, z, c, sp, dir = 0) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(.2, 1) * sp; F.add({ x, y, z, vx: Math.cos(a) * s + dir * sp * .8, vy: Math.abs(Math.sin(a)) * s * .7 + .6, vz: rnd(-1, 1), g: 8, m: rnd(.2, .5), r: rnd(.05, .1), c, floor: 1 }); } };
    const rise = (n, x, z, c, w = .35) => { for (let i = 0; i < n; i++) F.add({ x: x + rnd(-w, w), y: rnd(0, 1.6), z: z + rnd(-.3, .3), vx: rnd(-.2, .2), vy: rnd(.4, 1.3), m: rnd(.6, 1.6), r: rnd(.1, .2), c }); };
    const smoke = (n, x, y, z, r = .3) => { for (let i = 0; i < n; i++) D.add({ x: x + rnd(-r, r), y: y + rnd(-r, r) * .5, z: z + rnd(-r, r), vx: rnd(-.25, .25), vy: rnd(.1, .5), m: rnd(.7, 1.6), r: rnd(.6, 1.2) * r * 2.4, c: '#7a7e86', a: .45, grow: 1.2 }); };
    const bits = (n, x, y, z, c) => { for (let i = 0; i < n; i++) D.add({ x, y: y + rnd(-.3, .3), z, vx: rnd(-1.8, 2.3), vy: rnd(.8, 3.3), vz: rnd(-.6, .6), g: 11, m: rnd(.6, 1), r: rnd(.05, .1), c, floor: 1 }); };
    const flash = (x, y, z, k, c = '#ffd27a') => { W.flash.position.set(x, y, z + .6); W.flash.color.set(c); W.flashK = Math.max(W.flashK, k); };
    const muzzle = (x, z, n, sp) => { for (let i = 0; i < n; i++) F.add({ x: x + rnd(0, .25), y: 1.45 + rnd(-.08, .08), z, vx: rnd(.4, 1) * sp, vy: rnd(-.3, .3) * sp * .2, vz: rnd(-.4, .4), m: rnd(.06, .16), r: rnd(.2, .45), c: i % 3 ? '#ffc060' : '#fff6d8', drag: 6 }); };
    const hz = Z(this.B.hero.lane);
    switch (e.t) {
      case 'hit': { const x = e.x * S, z = this.zOf(e.x) + .15; spark(e.big ? 14 : 6, x, hy, z, e.side < 0 ? '#ffdf9a' : '#ff8a5a', e.big ? 5 : 3.2); bits(e.big ? 6 : 2, x, hy, z, { skeleton: '#d8c8a0', root: '#5a3e24', saint: '#efe9dc', drowned: '#3d6a5c', wolf: '#4a3e34', noble: '#7a1420' }[e.k] || '#6a2422'); this.shake = Math.max(this.shake, e.big ? 6 : 1.5); break; }
      case 'bang': { const x = e.x * S + 1.2; muzzle(x, hz, 16, 7); smoke(5, x + 1.2, 1.45, hz, .25); spark(10, x + .5, 1.45, hz, '#ffe0a0', 6, 1); flash(x + .3, 1.5, hz, 30); this.shake = Math.max(this.shake, 5); break; }
      case 'blast': { const x = e.x * S + 1.2; muzzle(x, hz, 60, 16); smoke(18, x + 2.8, 1.4, hz, .5); spark(40, x + 1.5, 1.45, hz, '#ffe0a0', 12, 1); flash(x + 1.5, 1.5, hz, 80); this.shake = 16; break; }
      case 'strike': spark(9, FORGE * S + 1.0, .78, -.05, '#ffc45a', 2.6); flash(FORGE * S + 1, 1, -.2, 6, '#ff9a40'); break;
      case 'call': rise(16, e.x * S, 1, '#ffb347'); break;
      case 'heat': rise(46, FORGE * S + .6, -.5, '#ffb347', 1.2); W.forgeHeat = 2.6; flash(FORGE * S + 1, 1.2, -.3, 40, '#ff8a30'); this.words.push({ x: FORGE * S + .6, s: 'Forge level ' + (this.B.level + 1), t: 0 }); break;
      case 'holy': { const x = e.x * S - 150 * S; rise(26, x, .9, '#ffd98a', 1.5); this.ring(x, '#ffd98a'); flash(x, 1.5, .9, 30, '#ffe6a8'); break; }
      case 'die': { const x = e.x * S; smoke(4, x, .4, this.zOf(e.x), .35); if (e.k === 'skeleton' || e.k === 'saint') bits(8, x, .9, this.zOf(e.x), e.k === 'saint' ? '#efe9dc' : '#d8c8a0'); break; }
      case 'door': this.shake = 5; bits(6, DOOR * S, 1.2, -.6, '#5a3a22'); break;
      case 'meet': this.card = { k: e.k, t: 0 }; break; case 'end': this.card = null; break;
    }
  }
  zOf(x) { let b = null, d = 1e9; for (const f of this.B.u) { const q = Math.abs(f.x - x); if (q < d) { d = q; b = f; } } return b ? Z(b.lane) : 1; }
  ring(x, c) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .06, .9); this.W.scene.add(m); this.rings.push({ m, t: 0 });
  }
  hud(B) {
    const sx = (i, v) => $(i).style.transform = `scaleX(${clamp(v)})`; sx('hp', B.hero.hp / B.hero.max); sx('dp', B.door / 300); sx('wp', B.time / 108); $('iron').textContent = B.iron; $('lv').textContent = 'Forge ' + (B.level + 1); $('up').textContent = B.level > 2 ? 'Full heat' : (this.slim ? 'Next ' : 'Upgrade ') + SMITHY.cost[B.level]; sx('ib', B.iron / SMITHY.cap[B.level]); $('smith').classList.toggle('hot', B.level < 3 && B.iron >= SMITHY.cost[B.level]);
    B.cards.forEach((c, i) => { const el = this.cardEl[i]; el.classList.toggle('off', !B.canCall(c)); el.children[2].style.transform = `scaleY(${c.left / KIND[c.k].wait})`; }); $('blast').classList.toggle('off', B.skill > 0); $('blast').lastElementChild.style.transform = `scaleY(${B.skill / 12})`;
  }

  // ---- picture
  render(dt) {
    const W = this.W, o = this.pen, line = this.mode === 'line', B = this.B, sh = this.shake > .4 ? rnd(-1, 1) * this.shake : 0, cam = line ? clamp(2172 - W.vw / 2, 0, WORLD - W.vw) : clamp(this.fixCam ?? this.cam, 0, WORLD - W.vw);
    W.look(cam, sh); if (line) this.parade1(dt); else this.battle(B, dt);
    for (const r of this.rings) { r.t += dt; const k = r.t / .6; r.m.scale.setScalar(.3 + k * 2.6); r.m.material.opacity = 1 - k; } this.rings = this.rings.filter(r => r.t < .6 || (W.scene.remove(r.m), r.m.geometry.dispose(), false));
    W.render(); o.setTransform(this.k, 0, 0, this.k, 0, 0); o.clearRect(0, 0, W.W / this.px, 750); if (line) this.tagsDraw(o); else this.overlay(o, B);
  }
  battle(B, dt) {
    const W = this.W, live = new Set();
    // Marda swings in time with the forge: one blow per beat, as in the rules
    const ph = clamp(B.beat / SMITHY.beat[B.level], 0, .999); W.play(W.marda, '1H_Melee_Attack_Chop', 'once', B.over ? .9 : (ph + .55) % 1, 0); W.marda.userData.mixer.update(dt);
    for (const f of B.u) {
      live.add(f.id); let o = this.figs.get(f.id); if (!o) { o = W.model(f.kind); o.scale.setScalar(f.d.s || 1); W.scene.add(o); this.figs.set(f.id, o); }
      const sink = f.state === 'die' ? clamp((f.t - 1.6) / 1.4) : 0; o.position.set(f.x * S, -sink * 1.2 * (f.d.s || 1), Z(f.lane)); o.rotation.y = f.side * (Math.PI / 2 - .38);
      W.pose(o, f.kind, f, B, dt); const fl = f.flash > 0 ? .55 : 0; for (const m of o.userData.mats) if (m.emissive && m.name !== 'Glow') m.emissive.setRGB(fl, fl * .8, fl * .7);
    }
    for (const [id, o] of this.figs) if (!live.has(id)) { W.scene.remove(o); this.figs.delete(id); }
    // arrows in flight
    let i = 0; for (const s of B.shots) { const a = this.arrows[i] || (this.arrows[i] = this.arrow()); a.visible = true; a.position.set(s.x * S, Y(s.y), 1.1); a.rotation.z = Math.atan2(-s.vy, s.vx); i++; } for (; i < this.arrows.length; i++) this.arrows[i].visible = false;
  }
  arrow() { const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: '#c8b088', roughness: .7 }), sh = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .7, 5), w); sh.rotation.z = Math.PI / 2; const tip = new THREE.Mesh(new THREE.ConeGeometry(.04, .12, 5), new THREE.MeshStandardMaterial({ color: '#ddd', metalness: .8, roughness: .3 })); tip.rotation.z = -Math.PI / 2; tip.position.x = .4; const fl = new THREE.Mesh(new THREE.BoxGeometry(.14, .07, .01), new THREE.MeshStandardMaterial({ color: '#e8e0d0' })); fl.position.x = -.3; g.add(sh, tip, fl); this.W.scene.add(g); return g; }
  parade1(dt) {
    const T = this.lineT || 0, act = Math.floor(T / 3.4) % 2, hw = Math.min(9.6, this.W.vw * S / 2 - .7), cx = (clamp(2172 - this.W.vw / 2, 0, WORLD - this.W.vw) + this.W.vw / 2) * S; for (const { o } of this.tags) { const [a, b, q] = o.userData.f; o.position.x = cx + (a + (b - a) * q) * hw; const k = o.userData.k, M = CAST[k].moves, c = this.W.clips; o.userData.clock = (o.userData.clock || Math.random() * 3) + dt; const name = k === 'marda' ? '1H_Melee_Attack_Chop' : act ? (M.gun || M.hit) : M.idle, d = c[name]?.duration || 1; this.W.play(o, name, 'loop', o.userData.clock / d, .3); o.userData.mixer.update(dt); }
  }
  tagsDraw(o) { const p = {}, z = 1 / this.px * (this.slim ? 1 : 1); for (const t of this.tags) { this.W.toScreen(t.o.position.x, -.12, t.o.position.z, p); this.text(o, t.n, p.x * z, p.y * z + (t.o.position.z > 1 ? 30 : 4), this.slim ? 15 : 21, t.side > 0 ? '#ffd58a' : '#a9efe2'); } }
  overlay(o, B) {
    const W = this.W, p = {}, z = 1 / this.px;
    for (const f of B.u) if (f.alive && f.hp < f.max) { W.toScreen(f.x * S, 2.75 * (f.d.s || 1) * (f.kind === 'root' ? .95 : 1), Z(f.lane), p); this.bar(o, p.x * z, p.y * z, f.hp / f.max, f.side > 0); }
    for (const w of this.words) { W.toScreen(w.x, 3.2 + w.t * .4, 0, p); this.text(o, w.s, p.x * z, p.y * z, 30, '#ffcf7a', clamp(3 - w.t * 2.2)); }
    if (this.card) this.intro(o, this.card);
  }
  intro(o, c) { const d = KIND[c.k], a = clamp(Math.min(c.t * 5, (3.4 - c.t) * 3)), w = this.W.W / this.px, g = o.createLinearGradient(w * .45, 0, w, 0); g.addColorStop(0, 'rgba(8,6,8,0)'); g.addColorStop(.6, 'rgba(8,6,8,.8)'); o.globalAlpha = a; o.fillStyle = g; const z = this.big; o.fillRect(w * .45, 72, w * .55, 112 * z); this.text(o, d.n, w - 34, 72 + 56 * z, 58 * z, '#fff2da', a, 'right', 1); this.text(o, d.role, w - 36, 72 + 92 * z, 26 * z, '#a9efe2', a, 'right'); }
  text(o, s, x, y, z, c, a = 1, al = 'center', big) { o.globalAlpha = a; o.font = big ? `600 ${z}px "Grenze Gotisch", Georgia, serif` : `700 ${z}px Grenze, Georgia, serif`; o.textAlign = al; o.lineJoin = 'round'; o.lineWidth = z * .24; o.strokeStyle = 'rgba(8,5,6,.9)'; o.strokeText(s, x, y); o.fillStyle = c; o.fillText(s, x, y); o.globalAlpha = 1; }
  bar(o, x, y, v, good) { o.fillStyle = 'rgba(8,5,6,.85)'; o.fillRect(x - 33, y - 2, 66, 10); o.fillStyle = good ? '#7ac46a' : '#d8483a'; o.fillRect(x - 31, y, 62 * clamp(v), 6); }
}
try { window.game = new Game(); } catch (e) { $('load').hidden = false; $('load').textContent = e.message; console.error(e); }

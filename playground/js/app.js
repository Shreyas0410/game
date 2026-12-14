const $ = i => document.getElementById(i), rnd = (a, b) => a + Math.random() * (b - a);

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

class Playground {
  constructor() {
    this.E = new Engine($('game')); this.snd = new Sound(); this.look = copy(LOOKS.novel); this.from = { cast: 'novel', world: 'novel' }; this.mode = 'wait'; this.keys = {}; this.hold = 0; this.parts = []; this.words = []; this.cam = 1500; this.t = 0; this.shake = 0; this.last = 0; this.pen = $('over').getContext('2d');
    this.ui(); this.setLook('novel'); this.start();
  }
  async start() {
    try { await this.E.load('art/', k => $('load').style.setProperty('--k', k)); } catch (e) { $('load').textContent = 'The artwork could not be loaded: ' + e.message; return; }
    $('load').hidden = true; new ResizeObserver(() => this.fit()).observe($('stage')); this.fit(); this.faces(); this.restart(true); let s; try { s = JSON.parse(localStorage.playgroundLooks || '[]'); } catch { s = []; } this.saved = Array.isArray(s) ? s : []; this.slots(); requestAnimationFrame(t => this.loop(t));
  }
  fit() {
    const b = $('stage').getBoundingClientRect(), bar = parseFloat(getComputedStyle($('frame')).getPropertyValue('--bar')), H = b.height - bar, ar = clamp(b.width / H, 1.2, 2.5), h = Math.min(H, b.width / ar), d = Math.min(devicePixelRatio || 1, 2); $('frame').style.width = h * ar + 'px'; $('frame').style.height = h + bar + 'px'; $('frame').style.setProperty('--u', h / 600 + 'px');
    this.E.size(ar, h); $('over').width = h * ar * d; $('over').height = h * d; this.k = h * d / VH; this.slim = innerWidth < 600; this.big = clamp(.52 * VH / h, 1, 1.7);
  }
  restart(auto) { this.B = new Battle(); this.B.auto = auto; this.parts = []; this.words = []; this.mode = 'fight'; this.card = null; $('again').hidden = true; $('auto').setAttribute('aria-pressed', auto); this.tab('fight'); this.cam = 1500; }
  tab(m) { document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); $('hud').hidden = m !== 'fight'; $('lineup').hidden = m !== 'line'; if (m === 'line') $('again').hidden = true; }

  // ---- looks
  setLook(key, part) {
    const L = LOOKS[key]; if (part !== 'world') { this.look.cast = { ...L.cast }; this.from.cast = key; } if (part !== 'cast') { this.look.world = { ...L.world }; this.from.world = key; }
    const a = LOOKS[this.from.cast].all, b = LOOKS[this.from.world].all; for (const k in a) this.look.all[k] = k === 'pixel' ? Math.max(a[k], b[k]) : (a[k] + b[k]) / 2; this.base = copy(this.look); $('mix').value = 0; this.tuned = false; this.sync();
  }
  sync() {
    for (const p of ['cast', 'world']) document.querySelectorAll(`#${p} button`).forEach(b => b.setAttribute('aria-pressed', b.dataset.l === this.from[p])); document.querySelectorAll('[data-dial]').forEach(i => { const [g, k] = i.dataset.dial.split('.'); i.value = this.look[g][k]; });
    const a = LOOKS[this.from.cast].name, b = LOOKS[this.from.world].name, m = +$('mix').value; $('recipe').textContent = (a === b ? a : `${a} characters, ${b.toLowerCase()} world`) + (m > 0 ? `, blended ${m}% with ${LOOKS[$('other').value].name.toLowerCase()}` : '') + (this.tuned ? ', fine-tuned' : '');
  }
  remix() { this.look = blend(this.base, LOOKS[$('other').value], $('mix').value / 100); this.tuned = false; this.sync(); }
  ui() {
    for (const p of ['cast', 'world']) { $(p).innerHTML = Object.entries(LOOKS).map(([k, l]) => `<button data-l="${k}" title="${l.note}">${l.name}</button>`).join(''); $(p).onclick = e => { const k = e.target.dataset.l; if (k) this.setLook(k, $('both').checked ? null : p); }; }
    $('other').innerHTML = Object.entries(LOOKS).map(([k, l]) => `<option value="${k}">${l.name}</option>`).join(''); $('other').value = 'oil'; $('mix').oninput = $('other').onchange = () => this.remix();
    const row = (g, k) => { const [n, a, b] = DIALS[k]; return `<label><span>${n}</span><input type="range" data-dial="${g}.${k}" min="${a}" max="${b}" step="${(b - a) / 100}"></label>`; };
    $('dcast').innerHTML = LAYER_KEYS.map(k => row('cast', k)).join(''); $('dworld').innerHTML = LAYER_KEYS.map(k => row('world', k)).join(''); $('dall').innerHTML = GLOBAL_KEYS.map(k => row('all', k)).join('');
    $('dials').oninput = e => { const d = e.target.dataset.dial; if (!d) return; const [g, k] = d.split('.'); this.look[g][k] = +e.target.value; this.tuned = true; this.sync(); };
    $('shuffle').onclick = () => { const K = Object.keys(LOOKS), q = () => K[Math.floor(Math.random() * K.length)]; $('both').checked = false; this.setLook(q(), 'cast'); this.setLook(q(), 'world'); $('other').value = q(); $('mix').value = Math.floor(Math.random() * 7) * 10; this.remix(); };
    $('save').onclick = () => { this.render(); const c = document.createElement('canvas'), g = $('game'), w = Math.min(g.width, g.height * 16 / 9), h = w * 9 / 16; c.width = 240; c.height = 135; c.getContext('2d').drawImage(g, (g.width - w) / 2, g.height - h, w, h, 0, 0, 240, 135); this.saved.unshift({ n: $('recipe').textContent, l: copy(this.look), f: { ...this.from }, p: c.toDataURL('image/jpeg', .8) }); this.saved.length = Math.min(8, this.saved.length); this.store(); };
    $('slots').onclick = e => { const i = e.target.closest('[data-i]')?.dataset.i, x = e.target.closest('[data-x]')?.dataset.x; if (x) { this.saved.splice(+x, 1); return this.store(); } if (i) { const s = this.saved[+i]; this.look = copy(s.l); this.base = copy(s.l); this.from = { ...s.f }; $('mix').value = 0; this.sync(); $('recipe').textContent = s.n; } };
    $('copy').onclick = async () => { const t = `My look: ${$('recipe').textContent}\n${JSON.stringify(this.look, (k, v) => typeof v === 'number' ? +v.toFixed(2) : v)}`; try { await navigator.clipboard.writeText(t); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy blocked'; } setTimeout(() => $('copy').textContent = 'Copy this look', 1600); };
    document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (b.dataset.mode === 'line') { this.mode = 'line'; this.parts = []; this.words = []; this.card = null; this.tab('line'); } else if (this.mode === 'line') { this.mode = 'fight'; this.tab('fight'); } });
    $('freeze').onclick = () => { this.frozen = !this.frozen; $('freeze').setAttribute('aria-pressed', this.frozen); }; $('auto').onclick = () => { const a = this.B.auto = !this.B.auto; if (!a) this.B.move = 0; $('auto').setAttribute('aria-pressed', a); };
    $('sound').onclick = () => { this.loud = !this.loud; if (this.loud) this.snd.start(); this.snd.mute(!this.loud); $('sound').setAttribute('aria-pressed', this.loud); };
    $('again').onclick = () => this.restart(false); $('play').onclick = () => { if (!this.B) return; this.frozen = false; $('freeze').setAttribute('aria-pressed', false); this.restart(false); $('stage').scrollIntoView({ block: 'nearest' }); };
    $('hud').addEventListener('pointerdown', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { e.preventDefault(); this.act(a); } });
    const z = $('field'), set = e => { const r = z.getBoundingClientRect(), dx = e.clientX - r.left - (this.B.hero.x - this.cam) / this.E.vw * r.width; if (Math.abs(dx) > 16) this.hold = Math.sign(dx); }; z.onpointerdown = e => { this.down = true; z.setPointerCapture(e.pointerId); this.take(); set(e); }; z.onpointermove = e => this.down && set(e); z.onpointerup = z.onpointercancel = () => { this.down = false; this.hold = 0; };
    const map = { Digit1: 'c0', Digit2: 'c1', Digit3: 'c2', Digit4: 'c3', KeyU: 'heat', KeyE: 'blast' }, go = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'];
    addEventListener('keydown', e => { if (this.mode !== 'fight' || e.ctrlKey || e.metaKey || (/INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'checkbox')) return; this.keys[e.code] = 1; if (go.includes(e.code)) { this.take(); e.preventDefault(); } if (map[e.code] && !e.repeat) this.act(map[e.code]); });
    addEventListener('keyup', e => this.keys[e.code] = 0); addEventListener('blur', () => { this.keys = {}; this.hold = 0; });
  }
  take() { if (this.B.auto) { this.B.auto = false; $('auto').setAttribute('aria-pressed', false); } }
  act(a) { if (this.mode !== 'fight' || this.frozen) return; if (a[0] === 'c') this.B.call(+a[1]); else if (a === 'heat') this.B.heat(); else this.B.blast(); }
  store() { try { localStorage.playgroundLooks = JSON.stringify(this.saved); } catch { } this.slots(); }
  slots() { $('slots').innerHTML = this.saved.map((s, i) => `<div><button data-i="${i}"><img alt=""><span></span></button><button data-x="${i}">Remove</button></div>`).join('') || '<p class="dim">Looks you save appear here, so you can flip between them.</p>'; [...$('slots').querySelectorAll('[data-i]')].forEach((b, i) => { const s = this.saved[i]; if (/^data:image\/jpeg/.test(s.p)) b.firstChild.src = s.p; b.lastChild.textContent = s.n; }); }
  cut(k, act, i) { // one frame as a picture with a clear background
    const S = this.E.cast[k], [x, y, w, h] = S.f[act][i], a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h; const p = a.getContext('2d', { willReadFrequently: true }), q = b.getContext('2d', { willReadFrequently: true }); p.drawImage(this.E.img[k], x, y, w, h, 0, 0, w, h); q.drawImage(this.E.img[k], x, y + S.h * 2, w, h, 0, 0, w, h); const A = p.getImageData(0, 0, w, h), M = q.getImageData(0, 0, w, h); for (let j = 0; j < A.data.length; j += 4) A.data[j + 3] = M.data[j]; p.putImageData(A, 0, 0); return a;
  }
  faces() {
    const face = (k, cy) => { const i = k === 'marda' ? 5 : 0, f = this.E.cast[k].f.attack[i], c = document.createElement('canvas'); c.width = c.height = 120; c.getContext('2d').drawImage(this.cut(k, 'attack', i), 231 - f[4] - 34, cy - f[5] - 34, 92, 92, 0, 0, 120, 120); return c.toDataURL(); };
    $('cards').innerHTML = ['spearman', 'fen', 'footman', 'knight'].map((k, i) => `<button data-a="c${i}"><img alt="" src="${face(k, 130)}"><b>${KIND[k].cost}</b><i></i><span>${KIND[k].n}</span></button>`).join(''); $('sface').src = face('marda', 140); this.cardEl = [...$('cards').children];
  }

  // ---- loop
  loop(now) {
    requestAnimationFrame(t => this.loop(t)); const raw = (now - this.last) / 1000 || 0, dt = Math.min(.05, raw); this.last = now; if (document.hidden) return; this.tick(this.frozen ? 0 : dt); this.render();
    this.pace = lerp(this.pace || .016, Math.min(.1, raw), .04); if (this.pace > .030 && this.E.quality > .5 && now - (this.eased || now - 2000) > 2500) { this.eased = now; this.E.quality *= .8; this.fit(); } this.eased ??= now; // slower devices get a smaller picture, not a slower one
  }
  tick(dt) {
    this.t += dt; const B = this.B; if (!dt) return; if (this.mode === 'line') { this.lineT = (this.lineT || 0) + dt; return; }
    if (!B.auto) B.move = clamp(this.hold + (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0) - (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0), -1, 1); this.acc = (this.acc || 0) + dt; while (this.acc > 1 / 60) { B.step(1 / 60); this.acc -= 1 / 60; }
    for (const e of B.ev) { this.snd.say(e); this.on(e); } B.ev.length = 0; if (this.loud) this.snd.tick(B.over ? 0 : clamp(B.foes().length / 10));
    const want = clamp(B.hero.x - this.E.vw * .36, 0, WORLD - this.E.vw); this.cam += (want - this.cam) * (1 - Math.exp(-dt * 3)); this.shake *= Math.exp(-dt * 9);
    for (const p of this.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'bit' && p.y > GROUND + 26) { p.y = GROUND + 26; p.vy *= -.3; p.vx *= .6; } } this.parts = this.parts.filter(p => p.t < p.m);
    for (const w of this.words) w.t += dt; this.words = this.words.filter(w => w.t < 1.4); if (this.card && (this.card.t += dt) > 3.4) this.card = null;
    this.hud(B); if (B.over && B.over.t > 1.6 && $('again').hidden) { $('again').hidden = false; $('again').textContent = B.over.win ? 'Round won. Play it yourself' : 'The keep fell. Try again'; }
  }
  add(n, f) { for (let i = 0; i < n && this.parts.length < 260; i++) this.parts.push({ t: 0, g: 0, ...f(i) }); }
  on(e) {
    const y = GROUND - 150, spark = (n, x, yy, c, sp, dir = 0) => this.add(n, () => { const a = rnd(0, 6.28), s = rnd(.2, 1) * sp; return { k: 'spark', x, y: yy, vx: Math.cos(a) * s + dir * sp * .8, vy: Math.sin(a) * s * .7 - 90, g: 900, m: rnd(.15, .4), r: rnd(2, 4), c }; });
    const rise = (n, x, c, w = 40) => this.add(n, () => ({ k: 'mote', x: x + rnd(-w, w), y: GROUND - rnd(0, 200), vx: rnd(-25, 25), vy: rnd(-150, -40), m: rnd(.6, 1.6), r: rnd(4, 9), c })), smoke = (n, x, yy, r = 34) => this.add(n, () => ({ k: 'smoke', x: x + rnd(-r, r), y: yy + rnd(-r, r) * .5, vx: rnd(-30, 30), vy: rnd(-60, -10), m: rnd(.5, 1.3), r: rnd(.6, 1.3) * r }));
    const bits = (n, x, yy, c) => this.add(n, () => ({ k: 'bit', x, y: yy + rnd(-40, 40), vx: rnd(-200, 260), vy: rnd(-380, -80), g: 1300, m: rnd(.5, .9), r: rnd(3, 7), c })), flash = (x, r, m) => this.parts.push({ k: 'muzzle', x: x + 150, y: GROUND - 208, vx: 0, vy: 0, g: 0, t: 0, m, r });
    switch (e.t) {
      case 'hit': spark(e.big ? 12 : 5, e.x, y, e.side < 0 ? '#ffdf9a' : '#ff8a5a', e.big ? 620 : 380); bits(e.big ? 5 : 2, e.x, y, { skeleton: '#d8c8a0', root: '#6a4a2c', saint: '#efe9dc', drowned: '#4d7a6c', wolf: '#5a4a3c', noble: '#8a1420' }[e.k] || '#7a2a28'); this.shake = Math.max(this.shake, e.big ? 6 : 1.5); break;
      case 'bang': flash(e.x, 95, .09); smoke(5, e.x + 190, GROUND - 210, 22); spark(10, e.x + 160, GROUND - 208, '#ffe0a0', 900, 1); this.shake = Math.max(this.shake, 5); break;
      case 'blast': flash(e.x, 330, .2); smoke(16, e.x + 330, GROUND - 180, 60); spark(40, e.x + 200, GROUND - 200, '#ffe0a0', 1500, 1); this.shake = 16; break;
      case 'strike': spark(8, FORGE + 92, GROUND - 130, '#ffc45a', 360); break; case 'call': rise(14, e.x, '#ffb347'); break; case 'heat': rise(40, FORGE + 60, '#ffb347', 120); this.words.push({ x: FORGE + 60, s: 'Forge level ' + (this.B.level + 1), t: 0 }); break;
      case 'holy': rise(22, e.x - 160, '#ffd98a', 170); this.parts.push({ k: 'ring', x: e.x - 150, y: GROUND + 8, vx: 0, vy: 0, g: 0, t: 0, m: .6, r: 260, c: '#ffd98a' }); break; case 'die': smoke(4, e.x, GROUND - 40); break; case 'door': this.shake = 5; bits(5, DOOR, GROUND - 120, '#6a4428'); break;
      case 'meet': this.card = { k: e.k, t: 0 }; break; case 'end': this.card = null; break;
    }
  }
  hud(B) {
    const sx = (i, v) => $(i).style.transform = `scaleX(${clamp(v)})`; sx('hp', B.hero.hp / B.hero.max); sx('dp', B.door / 300); sx('wp', B.time / 108); $('iron').textContent = B.iron; $('lv').textContent = 'Forge ' + (B.level + 1); $('up').textContent = B.level > 2 ? 'Full heat' : (this.slim ? 'Next ' : 'Upgrade ') + SMITHY.cost[B.level]; sx('ib', B.iron / SMITHY.cap[B.level]); $('smith').classList.toggle('hot', B.level < 3 && B.iron >= SMITHY.cost[B.level]);
    B.cards.forEach((c, i) => { const el = this.cardEl[i]; el.classList.toggle('off', !B.canCall(c)); el.children[2].style.transform = `scaleY(${c.left / KIND[c.k].wait})`; }); $('blast').classList.toggle('off', B.skill > 0); $('blast').lastElementChild.style.transform = `scaleY(${B.skill / 12})`;
  }

  // ---- picture
  frameOf(f) {
    if (f.state === 'die') return ['die', Math.min(4, Math.floor(f.t / .12))]; if (f.state === 'walk') return ['walk', ((Math.floor(f.dist / f.d.stride * 8) % 8) + 8) % 8];
    if (f.state === 'gun') return ['attack', f.kind === 'mull' ? (f.t < .1 ? 0 : [1, 2, 3, 4, 5, 0][Math.min(5, Math.floor((f.t - .1) / .09))]) : Math.min(5, Math.floor(f.t / .103))]; if (f.state === 'hit') return [f.d.hit.act || 'attack', Math.min(5, Math.floor(f.t / .103))];
    return ['attack', f.kind === 'mull' || f.kind === 'fen' ? 0 : 5];
  }
  render() {
    const E = this.E, o = this.pen, line = this.mode === 'line', B = this.B, sh = this.shake > .4 && !this.frozen ? rnd(-1, 1) * this.shake : 0, cam = line ? clamp(2172 - E.vw * .46, 0, WORLD - E.vw) : clamp(this.cam + sh, 0, WORLD - E.vw);
    E.begin(cam, this.t); o.setTransform(this.k, 0, 0, this.k, 0, -TOP * this.k); o.clearRect(0, 0, E.vw, IMG); if (line) this.parade(E, o, cam); else this.battle(E, o, cam, B); this.fire(E.fx, cam); E.effects(); E.finish(this.look);
  }
  battle(E, o, cam, B) {
    E.shadow(FORGE, GROUND + 4, 150); const ph = B.beat / SMITHY.beat[B.level]; E.sprite('marda', 'attack', B.over ? 5 : [4, 5, 5, 0, 1, 2, 2, 3][Math.floor(clamp(ph, 0, .999) * 8)], FORGE, GROUND + 4, { id: 3 / 255 });
    const S = [...B.u].sort((a, b) => a.lane - b.lane); for (const f of S) if (f.alive) E.shadow(f.x, GROUND + f.lane + 6, 170 * (f.d.s || 1));
    for (const f of S) { const [a, i] = this.frameOf(f); E.sprite(f.kind, a, i, f.x, GROUND + f.lane, { id: (6 + (f.id * 7) % 240) / 255, s: f.d.s, flash: f.flash > 0 ? .5 : 0, fade: f.state === 'die' ? clamp((f.t - 1.5) / 1.6) : 0, sy: f.state === 'idle' ? 1 + .007 * Math.sin(this.t * 3 + f.id) : 1, tint: (.9 + f.lane / 350) * (f.side < 0 ? 1.3 : 1) }); if (f.alive && f.hp < f.max) this.bar(o, f.x - cam, GROUND + f.lane - 290 * (f.d.s || 1), f.hp / f.max, f.side > 0); }
    this.effects(E.fx, cam); for (const w of this.words) this.text(o, w.s, w.x - cam, GROUND - 330 - w.t * 40, 30, '#ffcf7a', clamp(3 - w.t * 2.2)); if (this.card) this.intro(o, this.card);
  }
  parade(E, o, cam) { // everyone on one screen, in two ranks, good facing evil
    const w = E.vw, T = this.lineT || 0, tags = [], act = Math.floor(T / 3.4) % 2 ? 'attack' : 'walk', wide = w > 1300, z0 = wide ? 1 : w / 1500;
    for (const rank of [1, 0]) for (const [list, x0, x1] of [[GOOD, .015, .465], [EVIL, .485, .995]]) { const row = list.filter((_, i) => i % 2 === rank), n = row.length; row.forEach((k, i) => {
      const d = KIND[k], y = rank ? GROUND - 64 : GROUND + 46, x = cam + w * (x0 + (x1 - x0) * (i + (rank ? .86 : .36)) / (n + .25)), a = k === 'marda' ? 'attack' : act, m = a === 'walk' ? 8 : 10, q = Math.floor(T * 8 + i * 3) % m, s = (rank ? .74 : .90) * z0 * Math.min(1.25, d.s || 1); E.shadow(x, y + 5, 150 * s); E.sprite(k, a, a === 'walk' ? q : Math.min(q, 5), x, y, { id: (10 + (GOOD.indexOf(k) + 1 || EVIL.indexOf(k) + 8) * 15) / 255, s, tint: (rank ? .95 : 1) * (d.side < 0 ? 1.3 : 1) }); tags.push([d.n, x - cam, y + (rank ? 22 : 32), d.side, (rank ? 20 : 25) * Math.max(.82, z0)]);
    }); } for (const [n, x, y, s, z] of tags) this.text(o, n, x, y, z, s > 0 ? '#ffd58a' : '#a9efe2');
  }
  intro(o, c) { const d = KIND[c.k], a = clamp(Math.min(c.t * 5, (3.4 - c.t) * 3)), w = this.E.vw, g = o.createLinearGradient(w * .45, 0, w, 0); g.addColorStop(0, 'rgba(8,6,8,0)'); g.addColorStop(.6, 'rgba(8,6,8,.8)'); o.globalAlpha = a; o.fillStyle = g; const z = this.big; o.fillRect(w * .45, 222, w * .55, 112 * z); this.text(o, d.n, w - 34, 222 + 56 * z, 58 * z, '#fff2da', a, 'right', 1); this.text(o, d.role, w - 36, 222 + 92 * z, 26 * z, '#a9efe2', a, 'right'); }
  text(o, s, x, y, z, c, a = 1, al = 'center', big) { o.globalAlpha = a; o.font = big ? `600 ${z}px "Grenze Gotisch", Georgia, serif` : `700 ${z}px Grenze, Georgia, serif`; o.textAlign = al; o.lineJoin = 'round'; o.lineWidth = z * .24; o.strokeStyle = 'rgba(8,5,6,.9)'; o.strokeText(s, x, y); o.fillStyle = c; o.fillText(s, x, y); o.globalAlpha = 1; }
  bar(o, x, y, v, good) { o.fillStyle = 'rgba(8,5,6,.85)'; o.fillRect(x - 33, y - 2, 66, 10); o.fillStyle = good ? '#7ac46a' : '#d8483a'; o.fillRect(x - 31, y, 62 * clamp(v), 6); }
  fire(c, cam) {
    const t = this.t; for (const [x, y] of [[135, 436], [457, 436], [832, 426], [1417, 426], [1767, 432], [2163, 432]]) { const X = x - cam; if (X < -60 || X > this.E.vw + 60) continue; for (const [k, col] of [[1, 'rgba(255,120,30,.55)'], [.62, 'rgba(255,200,90,.8)'], [.34, 'rgba(255,248,215,.95)']]) { const h = 52 * k * (1 + .18 * Math.sin(t * 12 + x) + .1 * Math.sin(t * 27 + x)), w = 13 * k, l = Math.sin(t * 8 + x + k) * 7; c.fillStyle = col; c.beginPath(); c.moveTo(X - w, y + 14); c.quadraticCurveTo(X - w * 1.4, y - h * .3, X + l, y - h); c.quadraticCurveTo(X + w * 1.4, y - h * .3, X + w, y + 14); c.fill(); } }
  }
  effects(c, cam) {
    for (const s of this.B.shots) { const a = Math.atan2(s.vy, s.vx), x = s.x - cam; c.strokeStyle = '#d8c49a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x - Math.cos(a) * 62, s.y - Math.sin(a) * 62); c.lineTo(x, s.y); c.stroke(); c.fillStyle = '#eef2f4'; c.beginPath(); c.arc(x, s.y, 4.5, 0, 7); c.fill(); }
    for (const p of this.parts) {
      const x = p.x - cam, k = 1 - p.t / p.m; c.globalAlpha = clamp(k * 1.6);
      if (p.k === 'spark') { c.strokeStyle = p.c; c.lineWidth = p.r; c.beginPath(); c.moveTo(x, p.y); c.lineTo(x - p.vx * .03, p.y - p.vy * .03); c.stroke(); }
      else if (p.k === 'mote') { const g = c.createRadialGradient(x, p.y, 0, x, p.y, p.r * 2); g.addColorStop(0, '#fff4d0'); g.addColorStop(.3, p.c); g.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = g; c.fillRect(x - 20, p.y - 20, 40, 40); }
      else if (p.k === 'smoke') { c.globalAlpha = k * .32; c.fillStyle = '#8a8f94'; c.beginPath(); c.arc(x, p.y, p.r * (1.7 - k * .8), 0, 7); c.fill(); }
      else if (p.k === 'bit') { c.fillStyle = p.c; c.fillRect(x - p.r, p.y - p.r * .6, p.r * 2, p.r * 1.2); }
      else if (p.k === 'ring') { c.strokeStyle = p.c; c.lineWidth = 10 * k; c.beginPath(); c.ellipse(x, p.y, p.r * (1 - k * k), p.r * (1 - k * k) * .16, 0, 0, 7); c.stroke(); }
      else for (const [s, col] of [[1, '#ff8a2a'], [.7, '#ffd070'], [.4, '#fffbe0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - 8, p.y - 7); for (let i = 0; i <= 6; i++) { const a = -.42 + i * .14, r = p.r * s * (i % 2 ? .62 : 1); c.lineTo(x + Math.cos(a) * r, p.y + Math.sin(a) * r); } c.lineTo(x - 8, p.y + 7); c.fill(); }
    } c.globalAlpha = 1;
  }
}
try { window.pg = new Playground(); } catch (e) { $('load').hidden = false; $('load').textContent = e.message; console.error(e); }

'use strict';
// Hearthgrave - dark pixel looks. Internal 400x225 pixel canvas (x4 = 1600x900) + 1600x900 light/fog overlay.
const W = 400, H = 225, SC = 4;
const px = document.getElementById('px'), fx = document.getElementById('fx');
const g = px.getContext('2d'), f = fx.getContext('2d');
const IMG = {};
const tmp = document.createElement('canvas'); tmp.width = 200; tmp.height = 120;
const tg = tmp.getContext('2d');

function loadAll(cb) {
  const names = new Set(Object.keys(MAN));
  LOOKS.forEach(l => (l.files || []).forEach(n => names.add(n)));
  let left = names.size;
  names.forEach(n => {
    const im = new Image();
    im.onload = () => { IMG[n] = im; if (--left === 0) cb(); };
    im.onerror = () => { console.error('missing', n); if (--left === 0) cb(); };
    im.src = 'assets/' + n + '.png';
  });
}

let cam = 0, T = 0, look = null, lookIdx = 0, parts = [], fogTex = null;

function mkFog() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const cx = rnd() * 1024, cy = 70 + rnd() * 130, r = 60 + rnd() * 110;
    for (const ox of [-1024, 0, 1024]) {
      const gr = x.createRadialGradient(cx + ox, cy, 0, cx + ox, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.save(); x.translate(cx + ox, cy); x.scale(1, 0.4); x.translate(-cx - ox, -cy);
      x.fillRect(cx + ox - r, cy - r, r * 2, r * 2); x.restore();
    }
  }
  return c;
}

// ---------- drawing helpers (pixel canvas) ----------
function stamp(k, sx, sy, sw, sh, dx, dy, flip) {
  const im = IMG[k]; if (!im) return;
  dx = Math.round(dx); dy = Math.round(dy);
  if (flip) { g.save(); g.translate(dx + sw, dy); g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh); g.restore(); }
  else g.drawImage(im, sx, sy, sw, sh, dx, dy, sw, sh);
}
function whole(k, dx, dy, flip) { const im = IMG[k]; if (im) stamp(k, 0, 0, im.width, im.height, dx, dy, flip); }

function layer(L) {
  const im = IMG[L.k]; if (!im) return;
  const w = im.width, h = im.height;
  const off = -(cam * L.speed) - (L.drift ? T * L.drift : 0);
  let x0 = ((off % (w * (L.mirror ? 2 : 1))) + w * (L.mirror ? 2 : 1)) % (w * (L.mirror ? 2 : 1));
  x0 = Math.round(x0) - w * (L.mirror ? 2 : 1);
  let i = 0;
  g.save(); if (L.alpha != null) g.globalAlpha = L.alpha;
  for (let x = x0; x < W + w; x += w, i++) {
    const flip = L.mirror && (i % 2 === 1);
    stamp(L.k, 0, 0, w, h, x, L.y, flip);
  }
  g.restore();
}

function tileRow(k, sx, sy, sw, sh, x0, x1, y) {
  for (let x = x0; x < x1; x += sw) stamp(k, sx, sy, sw, sh, x - Math.round(cam), y);
}

// ---------- actors ----------
function frame(a, t) {
  const m = MAN[a.k]; return { m, i: Math.floor(t * a.fps) % m.n };
}
function drawActor(k, fi, x, footY, o) {
  const m = MAN[k], im = IMG[k]; if (!im) return;
  o = o || {};
  const fw = m.fw, fh = m.fh;
  const ox = (o.flip ? -(o.ox || 0) : (o.ox || 0));
  const dx = Math.round(x - fw / 2 + ox), dy = Math.round(footY - fh);
  // rim light from nearest light
  if (look.lights && !o.norim) {
    let best = null, bd = 1e9;
    for (const L of look.lights) { const d = Math.abs(L.x - x) + Math.abs((L.y || 150) - footY) * 0.4; if (d < bd) { bd = d; best = L; } }
    if (best && bd < (best.r || 80) * 1.3) {
      const a = Math.max(0, 1 - bd / ((best.r || 80) * 1.3)) * 0.9 * (look.rim || 1);
      const dir = Math.sign(best.x - x) || 1;
      tg.clearRect(0, 0, tmp.width, tmp.height);
      tg.globalCompositeOperation = 'source-over';
      tg.drawImage(im, fi * fw, 0, fw, fh, 0, 0, fw, fh);
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = best.rim || best.c.replace('A','1'); tg.fillRect(0, 0, fw, fh);
      tg.globalCompositeOperation = 'source-over';
      g.save(); g.globalAlpha = a;
      if (o.flip) { g.translate(dx + fw + dir, dy); g.scale(-1, 1); g.drawImage(tmp, 0, 0, fw, fh, 0, 0, fw, fh); }
      else g.drawImage(tmp, 0, 0, fw, fh, dx + dir, dy, fw, fh);
      g.restore();
    }
  }
  g.save(); if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.flip) { g.translate(dx + fw, dy); g.scale(-1, 1); g.drawImage(im, fi * fw, 0, fw, fh, 0, 0, fw, fh); }
  else g.drawImage(im, fi * fw, 0, fw, fh, dx, dy, fw, fh);
  g.restore();
}

// scripted fighter: idle with periodic attack
function fighter(a, t) {
  const mi = MAN[a.idle], ma = MAN[a.att];
  const cyc = a.period, tt = ((t + a.phase) % cyc + cyc) % cyc;
  const attDur = ma.n / a.attFps;
  const x = a.x - cam * 1.0;
  if (tt > cyc - attDur) { drawActor(a.att, Math.min(ma.n - 1, Math.floor((tt - (cyc - attDur)) * a.attFps)), x + (a.lunge || 0), a.y, a); }
  else drawActor(a.idle, Math.floor(tt * a.fps) % mi.n, x, a.y, a);
}

// zombie lifecycle: rise -> walk -> die -> wait
function zombie(a, t) {
  const rise = MAN.zomb_rise, die = MAN.zomb_die;
  const riseT = rise.n / 6, walkT = (a.x0 - a.x1) / a.v, dieT = die.n / 7, wait = a.wait || 1.2;
  const cyc = riseT + walkT + dieT + wait;
  const tt = ((t + a.phase) % cyc + cyc) % cyc;
  const fl = { flip: true, ox: a.ox == null ? 2 : a.ox };
  const y = a.y;
  let x, k, fi;
  if (tt < riseT) { k = 'zomb_rise'; fi = Math.min(rise.n - 1, Math.floor(tt * 6)); x = a.x0; }
  else if (tt < riseT + walkT) { const u = tt - riseT; x = a.x0 - u * a.v; k = a.k || 'zomb_walk'; fi = Math.floor(u * (a.fps || 8)) % MAN[k].n; }
  else if (tt < riseT + walkT + dieT) { const u = tt - riseT - walkT; x = a.x1; k = 'zomb_die'; fi = Math.min(die.n - 1, Math.floor(u * 7)); }
  else return;
  const xs = x - cam;
  if (a.tint) { g.save(); }
  drawActor(k, fi, xs, y, Object.assign({}, fl, { alpha: a.alpha }));
  if (a.tint) g.restore();
}

function ghost(a, t) {
  const x = a.x + Math.sin(t * 0.5 + a.phase) * 14 - cam * a.par;
  const y = a.y + Math.sin(t * 0.9 + a.phase * 2) * 4;
  drawActor('ghost', Math.floor(t * 6) % MAN.ghost.n, x, y, { alpha: a.alpha || 0.65, flip: Math.cos(t * 0.5 + a.phase) > 0, norim: true });
}

// ---------- flames ----------
function flame(x, y, s) {
  // small animated pixel flame, 5 wide x ~9 tall, anchored at base (x,y)
  const f1 = Math.sin(T * 14 + x * 3) * 0.5 + 0.5, f2 = Math.sin(T * 9 + x) * 0.5 + 0.5;
  const h = Math.round(5 + f1 * 3 * (s || 1));
  x = Math.round(x - cam); y = Math.round(y);
  g.fillStyle = '#b8330f'; g.fillRect(x - 2, y - h + 3, 5, h - 3);
  g.fillStyle = '#ff7a1a'; g.fillRect(x - 1, y - h + 1, 3, h - 1);
  g.fillStyle = '#ffc94a'; g.fillRect(x - 1 + (f2 > .5 ? 0 : 0), y - h + 3, 2, Math.max(2, h - 4));
  g.fillStyle = '#fff1a8'; g.fillRect(x, y - 3, 1, 3);
  if (f1 > .55) { g.fillStyle = '#ff7a1a'; g.fillRect(x + (f2 > .5 ? 1 : -1), y - h, 1, 2); }
}

// ---------- embers ----------
function spawnEmbers(dt) {
  for (const E of look.emitters || []) {
    E._a = (E._a || 0) + dt * E.rate;
    while (E._a > 1) {
      E._a -= 1;
      parts.push({ x: E.x + (Math.random() - .5) * (E.w || 8), y: E.y, vx: (Math.random() - .3) * 5 + (E.wind || 0), vy: -(8 + Math.random() * 16), life: 0, max: 2 + Math.random() * 3, c: E.c || '#ffb040', s: Math.random() < .25 ? 2 : 1, ph: Math.random() * 6 });
    }
  }
  for (const p of parts) { p.life += dt; p.x += (p.vx + Math.sin(p.life * 2 + p.ph) * 4) * dt; p.y += p.vy * dt; p.vy *= 0.995; }
  parts = parts.filter(p => p.life < p.max);
}

// ---------- lighting overlay ----------
function lighting() {
  f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over';
  f.clearRect(0, 0, 1600, 900);
  const D = look.dark;
  f.fillStyle = D.c; f.globalAlpha = D.a; f.fillRect(0, 0, 1600, 900); f.globalAlpha = 1;
  // holes
  const lights = look.lights.map(L => {
    const fl = 1 + Math.sin(T * 11 + L.x) * 0.05 * (L.flick || 1) + Math.sin(T * 23 + L.x * 2) * 0.04 * (L.flick || 1);
    return { sx: (L.x - cam * (L.par == null ? 1 : L.par)) * SC, sy: L.y * SC, r: L.r * SC * fl, L, fl };
  });
  f.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const gr = f.createRadialGradient(l.sx, l.sy, 0, l.sx, l.sy, l.r);
    gr.addColorStop(0, 'rgba(0,0,0,' + (l.L.hole == null ? 0.9 : l.L.hole) + ')'); gr.addColorStop(0.5, 'rgba(0,0,0,' + ((l.L.hole == null ? 0.9 : l.L.hole) * 0.4) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    f.fillStyle = gr; f.fillRect(l.sx - l.r, l.sy - l.r, l.r * 2, l.r * 2);
  }
  // additive color
  f.globalCompositeOperation = 'lighter';
  for (const l of lights) {
    const gr = f.createRadialGradient(l.sx, l.sy, 0, l.sx, l.sy, l.r * (l.L.glowR || 0.85));
    gr.addColorStop(0, l.L.c.replace('A', (l.L.a || 0.3) * l.fl)); gr.addColorStop(1, l.L.c.replace('A', '0'));
    f.fillStyle = gr; f.fillRect(l.sx - l.r, l.sy - l.r, l.r * 2, l.r * 2);
  }
  f.globalCompositeOperation = 'source-over';
  // fog bands
  (look.fog || []).forEach((F, i) => {
    const w = 1024, off = ((T * F.v + cam * F.par * SC) % w + w) % w;
    f.save(); f.globalAlpha = F.a; f.globalCompositeOperation = 'source-over';
    // tinted fog: draw white texture into temp then colorize
    if (!F._c) { F._c = document.createElement('canvas'); F._c.width = 1024; F._c.height = 256; const x = F._c.getContext('2d'); x.drawImage(fogTex, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = F.c; x.fillRect(0, 0, 1024, 256); }
    for (let x = -off; x < 1600; x += w) f.drawImage(F._c, x, F.y * SC - 128 * F.sy, w, 256 * F.sy);
    f.restore();
  });
  // embers
  f.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    const k = 1 - p.life / p.max, fl = 0.6 + 0.4 * Math.sin(p.life * 20 + p.ph);
    f.globalAlpha = Math.max(0, k * fl);
    f.fillStyle = p.c;
    const s = p.s * SC;
    f.fillRect(Math.round((p.x - cam) * 1) * SC, Math.round(p.y) * SC, s, s);
    f.globalAlpha = Math.max(0, k * fl * .25); f.fillRect(Math.round(p.x - cam) * SC - s, Math.round(p.y) * SC - s, s * 3, s * 3);
  }
  f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';
  // vignette
  const v = f.createRadialGradient(800, 450, 380, 800, 450, 1000);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,' + (look.vig == null ? 0.55 : look.vig) + ')');
  f.fillStyle = v; f.fillRect(0, 0, 1600, 900);
}

// ---------- frame ----------
function render() {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = look.bg || '#000'; g.fillRect(0, 0, W, H);
  look.draw(T);
  if (look.grade) { g.globalCompositeOperation = 'multiply'; g.fillStyle = look.grade; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  lighting();
}

let last = 0, running = true, fixedT = null;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
  if (running && fixedT == null) { T += dt; }
  cam = Math.sin(T * 0.22) * 9;
  spawnEmbers(running ? dt : 0);
  render();
  requestAnimationFrame(loop);
}

function setLook(i) {
  lookIdx = i; look = LOOKS[i]; parts = [];
  look.fog && look.fog.forEach(F => F._c = null);
  document.querySelectorAll('#bar button').forEach((b, k) => b.classList.toggle('on', k === i));
  document.getElementById('cap').textContent = look.caption;
  if (look.init) look.init();
}
// deterministic still for export: simulate embers for a few seconds
function still(i, t) {
  setLook(i); T = t; cam = Math.sin(T * 0.22) * 9;
  parts = []; for (let s = 0; s < 240; s++) spawnEmbers(1 / 60);
  // hand-run: ember sim already advanced; render
  cam = (look.stillCam != null) ? look.stillCam : cam; const c0 = cam;
  fixedT = t; render(); return c0;
}
async function exportLook(i, name) {
  running = false; fixedT = 1; still(i, LOOKS[i].stillT || 9);
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const x = c.getContext('2d');
  x.imageSmoothingEnabled = false; x.drawImage(px, 0, 0, 1600, 900); x.drawImage(fx, 0, 0);
  const url = c.toDataURL('image/jpeg', 0.93);
  const r = await fetch('http://127.0.0.1:8199/' + name, { method: 'POST', body: url });
  return r.status;
}
window.exportLook = exportLook; window.stillLook = (i, t) => { running = false; fixedT = 1; still(i, t == null ? LOOKS[i].stillT || 9 : t); };

loadAll(() => {
  fogTex = mkFog();
  const bar = document.getElementById('bar');
  LOOKS.forEach((L, i) => { const b = document.createElement('button'); b.textContent = L.name; b.onclick = () => { running = true; fixedT = null; setLook(i); }; bar.appendChild(b); });
  setLook(0); T = 3; requestAnimationFrame(loop);
});

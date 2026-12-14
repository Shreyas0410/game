// Scenery geometry is shared; each style has its own palette, painter and shader.
const VH = 540, HORIZON = 408, LAYERS = { far: [1500, .12], mid: [2000, .42], near: [2480, 1], fg: [2950, 1.25] };
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function buildScene() {
  const R = rng(77), rr = (a, b) => a + R() * (b - a), out = { far: [], mid: [], near: [], fg: [] };
  const add = (l, m, p, b, det) => out[l].push({ m, p, b, det });
  const ridge = (l, m, w, y, amp, step) => { const pts = [[0, VH]]; for (let x = 0; x <= w; x += step) pts.push([x, y + Math.sin(x * .006 + y) * amp + rr(-amp, amp) * .5]); pts.push([w, VH]); add(l, m, poly(pts), [0, y - amp * 1.5, w, VH - y + amp], 'scree'); };
  const tree = (l, m, x, y, h, lean = 0) => {
    const limb = (x, y, a, len, w, d) => {
      const nx = x + Math.sin(a) * len, ny = y - Math.cos(a) * len; add(l, m, cap(P(x, y), P(nx, ny), w, w * .62), [x - 12, y - len, 24, len], 'bark');
      if (d) for (let i = 0, n = d > 2 ? 3 : 2; i < n; i++) limb(nx, ny, a + rr(-.95, .95), len * rr(.55, .8), w * .58, d - 1);
    };
    limb(x, y, lean, h * .36, h * .045, 4);
  };
  const house = (l, m, x, y, w, h, lean) => {
    const k = lean * h; add(l, m, poly([[x, y], [x + k, y - h], [x + w + k, y - h], [x + w, y]]), [x, y - h, w, h], 'plank');
    add(l, 'roof', poly([[x + k - 9, y - h + 4], [x + w * .45 + k, y - h - w * .55], [x + w * .62 + k, y - h - w * .42], [x + w + k + 9, y - h + 6]]), [x - 9, y - h - w * .55, w + 18, w * .6], 'tile');
    for (let i = 0; i < 2; i++) add(l, 'hole', poly([[x + w * (.2 + i * .42) + k * .6, y - h * .45], [x + w * (.2 + i * .42) + k * .7, y - h * .72], [x + w * (.36 + i * .42) + k * .7, y - h * .7], [x + w * (.36 + i * .42) + k * .6, y - h * .44]]), [x, y - h, w, h]);
  };
  // far: moon, hills, the drowned town
  add('far', 'moon', circle(P(930, 120), 44), [886, 76, 88, 88], 'moon');
  ridge('far', 'hill1', 1500, 318, 34, 46);
  for (let i = 0; i < 26; i++) { const x = 330 + i * 34 + rr(-12, 12), h = rr(22, 60), w = rr(16, 30); add('far', 'town', poly([[x, 372], [x, 372 - h], [x + w / 2, 372 - h - rr(8, 34)], [x + w, 372 - h], [x + w, 372]]), [x, 300, w, 72]); }
  add('far', 'town', poly([[738, 372], [740, 236], [749, 178], [756, 206], [762, 236], [766, 372]]), [738, 178, 28, 190]);
  ridge('far', 'hill2', 1500, 372, 16, 40);
  // mid: ruined chapel, houses, gallows tree
  ridge('mid', 'bank', 2000, 396, 9, 50);
  const arch = (x, h, w) => { const p = new Path2D(); p.moveTo(x, 402); p.lineTo(x, 402 - h); p.lineTo(x + w * .3, 402 - h - 16); p.lineTo(x + w * .55, 402 - h - 4); p.lineTo(x + w, 402 - h + 10); p.lineTo(x + w, 402); p.lineTo(x + w * .74, 402); p.lineTo(x + w * .74, 402 - h * .42); p.quadraticCurveTo(x + w * .5, 402 - h * .86, x + w * .26, 402 - h * .42); p.lineTo(x + w * .26, 402); p.closePath(); add('mid', 'ruin', p, [x, 402 - h - 16, w, h + 16], 'brick'); };
  arch(560, 150, 92); arch(648, 188, 104); arch(748, 120, 84);
  add('mid', 'ruin', poly([[842, 402], [846, 176], [862, 128], [872, 92], [884, 130], [900, 180], [904, 402]]), [842, 92, 62, 310], 'brick'); add('mid', 'hole', poly([[864, 206], [864, 178], [874, 164], [884, 178], [884, 206]]), [864, 164, 20, 42]);
  for (const [x, w, h, l] of [[250, 84, 84, .05], [1010, 92, 92, -.06], [1130, 74, 116, .07], [1226, 96, 78, -.04], [1520, 88, 100, .08], [1640, 110, 76, -.05]]) house('mid', 'house', x, 404, w, h, l);
  tree('mid', 'treeM', 460, 404, 260, -.1); tree('mid', 'treeM', 1420, 404, 300, .12); tree('mid', 'treeM', 1830, 404, 270, -.08);
  // near: keep, ground, graves
  add('near', 'ground', (() => { const p = [[0, VH]]; for (let x = 0; x <= 2480; x += 40) p.push([x, HORIZON + rr(-3, 3)]); p.push([2480, VH]); return poly(p); })(), [0, HORIZON - 4, 2480, 140], 'ground');
  add('near', 'road', (() => { const p = []; for (let x = 0; x <= 2480; x += 60) p.push([x, 424 + rr(-3, 3)]); for (let x = 2480; x >= 0; x -= 60) p.push([x, 484 + rr(-4, 4)]); return poly(p); })(), [0, 420, 2480, 68], 'road');
  for (let i = 0; i < 34; i++) {
    const x = rr(330, 2440), h = rr(22, 46), t = rr(-.14, .14), y = HORIZON + rr(2, 8), w = rr(16, 26), k = t * h, p = new Path2D();
    if (R() < .3) { add('near', 'wood', poly([[x - 2, y], [x - 2 + k, y - h * 1.3], [x + 3 + k, y - h * 1.3], [x + 3, y]]), [x, y - h, 6, h], 'plank'); add('near', 'wood', poly([[x - 12 + k, y - h * .9], [x + 13 + k, y - h], [x + 13 + k, y - h + 5], [x - 12 + k, y - h * .9 + 5]]), [x - 12, y - h, 25, 6]); continue; }
    p.moveTo(x, y); p.lineTo(x + k, y - h * .7); p.quadraticCurveTo(x + w / 2 + k * 1.3, y - h * 1.25, x + w + k, y - h * .7); p.lineTo(x + w, y); p.closePath(); add('near', 'grave', p, [x, y - h, w, h], 'stone');
  }
  tree('near', 'tree', 1170, 412, 330, .1); tree('near', 'tree', 1990, 412, 360, -.14);
  // the keep and its lamp
  const tw = [[96, 420], [104, 150], [92, 138], [92, 124], [208, 124], [208, 138], [196, 150], [204, 420]];
  add('near', 'keep', poly(tw), [92, 124, 116, 296], 'brick');
  add('near', 'keep', poly([[0, 420], [0, 236], [18, 236], [18, 222], [40, 222], [40, 236], [62, 236], [62, 222], [84, 222], [84, 236], [196, 236], [196, 222], [218, 222], [218, 236], [240, 236], [246, 420]]), [0, 222, 246, 198], 'brick');
  const g = new Path2D(); g.moveTo(170, 424); g.lineTo(170, 340); g.quadraticCurveTo(203, 296, 236, 340); g.lineTo(238, 424); g.closePath(); add('near', 'gate', g, [170, 310, 68, 114], 'plank');
  for (const y of [350, 384]) add('near', 'iron', poly([[170, y], [237, y], [237, y + 5], [170, y + 5]]), [170, y, 67, 5]);
  add('near', 'iron', poly([[112, 124], [112, 64], [118, 64], [118, 124]]), [112, 64, 6, 60]); add('near', 'iron', poly([[182, 124], [182, 64], [188, 64], [188, 124]]), [182, 64, 6, 60]);
  add('near', 'iron', poly([[102, 66], [150, 22], [198, 66]]), [102, 22, 96, 44], 'tile'); add('near', 'iron', poly([[148, 24], [150, 2], [152, 24]]), [148, 2, 4, 22]);
  add('near', 'iron', soft([[128, 124], [132, 108], [168, 108], [172, 124]]), [128, 108, 44, 16]);
  for (const x of [900, 1420]) { // braziers
    add('near', 'iron', poly([[x - 17, 424], [x - 3, 366], [x + 3, 366], [x + 17, 424], [x + 12, 424], [x, 380], [x - 12, 424]]), [x - 17, 366, 34, 58]);
    add('near', 'iron', soft([[x - 25, 350], [x + 25, 350], [x + 17, 372], [x - 17, 372]]), [x - 25, 350, 50, 22]);
  }
  for (let i = 0; i < 240; i++) { const x = rr(250, 2470), y = R() < .6 ? rr(408, 424) : rr(486, 500), h = rr(5, 15); add('near', 'grass', poly([[x, y], [x + rr(-5, 5), y - h], [x + 2, y - 2], [x + rr(2, 9), y - h * .8], [x + 5, y]]), [x, y - h, 6, h]); }
  // foreground
  for (let x = -10; x < 2950; x += rr(7, 17)) { const h = rr(12, 44), y = VH + 4; add('fg', 'fg', poly([[x, y], [x + rr(-12, 12), y - h], [x + 5, y]]), [x, y - h, 6, h]); }
  for (let i = 0; i < 8; i++) { const x = 320 + i * 340 + rr(-80, 80), k = rr(-12, 12); add('fg', 'fg', poly([[x, 548], [x + k, 476], [x + 6 + k, 466], [x + 12 + k, 478], [x + 13, 548]]), [x, 466, 14, 80]); }
  return out;
}

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const shade = (h, k) => { const c = hex(h); return `rgb(${c.map(v => Math.round(k < 1 ? v * k : v + (255 - v) * (k - 1))).join()})`; };
const pal = (names, values) => Object.fromEntries(names.split(' ').map((n, i) => [n, values.split(' ')[i]]));
const ACTOR = 'cloak coat trouser dark belt leather glove skin hair eye scarf cord wood iron steel brass bronze bronzeD wax waxR rag ragR veil drip crack glow tabard shield emblem string';
const PLACE = 'sky0 sky1 moon hill1 hill2 town bank ruin house roof hole treeM ground road grave wood iron tree keep gate grass fg';
const mkPal = (a, p) => ({ ...pal(PLACE, p), ...pal(ACTOR, a) });

const STYLES = {
  pixel: {
    name: 'Pixel', note: 'Detailed pixel art: a 180-line screen, 28 colours, dithered light', scale: 1 / 3, nearest: true, hud: '#ffb454',
    flame: ['#fff1b8', '#ffb03a', '#d6452b'], cold: '#9fe8e0', ember: '#ffb03a', spark: '#fff1b8',
    pal: mkPal('#3a2c4e #57406a #2f2a44 #1b1830 #7a4a35 #7a4a35 #4a3350 #e0a884 #5a2c34 #1b1830 #c8323c #e8c070 #8a5a3a #4c4e6c #b4c4d4 #d09a44 #8a6a3c #5a4434 #d8d4b4 #ffd890 #5f6a78 #a0623c #8c98a4 #f4f0d4 #ffcc50 #fff1b8 #7c3440 #7c8498 #ffd070 #d8d4b4',
      '#141028 #4a3c6c #e8dcc0 #3a3260 #2e2850 #2a2448 #2c2844 #3c3858 #34304e #2a2440 #120e20 #221c34 #2e2c3c #403a48 #4c4c64 #4a3838 #34344c #1e1a2e #50506c #4c3434 #3a4440 #0c0a16'),
  },
  painted: {
    name: 'Painted', note: 'Hand-painted cinematic 2.5D: soft light, fog, long shadows', scale: 1, hud: '#f2c27a',
    flame: ['#fff6d8', '#ffb45a', '#c8501e'], cold: '#a8d8e0', ember: '#ffc070', spark: '#ffe8b8',
    pal: mkPal('#39454a #4a4640 #33352f #1f1f1f #5a3f2a #5c442e #3c3026 #c99a78 #4a2c20 #1a1410 #94302a #d0aa66 #6a4c32 #3c4146 #a9b4b6 #b08a48 #7e6a42 #574628 #cfc5a8 #f0cf8e #565d5a #8a6238 #8e9692 #efe8d0 #ffd27a #fff2c8 #6a3a32 #6e7676 #e8bc6a #cfc5a8',
      '#0c151b #4b6068 #dfe4d4 #3c5058 #2c3e45 #273740 #26343a #3a484c #35403f #2b3233 #0c1114 #1e282c #333a36 #4a4a41 #565f5e #4e4034 #2c3236 #1a1f20 #5c625e #4a3626 #434c3a #070a0b'),
  },
  paper: {
    name: 'Paper', note: 'Cut-paper shadow theatre: jointed puppets, stacked card, one bulb', scale: 1.15, hud: '#ffd9a0',
    flame: ['#fff4cc', '#ffc04a', '#f0702a'], cold: '#f4ead8', ember: '#ffc04a', spark: '#fff4cc',
    pal: mkPal('#1c1220 #2a1a2a #1c1220 #140c16 #5a2c30 #3a2230 #140c16 #f0d2b0 #5a2430 #140c16 #d8342c #f2c25a #3a2230 #241826 #d9c8b4 #e09a3a #9a5c34 #6a3a2c #f4ead8 #ffd27a #b8a4a0 #e8963a #dcccc0 #fffaf0 #ff8a2a #ffe6a0 #8a2c34 #4a2c3c #ffd27a #f4ead8',
  '#3c1a36 #d8784e #ffe9bc #a24c48 #7c3644 #8c4046 #5e2840 #54243c #4c2038 #40192f #e08a50 #3a1730 #341629 #452034 #2c1222 #2c1222 #1c0c18 #240e1e #2a1224 #3c1a26 #2c1222 #0e060c'),
  },
  engraving: {
    name: 'Engraving', note: 'Living woodcut: ink, parchment, vermilion and gold leaf', scale: 1.3, hud: '#e9b84a',
    flame: ['#fff6cf', '#f4c04a', '#d8902a'], cold: '#fff8e4', ember: '#f4c04a', spark: '#fff0b8',
    pal: mkPal('#3a3a3a #5c5c5c #444444 #262626 #777777 #707070 #333333 #e4e4e4 #555555 #000000 #d02818 #d02818 #8a8a8a #4a4a4a #f4f4f4 #bcbcbc #8c8c8c #5c5c5c #f6f6f6 #ffffff #a2a2a2 #c8c8c8 #c8c8c8 #ffffff #f0b030 #fff0b0 #909090 #b4b4b4 #d02818 #e0e0e0',
      '#2c2c2c #9c9c9c #ffffff #6e6e6e #545454 #606060 #505050 #868686 #767676 #4c4c4c #080808 #343434 #8c8c8c #bcbcbc #b4b4b4 #7c7c7c #3c3c3c #222222 #a8a8a8 #5c5c5c #444444 #000000'),
  },
};
const PIXEL_PAL = '#0c0a16 #141028 #1b1830 #221c34 #2e2850 #3a3260 #4a3c6c #57406a #7c5a84 #34344c #50506c #7c8498 #b4c4d4 #2e2c3c #4a3838 #6a4438 #8a5a3a #b87840 #d09a44 #ffb03a #ffd070 #fff1b8 #d6452b #8c2c3c #c8323c #e0a884 #d8d4b4 #9fe8e0'.split(' ').flatMap(h => hex(h).map(v => v / 255));

// ---- bake one parallax layer for a style
function detail(c, s, style, R) {
  const [x, y, w, h] = s.b, rr = (a, b) => a + R() * (b - a), base = style.pal[s.m], dark = shade(base, style.key === 'engraving' ? .3 : .62), lite = shade(base, 1.16);
  const line = (a, b, d, e, col, lw, al) => { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
  const px = style.key === 'pixel', lw = px ? 3 : style.key === 'engraving' ? 1.5 : 1.3, A = style.key === 'paper' ? 0 : style.key === 'painted' ? .5 : .75;
  if (!A) return;
  if (s.det === 'brick') for (let r = 0, yy = y; yy < y + h; yy += 13, r++) { line(x, yy, x + w, yy + rr(-1, 1), dark, lw, A * rr(.4, 1)); for (let xx = x + (r % 2) * 12 + rr(-3, 3); xx < x + w; xx += rr(20, 28)) { line(xx, yy, xx, yy + 13, dark, lw, A * .8); if (R() < .3) line(xx + 3, yy + 3, xx + rr(9, 16), yy + 3, lite, lw * 1.6, A * .5); } }
  if (s.det === 'plank') for (let xx = x - 10; xx < x + w + 10; xx += 9) line(xx, y, xx + rr(-2, 2), y + h, dark, lw, A * .8);
  if (s.det === 'tile') for (let yy = y; yy < y + h; yy += 8) line(x, yy, x + w, yy + 2, dark, lw, A * .7);
  if (s.det === 'bark') line(x + w / 2 + 2, y, x + w / 2, y + h, lite, lw, A * .35);
  if (s.det === 'stone') { for (let i = 0; i < 3; i++) line(x + 5, y + h * .35 + i * 6, x + w - 5 - rr(0, 5), y + h * .35 + i * 6, dark, lw, A); line(x + w * .2, y + h * .5, x + w * .9, y + h * .42, shade(base, .4), lw * 1.5, A); } // names struck off
  if (s.det === 'road') for (let i = 0; i < 520; i++) { const a = x + R() * w, b = y + 6 + R() * (h - 12), l = rr(6, 34); line(a, b, a + l, b + rr(-1, 1), R() < .6 ? dark : lite, lw, A * rr(.25, .7)); }
  if (s.det === 'ground') for (let i = 0; i < 900; i++) { const a = x + R() * w, b = y + 4 + R() ** 1.3 * h, l = rr(5, 26); line(a, b, a + l, b + rr(-2, 1), R() < .7 ? dark : lite, lw, A * rr(.2, .6)); }
  if (s.det === 'scree' && !px) for (let i = 0; i < 260; i++) { const a = x + R() * w, b = y + R() * Math.min(h, 90), l = rr(10, 50); line(a, b, a + l, b + l * rr(-.3, .4), R() < .6 ? dark : lite, lw, A * .28); }
  if (s.det === 'moon') for (const [a, b, r] of [[-12, -8, 9], [14, 10, 12], [4, -22, 6], [-18, 16, 6]]) { c.globalAlpha = A * .3; c.fillStyle = dark; c.beginPath(); c.arc(x + 44 + a, y + 44 + b, r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}
function bakeLayer(name, shapes, style) {
  const [w] = LAYERS[name], S = style.scale, cv = document.createElement('canvas'), c = cv.getContext('2d'), R = rng(name.length * 91 + 5), p = style.pal;
  cv.width = Math.round(w * S); cv.height = Math.round(VH * S); c.scale(S, S); c.lineJoin = 'round';
  if (name === 'far') {
    const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, p.sky0); g.addColorStop(1, p.sky1); c.fillStyle = g; c.fillRect(0, 0, w, VH);
    if (style.key === 'painted') for (let i = 0; i < 420; i++) { const y = R() * 380, x = R() * w; c.globalAlpha = .05 + R() * .07; c.fillStyle = R() < .5 ? shade(p.sky1, 1.12) : p.sky0; c.beginPath(); c.ellipse(x, y, 40 + R() * 120, 5 + R() * 18, -.12 + R() * .2, 0, 7); c.fill(); }
    if (style.key === 'pixel') for (let i = 0; i < 110; i++) { c.globalAlpha = .25 + R() * .6; c.fillStyle = '#d8d4b4'; c.fillRect(Math.floor(R() * w / 3) * 3, Math.floor(R() * 90) * 3, 3, 3); }
    if (style.key === 'paper') for (const [r, a] of [[260, .16], [180, .2], [110, .3]]) { c.globalAlpha = a; c.fillStyle = p.moon; c.beginPath(); c.arc(930, 120, r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    if (style.key !== 'paper') { const m = c.createRadialGradient(930, 120, 30, 930, 120, 230); m.addColorStop(0, shade(p.moon, .8)); m.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = .3; c.fillStyle = m; c.fillRect(600, 0, 660, 400); c.globalAlpha = 1; }
  }
  for (const s of shapes) {
    const base = p[s.m], [x, y, bw, bh] = s.b;
    c.save();
    if (style.key === 'paper') { c.shadowColor = 'rgba(16,4,12,.5)'; c.shadowBlur = name === 'fg' ? 0 : 7; c.shadowOffsetX = 3; c.shadowOffsetY = 4; c.fillStyle = base; c.fill(s.p); c.shadowColor = 'transparent'; if (name !== 'fg' && bw > 10) { c.clip(s.p); c.lineWidth = 2.4; c.strokeStyle = shade(base, 1.2); c.globalAlpha = .55; c.stroke(s.p); } c.restore(); continue; }
    if (style.key === 'painted' && bw > 8) { const g = c.createLinearGradient(x, y, x + bw * .25, y + bh); g.addColorStop(0, shade(base, 1.14)); g.addColorStop(.5, base); g.addColorStop(1, shade(base, .62)); c.fillStyle = g; } else c.fillStyle = base;
    c.fill(s.p);
    if (s.det || bw > 14) {
      c.save(); c.clip(s.p);
      if (style.key === 'painted') for (let i = 0, n = Math.min(260, bw * bh / 130); i < n; i++) { const a = x + R() * bw, b = y + R() * bh, l = 6 + R() * 22; c.globalAlpha = .05 + R() * .13; c.strokeStyle = shade(base, R() < .5 ? .6 : 1.2); c.lineWidth = 2 + R() * 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(a, b); c.lineTo(a + l * .5, b + l * (R() - .3)); c.stroke(); }
      if (style.key === 'pixel' && bw > 10) { c.globalAlpha = .55; c.fillStyle = shade(base, .7); c.translate(bw * .55, 0); c.fill(s.p); c.translate(-bw * .55, 0); }
      c.globalAlpha = 1; detail(c, s, style, R); c.restore();
    }
    if (style.key === 'engraving' && name !== 'fg') { c.strokeStyle = '#000'; c.lineWidth = name === 'far' ? 1.2 : 2; c.stroke(s.p); }
    c.restore();
  }
  return cv;
}

// ---- paint one character
const gradCache = new WeakMap();
function paintActor(c, u, parts, J, style) {
  const p = style.pal, key = style.key, hot = u.flash > 0, big = u.kind === 'bell' ? 2 : 1;
  if (!gradCache.has(c)) gradCache.set(c, {}); const gc = gradCache.get(c);
  for (const [m, path] of parts) {
    const base = hot && m !== 'crack' ? '#ffffff' : p[m];
    if (key === 'painted') {
      const id = m + big + hot + key; if (!gc[id]) { const g = c.createLinearGradient(16 * big, -125 * big, -14 * big, 0); g.addColorStop(0, shade(base, 1.28)); g.addColorStop(.45, base); g.addColorStop(1, shade(base, .5)); gc[id] = g; }
      c.fillStyle = gc[id]; c.fill(path); c.strokeStyle = 'rgba(8,8,10,.5)'; c.lineWidth = 1.1; c.stroke(path);
      c.save(); c.clip(path); c.translate(-2.2, 1.6); c.strokeStyle = shade(base, 1.45); c.globalAlpha *= .4; c.lineWidth = 2; c.stroke(path); c.restore();
    } else if (key === 'pixel') {
      c.fillStyle = shade(base, .6); c.fill(path); c.save(); c.clip(path); c.translate(3.2 * big, -2.6 * big); c.fillStyle = base; c.fill(path); c.restore();
    } else if (key === 'paper') {
      c.fillStyle = base; c.fill(path); c.strokeStyle = hot ? '#fff' : shade(base, 1.22); c.lineWidth = 1; c.stroke(path);
    } else { c.fillStyle = base; c.fill(path); if (m !== 'crack' && m !== 'string') { c.strokeStyle = '#000'; c.lineWidth = 1.9 * (big > 1 ? 1.4 : 1); c.stroke(path); } }
  }
  if (key === 'paper') for (const j of ['sF', 'eF', 'kF', 'kB', 'rF']) { c.fillStyle = p.brass; c.beginPath(); c.arc(J[j].x, J[j].y, 1.7 * big, 0, 7); c.fill(); }
}

// ---- shaders
const VERT = `#version 300 es
in vec2 a; uniform vec2 uView; out vec2 vP; void main(){ vP=vec2(a.x*.5+.5,.5-a.y*.5)*uView; gl_Position=vec4(a,0.,1.); }`;
const COMMON = `#version 300 es
precision highp float;
uniform sampler2D uFar,uMid,uNear,uFg,uAct,uEmi; uniform vec2 uView,uShake; uniform float uCam,uT,uFlash,uHush; uniform vec4 uL[14]; uniform vec3 uLC[14]; uniform int uN; uniform vec3 uPal[28];
in vec2 vP; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.5+n(p*2.1+7.)*.3+n(p*4.3+3.)*.2; }
vec4 lay(sampler2D s,float par,float w,vec2 p){ return texture(s,vec2((p.x+uCam*par)/w,p.y/540.)); }
vec4 far(vec2 p){ return lay(uFar,.12,1500.,p); } vec4 mid(vec2 p){ return lay(uMid,.42,2000.,p); }
vec4 near(vec2 p){ return lay(uNear,1.,2480.,p); } vec4 fgl(vec2 p){ return lay(uFg,1.25,2950.,p); }
vec4 act(vec2 p){ return texture(uAct,p/uView); } vec3 emi(vec2 p){ return texture(uEmi,p/uView).rgb; }
vec3 light(vec2 p,out vec2 dir){ vec3 c=vec3(0); dir=vec2(0); for(int i=0;i<uN;i++){ vec2 d=(uL[i].xy-p)*vec2(1.,.5); float q=length(d)/uL[i].z; float f=(smoothstep(1.,.55,q)*.6+pow(max(0.,1.-q),2.)*.7)*uL[i].w; c+=uLC[i]*f; dir+=normalize(uL[i].xy-p+.01)*f; } dir=length(dir)>.001?normalize(dir):vec2(.5,-.8); return c/(1.+.28*max(c.r,c.g)); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 over(vec3 b,vec4 a,vec3 l){ return b*(1.-a.a)+a.rgb*l; }
`;
const SHADERS = {
  painted: `void main(){ vec2 p=vP+uShake; vec2 w=p+(vec2(n(p*.11+uCam*.11),n(p*.11+40.))-.5)*2.6;
    vec2 dir; vec3 li=light(p,dir); float L=lum(li); vec3 amb=vec3(.40,.50,.56)*(1.-uHush*.45);
    vec3 c=far(w).rgb*(.95-uHush*.4); float f1=fbm(vec2(p.x*.004+uT*.02+uCam*.001,p.y*.011)); c=mix(c,vec3(.30,.39,.42),smoothstep(180.,400.,p.y)*f1*.75);
    vec4 m=mid(w); c=over(c,m,amb*1.15+li*.28); float f2=fbm(vec2(p.x*.005-uT*.03+uCam*.002,p.y*.014+3.)); c=mix(c,vec3(.25,.33,.35)+li*.16,smoothstep(250.,420.,p.y)*f2*.72);
    vec4 ne=near(w); float ng=.75+.5*n(vec2((p.x+uCam)*.09,p.y*.3)); c=over(c,ne,amb*.78+li*1.25*ng);
    vec4 a=act(p); vec2 sh=dir*vec2(1.,.4);
    float e=1.-act(p+dir*3.2).a, mr=1.-act(p+vec2(2.4,-2.6)).a;
    vec3 al=(amb*1.0+li*.62)*(.82+.36*n((p+vec2(uCam,0.))*vec2(.16,.34))); c=c*(1.-a.a)+a.rgb*al; c+=a.a*(e*li*.6+mr*vec3(.22,.32,.38)*.8);
    vec2 lp=uL[0].xy; float occ=0.; for(int i=1;i<11;i++){ vec2 q=mix(p,lp,float(i)/11.*.5); occ+=act(q).a; } float ray=smoothstep(760.,60.,length((p-lp)*vec2(1.,.8)))*(1.-occ*.085);
    c+=vec3(1.,.72,.38)*ray*.17*(.6+.8*f2)*uL[0].w;
    c+=emi(p)*1.1; float f3=fbm(vec2(p.x*.006+uT*.05+uCam*.006,p.y*.02)); c=mix(c,vec3(.22,.28,.30)+li*.3,smoothstep(400.,540.,p.y)*f3*.5);
    c=mix(c,vec3(.015,.022,.026),fgl(p).a*.96); c+=uFlash*vec3(1.,.85,.55);
    vec2 v=vP/uView-.5; c*=1.-dot(v,v)*1.15; c=1.-exp(-c*1.5); c=c*c*(3.-2.*c)*.45+c*.62; c=mix(c*vec3(.86,1.,1.1),c*vec3(1.1,1.,.88),smoothstep(.1,.6,lum(c))); c+=(h(p+uT)-.5)*.022; o=vec4(c,1.); }`,
  pixel: `const float B[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    vec3 snap(vec3 c){ float b=1e9; vec3 r=c; for(int i=0;i<28;i++){ vec3 d=(c-uPal[i])*vec3(.9,1.2,.75); float k=dot(d,d); if(k<b){b=k;r=uPal[i];} } return r; }
    void main(){ vec2 g=floor((vP+uShake)/3.); vec2 p=(g+.5)*3.; ivec2 bi=ivec2(mod(g+vec2(floor(uCam/3.),0.),4.)); float by=(B[bi.y*4+bi.x]+.5)/16.-.5;
    vec2 dir; vec3 li=light(p,dir); float q=lum(li); float s=floor(q*4.+by*.9+.5)/4.; li*=s/max(q,.02); li=min(li,vec3(1.7));
    vec3 amb=vec3(.62,.60,.80)*(1.-uHush*.35); vec3 c=far(p).rgb+by*.05; vec4 m=mid(p); if(m.a>.5) c=m.rgb/m.a*(amb*1.05+li*.35);
    float f=n(vec2(g.x*.03+uT*.15+uCam*.01,g.y*.12)); if(p.y>330.&&p.y<420.&&f+by*.5>.62) c=mix(c,vec3(.29,.24,.42),.6);
    vec4 ne=near(p); if(ne.a>.5) c=ne.rgb/ne.a*(amb*.85+li*1.2); vec4 a=act(p);
    if(a.a>.5){ c=a.rgb/a.a*(amb*1.+li*.75); if(act(p+sign(dir)*vec2(3.,3.)).a<.5) c+=li*.45+.06; }
    else { float d=max(max(act(p+vec2(3,0)).a,act(p-vec2(3,0)).a),max(act(p+vec2(0,3)).a,act(p-vec2(0,3)).a)); if(d>.5) c=vec3(.05,.04,.09); else if(a.a>.15) c*=.62; }
    vec3 e=emi(p); c+=floor(e*5.+by+.5)/5.; if(fgl(p).a>.5) c=vec3(.047,.04,.086); c+=uFlash; c+=by*.035; o=vec4(snap(clamp(c,0.,1.)),1.); }`,
  paper: `float fib(vec2 p){ return .94+.09*n(p*vec2(.9,.22))+.07*(n(p*1.7)-.5); }
    void main(){ vec2 p=vP+uShake; vec2 dir; vec3 li=light(p,dir); float L=lum(li); vec2 so=vec2(7.,-8.); float dk=1.-uHush*.4;
    vec3 c=far(p).rgb*fib(p+uCam*.12)*dk; c*=1.-.42*mid(p+so*-1.).a*(1.-mid(p).a);
    vec4 m=mid(p); c=over(c,m,vec3(1.)*fib(p+uCam*.42)*dk*1.1+li*.25); vec2 lp=uL[0].xy; float occ=0.; for(int i=1;i<13;i++){ vec2 q=mix(p,lp,float(i)/13.*.6); occ+=act(q).a*.9+near(q).a*step(q.y,395.)*step(250.,q.x+uCam)*.4; }
    float ang=atan(p.y-lp.y,p.x-lp.x); float fan=.72+.28*smoothstep(.35,.65,n(vec2(ang*9.,uT*.12))); float ray=smoothstep(980.,40.,length(p-lp))*max(0.,1.-occ*.12)*fan; c+=vec3(1.,.66,.30)*ray*.34*uL[0].w;
    c*=1.-.5*near(p-so).a*(1.-near(p).a); vec4 ne=near(p); c=over(c,ne,(vec3(.95)+li*1.35)*fib(p+uCam));
    vec4 a=act(p); float sh=act(p+dir*vec2(9.,5.)+vec2(0.,-3.)).a; c*=1.-.5*sh*(1.-a.a);
    float e=1.-act(p+dir*2.4).a; c=c*(1.-a.a)+a.rgb*fib(p*1.3)*(vec3(.80,.74,.80)*dk+li*.42)+a.a*e*li*.5;
    c+=emi(p)*1.05; vec4 fg=fgl(p); c*=1.-.5*fgl(p+vec2(-5.,8.)).a; c=mix(c,vec3(.055,.024,.047),fg.a);
    c+=uFlash*vec3(1.,.8,.5); vec2 v=vP/uView-.5; float fr=smoothstep(.5,.40,abs(v.x)+.012*n(vec2(vP.y*.05,2.)))*1.; c*=1.-dot(v,v)*1.1; c*=mix(.35,1.,fr); o=vec4(c,1.); }`,
  engraving: `float ln(vec2 p,float t,float a,float fr){ p+=(vec2(n(p*.035),n(p*.035+9.))-.5)*5.; float v=(p.x*sin(a)+p.y*cos(a))*fr; float k=abs(fract(v)-.5)*2.; float aa=fwidth(v)*2.2; return smoothstep(t-aa,t+aa,k); }
    float hatch(vec2 p,float t,float a,float fr){ t=clamp(t,0.,1.); float k=ln(p,t*1.45+.03,a,fr); if(t<.52) k=max(k,ln(p,t*1.9+.1,a+1.15,fr)); if(t<.2) k=max(k,ln(p,t*3.2+.12,a+2.2,fr)); return t<.035?1.:k; }
    void main(){ vec2 p=vP+uShake; float bo=floor(uT*7.); vec2 j=(vec2(h(vec2(bo,1.)),h(vec2(bo,2.)))-.5)*.7; vec2 dir; vec3 li=light(p,dir); float L=min(lum(li),1.25);
    float dk=1.-uHush*.5; float t=lum(far(p).rgb)*(.52*dk)+L*.10; float k; vec2 wp=p+vec2(uCam*.12,0.); float sw=n(vec2(wp.x*.006,wp.y*.016+uT*.03))*46.; t+=(n(vec2(wp.x*.008+uT*.02,wp.y*.03))-.5)*.16*step(p.y,330.); k=hatch(vec2(wp.x,wp.y+sw),t,.05,.16)*.62; float bg=.80;
    vec4 m=mid(p+j); if(m.a>.5){ t=lum(m.rgb/m.a)*(.42*dk+L*.55); k=hatch(p+vec2(uCam*.42,0.),t,.7,.2)*.8; bg=.88; } else if(mid(p+vec2(2.2,0.)).a+mid(p-vec2(2.2,0.)).a+mid(p+vec2(0.,2.2)).a>.5) k=1.;
    vec4 ne=near(p+j); if(ne.a>.5){ bg=1.; float tn=lum(ne.rgb/ne.a); t=tn*(.28*dk+L*1.05); vec2 q=p+vec2(uCam,0.); k=p.y>406.&&q.x>246.?hatch(vec2(q.x,q.y+n(q*vec2(.02,.05))*16.),t,.02,.22):hatch(q,t,.95,.21); } else if(near(p+vec2(2.5,0.)).a+near(p-vec2(2.5,0.)).a+near(p+vec2(0.,2.5)).a>.5) k=1.;
    float red=0.; vec4 a=act(p+j*.6); float dil=0.; for(int i=0;i<8;i++){ float an=float(i)*.785; dil=max(dil,act(p+vec2(cos(an),sin(an))*4.2).a); }
    float gold=0.; if(a.a>.5){ vec3 ac=a.rgb/a.a; red=step(.28,ac.r-ac.g); gold=step(.2,ac.g-ac.b)*step(.6,ac.r); float e=1.-act(p+dir*4.).a; t=smoothstep(.16,.80,lum(ac))*(.62+.12*dk+L*.6)+e*(.12+L*.5); k=hatch(p+vec2(uCam,0.),t,-.75,.31); if(red+gold>.5) k*=.25; }
    else if(a.a>.12) k=max(k,hatch(p+vec2(uCam,0.),.18,.02,.26)); else if(dil>.6) k=0.;
    float glow=smoothstep(.0,1.,L); vec3 pap=mix(vec3(.50,.48,.45)*(1.-uHush*.25),vec3(.96,.87,.66),glow); float fi=n(p*.9+uCam)*.05+n(vec2(p.x*.02,p.y*.4))*.04; pap-=fi;
    pap=mix(pap,vec3(.93,.70,.25),smoothstep(.75,1.1,L)*.5); if(a.a<.5) pap*=bg*.86; vec3 ink=mix(vec3(.055,.052,.066),vec3(.11,.065,.035),glow);
    if(red>.5) pap=vec3(.80,.15,.09)*(.62+.45*glow); if(gold>.5) pap=vec3(1.,.78,.28); if(a.a<.5&&dil>.6) pap*=.82;
    vec3 c=mix(pap,ink,k); c=mix(c,ink,step(.5,fgl(p).a)); vec3 e=emi(p); float el=lum(e); float leaf=.86+.28*n(p*.35+floor(uT*5.)*3.); c=mix(c,mix(vec3(.93,.62,.16),vec3(1.,.93,.66),smoothstep(.35,.95,el))*leaf,smoothstep(.16,.42,el));
    c+=uFlash*vec3(1.,.9,.6); vec2 v=vP/uView-.5; c*=1.-dot(v,v)*.8; o=vec4(c,1.); }`,
};
for (const k in STYLES) STYLES[k].key = k;

class Compositor {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw Error('This browser has no WebGL 2, which the prototypes need.');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.tex = {}; this.prog = {}; this.scene = buildScene();
    this.act = document.createElement('canvas'); this.emi = document.createElement('canvas'); this.ac = this.act.getContext('2d'); this.ec = this.emi.getContext('2d');
  }
  program(key) {
    if (this.prog[key]) return this.prog[key]; const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, COMMON + SHADERS[key]]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(key + ': ' + gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const loc = {};
    return this.prog[key] = { p, u: n => loc[n] ??= gl.getUniformLocation(p, n) };
  }
  upload(name, unit, src, near) {
    const gl = this.gl; this.tex[name] ??= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex[name]);
    const f = near ? gl.NEAREST : gl.LINEAR; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  }
  use(key) { this.style = STYLES[key]; this.program(key); ['far', 'mid', 'near', 'fg'].forEach((n, i) => this.upload(n, i, bakeLayer(n, this.scene[n], this.style), this.style.nearest)); this.resize(); }
  resize(vw = this.vw || 960, pxH = this.pxH || 720) {
    this.vw = vw; this.pxH = pxH; this.cv.height = pxH; this.cv.width = Math.round(pxH * vw / VH); if (!this.style) return;
    this.S = this.style.nearest ? this.style.scale : Math.min(1.5, Math.max(1, pxH / VH)); this.E = this.style.nearest ? this.S : .5;
    this.act.width = Math.round(vw * this.S); this.act.height = VH * this.S; this.emi.width = Math.round(vw * this.E); this.emi.height = VH * this.E;
  }
  begin() { for (const [c, k] of [[this.ac, this.S], [this.ec, this.E]]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(k, 0, 0, k, 0, 0); } this.ec.globalCompositeOperation = 'lighter'; }
  render({ cam, t, lights, flash, hush, shake }) {
    const gl = this.gl, { p, u } = this.program(this.style.key); this.upload('act', 4, this.act, this.style.nearest); this.upload('emi', 5, this.emi, this.style.nearest);
    gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(p); ['uFar', 'uMid', 'uNear', 'uFg', 'uAct', 'uEmi'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[['far', 'mid', 'near', 'fg', 'act', 'emi'][i]]); gl.uniform1i(u(n), i); });
    const L = lights.filter(l => l.x > -700 && l.x < this.vw + 700).slice(0, 14);
    gl.uniform2f(u('uView'), this.vw, VH); gl.uniform2f(u('uShake'), shake[0], shake[1]); gl.uniform1f(u('uCam'), cam); gl.uniform1f(u('uT'), t % 1000); gl.uniform1f(u('uFlash'), flash); gl.uniform1f(u('uHush'), hush); gl.uniform1i(u('uN'), L.length);
    if (L.length) { gl.uniform4fv(u('uL'), L.flatMap(l => [l.x, l.y, l.r, l.i])); gl.uniform3fv(u('uLC'), L.flatMap(l => l.c)); } if (this.style.key === 'pixel') gl.uniform3fv(u('uPal'), PIXEL_PAL);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

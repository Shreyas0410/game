// Characters are painted once per style as separate body parts, then posed on a skeleton.
const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3, P = (x, y) => ({ x, y });
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const toRgb = h => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number);
const css = c => `rgb(${c.map(v => Math.round(clamp(v, 0, 255))).join()})`;
const shade = (h, k) => css(toRgb(h).map(v => k < 1 ? v * k : v + (255 - v) * (k - 1)));
const blend = (h, g, t) => { const a = toRgb(h), b = toRgb(g); return css(a.map((v, i) => lerp(v, b[i], t))); };
const sat = (h, s, l = 1) => { const c = toRgb(h), g = c[0] * .3 + c[1] * .59 + c[2] * .11; return css(c.map(v => (g + (v - g) * s) * l)); };

const PAL = Object.fromEntries(`skin #d9a07a|skinD #b97856|beard #8d7f70|beardL #b3a592|hat #4a3b30|hatL #6a5544|band #8f2f28|coat #5a4634|coatL #7b6248|shirt #a89878|trouser #3d3a3c|boot #2e241e|glove #6b4a30|belt #3a281c|buckle #d6a648
wood #7c5636|woodD #553a26|steel #b4bec4|steelD #78848c|iron #565c62|ironD #3b4046|brass #cf9b45|green #4d6b3f|greenD #35502f|hair #8a4a24|leather #7a5232|bow #8b5a30|string #e8dcc0
apron #6a4630|arm #d09270|braid #a9a29a|goggle #2c2c30|rag #8a7a5c|ragB #5b6f80|ragR #8c4b40|ragG #6b7048|dead #8fa07c|deadD #66785c|deadL #b3bf98|wound #7a2f34|bone #e0d8bc|mouth #2a1418|deadhair #4b4436|bile #a8c83c
straw #c9a552|white #d8d2c2|lace #cfcfc6|laceD #9aa4a4|blood #7d2226|tabard #8e2f2a|tabardB #34506a|plume #b83a30|gold #e0b04a|black #17120f|ember #ffb347|emberH #ffe9a8|ghost #7fe8d8|nun #2f3440|nunW #e6dfd0|dress #e8dcc8|dressD #b9a88e`.split(/[|\n]/).map(s => s.trim().split(' ')));

const VIVID = new Set(['band', 'plume', 'tabard', 'gold', 'ragR', 'blood', 'white', 'lace', 'nunW', 'dress', 'steel', 'beardL', 'bile']);
const STYLES = {
  shadow: { name: 'Shadow and ember', ref: 'Limbo, Badland, Shadow Fight, Ori', note: 'Tall dark figures against glowing mist, lit only by fire and eyes', tone: h => blend(sat(h, .95), '#070b12', .74), vivid: h => blend(sat(h, 1.15), '#0a0d14', .42), head: .76, line: 0, ui: '#ffbe6b', fs: 1.04, tall: { leg: 1.42, arm: 1.26, torso: 1.14, wide: .84 } },
  painted: { name: 'Torchlit paint', ref: 'Army of Darkness Defense, Ori', note: 'Rich brushwork, warm torches against a cold sky', tone: h => sat(h, 1.12, 1.04), head: 1.12, line: 1.1, ui: '#ffcf7a' },
  toon: { name: 'Storybook', ref: 'Kingdom Rush, Castle Crashers', note: 'Chunky shapes, bold outlines, bright two-tone colour', tone: h => sat(h, 1.55, 1.16), head: 1.34, line: 2.7, ui: '#ffd23f' },
  ink: { name: 'Gothic ink', ref: 'Darkest Dungeon', note: 'Heavy black shadow, muted colour, one hot light', tone: h => sat(h, .78, .95), head: 1.12, line: 2.6, ui: '#e8a24c' },
  fable: { name: 'Moonlit fable', ref: 'Hollow Knight', note: 'Soft blue haze, pale faces, quiet glowing lights', tone: h => blend(sat(h, .75), '#3a5c78', .34), head: 1.28, line: 1.6, ui: '#cfeeff' },
};
// Pencil staging for storyboards only: neutral on purpose, so a scene can be judged before any art style is chosen.
STYLES.sketch = { name: 'Pencil', ref: '', note: '', hidden: true, tone: h => { const c = toRgb(h), g = 70 + (c[0] * .3 + c[1] * .59 + c[2] * .11) * .72; return css([g, g, g]); }, head: .8, line: 1.5, ui: '#ffcf7a', fs: 1.04, tall: { leg: 1.36, arm: 1.22, torso: 1.12, wide: .88 } };
delete STYLES.painted; // tried and rejected: too cartoonish
for (const k in STYLES) STYLES[k].key = k;
const GLOWING = { ember: 1, emberH: 1, ghost: 1 };
const colour = (st, m) => { const h = PAL[m] || m; return GLOWING[m] ? h : st.vivid && VIVID.has(m) ? st.vivid(h) : st.tone(h); };

// ---- shapes
const S = pts => { const p = new Path2D(), n = pts.length, m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2]; p.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...m(i)); p.closePath(); p.pts = pts; return p; };
const L = pts => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); p.pts = pts; return p; };
const O = (x, y, r, r2 = r, a = 0) => { const p = new Path2D(); p.ellipse(x, y, r, r2, a, 0, 7); p.pts = [[x - r, y - r2], [x + r, y + r2]]; return p; };
const bounds = p => { const x = p.pts.map(q => q[0]), y = p.pts.map(q => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };

// ---- paint a list of [material, path] in one of the four techniques
function paint(c, list, st, R = rng(7), soften = 1) {
  const k = st.key, ink = k === 'toon' ? '#24130f' : k === 'ink' ? '#060405' : k === 'fable' ? '#0b1622' : '#140d0a';
  c.lineJoin = c.lineCap = 'round';
  if (soften && st.line) for (const [m, p] of list) if (!GLOWING[m]) { c.strokeStyle = ink; c.lineWidth = st.line * 2.3; c.stroke(p); }
  for (const [m, p] of list) {
    const b = colour(st, m), [x0, y0, x1, y1] = bounds(p), w = x1 - x0, h = y1 - y0, sz = Math.min(w, h);
    c.save();
    if (GLOWING[m]) { c.fillStyle = b; c.fill(p); c.restore(); continue; }
    if (k === 'shadow') { // mass first: a soft fall of light from above, a faint worn edge, no line
      const g = c.createLinearGradient(x0 + w * .2, y0, x0 + w * .55, y1); const flat = soften === 0; g.addColorStop(0, shade(b, flat ? 1.03 : 1.1)); g.addColorStop(.35, b); g.addColorStop(1, shade(b, flat ? .84 : .45)); c.fillStyle = g; c.fill(p); c.clip(p);
      for (let i = 0, n = Math.min(soften === 1 ? 26 : 7, 3 + w * h / 60); i < n; i++) { const x = x0 + R() * w, y = y0 + R() * h, l = sz * (.2 + R() * .6); c.globalAlpha = .06 + R() * .12; c.strokeStyle = R() < .45 ? shade(b, 1.18) : shade(b, .4); c.lineWidth = .7 + R() * sz * .12; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * .25, y + l); c.stroke(); }
      c.restore(); continue;
    }
    if (k === 'painted') {
      const g = c.createLinearGradient(x0, y0, x0 + w * .45, y1); g.addColorStop(0, shade(b, 1.3)); g.addColorStop(.42, b); g.addColorStop(1, shade(b, .42)); c.fillStyle = g; c.fill(p); c.clip(p);
      for (let i = 0, n = Math.min(soften === 1 ? 60 : 14, 5 + w * h / 22); i < n; i++) { const x = x0 + R() * w, y = y0 + R() * h, l = sz * (.15 + R() * .4), lit = (x - x0) / w + (y - y0) / h < .9 + R() * .4; c.globalAlpha = .1 + R() * .16; c.strokeStyle = shade(b, lit ? 1.35 : .5); c.lineWidth = .8 + R() * sz * .16; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y + l * .2, x + l * .7, y + l * (R() - .1)); c.stroke(); }
      c.globalAlpha = .55; c.strokeStyle = shade(b, .28); c.lineWidth = Math.min(4, sz * .22); c.translate(1, 1.2); c.stroke(p); c.translate(-2.4, -2.6); c.globalAlpha = .5; c.strokeStyle = shade(b, 1.65); c.lineWidth = Math.min(1.5, sz * .12); c.translate(2, 2.4); c.stroke(p);
    } else if (k === 'toon') {
      c.fillStyle = shade(b, .66); c.fill(p); c.clip(p); c.translate(-sz * .13 - .6, -sz * .12 - .6); c.fillStyle = b; c.fill(p); c.translate(sz * .13 + .6, sz * .12 + .6);
      if (sz > 6) { c.globalAlpha = .8; c.strokeStyle = shade(b, 1.42); c.lineWidth = Math.min(3, sz * .16); c.translate(st.line * .6, st.line * .7); c.setLineDash([sz * 1.1, sz * 5]); c.stroke(p); }
    } else if (k === 'ink') {
      c.fillStyle = b; c.fill(p); c.clip(p); const sx = sz * .21, sy = sz * .14; c.fillStyle = ink; c.beginPath(); c.rect(x0 - 9, y0 - 9, w + 18, h + 18); const q = new Path2D(); q.addPath(p, new DOMMatrix([1, 0, 0, 1, -sx, -sy])); const sh = new Path2D(); sh.rect(x0 - 30, y0 - 30, w + 60, h + 60); sh.addPath(q); c.fill(sh, 'evenodd');
      if (sz > 7) { c.strokeStyle = ink; c.lineWidth = .9; for (let i = 0; i < 7; i++) { const t = i / 6, x = x1 - sx - w * .02 - R() * 3, y = y0 + h * (.12 + t * .8); c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x - sz * (.14 + R() * .2), y - 1.5); c.stroke(); } c.globalAlpha = .55; c.strokeStyle = shade(b, 1.5); c.lineWidth = 1.4; c.translate(1.6, 1.8); c.setLineDash([sz * .9, sz * 4]); c.stroke(p); }
    } else {
      const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(b, 1.16)); g.addColorStop(.6, b); g.addColorStop(1, shade(b, .55)); c.fillStyle = g; c.fill(p); c.clip(p); c.globalAlpha = .35; c.strokeStyle = shade(b, 1.6); c.lineWidth = 1.8; c.translate(1, 1.6); c.stroke(p);
    }
    c.restore();
    c.save(); c.globalAlpha = k === 'painted' ? .75 : 1; c.strokeStyle = k === 'painted' || k === 'fable' ? shade(b, .22) : ink; c.lineWidth = st.line * (sz < 5 ? .5 : .85); c.stroke(p); c.restore();
  }
}

// ---- body parts. Limbs hang from (0,0) down +y. Torsos rise from the hip at (0,0). Heads rise from the neck at (0,0).
const limb = (m, l, a, b, extra = []) => [[m, S([[-a, -a * .6], [a, -a * .6], [a * 1.06, l * .4], [b, l + b * .4], [-b, l + b * .4], [-a * 1.02, l * .4]])], ...extra];
const fist = (m, l, r = 5.6) => [[m, S([[-r, l - 3], [r * .9, l - 4], [r * 1.2, l + r * .7], [r * .2, l + r * 1.5], [-r * 1.05, l + r * .9]])]];
const boot = (m, l, r = 7) => [[m, S([[-r * .8, l - 11], [r * .8, l - 11], [r, l - 3], [r * 2.1, l], [r * 2, l + 4.5], [-r, l + 4.5], [-r * .95, l - 2]])]];
const eye = (x, y, r = 2.7) => [['#f4eee0', O(x, y, r, r * 1.1)], ['black', O(x + r * .42, y + .2, r * .5, r * .62)]];
const deadEye = (x, y, r = 2.6) => [['mouth', O(x, y, r + 1.4)], ['ghost', O(x + .4, y, r * .62)]];
const KITS = {
  mull: () => ({
    torso: [['coat', S([[-16, -35], [2, -41], [16, -34], [18, -12], [20, 12], [12, 20], [3, 12], [-6, 22], [-19, 18], [-18, -8]])], ['shirt', S([[6, -35], [15, -31], [15, -8], [8, -6]])], ['coatL', S([[-8, -38], [8, -38], [10, -14], [5, 8], [-1, 2], [-3, -20]])], ['belt', L([[-18, -7], [18, -9], [18.5, -3], [-18, -1]])], ['buckle', L([[8, -10], [15, -10.5], [15.5, -2.5], [8.5, -2]])], ['band', S([[-13, -40], [10, -42], [15, -35], [4, -31], [-13, -33]])], ['leather', L([[-15, -34], [-10, -37], [15, -12], [12, -8]])]],
    head: [['skin', S([[-12, -8], [-11, -26], [0, -32], [14, -27], [16, -14], [10, -4], [-4, -2]])], ['skinD', S([[-10, -19], [-5, -21], [-3, -14], [-8, -11]])], ['beard', S([[-11, -16], [-4, -13], [6, -11], [17, -12], [18, -2], [13, 10], [4, 17], [-5, 9], [-12, 0]])], ['mouth', S([[8, -8], [15, -8.5], [14, -5.5], [9, -5.5]])], ['beardL', S([[2, -13], [11, -15], [20, -12], [19, -7], [10, -9.5], [3, -8]])], ...eye(9.5, -19.5, 2.9), ['skin', S([[12, -21], [18, -19], [22.5, -13.5], [19, -10.5], [12, -12]])], ['beard', S([[3, -26], [10, -25.5], [16, -23.5], [15, -21], [8, -22.5], [3, -23]])], ['hat', S([[-25, -24], [-12, -31], [10, -33], [29, -26], [20, -23], [4, -25], [-12, -22], [-23, -20]])], ['hat', S([[-13, -27], [-12, -43], [-3, -49], [7, -46], [13, -41], [14, -28], [0, -25]])], ['band', L([[-13, -32], [13.5, -33.5], [14, -28], [-13, -26]])], ['hatL', S([[-8, -46], [-2, -48], [0, -39], [-6, -36]])]],
    ua: limb('coat', 17, 7.5, 6.4), fa: [...limb('coatL', 15, 6.6, 5.4), ...fist('glove', 17, 6.2)], th: limb('trouser', 17, 8.4, 7), sh: [...limb('trouser', 14, 7, 6), ...boot('boot', 17, 8)],
    gun: [['wood', S([[-22, -3], [-8, -4], [4, -4], [5, 3], [-6, 4], [-18, 10], [-25, 8]])], ['iron', L([[-4, -5.5], [40, -5], [40, 2], [-4, 3]])], ['brass', L([[6, -6.5], [10, -6.5], [10, 4], [6, 4]])], ['brass', S([[38, -6], [46, -7], [56, -11], [58, -2], [56, 8], [46, 4], [38, 3.5]])], ['black', O(56.5, -1.5, 2.4, 7.4)], ['steelD', S([[-4, -6], [0, -13], [4, -11], [3, -5]])]],
    tool: [['wood', L([[-40, -2.4], [34, -2.4], [34, 2.4], [-40, 2.4]])], ['woodD', L([[-46, -7], [-40, -7], [-40, 7], [-46, 7]])], ['steelD', L([[30, -4], [38, -4], [38, 4], [30, 4]])], ['steel', S([[35, -13], [48, -14], [62, -11], [71, 0], [62, 11], [48, 14], [35, 13], [37, 0]])], ['steelD', L([[38, -1.4], [60, -1], [60, 1], [38, 1.4]])]],
  }),
  fen: () => ({
    torso: [['green', S([[-12, -32], [1, -37], [13, -31], [13, -12], [15, 10], [7, 15], [0, 9], [-8, 16], [-14, 10], [-13, -8]])], ['greenD', S([[-12, -30], [-4, -35], [-3, -10], [-11, 6]])], ['belt', L([[-13, -7], [13.5, -8.5], [13.5, -4], [-13, -2]])], ['buckle', O(8, -6, 2.6)], ['leather', L([[-12, -32], [-8, -34], [13, -12], [10, -9]])]],
    back: [['leather', S([[-20, -36], [-11, -40], [-4, -10], [-12, -6]])], ['string', L([[-21, -48], [-19, -48], [-15, -36], [-17, -35]])], ['string', L([[-16, -50], [-14, -50], [-12, -37], [-14, -37]])], ['plume', S([[-23, -54], [-19, -53], [-18, -46], [-22, -46]])], ['plume', S([[-18, -56], [-14, -55], [-13, -48], [-17, -48]])]],
    head: [['skin', S([[-10, -7], [-10, -23], [0, -29], [12, -25], [14, -14], [9, -3], [0, 0]])], ['hair', S([[-11, -14], [-12, -27], [0, -34], [14, -28], [15, -20], [9, -24], [4, -19], [0, -24], [-5, -15], [-8, -10]])], ['skinD', S([[-8, -17], [-4, -18], [-3, -12], [-7, -11]])], ...eye(8, -16, 2.8), ['skin', S([[11, -17], [15, -15], [18, -11], [14, -10], [11, -11]])], ['mouth', S([[6, -7], [12, -7.6], [11, -5.6], [7, -5.4]])], ['skinD', O(5, -10.5, .9)], ['skinD', O(8, -11, .8)], ['greenD', S([[-15, -8], [-12, -2], [0, 3], [10, 0], [11, 7], [-2, 10], [-15, 6]])]],
    ua: limb('green', 15, 6, 5), fa: [...limb('leather', 14, 5.4, 4.4), ...fist('skin', 15, 4.8)], th: limb('trouser', 17, 6.8, 5.6), sh: [...limb('leather', 14, 5.8, 5), ...boot('leather', 17, 6.2)],
    tool: [['leather', L([[-8, -2], [2, -2], [2, 2], [-8, 2]])], ['brass', L([[1, -4], [4, -4], [4, 4], [1, 4]])], ['steel', S([[3, -3], [22, -2.4], [32, 1], [20, 3], [3, 3]])]],
  }),
  marda: () => ({
    torso: [['rag', S([[-17, -35], [0, -41], [17, -35], [19, -14], [20, 14], [0, 19], [-20, 14], [-19, -12]])], ['apron', S([[-8, -32], [13, -32], [18, -10], [20, 22], [0, 26], [-11, 22], [-10, -10]])], ['belt', L([[-19, -8], [19, -9], [19, -4], [-19, -2]])], ['steelD', L([[10, -6], [13, -6], [13, 8], [10, 8]])]],
    head: [['braid', S([[-11, -10], [-18, -4], [-20, 14], [-14, 24], [-10, 12], [-7, 0]])], ['skin', S([[-11, -8], [-11, -25], [0, -31], [13, -26], [15, -14], [12, -2], [2, 1], [-6, -2]])], ['braid', S([[-13, -12], [-13, -28], [0, -36], [14, -29], [10, -25], [0, -27], [-6, -18], [-9, -8]])], ['goggle', L([[-12, -28], [13, -30], [13.5, -26], [-12, -23]])], ['brass', O(8, -28.5, 4.6)], ['steel', O(8, -28.5, 2.8)], ...eye(8.5, -17, 2.6), ['braid', L([[4, -21.5], [13, -22], [13, -20], [4, -19.5]])], ['skinD', S([[12, -18], [17, -14.5], [18, -11], [12, -11]])], ['mouth', L([[6, -6], [12.5, -6.6], [12.5, -5], [6, -4.6]])], ['black', O(3, -9, 1.6, .9)]],
    ua: limb('arm', 18, 8.4, 7), fa: [...limb('arm', 16, 7.6, 6), ...limb('leather', 8, 6.8, 6.6).map(([m, p]) => [m, S([[-7, 7], [7, 7], [7, 15], [-7, 15]])]), ...fist('skin', 18, 6.6)], th: limb('trouser', 16, 9, 7.4), sh: [...limb('trouser', 14, 7.4, 6.4), ...boot('boot', 17, 8)],
    tool: [['wood', L([[-14, -2.6], [30, -2.6], [30, 2.6], [-14, 2.6]])], ['steelD', S([[26, -15], [42, -16], [43, 15], [26, 14]])], ['steel', L([[27, -14], [41, -14], [41, -7], [27, -7]])]],
  }),
  quill: () => ({
    torso: [['nun', S([[-13, -33], [0, -38], [13, -33], [14, -10], [20, 34], [0, 38], [-20, 34], [-14, -8]])], ['nunW', S([[-9, -36], [11, -36], [9, -24], [0, -21], [-8, -26]])], ['rag', L([[-13, -8], [14, -9], [14, -5], [-13, -4]])], ['gold', L([[3, -20], [5.4, -20], [5.4, -8], [3, -8]])], ['gold', L([[0, -17], [8.4, -17], [8.4, -14.6], [0, -14.6]])]],
    head: [['nun', S([[-14, 4], [-15, -24], [0, -35], [13, -28], [8, -24], [-2, -20], [-4, 6]])], ['nunW', S([[-7, -24], [4, -31], [14, -26], [12, -22], [2, -24], [-4, -14], [-4, 2], [-8, 0]])], ['skin', S([[-3, -22], [7, -25], [13, -21], [13, -10], [7, -2], [-1, -3]])], ...eye(8, -15, 2.4), ['skinD', S([[11, -16], [15, -12], [11, -10]])], ['mouth', L([[5, -6.6], [10, -7], [10, -5.6], [5, -5.4]])]],
    ua: limb('nun', 15, 6.4, 6), fa: [...limb('nun', 13, 6.6, 7), ...fist('skin', 15, 4.4)], th: limb('nun', 16, 6, 6), sh: [...limb('nun', 14, 6, 5), ...boot('boot', 17, 5)],
  }),
  wren: () => ({
    torso: [['dress', S([[-7, -20], [0, -23], [7, -20], [9, -8], [14, 16], [0, 19], [-14, 16], [-9, -6]])], ['dressD', L([[-8, -8], [8, -9], [8.5, -6], [-8.5, -5]])]],
    head: [['hair', S([[-14, 4], [-15, -18], [0, -29], [13, -22], [14, -12], [4, -18], [-4, -4], [-8, 8]])], ['skin', S([[-8, -6], [-8, -18], [1, -23], [11, -19], [12, -8], [6, 0], [-3, 0]])], ['hair', S([[-10, -12], [-8, -23], [2, -27], [13, -20], [8, -19], [2, -20], [-4, -14]])], ...eye(6.5, -10.5, 2.9), ['skinD', O(10.8, -7.5, 1.2)], ['mouth', L([[5, -3.8], [9, -4.2], [8.6, -3], [5.4, -2.8]])]],
    ua: limb('dress', 8, 3.6, 3), fa: [...limb('skin', 8, 2.8, 2.2), ...fist('skin', 8, 2.6)], th: limb('skin', 8, 3.4, 2.8), sh: [...limb('skin', 8, 2.8, 2.4), ...boot('skin', 9, 3)],
  }),
  militia: () => ({ torso: [['leather', S([[-12, -30], [0, -34], [12, -30], [12, -10], [13, 10], [0, 13], [-13, 10], [-12, -8]])], ['iron', S([[-10, -29], [0, -32], [11, -28], [10, -15], [0, -10], [-9, -15]])], ['belt', L([[-12, -6], [12.5, -7], [12.5, -3], [-12.5, -2]])]],
    head: [['ironD', S([[-10, -2], [-11, -18], [0, -24], [12, -19], [13, -4], [2, 0]])], ['black', L([[0, -14], [13, -15], [13, -10.5], [0, -10]])], ['ember', L([[4, -13.6], [11, -14], [11, -11.4], [4, -11]])], ['leather', S([[-13, -16], [-11, -26], [1, -31], [13, -24], [15, -16], [0, -19]])], ['iron', L([[4, -8], [6, -8], [6, -2], [4, -2]])], ['iron', L([[8, -8], [10, -8], [10, -3], [8, -3]])]],
    ua: limb('leather', 15, 6, 5), fa: [...limb('iron', 13, 5.2, 4.4), ...fist('ironD', 15, 5)], th: limb('trouser', 16, 7, 6), sh: [...limb('iron', 13, 5.8, 5), ...boot('ironD', 16, 6)],
    tool: [['wood', L([[-34, -2], [44, -2], [44, 2], [-34, 2]])], ['ironD', L([[42, -11], [46, -11], [46, 11], [42, 11]])], ...[-10, 0, 10].map(y => ['steel', L([[45, y - 1.6], [66, y - .4], [66, y + .4], [45, y + 1.6]])])] }),
  footman: () => ({ torso: [['tabard', S([[-13, -32], [0, -37], [14, -32], [14, -10], [17, 15], [5, 18], [0, 10], [-6, 18], [-16, 14], [-14, -8]])], ['steelD', S([[-13, -31], [-6, -36], [-6, -24], [-13, -18]])], ['steelD', S([[7, -36], [14, -31], [14, -20], [8, -24]])], ['belt', L([[-14, -7], [14, -8], [14, -4], [-14, -3]])], ['gold', S([[0, -26], [5, -20], [3, -14], [-1, -12], [-5, -14], [-5, -20]])]],
    head: [['steelD', S([[-11, -1], [-12, -18], [0, -25], [13, -19], [13, -2], [1, 2]])], ['black', L([[0, -15], [14, -16], [14, -11.5], [0, -11]])], ['ember', L([[4, -14.6], [12, -15.2], [12, -12.4], [4, -12]])], ['steel', S([[-19, -16], [-10, -22], [-7, -31], [1, -36], [9, -31], [12, -22], [20, -17], [0, -19]])], ['steelD', L([[5, -10], [7, -10], [7, -1], [5, -1]])]],
    ua: limb('steelD', 15, 6.8, 5.6), fa: [...limb('steel', 13, 6, 5), ...fist('ironD', 15, 5.4)], th: limb('steelD', 16, 7.6, 6.4), sh: [...limb('steel', 13, 6.4, 5.4), ...boot('ironD', 16, 6.6)],
    tool: [['leather', L([[-9, -2], [2, -2], [2, 2], [-9, 2]])], ['gold', L([[1, -8], [5, -8], [5, 8], [1, 8]])], ['steel', L([[4, -3.8], [42, -3], [50, 0], [42, 3], [4, 3.8]])], ['steelD', L([[6, -.8], [40, -.6], [40, .6], [6, .8]])]],
    shield: [['wood', S([[-12, -18], [12, -18], [14, -2], [9, 14], [0, 22], [-9, 14], [-14, -2]])], ['tabard', S([[-9, -15], [9, -15], [11, -2], [7, 11], [0, 17], [-7, 11], [-11, -2]])], ['steel', O(0, -2, 4.6)], ['steelD', L([[-1.4, -15], [1.4, -15], [1.4, 15], [-1.4, 15]])]] }),
  bowman: () => ({ torso: [['tabardB', S([[-12, -31], [0, -35], [12, -31], [13, -10], [15, 13], [0, 16], [-15, 12], [-13, -8]])], ['iron', S([[-9, -31], [0, -34], [10, -31], [8, -22], [0, -19], [-8, -23]])], ['belt', L([[-13, -7], [13, -8], [13, -4], [-13, -3]])]], back: KITS.fen().back,
    head: [['ironD', S([[-10, -1], [-11, -18], [0, -23], [12, -18], [12, -3], [1, 1]])], ['black', L([[0, -14], [13, -15], [13, -10.5], [0, -10]])], ['ember', L([[4, -13.4], [11, -14], [11, -11.4], [4, -11]])], ['tabardB', S([[-16, 4], [-15, -20], [0, -32], [14, -22], [12, -17], [0, -20], [-5, -8], [-4, 6], [-10, 9]])]],
    ua: limb('tabardB', 15, 6, 5), fa: [...limb('iron', 13, 5.2, 4.4), ...fist('ironD', 15, 5)], th: limb('trouser', 16, 7, 6), sh: [...limb('iron', 13, 5.8, 5), ...boot('ironD', 16, 6)] }),
  knight: () => ({ torso: [['steel', S([[-18, -36], [0, -43], [18, -36], [18, -14], [12, -4], [-12, -4], [-18, -12]])], ['steelD', S([[-15, -7], [15, -8], [21, 14], [9, 18], [0, 10], [-9, 18], [-21, 13]])], ['gold', L([[-16, -9], [16, -10], [16, -5], [-16, -4]])], ['steelD', L([[-1, -41], [2, -41], [2, -10], [-1, -10]])], ['steelD', S([[-22, -38], [-10, -43], [-8, -30], [-20, -26]])]],
    head: [['steel', S([[-13, 0], [-14, -20], [0, -30], [14, -22], [17, -8], [12, 2], [0, 3]])], ['black', L([[1, -17], [17, -17], [17.5, -12], [1, -12]])], ['ember', L([[5, -16.2], [15, -16.4], [15, -13], [5, -12.8]])], ['steelD', L([[-13, -20], [14, -22], [14.5, -18.5], [-13, -16.5]])], ['plume', S([[-4, -28], [-16, -42], [-30, -34], [-26, -16], [-18, -22], [-8, -22]])], ...[0, 5, 10].map(x => ['black', O(x + 4, -6, 1.1)])],
    ua: [...limb('steel', 16, 9, 7)], fa: [...limb('steelD', 14, 7.6, 6.4), ...fist('steel', 16, 6.6)], th: limb('steel', 16, 9.4, 7.8), sh: [...limb('steelD', 13, 7.8, 6.6), ...boot('steel', 16, 7.6)],
    tool: [['leather', L([[-20, -2.4], [2, -2.4], [2, 2.4], [-20, 2.4]])], ['gold', O(-21, 0, 4)], ['gold', L([[1, -13], [6, -13], [6, 13], [1, 13]])], ['steel', L([[5, -6], [62, -5], [74, 0], [62, 5], [5, 6]])], ['steelD', L([[7, -1.2], [58, -1], [58, 1], [7, 1.2]])]] }),
  crane: () => { const k = KITS.knight(); k.torso.push(['tabardB', S([[-9, -38], [12, -38], [12, -14], [14, 16], [2, 22], [-10, 16]])], ['gold', S([[1, -32], [7, -24], [4, -17], [1, -14], [-3, -17], [-5, -24]])]); k.head = [['gold', S([[-13, 0], [-14, -22], [0, -31], [14, -23], [17, -8], [12, 2], [0, 3]])], ['steel', S([[-2, 0], [-2, -22], [14, -22], [17, -8], [12, 2]])], ['black', L([[1, -17], [17, -17], [17.5, -12], [1, -12]])], ['ember', L([[5, -16.2], [15, -16.4], [15, -13], [5, -12.8]])], ['white', S([[-2, -28], [-8, -50], [-30, -56], [-36, -30], [-28, -14], [-22, -30], [-10, -26]])]]; k.tool = [['wood', L([[-44, -2.4], [56, -2.4], [56, 2.4], [-44, 2.4]])], ['gold', O(56, 0, 5)], ['steel', S([[54, -6], [66, -10], [94, 0], [66, 10], [54, 6]])], ['tabardB', S([[40, 2], [54, 2], [56, 18], [48, 14], [40, 22]])]]; return k; },
};
// The dead: townspeople, so each has a trade and clothes.
const deadHead = (extra, jaw = 4) => [['dead', S([[-12, -6], [-12, -24], [0, -31], [13, -26], [15, -14], [11, -7], [-4, -4]])], ['deadD', S([[-11, -14], [-6, -16], [-4, -9], [-9, -6]])], ['mouth', S([[1, -9], [14, -10], [13, jaw + 1], [4, jaw + 2]])], ['bone', L([[6, -9.4], [8, -9.4], [7.6, -6.6], [6.4, -6.6]])], ['bone', L([[10, -9.6], [12, -9.6], [11.6, -7], [10.4, -7]])], ['dead', S([[-3, -5], [2, jaw - 1], [13, jaw - 2], [13, jaw + 4], [3, jaw + 6], [-5, 1]])], ...deadEye(9, -18, 3), ...deadEye(1.5, -18.5, 2.2), ['deadD', S([[11, -17], [15, -13], [12, -11.5]])], ['wound', S([[-7, -24], [-2, -27], [0, -22], [-5, -20]])], ...extra];
const DEADHATS = [[['white', S([[-14, -22], [-17, -36], [-4, -44], [13, -40], [17, -30], [13, -22], [0, -25]])], ['laceD', L([[-13, -25], [13, -26], [13, -21], [-13, -20]])]], [['straw', S([[-25, -20], [-11, -27], [11, -28], [26, -21], [10, -21], [-10, -19]])], ['straw', S([[-12, -24], [-9, -38], [4, -40], [12, -25]])], ['ragR', L([[-11, -27], [11.5, -28], [12, -24], [-12, -23]])]], [['ragR', S([[-14, 2], [-15, -24], [0, -35], [14, -28], [10, -23], [0, -25], [-7, -12], [-8, 4]])]], [['deadhair', S([[-13, -8], [-14, -26], [-2, -34], [8, -30], [2, -26], [-5, -24], [-8, -12]])], ['deadhair', S([[4, -30], [12, -32], [10, -26]])]]];
const DEADWEAR = ['white', 'ragG', 'ragB', 'rag'];
KITS.shamble = (v = 0) => ({ torso: [[DEADWEAR[v], S([[-14, -31], [0, -35], [13, -31], [12, -10], [17, 12], [9, 19], [5, 11], [-1, 20], [-7, 12], [-15, 18], [-14, -8]])], ['blood', S([[2, -26], [9, -24], [10, -12], [5, -8], [1, -16]])], ...(v === 0 ? [['apron', S([[-4, -18], [12, -19], [15, 12], [-2, 14]])]] : v === 2 ? [['lace', S([[-9, -33], [11, -33], [6, -24], [0, -22], [-6, -25]])]] : []), ['deadD', S([[-11, -14], [-5, -15], [-6, -8], [-10, -7]])], ['belt', L([[-13, -7], [13, -8], [13.4, -4.6], [-13.4, -3.6]])]], head: deadHead(DEADHATS[v]),
  ua: limb(DEADWEAR[v], 15, 6.2, 5.4), fa: [...limb('dead', 14, 4.6, 3.8), ...fist('deadL', 15, 4.8), ...[-4, 0, 4].map(x => ['bone', L([[x - 1, 20], [x + 1.4, 20], [x + .4, 26]])])], th: limb('trouser', 16, 7, 5.6), sh: [...limb('dead', 13, 5, 4.2), ...boot(v % 2 ? 'boot' : 'deadD', 16, 5.6)] });
KITS.fresh = () => { const k = KITS.shamble(3); k.torso = [['ragR', S([[-11, -30], [0, -33], [11, -29], [10, -10], [13, 9], [4, 5], [-2, 13], [-12, 8], [-11, -8]])], ['bone', L([[0, -23], [9, -22], [9, -20.6], [0, -21]])], ['bone', L([[0, -18], [9, -17], [9, -15.6], [0, -16]])], ['wound', S([[-2, -14], [7, -13], [5, -8], [-2, -9]])]]; k.head = deadHead(DEADHATS[3], 7); k.ua = limb('dead', 15, 5, 4.2); return k; };
KITS.spitter = () => { const k = KITS.shamble(1); k.torso = [['ragG', S([[-15, -30], [0, -35], [13, -30], [24, -14], [24, 4], [12, 14], [-6, 14], [-15, 8], [-16, -10]])], ['deadL', S([[6, -20], [20, -15], [23, -2], [14, 9], [5, 4]])], ['bile', O(15, -7, 3.4)], ['bile', O(11, 1, 2.4)], ['bile', O(18, 2, 2)], ['belt', L([[-15, 5], [12, 10], [11, 14], [-15, 9]])]]; k.head = [['bile', S([[2, -4], [16, -6], [18, 10], [8, 14], [0, 6]])], ...deadHead(DEADHATS[2], 6)]; return k; };
KITS.butcher = () => ({ torso: [['dead', S([[-27, -46], [-4, -58], [22, -50], [32, -24], [30, 4], [14, 18], [-18, 18], [-32, -4], [-34, -28]])], ['apron', S([[-8, -44], [18, -46], [30, -14], [32, 26], [4, 32], [-14, 26], [-14, -10]])], ['blood', S([[4, -30], [20, -32], [25, -10], [18, 12], [8, 4], [2, -12]])], ['belt', L([[-32, -5], [31, -8], [31, -1], [-32, 2]])], ['wound', S([[-25, -34], [-16, -38], [-14, -24], [-22, -20]])], ['leather', L([[-18, -54], [-10, -56], [0, -44], [-6, -40]])]], head: deadHead([['leather', S([[-13, -14], [-13, -26], [0, -33], [14, -27], [14, -22], [0, -25], [-8, -12]])]], 6),
  ua: limb('dead', 25, 13, 11), fa: [...limb('deadL', 23, 12, 9), ...fist('dead', 26, 10)], th: limb('trouser', 19, 14, 11), sh: [...limb('trouser', 15, 11, 9), ...boot('boot', 19, 11)],
  tool: [['wood', L([[-14, -4], [20, -4], [20, 4], [-14, 4]])], ['steel', L([[16, -24], [58, -22], [60, 8], [16, 8]])], ['steelD', L([[16, 2], [60, 2], [60, 8], [16, 8]])], ['blood', S([[34, -22], [56, -21], [58, -8], [44, -12]])], ['black', O(52, -15, 2.6)]] });
KITS.bride = () => ({ torso: [['lace', S([[-13, -42], [0, -47], [13, -42], [12, -18], [20, 4], [34, 44], [18, 40], [8, 48], [-6, 41], [-20, 49], [-34, 43], [-18, 2], [-12, -16]])], ['laceD', S([[-10, -18], [12, -19], [16, 2], [8, 30], [-2, 12], [-12, 34], [-16, 4]])], ['blood', S([[0, -36], [9, -34], [12, -14], [6, 6], [1, -8], [-4, -24]])], ['ragR', L([[-12, -18], [12, -20], [12.5, -14], [-12.5, -12]])]],
  head: [['lace', S([[-12, -30], [-30, -10], [-44, 34], [-30, 28], [-24, 50], [-12, 24], [-6, 2]])], ...deadHead([['hair', S([[-14, 4], [-15, -25], [0, -36], [14, -30], [13, -22], [4, -27], [-4, -20], [-8, 2], [-11, 14]])], ['laceD', L([[-14, -28], [12, -33], [13, -29], [-14, -23]])], ...[-9, -2, 5].map(x => ['plume', O(x, -32 - (x + 9) * .12, 3)])], 5)],
  ua: limb('lace', 21, 6, 5), fa: [...limb('dead', 21, 4.6, 3.8), ...fist('deadL', 22, 5), ...[-4, 0, 4].map(x => ['bone', L([[x - 1.2, 28], [x + 1.4, 28], [x + .6, 42]])])], th: limb('laceD', 22, 6, 5), sh: [...limb('laceD', 20, 5, 4), ...boot('deadD', 22, 4)] });

KITS.lamplighter = () => ({ torso: [['nun', S([[-14, -44], [0, -49], [14, -43], [13, -18], [22, 30], [10, 44], [0, 34], [-12, 46], [-24, 32], [-14, -14]])], ['black', S([[-4, -44], [7, -44], [9, 10], [-1, 12]])], ['ragB', S([[-15, -44], [0, -51], [15, -44], [17, -30], [0, -25], [-17, -30]])], ['brass', O(3, -22, 2)], ['brass', O(4, -10, 2)]],
  head: [['deadL', S([[-9, 0], [-10, -22], [0, -29], [11, -24], [13, -12], [8, 4], [1, 8]])], ['mouth', O(7, -15, 3.6, 4.4)], ['mouth', O(0, -15, 2.8, 3.8)], ['mouth', L([[2, -3], [9, -4], [9, -2.6], [2, -1.6]])], ['nun', L([[-21, -23], [21, -26], [21.5, -22], [-20.5, -19]])], ['nun', L([[-11, -24], [-13, -52], [14, -54], [12, -26]])], ['ragB', L([[-11.5, -30], [12.4, -32], [12, -26], [-11, -24]])]],
  ua: limb('nun', 21, 6.4, 5.4), fa: [...limb('nun', 19, 6, 6), ...fist('deadL', 22, 4.8)], th: limb('nun', 22, 7, 6), sh: [...limb('nun', 20, 6, 5), ...boot('boot', 22, 6)],
  tool: [['woodD', L([[-60, -2], [70, -2], [70, 2], [-60, 2]])], ['ironD', L([[60, 0], [66, 0], [66, 20], [60, 20]])], ['ironD', L([[52, 18], [74, 18], [78, 44], [48, 44]])], ['black', L([[55, 22], [71, 22], [74, 40], [52, 40]])]] });

// ---- skeleton: thigh, shin, torso, upper arm, forearm, stance width
const BONES = { hero: [17, 17, 34, 17, 17, 5], thin: [17, 17, 31, 15, 15, 4.5], soldier: [16, 16, 31, 15, 15, 5], knight: [16, 16, 37, 16, 16, 6], butcher: [19, 19, 48, 25, 26, 12], bride: [22, 22, 42, 21, 22, 4], child: [8, 9, 19, 8, 8, 2.5] };
const FRAME = { mull: 'hero', marda: 'hero', fen: 'thin', quill: 'thin', wren: 'child', militia: 'soldier', footman: 'soldier', bowman: 'soldier', knight: 'knight', crane: 'knight', shamble: 'soldier', fresh: 'soldier', spitter: 'soldier', butcher: 'butcher', bride: 'bride', lamplighter: 'bride' };
// pose: hipY torso head armF(u,f) armB(u,f) legF(t,s) legB(t,s) weapon. 0 hangs down, + swings forward.
const POSE = {
  live: { idle: [2, .06, 0, .35, 1.15, .1, .9, .28, -.02, -.28, -.4, 1.75], hurt: [4, -.35, -.25, .9, 1.7, .6, 1.3, .5, .1, -.1, -.5, 2.3], dodge: [13, .95, .2, .4, 1.2, -.5, .3, 1.2, -.5, -.4, -1.4, 2.4], die: [25, 1.3, .6, .4, .9, .2, .6, 1.4, -.4, .6, -1.2, 1.5], blast: [4, -.22, -.1, 1.45, 1.6, 1.2, 1.5, .6, .1, -.6, -.75, 1.6], dig: [10, .7, .2, .9, .9, .6, .8, .8, 0, -.4, -.9, .25],
    shoot: [[4, .06, 0, 1.2, 1.6, .9, 1.5, .4, 0, -.4, -.5, 1.57], [4, -.2, -.1, 1.3, 1.9, 1, 1.7, .45, 0, -.45, -.6, 1.9]], atk: [[3, -.3, 0, 2.5, 3.3, 1.6, 2.4, .3, 0, -.4, -.5, 4.1], [8, .5, .1, 1.3, 1.35, 1, 1.2, .8, 0, -.55, -.85, 1.05]] },
  stab: { atk: [[3, -.12, 0, -.4, 1, .6, 1.3, .35, 0, -.4, -.55, 1.7], [6, .34, 0, 1.4, 1.5, .9, 1.4, .75, 0, -.5, -.75, 1.55]] },
  slash: { atk: [[2, -.22, 0, 2.5, 3.1, .5, 1.3, .3, 0, -.4, -.5, 3.8], [7, .45, 0, 1.2, 1.25, .4, 1.3, .8, 0, -.55, -.8, 1.0]] },
  dead: { idle: [4, .3, .25, .7, .95, .4, .7, .2, -.15, -.2, -.45, 0], hurt: [3, -.5, -.5, -.4, .1, -.7, -.2, .4, 0, -.2, -.5, 0], die: [26, 1.35, .6, .5, .8, .3, .6, 1.4, -.5, .6, -1.3, 0], wail: [-2, -.4, -.7, 2.3, 2.7, -1.3, -1.8, .1, 0, -.1, -.1, 0], atk: [[2, -.2, -.3, 2.3, 2.9, 2, 2.6, .25, 0, -.35, -.5, 3.6], [8, .65, .1, 1.2, 1.2, 1, 1, .75, 0, -.5, -.9, 1.1]], shoot: [[3, -.35, -.5, .2, .9, 0, .7, .2, 0, -.3, -.45, 0], [6, .6, .3, -.3, .2, -.5, 0, .4, 0, -.3, -.5, 0]] },
};
const mixP = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const strike = (o, k, t, wind, rec) => t < wind * .6 ? mixP(o, k[0], ease(t / (wind * .6))) : t < wind + .04 ? mixP(k[0], k[1], clamp((t - wind * .6) / (wind * .4 + .04)) ** 1.7) : mixP(k[1], o, clamp((t - wind - rec * .35) / (rec * .65)) ** 2);
const isDead = k => ['shamble', 'fresh', 'spitter', 'butcher', 'bride'].includes(k);
function poseOf(u, time) {
  const dead = isDead(u.kind), set = dead ? POSE.dead : POSE.live, p = set.idle.slice(), b = Math.sin(time * 2.3 + u.id * 1.7), D = u.d || {};
  p[0] += b * .8; p[1] += b * .022; p[3] += b * .04; if (dead) { p[2] += Math.sin(time * 1.3 + u.id) * .12; p[3] += Math.sin(time * 1.9 + u.id) * .12; p[5] += Math.sin(time * 1.6 + u.id) * .14; }
  if (u.kind === 'knight' && u.state !== 'atk') p[11] = 2.5; if (u.kind === 'militia' || u.kind === 'crane') p[11] = 2.9;
  if (u.state === 'atk') { const a = u.kind === 'militia' || u.kind === 'crane' ? POSE.stab.atk : u.kind === 'footman' || u.kind === 'knight' ? POSE.slash.atk : set.atk; return strike(p, a, u.t, D.melee.wind, D.melee.rec); }
  if (u.state === 'shoot') return strike(p, set.shoot, u.t, D.gun.wind, D.gun.rec);
  if (u.state === 'run') {
    const fast = u.kind === 'mull' || u.kind === 'fen' || u.kind === 'fresh', q = u.dist / (fast ? 17 : u.kind === 'butcher' || u.kind === 'bride' ? 15 : 10.5), A = fast ? .85 : dead ? .42 : .6, leg = o => { const s = A * Math.sin(q + o); return [s, s - .1 - A * 1.1 * Math.max(0, Math.cos(q + o))]; };
    [p[7], p[8]] = leg(0); [p[9], p[10]] = leg(PI); p[0] += Math.abs(Math.cos(q)) * 3 - 1.5; p[1] += fast ? .2 : .05 * Math.sin(q); if (dead && !fast) { p[1] += .1 * Math.sin(q); p[2] += .14 * Math.sin(q + 1); } else { p[5] -= .4 * Math.sin(q); if (u.kind !== 'mull') p[3] += .2 * Math.sin(q); }
    if (u.kind === 'fresh') { p[1] = .7; p[3] = .9 + .6 * Math.sin(q); p[4] = p[3] + .3; p[5] = .9 - .6 * Math.sin(q); p[6] = p[5] + .3; } return p;
  }
  if (u.state === 'rise' || u.state === 'meet') return mixP(set.die, p, u.state === 'meet' ? 1 - clamp((u.t - 1.1) / 1.2) : ease(clamp(u.t / .9)));
  return (set[u.state] || p).slice();
}
const go = (p, a, l) => P(p.x + Math.sin(a) * l, p.y + Math.cos(a) * l);
function ik(a, t, l1, l2, bend) { const dx = t.x - a.x, dy = t.y - a.y, d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - .3), k = Math.atan2(dx, dy) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), e = go(a, k, l1); return [k, Math.atan2(t.x - e.x, t.y - e.y), e]; }

class Painter { // bakes and caches the parts for one style
  constructor(st) { this.st = st; this.kits = {}; }
  bake(list, z) { let b = [1e9, 1e9, -1e9, -1e9]; for (const [, p] of list) { const q = bounds(p); b = [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])]; } const pad = 7, w = b[2] - b[0] + pad * 2, h = b[3] - b[1] + pad * 2, cv = document.createElement('canvas'); cv.width = Math.ceil(w * z); cv.height = Math.ceil(h * z); const c = cv.getContext('2d'); c.scale(z, z); c.translate(pad - b[0], pad - b[1]); paint(c, list, this.st); return { cv, x: b[0] - pad, y: b[1] - pad, w, h }; }
  kit(kind, v = 0, z = this.z || 2) { const id = kind + v + z; if (!this.kits[id]) { const raw = KITS[kind](v), o = this.kits[id] = {}; for (const s in raw) o[s] = this.bake(raw[s], z); } return this.kits[id]; }
  part(c, s, x, y, a, k = 1, ky = k) { if (!s) return; c.save(); c.translate(x, y); c.rotate(a); if (k !== 1 || ky !== 1) c.scale(k, ky); c.drawImage(s.cv, s.x, s.y, s.w, s.h); c.restore(); }
  // Draws a posed figure with its feet at (0,0), facing +x. Returns joints for effects.
  figure(c, kind, p, o = {}) {
    const K = this.kit(kind, o.look || 0, o.z), T = this.st.tall || { leg: 1, arm: 1, torso: 1, wide: 1 }, short = kind === 'wren' || kind === 'butcher', tl = short ? 1 + (T.leg - 1) * .4 : T.leg, B = BONES[FRAME[kind]], th = B[0] * tl, sh = B[1] * tl, to = B[2] * T.torso, ua = B[3] * T.arm, fa = B[4] * T.arm, wd = B[5] * T.wide, hs = kind === 'butcher' ? Math.min(1, this.st.head * 1.15) : kind === 'wren' ? Math.max(.95, this.st.head) : this.st.head, hip = P(0, -(th + sh) + p[0]), top = P(hip.x + Math.sin(p[1]) * to, hip.y - Math.cos(p[1]) * to), sF = P(top.x + wd * .9, top.y + 6), sB = P(top.x - wd * 1.2, top.y + 6);
    const J = { hip, top, w: p[11] }, legs = [];
    for (const [a, b, dx] of [[p[7], p[8], wd * .75], [p[9], p[10], -wd * .75]]) { const r = P(hip.x + dx, hip.y); let k = a, s = b, kn = go(r, k, th), ft = go(kn, s, sh); if (ft.y > 0) { [k, s, kn] = ik(r, P(ft.x, 0), th, sh, 1); } legs.push([r, k, kn, s]); }
    let aF = [p[3], p[4]], aB = [p[5], p[6]]; const tool = o.tool === undefined ? 'tool' : o.tool, two = o.two ?? (kind === 'mull' || kind === 'militia' || kind === 'knight' || kind === 'crane');
    const eF = go(sF, aF[0], ua), hF = go(eF, aF[1], fa); J.hF = hF;
    const W = d => P(hF.x + Math.sin(p[11]) * d, hF.y + Math.cos(p[11]) * d); if (two && K[tool]) { const g = W(tool === 'gun' ? 20 : -20), r = ik(sB, g, ua, fa, -1); aB = [r[0], r[1]]; }
    const eB = go(sB, aB[0], ua), hB = go(eB, aB[1], fa); J.hB = hB; J.tip = W(tool === 'gun' ? 58 : kind === 'mull' ? 70 : kind === 'butcher' ? 58 : 60); J.base = W(22);
    const leg = ([r, a, kn, b]) => { this.part(c, K.th, r.x, r.y, -a, T.wide, tl); this.part(c, K.sh, kn.x, kn.y, -b, T.wide, tl); };
    if (K.back) this.part(c, K.back, hip.x, hip.y, p[1], T.wide, T.torso); this.part(c, K.ua, sB.x, sB.y, -aB[0], T.wide, T.arm); this.part(c, K.fa, eB.x, eB.y, -aB[1], T.wide, T.arm);
    if (kind === 'bride' || kind === 'quill') { leg(legs[1]); leg(legs[0]); } else { leg(legs[1]); leg(legs[0]); }
    if (o.strap && K[o.strap]) this.part(c, K[o.strap], top.x - 12, top.y + 18, -2.1, .8);
    this.part(c, K.torso, hip.x, hip.y, p[1], T.wide, T.torso); const ha = p[1] * .55 + p[2]; this.part(c, K.head, top.x, top.y + 2, ha, hs); J.head = P(top.x + Math.sin(ha) * 20 * hs, top.y - Math.cos(ha) * 20 * hs); J.face = P(J.head.x + 9 * Math.cos(ha) * hs, J.head.y + 4 + 9 * Math.sin(ha) * hs);
    if (kind === 'bowman' || (kind === 'fen' && tool === 'bow')) this.bow(c, hF, p[11] > 2 ? 0 : o.draw || 0); else if (K[tool]) this.part(c, K[tool], hF.x, hF.y, PI / 2 - p[11], kind === 'butcher' ? 1.05 : 1);
    this.part(c, K.ua, sF.x, sF.y, -aF[0], T.wide, T.arm); this.part(c, K.fa, eF.x, eF.y, -aF[1], T.wide, T.arm); if (K.shield) this.part(c, K.shield, hB.x + 8, hB.y, -.1);
    return J;
  }
  bow(c, h, draw) { const st = this.st; c.save(); c.translate(h.x + 2, h.y); const p = new Path2D(); p.moveTo(-11, -32); p.quadraticCurveTo(14, -13, 4, 0); p.quadraticCurveTo(14, 13, -11, 32); c.lineCap = 'round'; c.strokeStyle = st.key === 'painted' ? '#1d120b' : '#150c0a'; c.lineWidth = 5.4 + st.line * .5; c.stroke(p); c.strokeStyle = colour(st, 'bow'); c.lineWidth = 3.6; c.stroke(p); c.strokeStyle = colour(st, 'string'); c.lineWidth = 1; c.beginPath(); c.moveTo(-11, -32); c.lineTo(-11 - draw * 16, 0); c.lineTo(-11, 32); c.stroke(); if (draw > .1) { c.lineWidth = 2; c.beginPath(); c.moveTo(-11 - draw * 16, 0); c.lineTo(20 - draw * 8, 0); c.stroke(); } c.restore(); }
}

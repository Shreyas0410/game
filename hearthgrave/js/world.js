// Scenery: painted once per style into three long pictures (far, mid, near), then lit every frame by one shader.
const VH = 540, TOP = 150, LH = VH + TOP, YB = TOP + 426; // YB: where level ground sits in the near picture
const LAYER = { far: [1500, .08], mid: [2300, .4], near: [3400, 1] };
const SKY = { // night top, night horizon, day top, day horizon
  sketch: ['#6a6a6a', '#b4b4b4', '#a8a8a8', '#e4e4e4'],  shadow: ['#08131f', '#8aa39f', '#38424e', '#f0b670'],  painted: ['#0a121e', '#43586a', '#59686e', '#d0b184'], toon: ['#1d2a5c', '#6b7cc0', '#79c3ea', '#e4f0c4'], ink: ['#100809', '#6a2a1c', '#2a2220', '#b0743c'], fable: ['#050f1c', '#23647e', '#153a4e', '#8fc6c8'] };

// an arched opening: straight sides from yb up to ys, then a round head up to yt
const arch = (a, b, yb, ys, yt) => { const p = [[a, yb]]; for (let i = 0; i <= 10; i++) { const t = Math.PI * (1 - i / 10); p.push([(a + b) / 2 + Math.cos(t) * (b - a) / 2, ys - Math.sin(t) * (ys - yt) * .9]); } p.push([b, yb]); return L(p); };

function buildWorld(st, raid) {
  const R = rng(raid ? 91 : 33), rr = (a, b) => a + R() * (b - a), ch = a => a[Math.floor(R() * a.length)];
  const out = { far: [], mid: [], near: [] }; let into = out.near; const lights = [], flames = [];
  const put = (m, p) => into.push({ t: 'shape', m, p }), raw = f => into.push({ t: 'raw', f });
  const STONE = ['#6e6a62', '#7b766b', '#625f5a', '#85806f', '#5a5853'], WARM = ['#8a7a5e', '#94845f', '#7a6c55'];
  // individually drawn stones inside a clipped outline
  const stones = (clip, x0, y0, x1, y1, size, cols = STONE) => {
    const list = []; if (st.key === 'shadow') for (let y = y0, r = 0; y < y1; r++) { const h = size * .62; for (let x = x0 - rr(0, size); x < x1;) { const w = size * rr(1.1, 2.1), j = () => rr(-1.1, 1.1); list.push([shade(ch(cols), rr(.62, 1.12)), L([[x + 1 + j(), y + 1 + j()], [x + w - 1 + j(), y + 1 + j()], [x + w - 1 + j(), y + h - 1 + j()], [x + 1 + j(), y + h - 1 + j()]])]); x += w; } y += h; } else for (let y = y0, r = 0; y < y1; r++) { const h = size * rr(.62, .86); for (let x = x0 - rr(0, size); x < x1;) { const w = size * rr(.8, 1.65), j = () => rr(-size * .07, size * .07), g = 1.5; list.push([ch(cols), S([[x + g + j(), y + g + j()], [x + w * .5, y + g * .6 + j()], [x + w - g + j(), y + g + j()], [x + w - g * .6, y + h * .5], [x + w - g + j(), y + h - g + j()], [x + w * .5, y + h - g * .6 + j()], [x + g + j(), y + h - g + j()], [x + g * .6, y + h * .5]])]); x += w; } y += h; }
    raw(c => { c.save(); c.clip(clip); c.fillStyle = colour(st, '#24211f'); c.fillRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8); paint(c, list, st, R, 0); c.restore(); });
  };
  const wall = (x0, y0, x1, y1, size, cols) => stones(L([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), x0, y0, x1, y1, size, cols);
  const block = (x, y, w, h, cols = STONE) => put(ch(cols), S([[x, y + 2], [x + w * .5, y - 1], [x + w, y + 2], [x + w + 1, y + h * .5], [x + w, y + h], [x + w * .5, y + h + 1], [x, y + h], [x - 1, y + h * .5]]));
  const crenel = (x0, x1, y, w = 30) => { for (let x = x0; x < x1 - 6; x += w * 1.55) block(x, y - w * .72, Math.min(w, x1 - x), w * .74); for (let x = x0; x < x1; x += w * 1.1) block(x, y, Math.min(w * 1.08, x1 - x), 11); };
  const dark = (x0, y0, x1, y1, a) => raw(c => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, 'rgba(8,8,14,0)'); g.addColorStop(1, `rgba(8,8,14,${a})`); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); });
  const torch = (x, y) => { put('ironD', L([[x - 2, y], [x + 2, y], [x + 1.4, y + 20], [x - 1.4, y + 20]])); put('iron', L([[x - 6, y - 4], [x + 6, y - 4], [x + 3, y + 5], [x - 3, y + 5]])); flames.push([x, y - 4, 9]); lights.push([x, y - 6, 190, .95]); };
  const flags = (x0, x1, y0, y1, cols) => wall(x0, y0, x1, y1, 46, cols);
  const tree = (x, y, h, lean = 0, m = '#3a332c') => { const limbD = (x, y, a, l, w, d) => { const nx = x + Math.sin(a) * l, ny = y - Math.cos(a) * l, px = Math.cos(a), py = Math.sin(a); put(m, L([[x - px * w, y - py * w], [nx - px * w * .6, ny - py * w * .6], [nx + px * w * .6, ny + py * w * .6], [x + px * w, y + py * w]])); if (d) for (let i = 0; i < (d > 2 ? 3 : 2); i++) limbD(nx, ny, a + rr(-.9, .9), l * rr(.55, .78), w * .6, d - 1); }; limbD(x, y, lean, h * .34, h * .045, 4); };
  const ground = (x0, x1, cols) => raw(c => { const g = c.createLinearGradient(0, YB - 34, 0, LH); g.addColorStop(0, colour(st, shade(cols[0], 1.1))); g.addColorStop(.35, colour(st, cols[0])); g.addColorStop(1, colour(st, shade(cols[0], .4))); c.fillStyle = g; c.fillRect(x0, YB - 34, x1 - x0, LH); const n = st.key === 'toon' ? 90 : 1500; for (let i = 0; i < n * (x1 - x0) / 1600; i++) { const x = rr(x0, x1), y = YB - 30 + R() ** 1.2 * 140, l = rr(5, 34); c.globalAlpha = st.key === 'toon' ? .6 : rr(.1, .4); c.strokeStyle = colour(st, shade(ch(cols), R() < .5 ? .6 : 1.2)); c.lineWidth = st.key === 'toon' ? 4 : rr(1, 5); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l * .5, y + rr(-2, 2), x + l, y); c.stroke(); } c.globalAlpha = 1; });
  const pebbles = (x0, x1, n) => { for (let i = 0; i < n; i++) { const x = rr(x0, x1), y = R() < .5 ? rr(YB - 28, YB - 14) : rr(YB + 46, YB + 90), r = rr(2, 6); put(ch(STONE), S([[x - r, y], [x - r * .5, y - r * .8], [x + r * .6, y - r * .7], [x + r, y], [x, y + r * .4]])); } };
  const roof = (pts, m, rows) => { const p = L(pts), b = bounds(p); raw(c => { paint(c, [[m, p]], st, R); c.save(); c.clip(p); const list = []; for (let i = 0; i < rows; i++) { const y = b[1] + (b[3] - b[1]) * (i + .2) / rows; for (let x = b[0] - 6; x < b[2]; x += rr(9, 15)) list.push([shade(PAL[m] || m, rr(.75, 1.2)), S([[x, y - 5], [x + 12, y - 5], [x + 13, y + (b[3] - b[1]) / rows + 3], [x + 6, y + (b[3] - b[1]) / rows + 6], [x - 1, y + (b[3] - b[1]) / rows + 2]])]); } paint(c, list, st, R, 0); c.restore(); }); };
  const grave = x => { const h = rr(22, 40), w = rr(17, 25), y = YB - rr(14, 26), k = rr(-4, 4); put(ch(STONE), S([[x, y], [x + k, y - h * .7], [x + w * .25 + k, y - h], [x + w * .75 + k, y - h], [x + w + k, y - h * .7], [x + w, y]])); put('#4a4640', L([[x + 5 + k, y - h * .6], [x + w - 5 + k, y - h * .62], [x + w - 5 + k, y - h * .55], [x + 5 + k, y - h * .53]])); put('#4a3a28', S([[x - 14, y + 5], [x - 4, y - 3], [x + w + 4, y - 3], [x + w + 14, y + 5], [x + w * .5, y + 9]])); };

  // ---- far and mid
  if (st.key === 'shadow') { // ranks of ruined spires dissolving into mist
    const spires = (layer, w, y, h, n, m) => { into = layer; const pts = [[0, LH]]; for (let x = 0; x <= w; x += 24) pts.push([x, y + Math.sin(x * .008 + y) * 26 + rr(-5, 5)]); pts.push([w, LH]); put(m, L(pts)); for (let i = 0; i < n; i++) { const x = w * (i + rr(.1, .9)) / n, b = y + 30, q = rr(.45, 1) * h, t = rr(12, 30) * h / 190; if (R() < .55) { put(m, L([[x - t, b], [x - t * .9, b - q * .62], [x - t * 1.2, b - q * .62], [x - t * 1.2, b - q * .67], [x - t * .75, b - q * .67], [x, b - q * 1.25], [x + t * .75, b - q * .67], [x + t * 1.2, b - q * .67], [x + t * 1.2, b - q * .62], [x + t * .9, b - q * .62], [x + t, b]])); if (R() < .5) put(m, L([[x + t * .6, b], [x + t * .6, b - q * .4], [x + t * 1.5, b - q * .56], [x + t * 2.4, b - q * .4], [x + t * 2.4, b]])); } else { put(m, L([[x - t, b], [x - t, b - q * .5], [x - t * .4, b - q * .56], [x, b - q * .42], [x + t * .5, b - q * .6], [x + t * 1.3, b - q * .38], [x + t * 1.4, b]])); } } };
    spires(out.far, 1500, 500, 190, 9, raid ? '#8a7a6a' : '#9fb3b2'); spires(out.far, 1500, 530, 130, 14, raid ? '#5a4a42' : '#6d8488'); spires(out.mid, 2300, 520, 230, 9, raid ? '#3a302c' : '#4a5c64'); into = out.mid; for (let i = 0; i < 9; i++) tree(rr(0, 2300), 560, rr(150, 290), rr(-.15, .15), raid ? '#1a1614' : '#26323a');
  } else {
  into = out.far; { const far = raid ? '#74808a' : '#33424e', pts = [[0, LH]]; for (let x = 0; x <= 1500; x += 50) pts.push([x, 470 + Math.sin(x * .011) * 46 - Math.abs(Math.sin(x * .0047)) * 120 + rr(-8, 8)]); pts.push([1500, LH]); put(far, L(pts)); }
  into = out.mid; { const hill = raid ? '#6a6a52' : '#2c3a3a', pts = [[0, LH]]; for (let x = 0; x <= 2300; x += 60) pts.push([x, 520 + Math.sin(x * .006) * 18 + rr(-5, 5)]); pts.push([2300, LH]); put(hill, L(pts));
    for (let i = 0; i < 46; i++) { const x = rr(0, 2300), h = rr(60, 130), y = 535 + rr(0, 20); if (R() < .6) for (let k = 0; k < 3; k++) put(raid ? '#5b6a4a' : '#223332', L([[x - h * (.3 - k * .07), y - h * k * .26], [x, y - h * (.5 + k * .25)], [x + h * (.3 - k * .07), y - h * k * .26]])); else { const w = rr(40, 70), hh = rr(40, 70); put(raid ? '#8a7a62' : '#33383a', L([[x, y], [x, y - hh], [x + w, y - hh], [x + w, y]])); put(raid ? '#7a4a38' : '#262c30', L([[x - 6, y - hh], [x + w * .5, y - hh - w * .55], [x + w + 6, y - hh]])); if (!raid && R() < .3) put('ghost', L([[x + w * .3, y - hh * .6], [x + w * .5, y - hh * .6], [x + w * .5, y - hh * .3], [x + w * .3, y - hh * .3]])); } } }
  }
  into = out.near;

  if (raid) { // ---- the town street
    const houses = [[40, 210, 250], [280, 190, 300], [500, 230, 240], [770, 180, 320], [980, 240, 260], [1250, 200, 310], [1480, 230, 250], [1740, 190, 330], [1960, 250, 270], [2240, 200, 300], [2470, 220, 250]];
    houses.forEach(([x, w, h], i) => {
      const y = YB - 26, t = y - h, pl = ch(['#c9b48c', '#b9a27c', '#a89a86', '#c0a07a']); wall(x, y - 60, x + w, y, 26); put(pl, L([[x, y - 60], [x, t + 60], [x + w, t + 60], [x + w, y - 60]]));
      for (const q of [0, .33, .66, 1]) put('woodD', L([[x + w * q - 5, t + 58], [x + w * q + 5, t + 58], [x + w * q + 5, y - 58], [x + w * q - 5, y - 58]])); for (const q of [t + 60, (t + y) / 2, y - 64]) put('wood', L([[x - 6, q - 5], [x + w + 6, q - 5], [x + w + 6, q + 5], [x - 6, q + 5]])); put('woodD', L([[x + 4, (t + y) / 2], [x + w * .33, t + 62], [x + w * .33 + 7, t + 66], [x + 12, (t + y) / 2 + 2]]));
      roof([[x - 16, t + 62], [x + w * .5, t - 26 - (i % 3) * 16], [x + w + 16, t + 62]], i % 2 ? '#8a4a38' : '#5a5f6a', 6);
      const win = (wx, wy) => { put('woodD', L([[wx - 17, wy - 21], [wx + 17, wy - 21], [wx + 17, wy + 21], [wx - 17, wy + 21]])); put(R() < .25 ? 'ember' : 'black', L([[wx - 12, wy - 16], [wx + 12, wy - 16], [wx + 12, wy + 16], [wx - 12, wy + 16]])); put('wood', L([[wx - 1.5, wy - 16], [wx + 1.5, wy - 16], [wx + 1.5, wy + 16], [wx - 1.5, wy + 16]])); if (R() < .5) put('wood', L([[wx - 20, wy - 8], [wx + 20, wy + 4], [wx + 19, wy + 10], [wx - 21, wy - 2]])); }; win(x + w * .18, t + 96); win(x + w * .82, t + 96); if (h > 280) win(x + w * .5, t + 96);
      const dx = x + w * .5; put('woodD', L([[dx - 23, y], [dx - 23, y - 62], [dx, y - 72], [dx + 23, y - 62], [dx + 23, y]])); put('wood', L([[dx - 17, y], [dx - 17, y - 57], [dx, y - 65], [dx + 17, y - 57], [dx + 17, y]])); if (i % 2) { put('blood', L([[dx - 14, y - 50], [dx - 10, y - 53], [dx + 14, y - 18], [dx + 10, y - 14]])); put('blood', L([[dx + 11, y - 53], [dx + 15, y - 49], [dx - 9, y - 14], [dx - 14, y - 18]])); }
    });
    wall(2720, YB - 380, 3060, YB - 24, 32, WARM); roof([[2700, YB - 374], [2890, YB - 520], [3080, YB - 374]], '#5a5f6a', 8); put('white', O(2890, YB - 320, 34)); put('ironD', L([[2888, YB - 320], [2892, YB - 320], [2891, YB - 346], [2889, YB - 346]])); put('ironD', L([[2889, YB - 322], [2908, YB - 312], [2907, YB - 309], [2888, YB - 318]])); put('black', arch(2850, 2930, YB - 24, YB - 130, YB - 170)); for (const x of [2770, 3010]) torch(x, YB - 150);
    flags(0, 3400, YB - 28, YB + 62, ['#7a7468', '#857d6c', '#6c675e', '#8c8676']); dark(0, YB + 20, 3400, LH, .75); wall(0, YB + 62, 3400, LH, 30, ['#5a554c', '#4e4a44']); dark(0, YB + 40, 3400, LH, .8);
    for (const x of [470, 1440, 2210]) { put('woodD', L([[x, YB - 18], [x, YB - 84], [x + 6, YB - 84], [x + 6, YB - 18]])); put('woodD', L([[x + 84, YB - 18], [x + 84, YB - 84], [x + 90, YB - 84], [x + 90, YB - 18]])); for (let k = 0; k < 6; k++) put(k % 2 ? 'white' : 'ragR', L([[x - 8 + k * 17, YB - 106], [x + 9 + k * 17, YB - 106], [x + 11 + k * 18, YB - 78], [x - 10 + k * 18, YB - 78]])); put('wood', L([[x - 2, YB - 46], [x + 92, YB - 46], [x + 92, YB - 36], [x - 2, YB - 36]])); }
    for (const x of [360, 1170, 2060]) torch(x, YB - 110); pebbles(0, 3300, 30);
  } else { // ---- the fortress
    const Y1 = YB - 170, Y2 = YB - 85;
    // yard wall and wall-walk
    wall(930, YB - 232, 2080, YB - 24, 34); crenel(930, 2080, YB - 236, 34); dark(930, YB - 110, 2080, YB - 24, .55);
    // middle terrace wall, chapel
    wall(420, Y2 - 150, 960, Y2 - 18, 32); crenel(420, 960, Y2 - 154, 32);
    { const x = 700, y = Y2 - 18; wall(x - 92, y - 170, x + 92, y, 26, WARM); roof([[x - 112, y - 164], [x, y - 262], [x + 112, y - 164]], '#4d5a66', 6); put('gold', L([[x - 2.5, y - 300], [x + 2.5, y - 300], [x + 2.5, y - 258], [x - 2.5, y - 258]])); put('gold', L([[x - 12, y - 290], [x + 12, y - 290], [x + 12, y - 285], [x - 12, y - 285]])); put('woodD', O(x, y - 168, 27)); for (let k = 0; k < 8; k++) { const a = k * PI / 4; put(k % 2 ? 'ember' : 'emberH', S([[x + Math.cos(a) * 6, y - 168 + Math.sin(a) * 6], [x + Math.cos(a - .28) * 21, y - 168 + Math.sin(a - .28) * 21], [x + Math.cos(a + .28) * 21, y - 168 + Math.sin(a + .28) * 21]])); } put('woodD', arch(x - 30, x + 30, y, y - 70, y - 108)); put('black', arch(x - 23, x + 23, y, y - 66, y - 97)); lights.push([x, y - 160, 170, .7]); torch(x - 62, y - 70); torch(x + 62, y - 70); }
    // the tower
    wall(-10, 0, 262, Y1 - 16, 38); crenel(236, 430, Y1 - 92, 34); wall(262, Y1 - 84, 430, Y1 - 16, 32); dark(-10, 60, 262, Y1 - 16, .35);
    put('woodD', arch(84, 172, Y1 - 16, Y1 - 92, Y1 - 138)); put('wood', arch(92, 164, Y1 - 16, Y1 - 88, Y1 - 126)); for (const q of [-44, -80]) put('iron', L([[94, Y1 + q], [162, Y1 + q], [162, Y1 + q + 7], [94, Y1 + q + 7]])); put('brass', O(150, Y1 - 60, 4));
    put('woodD', arch(96, 160, Y1 - 176, Y1 - 214, Y1 - 246)); put('emberH', arch(103, 153, Y1 - 180, Y1 - 212, Y1 - 236)); put('woodD', L([[126, Y1 - 236], [130, Y1 - 236], [130, Y1 - 180], [126, Y1 - 180]])); lights.push([128, Y1 - 205, 210, 1.1]); torch(62, Y1 - 84); torch(196, Y1 - 84); torch(350, Y1 - 60);
    // forge: plank back, furnace, thatch
    { const x = FORGE_X, y = YB - 24; for (let k = 0; k < 11; k++) put(k % 2 ? 'wood' : 'woodD', L([[x - 128 + k * 22, y - 126], [x - 107 + k * 22, y - 126], [x - 107 + k * 22, y], [x - 128 + k * 22, y]])); wall(x + 36, y - 130, x + 120, y, 22, WARM); put('black', arch(x + 50, x + 106, y - 12, y - 62, y - 84)); put('ember', S([[x + 54, y - 13], [x + 60, y - 42], [x + 70, y - 30], [x + 80, y - 56], [x + 90, y - 32], [x + 100, y - 40], [x + 102, y - 13]])); lights.push([x + 78, y - 30, 230, 1.25]);
      for (const [a, b] of [[-112, -70], [-112, -96], [-86, -82]]) put('steelD', L([[x + a, y + b], [x + a + 5, y + b], [x + a + 5, y + b + 36], [x + a, y + b + 36]])); for (const q of [-132, 126]) put('woodD', L([[x + q, y - 150], [x + q + 11, y - 150], [x + q + 11, y + 8], [x + q, y + 8]]));
      const th = L([[x - 168, y - 122], [x - 96, y - 208], [x + 104, y - 212], [x + 172, y - 118], [x + 120, y - 108], [x, y - 104], [x - 120, y - 110]]); raw(c => { paint(c, [['straw', th]], st, R); c.save(); c.clip(th); const list = []; for (let r = 0; r < 6; r++) for (let k = 0; k < 44; k++) { const px = x - 170 + k * 8 + rr(-3, 3), py = y - 216 + r * 18; list.push([ch(['#c9a552', '#b08c40', '#dcb964', '#977434']), S([[px, py], [px + 6, py], [px + 8 + (px - x) * .02, py + 26], [px + 3, py + 31], [px - 1, py + 24]])]); } paint(c, list, st, R, 0); c.restore(); });
      put('woodD', L([[x - 34, y - 2], [x + 14, y - 2], [x + 10, y + 12], [x - 30, y + 12]])); }
    // gatehouse
    wall(2050, YB - 400, 2230, YB - 24, 36); crenel(2040, 2240, YB - 404, 36); put('black', arch(2076, 2204, YB - 22, YB - 150, YB - 212)); for (let k = 0; k < 9; k++) { const a = PI + k * PI / 8; block(2140 + Math.cos(a) * 72 - 13, YB - 148 + Math.sin(a) * 70 - 10, 26, 20, WARM); } torch(2062, YB - 170); torch(2220, YB - 170); for (const x of [1120, 1640, 1860]) torch(x, YB - 120);
    for (const x of [1560, 1960]) { put('ragR', L([[x, YB - 214], [x + 44, YB - 214], [x + 44, YB - 128], [x + 22, YB - 108], [x, YB - 128]])); put('gold', S([[x + 22, YB - 192], [x + 32, YB - 172], [x + 26, YB - 150], [x + 18, YB - 150], [x + 12, YB - 172]])); }
    // graveyard beyond the wall
    for (const [x, h, k] of [[2360, 280, .1], [2820, 320, -.12], [3180, 300, .1]]) tree(x, YB - 18, h, k);
    for (let x = 2290; x < 3380; x += 24) { if (R() < .18) continue; const h = rr(38, 54); put('ironD', L([[x, YB - 24], [x, YB - h - 24], [x + 2, YB - h - 32], [x + 4, YB - h - 24], [x + 4, YB - 24]])); } put('ironD', L([[2290, YB - 62], [3380, YB - 62], [3380, YB - 58], [2290, YB - 58]]));
    ground(1005, 2230, ['#86694a', '#78603f', '#6a5238']); ground(2226, 3400, ['#5b5a40', '#4c4e36', '#66604a']); for (let x = 2310; x < 3360; x += rr(52, 96)) grave(x);
    // terraces: floors, then their front faces
    flags(-10, 432, Y1 - 18, Y1 + 46, WARM); flags(538, 904, Y2 - 18, Y2 + 46);
    const step = (x0, x1, ya, yb) => { const n = 6; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, y = ya + (yb - ya) * (i + 1) / n; put('#9a9382', L([[a, y - 18], [b + 2, y - 18], [b + 26, y + 46], [a + 24, y + 46]])); put('#5d5952', L([[a - 2, y - 18 - (yb - ya) / n], [a + 4, y - 18 - (yb - ya) / n], [a + 28, y + 46], [a + 22, y + 46 - (yb - ya) / n]])); } };
    wall(-10, Y1 + 44, 458, LH, 40); step(430, 540, Y1, Y2); wall(452, Y2 + 44, 930, LH, 38); step(900, 1010, Y2, YB); dark(-10, YB, 1030, LH, .6);
    const cap = (x0, x1, y) => { for (let x = x0; x < x1; x += 62) block(x, y, 58, 26); }; cap(-10, 420, Y1 + 34); cap(566, 890, Y2 + 34);
    wall(1036, YB + 60, 2240, LH, 34); dark(1000, YB + 44, 3400, LH, .7); pebbles(1040, 3380, 60);
    put('#6e6a62', S([[1690, YB - 12], [1690, YB - 50], [1724, YB - 58], [1758, YB - 50], [1758, YB - 12], [1724, YB - 4]])); put('black', O(1724, YB - 50, 28, 7)); for (const q of [1688, 1754]) put('woodD', L([[q, YB - 50], [q + 6, YB - 50], [q + 6, YB - 112], [q, YB - 112]])); roof([[1676, YB - 104], [1724, YB - 136], [1772, YB - 104]], '#7a4a38', 3);
    for (const [x, y] of [[1496, -16], [1526, -14], [1510, -44], [1014, -12], [1962, -14]]) { put('wood', S([[x - 14, YB + y], [x - 17, YB + y - 16], [x - 13, YB + y - 32], [x + 13, YB + y - 32], [x + 17, YB + y - 16], [x + 14, YB + y]])); for (const q of [-8, -26]) put('iron', L([[x - 16, YB + y + q], [x + 16, YB + y + q], [x + 16, YB + y + q + 3.4], [x - 16, YB + y + q + 3.4]])); }
  }
  return { out, lights, flames };
}

function bakeLayer(name, items, st, raid, scale) {
  const [w] = LAYER[name], cv = document.createElement('canvas'), c = cv.getContext('2d'), R = rng(5); cv.width = Math.round(w * scale); cv.height = Math.round(LH * scale); c.scale(scale, scale);
  if (name === 'far') {
    const [a, b, d, e] = SKY[st.key], g = c.createLinearGradient(0, 60, 0, 520); g.addColorStop(0, raid ? d : a); g.addColorStop(1, raid ? e : b); c.fillStyle = g; c.fillRect(0, 0, w, LH);
    if (st.key === 'shadow') { c.globalAlpha = 1; } if (st.key !== 'toon') for (let i = 0; i < 260; i++) { c.globalAlpha = .03 + R() * .06; c.fillStyle = R() < .5 ? shade(raid ? e : b, 1.25) : raid ? d : a; c.beginPath(); c.ellipse(R() * w, 60 + R() * 420, 50 + R() * 150, 6 + R() * 22, -.1, 0, 7); c.fill(); } else for (let i = 0; i < 14; i++) { const x = R() * w, y = 180 + R() * 200; c.globalAlpha = raid ? .8 : .2; c.fillStyle = raid ? '#fff' : '#8b9be0'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + k * 24, y - (k % 2) * 12, 20, 0, 7); c.fill(); } }
    c.globalAlpha = 1; if (!raid) { for (let i = 0; i < 90; i++) { c.globalAlpha = .3 + R() * .6; c.fillStyle = '#fff'; c.fillRect(R() * w, R() * 330, 1.6, 1.6); } c.globalAlpha = 1; const m = c.createRadialGradient(560, 250, 30, 560, 250, 260); m.addColorStop(0, st.key === 'ink' ? 'rgba(255,140,80,.5)' : 'rgba(220,235,255,.5)'); m.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = m; c.fillRect(300, 0, 520, 520); if (st.key === 'shadow') { const q = c.createRadialGradient(560, 250, 60, 560, 250, 420); q.addColorStop(0, 'rgba(236,236,205,.62)'); q.addColorStop(.3, 'rgba(190,210,196,.26)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(100, 0, 920, LH); c.fillStyle = '#f4f1dc'; c.beginPath(); c.arc(560, 250, 74, 0, 7); c.fill(); } else paint(c, [[st.key === 'ink' ? '#f2b184' : '#e6e8dc', O(560, 250, 62)]], st, R); for (const [x, y, r] of [[-18, -14, 12], [20, 12, 16], [6, -32, 8], [-24, 22, 8]]) { c.globalAlpha = .16; c.fillStyle = '#45505a'; c.beginPath(); c.arc(560 + x, 250 + y, r, 0, 7); c.fill(); } c.globalAlpha = 1; }
  }
  let run = []; const flush = () => { if (run.length) { paint(c, run, st, R, name === 'near' ? .5 : 0); run = []; } };
  for (const it of items) if (it.t === 'shape') { run.push([it.m, it.p]); flush(); } else it.f(c); flush(); return cv;
}

const VERT = `#version 300 es
in vec2 a; uniform vec2 uView; out vec2 vP; void main(){ vP=vec2(a.x*.5+.5,.5-a.y*.5)*uView; gl_Position=vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; uniform sampler2D uFar,uMid,uNear,uAct,uEmi; uniform vec2 uView,uShake; uniform vec2 uCam; uniform float uT,uFlash,uDay,uHurt,uFloor; uniform int uStyle,uN; uniform vec4 uL[18]; uniform vec3 uLC[18]; in vec2 vP; out vec4 o;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.5+n(p*2.1+7.)*.3+n(p*4.3+3.)*.2; }
vec4 lay(sampler2D s,float par,float w,vec2 p){ return texture(s,vec2((p.x+uCam.x*par)/w,(p.y+150.-uCam.y*mix(.25,1.,par))/690.)); }
vec3 light(vec2 p,out vec2 dir){ vec3 c=vec3(0); dir=vec2(0); for(int i=0;i<uN;i++){ vec2 d=uL[i].xy-p; float q=length(d*vec2(1.,.8))/uL[i].z; float f=pow(max(0.,1.-q),1.7)*uL[i].w; c+=uLC[i]*f; dir+=d/(length(d)+1.)*f; } dir=length(dir)>.001?normalize(dir):vec2(.5,-.8); return c/(1.+.22*max(c.r,c.g)); }
void main(){ vec2 p=vP+uShake, dir; vec3 li=light(p,dir); float gx=p.x+uCam.x;
  vec3 amb,fog,key; float gain,fa;
  if(uStyle==0){ amb=vec3(.40,.47,.58); fog=vec3(.24,.32,.40); gain=1.35; fa=.5; key=vec3(.30,.42,.55); }
  else if(uStyle==1){ amb=vec3(.74,.76,.90); fog=vec3(.42,.50,.78); gain=.62; fa=.22; key=vec3(.25,.3,.4); }
  else if(uStyle==2){ amb=vec3(.60,.50,.50); fog=vec3(.30,.13,.09); gain=1.45; fa=.42; key=vec3(.5,.22,.12); }
  else if(uStyle==4){ amb=vec3(.80,1.02,1.18); fog=vec3(.27,.40,.44); gain=3.7; fa=.62; key=vec3(.55,.72,.74); }
  else { amb=vec3(.46,.62,.78); fog=vec3(.14,.42,.54); gain=1.0; fa=.8; key=vec3(.35,.65,.8); }
  if(uStyle==4){ amb=mix(amb,vec3(2.1,1.7,1.4),uDay*.85); fog=mix(fog,vec3(.86,.60,.34),uDay); key=mix(key,vec3(1.,.66,.34),uDay); } else {
  amb=mix(amb,vec3(uStyle==3?.78:.92,uStyle==2?.78:.90,uStyle==2?.68:.84),uDay*.85); fog=mix(fog,uStyle==3?vec3(.45,.68,.70):vec3(.72,.66,.54),uDay); }
  vec3 c=lay(uFar,.08,1500.,p).rgb;
  vec4 m=uStyle==3?(lay(uMid,.4,2300.,p)+lay(uMid,.4,2300.,p+vec2(4.,2.))+lay(uMid,.4,2300.,p-vec2(4.,1.))+lay(uMid,.4,2300.,p+vec2(-1.,4.)))*.25:lay(uMid,.4,2300.,p);
  float gy=p.y-uCam.y; float f1=fbm(vec2(gx*.004-uT*.02,gy*.012)); c=mix(c,fog,smoothstep(160.,430.,gy)*fa*f1*1.3); c=c*(1.-m.a)+m.rgb*(uStyle==4?vec3(1.):amb*1.05+li*.1); c=mix(c,fog,smoothstep(250.,430.,gy)*fa*f1*1.5);
  vec4 ne=lay(uNear,1.,3400.,p); c=c*(1.-ne.a)+ne.rgb*(amb+li*gain);
  if(uStyle==4){ // lit haze hangs between the walls and the fighters, so dark figures always read
    float fl=430.-uFloor; float hz=smoothstep(fl-330.,fl-40.,gy)*(1.-smoothstep(fl-26.,fl+6.,gy)); float nz=.55+.75*fbm(vec2(gx*.0045-uT*.035,gy*.013+uT*.01)); c=mix(c,fog*(.72+.1*uDay)+li*vec3(.50,.40,.28),hz*nz*(.42+.2*uDay));
    vec2 mp=vec2(560.-uCam.x*.08,100.+uCam.y*.3); vec2 dv=p-mp; float an=atan(dv.y,dv.x); float sh=n(vec2(an*7.,uT*.06))*.65+n(vec2(an*17.,uT*.1+5.))*.35; float oc=0.; for(int i=1;i<9;i++) oc+=lay(uNear,1.,3400.,mix(p,mp,float(i)/9.)).a; c+=mix(vec3(.62,.72,.66),vec3(1.,.66,.34),uDay)*smoothstep(.5,.85,sh)*smoothstep(1000.,60.,length(dv))*smoothstep(40.,260.,length(dv))*smoothstep(-.1,.5,dv.y/(length(dv)+1.))*(1.-oc/8.)*.15; }
  vec4 a=texture(uAct,p/uView); float e=1.-texture(uAct,(p+dir*2.6)/uView).a, mr=1.-texture(uAct,(p+vec2(1.8,-2.2))/uView).a;
  c=c*(1.-a.a)+a.rgb*(uStyle==4?mix(vec3(.85,1.,1.1),vec3(1.25,1.05,.9),uDay)+li*1.35:amb*(uStyle==2?1.5:1.12)+li*gain*.62);
  if(uStyle==4){ float e2=1.-texture(uAct,(p+dir*1.5)/uView).a; float m2=1.-texture(uAct,(p+vec2(-1.1,-1.5))/uView).a; c+=smoothstep(.62,.98,a.a)*(e2*li*vec3(1.3,1.05,.8)+m2*key*.7); } if(uStyle==2){ float d=max(max(texture(uAct,(p+vec2(2.6,0.))/uView).a,texture(uAct,(p-vec2(2.6,0.))/uView).a),max(texture(uAct,(p+vec2(0.,2.6))/uView).a,texture(uAct,(p-vec2(0.,2.6))/uView).a)); c+=(1.-a.a)*smoothstep(.5,1.,d)*vec3(.34,.17,.10)*(1.-uDay); }
  c+=a.a*(e*li*(uStyle==1?.12:.5)+mr*key*(uStyle==1?.1:.42)*(1.-uDay*.6));
  c+=texture(uEmi,p/uView).rgb;
  if(uStyle==4){ vec3 b=vec3(0); for(int i=0;i<8;i++){ float an=float(i)*.785; vec2 d=vec2(cos(an),sin(an)); b+=texture(uEmi,(p+d*9.)/uView).rgb+texture(uEmi,(p+d*22.)/uView).rgb*.7; } c+=b*.085; }
  float f3=fbm(vec2(gx*.006+uT*.05,p.y*.02)); c=mix(c,fog+li*.22,smoothstep(390.,540.,p.y)*f3*fa*.7);
  c+=uFlash*vec3(1.,.85,.6); vec2 v=vP/uView-.5; float vg=dot(v,v);
  if(uStyle==0){ c=1.-exp(-c*1.55); c=mix(c,c*c*(3.-2.*c),.45); c=mix(c*vec3(.9,.98,1.12),c*vec3(1.1,1.,.88),smoothstep(.12,.6,dot(c,vec3(.33)))); c*=1.-vg*.9; c+=(h(p+uT)-.5)*.02; }
  else if(uStyle==4){ c=1.-exp(-c*1.5); c=mix(c,c*c*(3.-2.*c),.55); c*=1.-vg*1.25; c+=(h(p+uT)-.5)*.022; for(int i=0;i<3;i++){ vec2 q=vec2(gx*(.012+.008*float(i))+uT*.12,p.y*.02-uT*.07*float(i+1)); vec2 r=floor(q),ce=vec2(h(r),h(r+9.)); c+=vec3(1.,.62,.28)*smoothstep(.035,0.,length(fract(q)-ce))*.8*step(.66,h(r+3.)); } }
  else if(uStyle==1){ c=min(c,1.); c*=1.-vg*.4; }
  else if(uStyle==2){ c=1.-exp(-c*1.5); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,.82); c=smoothstep(.03,.92,c); c*=1.-vg*1.5; c+=(h(floor(p*1.5)+floor(uT*9.))-.5)*.035; }
  else { c=1.-exp(-c*1.5); float g=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(g)*vec3(.72,1.04,1.22),.42*(1.-smoothstep(.1,.6,c.r-c.b))); for(int i=0;i<3;i++){ vec2 q=vec2(gx*(.02+.01*float(i))+uT*.15,p.y*.03-uT*.1*float(i+1)); vec2 r=floor(q); vec2 ce=vec2(h(r),h(r+9.)); float d=length((fract(q)-ce)*vec2(1.,.7)); c+=vec3(.55,.85,.95)*smoothstep(.07,0.,d)*.35*step(.6,h(r+3.)); } c*=1.-vg*1.3; }
  c=mix(c,vec3(.55,.03,.02),uHurt*smoothstep(.12,.5,vg+.06*n(vP*.03))); o=vec4(c,1.); }`;

class Gfx {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: !!window.KEEP }); if (!gl) throw Error('This game needs WebGL 2, which this browser does not offer.');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const p = this.p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p); const loc = {}; this.u = n => loc[n] ??= gl.getUniformLocation(p, n);
    this.tex = {}; this.act = document.createElement('canvas'); this.emi = document.createElement('canvas'); this.ac = this.act.getContext('2d'); this.ec = this.emi.getContext('2d');
  }
  up(name, unit, src) { const gl = this.gl; this.tex[name] ??= gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.tex[name]); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); }
  use(st, raid) { const id = st.key + raid; if (this.scene === id) return; this.scene = id; this.st = st; const w = this.world = buildWorld(st, raid), s = Math.min(1.2, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) / 3400); ['far', 'mid', 'near'].forEach((n, i) => this.up(n, i, bakeLayer(n, w.out[n], st, raid, n === 'near' ? s : 1))); w.out = null; }
  size(vw, h) { this.vw = vw; this.cv.height = h; this.cv.width = Math.round(h * vw / VH); this.S = clamp(h / VH, 1, 1.5); this.act.width = Math.round(vw * this.S); this.act.height = VH * this.S; this.emi.width = Math.round(vw * .6); this.emi.height = VH * .6; }
  begin() { for (const [c, k] of [[this.ac, this.S], [this.ec, .6]]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(k, 0, 0, k, 0, 0); } this.ec.globalCompositeOperation = 'lighter'; }
  render(o) {
    const gl = this.gl, u = this.u; this.up('act', 3, this.act); this.up('emi', 4, this.emi); gl.viewport(0, 0, this.cv.width, this.cv.height); ['Far', 'Mid', 'Near', 'Act', 'Emi'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[n.toLowerCase()]); gl.uniform1i(u('u' + n), i); });
    const L = o.lights.filter(l => l[0] > -420 && l[0] < this.vw + 420).slice(0, 18); gl.uniform2f(u('uView'), this.vw, VH); gl.uniform2f(u('uShake'), ...(o.shake || [0, 0])); gl.uniform2f(u('uCam'), o.cam, o.camY); gl.uniform1f(u('uT'), o.t % 1000); gl.uniform1f(u('uFlash'), o.flash || 0); gl.uniform1f(u('uDay'), o.day || 0); gl.uniform1f(u('uHurt'), o.hurt || 0); gl.uniform1f(u('uFloor'), o.floor || 0); gl.uniform1i(u('uStyle'), { painted: 0, toon: 1, sketch: 1, ink: 2, fable: 3, shadow: 4 }[this.st.key]); gl.uniform1i(u('uN'), L.length);
    if (L.length) { gl.uniform4fv(u('uL'), L.flatMap(l => l.slice(0, 4))); gl.uniform3fv(u('uLC'), L.flatMap(l => l[4] || [1, .66, .32])); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// Skeleton, poses and costume shapes. Shared by every art style, so design and animation are identical.
const PI = Math.PI, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - t) ** 3;
// pose: hipX hipY torso head armF(u,l) armB(u,l) legF(u,l) legB(u,l) weapon.  Angles: 0 down, + forward, PI up.
const POSE = {
  hero: {
    idle: [0, 4, .14, .02, .35, 1.25, -.2, .7, .3, -.02, -.3, -.5, 2.75],
    hurt: [-8, 8, -.4, -.35, .9, 1.6, .5, 1.2, .5, .1, -.1, -.5, 3.3],
    dodge: [0, 34, 1.0, .3, .2, 1.0, -.6, .2, 1.25, -.5, -.4, -1.5, 4.4],
    recall: [2, 8, .2, .12, 1.35, 1.7, -.3, .3, .5, 0, -.3, -.7, 3.14],
    flare: [0, -4, -.18, -.3, 2.4, 2.9, -.5, .2, .35, 0, -.35, -.5, 3.14],
    die: [-6, 52, 1.35, .9, .4, .9, .2, .6, 1.4, -.6, .5, -1.4, 1.5],
    a: [[[-6, 6, -.25, 0, 2.6, 3.3, 0, 0, .35, 0, -.45, -.6, 4.2], [14, 14, .5, .1, 1.25, 1.35, 0, 0, .8, .05, -.6, -.9, .95]],
      [[-2, 14, .55, .1, .1, .3, 0, 0, .6, 0, -.5, -.8, .1], [14, 2, -.05, -.15, 2.1, 2.2, 0, 0, .7, .1, -.6, -.8, 2.6]],
      [[-10, -2, -.5, -.2, 3.2, 4.0, 0, 0, .5, -.2, -.3, -.7, 4.9], [24, 30, .85, .2, 1.1, 1.2, 0, 0, 1.15, -.1, -.7, -1.35, 1.2]]],
  },
  soldier: {
    idle: [0, 4, .1, 0, .4, 1.3, .3, 1.5, .25, -.05, -.25, -.4, 2.9],
    hurt: [-6, 8, -.3, -.2, .5, 1.2, .3, 1.5, .4, 0, -.1, -.4, 3.1],
    stun: [0, 16, .5, .5, .1, .5, .1, .5, .5, -.2, -.1, -.8, 2.4],
    die: [-6, 54, 1.3, .8, .3, .8, .2, .6, 1.4, -.6, .5, -1.4, 1.4],
    a: [[-8, 6, -.1, 0, -.5, .9, .4, 1.5, .4, 0, -.4, -.6, 1.75], [12, 10, .35, 0, 1.3, 1.5, .5, 1.5, .75, 0, -.5, -.8, 1.55]],
  },
  husk: {
    idle: [0, 8, .42, .35, .15, .4, -.05, .2, .2, -.2, -.2, -.5, 0],
    hurt: [-10, 6, -.45, -.5, -.6, -.2, -.8, -.4, .3, -.1, -.2, -.5, 0],
    gutter: [0, 40, .65, .75, .25, .5, .1, .4, 1.3, -.4, .3, -1.5, 0],
    die: [0, 56, 1.2, 1, .3, .6, .2, .5, 1.5, -.5, .6, -1.5, 0],
    stun: [0, 16, .6, .6, .1, .3, 0, .2, .4, -.2, -.1, -.7, 0],
    a: [[-8, 4, -.15, -.2, 2.6, 3.1, 2.3, 2.9, .3, -.1, -.35, -.6, 0], [14, 14, .85, .4, 1.1, 1.0, .9, .9, .7, 0, -.5, -.9, 0]],
  },
  runner: {
    idle: [-10, 34, 1.35, -.5, .25, -.1, -.1, .1, .9, -.7, .5, -1, 0],
    hurt: [-14, 26, .7, -.6, -.4, 0, -.6, 0, .6, -.5, .3, -1, 0],
    gutter: [-6, 48, 1.4, .5, .9, 1.2, .6, 1, 1.4, -.9, .9, -1.4, 0],
    die: [0, 60, 1.5, .8, 1, 1.3, .8, 1.2, 1.5, -.9, 1, -1.5, 0],
    stun: [-6, 44, 1.4, .3, .6, .9, .3, .8, 1.2, -.9, .8, -1.2, 0],
    a: [[-16, 40, 1.1, -.6, .2, -.3, -.2, -.2, 1.1, -.9, .8, -1.2, 0], [22, 14, 1.3, -.2, 1.7, 1.5, 1.5, 1.4, .2, -.6, -.5, -1, 0]],
  },
  weeper: {
    idle: [0, 0, .12, .35, 1.0, 2.75, .8, 2.6, .1, 0, -.1, -.1, 0],
    hurt: [-8, 4, -.35, -.3, .6, 1.8, .4, 1.6, .2, 0, -.1, -.2, 0],
    gutter: [0, 36, .5, .7, .7, 2.2, .5, 2, 1.2, -.4, .3, -1.4, 0],
    die: [0, 56, 1, .9, .6, 1.2, .4, 1, 1.4, -.5, .5, -1.5, 0],
    stun: [0, 12, .5, .5, .5, 1, .4, .9, .3, -.1, 0, -.5, 0],
    a: [[-6, 0, -.3, -.35, 3.3, 3.6, 2.9, 3.3, .2, 0, -.2, -.3, 0], [8, 4, .5, .2, 1.5, 1.6, 1.2, 1.4, .3, 0, -.3, -.4, 0]],
  },
  bell: {
    idle: [0, 6, .16, 0, .3, .55, .1, .5, .3, -.1, -.3, -.4, .5],
    hurt: [-4, 6, 0, 0, .3, .6, 0, .4, .3, -.1, -.3, -.4, .5],
    stun: [0, 46, .5, .4, .5, .9, .2, .7, 1.2, -.3, .1, -1.2, 1.1],
    gutter: [0, 50, .62, .5, .4, .7, .2, .6, 1.25, -.4, .2, -1.4, 1.3],
    die: [0, 60, .9, .6, .4, .7, .2, .6, 1.4, -.5, .5, -1.5, 1.4],
    a: [[-12, -2, -.3, 0, 2.7, 3.4, 2.2, 3, .35, 0, -.4, -.6, 3.9], [20, 22, .6, 0, 1.0, 1.1, .8, 1, .9, 0, -.5, -1, 1.05]],
    toll: [[0, -4, -.22, 0, 2.2, 2.9, 2.0, 2.8, .3, 0, -.3, -.4, 3.3], [0, 16, .3, 0, .9, 1.5, .7, 1.4, .5, -.1, -.4, -.8, 2.2]],
  },
};
// thigh, shin, torso, neck+head, upper arm, forearm
const RIG = {
  hero: [27, 29, 40, 15, 22, 22], ward: [25, 27, 40, 14, 20, 20], bow: [25, 27, 37, 14, 20, 20],
  husk: [27, 29, 42, 16, 27, 29], runner: [22, 26, 38, 15, 26, 30], weeper: [34, 36, 50, 18, 27, 29], bell: [42, 44, 66, 20, 56, 56],
};
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
function strike(base, keys, t, at, dur) {
  if (t < at * .62) return mix(base, keys[0], ease(t / (at * .62)));
  if (t < at + .035) return mix(keys[0], keys[1], clamp((t - at * .62) / (at * .38 + .035)) ** 1.6);
  return mix(keys[1], base, clamp((t - at - dur * .28) / (dur * .5)) ** 2);
}
function poseFor(u, time) {
  const set = POSE[u.kind] || POSE.soldier, p = set.idle.slice(), br = Math.sin(time * 2.2 + u.id), k = u.kind;
  p[1] += br * 1.3; p[2] += br * .018; p[4] += br * .03;
  if (u.state === 'atk') return k === 'hero' ? strike(p, set.a[u.combo], u.t, COMBO[u.combo].at, COMBO[u.combo].dur) : strike(p, set.a, u.t, u.d.wind, u.d.wind + u.d.rec);
  if (u.state === 'toll') {
    const n = u.t < .9 ? u.t / .9 : u.t < 1.9 ? u.t - .9 : u.t < 2.6 ? (u.t - 1.9) / .7 : 0;
    return mix(set.toll[1], set.toll[0], clamp(n * 1.3));
  }
  if (u.state === 'run') {
    const q = u.dist / (k === 'hero' ? 27 : k === 'runner' ? 24 : k === 'bell' ? 26 : 17), amp = k === 'hero' ? .78 : k === 'runner' ? .8 : k === 'weeper' ? .22 : .42, off = k === 'runner' ? .35 : 0;
    const leg = o => { const s = off + amp * Math.sin(q + o); return [s, s - .12 - amp * 1.15 * Math.max(0, Math.cos(q + o))]; };
    [p[8], p[9]] = leg(0); [p[10], p[11]] = leg(PI);
    p[1] += Math.abs(Math.cos(q)) * (k === 'hero' ? 5 : 3) - 2; p[2] += k === 'hero' ? .22 : .04 * Math.sin(q);
    if (k === 'hero') { p[4] = .1 + .1 * Math.sin(q); p[5] = .9; p[12] = 4.35 + .06 * Math.sin(q * 2); }
    if (k === 'husk') { p[4] += .25 * Math.sin(q * .5); p[6] -= .25 * Math.sin(q * .5); p[3] += .1 * Math.sin(q * .5); }
    if (k === 'runner') { p[4] = .3 + .8 * Math.sin(q + 2.4); p[5] = p[4] - .2; p[6] = .1 + .8 * Math.sin(q - .6); p[7] = p[6] - .2; }
    return p;
  }
  return (set[u.state] || p).slice();
}
const P = (x, y) => ({ x, y }), go = (p, a, l) => P(p.x + Math.sin(a) * l, p.y + Math.cos(a) * l);
function ik(a, t, l1, l2, bend) {
  const dx = t.x - a.x, dy = t.y - a.y, d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - .5);
  return go(a, Math.atan2(dx, dy) + bend * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), l1);
}
function solve(kind, p) {
  const [th, sh, to, nk, ua, fa] = RIG[kind], hip = P(p[0], -(th + sh) * .97 + p[1]);
  const J = { hip, chest: P(hip.x + Math.sin(p[2]) * to, hip.y - Math.cos(p[2]) * to), w: p[12], tor: p[2], ha: p[2] * .6 + p[3] };
  J.head = P(J.chest.x + Math.sin(J.ha) * nk, J.chest.y - Math.cos(J.ha) * nk);
  const wd = kind === 'bell' ? 42 : 2; J.sF = P(J.chest.x + wd, J.chest.y + 6 + wd * .2); J.sB = P(J.chest.x - wd - 1, J.chest.y + 6);
  J.eF = go(J.sF, p[4], ua); J.hF = go(J.eF, p[5], fa); J.eB = go(J.sB, p[6], ua); J.hB = go(J.eB, p[7], fa);
  for (const [s, a, b] of [['F', 8, 9], ['B', 10, 11]]) { // feet never sink below ground
    const root = P(hip.x + (s === 'F' ? 3 : -3), hip.y);
    let kn = go(root, p[a], th), ft = go(kn, p[b], sh);
    if (ft.y > -3) { ft = P(ft.x, -3); kn = ik(root, ft, th, sh, 1); }
    J['r' + s] = root; J['k' + s] = kn; J['f' + s] = ft;
  }
  return J;
}

// ---- shape helpers
function cap(a, b, w1, w2) {
  const p = new Path2D(), an = Math.atan2(b.y - a.y, b.x - a.x);
  p.arc(a.x, a.y, w1, an + PI / 2, an - PI / 2); p.arc(b.x, b.y, w2, an - PI / 2, an + PI / 2); p.closePath(); return p;
}
function poly(pts) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
function soft(pts) {
  const p = new Path2D(), n = pts.length, m = i => [(pts[i % n][0] + pts[(i + 1) % n][0]) / 2, (pts[i % n][1] + pts[(i + 1) % n][1]) / 2];
  p.moveTo(...m(n - 1)); for (let i = 0; i < n; i++) p.quadraticCurveTo(...pts[i], ...m(i)); p.closePath(); return p;
}
const off = (o, ang, x, y) => [o.x + Math.cos(ang) * x - Math.sin(ang) * y, o.y + Math.sin(ang) * x + Math.cos(ang) * y];
const circle = (c, r) => { const p = new Path2D(); p.arc(c.x, c.y, r, 0, 7); return p; };

// costume(unit, joints, cloth) -> ordered parts [material, path] plus glow points [x, y, radius]
function costume(u, J, cl, time) {
  const o = [], glow = [], add = (m, p) => o.push([m, p]), k = u.kind, fl = Math.sin(time * 13 + u.id * 2);
  const { chest, hip, head } = J;
  const T = (x, y) => off(chest, J.tor, x, y), H = (x, y) => off(head, J.ha, x, y);
  const leg = (s, m, w1, w2, boot = 'dark') => {
    const f = J['f' + s]; add(m, cap(J['r' + s], J['k' + s], w1, w2)); add(boot, cap(J['k' + s], f, w2, w2 * .72));
    add(boot, soft([[f.x - w2 * .9, f.y - 5], [f.x + w2 * .6, f.y - 6], [f.x + w2 * 2.1, f.y + 1], [f.x + w2 * 1.9, f.y + 4], [f.x - w2, f.y + 4]]));
  };
  const arm = (s, m, w1, w2, hand = 'skin') => { add(m, cap(J['s' + s], J['e' + s], w1, w2)); add(m, cap(J['e' + s], J['h' + s], w2, w2 * .75)); add(hand, circle(J['h' + s], w2 * .85)); };
  const W = (d, s = 0) => [J.hF.x + Math.sin(J.w) * d + Math.cos(J.w) * s, J.hF.y + Math.cos(J.w) * d - Math.sin(J.w) * s];

  if (k === 'hero') {
    const grip = P(...W(-26)); J.eB = ik(J.sB, grip, 22, 22, -1); J.hB = grip;
    const bk = J.tor * .4, K = (x, y) => off(chest, bk, x, y), hook = P(...K(-31, -41)), lan = P(hook.x - cl.sway * 9, hook.y + 18), cp = new Path2D();
    cp.moveTo(...K(-7, 18)); cp.quadraticCurveTo(...K(-12, -20), ...K(-17, -44)); cp.quadraticCurveTo(...K(-24, -58), hook.x, hook.y); cp.lineTo(hook.x + 2, hook.y + 3);
    cp.quadraticCurveTo(...K(-23, -52), ...K(-20, -42)); cp.quadraticCurveTo(...K(-16, -20), ...K(-11, 18)); cp.closePath(); add('iron', cp);
    add('iron', poly([[lan.x - 8, lan.y - 9], [lan.x, lan.y - 16], [lan.x + 8, lan.y - 9], [lan.x + 7, lan.y + 10], [lan.x - 7, lan.y + 10]]));
    add('glow', poly([[lan.x - 5, lan.y - 8], [lan.x + 5, lan.y - 8], [lan.x + 4.5, lan.y + 7], [lan.x - 4.5, lan.y + 7]]));
    glow.push([lan.x, lan.y, 12 + fl]); J.lan = lan;
    arm('B', 'coat', 6.5, 5.5, 'glove');
    const c = cl.pts, L = [], R = [], e = c[c.length - 1];
    c.forEach((q, i) => {
      const n = c[Math.min(i + 1, c.length - 1)], b = c[Math.max(i - 1, 0)], a = Math.atan2(n.y - b.y, n.x - b.x), w = 8 + i * 2.6;
      L.push([q.x + Math.sin(a) * w, q.y - Math.cos(a) * w]); R.unshift([q.x - Math.sin(a) * w, q.y + Math.cos(a) * w]);
    });
    add('cloak', soft([...L, [e.x - 3, e.y + 5], [e.x + 4, e.y - 2], ...R]));
    leg('B', 'trouser', 8.5, 6.5); leg('F', 'trouser', 9, 7);
    const sw = cl.sway * 8;
    add('coat', soft([T(-11, -2), T(10, -1), T(12, 14), [hip.x + 10, hip.y - 4], [hip.x + 15 - sw * .4, hip.y + 24], [hip.x + 5 - sw, hip.y + 33], [hip.x - 3, hip.y + 16], [hip.x - 14 - sw, hip.y + 32], [hip.x - 12, hip.y - 2], T(-13, 12)]));
    add('belt', poly([[hip.x - 11, hip.y - 7], [hip.x + 11, hip.y - 9], [hip.x + 11, hip.y - 4], [hip.x - 11, hip.y - 2]]));
    add('cord', cap(P(hip.x + 5, hip.y - 4), P(hip.x + 8 - sw * .5, hip.y + 15), 1.7, 1.5)); add('cord', circle(P(hip.x + 6.6 - sw * .25, hip.y + 6), 3.4)); // the knot
    add('skin', soft([H(-4, -8), H(6, -8), H(9, -1), H(7, 5), H(2, 8), H(-4, 5)]));
    add('hair', soft([H(2, -10), H(8, -8), H(7, -2), H(3, -4), H(0, 4), H(-4, 2)]));
    add('cloak', soft([H(6, -13), H(9, -10), H(3, -7), H(1, 0), H(1, 9), H(-9, 12), H(-13, 0), H(-12, -10), H(-3, -16)]));
    add('eye', circle(P(...H(6, -1.5)), 1));
    add('cloak', soft([T(-15, -5), T(0, -11), T(14, -3), T(16, 10), T(3, 13), T(-15, 13)]));
    add('scarf', soft([T(-9, -8), T(6, -10), T(13, -5), T(7, 0), T(-9, -1)]));
    const s = cl.scarf; add('scarf', poly([T(-8, -7), [s[0].x, s[0].y - 4], [s[1].x, s[1].y - 4], [s[2].x, s[2].y + 1], [s[1].x, s[1].y + 4], [s[0].x, s[0].y + 4], T(-8, 0)]));
    // the snuffer: pole, hooked blade, bell cone
    add('wood', poly([W(-46, -1.8), W(60, -1.8), W(60, 1.8), W(-46, 1.8)])); add('iron', poly([W(-52), W(-44, -3.4), W(-44, 3.4)]));
    add('steel', soft([W(57, -4), W(62, -14), W(78, -25), W(97, -24), W(83, -15), W(74, -3)]));
    add('brass', soft([W(54, -4), W(64, -5), W(74, -10), W(88, -15), W(91), W(88, 15), W(74, 10), W(64, 5), W(54, 4)])); add('dark', soft([W(87, -12), W(91), W(87, 12), W(84)]));
    J.tip = P(...W(92)); J.base = P(...W(46));
    arm('F', 'coat', 7, 6, 'glove');
  } else if (k === 'ward' || k === 'bow') {
    arm('B', 'coat', 6, 5); leg('B', 'trouser', 8, 6); leg('F', 'trouser', 8.5, 6.5);
    add(k === 'ward' ? 'tabard' : 'leather', soft([T(-12, -2), T(10, -2), T(12, 14), [hip.x + 11, hip.y], [hip.x + 12, hip.y + 17], [hip.x - 12, hip.y + 18], [hip.x - 11, hip.y], T(-13, 12)]));
    add('belt', poly([[hip.x - 11, hip.y - 5], [hip.x + 11, hip.y - 6], [hip.x + 11, hip.y - 2], [hip.x - 11, hip.y - 1]]));
    add('skin', circle(head, 8)); add('eye', circle(P(...H(5, -1)), 1));
    if (k === 'ward') {
      add('iron', soft([H(-17, -2), H(-7, -6), H(-6, -13), H(0, -16), H(7, -13), H(8, -6), H(18, -2), H(0, -1)]));
      add('wood', poly([W(-42, -1.7), W(58, -1.7), W(58, 1.7), W(-42, 1.7)])); add('steel', poly([W(56, -5), W(80), W(56, 5)])); arm('F', 'coat', 6.5, 5.5);
      const s = J.hB;
      add('shield', soft([[s.x - 3, s.y - 34], [s.x + 10, s.y - 31], [s.x + 16, s.y - 4], [s.x + 11, s.y + 24], [s.x + 4, s.y + 37], [s.x - 7, s.y + 20], [s.x - 10, s.y - 8]]));
      add('emblem', soft([[s.x + 3, s.y - 20], [s.x + 9, s.y - 9], [s.x + 5, s.y - 1], [s.x + 5, s.y + 16], [s.x + 1, s.y + 16], [s.x + 1, s.y - 1], [s.x - 2, s.y - 9]]));
    } else {
      add('cloak', soft([H(5, -11), H(6, -7), H(0, -4), H(0, 9), H(-12, 12), H(-12, -4), H(-4, -13)]));
      add('leather', cap(P(...T(-14, -6)), P(...T(-8, 20)), 4.5, 4)); for (const q of [-18, -15, -12]) add('steel', cap(P(...T(q, -18)), P(...T(q + 2, -6)), 1.1, 1.1));
      const draw = u.state === 'atk' && u.t < u.d.wind ? u.t / u.d.wind : 0, h = P(chest.x + 30, chest.y + 10 - draw * 4), b = new Path2D(); J.eF = ik(J.sF, h, 20, 20, 1); J.hF = h;
      b.moveTo(h.x - 12, h.y - 33); b.quadraticCurveTo(h.x + 13, h.y - 14, h.x + 4, h.y); b.quadraticCurveTo(h.x + 13, h.y + 14, h.x - 12, h.y + 33);
      b.quadraticCurveTo(h.x + 7, h.y + 14, h.x, h.y); b.quadraticCurveTo(h.x + 7, h.y - 14, h.x - 12, h.y - 33); add('wood', b);
      const sx = h.x - 12 - draw * 16; add('string', poly([[h.x - 12, h.y - 33], [sx, h.y], [h.x - 12, h.y + 33], [sx - 1, h.y]]));
      if (draw) add('steel', poly([[sx, h.y - 1], [h.x + 14, h.y - 1], [h.x + 14, h.y + 1], [sx, h.y + 1]]));
      arm('F', 'leather', 6, 5);
    }
  } else if (k === 'bell') {
    const bc = P(lerp(hip.x, chest.x, .75), lerp(hip.y, chest.y, .75)), B = (x, y) => off(bc, J.tor, x, y);
    arm('B', 'wax', 15, 12, 'wax'); leg('B', 'rag', 17, 13, 'wax'); leg('F', 'rag', 18, 14, 'wax');
    add('rag', soft([[hip.x - 32, hip.y - 14], [hip.x + 32, hip.y - 16], [hip.x + 36, hip.y + 26], [hip.x + 22, hip.y + 48], [hip.x + 10, hip.y + 24], [hip.x - 4, hip.y + 54], [hip.x - 16, hip.y + 26], [hip.x - 32, hip.y + 44], [hip.x - 38, hip.y + 12]]));
    add('wax', soft([B(-8, -74), B(8, -76), B(16, -62), B(12, -44), B(-14, -44), B(-18, -60)]));
    add('bronze', soft([B(-16, -52), B(16, -52), B(34, -36), B(38, 4), B(46, 30), B(64, 46), B(56, 56), B(-56, 56), B(-64, 46), B(-46, 30), B(-38, 4), B(-34, -36)]));
    add('bronzeD', poly([B(-59, 43), B(59, 43), B(55, 55), B(-55, 55)])); add('bronzeD', poly([B(-38, 0), B(38, 0), B(39, 7), B(-39, 7)]));
    add('crack', poly([B(14, -40), B(20, -16), B(12, -6), B(24, 20), B(17, 44), B(15, 20), B(5, -4), B(12, -18)]));
    add('wax', soft([B(-38, -38), B(-10, -54), B(24, -50), B(36, -30), B(30, -14), B(22, -26), B(14, -8), B(6, -28), B(-6, -20), B(-14, 4), B(-20, -22), B(-34, -12)]));
    glow.push([...B(15, 0), 24 + fl * 2]);
    add('iron', poly([W(-20, -4), W(72, -5), W(72, 5), W(-20, 4)])); add('iron', soft([W(64, -10), W(84, -24), W(108, -18), W(114), W(108, 18), W(84, 24), W(64, 10)]));
    J.tip = P(...W(106)); J.base = P(...W(50));
    arm('F', 'wax', 17, 13, 'wax');
  } else {
    const w = u.recalled ? 'waxR' : 'wax', rag = u.recalled ? 'ragR' : 'rag';
    arm('B', w, 4.5, 3.6, w);
    if (k === 'weeper') add(rag, soft([[hip.x - 11, hip.y - 8], [hip.x + 10, hip.y - 8], [hip.x + 17, hip.y + 26], [hip.x + 21 + fl, Math.min(-3, hip.y + 58)], [hip.x + 10, Math.min(-2, hip.y + 66)], [hip.x, Math.min(-4, hip.y + 56)], [hip.x - 12, Math.min(-2, hip.y + 66)], [hip.x - 22, Math.min(-4, hip.y + 56)], [hip.x - 15, hip.y + 24]]));
    else { leg('B', k === 'husk' ? rag : w, 6, 4.6, w); leg('F', k === 'husk' ? rag : w, 6.5, 5, w); }
    add(w, soft([T(-9, -3), T(8, -3), T(9, 10), [hip.x + 6, hip.y], [hip.x - 7, hip.y], T(-10, 12)]));
    if (k !== 'weeper') add(rag, soft([T(-10, 2), T(9, 4), [hip.x + 9, hip.y - 4], [hip.x + 12, hip.y + 14], [hip.x + 3, hip.y + 8], [hip.x - 2, hip.y + 22], [hip.x - 8, hip.y + 9], [hip.x - 13, hip.y + 17], [hip.x - 10, hip.y - 4]]));
    if (k === 'weeper') add('veil', soft([H(-9, -14), H(6, -14), H(12, -2), H(11, 14), H(15, 34), H(4, 26), H(-3, 38), H(-9, 26), H(-18, 34), H(-13, 8)]));
    else {
      add(w, soft([H(-8, -9), H(1, -13), H(9, -8), H(9, 2), H(5, 11), H(-4, 10), H(-9, 2)]));
      add('drip', soft([H(-9, -8), H(1, -15), H(9, -8), H(8, 0), H(5, -5), H(3, 4), H(0, -4), H(-4, 8), H(-6, -2), H(-9, 6)]));
    }
    const wind = u.state === 'atk' && u.t < u.d.wind ? u.t / u.d.wind : 0;
    add('crack', poly([H(5, -8), H(7, -2), H(5, 2), H(7, 7), H(4, 3), H(5, -1)])); glow.push([...H(5.5, 0), u.recalled ? 9 : 5 + 9 * wind]);
    const c = P(...T(1, 9)); add('crack', circle(c, u.recalled ? 3 : 1.8)); glow.push([c.x, c.y, u.recalled ? 15 : u.state === 'gutter' ? 11 + fl * 4 : 5]);
    arm('F', w, 5, 4, w);
    for (const s of ['F', 'B']) { const h = J['h' + s], el = J['e' + s], a = Math.atan2(h.x - el.x, h.y - el.y); for (const q of [-.4, 0, .4]) add(w, cap(h, go(h, a + q, 10), 1.7, .7)); }
    if (k === 'weeper' && wind) glow.push([J.hF.x, J.hF.y - 6, 5 + 12 * wind]);
  }
  return { parts: o, glow };
}

// Verlet cloak and scarf: secondary motion that keeps the hero alive between poses.
class Cloth {
  constructor() {
    const mk = (n, f) => Array.from({ length: n }, (_, i) => { const [x, y] = f(i); return { x, y, px: x, py: y }; });
    this.pts = mk(6, i => [-8 - i * 2, -90 + i * 11]); this.scarf = mk(3, i => [-14 - i * 12, -95]); this.sway = 0;
  }
  step(J, dx, time) {
    const wind = -.12 - .1 * Math.sin(time * 1.7) - .06 * Math.sin(time * 4.3);
    const run = (pts, prev, len, g) => pts.forEach((q, i) => {
      const vx = (q.x - q.px) * .88, vy = (q.y - q.py) * .88; q.px = q.x; q.py = q.y;
      q.x += vx - dx * .55 + wind * (1 + i * .3); q.y += vy + g;
      const ex = q.x - prev.x, ey = q.y - prev.y, l = Math.hypot(ex, ey) || 1;
      q.x = Math.min(prev.x + ex / l * len, prev.x + 3); q.y = Math.min(prev.y + ey / l * len, -5); prev = q;
    });
    run(this.pts, P(J.chest.x - 7, J.chest.y + 2), 13, .75); run(this.scarf, P(J.chest.x - 10, J.chest.y - 4), 15, .16);
    this.sway = lerp(this.sway, clamp(dx * .35, -1.6, 1.6) + Math.sin(time * 2) * .15, .12);
  }
}

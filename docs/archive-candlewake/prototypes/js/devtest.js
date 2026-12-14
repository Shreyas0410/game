// Development only, not loaded by the page: a posed frame for comparing styles, and a bot that plays full battles.
function pose(style) {
  app.play(); $('banner').style.display = 'none'; app.pick(style); const B = app.battle, h = B.hero; B.wave = 2; B.queue = []; h.x = 1010;
  const A = (k, x, d, s, t) => { const u = B.add(k, x, d); u.set(s || 'run'); u.t = t || 0; return u; };
  B.units.forEach(u => { if (u.kind === 'ward') u.x = 860; if (u.kind === 'bow') u.x = 780; });
  A('husk', 1115, 6, 'hurt', .05); A('husk', 1200, 22); A('runner', 1280, 12); A('weeper', 1370, 4, 'atk', .6); A('husk', 925, 28, 'gutter', 1); A('bell', 1500, 8);
  h.set('atk'); h.combo = 2; h.t = .2; app.state = 'test'; app.view.hold = false; app.view.cam = h.x - app.view.gfx.vw * .42 + 50;
  for (let i = 0; i < 25; i++) app.view.draw(B, .016); h.t = .13; for (let i = 0; i < 5; i++) { h.t += .016; app.view.draw(B, .016); }
  app.view.on({ type: 'hit', x: 1105, y: 70, dir: 1, big: true, lit: true, team: 1, kind: 'husk' }); for (let i = 0; i < 3; i++) app.view.draw(B, .012);
  app.view.hold = true;
}
const realDraw = app.view.draw.bind(app.view); app.view.draw = (b, t) => app.view.hold || realDraw(b, t);

// skill 0..1: how often the bot reacts in time, and whether it uses the light.
function bot(skill = .7, opt = {}) {
  const B = new Battle(), h = B.hero, I = B.input, used = {}; let react = 0, choice = 'snuff', last = null, minX = 1e9; const spent = {};
  for (let i = 0; i < 60 * 360 && !(B.over && B.over.t > 1); i++) {
    I.move = 0; react--; const foes = B.foes().sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)), f = foes[0], g = B.guttering();
    if (opt.idle) { B.step(1 / 60); continue; }
    if (!opt.solo && i % 40 === 0) { if (B.ember >= 45 || (B.ember >= 25 && B.soldiers().length < 2)) B.summon(B.soldiers().filter(s => s.kind === 'ward').length <= B.soldiers().filter(s => s.kind === 'bow').length ? 'ward' : 'bow'); if (B.brazierInReach() && B.ember >= 20) B.lightBrazier(); }
    if (opt.burn && B.wave === 2 && foes.length > 3 && B.canBurn()) B.burnName();
    const danger = foes.some(u => u.state === 'atk' && Math.abs(u.x - h.x) < u.d.range + 30 && u.d.wind - u.t < .12 && u.d.wind - u.t > 0) || B.rings.some(r => Math.abs(Math.abs(h.x - r.x) - r.r) < 42);
    if (danger && react < 0) { react = 40; if (Math.random() < skill) I.dodge = true; }
    if (g && g !== last) { last = g; choice = !opt.snuffOnly && B.ember > 25 && Math.random() < .35 && (!f || Math.abs(f.x - h.x) > 200 || g.kind === 'bell') ? 'recall' : 'snuff'; }
    I.hold = g && choice === 'recall'; if (I.hold && h.state !== 'recall') I.alt = true; if (B.flame >= 100 && !g && foes.filter(u => Math.abs(u.x - h.x) < 330).length > 1) I.alt = true;
    const edge = B.braziers[1].lit ? 1650 : B.braziers[0].lit ? 1130 : 640;
    if (g && choice === 'snuff') { if (i % 10 === 0) I.attack = true; }
    else if (f && Math.abs(f.x - h.x) < 125) { if (i % Math.round(9 + 14 * (1 - skill)) === 0) I.attack = true; }
    else if (f && f.x < edge) I.move = Math.sign(f.x - h.x); else if (h.x < edge - 260) I.move = 1; else if (h.x > edge - 180) I.move = -1;
    B.step(1 / 60); for (const e of B.events) used[e.type] = (used[e.type] || 0) + 1; B.events.length = 0;
    if (!Number.isFinite(h.x) || B.units.some(u => !Number.isFinite(u.x + u.hp))) throw Error('NaN at step ' + i);
  }
  return { r: B.over ? B.over.result : 'timeout', wave: B.wave + 1, t: Math.round(B.time), hp: Math.round(h.hp), gate: Math.round(B.keep.hp), lost: B.tally.lost.length, recalled: B.tally.recalled.length, used };
}
function trials(n, skill, opt) { const a = Array.from({ length: n }, () => bot(skill, opt)), avg = k => Math.round(a.reduce((s, x) => s + x[k], 0) / n); return { win: a.filter(x => x.r === 'won').length / n, timeout: a.filter(x => x.r === 'timeout').length, wave: avg('wave'), secs: avg('t'), hp: avg('hp'), gate: avg('gate'), lost: avg('lost'), recalled: avg('recalled') }; }

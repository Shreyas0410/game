'use strict';
// Scene: left = fortress wall + gate + torches + forge, hero + 3 soldiers; right = graveyard, zombies; moon, mist.
const GY = 200; // ground line (pixel canvas)
const WARM = 'rgba(255,150,60,A)', FIRE = 'rgba(255,120,40,A)';
const fighterSet = (list) => (T) => list.forEach(a => fighter(a, T));

function churchWall(x0, x1, top) {
  // dark brick body (2 rows of 16x48), stone cap band, merlons - all cut from the Gothicvania Church tileset
  const bot = GY;
  for (let x = x0; x < x1; x += 16) for (let y = top; y < bot; y += 48) stamp('church_tiles', 160, 16, 16, Math.min(48, bot - y), x - cam, y);
  for (let x = x0; x < x1; x += 32) { stamp('church_tiles', 112, 76, 32, 14, x - cam, top - 6); stamp('church_tiles', 112, 76, 16, 10, x - cam, top - 16); }
}

const L1 = {
  name: 'Crimson Moon', caption: 'Premium dark pixel art - Gothicvania Cemetery / Church / Patreon packs by ansimuz (CC0)',
  files: ['c_tiles','c_background','c_mountains','c_graveyard','c_stone-1','c_stone-3','c_stone-4','c_tree-1','c_tree-3','c_bush-large','c_bush-small','church_tiles','gh_tiles'], stillT: 23.4,
  bg: '#12031a', grade: 'rgb(196,178,214)',
  dark: { c: '#0a0418', a: 0.5 }, vig: 0.6, rim: 1,
  lights: [
    { x: 192, y: 62, r: 150, c: 'rgba(255,60,170,A)', a: 0.28, hole: 0.55, par: 0.05, flick: 0 },
    { x: 91, y: 158, r: 80, c: WARM, a: 0.42 }, { x: 150, y: 158, r: 80, c: WARM, a: 0.42 },
    { x: 33, y: 150, r: 84, c: FIRE, a: 0.5, hole: 1 },
    { x: 75, y: 124, r: 45, c: WARM, a: 0.25 },
    { x: 205, y: 120, r: 70, c: 'rgba(255,170,90,A)', a: 0.1, hole: 0.3 },
    { x: 320, y: 150, r: 120, c: 'rgba(255,90,170,A)', a: 0.08, hole: 0.7, flick: 0, rim: '#8a2f70' },
  ],
  emitters: [{ x: 33, y: 148, rate: 7, w: 8 }, { x: 91, y: 156, rate: 2.5 }, { x: 150, y: 156, rate: 2.5 }, { x: 32, y: 108, rate: 3, w: 4, c: '#ff8a3a' }],
  fog: [{ y: 168, sy: 1.0, a: 0.45, v: 14, par: 0.25, c: '#b36ad0' }, { y: 210, sy: 0.8, a: 0.5, v: -9, par: 0.7, c: '#8a64b0' }, { y: 120, sy: 0.9, a: 0.18, v: 6, par: 0.1, c: '#d86ac0' }],
  zombies: null,
  draw(T) {
    layer({ k: 'c_background', y: 0, speed: 0.05, mirror: true });
    layer({ k: 'c_mountains', y: 78, speed: 0.12, mirror: true });
    layer({ k: 'c_graveyard', y: 82, speed: 0.3, mirror: true });
    // ground
    for (let x = -16; x < 420; x += 16) { stamp('c_tiles', 64 + ((Math.floor(x / 16) % 4 + 4) % 4) * 16, 64, 16, 32, x - Math.round(cam % 16), GY - 3); }
    g.fillStyle = '#0a0520'; g.fillRect(0, GY + 29, W, 20);
    // far graveyard dressing
    stamp('c_stone-1', 0, 0, 27, 39, 392 - cam * .6, GY - 38); stamp('c_stone-3', 0, 0, 27, 33, 328 - cam * .6, GY - 32); stamp('c_stone-4', 0, 0, 19, 38, 256 - cam * .6, GY - 37);
    whole('c_tree-3', 346 - cam * .7, GY - 160);
    ghost({ x: 300, y: 130, phase: 0, par: 0.8, alpha: 0.5 }, T);
    // fortress
    churchWall(-6, 152, 106);
    stamp('church_tiles', 192, 16, 32, 64, 54 - cam, 118);
    stamp('church_tiles', 240, 16, 32, 64, 126 - cam, 118);
    stamp('church_tiles', 288, 16, 32, 64, 98 - cam, GY - 64); // gate arch
    stamp('church_tiles', 112, 140, 32, 6, 96 - cam, GY - 66);
    // forge: furnace with chimney
    stamp('gh_tiles', 272, 64, 32, 96, 18 - cam, GY - 96);
    stamp('gh_tiles', 128, 96, 40, 56, 0 - cam, GY - 30, false);
    flame(33, 160, 1.3);
    // braziers
    stamp('church_tiles', 256, 92, 16, 52, 83 - cam, GY - 52); stamp('church_tiles', 256, 92, 16, 52, 142 - cam, GY - 52);
    flame(91, 153, 1); flame(150, 153, 1);
    // actors: soldiers + hero (left), zombies (right)
    const A = [
      { idle: 'gb_idle', att: 'gb_att', x: 138, y: GY + 3, fps: 5, attFps: 11, period: 3.4, phase: 0.7, ox: 0 },
      { idle: 'gh_idle', att: 'gh_att', x: 164, y: GY + 1, fps: 5, attFps: 11, period: 3.1, phase: 0.2, ox: 0, lunge: 6 },
      { idle: 'monk_idle', att: 'monk_att', x: 190, y: GY + 4, fps: 6, attFps: 10, period: 3.7, phase: 2.0, ox: 0 },
      { idle: 'hero_idle', att: 'hero_att', x: 226, y: GY + 2, fps: 6, attFps: 11, period: 3.3, phase: 1.2, ox: 12 },
    ];
    A.forEach(a => fighter(a, T));
    const Z = [
      { x0: 392, x1: 262, v: 7, y: GY + 3, phase: 2, a: 0 }, { x0: 350, x1: 280, v: 6, y: GY + 1, phase: 5, k: 'ghoul', fps: 9 },
      { x0: 330, x1: 300, v: 6.5, y: GY + 4, phase: 8 }, { x0: 380, x1: 250, v: 7.5, y: GY, phase: 11 },
    ];
    Z.forEach(z => zombie(z, T));
    // foreground
    stamp('c_bush-large', 0, 0, 76, 65, 360 - cam * 1.25, GY - 30); stamp('c_bush-small', 0, 0, 34, 29, 60 - cam * 1.25, GY + 4);
  },
};

const L2 = {
  name: 'Teal Hollow', caption: 'Moonlit hollow - Gothicvania Night Town / Gothic Horror / Patreon packs by ansimuz (CC0); moon cut from Cemetery pack',
  files: ['n_sky','n_clouds','n_mountains','n_mountains-lights','n_far-buildings','n_forest','n_town','gh_tiles','church_tiles','moon_ice','c_stone-1','c_stone-2','c_stone-4','c_tree-2','c_bush-small'],
  stillT: 23.4,
  bg: '#04100f', grade: 'rgb(170,215,205)',
  dark: { c: '#021211', a: 0.5 }, vig: 0.6, rim: 1,
  lights: [
    { x: 290, y: 52, r: 140, c: 'rgba(150,220,230,A)', a: 0.2, hole: 0.6, par: 0.04, flick: 0 },
    { x: 77, y: 156, r: 80, c: WARM, a: 0.42 }, { x: 134, y: 156, r: 80, c: WARM, a: 0.42 },
    { x: 33, y: 150, r: 84, c: FIRE, a: 0.5, hole: 1 },
    { x: 215, y: 130, r: 80, c: 'rgba(170,230,230,A)', a: 0.08, hole: 0.35, flick: 0 },
    { x: 320, y: 150, r: 120, c: 'rgba(140,210,220,A)', a: 0.10, hole: 0.75, flick: 0, rim: '#4f9aa6' },
  ],
  emitters: [{ x: 33, y: 148, rate: 7, w: 8 }, { x: 77, y: 154, rate: 2.5 }, { x: 134, y: 154, rate: 2.5 }, { x: 32, y: 108, rate: 3, w: 4, c: '#ff8a3a' }],
  fog: [{ y: 172, sy: 1.0, a: 0.5, v: 13, par: 0.25, c: '#6fb5ae' }, { y: 212, sy: 0.8, a: 0.5, v: -9, par: 0.7, c: '#4f8f8a' }, { y: 130, sy: 0.9, a: 0.22, v: 5, par: 0.1, c: '#8fd0c8' }],
  draw(T) {
    layer({ k: 'n_sky', y: 0, speed: 0.02, mirror: true });
    whole('moon_ice', 258 - cam * 0.04, 22);
    layer({ k: 'n_clouds', y: 0, speed: 0.05, drift: 1.2, mirror: true, alpha: 0.9 });
    layer({ k: 'n_mountains', y: 0, speed: 0.08, mirror: true });
    layer({ k: 'n_mountains-lights', y: 0, speed: 0.08, mirror: true });
    layer({ k: 'n_far-buildings', y: 92, speed: 0.15, mirror: true });
    layer({ k: 'n_forest', y: 116, speed: 0.25, mirror: true });
    layer({ k: 'n_town', y: 112, speed: 0.4, mirror: true });
    g.fillStyle = '#03110f'; g.fillRect(0, GY, W, 40);
    for (let x = -16; x < 420; x += 16) { stamp('gh_tiles', 32, 64, 16, 16, x - Math.round(cam % 16), GY); stamp('gh_tiles', 32, 80, 16, 16, x - Math.round(cam % 16), GY + 16); }
    // fortress: ivy brick gatehouse (Gothic Horror) + church arch gate
    stamp('gh_tiles', 480, 0, 260, 176, -100 - cam, GY - 176);
    stamp('church_tiles', 288, 16, 32, 64, 98 - cam, GY - 64);
    stamp('church_tiles', 112, 140, 32, 6, 96 - cam, GY - 66);
    stamp('gh_tiles', 272, 64, 32, 96, 18 - cam, GY - 96);
    stamp('gh_tiles', 128, 96, 40, 56, 0 - cam, GY - 30);
    flame(33, 160, 1.3);
    stamp('church_tiles', 256, 92, 16, 52, 70 - cam, GY - 52); stamp('church_tiles', 256, 92, 16, 52, 127 - cam, GY - 52);
    flame(78, 153, 1); flame(135, 153, 1);
    ghost({ x: 320, y: 140, phase: 1, par: 0.8, alpha: 0.45 }, T);
    stamp('c_stone-1', 0, 0, 27, 39, 300 - cam * .6, GY - 38); stamp('c_stone-4', 0, 0, 19, 38, 262 - cam * .6, GY - 37); stamp('c_stone-2', 0, 0, 27, 40, 360 - cam * .6, GY - 39);
    whole('c_tree-2', 330 - cam * .7, GY - 112);
    const A = [
      { idle: 'gb_idle', att: 'gb_att', x: 146, y: GY + 3, fps: 5, attFps: 11, period: 3.4, phase: 0.7 },
      { idle: 'monk_idle', att: 'monk_att', x: 170, y: GY + 4, fps: 6, attFps: 10, period: 3.7, phase: 2.0 },
      { idle: 'hero_idle', att: 'hero_att', x: 190, y: GY + 1, fps: 6, attFps: 11, period: 3.5, phase: 1.5, ox: 12 },
      { idle: 'gh_idle', att: 'gh_att', x: 224, y: GY + 2, fps: 5, attFps: 11, period: 3.1, phase: 0.2, lunge: 6 },
    ];
    A.forEach(a => fighter(a, T));
    const Z = [
      { x0: 392, x1: 268, v: 7, y: GY + 3, phase: 2 }, { x0: 350, x1: 286, v: 6, y: GY + 1, phase: 5, k: 'ghoul', fps: 9 },
      { x0: 330, x1: 304, v: 6.5, y: GY + 4, phase: 8 }, { x0: 380, x1: 256, v: 7.5, y: GY, phase: 11 },
    ];
    Z.forEach(z => zombie(z, T));
    stamp('c_bush-small', 0, 0, 34, 29, 60 - cam * 1.25, GY + 4);
  },
};

const L3 = {
  name: 'Ember Dusk', caption: 'Last light over the village - Gothicvania Town pack by ansimuz (CC0), Church pack sprites, moon cut from Cemetery pack',
  files: ['t_bg','t_mid','t_house-c','t_street-lamp','t_wagon','t_barrel','t_crate-stack','t_well','t_s_ground','moon_gold','c_stone-1','c_stone-3','c_stone-4','c_tree-1','c_bush-large'],
  stillT: 23.4,
  bg: '#1a0e24', grade: 'rgb(160,135,190)',
  dark: { c: '#0e0620', a: 0.48 }, vig: 0.55, rim: 1,
  lights: [
    { x: 292, y: 56, r: 140, c: 'rgba(255,220,160,A)', a: 0.16, hole: 0.5, par: 0.04, flick: 0 },
    { x: 38, y: 160, r: 90, c: FIRE, a: 0.55, hole: 1 },
    { x: 115, y: 104, r: 78, c: WARM, a: 0.45 }, { x: 28, y: 150, r: 60, c: WARM, a: 0.2 },
    { x: 300, y: 150, r: 120, c: 'rgba(255,190,140,A)', a: 0.07, hole: 0.7, flick: 0, rim: '#a8683a' },
  ],
  emitters: [{ x: 38, y: 150, rate: 8, w: 22 }, { x: 115, y: 100, rate: 2, w: 3 }, { x: 10, y: 30, rate: 2, w: 10, c: '#c89060' }],
  fog: [{ y: 170, sy: 1.0, a: 0.42, v: 12, par: 0.25, c: '#c08aa8' }, { y: 212, sy: 0.8, a: 0.45, v: -8, par: 0.7, c: '#9a6f98' }, { y: 125, sy: 0.9, a: 0.2, v: 5, par: 0.1, c: '#e0a090' }],
  draw(T) {
    layer({ k: 't_bg', y: -63, speed: 0.04, mirror: true });
    whole('moon_gold', 262 - cam * 0.04, 20);
    layer({ k: 't_mid', y: -52, speed: 0.2, mirror: true });
    for (let x = -16; x < 420; x += 16) stamp('t_s_ground', 0, 0, 16, 48, x - Math.round(cam % 16), GY - 3);
    // smithy gatehouse (house-c: barred forge window + arched gate)
    stamp('t_house-c', 0, 0, 221, 183, -70 - cam, GY - 183);
    stamp('t_street-lamp', 0, 0, 35, 108, 108 - cam, GY - 106);
    stamp('t_crate-stack', 0, 0, 73, 68, 62 - cam, GY - 60); stamp('t_barrel', 0, 0, 24, 30, 136 - cam, GY - 26);
    flame(38, 190, 0.6);
    ghost({ x: 330, y: 138, phase: 2, par: 0.8, alpha: 0.4 }, T);
    stamp('c_stone-1', 0, 0, 27, 39, 372 - cam * .6, GY - 38); stamp('c_stone-4', 0, 0, 19, 38, 346 - cam * .6, GY - 37); stamp('c_stone-3', 0, 0, 27, 33, 240 - cam * .6, GY - 32);
    whole('c_tree-1', 322 - cam * .7, GY - 112);
    const A = [
      { idle: 'bearded_idle', att: 'bearded_walk', x: 150, y: GY + 3, fps: 5, attFps: 8, period: 3.4, phase: 0.7 },
      { idle: 'hatman_idle', att: 'hatman_walk', x: 172, y: GY + 4, fps: 5, attFps: 8, period: 3.7, phase: 2.0 },
      { idle: 'monk_idle', att: 'monk_att', x: 192, y: GY + 1, fps: 6, attFps: 10, period: 3.3, phase: 1.1 },
      { idle: 'hero_idle', att: 'hero_att', x: 226, y: GY + 2, fps: 6, attFps: 11, period: 3.3, phase: 1.2, ox: 12 },
    ];
    A.forEach(a => fighter(a, T));
    const Z = [
      { x0: 392, x1: 268, v: 7, y: GY + 3, phase: 2 }, { x0: 350, x1: 286, v: 6, y: GY + 1, phase: 5, k: 'ghoul', fps: 9 },
      { x0: 330, x1: 304, v: 6.5, y: GY + 4, phase: 8 }, { x0: 380, x1: 256, v: 7.5, y: GY, phase: 11 },
    ];
    Z.forEach(z => zombie(z, T));
    stamp('c_bush-large', 0, 0, 76, 65, 350 - cam * 1.25, GY - 30);
  },
};

const LOOKS = [L1, L2, L3];

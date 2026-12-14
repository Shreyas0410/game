// The battlefield and its people, drawn live in 3D from the side. Rules stay in battle.js; this file only draws.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const S = 1 / 115;            // battle pixels to metres-ish (a person is about 2.5 units tall)
export const VIEW_H = 750;           // the rules' view height, in battle pixels
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---- moods: the same scene under different skies
export const MOODS = {
  moon: { name: 'Moonlit', sky: ['#070b16', '#16243a', '#34465e'], fog: '#18223a', dens: .018, moon: '#bcd2ff', moonI: 2.2, hemi: ['#4a5f8a', '#1a100c', .38], fill: .35, exp: 1.05, torch: '#ff9a4a', disc: '#e9efff', glow: 'rgba(170,200,255,' },
  blood: { name: 'Blood moon', sky: ['#120608', '#3a0d10', '#6a1d18'], fog: '#2a0f10', dens: .024, moon: '#ff8a70', moonI: 2.2, hemi: ['#7a3a3a', '#1a0a08', .5], fill: .45, exp: 1.1, torch: '#ffa24a', disc: '#ff9a80', glow: 'rgba(255,110,80,' },
  dusk: { name: 'Last light', sky: ['#1a1030', '#5a2d4a', '#d0704a'], fog: '#3a2a3e', dens: .018, moon: '#ffc89a', moonI: 2.6, hemi: ['#8a6a90', '#2a1810', .65], fill: .6, exp: 1.08, torch: '#ffb060', disc: '#ffe2b0', glow: 'rgba(255,190,140,' },
};

// ---- who is who: model, held items, colours and moves for every kind in the rules
const ITEMS = new Set('1H_Sword_Offhand Badge_Shield Rectangle_Shield Round_Shield Spike_Shield 1H_Sword 2H_Sword 1H_Axe_Offhand Barbarian_Round_Shield 1H_Axe 2H_Axe Mug Spellbook Spellbook_open 1H_Wand 2H_Staff Knife_Offhand 1H_Crossbow 2H_Crossbow Knife Throwable'.split(' '));
const WALK = { walk: 'Walking_A', idle: 'Idle', hit: '1H_Melee_Attack_Slice_Diagonal', die: 'Death_A', stride: 2.2 };
export const CAST = {
  mull: { m: 'Rogue_Hooded', keep: [], add: [['gun', 'r']], tone: { dark: .3, warm: .1 }, moves: { ...WALK, idle: '2H_Melee_Idle', walk: 'Running_A', stride: 3.4, gun: '2H_Ranged_Shoot', hit: '2H_Melee_Attack_Chop' } },
  marda: { m: 'Barbarian', keep: [], add: [['hammer', 'r']], tone: { warm: .15 }, moves: { ...WALK, idle: '1H_Melee_Attack_Chop' } },
  footman: { m: 'Knight', keep: ['1H_Sword', 'Round_Shield'], moves: { ...WALK } },
  spearman: { m: 'Rogue', keep: [], add: [['spear', 'r']], tone: { hue: -.05, dark: .1 }, moves: { ...WALK, hit: '1H_Melee_Attack_Stab' } },
  knight: { m: 'Knight', keep: ['2H_Sword'], tone: { gild: 1 }, moves: { ...WALK, idle: '2H_Melee_Idle', hit: '2H_Melee_Attack_Slice', stride: 2.4 } },
  fen: { m: 'Rogue', keep: ['2H_Crossbow'], tone: { hue: .3, dark: .05 }, moves: { ...WALK, idle: '2H_Ranged_Aiming', gun: '2H_Ranged_Shoot' } },
  skeleton: { m: 'Skeleton_Warrior', add: [['S_Skeleton_Blade', 'r'], ['S_Skeleton_Shield_Small_A', 'l']], moves: { ...WALK, walk: 'Walking_D_Skeletons', die: 'Death_C_Skeletons', stride: 1.9 } },
  zombie: { m: 'Skeleton_Minion', tone: { rot: 1 }, moves: { ...WALK, walk: 'Walking_D_Skeletons', hit: 'Unarmed_Melee_Attack_Punch_A', die: 'Death_B', stride: 1.6 } },
  zombie2: { m: 'Barbarian', keep: [], tone: { rot: 1, dark: .2 }, moves: { ...WALK, walk: 'Walking_D_Skeletons', hit: 'Unarmed_Melee_Attack_Punch_A', die: 'Death_B', stride: 1.6 } },
  drowned: { m: 'Rogue_Hooded', keep: [], tone: { rot: 1, sea: 1 }, moves: { ...WALK, walk: 'Walking_D_Skeletons', hit: 'Unarmed_Melee_Attack_Punch_A', die: 'Death_B', stride: 1.5 } },
  noble: { m: 'Mage', keep: ['1H_Wand'], tone: { blood: 1 }, moves: { ...WALK, walk: 'Walking_B', hit: '1H_Melee_Attack_Stab', stride: 2.1 } },
  wolf: { m: 'Barbarian', keep: [], tone: { fur: 1 }, moves: { ...WALK, walk: 'Running_A', hit: 'Unarmed_Melee_Attack_Punch_A', die: 'Death_B', stride: 3.4 } },
  saint: { m: 'Skeleton_Mage', add: [['S_Skeleton_Staff', 'r']], tone: { porcelain: 1 }, moves: { ...WALK, walk: 'Walking_B', hit: 'Spellcast_Shoot', die: 'Death_C_Skeletons', stride: 1.3 } },
  root: { m: 'Barbarian', keep: ['2H_Axe'], tone: { bark: 1 }, s: 1.25, moves: { ...WALK, walk: 'Walking_D_Skeletons', hit: '2H_Melee_Attack_Chop', die: 'Death_B', stride: 2.3 } },
};

// Recolour a character's palette texture: rot, sea water, porcelain, bark, blood, gilt.
function retone(tex, t) {
  if (!t) return tex; const img = tex.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 2, s = mx - mn, skin = r > gg && gg > b && s > .12 && s < .55 && l > .35 && (r - b) > .2;
    if (t.rot) { if (skin) { r = .40 + l * .25; gg = .48 + l * .25; b = .36 + l * .18; } else { const m = (r + gg + b) / 3; r = r * .45 + m * .55; gg = gg * .45 + m * .55; b = b * .45 + m * .55; r *= .78; gg *= .80; b *= .76; } }
    if (t.sea) { const m = (r + gg + b) / 3; r = m * .55; gg = m * .95 + .04; b = m * .9 + .06; }
    if (t.porcelain) { const m = (r + gg + b) / 3; r = .78 + m * .2; gg = .75 + m * .2; b = .70 + m * .2; if (s > .25 && l < .5) { r = .75; gg = .55; b = .2; } }
    if (t.bark) { const m = (r + gg + b) / 3; r = .16 + m * .32; gg = .13 + m * .30; b = .08 + m * .18; if (skin) { r = .28; gg = .24; b = .14; } }
    if (t.blood) { if (skin) { r = .80; gg = .76; b = .78; } else { const m = (r + gg + b) / 3; r = m * .55 + .18; gg = m * .22; b = m * .28; } }
    if (t.fur) { const m = (r + gg + b) / 3; if (skin) { r = .30; gg = .26; b = .24; } else { r = .10 + m * .38; gg = .09 + m * .34; b = .08 + m * .30; } }
    if (t.gild) { if (s < .12 && l > .45) { r = l * 1.0; gg = l * .82; b = l * .5; } }
    if (t.hue) { const k = t.hue; [r, gg, b] = [r * (1 - k) + gg * k, gg * (1 - k) + b * k, b * (1 - k) + r * k]; }
    if (t.warm) { r += t.warm * .1; b -= t.warm * .08; }
    if (t.dark) { r *= 1 - t.dark; gg *= 1 - t.dark; b *= 1 - t.dark; }
    d[i] = clamp(r) * 255; d[i + 1] = clamp(gg) * 255; d[i + 2] = clamp(b) * 255;
  }
  g.putImageData(D, 0, 0); const n = new THREE.CanvasTexture(c); n.colorSpace = THREE.SRGBColorSpace; n.flipY = tex.flipY; n.magFilter = THREE.NearestFilter; n.minFilter = THREE.LinearFilter; return n;
}

// Simple hand props we make ourselves: a blunderbuss, a smith's hammer, a spear.
function handProp(kind) {
  const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: .8 }), iron = new THREE.MeshStandardMaterial({ color: '#3d3f44', roughness: .4, metalness: .8 }), brass = new THREE.MeshStandardMaterial({ color: '#a8812f', roughness: .35, metalness: .9 });
  const cyl = (r1, r2, h, m, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  if (kind === 'gun') { const st = new THREE.Mesh(new THREE.BoxGeometry(.16, .62, .12), wood); st.position.set(0, -.05, 0); const br = cyl(.11, .06, 1.05, brass); br.position.set(0, .75, 0); const lip = cyl(.15, .11, .12, brass); lip.position.set(0, 1.28, 0); g.add(st, br, lip); g.rotation.x = Math.PI / 2; }
  if (kind === 'hammer') { const h = cyl(.05, .05, 1.0, wood); h.position.y = .3; const head = new THREE.Mesh(new THREE.BoxGeometry(.42, .22, .22), iron); head.position.y = .8; g.add(h, head); }
  if (kind === 'spear') { const h = cyl(.045, .045, 3.0, wood, 8); h.position.y = .6; const tip = new THREE.Mesh(new THREE.ConeGeometry(.11, .45, 6), iron); tip.position.y = 2.3; g.add(h, tip); }
  g.traverse(o => o.castShadow = true); return g;
}

function softDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function flameTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); for (const [k, col] of [[1, 'rgba(255,110,20,.55)'], [.7, 'rgba(255,190,80,.85)'], [.4, 'rgba(255,250,220,1)']]) { g.fillStyle = col; g.beginPath(); g.moveTo(32 - 22 * k, 120); g.quadraticCurveTo(32 - 30 * k, 60, 32, 128 - 120 * k); g.quadraticCurveTo(32 + 30 * k, 60, 32 + 22 * k, 120); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---- particles: one additive pool (sparks, embers, flashes) and one ordinary pool (smoke, dust, bone bits)
class Pool {
  constructor(n, add, tex) {
    this.n = n; this.p = []; const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.sz = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1).setUsage(THREE.DynamicDrawUsage));
    this.m = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, k: { value: 400 } }, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false,
      vertexShader: 'attribute float size; attribute vec4 color; varying vec4 vC; uniform float k; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*k/-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC; void main(){ vec4 t=texture2D(map,gl_PointCoord); gl_FragColor=vec4(vC.rgb, vC.a*t.a); }' });
    this.obj = new THREE.Points(g, this.m); this.obj.frustumCulled = false; this.obj.renderOrder = add ? 10 : 9;
  }
  add(o) { if (this.p.length < this.n) this.p.push({ t: 0, g: 0, drag: 0, grow: 0, a: 1, vz: 0, z: 0, ...o, c: new THREE.Color(o.c) }); }
  update(dt) {
    let i = 0; this.p = this.p.filter(p => (p.t += dt) < p.m);
    for (const p of this.p) {
      p.vy -= p.g * dt; const dk = Math.exp(-p.drag * dt); p.vx *= dk; p.vy *= dk; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.floor && p.y < 0.03) { p.y = .03; p.vy *= -.3; p.vx *= .6; }
      const k = 1 - p.t / p.m; this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.c.r, p.c.g, p.c.b, p.a * Math.min(1, k * 1.8)], i * 4); this.sz[i] = p.r * (1 + p.grow * (1 - k)); i++;
    }
    this.g.setDrawRange(0, i); for (const a of ['position', 'color', 'size']) this.g.attributes[a].needsUpdate = true;
  }
}

export class World {
  constructor(canvas) {
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(26, 16 / 9, .5, 400); this.quality = 1; this.mood = 'moon'; this.objs = new Map(); this.flames = []; this.sources = []; this.t = 0; this.aspect = 16 / 9; this.forgeHeat = 1;
    this.dot = softDot(); this.fire = new Pool(700, true, this.dot); this.dust = new Pool(300, false, this.dot); this.scene.add(this.fire.obj, this.dust.obj);
  }

  async load(progress) {
    const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); const names = [...new Set(Object.values(CAST).map(c => c.m))], files = ['anims', 'props', ...names]; let done = 0;
    const bin = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
    const got = await Promise.all(files.map(f => import(new URL(`mjs/${f}.js`, location.href).href).then(m => L.parseAsync(bin(m.default), '')).then(g => { progress(++done / files.length); return [f, g]; })));
    this.lib = Object.fromEntries(got); this.clips = Object.fromEntries(this.lib.anims.animations.map(a => [a.name, a]));
    this.props = {}; this.lib.props.scene.children.forEach(o => this.props[o.name] = o);
    this.build(); this.setMood(this.mood);
  }

  // ---- characters
  model(kind) {
    const C = CAST[kind], src = this.lib[C.m].scene, o = SkeletonUtils.clone(src), mats = new Map(), base = (this.kmats ||= {})[kind] ||= new Map();
    o.traverse(n => {
      if (!n.isMesh) return; n.castShadow = true; n.receiveShadow = false; n.frustumCulled = false;
      if (ITEMS.has(n.name) && !(C.keep || []).includes(n.name)) { n.visible = false; return; }
      const m0 = n.material; if (!base.has(m0)) { const m = m0.clone(); if (m.map && C.tone) m.map = retone(m.map, C.tone); if (m0.name === 'Glow') m.emissiveIntensity = 3; base.set(m0, m); }
      if (!mats.has(m0)) mats.set(m0, base.get(m0).clone()); n.material = mats.get(m0);
    });
    const slot = s => o.getObjectByName('handslot.' + s) || o.getObjectByName('handslot' + s);
    for (const [p, s] of C.add || []) { const it = this.props[p] ? this.props[p].clone() : handProp(p); it.traverse(n => { if (n.isMesh) n.castShadow = true; }); it.position.set(0, 0, 0); slot(s).add(it); }
    const box = new THREE.Group(); box.add(o); box.userData = { mats: [...mats.values()], mixer: new THREE.AnimationMixer(o), acts: {}, cur: null }; return box;
  }
  play(obj, name, mode, t = 0, fade = .16) {
    const u = obj.userData, clip = this.clips[name] || this.clips.Idle; let a = u.acts[name]; if (!a) { a = u.acts[name] = u.mixer.clipAction(clip); }
    if (u.cur !== a) { a.reset(); a.setLoop(mode === 'once' ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = true; a.play(); if (u.cur) a.crossFadeFrom(u.cur, fade, false); u.cur = a; }
    a.timeScale = 0; const d = clip.duration; a.time = mode === 'once' ? Math.min(d - .001, t * d) : ((t % 1) + 1) % 1 * d; return a;
  }
  pose(obj, kind, f, B, dt) { // choose a move from the fighter's state in the rules
    const C = CAST[kind], M = C.moves, u = obj.userData; u.clock = (u.clock || Math.random() * 10) + dt;
    if (f.state === 'die') this.play(obj, M.die, 'once', f.t / .9, .1);
    else if (f.state === 'walk') this.play(obj, M.walk, 'loop', (f.dist * S) / M.stride);
    else if (f.state === 'hit') this.play(obj, M.hit, 'once', f.t / .62, .08);
    else if (f.state === 'gun') this.play(obj, M.gun || M.hit, 'once', f.kind === 'fen' ? f.t / .62 : Math.min(1, .25 + f.t / .5), .06);
    else this.play(obj, M.idle, 'loop', u.clock / (this.clips[M.idle]?.duration || 2));
    u.mixer.update(dt);
  }

  // ---- scenery
  put(name, x, y, z, s = 1, ry = 0, o = {}) {
    const src = this.props[name]; if (!src) { console.warn('no prop', name); return null; } const m = src.clone(); m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = ry;
    m.traverse(n => { if (n.isMesh) { n.castShadow = o.cast ?? s < 3; n.receiveShadow = true; if (o.tint) { n.material = n.material.clone(); n.material.color.multiply(new THREE.Color(o.tint)); } if (o.shadowOnly) n.castShadow = false; } }); this.scene.add(m); return m;
  }
  torch(x, y, z, mount = true, k = 1) {
    if (mount) this.put('D_torch_mounted', x, y, z, .9); const fx = x, fy = y + (mount ? .62 : .7), fz = z + (mount ? .45 : 0);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flameT, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.position.set(fx, fy + .22, fz); sp.scale.set(.42 * k, .78 * k, 1); this.scene.add(sp);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: '#ff8a30', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35, fog: false })); halo.position.set(fx, fy + .2, fz); halo.scale.setScalar(2.2 * k); this.scene.add(halo);
    this.flames.push({ sp, halo, k, seed: Math.random() * 99, x: fx, y: fy, z: fz }); this.sources.push({ x: fx, y: fy + .3, z: fz + .5, c: 'torch', i: 9 * k, d: 9 });
  }
  build() {
    const sc = this.scene; this.flameT = flameTex(); const P = (...a) => this.put(...a);
    // light rig: sky, moon, a soft front fill, and a pool of point lights shared by the nearest flames
    this.hemi = new THREE.HemisphereLight('#5a6f9a', '#20140e', .55); sc.add(this.hemi);
    const moon = this.moon = new THREE.DirectionalLight('#cfe0ff', 2.4); moon.castShadow = true; moon.shadow.mapSize.set(2048, 1024); const sh = moon.shadow.camera; sh.left = -14; sh.right = 14; sh.top = 9; sh.bottom = -3; sh.near = 1; sh.far = 60; moon.shadow.bias = -.0008; moon.shadow.normalBias = .03; sc.add(moon, moon.target);
    this.front = new THREE.DirectionalLight('#ffd9b0', .55); sc.add(this.front, this.front.target);
    this.pool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ff9a4a', 0, 9, 1.6); sc.add(l); return l; }); this.flash = new THREE.PointLight('#ffd27a', 0, 14, 1.4); sc.add(this.flash); this.flashK = 0;

    // ground: earth, a worn road and scattered stones
    const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gx = gc.getContext('2d'); gx.fillStyle = '#4a3c30'; gx.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { const v = rnd(0, 1); gx.fillStyle = `rgba(${v < .5 ? '20,16,12' : '120,104,84'},${rnd(.05, .22)})`; const s = rnd(1, 6); gx.fillRect(rnd(0, 256), rnd(0, 256), s, s * rnd(.4, 1)); }
    const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(40, 16); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 4;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshStandardMaterial({ map: gt, roughness: 1, color: '#9a8a7a' })); ground.rotation.x = -Math.PI / 2; ground.position.set(20, 0, -20); ground.receiveShadow = true; sc.add(ground);
    for (let x = -10; x < 46; x += 1.9) { P(Math.random() < .5 ? 'H_path_A' : 'H_path_B', x + rnd(-.2, .2), -.07, 1.0 + rnd(-.25, .25), 1.05, rnd(-.2, .2)); }
    for (let i = 0; i < 90; i++) { const x = rnd(-8, 46), z = rnd(-3.5, 3.2); if (z > -.4) continue; P(['M_rock_single_A', 'M_rock_single_C', 'M_rock_single_E'][i % 3], x, 0, z, rnd(2.5, 5), rnd(0, 6)); }
    for (let i = 0; i < 26; i++) P(['H_bone_A', 'H_bone_B', 'H_skull', 'H_ribcage'][i % 4], rnd(15, 46), .05, rnd(-2.5, -.5), rnd(.5, .8), rnd(0, 6));

    // the keep: a gatehouse and two storeys of wall facing us, the gate at its right end
    const KZ = -1.25; for (const x of [-13, -9, -5, -1]) { P(x === -5 ? 'D_wall_window_closed' : 'D_wall', x, 0, KZ); P(x === -9 ? 'D_wall_archedwindow_gated' : 'D_wall_cracked', x, 4, KZ); }
    P('D_wall_gated', 1.9, 0, KZ + .05); P('D_wall', 1.9, 4, KZ + .05); P('D_pillar_decorated', 4.4, 0, KZ + .1); P('D_pillar_decorated', 4.4, 4, KZ + .1); P('D_pillar_decorated', -3.0, 0, KZ + .1); P('D_pillar_decorated', -3.0, 4, KZ + .1);
    for (const x of [-12.5, -9, -5.5, -2, 1.5, 4.4]) P('M_wall_straight', x, 7.9, KZ - .2, 3.6, 0, { cast: true });
    P('D_banner_triple_red', -9, 4.2, KZ + .05); P('D_banner_patternA_red', 1.9, 4.2, KZ + .1); P('D_banner_red', -5, 4.3, KZ + .05);
    P('M_building_castle_red', -7, 0, -9, 3.2, .3); P('M_building_tower_B_red', 2.5, 4, -6.5, 3.4, .6); P('M_flag_red', 2.5, 12.4, -6.5, 4);
    this.torch(-.4, 2.1, KZ + .5); this.torch(4.4 - 1.25, 2.1, KZ + .55); this.torch(-7, 2.1, KZ + .5); this.torch(-11, 2.1, KZ + .5); this.torch(-1.2, 6.1, KZ + .5); this.torch(-9, 6.0, KZ + .5, true, .8);
    this.sources.push({ x: -5, y: 2.3, z: KZ + .9, c: 'window', i: 4, d: 5 });
    P('D_barrel_large', -1.0, 0, .2 - 1.6, .55); P('D_keg', -2.2, 0, -1.4, .5); P('D_crates_stacked', 5.6, 0, -1.6, .55, .4);

    // rampart behind the yard, and the smithy where Marda works
    for (const x of [7, 11, 15, 19]) P(x === 15 ? 'D_wall_broken' : 'D_wall', x, 0, -5.4); P('D_wall_endcap', 21, 0, -5.4); for (const x of [6.5, 10, 13.5, 17]) P('M_wall_straight', x, 3.9, -5.6, 1.8, 0);
    this.torch(9, 2.2, -4.9); this.torch(17, 2.2, -4.9); P('D_banner_thin_red', 13, 1.2, -4.95, .8);
    P('M_building_blacksmith_red', 11.2, 0, -2.9, 3.6, -Math.PI / 2 + .25); P('M_building_tower_catapult_red', 19, 4, -6.4, 2.6, 2.5);
    const anvil = new THREE.Group(), iron = new THREE.MeshStandardMaterial({ color: '#2c2e33', roughness: .45, metalness: .85 }); const b1 = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .4), iron); b1.position.y = .25; const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.0, .26, .44), iron); b2.position.y = .63; const horn = new THREE.Mesh(new THREE.ConeGeometry(.16, .42, 10), iron); horn.rotation.z = -Math.PI / 2; horn.position.set(.68, .63, 0); anvil.add(b1, b2, horn); anvil.traverse(n => { n.castShadow = true; n.receiveShadow = true; }); this.anvil = anvil; sc.add(anvil);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.3, .9, 1.1), new THREE.MeshStandardMaterial({ color: '#2a2422', roughness: .9 })); hearth.position.set(13.6, .45, -1.6); hearth.castShadow = hearth.receiveShadow = true; sc.add(hearth);
    const coals = new THREE.Mesh(new THREE.BoxGeometry(1.0, .08, .8), new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ff5a10', emissiveIntensity: 3 })); coals.position.set(13.6, .92, -1.6); sc.add(coals); this.coals = coals;
    this.torch(13.6, .55, -1.6, false, 1.3); this.sources.push({ x: 13.6, y: 1.4, z: -.6, c: 'forge', i: 16, d: 10 });
    P('D_barrel_large', 9.0, 0, -2.0, .45); P('D_crates_stacked', 15.0, 0, -2.3, .5, .3); P('M_sack', 9.7, 0, -1.2, 6); P('M_bucket_water', 12.6, 0, -.9, 5);

    // the graveyard the dead come up out of
    P('H_arch_gate', 23, 0, -3.1, 1.15); for (let x = 25.2; x < 50; x += 4) P(Math.random() < .25 ? 'H_fence_broken' : 'H_fence', x, 0, -3.1, 1, 0); P('H_fence', 20.8, 0, -3.1); P('H_fence_pillar', 18.8, 0, -3.1);
    for (let i = 0; i < 46; i++) { const x = rnd(20, 50), z = rnd(-11, -3.8); P(['H_gravestone', 'H_gravemarker_A', 'H_gravemarker_B', 'H_grave_A', 'H_grave_B', 'H_grave_A_destroyed'][i % 6], x, 0, z, rnd(.9, 1.2), rnd(-.4, .4)); }
    P('H_crypt', 37, 0, -11, 1.05, .15); P('H_shrine_candles', 31, 0, -4.4, .9); P('H_coffin', 28.5, 0, -5.5, .7, 1.2); P('H_plaque_candles', 42, 0, -4.6, .9);
    for (const [x, z, s, k] of [[22, -7, 1.6, 0], [29, -9, 1.9, 1], [34, -6.5, 1.3, 2], [44, -8, 2.1, 1], [26.5, -13, 2.4, 0], [16, -8.5, 1.6, 2], [-15, -5, 2.0, 1]]) P(['H_tree_dead_large', 'H_tree_dead_large_decorated', 'H_tree_dead_medium'][k], x, 0, z, s, rnd(0, 6));
    for (const [x, z] of [[26, -2.6], [33.5, -2.6], [41, -2.6]]) { P('H_post_lantern', x, 0, z, 1, -Math.PI / 2); this.sources.push({ x: x + .9, y: 2.6, z: z + .4, c: 'lantern', i: 6, d: 7 }); const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: '#7cf0c8', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5, fog: false })); g.position.set(x + .95, 2.55, z); g.scale.setScalar(.9); this.scene.add(g); }
    for (const [x, z] of [[30, -3.4], [38, -3.8]]) P('H_lantern_standing', x, 0, z);

    // far land: hills, ruined town and mountains fading into the fog, then the moon
    for (let i = 0; i < 12; i++) P(['M_hills_B_trees', 'M_trees_B_large', 'M_hills_A'][i % 3], -20 + i * 7 + rnd(-2, 2), -.4, rnd(-24, -19), rnd(4, 5.5), rnd(0, 6), { cast: false, tint: '#5a6070' });
    P('M_building_castle_red', 33, 1.0, -30, 5, 2.4, { cast: false }); P('M_building_church_red', 18, .6, -27, 6, .4, { cast: false }); P('M_building_destroyed', 8, .4, -25, 6, 1, { cast: false }); P('M_building_tower_A_red', 46, .5, -28, 5, 0, { cast: false });
    for (let i = 0; i < 12; i++) P(['M_mountain_A', 'M_mountain_B', 'M_mountain_C'][i % 3], -40 + i * 11 + rnd(-3, 3), -1, rnd(-60, -48), rnd(13, 18), rnd(0, 6), { cast: false });
    const disc = this.disc = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ color: '#e9efff', fog: false })); disc.position.set(30, 30, -150); sc.add(disc);
    const halo = this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, color: '#aac8ff', blending: THREE.AdditiveBlending, depthWrite: false, opacity: .55, fog: false })); halo.scale.setScalar(52); halo.position.copy(disc.position); halo.position.z += 1; sc.add(halo);
    const sv = []; for (let i = 0; i < 500; i++) sv.push(rnd(-150, 200), rnd(8, 90), -180); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3)); this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: .5, color: '#cfe0ff', fog: false, transparent: true, opacity: .8 })); sc.add(this.stars);
    this.clouds = []; for (let i = 0; i < 7; i++) { const c = this.put('M_cloud_big', rnd(-20, 70), rnd(14, 24), rnd(-70, -55), rnd(5, 8), rnd(0, 6), { cast: false, tint: '#3a4150' }); c.userData.v = rnd(.2, .5); this.clouds.push(c); }

    // near-ground silhouettes in front of the fight, for depth
    this.fore = []; for (const [n, x, s] of [['H_tree_dead_medium', 7.5, 1.4], ['H_tree_dead_small', 35, 1.5], ['H_tree_dead_medium', -6, 1.3]]) { const o = this.put(n, x, -.3, rnd(5.6, 6.2), s, rnd(-.4, .4), { cast: false, tint: '#1a1416' }); this.fore.push(o); }
    for (let i = 0; i < 40; i++) this.dust.add({ x: rnd(-10, 50), y: rnd(.2, 3), z: rnd(-3, 3), vx: rnd(-.1, .1), vy: rnd(-.02, .05), m: 1e9, r: rnd(.06, .14), c: '#c8d4ff', a: .25, mote: 1 });

    // the smith, and the first look at the scene
    this.marda = this.model('marda'); this.marda.position.set(1262 * S - .3, 0, -.15); this.marda.rotation.y = Math.PI / 2 - .25; sc.add(this.marda); anvil.position.set(1262 * S + 1.05, 0, -.05); anvil.rotation.y = .1;
    this.composer = new EffectComposer(this.R); this.composer.addPass(new RenderPass(sc, this.cam)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .55, .82); this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());
  }

  setMood(k) {
    const M = MOODS[this.mood = k], sc = this.scene; const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, M.sky[0]); gr.addColorStop(.55, M.sky[1]); gr.addColorStop(1, M.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
    if (sc.background) sc.background.dispose(); sc.background = new THREE.CanvasTexture(c); sc.background.colorSpace = THREE.SRGBColorSpace; sc.fog = new THREE.FogExp2(M.fog, M.dens);
    this.moon.color.set(M.moon); this.moon.intensity = M.moonI; this.hemi.color.set(M.hemi[0]); this.hemi.groundColor.set(M.hemi[1]); this.hemi.intensity = M.hemi[2]; this.front.intensity = M.fill; this.R.toneMappingExposure = M.exp; this.disc.material.color.set(M.disc); this.halo.material.color.set(M.moon);
    for (const p of this.pool) p.color.set(M.torch);
  }

  size(w, h, dpr) {
    const q = this.quality, k = Math.min(dpr, 2) * q; this.R.setPixelRatio(k); this.R.setSize(w, h, false); this.composer.setPixelRatio(k); this.composer.setSize(w, h); this.aspect = w / h; this.cam.aspect = this.aspect;
    const D = 17, vh = this.VHU = clamp(5.5 * this.aspect, 7, 10.5); this.vw = vh / S * this.aspect; this.cam.fov = 2 * Math.atan(vh / 2 / D) * 180 / Math.PI; this.D = D; this.cam.updateProjectionMatrix(); this.fire.m.uniforms.k.value = this.dust.m.uniforms.k.value = h * k / (2 * Math.tan(this.cam.fov * Math.PI / 360));
    this.R.shadowMap.enabled = q > .6; this.bloom.enabled = q > .45; this.H = h; this.W = w;
  }
  // camX: left edge of the view, in battle pixels (as the rules' camera)
  look(camX, shake) {
    const cx = (camX + this.vw / 2) * S + shake * S * .6, cy = this.VHU * .37; this.cx = cx;
    this.cam.position.set(cx, cy + 1.25, this.D); this.cam.lookAt(cx, cy, 0); this.cam.position.y += shake * S * .3;
    this.moon.position.set(cx + 9, 16, -10); this.moon.target.position.set(cx, 0, 0); this.front.position.set(cx - 4, 6, 12); this.front.target.position.set(cx, 1, 0);
    this.disc.position.x = cx * .75 + 14; this.halo.position.x = this.disc.position.x; this.stars.position.x = cx * .8;
    // give the shared lights to the nearest flames
    const near = this.sources.filter(s => Math.abs(s.x - cx) < this.vw * S * .75 + 4).sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx)).slice(0, this.pool.length);
    this.pool.forEach((l, i) => { const s = near[i]; if (!s) { l.intensity = 0; return; } const fl = 1 + .18 * Math.sin(this.t * 11 + s.x * 3) * Math.sin(this.t * 6.7 + s.z) + .08 * Math.sin(this.t * 23 + s.x); l.position.set(s.x, s.y, s.z); l.intensity = s.i * fl * (s.c === 'forge' ? this.forgeHeat : 1); l.distance = s.d; l.color.set(s.c === 'lantern' ? '#7cf0c8' : s.c === 'window' ? '#ffb060' : MOODS[this.mood].torch); });
  }
  tick(dt) {
    this.t += dt; const t = this.t;
    for (const f of this.flames) { const w = 1 + .14 * Math.sin(t * 13 + f.seed) + .08 * Math.sin(t * 29 + f.seed * 2); f.sp.scale.set(.42 * f.k * (2 - w), .78 * f.k * w, 1); f.halo.material.opacity = .28 + .08 * w; if (Math.random() < dt * 3 * f.k) this.fire.add({ x: f.x + rnd(-.05, .05), y: f.y + .5, z: f.z, vx: rnd(-.2, .2), vy: rnd(.6, 1.4), m: rnd(.6, 1.4), r: rnd(.04, .08), c: '#ffb050', drag: .5 }); }
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > this.cx + 70) c.position.x -= 120; }
    for (const p of this.dust.p) if (p.mote) { p.vx += rnd(-.05, .05) * dt; p.vy += rnd(-.05, .05) * dt; if (p.x < this.cx - 16) p.x += 32; if (p.x > this.cx + 16) p.x -= 32; }
    this.flashK *= Math.exp(-dt * 14); this.flash.intensity = this.flashK; this.fire.update(dt); this.dust.update(dt);
  }
  render() { if (this.bloom.enabled) this.composer.render(); else this.R.render(this.scene, this.cam); }

  // world position to CSS pixels on the canvas
  toScreen(x, y, z, out = {}) { const v = new THREE.Vector3(x, y, z).project(this.cam); out.x = (v.x + 1) / 2 * this.W; out.y = (1 - v.y) / 2 * this.H; return out; }

  // a portrait for the cards: head and shoulders by torchlight
  portrait(kind, size = 128) {
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 50), o = this.model(kind); this.play(o, CAST[kind].moves.idle === '1H_Melee_Attack_Chop' ? 'Idle' : CAST[kind].moves.idle, 'loop', .2); o.userData.mixer.update(0); o.rotation.y = .55; sc.add(o);
    sc.add(new THREE.HemisphereLight('#8aa0d0', '#2a1a12', 1.2)); const k = new THREE.DirectionalLight('#ffc890', 3); k.position.set(2, 3, 4); sc.add(k); const r = new THREE.DirectionalLight('#9ab8ff', 3); r.position.set(-3, 2, -3); sc.add(r);
    const h = kind === 'root' ? 2.2 : 1.85; cam.position.set(0, h, 3.6); cam.lookAt(0, h - .15, 0); const rt = new THREE.WebGLRenderTarget(size, size, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), R = this.R, old = R.getRenderTarget(), tm = R.toneMapping;
    R.setRenderTarget(rt); R.setClearColor('#3a2a22', 1); R.clear(); R.render(sc, cam); const px = new Uint8Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, px); R.setRenderTarget(old); R.setClearColor('#000', 1); rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), im = g.createImageData(size, size); for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); g.putImageData(im, 0, 0); return c.toDataURL();
  }
}

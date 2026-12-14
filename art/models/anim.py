"""Animates any character and renders its frames as drawing layers (light, colour, direction, material).

usage: anim.py -- lib out <character> [test]
Runs the character's own build script with cloth simulation switched off, so garments stay skinned and bend.
"""
import sys, os, math, random, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import hg
from hg import *

args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT, WHO = args[:3]; TEST = 'test' in args
CAST = {  # script, variables for it, extra argument, movement style, weapon style, side
    'mull': ('mull', {}, '', 'march', 'gun', 1), 'marda': ('goods', {}, 'marda', 'march', 'hammer', 1), 'footman': ('soldier', {'VAR': 1}, '', 'march', 'sword', 1), 'spearman': ('soldier', {'VAR': 2}, '', 'march', 'spear', 1),
    'knight': ('soldier', {'VAR': 3}, '', 'march', 'great', 1), 'fen': ('goods', {}, 'fen', 'march', 'bow', 1), 'zombie': ('zombie', {'VAR': 1}, '', 'shamble', 'claws', -1), 'zombie2': ('zombie', {'VAR': 2}, '', 'shamble', 'claws', -1),
    'drowned': ('mobs', {}, 'drowned', 'shamble', 'claws', -1), 'noble': ('mobs', {}, 'noble', 'stroll', 'lunge', -1), 'saint': ('mobs', {}, 'saint', 'glide', 'smite', -1), 'wolf': ('mobs', {}, 'wolf', 'prowl', 'claws', -1), 'root': ('mobs', {}, 'root', 'stomp', 'claws', -1), 'skeleton': ('mobs', {}, 'skeleton', 'march', 'sword', -1)}
script, extra, sub, GAIT, ARMS_, SIDE = CAST[WHO]
for n in ('simulate', 'run', 'bake', 'collider', 'render', 'torchlit'): setattr(hg, n, lambda *a, **k: a[0] if a else None)
HAIR = []; _hair = hg.hair; REGROW = WHO in ('wolf', 'root')


def hair_(body, region, count, length, comb, m, **k):
    if REGROW: count = int(count * .30); k['root'] = k.get('root', .0009) * 1.9; k['clumps'] = max(12, int(k.get('clumps', 60) * .3)); HAIR.append([body, region, count, length, comb, m, k, None]); return None
    return _hair(body, region, int(count * .55), length, comb, m, **{**k, 'root': k.get('root', .0009) * 1.45})


hg.hair = hair_
src = open(os.path.join(HERE, script + '.py'), encoding='utf8').read().replace('bpy.ops.wm.save_as_mainfile(', '(lambda **k: 0)(')
env = {'__name__': 'build', '__file__': os.path.join(HERE, script + '.py'), **extra}; sys.argv = ['x', '--', LIB, OUT] + ([sub] if sub else [])
exec(compile(src, script + '.py', 'exec'), env)
sc = bpy.context.scene; sc.frame_set(70); bpy.context.view_layer.update()
BONY = WHO == 'skeleton'; arm = env.get('arm'); body = env.get('body')
for o in sc.objects:  # lighter meshes: these are drawn small
    for m in o.modifiers:
        if m.type == 'MULTIRES': m.render_levels = 1
        if m.type == 'SUBSURF': m.render_levels = min(1, m.render_levels)
for o in [o for o in sc.objects if o.type == 'LIGHT' and o.data.type == 'AREA' or o.type == 'CAMERA']: bpy.data.objects.remove(o)
hand_props = [o for objs, _ in hg.PLACED for o in objs]


def centre(o): return sum((o.matrix_world @ V(c) for c in o.bound_box), V()) / 8 if o.type != 'LIGHT' else o.matrix_world.translation.copy()


def stick(o, bone): m = o.matrix_world.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bone; bpy.context.view_layer.update(); o.matrix_world = m


if not BONY:
    skip = {'fing.L', 'fing.R', 'clav.L', 'clav.R', 'hand.L', 'hand.R'}; segs = {b.name: (arm.matrix_world @ b.head, arm.matrix_world @ b.tail) for b in arm.pose.bones if b.name not in skip}
    def dist(p, a, b): t = max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)); return (p - a.lerp(b, t)).length
    free = [o for o in sc.objects if o is not arm and o not in hand_props and o.parent is None and not any(m.type == 'ARMATURE' for m in o.modifiers) and o.name not in ('bow',) and not (WHO == 'fen' and o.name.split('.')[0] in ('arrow', 'head', 'str')) and not (WHO == 'fen' and o in env.get('arrow', []))]
    for o in free: c = centre(o); stick(o, min(segs, key=lambda n: dist(c, *segs[n])))
    if WHO == 'mull':
        for o in hg.PLACED[1][0]: stick(o, 'chest')  # shovel rides on his back until he needs it
    arm.animation_data_clear()
else:
    S = env['S']; aim, turn = env['aim'], env['turn']
    for o in sc.objects:
        if o in S.values() or o in hand_props or o.parent: continue
        c = centre(o); host = S['skull'] if c.z > 1.38 else S['hip']; m = o.matrix_world.copy(); o.parent = host; o.matrix_parent_inverse = host.matrix_world.inverted(); o.matrix_world = m
    REST = {n: o.matrix_basis.copy() for n, o in S.items()}
grip0 = [(objs, mats) for objs, mats in hg.PLACED]


def hold(i, at, d, up=None):  # by default the flat of the blade faces the camera
    objs, mats = grip0[i]; x = V(d).normalized(); up = V(up) if up else x.cross(V((1, 0, 0))); z = V(up) - x * V(up).dot(x); z = z.normalized() if z.length > 1e-4 else V((0, 0, 1)); y = z.cross(x); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = V(at)
    for o, b in zip(objs, mats):
        if o.parent: w = m @ b; o.parent = None; o.matrix_world = w
        else: o.matrix_world = m @ b


def ang(a, out=0): return V((out, -math.cos(a), math.sin(a)))  # 0 is forward, 90 degrees is up
D = math.radians
G = {  # stride, knee, lean, bob of arms, head
    'march': dict(A=.52, K=.95, lean=.14, off=.02), 'shamble': dict(A=.36, K=.55, lean=.36, off=.05), 'stroll': dict(A=.40, K=.60, lean=.02, off=0), 'glide': dict(A=.20, K=.25, lean=-.02, off=0), 'prowl': dict(A=.55, K=.80, lean=.72, off=.12), 'stomp': dict(A=.48, K=.95, lean=.30, off=.04)}[GAIT]


def legs_for(ph, action, t):
    out = []
    for side, k, o in (('L', 1, 0), ('R', -1, math.pi)):
        if action == 'walk': c = math.cos(ph + o); th = G['off'] + G['A'] * math.sin(ph + o); sh = th - .10 - G['K'] * max(0, c) ** 1.2; ft = -.22 - .55 * max(0, c) * (1 if GAIT != 'stomp' else .4) + .25 * max(0, math.sin(ph + o)) * max(0, 1 - c)
        else: base = (.46, .30) if side == 'L' else (-.22, -.62); push = (t if action == 'attack' else 0); th = base[0] + .12 * push * (1 if side == 'L' else -1); sh = base[1] + .10 * push * (1 if side == 'L' else -1) - .10; ft = -.22 if side == 'L' else -.50; sh = sh if side == 'R' else th - .34
        if GAIT == 'prowl': th += .28; sh -= .42
        out.append((side, k, th, sh, ft))
    return out


CURVE = {'sword': [(95, 78), (138, 112), (128, 100), (18, 12), (-28, -14), (48, 34)], 'great': [(100, 85), (150, 118), (140, 108), (8, 10), (-34, -22), (44, 30)], 'hammer': [(70, 45), (118, 96), (128, 104), (30, 22), (-26, -26), (-18, -20)], 'melee': [(110, 80), (152, 116), (140, 104), (14, 12), (-30, -18), (40, 24)]}


def upper(p, C, action, i, n, ph):
    """Arms and weapons. C is the top of the chest."""
    sway = math.sin(ph); w = ARMS_; a = action; k = i if a in ('attack', 'melee') else 0
    if a == 'melee': w = 'melee'
    if w == 'gun':
        kick = [0, 1, .65, .35, .15, 0][k] if a == 'attack' else 0; g = C + V((-.14, -.17 + .07 * kick, -.12 + .05 * kick + .012 * sway)); d = ang(.04 + .34 * kick if a != 'walk' else -.30 + .04 * sway, -.02)
        p.reach('R', g + V((-.04, .12, -.05)), C + V((-.6, .4, -.35))); p.reach('L', g + d * .33 + V((.05, .05, -.06)), C + V((.45, -.1, -.6))); p.hand('R', (.15, -1, .25), (1, .1, .1), 1.5); p.hand('L', (-.35, -1, .3), (-.25, -.1, 1), 1.25); hold(0, g, d, None)
        return
    if w in CURVE and w != 'gun':
        wa, ra = CURVE[w][k] if a in ('attack', 'melee') else ((104 + 5 * sway, 4) if w in ('sword', 'great') else (60, -50)); wa, ra = D(wa), D(ra); sh = p.arm.pose.bones['uarm.R'].head.copy(); r = .47 if a in ('attack', 'melee') else .36; wr = sh + ang(ra, -.18) * r
        if a == 'walk' and w == 'sword': wr = C + V((-.24, -.20 - .05 * sway, -.20))
        if a == 'walk' and w == 'great': wr = C + V((-.16, -.20, -.28))
        wd = ang(wa, -.06); p.reach('R', wr, sh + V((-.7, .5, -.4))); p.hand('R', wd * .3 + ang(ra) * .6 + V((0, -.2, .2)), (.8, -.2, .2), 1.6); at = p.arm.pose.bones['hand.R'].tail.copy()
        hold(1 if w == 'melee' else 0, at + (wd * .42 if w == 'melee' else V()), wd)
        if w in ('great', 'melee'): p.reach('L', at - wd * (.14 if w == 'great' else .05) + V((.05, 0, 0)), C + V((.6, -.1, -.5))); p.hand('L', (-.5, -.7, .2), (-.5, -.2, .4), 1.6)
        elif w == 'sword' and len(grip0) > 1: s = C + V((.10, -.42 - (.10 if k == 3 else 0), -.24 + .015 * sway)); p.reach('L', s, C + V((.6, -.1, -.5))); p.hand('L', (-.75, -.45, .1), (0, .9, -.1), 1.5); hold(1, p.arm.pose.bones['hand.L'].head + V((-.02, -.085, .02)), (-.34, -1, .05), (0, 0, 1))
        else: p.reach('L', C + V((.22, -.42, -.36)), C + V((.6, 0, -.5))); p.hand('L', (-.4, -.9, -.1), (-.3, 0, -1), 1.0)
        return
    if w == 'spear':
        push = [0, -.16, -.24, .36, .30, .10][k] if a == 'attack' else 0; d = ang(.06 if a == 'attack' else D(62), 0); g = C + V((-.14, -.12 - push, -.20)) if a == 'attack' else C + V((-.20, -.24, -.22 + .012 * sway)); p.reach('R', g + V((-.02, .10, 0)), C + V((-.6, .6, -.2))); p.reach('L', g + d * .38 + V((.03, 0, 0)) if a == 'attack' else C + V((.24, -.06 - .10 * sway, -.46)), C + V((.6, .1, -.5))); p.hand('R', (.2, -.9, .1), (.7, 0, .5), 1.6); p.hand('L', (-.5, -.8, .1), (-.4, 0, 1), 1.5 if a == 'attack' else .5); hold(0, g, d); return
    if w == 'bow':
        dr = [.1, .55, 1, 1, 0, 0][k] if a == 'attack' else 0; hb = C + V((-.06, -.58, -.02)) if a == 'attack' else C + V((.14, -.34, -.34 + .012 * sway)); d = ang(.07 if a == 'attack' else -.75, 0); p.reach('L', hb - d * .03 + V((.02, 0, 0)), C + V((.5, -.2, -.6))); p.hand('L', d, (-.8, 0, .2), 1.4); grip = p.arm.pose.bones['hand.L'].tail.copy(); nock = grip - d * (.17 + .40 * dr); zv = d.cross(V((1, 0, 0))); zv = zv if zv.z > 0 else -zv
        p.reach('R', (nock + V((-.03, .09, 0))) if a == 'attack' and k < 4 else C + V((-.26, .02 + .12 * sway, -.46)), C + V((-.55, .7, .1 if a == 'attack' else -.5))); p.hand('R', (.15, -1, .05) if a == 'attack' else (0, -.4, -1), (.9, 0, .2), 1.2); m = Matrix((d, zv.cross(d), zv)).transposed().to_4x4(); m.translation = grip; env['bow'].matrix_world = m
        for q, s in zip((1, -1), env['strings']): tip = grip - d * .165 + zv * .69 * q; v = nock - tip if dr else (grip - d * .165) - tip; x = v.normalized(); y = V((1, 0, 0)); z = x.cross(y); r = Matrix((x * v.length, y, z)).transposed().to_4x4(); r.translation = tip; s.matrix_world = r
        for o in env['arrow']: o.hide_render = not (a == 'attack' and k < 4); r = Matrix((d, zv.cross(d), zv)).transposed().to_4x4(); r.translation = nock; o.matrix_world = r
        return
    if w == 'claws': rise = [.1, .7, 1, -.35, -.6, -.1][k] if a == 'attack' else 0; reach = 1 + (.12 if k in (3, 4) else 0); hi = GAIT == 'prowl'; ro = C + ang(-.02 + rise * 1.15 + .10 * sway, -.35) * .50 * reach; lo = C + ang(-.42 + rise * 1.25 - .10 * sway, .40) * .50 * reach; p.reach('R', ro, C + V((-.7, .1, -.45))); p.reach('L', lo, C + V((.7, .1, -.45))); f = -.35 if a != 'attack' or k < 3 else -.9; p.hand('R', (.1, -1, f + .3), (.2, -.2, -1), .65); p.hand('L', (-.1, -1, f), (-.2, -.2, -1), .8); return
    if w == 'lunge': rise = [.2, .8, 1, -.1, -.2, .1][k] if a == 'attack' else .35; p.reach('R', C + ang(rise * .9, -.25) * (.52 if a == 'attack' else .44), C + V((-.7, .1, -.3))); p.reach('L', C + V((.30, -.16 + .08 * sway, -.34)), C + V((.6, .3, -.5))); p.hand('R', (.1, -.8, .55 if rise > 0 else -.3), (.1, -.6, -.7), .5); p.hand('L', (-.3, -1, -.2), (-.3, .1, -1), .5); return
    if w == 'smite': lift = [.3, .8, 1.2, 1.25, .6, .3][k] if a == 'attack' else .35 + .06 * sway; [(p.reach(s, C + ang(lift, .55 * q) * .50, C + V((.8 * q, .1, -.35))), p.hand(s, (-.1 * -q, -.7, .7), (0, -.4, 1), .25)) for s, q in (('R', -1), ('L', 1))]; return


def set_pose(action, i, n):
    ph = 2 * math.pi * i / n if action == 'walk' else 0; t = [0, -.6, -.8, 1, 1, .3][i] if action in ('attack', 'melee') else 0; fall = (i + 1) / n if action == 'die' else 0
    if BONY: return bones_pose(action, i, n, ph, t, fall)
    arm.rotation_euler = (0, 0, 0); arm.location = (0, 0, 0)
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    p = Pose(arm, key=False); p.up(); L = G['lean'] + .16 * t - (.55 * fall if fall else 0); tw = .07 * math.sin(ph) if action == 'walk' else -.10 * t; lurch = .05 * math.sin(ph) if GAIT in ('shamble', 'stomp') else 0
    p.point('hips', (lurch, -.25 * L, 1)); p.point('spine', (lurch, -.75 * L, 1)); p.point('chest', (tw, -1.1 * L, 1)); p.point('neck', (0, -.35 - 1.1 * L, 1)); hd = {'shamble': .42, 'prowl': .42, 'stomp': .3, 'glide': -.08, 'stroll': .08}.get(GAIT, .12); p.point('head', (.10 * math.sin(ph + .6) if GAIT == 'shamble' else 0, -hd + .7 * fall, 1), .10 * math.sin(ph) if GAIT == 'shamble' else 0)
    for side, k, th, sh, ft in legs_for(ph, action, t):
        if fall: th += .5 * fall; sh -= .9 * fall
        p.point('thigh.' + side, (.10 * k, -math.sin(th), -math.cos(th))); p.point('shin.' + side, (.05 * k, -math.sin(sh), -math.cos(sh))); p.point('foot.' + side, (.18 * k, -math.cos(ft), math.sin(ft)))
    B = arm.pose.bones; low = min(min(B['foot.' + s].head.z - .085, B['foot.' + s].tail.z - .022) for s in 'LR'); p.move('hips', (0, 0, -low)); upper(p, B['chest'].tail.copy(), 'walk' if fall else action, i, n, ph)
    if fall: e = fall ** 1.5; b = B['hips']; b.matrix = Matrix.Translation((0, .18 * e, .13 * e)) @ Matrix.Rotation(-D(84) * e, 4, 'X') @ b.matrix; p.up()
    if fall and grip0: fall_props(fall)
    bpy.context.view_layer.update()
    if REGROW:
        post = posed(body)
        for h in HAIR:
            if h[7]: bpy.data.objects.remove(h[7])
            kw = {**h[6], 'post': post}; h[7] = _hair(*h[:6], **kw)


def fall_props(f):
    for j, (objs, _) in enumerate(grip0):
        if WHO == 'mull' and j == 1: continue
        r = Matrix.Rotation(-D(84) * f ** 1.5, 4, 'X'); m = Matrix.Translation((0, .18 * f ** 1.5, .13 * f ** 1.5)) @ r
        for o in objs: o.matrix_world = m @ o.matrix_world


def bones_pose(action, i, n, ph, t, fall):
    for nme, o in S.items(): o.matrix_basis = REST[nme]
    bpy.context.view_layer.update(); B = lambda a, k: S[f'{a}.{k}']; turn(S['hip'], 'X', .16 + .16 * t)
    for side, k, th, sh, ft in legs_for(ph, action, t): aim(B('leg_femur', side), B('leg_tibula', side), (.10 * k, -math.sin(th), -math.cos(th))); aim(B('leg_tibula', side), B('foot_talus', side), (.05 * k, -math.sin(sh), -math.cos(sh))); aim(B('foot_talus', side), B('foot_center', side), (.15 * k, -math.cos(ft), math.sin(ft)))
    wa, ra = CURVE['sword'][i] if action == 'attack' else (104 + 5 * math.sin(ph), -35); wa, ra = D(wa), D(ra); e = ra - (.9 if action != 'attack' or i in (0, 5) else .25); aim(B('arm_humerus', 'R'), B('arm_ulna', 'R'), ang(e, -.35)); aim([B('arm_radius', 'R'), B('arm_ulna', 'R')], B('hand_center', 'R'), ang(ra + .55, -.1)); aim(B('arm_humerus', 'L'), B('arm_ulna', 'L'), (.30, -.75, -.80)); aim([B('arm_radius', 'L'), B('arm_ulna', 'L')], B('hand_center', 'L'), (-.15, -1, .25))
    low = min((o.matrix_world @ V(c)).z for q, o in S.items() if q.startswith(('foot_', 'metatarsal', 'distal')) and o.matrix_world.translation.z < .4 for c in o.bound_box); m = S['hip'].matrix_world.copy(); m.translation.z -= low; S['hip'].matrix_world = m; bpy.context.view_layer.update()
    hold(0, B('hand_center', 'R').matrix_world.translation + V((0, -.03, .02)), ang(wa, -.06)); hold(1, B('hand_center', 'L').matrix_world.translation + V((-.03, -.06, 0)), (-.40, -1, .05), (0, 0, 1))
    if fall:  # no flesh to fall over, so he simply comes apart
        R = random.Random(5); W = {o: o.matrix_world.copy() for o in S.values()}; depth = lambda o: 0 if o.parent is None else 1 + depth(o.parent)
        for o in sorted(S.values(), key=depth):
            w = W[o]; p = w.translation; f = min(1, max(0, fall * 1.5 - (1.75 - p.z) * .28)) ** 1.6; q = V((p.x * 1.6 + R.gauss(0, .06), p.y * 1.4 + R.gauss(0, .16), .05 + R.random() * .06)); rot = Matrix.Rotation(R.uniform(-2.2, 2.2) * f, 4, R.choice('XYZ')); r = rot @ w.to_3x3().to_4x4(); r.translation = p.lerp(q, f); o.matrix_world = r; bpy.context.view_layer.update()
        for j in (0, 1):
            for o in grip0[j][0]: w = o.matrix_world.copy(); f = fall ** 1.6; w = Matrix.Translation((0, (.35 if j else -.2) * f, -(w.translation.z - .06) * f)) @ w; o.matrix_world = w


# ---- light: torches on the castle side (screen left), moon on the graveyard side (screen right)
c, left = -SIDE, SIDE; tgt = (0, 0, 1.0)
light('AREA', (c * 2.4, left * 2.8, 2.7), (1, .66, .38), 330, 1.0, tgt); light('AREA', (-c * 1.6, left * 2.4, 1.6), (1, .48, .20), 150, .8, tgt)
light('AREA', (-c * 1.8, -left * 2.4, 3.0), (.46, .66, 1), 330, 1.2, tgt); light('AREA', (c * 2.8, -left * 2.2, 2.2), (.50, .66, .92), 130, 1.8, tgt)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.055, .070, .095, 1)
PX, CW, CH, X0 = 140, 3.3, 2.75, .0
cam = bpy.data.cameras.new('cam'); co = link(bpy.data.objects.new('cam', cam)); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = CW; yaw, pitch = D(13), D(4); d = V((c * math.cos(yaw) * math.cos(pitch), -math.sin(yaw) * math.cos(pitch), math.sin(pitch))); co.location = V((0, 0, CH / 2 - .20)) + d * 8; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = round(CW * PX), round(CH * PX); r.film_transparent = True; r.use_persistent_data = True; cy = sc.cycles; cy.samples = 40; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 4; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices(); [setattr(q, 'use', q.type == 'CUDA') for q in pr.devices]; cy.device = 'GPU'
for k, m in enumerate(bpy.data.materials): m.pass_index = k + 1
vl = sc.view_layers[0]; vl.use_pass_diffuse_color = vl.use_pass_glossy_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_material_index = True; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'
ACTIONS = {'walk': 8, 'attack': 6, 'die': 5}
if WHO == 'mull': ACTIONS['melee'] = 6
if WHO == 'marda': ACTIONS = {'attack': 6}
os.makedirs(f'{OUT}/frames/{WHO}', exist_ok=True); todo = [(a, i, n) for a, n in ACTIONS.items() for i in range(n)]
if TEST: todo = [x for x in todo if (x[0], x[1]) in (('walk', 1), ('attack', 2), ('attack', 3), ('die', 2), ('die', 4))]
for a, i, n in todo:
    t0 = time.time()
    if WHO == 'mull':
        for o in hg.PLACED[0][0]: o.hide_render = a == 'melee'
        if a != 'melee' and hg.PLACED[1][0][0].parent is None: raise SystemExit('shovel must be drawn last')
    set_pose(a, i, n); r.filepath = f'{OUT}/frames/{WHO}/{a}_{i}.exr'; bpy.ops.render.render(write_still=True); print(f'FRAME {WHO} {a} {i} {time.time() - t0:.1f}s', flush=True)

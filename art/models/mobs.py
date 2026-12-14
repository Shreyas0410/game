"""Brainstorm line-up: one enemy for each story idea. usage: mobs.py -- lib out <kind>"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *
from mathutils import noise

args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT, KIND = args[:3]; R = random.Random(8)
reset(); HANDS = [b + s for b in ('hand', 'fing') for s in ('.L', '.R')]; ARMS = [b + s for b in ('uarm', 'farm') for s in ('.L', '.R')]


def zone(y0, y1, z0, z1, x1, soft=.02):
    def f(c): e = min(c.y - y0, y1 - c.y, c.z - z0, z1 - c.z, x1 - abs(c.x)); return 0 if e < 0 else min(1, e / soft + .25)
    return f


SCALP = zone(-.085, .10, 1.535, 1.72, .12)


def figure(scale, sculpt=None, jaw=0):
    body, eyes = load_body(LIB)
    for v in body.data.vertices:
        if sculpt: sculpt(v)
    if jaw: open_jaw(body, jaw)
    arm = rig(body, eyes, scale); return body, eyes, arm, (lambda v, *n: weight(body, v, n))


def stalk(arm, lean=1, r=((-.16, -.60, 1.28), (-.70, -.1, .95)), l=((.20, -.50, 1.0), (.60, .15, .9)), rh=((.1, -1, .1), (.25, -.15, -1), .6), lh=((-.2, -1, -.3), (-.45, -.1, -1), .8), head=(.10, -.35, 1)):
    p = Pose(arm); p.move('hips', (0, 0, -.06)); p.point('hips', (.03, -.12 * lean, 1)); p.point('spine', (-.04, -.32 * lean, 1)); p.point('chest', (.03, -.45 * lean, 1)); p.point('neck', (0, -.8 * lean, 1)); p.point('head', head)
    p.point('thigh.L', (.16, -.50, -1)); p.point('shin.L', (.08, .34, -1)); p.point('foot.L', (.3, -1, -.28)); p.point('thigh.R', (-.12, .26, -1)); p.point('shin.R', (-.14, .60, -1)); p.point('foot.R', (-.4, -1, -.6))
    p.reach('R', *r); p.reach('L', *l); p.hand('R', *rh); p.hand('L', *lh); p.done(); return p


def settle(body, sims, solids, frames=60):
    collider(body, .006)
    for o, pin in sims: simulate(o, pin, stiff=9, bend=.25, mass=.35, self_col=False)
    run(frames); bpy.context.scene.frame_set(frames); bake(*[o for o, _ in sims], *solids)
    for m in [m for m in body.modifiers if m.type == 'COLLISION']: body.modifiers.remove(m)


def eyes_glow(eyes, c, k=3.2, ball=(.10, .09, .08)):
    for e in eyes: eyeball(e, mat('ball', ball, .2, bump=0), mat('glow', c, .3, bump=0, emit=k), mat('core', tuple(min(1, x + .4) for x in c), .3, bump=0, emit=k * 1.6), .0074, .0034)


def cloth(name, c, c2, k=.012, o=None, **kw): paint(o, mat(name, c, .93, color2=c2, scale=7, bump=.55, bscale=230, spec=.15, **kw)); finish(o, .006, 2, k, .05)


A = lambda arm, b: arm.matrix_world @ arm.pose.bones[b].matrix @ arm.data.bones[b].matrix_local.inverted()

if KIND == 'drowned':
    def s(v):
        if .9 < v.co.z < 1.2: v.co += v.normal * .012
    body, eyes, arm, W = figure({'head': 1.10, 'hand.L': 1.2, 'hand.R': 1.2}, s, .38)
    coat = garment(body, arm, 'coat', lambda v: .98 < v.co.z < 1.44 and W(v, 'head', 'neck') < .5 and W(v, 'farm.L', 'farm.R', *HANDS) < .55, .028, 14); tear(coat, .16, 9, (.98, .08), 3)
    tail = tube('tail', [(1.04 - i * .03, .185 + i * .008, .145 + i * .010, 0, -.03 + i * .002) for i in range(22)], 72, gap=.8); tail.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, tail); tear(tail, .10, 7, (.40, .35), 5)
    legs = garment(body, arm, 'legs', lambda v: .30 < v.co.z < 1.03 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .014, 12); tear(legs, .12, 10, (.30, .2), 9)
    stalk(arm); settle(body, [(tail, lambda c: 1 if c.z > 1.0 else 0)], [coat, legs])
    skin = mat('skin', (.16, .27, .25), .22, color2=(.055, .085, .095), scale=9, bump=.4, bscale=60, sss=.15, spec=.7); paint(body, skin); tint(body, skin, near((.033, -.135, 1.573, .036), (0, -.13, 1.49, .035)), (.010, .022, .026)); eyes_glow(eyes, (.95, .85, .35))
    for o, c in ((coat, (.055, .050, .032)), (tail, (.055, .050, .032)), (legs, (.030, .036, .042))): paint(o, mat('oilskin', c, .38, color2=tuple(x * .3 for x in c), scale=6, bump=.4, bscale=120, spec=.5)); finish(o, .006, 2, .012, .05)
    co, no = posed(body); kelp = hair_mat((.022, .045, .018), .25); hair(body, SCALP, 2600, .42, lambda c: (c.x * 2, -.1, -1), kelp, root=.0034, gravity=1.1, curl=.5, clumps=40, clump=.5, post=(co, no)); hair(body, zone(-.2, -.06, 1.43, 1.50, .07), 900, .30, lambda c: (c.x, -.3, -1), kelp, root=.0030, gravity=1, curl=.5, clumps=20, post=(co, no), seed=4)
    shell = mat('barnacle', (.42, .40, .34), .8, color2=(.15, .16, .15), scale=20, bump=.6)
    for v in R.sample([v for v in body.data.vertices if (v.co.z > 1.28 and abs(v.co.x) > .09 and v.co.z < 1.42) or (abs(v.co.x) > .24 and v.co.z > .9)], 95):
        q = .006 + R.random() * .012; o = paint(lathe('b', [(0, q), (q * .8, q * .6), (q, q * .35), (q * .5, .001)], 9, 'Z'), shell); o.matrix_world = Matrix.Translation(co[v.index] + no[v.index] * .026 * (1 if abs(v.co.x) < .24 else .1)) @ no[v.index].to_track_quat('Z', 'Y').to_matrix().to_4x4()
elif KIND == 'noble':
    body, eyes, arm, W = figure({'head': 1.08, 'hand.L': 1.25, 'hand.R': 1.25, 'fing.L': 1.2, 'fing.R': 1.2}, lambda v: setattr(v, 'co', v.co - v.normal * .006) if 1.50 < v.co.z < 1.56 and .035 < abs(v.co.x) < .08 else None, .20)
    coat = garment(body, arm, 'coat', lambda v: 1.0 < v.co.z < 1.44 and W(v, 'head', 'neck') < .45 and W(v, *HANDS) < .12 and not (abs(v.co.x) < .05 and v.co.y < 0) or (v.co.z <= 1.0 and W(v, *ARMS) > .5 and W(v, *HANDS) < .25), .020, 16); tails = tube('tails', [(1.05 - i * .03, .170 + i * .007, .130 + i * .012, 0, -.025 + i * .006) for i in range(26)], 72, gap=2.6); tails.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, tails)
    vest = garment(body, arm, 'vest', lambda v: .96 < v.co.z < 1.41 and abs(v.co.x) < .12 and v.co.y < .0, .013, 16); legs = garment(body, arm, 'legs', lambda v: .12 < v.co.z < 1.03 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .012, 14); shoes = garment(body, arm, 'shoes', lambda v: v.co.z < .16, .012, 8, remesh=.009)
    collar = tube('collar', [(1.40 + i * .018, .080 + i * .010, .085 + i * .012, 0, .0) for i in range(7)], 64, gap=1.3); collar.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, collar); jab = tube('jabot', [(1.425 - i * .016, .020 + i * .004, .014 + i * .002, 0, -.115 - i * .007) for i in range(10)], 24); jab.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, jab)
    stalk(arm, .45, ((-.22, -.52, 1.42), (-.75, 0, 1.0)), ((.26, -.30, 1.05), (.6, .2, .95)), ((.1, -.75, .7), (.1, -.8, -.5), .5), ((-.3, -1, -.2), (-.3, .1, -1), .5), (.02, -.28, 1)); settle(body, [(tails, lambda c: 1 if c.z > 1.0 else 0)], [coat, vest, legs, shoes, collar, jab])
    show_only(body, lambda v: W(v, 'head', 'neck', *HANDS) > .4); skin = mat('skin', (.60, .56, .55), .38, color2=(.42, .36, .37), scale=8, bump=.12, sss=.2); paint(body, skin); tint(body, skin, near((.033, -.135, 1.573, .030)), (.14, .05, .07)); tint(body, skin, near((0, -.15, 1.500, .026)), (.22, .01, .012), 'lips'); eyes_glow(eyes, (1, .06, .03), 4)
    cloth('velvet', (.10, .008, .014), (.030, .003, .006), .006, coat); cloth('velvet', (.10, .008, .014), (.030, .003, .006), .008, tails); cloth('velvet', (.10, .008, .014), (.030, .003, .006), .002, collar); cloth('silk', (.28, .24, .15), (.12, .10, .06), .003, vest); cloth('black', (.018, .018, .022), (.006, .006, .008), .006, legs); cloth('lace', (.62, .60, .55), (.35, .33, .30), .006, jab); paint(shoes, mat('patent', (.012, .011, .012), .15, bump=.1, spec=.8)); finish(shoes, 0, 1)
    hair(body, zone(-.075, .10, 1.57, 1.72, .12), 12000, .15, lambda c: (c.x * .8, 1, -.15), hair_mat((.50, .49, .47), .35), gravity=.45, clumps=70, clump=.35)
elif KIND == 'saint':
    body, eyes, arm, W = figure({'head': 1.06, 'hand.L': 1.15, 'hand.R': 1.15}, None, .30)
    robe = tube('robe', [(1.40 - i * .042, .165 + max(0, i - 6) * .011, .135 + max(0, i - 6) * .012, 0, -.02) for i in range(31)], 96); robe.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, robe); tear(robe, .04, 6, (.14, .25), 2); slv = garment(body, arm, 'sleeves', lambda v: W(v, 'uarm.L', 'uarm.R') > .4 or (W(v, 'chest', 'clav.L', 'clav.R') > .4 and v.co.z > 1.30), .022, 14)
    stalk(arm, .25, ((-.34, -.42, 1.40), (-.8, .1, 1.0)), ((.34, -.38, 1.38), (.8, .1, 1.0)), ((-.1, -.8, .6), (.1, -.5, 1), .25), ((.1, -.8, .6), (-.1, -.5, 1), .25), (0, .10, 1)); settle(body, [(robe, lambda c: 1 if c.z > 1.28 else .25 if c.z > 1.10 else 0)], [slv])
    por = mat('porcelain', (.78, .76, .72), .14, color2=(.60, .58, .55), scale=4, bump=.03, sss=.08, spec=.8); paint(body, por); nt = por.node_tree; b = nt.nodes['Principled BSDF']; src = b.inputs['Base Color'].links[0].from_socket; vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 11; tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], vo.inputs['Vector']); lt = nt.nodes.new('ShaderNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = .022; nt.links.new(vo.outputs[0], lt.inputs[0]); mx = nt.nodes.new('ShaderNodeMixRGB'); mx.inputs['Color2'].default_value = (.85, .52, .12, 1); nt.links.new(lt.outputs[0], mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(mx.outputs[0], b.inputs['Base Color']); nt.links.new(lt.outputs[0], b.inputs['Metallic'])
    tint(body, por, lambda c: 1.6 * near((.033, -.140, 1.573, .022), (0, -.13, 1.49, .032))(c), (.02, .012, .008)); eyes_glow(eyes, (1, .68, .22), 7); gold = mat('gold', (.90, .58, .18), .22, 1, color2=(.45, .24, .06), bump=.15, wear=(1, .85, .5))
    cloth('robe', (.46, .43, .36), (.20, .17, .13), .010, robe); cloth('robe', (.46, .43, .36), (.20, .17, .13), .008, slv); H = A(arm, 'head')
    halo = [paint(lathe('disc', [(0, .215), (.004, .222), (.010, .222), (.014, .215)], 80, 'Z'), gold), paint(lathe('inner', [(0, .165), (.004, .170), (.010, .170), (.014, .165)], 80, 'Z'), gold)]
    for o in halo: o.data.polygons[-1].select = True; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 6], context='FACES'); bm.to_mesh(o.data); bm.free(); o.modifiers.new('s', 'SOLIDIFY').thickness = .012
    for k in range(24): a = k * math.pi / 12; s2 = plate('ray', [(.165, -.006), (.165, .006), (.330 if k % 2 else .275, 0)], .006, .001); s2.matrix_world = Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'); halo.append(paint(s2, gold))
    for o in halo: o.matrix_world = H @ Matrix.Translation((0, .10, 1.60)) @ Matrix.Rotation(math.pi / 2, 4, 'X') @ o.matrix_world
elif KIND == 'wolf':
    def s(v):
        c = v.co; d = max(0, 1 - ((c.x / .045) ** 2 + ((c.z - 1.515) / .050) ** 2) ** .5) if c.y < -.09 else 0; c.y -= .120 * d ** .75; c.z += .016 * d
        if 1.15 < c.z < 1.42 and abs(c.x) < .24: v.co = c + v.normal * .020
        if abs(c.x) > .24: v.co = c + v.normal * .006
    body, eyes, arm, W = figure({'head': 1.22, 'hand.L': 1.45, 'hand.R': 1.45, 'chest': 1.06}, s, .20); legs = garment(body, arm, 'legs', lambda v: .42 < v.co.z < 1.02 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .022, 12); tear(legs, .22, 10, (.42, .25), 4)
    stalk(arm, 1.55, ((-.30, -.52, 1.05), (-.7, .2, 1.1)), ((.24, -.62, 1.22), (.7, 0, 1.1)), ((.05, -1, -.3), (.2, -.1, -1), .7), ((-.05, -1, .3), (-.2, -.4, -1), .6), (0, -.45, 1)); settle(body, [], [legs], 40)
    hide = mat('hide', (.060, .048, .040), .6, color2=(.018, .014, .013), scale=9, bump=.6, bscale=60); paint(body, hide); tint(body, hide, near((0, -.28, 1.50, .05)), (.010, .008, .008)); eyes_glow(eyes, (1, .62, .10), 5); cloth('rags', (.085, .070, .050), (.025, .020, .016), .014, legs); co, no = posed(body); fur, pale = hair_mat((.060, .046, .036), .45), hair_mat((.14, .115, .09), .45)
    flow = lambda c: (c.x * 1.5, .75, -.9); ok = lambda c: 0 if (c.y < -.13 and 1.44 < c.z < 1.60 and abs(c.x) < .05) or (abs(c.x) > .37 and c.z < .84) or c.z < .06 else 1
    hair(body, lambda c: ok(c) * (1 if c.z > 1.15 or abs(c.x) > .24 else 0), 30000, .070, flow, fur, root=.0008, gravity=.5, clumps=900, clump=.5, post=(co, no)); hair(body, lambda c: 1 if c.y > .0 and c.z > 1.22 and abs(c.x) < .16 and c.z < 1.66 else 0, 12000, .150, flow, pale, root=.0009, gravity=.45, clumps=160, clump=.55, post=(co, no), seed=3); hair(body, lambda c: ok(c) * (1 if c.z < .46 else 0), 9000, .055, flow, fur, root=.0008, clumps=300, post=(co, no), seed=6)
    H = A(arm, 'head'); horn = mat('ear', (.045, .034, .030), .8, bump=.5); claw = mat('claw', (.10, .085, .07), .3)
    for k in (-1, 1): e = paint(lathe('ear', [(0, .034), (.05, .030), (.10, .014), (.125, .001)], 20, 'Z'), horn); e.matrix_world = H @ Matrix.Translation((.058 * k, .0, 1.655)) @ Matrix.Rotation(.30 * k, 4, 'Y') @ Matrix.Rotation(-.35, 4, 'X') @ Matrix.Diagonal((1, .45, 1, 1))
    for k in (-1, 1):
        for zc, d in ((1.512, -1), (1.478, 1)): t = paint(lathe('fang', [(0, .0065), (.015, .004), (.028, .0005)], 10, 'Z'), mat('tooth', (.72, .66, .50), .3, bump=.05)); t.matrix_world = H @ Matrix.Translation((.018 * k, -.255, zc)) @ Matrix.Diagonal((1, 1, d, 1))
elif KIND == 'root':
    def s(v): n = noise.fractal(v.co * 14, 1, 2, 5); v.co += v.normal * (.018 * n + (.016 if v.co.z < .9 else .004))
    body, eyes, arm, W = figure({'head': 1.12, 'hand.L': 1.5, 'hand.R': 1.5, 'farm.L': 1.06, 'farm.R': 1.06}, s, .42); stalk(arm, 1.1); settle(body, [], [], 40)
    bark = mat('bark', (.085, .058, .036), .9, color2=(.018, .013, .010), scale=7, bump=1, bscale=28, stretch=(4, 4, .8), wear=(.20, .15, .09)); paint(body, bark); t = bpy.data.textures.new('b', 'MUSGRAVE'); t.noise_scale = .05; d = body.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .020; tint(body, bark, near((.033, -.135, 1.573, .034), (0, -.13, 1.49, .035)), (.006, .005, .004)); eyes_glow(eyes, (.55, 1, .18), 5); co, no = posed(body)
    moss = hair_mat((.055, .095, .022), .7); hair(body, lambda c: 1 if (c.z > 1.26 and c.y > -.02 or c.z > 1.60) and noise.noise(c * 11) > -.05 else 0, 26000, .034, lambda c: (0, 0, .4), moss, root=.0010, curl=.8, gravity=.1, clumps=500, clump=.3, post=(co, no)); hair(body, lambda c: 1 if abs(c.x) > .22 and noise.noise(c * 9) > .1 else 0, 2500, .22, lambda c: (0, 0, -1), hair_mat((.07, .08, .035), .7), root=.0008, gravity=1.2, curl=.6, clumps=80, post=(co, no), seed=2)
    cu = bpy.data.curves.new('twigs', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 2
    def limb(p, d, L, r, lv):
        sp = cu.splines.new('POLY'); sp.points.add(5); q = V(p)
        for i in range(6):
            sp.points[i].co = (*q, 1); sp.points[i].radius = r * (1 - .85 * i / 5); d = (d + V((R.gauss(0, .22), R.gauss(0, .22), R.gauss(.06, .18)))).normalized()
            if lv and i > 1 and R.random() < .75: limb(q.copy(), (d + V((R.gauss(0, .7), R.gauss(0, .7), .2))).normalized(), L * .6, r * .5, lv - 1)
            q = q + d * L / 5
    for v in R.sample([v for v in body.data.vertices if v.co.z > 1.30 and v.co.y > .02 and v.co.z < 1.40], 9): limb(co[v.index], (no[v.index] + V((0, .2, .9))).normalized(), R.uniform(.25, .50), .016, 2)
    for k in (-1, 1):
        v = min(body.data.vertices, key=lambda v: (v.co - V((.055 * k, -.02, 1.675))).length); limb(co[v.index], V((.5 * k, .1, 1)).normalized(), .42, .015, 3)
    link(bpy.data.objects.new('twigs', cu)); cu.materials.append(bark)
elif KIND == 'skeleton':
    with bpy.data.libraries.load(LIB) as (a, b): b.objects = [n for n in a.objects if n.startswith('GEO-skeletion')]
    S = {o.name.replace('GEO-skeletion.', ''): o for o in b.objects}
    for o in S.values(): link(o)
    bpy.context.view_layer.update(); print('BONES DONE', sorted(S)[:400]); root = [o for o in S.values() if o.parent is None]; base = sum((o.matrix_world.translation for o in root), V()) / len(root); print('ROOT DONE', [o.name for o in root], base)
    for o in root: m = o.matrix_world.copy(); m.translation -= V((base.x, 0, 0)); o.matrix_world = m
    bpy.context.view_layer.update(); get = lambda *k: next(S[n] for n in S if all(q in n for q in k))
    def turn(o, axis, ang): m = o.matrix_world.copy(); p = m.translation.copy(); o.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(ang, 4, axis) @ Matrix.Translation(-p) @ m; bpy.context.view_layer.update()
    def aim(os_, tip, d):
        os_ = os_ if isinstance(os_, list) else [os_]; p = os_[0].matrix_world.translation.copy(); cur = (tip.matrix_world.translation - p).normalized(); q = cur.rotation_difference(V(d).normalized()).to_matrix().to_4x4(); m = Matrix.Translation(p) @ q @ Matrix.Translation(-p); new = [m @ o.matrix_world for o in os_]
        for o, n in zip(os_, new): o.matrix_world = n
        bpy.context.view_layer.update()
    bone = mat('bone', (.50, .43, .30), .6, color2=(.15, .105, .060), scale=12, bump=.6, bscale=70, wear=(.72, .66, .50))
    for o in S.values(): paint(o, bone)
    turn(S['hip'], 'X', .20); B = lambda n, k: S[f'{n}.{k}']
    for k, up, fore, th, sh, ft in (('R', (-.60, -.10, -.05), (.10, -.35, 1), (-.14, .30, -1), (-.06, .62, -1), (-.2, -1, -.50)), ('L', (.30, -.75, -.75), (-.15, -1, .30), (.14, -.62, -1), (.04, .22, -1), (.15, -1, -.22))):
        aim(B('arm_humerus', k), B('arm_ulna', k), up); aim([B('arm_radius', k), B('arm_ulna', k)], B('hand_center', k), fore); aim(B('leg_femur', k), B('leg_tibula', k), th); aim(B('leg_tibula', k), B('foot_talus', k), sh); aim(B('foot_talus', k), B('foot_center', k), ft)
    wR, uR = B('hand_center', 'R'), B('arm_ulna', 'R'); low = min((S[n].matrix_world @ V(c)).z for n in S if n.startswith(('distal', 'metatarsal')) for c in S[n].bound_box if (S[n].matrix_world.translation.z < .3)); m = S['hip'].matrix_world.copy(); m.translation.z -= low; S['hip'].matrix_world = m
    bpy.context.view_layer.update(); skull = next((S[n] for n in S if 'skull' in n or 'cranium' in n), None) or max(S.values(), key=lambda o: (o.matrix_world @ V(o.bound_box[6])).z); bb = [skull.matrix_world @ V(c) for c in skull.bound_box]; cen = sum(bb, V()) / 8; top = max(c.z for c in bb)
    iron = mat('iron', (.20, .19, .19), .5, 1, color2=(.13, .060, .030), scale=10, bump=.5, bscale=40, wear=(.50, .48, .46)); helm = paint(lathe('helm', [(-.085, .155), (-.083, .160), (-.070, .118), (.0, .108), (.045, .078), (.070, .030), (.074, .001)], 56, 'Z'), iron); helm.location = (cen.x, cen.y + .01, top - .040); helm.scale = (1, 1.12, 1); helm.rotation_euler = (.22, 0, 0)
    for k in (-1, 1): light('POINT', (cen.x + .032 * k, cen.y - .060, cen.z + .006), (.25, .75, 1), .35, .008); bpy.ops.mesh.primitive_uv_sphere_add(radius=.0095, location=(cen.x + .032 * k, cen.y - .062, cen.z + .006)); paint(bpy.context.object, mat('soul', (.30, .80, 1), .4, bump=0, emit=14))
    hand = (wR or uR).matrix_world.translation; sw = [paint(plate('blade', [(.05, -.022), (.05, .022), (.62, .016), (.74, 0), (.62, -.016)], .006, .002), iron), paint(plate('cross', [(.03, -.09), (.03, .09), (.05, .085), (.05, -.085)], .018, .003), iron), paint(lathe('hilt', [(-.08, .012), (.03, .012)], 20), mat('grip', (.05, .03, .02), .8))]; place(sw, hand + V((0, -.03, .03)), (-.15, -.25, 1), up=(0, 1, 0))
    hp = S['hip'].matrix_world.translation; rag = tube('rag', [(hp.z + .07 - i * .026, .135 + i * .008, .115 + i * .010, hp.x, hp.y + .005 - i * .003) for i in range(18)], 80); tear(rag, .20, 9, (hp.z - .40, .34), 6); cloth('rag', (.16, .018, .016), (.045, .008, .008), .022, rag); bl = tube('bl', [(hp.z + .075 + d, .146, .126, hp.x, hp.y + .004) for d in (-.018, -.016, .016, .018)], 60); paint(bl, mat('leather', (.06, .032, .018), .6, bump=.4)); finish(bl, .006, 1)
    hl = B('hand_center', 'L').matrix_world.translation; sd = [paint(lathe('wood', [(-.012, .001), (-.012, .225), (.006, .228), (.030, .18), (.050, .09), (.055, .001)], 64), mat('oak', (.13, .07, .035), .7, color2=(.04, .02, .012), scale=8, bump=.6)), paint(lathe('edge', [(-.016, .220), (-.016, .242), (.012, .242), (.016, .220)], 64), iron), paint(lathe('boss', [(.045, .075), (.078, .048), (.092, .018), (.094, .001)], 48), iron)]; place(sd, hl + V((-.03, -.06, 0)), (-.50, -1, .05))

torchlit((0, -.1, 1)); tall = KIND in ('saint', 'root')
render(f'{OUT}/mob_{KIND}.png', 900, 1100, 2.35 if not tall else 2.5, (0, -.18, 1.0 if not tall else 1.05), samples=110)
bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/mob_{KIND}.blend')

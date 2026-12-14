"""The living: Fen the archer and Marda the smith. usage: goods.py -- lib out <fen|marda>"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *

args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT, WHO = args[:3]; reset(); HANDS = [b + s for b in ('hand', 'fing') for s in ('.L', '.R')]; ARMS = [b + s for b in ('uarm', 'farm') for s in ('.L', '.R')]
leather = mat('leather', (.095, .050, .027), .6, color2=(.030, .016, .010), scale=14, bump=.45, bscale=70, wear=(.24, .14, .08)); oak = mat('oak', (.19, .095, .042), .6, color2=(.06, .028, .014), scale=9, bump=.4, bscale=60); iron = mat('iron', (.30, .29, .28), .42, 1, color2=(.14, .09, .06), scale=16, bump=.35, bscale=60, wear=(.72, .70, .66)); brass = mat('brass', (.62, .40, .15), .36, 1, color2=(.22, .12, .05), wear=(.95, .75, .42))


def zone(y0, y1, z0, z1, x1, soft=.02):
    def f(c): e = min(c.y - y0, y1 - c.y, c.z - z0, z1 - c.z, x1 - abs(c.x)); return 0 if e < 0 else min(1, e / soft + .25)
    return f


def cloth(o, name, c, k=.010, **kw): paint(o, mat(name, c, .92, color2=tuple(x * .32 for x in c), scale=7, bump=.5, bscale=230, spec=.15, **kw)); finish(o, .006, 1, k, .05)


def skin_on(body, eyes, c=(.50, .29, .20)):
    m = mat('skin', c, .5, color2=tuple(x * .62 for x in c), scale=12, bump=.2, bscale=140, sss=.15); paint(body, m)
    for e in eyes: eyeball(e, mat('eye', (.50, .45, .40), .15, color2=(.4, .3, .24), bump=0), mat('iris', (.10, .17, .12), .1, bump=0), mat('pupil', (.004, .004, .004), .05, bump=0))


if WHO == 'fen':
    body, eyes = load_body(LIB); arm = rig(body, eyes, {'head': 1.12, 'hand.L': 1.1, 'hand.R': 1.1}); W = lambda v, *n: weight(body, v, n)
    tunic = garment(body, arm, 'tunic', lambda v: 1.0 < v.co.z < 1.44 and W(v, 'head', 'neck') < .5 and W(v, 'farm.L', 'farm.R', *HANDS) < .6, .020, 14); skirt = tube('skirt', [(1.05 - i * .025, .172 + i * .008, .132 + i * .009, 0, -.03 + i * .002) for i in range(15)], 72); skirt.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, skirt)
    legs = garment(body, arm, 'legs', lambda v: .25 < v.co.z < 1.03 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .011, 12); boots = garment(body, arm, 'boots', lambda v: v.co.z < .42, lambda c: .015 + (.007 if c.z < .05 else 0), 8, remesh=.010); brace = garment(body, arm, 'brace', lambda v: W(v, 'farm.L', 'farm.R') > .55 and v.co.z < 1.06, .011, 6)
    hood = garment(body, arm, 'hood', lambda v: W(v, 'head', 'neck') > .4 and (v.co.y > -.085 + max(0, v.co.z - 1.60) * -.6) and v.co.z > 1.42 or v.co.z > 1.645, .024, 14); cowl = tube('cowl', [(1.465 - i * .018, .085 + min(.15, i * .035), .090 + min(.07, i * .022), 0, -.01) for i in range(9)], 64); cowl.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, cowl)
    p = Pose(arm); p.done(); skin_on(body, eyes); show_only(body, lambda v: W(v, 'head', 'neck', *HANDS) > .35)
    green = (.050, .082, .036); cloth(tunic, 'tunic', green, wear=(.12, .16, .08)); cloth(skirt, 'tunic', green); cloth(hood, 'hood', (.036, .056, .030), .006); cloth(cowl, 'hood', (.036, .056, .030), .006); cloth(legs, 'legs', (.095, .075, .052)); paint(boots, leather); finish(boots, 0, 1, .002, .05); paint(brace, leather); finish(brace, .005, 1)
    hair(body, zone(-.16, -.03, 1.600, 1.665, .085, .015), 5000, .055, lambda c: (c.x * 2, -.5, -.5), hair_mat((.28, .095, .030), .45), gravity=.6, clumps=40, clump=.5)
    belt = tube('belt', [(1.055 + d, .186, .146, 0, -.032) for d in (-.02, -.018, .018, .02)], 60); paint(belt, leather); finish(belt, .007, 1); qv = [paint(lathe('quiver', [(-.26, .001), (-.26, .045), (.18, .055), (.185, .048), (.0, .04)], 28), leather)]
    for k in range(6): a = k * 1.05; s = paint(lathe('shaft', [(-.1, .004), (.34, .004)], 8), oak); s.matrix_world = Matrix.Translation((0, math.cos(a) * .022, math.sin(a) * .022)); f = paint(plate('fl', [(.25, -.018), (.33, -.022), (.33, .022), (.25, .018)], .003, 0), mat('fletch', (.36, .03, .025) if k % 2 else (.50, .47, .40), .9)); f.matrix_world = Matrix.Translation((0, math.cos(a) * .022, math.sin(a) * .022)) @ Matrix.Rotation(a, 4, 'X'); qv += [s, f]
    from hg import _place; _place(qv, (-.05, .165, 1.22), (-.28, .22, 1), up=(0, 1, 0))
    cu = bpy.data.curves.new('bow', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .013; cu.bevel_resolution = 3; sp = cu.splines.new('NURBS'); P9 = [(-.17, .70), (-.10, .62), (.03, .42), (.035, .2), (.0, .06), (.0, -.06), (.035, -.2), (.03, -.42), (-.10, -.62), (-.17, -.70)]; sp.points.add(len(P9) - 1); sp.use_endpoint_u = True
    for q, (x, z) in zip(sp.points, P9): q.co = (x, 0, z, 1); q.radius = 1 - .55 * abs(z) / .7
    bow = link(bpy.data.objects.new('bow', cu)); cu.materials.append(oak); arrow = [paint(lathe('arrow', [(0, .0045), (.72, .0045)], 8), oak), paint(plate('head', [(.70, -.006), (.72, -.020), (.79, 0), (.72, .020), (.70, .006)], .006, .001), iron), paint(plate('fl', [(.02, -.018), (.11, -.018), (.11, .018), (.02, .018)], .003, 0), mat('fletch', (.50, .47, .40), .9))]; strings = [paint(lathe('str', [(0, .0022), (1, .0022)], 6), mat('string', (.55, .50, .40), .8, bump=0)) for _ in range(2)]
else:
    body, eyes = load_body(LIB, 'GEO-body_female_realistic')
    for v in body.data.vertices:
        c = v.co
        if abs(c.x) > .17 and c.z > .86: v.co = c + v.normal * .016
        elif .85 < c.z < 1.40: v.co = c + v.normal * .020
        elif c.z <= .85: v.co = c + v.normal * .010
    arm = rig(body, eyes, {'head': 1.10, 'hand.L': 1.2, 'hand.R': 1.2}); W = lambda v, *n: weight(body, v, n)
    shirt = garment(body, arm, 'shirt', lambda v: .92 < v.co.z < 1.40 and W(v, 'head', 'neck') < .45 and W(v, 'farm.L', 'farm.R', *HANDS) < .35 and (abs(v.co.x) < .21 or W(v, *ARMS) > .4), .018, 16); legs = garment(body, arm, 'legs', lambda v: .25 < v.co.z < 1.02 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .014, 14); boots = garment(body, arm, 'boots', lambda v: v.co.z < .38, lambda c: .016 + (.008 if c.z < .05 else 0), 8, remesh=.011); gloves = garment(body, arm, 'gloves', lambda v: W(v, *HANDS) > .25, .008, 1)
    apron = tube('apron', [(1.27 - i * .032, .150 + min(.05, i * .012) + i * .002, -(.165 + i * .0035), 0, -.025) for i in range(27)], 72, gap=2.9); apron.modifiers.new('a', 'ARMATURE').object = arm; transfer(body, apron)
    p = Pose(arm); p.done(); skin_on(body, eyes, (.46, .25, .17)); show_only(body, lambda v: W(v, 'head', 'neck') > .35 or W(v, 'farm.L', 'farm.R', *HANDS) > .5)
    cloth(shirt, 'shirt', (.30, .255, .185), .014); cloth(legs, 'legs', (.065, .058, .055)); paint(apron, mat('apron', (.105, .052, .028), .55, color2=(.025, .013, .009), scale=7, bump=.5, bscale=70, wear=(.24, .13, .07))); finish(apron, .008, 1, .006, .08); paint(boots, leather); finish(boots, 0, 1, .002, .05); paint(gloves, leather); finish(gloves, 0, 1)
    grey = hair_mat((.26, .24, .22), .4); hair(body, zone(-.075, .11, 1.50, 1.70, .12), 14000, .115, lambda c: (-c.x * .8, 1, .15), grey, gravity=.2, clumps=90, clump=.3); bpy.ops.mesh.primitive_uv_sphere_add(radius=.052, location=(0, .135, 1.60)); bun = paint(bpy.context.object, mat('bun', (.30, .28, .26), .6, color2=(.10, .09, .085), scale=30, bump=1, bscale=40, stretch=(1, 4, 1)))
    belt = tube('belt', [(1.03 + d, .212, .185, 0, -.030) for d in (-.022, -.02, .02, .022)], 60); paint(belt, leather); finish(belt, .008, 1)
    ham = [paint(lathe('haft', [(-.10, .013), (-.09, .017), (.34, .015)], 20), oak), paint(plate('head', [(.30, -.105), (.30, .090), (.395, .090), (.395, -.105)], .085, .012), iron)]; place(ham, (0, 0, 1), (0, -1, 0))

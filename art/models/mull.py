"""Mull, the gravedigger: wide hat, long coat, big grey beard, blunderbuss, shovel on his back."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *

args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT = args[0], args[1]; FAST = 'fast' in args
reset(); body, eyes = load_body(LIB); arm = rig(body, eyes, {'head': 1.12, 'hand.L': 1.12, 'hand.R': 1.12})
W = lambda v, *n: weight(body, v, n)
ARMS = [b + s for b in ('uarm', 'farm') for s in ('.L', '.R')]; LEGS = [b + s for b in ('thigh', 'shin') for s in ('.L', '.R')]; HANDS = [b + s for b in ('hand', 'fing') for s in ('.L', '.R')]

# clothes
trousers = garment(body, arm, 'trousers', lambda v: .27 < v.co.z < 1.03 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, lambda c: .014 + .012 * max(0, min(1, (.75 - c.z) / .4)), 14)
shirt = garment(body, arm, 'shirt', lambda v: .95 < v.co.z < 1.455 and W(v, 'head') < .35 and W(v, 'hand.L', 'hand.R') < .4, .010, 12)
boots = garment(body, arm, 'boots', lambda v: v.co.z < .43, lambda c: .017 + (.008 if c.z < .05 else 0) + (.010 if c.z > .36 else 0), 8, remesh=.010)
gloves = garment(body, arm, 'gloves', lambda v: W(v, *HANDS) > .25, .0045, 1)
coat = garment(body, arm, 'coat', lambda v: 1.0 < v.co.z < 1.44 and W(v, 'head', 'neck') < .55 and W(v, *HANDS) < .12 or (v.co.z <= 1.0 and W(v, *ARMS) > .5 and W(v, *HANDS) < .35), lambda c: .026 + (.012 if abs(c.x) > .24 else 0), 16)
skirt = tube('skirt', [(z, .180 + (1.06 - z) * .30, .137 + (1.06 - z) * .33, 0, -.033 + (1.06 - z) * .07) for z in [1.06 - i * .026 for i in range(27)]], 84, gap=.55)
cape = tube('cape', [(1.455 - i * .021, .085 + min(.205, i * .052) + i * .008, .092 + min(.085, i * .034) + i * .008, 0, -.005) for i in range(15)], 84, gap=.35)
for o in (skirt, cape): o.modifiers.new('arm', 'ARMATURE').object = arm; transfer(body, o)

# pose: leaning into the shot, weight on the front foot
p = Pose(arm); p.move('hips', (0, .0, -.055)); p.point('hips', (0, -.10, 1)); p.point('spine', (0, -.20, 1)); p.point('chest', (.02, -.26, 1)); p.point('neck', (0, -.42, 1)); p.point('head', (-.02, -.12, 1))
p.point('thigh.L', (.12, -.62, -1)); p.point('shin.L', (.02, .18, -1)); p.point('foot.L', (.18, -1, -.22)); p.point('thigh.R', (-.14, .34, -1)); p.point('shin.R', (-.08, .55, -1)); p.point('foot.R', (-.25, -1, -.42))
GUN = V((-.13, -.36, 1.235)); AIM = V((-.02, -1, .03)).normalized()
p.reach('R', GUN + V((-.045, .10, -.045)), (-.75, .25, .95)); p.reach('L', GUN + AIM * .33 + V((.055, .05, -.065)), (.42, -.35, .75))
p.hand('R', (.15, -1, .25), (1, .1, .1), 1.5); p.hand('L', (-.35, -1, .30), (-.25, -.1, 1), 1.25); p.done()

# cloth takes the pose, then hangs
collider(body, .006); collider(trousers, .006)
simulate(coat, lambda c: 1 if c.z > 1.30 and abs(c.x) < .22 else .55 if abs(c.x) > .2 else .35, stiff=14, bend=.35, mass=.35, self_col=False)
simulate(skirt, lambda c: 1 if c.z > 1.03 else .0, stiff=10, bend=.35, mass=.45)
collider(coat, .012); simulate(cape, lambda c: 1 if c.z > 1.40 else 0, stiff=10, bend=.3, mass=.4)
run(70); bpy.context.scene.frame_set(70); bake(cape, coat, skirt, trousers, shirt, boots, gloves)
for o in (body, coat, trousers):
    for m in [m for m in o.modifiers if m.type == 'COLLISION']: o.modifiers.remove(m)
show_only(body, lambda v: W(v, 'head', 'neck') > .45); print('SIM DONE', flush=True)

# surfaces
skin = mat('skin', (.47, .255, .165), .50, color2=(.34, .120, .080), scale=14, bump=.30, bscale=140, sss=.18); paint(body, skin); tint(body, skin, near((0, -.168, 1.545, .030), (.045, -.12, 1.545, .035)), (.42, .10, .07)); tint(body, skin, near((.033, -.135, 1.573, .026)), (.17, .065, .05), 'socket')
for e in eyes: eyeball(e, mat('eye', (.50, .44, .38), .15, color2=(.40, .28, .22), scale=3, bump=0, spec=.7), mat('iris', (.10, .16, .20), .1, scale=300, bump=0, spec=.8), mat('pupil', (.004, .004, .004), .05, bump=0, spec=.9))
wool = mat('coat', (.052, .040, .032), .92, color2=(.016, .013, .012), scale=7, bump=.5, bscale=220, wear=(.15, .115, .08), spec=.2)
cloak = mat('cape', (.030, .034, .036), .95, color2=(.010, .012, .014), scale=8, bump=.5, bscale=240, wear=(.09, .095, .09), spec=.15)
for o in (coat, skirt): paint(o, wool); finish(o, .009, 2, .016, .05)
paint(cape, cloak); finish(cape, .009, 2, .010, .05)
paint(trousers, mat('trousers', (.075, .068, .062), .95, color2=(.025, .022, .022), scale=10, bump=.5, bscale=260, spec=.15)); finish(trousers, 0, 2, .016, .045)
paint(shirt, mat('linen', (.36, .30, .21), .9, color2=(.17, .13, .09), scale=8, bump=.4, bscale=300, spec=.2)); finish(shirt, 0, 2, .012, .04)
hide = mat('leather', (.050, .028, .018), .58, color2=(.015, .009, .007), scale=14, bump=.45, bscale=70, wear=(.15, .09, .055), spec=.45)
paint(boots, hide); finish(boots, 0, 1, .003, .05); paint(gloves, mat('glove', (.15, .085, .045), .62, color2=(.05, .028, .016), scale=18, bump=.45, bscale=90, wear=(.30, .19, .11))); finish(gloves, 0, 2, .003, .02)

# things fixed to a bone
def ride(o, bone):
    m = o.matrix_world.copy(); o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = bone; o.matrix_world = m; return o
A = lambda b: arm.matrix_world @ arm.pose.bones[b].matrix @ arm.data.bones[b].matrix_local.inverted()  # rest space to posed space

# hat: felted, sagging brim, sits on the scaled head
hat = lathe('hat', [(1.635, .212), (1.634, .210), (1.645, .16), (1.652, .118), (1.66, .105), (1.70, .100), (1.745, .096), (1.778, .084), (1.790, .055), (1.783, .02), (1.781, .001)], 72, 'Z')
for v in hat.data.vertices:
    c = v.co; r = math.hypot(c.x, c.y); a = math.atan2(c.y, c.x)
    if r > .12: c.z += -.20 * (r - .12) * (1 + .75 * math.cos(2 * a)) + .012 * math.sin(3 * a + 1) * (r - .12) / .12
    if c.z > 1.72 and r < .11: c.z -= .030 * max(0, 1 - abs(c.x) / .05)
    c.y = c.y * 1.12 - .030
band = lathe('band', [(1.656, .1085), (1.658, .1115), (1.682, .1095), (1.684, .106)], 72, 'Z')
for v in band.data.vertices: v.co.y = v.co.y * 1.12 - .030
for o, m in ((hat, mat('felt', (.085, .058, .040), .95, color2=(.030, .021, .016), scale=9, bump=.6, bscale=240, wear=(.17, .12, .08), spec=.15)), (band, mat('band', (.30, .030, .022), .75, color2=(.12, .012, .010), scale=20, bump=.4, bscale=200))):
    paint(o, m); o.matrix_world = A('head') @ Matrix.Translation((0, .0, .012)) @ Matrix.Rotation(math.radians(-2), 4, 'X') @ o.matrix_world; finish(o, .005 if o is hat else .002, 2)

# beard, moustache, brows, hair under the hat. Regions are in the body's rest space.
def zone(y0, y1, z0, z1, x1, soft=.02):
    def f(c):
        e = min(c.y - y0, y1 - c.y, c.z - z0, z1 - c.z, x1 - abs(c.x)); return 0 if e < 0 else min(1, e / soft + .25)
    return f
grey, dark = hair_mat((.30, .26, .22), .42), hair_mat((.17, .145, .125), .42)
face = posed(body); down = lambda c: (c.x * 1.5, -.35, -1)
hair(body, zone(-.21, -.050, 1.425, 1.505, .078, .012), 15000, .175, down, grey, gravity=.5, clumps=70, clump=.55, post=face)
hair(body, zone(-.15, -.015, 1.45, 1.560, .10, .014), 8000, .095, lambda c: (c.x * 2, -.2, -1), dark, gravity=.5, clumps=60, clump=.45, seed=2, post=face)
hair(body, zone(-.22, -.125, 1.508, 1.530, .042, .006), 4200, .062, lambda c: (6 * c.x + (.25 if c.x > 0 else -.25), -.5, -.55), grey, gravity=.6, clumps=16, clump=.6, seed=3, post=face)
hair(body, zone(-.20, -.09, 1.588, 1.602, .056, .005), 1500, .022, lambda c: (5 * c.x, -.6, .25), grey, gravity=.5, clumps=14, clump=.35, seed=4, post=face)
hair(body, zone(-.035, .09, 1.50, 1.655, .12, .02), 9000, .15, lambda c: (c.x, .35, -1), dark, gravity=.7, clumps=60, clump=.5, seed=5, post=face)

# belt, strap
belt = tube('belt', [(1.072 + dz, .192, .150, 0, -.034) for dz in (-.024, -.022, .022, .024)], 72); belt.matrix_world = A('spine') @ belt.matrix_world; paint(belt, hide); finish(belt, .010, 1)
iron = mat('iron', (.30, .29, .28), .42, 1, color2=(.16, .085, .045), scale=16, bump=.35, bscale=60, wear=(.72, .70, .66)); brass = mat('brass', (.62, .40, .15), .36, 1, color2=(.22, .12, .05), scale=14, bump=.3, bscale=60, wear=(.95, .75, .42)); oak = mat('oak', (.20, .095, .042), .55, color2=(.07, .030, .014), scale=9, bump=.4, bscale=60, stretch=(.6, 5, 5), wear=(.36, .20, .10))
bk = plate('buckle', [(-.032, -.030), (.032, -.030), (.032, .030), (-.032, .030)], .010, .004); bk.matrix_world = A('spine') @ Matrix.Translation((0, -.190, 1.072)); paint(bk, brass)

# blunderbuss, along +X
parts = [paint(lathe('barrel', [(-.02, .019), (.0, .021), (.30, .018), (.40, .020), (.47, .030), (.515, .047), (.53, .052), (.532, .046), (.50, .034), (.42, .016), (.30, .012)], 48), iron)]
for x in (.02, .20, .36): parts.append(paint(lathe('ring', [(x, .020), (x + .003, .0245), (x + .015, .0245), (x + .018, .020)], 40), brass))
stock = plate('stock', [(-.30, -.115), (-.285, .005), (-.17, .012), (-.06, .006), (.0, .004), (.32, -.004), (.33, -.028), (.02, -.040), (-.06, -.052), (-.10, -.050), (-.18, -.060)], .036, .011); parts.append(paint(stock, oak)); stock.modifiers.new('sub', 'SUBSURF').render_levels = 1
butt = plate('butt', [(-.308, -.122), (-.293, .010), (-.283, .008), (-.297, -.119)], .042, .004); parts.append(paint(butt, brass))
lock = plate('lock', [(-.075, -.030), (-.065, .010), (.030, .010), (.040, -.018), (.0, -.032)], .046, .004); parts.append(paint(lock, iron)); cock = plate('cock', [(-.055, .005), (-.075, .045), (-.050, .062), (-.030, .050), (-.048, .040), (-.030, .006)], .012, .003); parts.append(paint(cock, iron))
guard = plate('guard', [(-.085, -.050), (-.075, -.078), (-.020, -.078), (-.010, -.042), (-.018, -.042), (-.026, -.070), (-.070, -.070), (-.077, -.050)], .012, .003); parts.append(paint(guard, brass)); place(parts, GUN, AIM)

# shovel slung across the back
sh = [paint(lathe('haft', [(-.50, .014), (-.49, .0165), (.0, .0155), (.42, .0165), (.43, .015)], 32), oak), paint(lathe('socket', [(.36, .019), (.365, .023), (.50, .021), (.52, .012)], 32), iron)]
blade = plate('blade', [(.46, -.085), (.465, .085), (.60, .098), (.70, .082), (.765, .045), (.79, .0), (.765, -.045), (.70, -.082), (.60, -.098)], .005, .002, dish=.022); sh.append(paint(blade, iron)); blade.modifiers.new('sub', 'SUBSURF').render_levels = 1
grip = lathe('grip', [(-.06, .012), (-.055, .016), (.055, .016), (.06, .012)], 28); grip.matrix_world = Matrix.Translation((-.50, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'); sh.append(paint(grip, oak))
back = A('chest') @ V((-.02, .205, 1.20)); place(sh, back, (.10, .34, 1), up=(0, 1, 0))

# lantern on the belt: the one warm thing he carries
lan = [paint(lathe('base', [(-.100, .001), (-.100, .040), (-.092, .043), (-.084, .036), (-.083, .001)], 32, 'Z'), iron), paint(lathe('cap', [(.0, .001), (.0, .042), (.006, .044), (.022, .020), (.036, .012), (.038, .001)], 32, 'Z'), iron), paint(lathe('flame', [(-.082, .001), (-.078, .017), (-.055, .021), (-.030, .010), (-.014, .001)], 20, 'Z'), mat('fire', (1, .50, .13), .5, emit=12))]
for k in range(5): a = k * 2 * math.pi / 5; r = lathe('bar', [(-.086, .0032), (.002, .0032)], 10, 'Z'); r.matrix_world = Matrix.Translation((math.cos(a) * .036, math.sin(a) * .036, 0)); lan.append(paint(r, iron))
ringo = bpy.data.meshes.new('ring'); bpy.ops.mesh.primitive_torus_add(major_radius=.024, minor_radius=.0032, rotation=(0, math.pi / 2, 0), location=(0, 0, .058)); lan.append(paint(bpy.context.object, iron))
hip = A('hips') @ V((-.245, -.075, .985))
for o in lan: o.matrix_world = Matrix.Translation(hip) @ Matrix.Scale(1.25, 4) @ o.matrix_world
light('POINT', hip + V((-.03, -.02, -.05)), (1, .50, .18), 5, .03)

torchlit((0, 0, 1)); s = 48 if FAST else 160
render(OUT + '/mull.png', 900, 1000, 2.15, (0, -.12, .90), samples=s)
render(OUT + '/mull_face.png', 800, 800, .62, (0, -.30, 1.50), samples=s, yaw=52)
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/mull.blend')

"""A footman: iron from Marda's forge with nobody inside, only a light behind the visor."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *
import hg

VAR = globals().get('VAR', 1)  # 1 footman, 2 spearman, 3 knight
args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT = args[0], args[1]; FAST = 'fast' in args
reset(); body, eyes = load_body(LIB); arm = rig(body, eyes, {'head': 1.06, 'hand.L': 1.14, 'hand.R': 1.14}); W = lambda v, *n: weight(body, v, n)
HANDS = [b + s for b in ('hand', 'fing') for s in ('.L', '.R')]
iron = mat('plate', (.30, .31, .33), .34, 1, color2=(.115, .085, .065), scale=13, bump=.30, bscale=26, wear=(.80, .80, .82)); dark = mat('mail', (.085, .085, .092), .50, 1, color2=(.035, .028, .024), scale=30, bump=1.0, bscale=330); hide = mat('leather', (.070, .036, .020), .6, color2=(.022, .012, .008), scale=14, bump=.45, bscale=70, wear=(.22, .13, .07)); brass = mat('brass', (.60, .38, .14), .36, 1, color2=(.20, .11, .05), scale=14, bump=.3, bscale=60, wear=(.95, .75, .42)); oak = mat('oak', (.17, .085, .040), .6, color2=(.055, .026, .013), scale=9, bump=.4, bscale=60, stretch=(.6, 5, 5))
ember = mat('ember', (1, .42, .08), .5, emit=7); void = mat('void', (.004, .003, .003), 1, bump=0)

mail = garment(body, arm, 'mail', lambda v: .80 < v.co.z < 1.46 and W(v, 'head') < .5 and W(v, *HANDS) < .4, .014, 10); legs = garment(body, arm, 'legs', lambda v: .1 < v.co.z < .92 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .012, 8)
def shell(name, keep, off, smooth, thick): o = garment(body, arm, name, keep, off, smooth); return o, thick
bone = lambda n, lo=.6: (lambda v: W(v, n + '.L', n + '.R') > lo)
plates = [shell('cuirass', lambda v: 1.09 < v.co.z < 1.40 and W(v, 'uarm.L', 'uarm.R') < .35 and abs(v.co.x) < .17, .034, 22, .007), shell('fauld', lambda v: .93 < v.co.z < 1.10 and abs(v.co.x) < .24 and W(v, *HANDS, 'farm.L', 'farm.R') < .1, lambda c: .036 + (1.10 - c.z) * .16, 18, .006),
          shell('pauldron', lambda v: v.co.z > 1.235 and W(v, 'uarm.L', 'uarm.R') > .42, .040, 14, .008), shell('rerebrace', lambda v: 1.13 < v.co.z < 1.245 and abs(v.co.x) > .2 and W(v, 'uarm.L', 'uarm.R') > .7, .022, 10, .005), shell('vambrace', lambda v: .89 < v.co.z < 1.075 and W(v, 'farm.L', 'farm.R') > .7, .019, 12, .005),
          shell('cuisse', lambda v: .55 < v.co.z < .84 and W(v, 'thigh.L', 'thigh.R') > .7, .024, 14, .006), shell('poleyn', lambda v: .425 < v.co.z < .565 and v.co.y < .035, .038, 8, .007), shell('greave', lambda v: .11 < v.co.z < .42 and W(v, 'shin.L', 'shin.R') > .6, .020, 14, .006)]
if VAR == 2:
    for o, _ in plates[2:4] + plates[5:]: bpy.data.objects.remove(o)
    plates = [plates[0], plates[1], plates[4]]
boots = garment(body, arm, 'boots', lambda v: v.co.z < .15, lambda c: .015 + (.008 if c.z < .05 else 0), 6, remesh=.010); gloves = garment(body, arm, 'gloves', lambda v: W(v, *HANDS) > .25, .008, 1)
tab = tube('tabard', [(1.375 - i * .030, .172 + i * .0035 + max(0, i - 10) * .006, .150 + i * .0012 + max(0, i - 10) * .008, 0, -.030) for i in range(25)], 84)
bm = bmesh.new(); bm.from_mesh(tab.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if abs(f.calc_center_median().x) > .118 + max(0, 1.1 - f.calc_center_median().z) * .10], context='FACES'); bm.to_mesh(tab.data); bm.free(); tab.modifiers.new('arm', 'ARMATURE').object = arm; transfer(body, tab)

p = Pose(arm); p.move('hips', (0, -.02, -.085)); p.point('hips', (0, -.08, 1)); p.point('spine', (.02, -.16, 1)); p.point('chest', (.10, -.20, 1)); p.point('neck', (0, -.30, 1)); p.point('head', (-.02, -.06, 1))
p.point('thigh.L', (.16, -.66, -1)); p.point('shin.L', (.05, .24, -1)); p.point('foot.L', (.16, -1, -.22)); p.point('thigh.R', (-.18, .28, -1)); p.point('shin.R', (-.12, .62, -1)); p.point('foot.R', (-.35, -1, -.40))
p.reach('R', (-.34, .02, 1.50), (-.75, .35, 1.05)); p.reach('L', (.10, -.42, 1.12), (.62, -.1, .80)); BL = V((-.06, -.62, .80)).normalized(); p.hand('R', (.0, -.75, .35), (.9, -.2, .3), 1.75); p.hand('L', (-.75, -.45, .1), (0, .9, -.1), 1.5); p.done()
collider(body, .006)
for o, _ in plates[:2]: collider(o, .004)
simulate(tab, lambda c: 1 if c.z > 1.30 else .12 if c.z > 1.08 else 0, stiff=9, bend=.3, mass=.35, self_col=False); run(64); bpy.context.scene.frame_set(64); allp = [o for o, _ in plates]; bake(tab, mail, legs, boots, gloves, *allp)
for m in [m for m in body.modifiers if m.type == 'COLLISION']: body.modifiers.remove(m)
print('SIM DONE', flush=True)
show_only(body, lambda v: False)
for e in eyes: bpy.data.objects.remove(e)
for o, t in plates: paint(o, iron); finish(o, t, 2, .0022, .09)
paint(mail, dark); finish(mail, 0, 2, .004, .03); paint(legs, dark); finish(legs, 0, 2, .004, .03); paint(boots, iron); finish(boots, 0, 1, .001, .05); paint(gloves, hide); finish(gloves, 0, 1)
TC = {1: (.185, .018, .014), 2: (.150, .105, .045), 3: (.022, .050, .150)}[VAR]; red = mat('tabard', TC, .93, color2=tuple(x * .33 for x in TC), scale=7, bump=.5, bscale=240, spec=.15, wear=tuple(min(1, x * 1.7 + .03) for x in TC)); paint(tab, red); finish(tab, .004, 2, .010, .06)
A = lambda b: arm.matrix_world @ arm.pose.bones[b].matrix @ arm.data.bones[b].matrix_local.inverted()

# kettle helm over a closed, empty visor
BOWL = {1: [(1.600, .165), (1.598, .170), (1.606, .168), (1.624, .122), (1.634, .112), (1.690, .104), (1.735, .080), (1.762, .042), (1.772, .012), (1.774, .001)], 2: [(1.600, .112), (1.602, .118), (1.625, .116), (1.680, .104), (1.740, .070), (1.785, .030), (1.830, .006), (1.832, .001)], 3: [(1.600, .112), (1.602, .118), (1.640, .117), (1.710, .104), (1.745, .080), (1.757, .040), (1.760, .001)]}[VAR]
RIM = [(1.594, .166), (1.596, .174), (1.604, .174), (1.606, .166)] if VAR == 1 else [(1.590, .112), (1.592, .122), (1.612, .122), (1.614, .112)]
helm = [paint(lathe('bowl', BOWL, 64, 'Z'), iron), paint(lathe('rim', RIM, 64, 'Z'), brass), paint(lathe('face', [(1.415, .105), (1.418, .110), (1.46, .104), (1.54, .101), (1.63, .103), (1.632, .09)], 64, 'Z'), iron)]
bm = bmesh.new(); bm.from_mesh(helm[2].data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .01], cuts=7); slit = lambda c: c.y < -.03 and 1.560 < c.z < 1.584 and abs(c.x) > .010
bmesh.ops.delete(bm, geom=[f for f in bm.faces if slit(f.calc_center_median()) or len(f.verts) > 6], context='FACES'); bm.to_mesh(helm[2].data); bm.free(); helm[2].modifiers.new('s', 'SOLIDIFY').thickness = .005; ridge = plate('ridge', [(1.42, -.004), (1.63, -.004), (1.63, .010), (1.42, .014)], .012, .003); ridge.matrix_world = Matrix.Translation((0, -.108, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z') @ Matrix.Rotation(-math.pi / 2, 4, 'Y'); helm.append(paint(ridge, brass))
core = lathe('core', [(1.50, .001), (1.51, .050), (1.57, .075), (1.62, .050), (1.63, .001)], 32, 'Z'); helm.append(paint(core, ember)); chin = lathe('gorget', [(1.375, .135), (1.378, .140), (1.42, .112), (1.445, .104), (1.447, .098)], 56, 'Z'); helm.append(paint(chin, iron))
for o in helm:
    for v in o.data.vertices: v.co.y = v.co.y * 1.10 - .042
    o.matrix_world = A('head') @ o.matrix_world
    if o not in (core,): s2 = o.modifiers.new('b', 'BEVEL'); s2.width = .0015; s2.limit_method = 'ANGLE'
belt = tube('belt', [(1.085 + dz, .205, .178, 0, -.032) for dz in (-.02, -.018, .018, .02)], 72); belt.matrix_world = A('spine') @ belt.matrix_world; paint(belt, hide); finish(belt, .008, 1)

# sword raised to strike, round shield forward
hr = arm.matrix_world @ arm.pose.bones['hand.R'].tail; sw = [paint(plate('blade', [(.05, -.024), (.05, .024), (.66, .017), (.78, .0), (.66, -.017)], .006, .0025), mat('edge', (.50, .52, .55), .22, 1, color2=(.22, .20, .19), scale=18, bump=.15, bscale=50, wear=(.95, .95, .97))), paint(plate('cross', [(.030, -.105), (.030, .105), (.050, .098), (.050, -.098)], .020, .004), brass), paint(lathe('hilt', [(-.085, .012), (-.02, .0145), (.03, .012)], 24), hide), paint(lathe('pommel', [(-.118, .001), (-.114, .016), (-.100, .022), (-.088, .014), (-.086, .001)], 24), brass)]; place(sw, hr + V((.0, .0, .0)), (-.10, .35, 1), up=(0, 1, 0))
hl = arm.matrix_world @ arm.pose.bones['hand.L'].head; sd = [paint(lathe('wood', [(-.012, .001), (-.012, .255), (.006, .258), (.030, .20), (.050, .10), (.055, .001)], 64), oak), paint(lathe('edge', [(-.016, .250), (-.016, .272), (.012, .272), (.016, .250)], 64), iron), paint(lathe('boss', [(.045, .085), (.052, .085), (.078, .055), (.092, .020), (.094, .001)], 48), iron), paint(lathe('band', [(.030, .158), (.0335, .172), (.030, .184), (.027, .184)], 64), brass)]; place(sd, hl + V((-.02, -.085, .02)), (-.42, -1, .05))
if VAR > 1:
    for o in sw + sd: bpy.data.objects.remove(o)
    hg.PLACED.clear()
if VAR == 2: sw = [paint(lathe('haft', [(-.95, .011), (-.94, .0145), (.95, .0135)], 20), oak), paint(plate('tip', [(.93, -.014), (.98, -.034), (1.22, 0), (.98, .034), (.93, .014)], .012, .003), iron)]; place(sw, hr, (0, -1, .2))
if VAR == 3:
    sw = [paint(plate('blade', [(.06, -.034), (.06, .034), (1.02, .024), (1.16, 0), (1.02, -.024)], .009, .003), mat('edge', (.50, .52, .55), .22, 1, color2=(.22, .20, .19), scale=18, bump=.15, bscale=50, wear=(.95, .95, .97))), paint(plate('cross', [(.030, -.15), (.030, .15), (.056, .14), (.056, -.14)], .024, .005), brass), paint(lathe('hilt', [(-.20, .012), (-.05, .016), (.04, .013)], 24), hide), paint(lathe('pommel', [(-.245, .001), (-.238, .022), (-.218, .030), (-.198, .016), (-.196, .001)], 24), brass)]; place(sw, hr, (0, .3, 1))
    HM = A('head'); R2 = random.Random(2); plume = bpy.data.hair_curves.new('plume'); N2 = 2600; plume.add_curves([8] * N2); pp = []
    for q in range(N2):
        u = R2.random(); b0 = V((R2.gauss(0, .006), -.05 + u * .11, 1.752 - abs(u - .4) * .02)); d = V((R2.gauss(0, .16), .25 + u * .9, 1.25 - u * .9)).normalized(); L2 = .30 * R2.uniform(.7, 1.1)
        for w in range(8): pp += tuple(HM @ b0); b0 = b0 + d * L2 / 7; d = (d + V((0, .10, -.20))).normalized()
    plume.points.foreach_set('position', pp); plume.points.foreach_set('radius', [.0016 * (1 - .7 * (w / 7)) for _ in range(N2) for w in range(8)]); plume.materials.append(hair_mat((.34, .018, .016), .5)); link(bpy.data.objects.new('plume', plume))
eye = A('head') @ V((0, -.20, 1.572)); light('POINT', eye, (1, .45, .12), 3.2, .02)
torchlit((0, -.05, 1)); s = 48 if FAST else 160
render(OUT + '/soldier.png', 900, 1000, 2.35, (0, -.14, 1.02), samples=s)
render(OUT + '/soldier_face.png', 800, 800, .80, (0, -.22, 1.40), samples=s, yaw=42)
bpy.ops.wm.save_as_mainfile(filepath=OUT + '/soldier.blend')

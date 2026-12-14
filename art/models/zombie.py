"""Tom Barley: a townsman in the clothes he was buried in."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *

VAR = globals().get('VAR', 1); NAME = 'zombie' if VAR == 1 else f'zombie{VAR}'; pick = lambda *o: o[VAR - 1]
args = sys.argv[sys.argv.index('--') + 1:]; LIB, OUT = args[0], args[1]; FAST = 'fast' in args
reset(); body, eyes = load_body(LIB)
for v in body.data.vertices:  # starve him and drop the jaw
    c, n = v.co, v.normal
    if .95 < c.z < 1.16: v.co = c - n * .020 * math.sin((c.z - .95) / .21 * math.pi)
    if 1.50 < c.z < 1.56 and .035 < abs(c.x) < .08 and c.y < -.04: v.co = v.co - n * .007
    if c.z < .9 or abs(c.x) > .24: v.co = v.co - n * .004
    if 1.545 < c.z < 1.60: v.co.y += .006 * max(0, 1 - abs(abs(c.x) - .034) / .022)
open_jaw(body, .50)
arm = rig(body, eyes, {'head': 1.10, 'hand.L': 1.16, 'hand.R': 1.16}); W = lambda v, *n: weight(body, v, n)
ARMS = [b + s for b in ('uarm', 'farm') for s in ('.L', '.R')]; HANDS = [b + s for b in ('hand', 'fing') for s in ('.L', '.R')]
trousers = garment(body, arm, 'trousers', lambda v: .17 < v.co.z < 1.02 and W(v, *HANDS) < .1 and abs(v.co.x) < .25, .015, 12); tear(trousers, .20, 11, (.17, .30), 3)
shirt = garment(body, arm, 'shirt', lambda v: .90 < v.co.z < 1.43 and W(v, 'head', 'neck') < .5 and W(v, 'farm.L', 'farm.R', *HANDS) < .75 and (abs(v.co.x) < .2 or W(v, *ARMS) > .4), .018, 14); tear(shirt, pick(.25, .33), 9, (.90, .12), 7 * VAR)
vest = garment(body, arm, 'vest', lambda v: .96 < v.co.z < 1.40 and W(v, 'uarm.L', 'uarm.R') < .45 and abs(v.co.x) < .19 and not (abs(v.co.x) < .045 and v.co.y < 0), .030, 16); tear(vest, .17, 8, (.96, .10), 11)
p = Pose(arm); p.move('hips', (0, 0, -.05)); p.point('hips', (.06, -.10, 1)); p.point('spine', (-.10, -.34, 1)); p.point('chest', (.05, -.46, 1)); p.point('neck', (.10, -.95, 1)); p.point('head', pick((.36, -.42, 1), (-.45, -.20, 1)), pick(.25, -.3))
p.point('thigh.L', (.16, -.42, -1)); p.point('shin.L', (.10, .36, -1)); p.point('foot.L', (.40, -1, -.28)); p.point('thigh.R', (-.10, .22, -1)); p.point('shin.R', (-.16, .62, -1)); p.point('foot.R', (-.55, -1, -.62))
p.reach('R', *pick(((-.16, -.62, 1.30), (-.70, -.1, .95)), ((-.36, -.30, .86), (-.60, .3, .95)))); p.reach('L', *pick(((.20, -.50, 1.02), (.60, .15, .9)), ((.16, -.66, 1.38), (.65, -.1, 1.0)))); p.hand('R', *pick(((.10, -1, .12), (.25, -.15, -1), .55), ((.15, -.55, -1), (.9, .1, 0), .7))); p.hand('L', *pick(((-.20, -1, -.30), (-.45, -.1, -1), .80), ((-.05, -1, .45), (-.1, -.5, -1), .5))); p.done()
collider(body, .005); simulate(shirt, lambda c: 1 if c.z > 1.36 else .30 if abs(c.x) > .2 else .06, stiff=9, bend=.2, mass=.3, self_col=False); run(60); bpy.context.scene.frame_set(60); bake(shirt, trousers, vest)
for m in [m for m in body.modifiers if m.type == 'COLLISION']: body.modifiers.remove(m)
print('SIM DONE', flush=True)
flesh = mat('dead', (.215, .255, .175), .52, color2=(.085, .060, .062), scale=10, bump=.55, bscale=70, sss=.10, spec=.5); paint(body, flesh)
nt = flesh.node_tree; b = nt.nodes['Principled BSDF']; src = b.inputs['Base Color'].links[0].from_socket; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5.5; n.inputs['Detail'].default_value = 9; r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .60; r.color_ramp.elements[1].position = .67; mx = nt.nodes.new('ShaderNodeMixRGB'); mx.inputs['Color2'].default_value = (.085, .010, .008, 1); tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector']); nt.links.new(n.outputs['Fac'], r.inputs['Fac']); nt.links.new(r.outputs['Color'], mx.inputs['Fac']); nt.links.new(src, mx.inputs['Color1']); nt.links.new(mx.outputs[0], b.inputs['Base Color'])  # open sores
tint(body, flesh, lambda c: 1.25 * near((.033, -.135, 1.573, .034))(c), (.030, .012, .016), 'socket'); tint(body, flesh, lambda c: 1.5 * near((0, -.125, 1.490, .036))(c), (.045, .006, .006), 'mouth'); tint(body, flesh, lambda c: .8 * near((.055, -.09, 1.52, .035))(c), (.07, .055, .055), 'cheek')
for e in eyes: eyeball(e, mat('eye', (.55, .58, .48), .2, color2=(.35, .25, .20), scale=4, bump=0), mat('glow', (.45, 1, .85), .3, bump=0, emit=3.2), mat('core', (.8, 1, .95), .3, bump=0, emit=5), .0070, .0034)
for o, m, k in ((trousers, mat('trouser', (.060, .052, .046), .95, color2=(.018, .015, .013), scale=8, bump=.6, bscale=220, spec=.12), .012), (shirt, mat('shirt', pick((.235, .205, .155), (.075, .095, .115)), .95, color2=pick((.070, .050, .034), (.022, .026, .032)), scale=6, bump=.5, bscale=260, spec=.12), .012), (vest, mat('vest', pick((.105, .030, .022), (.070, .060, .032)), .9, color2=pick((.030, .010, .009), (.022, .019, .012)), scale=8, bump=.5, bscale=200, spec=.15, wear=(.20, .10, .07)), .008)): paint(o, m); finish(o, .005, 2, k, .045)
def zone(y0, y1, z0, z1, x1, soft=.02):
    def f(c): e = min(c.y - y0, y1 - c.y, c.z - z0, z1 - c.z, x1 - abs(c.x)); return 0 if e < 0 else min(1, e / soft + .25)
    return f
from mathutils import noise
patch = lambda c: zone(-.09, .10, 1.56, 1.72, .12)(c) * (1 if noise.noise(V(c) * 16 + V((VAR * 3, 0, 0))) > pick(-.12, -.35) else 0)
hair(body, patch, 9000, .13, lambda c: (c.x * 3, .3, -.6), hair_mat((.020, .014, .011), .55), root=.0006, gravity=.9, clumps=34, clump=.65, curl=.35)
torchlit((0, -.1, 1)); s = 48 if FAST else 160
render(OUT + f'/{NAME}.png', 900, 1000, 2.15, (0, -.22, .90), samples=s)
render(OUT + f'/{NAME}_face.png', 800, 800, .70, (.04, -.46, 1.42), samples=s, yaw=48)
bpy.ops.wm.save_as_mainfile(filepath=OUT + f'/{NAME}.blend')

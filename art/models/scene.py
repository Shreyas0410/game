"""Night at the gate: every character in one torchlit frame, lit and framed like the game."""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from hg import *
from mathutils import noise

args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[1]; FAST = 'fast' in args; R = random.Random(4)
sc = reset()
stone = mat('stone', (.130, .122, .112), .88, color2=(.040, .040, .042), scale=3.2, bump=.8, bscale=26, spec=.25); stone2 = mat('stone2', (.185, .165, .135), .86, color2=(.065, .056, .048), scale=3.2, bump=.8, bscale=26, spec=.25)
mortar = mat('mortar', (.030, .027, .025), 1, bump=.6, bscale=40); dirt = mat('dirt', (.085, .062, .042), .95, color2=(.022, .020, .016), scale=1.6, bump=1.0, bscale=14, spec=.15); grave = mat('grave', (.120, .130, .128), .9, color2=(.030, .042, .034), scale=7, bump=.8, bscale=30)
wood = mat('wood', (.090, .050, .027), .8, color2=(.026, .015, .010), scale=5, bump=.7, bscale=40, stretch=(5, 5, .6)); iron = mat('iron', (.10, .10, .105), .5, .9, color2=(.06, .035, .022), scale=14, bump=.4, bscale=50); bark = mat('bark', (.020, .019, .020), .95, bump=.9, bscale=20); flame = mat('flame', (1, .36, .06), .5, bump=0, emit=14)


def blocks(y0, y1, z0, z1, x, depth=.5, size=(.42, .27), skip=None, m=stone):
    """Dressed stone laid in courses, each block a little wrong."""
    bm = bmesh.new(); z = z0
    while z < z1 - .04:
        h = min(size[1] * R.uniform(.88, 1.12), z1 - z + .02); y = y0
        while y < y1 - .03:
            w = size[0] * R.uniform(.55, 1.5); w = y1 - y if y1 - y - w < size[0] * .45 else w; c = V((x + R.uniform(-.035, .035), y + w / 2, z + h / 2))
            if not (skip and skip(c.y, c.z)):
                g = bmesh.ops.create_cube(bm, size=1); rot = Matrix.Rotation(R.uniform(-.02, .02), 4, 'X') @ Matrix.Rotation(R.uniform(-.03, .03), 4, 'Z'); bmesh.ops.transform(bm, matrix=Matrix.Translation(c) @ rot @ Matrix.Diagonal((depth, w - .022, h - .020, 1)), verts=g['verts'])
            y += w
        z += h
    me = bpy.data.meshes.new('blocks'); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new('blocks', me)); b = o.modifiers.new('b', 'BEVEL'); b.width = .030; b.segments = 2; s = o.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = 0; s.render_levels = 2
    t = bpy.data.textures.new('rough', 'CLOUDS'); t.noise_scale = .16; t.noise_depth = 4; d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = .055; d.mid_level = .5; d.texture_coords = 'GLOBAL'; return paint(o, m)


def box(y0, y1, z0, z1, x0, x1, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = bpy.context.object; o.scale = (x1 - x0, y1 - y0, z1 - z0); paint(o, m); b = o.modifiers.new('b', 'BEVEL'); b.width = .02; return o


arch = lambda cy, r, spring: (lambda y, z: abs(y - cy) < r and (z < spring or (y - cy) ** 2 + (z - spring) ** 2 < r * r))
# ground, rolling away into the graveyard
bpy.ops.mesh.primitive_grid_add(x_subdivisions=160, y_subdivisions=220, size=1, location=(3, -1, 0)); g = bpy.context.object; g.scale = (26, 34, 1); bpy.ops.object.transform_apply(scale=True, location=True)
for v in g.data.vertices:
    c = v.co; n = noise.fractal(V((c.x * .55, c.y * .55, 0)), 1, 2, 4); far = max(0, c.x - 2.5); v.co.z = -.03 + n * (.030 + far * .05) + (far * .10 if c.y < .2 else 0)
paint(g, dirt)
# curtain wall and gate tower
W0 = 1.75; gate = arch(-.15, .92, 1.75); box(1.4, 9, -.2, 3.55, W0 + .12, W0 + .9, mortar); blocks(1.5, 9, -.05, 3.5, W0 + .15); blocks(1.5, 9, 3.45, 3.62, W0 + .05, .8, (.55, .20), m=stone2)
for k in range(9): blocks(1.75 + k * .95, 2.25 + k * .95, 3.62, 4.12, W0 + .12, .5, (.50, .26))
box(-1.65, -1.10, -.2, 5.2, W0 - .33, W0 + .8, mortar); box(.80, 1.55, -.2, 5.2, W0 - .33, W0 + .8, mortar); box(-1.65, 1.55, 2.75, 5.2, W0 - .33, W0 + .8, mortar); blocks(-1.70, 1.50, -.05, 5.1, W0 - .32, .55, (.50, .31), skip=gate); blocks(-1.78, 1.60, 5.08, 5.28, W0 - .40, .8, (.6, .22), m=stone2)
for k in range(4): blocks(-1.72 + k * .90, -1.20 + k * .90, 5.28, 5.85, W0 - .33, .55, (.52, .29))
for k in range(13):  # voussoirs
    a = math.pi * (k + .5) / 13; bpy.ops.mesh.primitive_cube_add(size=1, location=(W0 - .42, -.15 + math.cos(a) * 1.06, 1.75 + math.sin(a) * 1.06)); o = bpy.context.object; o.scale = (.62, .34, .23); o.rotation_euler = (a, 0, 0); paint(o, stone2); b = o.modifiers.new('b', 'BEVEL'); b.width = .025
box(-1.2, .9, -.2, 2.9, W0 + .55, W0 + .6, mat('void', (.004, .004, .005), 1, bump=0))
for k in range(7): paint(lathe('bar', [(.95, .001), (1.02, .026), (3.0, .026)], 12, 'Z'), iron).location = (W0 + .05, -.15 + (k - 3) * .25, .10)
for z in (1.35, 1.85, 2.35): o = paint(lathe('rail', [(-.92, .022), (.92, .022)], 12), iron); o.matrix_world = Matrix.Translation((W0 + .03, -.15, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')


def torch(y, z, x, power=85):
    for o in (paint(lathe('stick', [(-.42, .018), (.0, .030)], 14, 'Z'), wood), paint(lathe('cup', [(-.07, .030), (.02, .062), (.03, .062), (.02, .050)], 20, 'Z'), iron)): o.location = (x, y, z)
    f = lathe('flame', [(-.01, .001), (.02, .048), (.08, .060), (.16, .040), (.25, .016), (.33, .001)], 24, 'Z')
    for v in f.data.vertices: k = max(0, v.co.z); v.co.x += math.sin(k * 17 + y) * k * .16; v.co.y += math.cos(k * 13 + y * 2) * k * .22
    paint(f, flame).location = (x, y, z); f.visible_shadow = False; light('POINT', (x - .10, y, z + .16), (1, .50, .20), power, .07)


torch(1.22, 2.15, W0 - .72); torch(-1.42, 2.15, W0 - .72); torch(3.55, 2.05, W0 - .28, 95)
# the forge: a furnace mouth in the wall, anvil in front
fy = 5.1; box(fy - .95, fy + .95, -.1, 2.1, W0 - .55, W0 + .1, mortar); blocks(fy - 1.0, fy + .9, -.05, 2.1, W0 - .55, .45, (.34, .22), skip=arch(fy, .46, .85), m=stone2); box(fy - .5, fy + .5, .42, .52, W0 - .75, W0, iron)
for k in range(46): bpy.ops.mesh.primitive_ico_sphere_add(radius=R.uniform(.05, .10), location=(W0 - .55 + R.uniform(0, .3), fy + R.uniform(-.40, .40), .55 + R.uniform(0, .14))); paint(bpy.context.object, mat('coal', (1, .22 + R.random() * .2, .03), .8, color2=(.02, .008, .006), scale=9, bump=.4, emit=0) if k % 3 else flame)
light('AREA', (W0 - .62, fy, .85), (1, .38, .10), 150, .7, (W0 - 4, fy - .6, .4)); light('POINT', (W0 - .75, fy, .9), (1, .42, .12), 60, .2)
an = [paint(plate('anvil', [(-.34, .16), (-.12, .20), (.22, .20), (.22, .08), (.08, .04), (.06, -.06), (.14, -.12), (-.12, -.12), (-.04, -.06), (-.06, .04), (-.16, .08)], .15, .014), iron)]; place(an, (.55, 4.15, .72), (0, -1, 0)); st = paint(lathe('stump', [(-.02, .25), (.58, .22), (.60, .20), (.60, .001)], 24, 'Z'), wood); st.location = (.55, 4.15, 0)
# graveyard
for y, x, t, s in ((-2.55, 1.7, .10, 1), (-3.5, 2.5, -.14, 1.15), (-4.35, 1.55, .06, .9), (-5.2, 2.9, .12, 1.1), (-6.1, 1.9, -.08, 1), (-3.0, 4.2, .05, 1), (-4.9, 4.8, -.1, 1), (-6.6, 4.0, .1, 1.1), (-2.2, 5.5, 0, 1)):
    pts = [(-.27, -.25), (.27, -.25), (.27, .58)] + [(math.cos(a) * .27, .58 + math.sin(a) * .24) for a in [math.pi * k / 10 for k in range(1, 10)]] + [(-.27, .58)]; o = paint(plate('stone', pts, .13, .016), grave); o.matrix_world = Matrix.Translation((x, y, .08 + max(0, x - 2.5) * .10)) @ Matrix.Rotation(math.pi / 2 + R.uniform(-.25, .25), 4, 'Z') @ Matrix.Rotation(t, 4, 'Y') @ Matrix.Scale(s, 4)


def tree(base, h, seed):
    T = random.Random(seed); cu = bpy.data.curves.new('tree', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 3
    def limb(p, d, L, r, lvl):
        n = 6; sp = cu.splines.new('POLY'); sp.points.add(n - 1); q = V(p)
        for i in range(n):
            sp.points[i].co = (*q, 1); sp.points[i].radius = r * (1 - .88 * (i / (n - 1)) ** 1.4); d = (V(d) + V((T.gauss(0, .17), T.gauss(0, .17), T.gauss(.02, .12)))).normalized()
            if lvl and i > 0 and T.random() < .85: limb(q.copy(), (d + V((T.gauss(0, .6), T.gauss(0, .8), T.gauss(.1, .4)))).normalized(), L * T.uniform(.5, .75), r * (1 - .5 * i / n) * .62, lvl - 1)
            q = q + d * L / (n - 1)
    limb(base, (0, .08, 1), h, h * .038, 4); o = link(bpy.data.objects.new('tree', cu)); cu.materials.append(bark)


tree((4.6, -3.9, .1), 3.1, 5); tree((7.5, -7.0, .3), 3.6, 9); tree((10, -3.0, .5), 3.4, 23)
# tufts, stones and a low broken wall close to the camera
turf = bpy.data.hair_curves.new('turf'); B2 = 9000; turf.add_curves([4] * B2); pp, rr2 = [], []
for k in range(B2):
    y = R.uniform(-9, 8); x = R.choice((R.uniform(-3.2, -.9), R.uniform(1.1, 1.5), R.uniform(1.2, 5))) if y < -1.6 else R.choice((R.uniform(-3.2, -1.0), R.uniform(1.15, 1.42)))
    if noise.noise(V((x * 1.4, y * 1.4, 0))) < -.02: y += .4
    h = R.uniform(.04, .20) * (1.2 if y < -1.6 else .7); lx, ly = R.gauss(0, .05), R.gauss(0, .07); z = -.02 + max(0, x - 2.5) * .10
    for q in range(4): t = q / 3; pp += [x + lx * t * t, y + ly * t * t, z + h * t]; rr2.append(.0042 * (1 - .9 * t))
turf.points.foreach_set('position', pp); turf.points.foreach_set('radius', rr2); turf.materials.append(mat('grass', (.060, .070, .030), .9, color2=(.030, .026, .014), scale=2, bump=0)); link(bpy.data.objects.new('turf', turf))
for k in range(70):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=R.uniform(.02, .075), location=(R.uniform(-2.8, 1.3), R.uniform(-7, 6), 0)); o = bpy.context.object; o.scale = (1, R.uniform(.8, 1.4), R.uniform(.45, .7)); paint(o, stone)
blocks(1.2, 8, -.2, .18, -3.6, .42, (.48, .26)); blocks(-8, -2.4, -.2, .10, -3.7, .42, (.48, .26))
# moon and sky
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=4.5, fill_type='NGON', location=(44, -10.2, 9.0), rotation=(0, math.pi / 2, 0)); moon = bpy.context.object; mm = bpy.data.materials.new('moon'); mm.use_nodes = True; nt = mm.node_tree; nt.nodes.clear(); em = nt.nodes.new('ShaderNodeEmission'); em.inputs[1].default_value = 1.15; n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .55; n.inputs['Detail'].default_value = 9; tc = nt.nodes.new('ShaderNodeTexCoord'); r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .38; r.color_ramp.elements[0].color = (.30, .35, .40, 1); r.color_ramp.elements[1].position = .60; r.color_ramp.elements[1].color = (.86, .88, .82, 1); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tc.outputs['Object'], n.inputs[0]); nt.links.new(n.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], o.inputs[0]); moon.data.materials.append(mm); moon.visible_diffuse = moon.visible_glossy = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); rr = nt.nodes.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].position = .0; rr.color_ramp.elements[0].color = (.016, .032, .046, 1); rr.color_ramp.elements[1].position = .42; rr.color_ramp.elements[1].color = (.0015, .0035, .008, 1); nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], rr.inputs[0]); nt.links.new(rr.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1
moonlight = light('SUN', (8, -7, 9), (.50, .68, 1), 1.9, .02, (0, -1, 1)); light('AREA', (-5, -5.5, 4.2), (.42, .62, .88), 330, 3.2, (0, -3.4, .9)); light('AREA', (-3.4, 2.6, 2.8), (1, .66, .40), 190, 1.4, (0, 1.0, 1.2))


def cast(name, y, x=0, turn=0, scale=1):
    with bpy.data.libraries.load(f'{OUT}/{name}.blend') as (a, b): b.objects = a.objects
    e = link(bpy.data.objects.new(name, None)); bpy.context.view_layer.update()
    for o in b.objects:
        if o is None or o.type == 'CAMERA' or (o.type == 'LIGHT' and o.data.type == 'AREA'): continue
        link(o)
    for o in b.objects:
        if o and o.name in bpy.context.scene.objects and o.parent is None: o.parent = e
    sc.frame_set(60); e.location = (x, y, 0); e.rotation_euler = (0, 0, turn); e.scale = (scale,) * 3


sc.frame_end = 70
cast('mull', .95, -.25); cast('soldier', -.55, .35); cast('soldier', 2.35, .55); cast('zombie', -2.35, .05, math.pi + .18); cast('zombie2', -3.35, .70, math.pi - .25, 1.03); cast('zombie', -4.35, .10, math.pi + .35, .97); cast('zombie2', -5.2, .95, math.pi)

# camera: long lens, low, side-on
cam = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', cam)); sc.camera = co; cam.lens = 70; cam.sensor_width = 36; co.location = (-17.2, -2.1, 2.0); t = V((0, -.95, 1.50)); co.rotation_euler = (t - co.location).to_track_quat('-Z', 'Y').to_euler(); cam.dof.use_dof = True; cam.dof.focus_distance = 17.2; cam.dof.aperture_fstop = .9
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = (1280, 720) if FAST else (1920, 1080); r.filepath = OUT + '/scene.png'; c = sc.cycles; c.samples = 64 if FAST else 220; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices(); [setattr(d, 'use', d.type == 'CUDA') for d in pr.devices]; c.device = 'GPU'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
# mist by distance and a soft bloom
vl = sc.view_layers[0]; vl.use_pass_mist = True; w.mist_settings.start = 16; w.mist_settings.depth = 22; w.mist_settings.falloff = 'LINEAR'; sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); rl = nt.nodes.new('CompositorNodeRLayers'); mx = nt.nodes.new('CompositorNodeMixRGB'); mx.inputs[2].default_value = (.018, .036, .048, 1); ml = nt.nodes.new('CompositorNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = 1.9; lt = nt.nodes.new('CompositorNodeMath'); lt.operation = 'SUBTRACT'; lt.inputs[0].default_value = 1.0; m2 = nt.nodes.new('CompositorNodeMath'); m2.operation = 'MULTIPLY'
gl = nt.nodes.new('CompositorNodeGlare'); out = nt.nodes.new('CompositorNodeComposite'); L = nt.links; L.new(rl.outputs['Mist'], ml.inputs[0]); L.new(rl.outputs['Mist'], lt.inputs[1]); L.new(ml.outputs[0], m2.inputs[0]); L.new(lt.outputs[0], m2.inputs[1]); L.new(m2.outputs[0], mx.inputs[0]); L.new(rl.outputs['Image'], mx.inputs[1]); L.new(mx.outputs[0], gl.inputs[0]); L.new(gl.outputs[0], out.inputs[0])
try: gl.glare_type = 'BLOOM'; gl.inputs['Threshold'].default_value = 1.0; gl.inputs['Strength'].default_value = .5; gl.inputs['Size'].default_value = .6
except Exception as ex: print('GLARE DONE', ex)
if 'passes' in args:  # layers for drawing it in 2D: light, flat colour, surface direction, distance, material
    for i, m in enumerate(bpy.data.materials): m.pass_index = i + 1
    vl.use_pass_diffuse_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_material_index = vl.use_pass_object_index = vl.use_pass_glossy_color = vl.use_pass_emit = True
    groups = {}
    for o in sc.objects:
        e = o
        while e.parent: e = e.parent
        o.pass_index = groups.setdefault(e.name, len(groups) + 1) if e.type == 'EMPTY' else 0
    sc.use_nodes = False; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; r.filepath = OUT + '/passes.exr'; c.samples = 140; cam.dof.use_dof = False; cam.lens = 78; print('GROUPS DONE', groups)
print('SCENE DONE', flush=True); bpy.ops.render.render(write_still=True)

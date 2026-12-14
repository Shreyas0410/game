"""The wide battlefield, as two pictures: near (walls, smithy, graves) and far (moon, ruins, trees). usage: field.py -- lib out <near|far> [fast]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); src = open(os.path.join(HERE, 'scene.py'), encoding='utf8').read(); MODE = 'far' if 'far' in sys.argv else 'near'
__file__ = os.path.join(HERE, 'scene.py')
src = src[:src.index('# moon and sky')].replace('g.scale = (26, 34, 1)', 'g.scale = (26, 46, 1)').replace('y_subdivisions=220', 'y_subdivisions=300').replace('box(1.4, 9,', 'box(1.4, 14,').replace('blocks(1.5, 9,', 'blocks(1.5, 14,').replace('for k in range(9): blocks(1.75', 'for k in range(13): blocks(1.75').replace('R.uniform(-9, 8)', 'R.uniform(-15, 13)').replace('B2 = 9000', 'B2 = 15000').replace('blocks(1.2, 8, -.2', 'blocks(1.2, 5, -.2')
src = src[:src.index('tree((4.6')] + src[src.index('# tufts, stones'):]
if MODE == 'near': exec(compile(src, 'scene.py', 'exec'))
else:
    from hg import *; from mathutils import noise; import bpy, math, random; args = sys.argv[sys.argv.index('--') + 1:]; OUT = args[1]; FAST = 'fast' in args; sc = reset(); R = random.Random(4)
    import ast; t = src[src.index('def tree('):src.index('# tufts, stones')]; bark = mat('bark', (.020, .019, .020), .95, bump=.9, bscale=20); exec(t)
L_, R_ = 13.0, -13.5


def flat(name, c, k=1):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = k; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m


if MODE == 'near':
    # the keep at the far left, with a door to defend and one lit window
    kd = arch(11.0, .62, 1.35); blocks(9.6, 13.4, -.05, 5.9, W0 - .45, .7, (.52, .32), skip=lambda y, z: kd(y, z) or (abs(y - 11.0) < .34 and 3.35 < z < 4.35)); box(9.7, 13.3, -.2, 5.9, W0 - .05, W0 + .9, mortar); blocks(9.5, 13.5, 2.55, 2.75, W0 - .55, .8, (.6, .2), m=stone2)
    door = box(10.4, 11.6, 0, 1.98, W0 - .42, W0 - .30, wood); [box(10.40 + k * .2, 10.415 + k * .2, 0, 1.95, W0 - .45, W0 - .40, mortar) for k in range(1, 6)]; [box(10.42, 11.58, z, z + .08, W0 - .47, W0 - .42, iron) for z in (.45, 1.35)]
    for k in range(11): a = math.pi * (k + .5) / 11; bpy.ops.mesh.primitive_cube_add(size=1, location=(W0 - .62, 11.0 + math.cos(a) * .76, 1.35 + math.sin(a) * .76)); o = bpy.context.object; o.scale = (.5, .27, .2); o.rotation_euler = (a, 0, 0); paint(o, stone2); o.modifiers.new('b', 'BEVEL').width = .02
    box(10.66, 11.34, 3.35, 4.35, W0 - .30, W0 - .28, mat('window', (1, .62, .22), .5, bump=0, emit=5)); [box(10.98, 11.02, 3.35, 4.35, W0 - .42, W0 - .36, iron), box(10.66, 11.34, 3.83, 3.87, W0 - .42, W0 - .36, iron)]; light('POINT', (W0 - .9, 11.0, 3.9), (1, .6, .25), 26, .2)
    torch(12.1, 2.0, W0 - .85, 80); torch(9.95, 2.0, W0 - .85, 80); torch(7.45, 2.05, W0 - .28, 80)
    # smithy: posts and a thatched roof over the forge
    for y in (3.35, 6.95): box(y - .08, y + .08, 0, 2.75, -.05, .11, wood); box(y - .06, y + .06, 2.2, 2.35, -.05, W0 - .1, wood)
    box(3.1, 7.2, 2.68, 2.82, -.08, .10, wood); strawy = mat('straw', (.36, .255, .105), .95, color2=(.13, .085, .038), scale=14, bump=.7, bscale=80); slope = box(2.95, 7.35, 0, .12, -1.0, 1.0, strawy); slope.rotation_euler = (0, -.52, 0); slope.scale.x = 2.5; slope.location = (.72, 5.15, 3.20)
    th = bpy.data.hair_curves.new('thatch'); NT = 26000; th.add_curves([4] * NT); pp, rr = [], []
    for k in range(NT):
        u = R.random(); y = R.uniform(2.85, 7.45); p0 = V((-.42 + u * 2.25, y, 2.68 + u * 1.28)); d = V((-.80 + R.gauss(0, .10), R.gauss(0, .12), -.52 + R.gauss(0, .06))); ln = R.uniform(.22, .42)
        for q in range(4): pp += tuple(p0 + d * ln * q / 3 + V((0, 0, .05 * (1 - q / 3) - .05 * (q / 3) ** 2))); rr.append(.0075 * (1 - .6 * q / 3))
    th.points.foreach_set('position', pp); th.points.foreach_set('radius', rr); th.materials.append(strawy); link(bpy.data.objects.new('thatch', th))
    for k in range(5): q = paint(lathe('hang', [(0, .010), (.30 + .05 * (k % 3), .010), (.34 + .05 * (k % 3), .030), (.40 + .05 * (k % 3), .030)], 10, 'Z'), iron); q.location = (W0 - .34, 6.15 + k * .16, 1.15)
    for y, z in ((2.75, 0), (2.35, 0), (2.55, .52), (8.35, 0), (8.8, 0)): b = paint(lathe('barrel', [(0, .17), (.05, .19), (.26, .225), (.47, .19), (.52, .17), (.52, .001)], 24, 'Z'), wood); b.location = (1.0, y, z); [setattr(paint(lathe('hoop', [(h, .20 + .012 * (h == .26)), (h + .035, .20 + .012 * (h == .26))], 24, 'Z'), iron), 'location', (1.0, y, z)) for h in (.08, .40)]
    # banners
    for y, c in ((8.2, (.17, .016, .014)), (2.15, (.17, .016, .014)), (-.15, (.17, .016, .014))):
        z0 = 4.55 if y < 0 else 3.25; b = plate('banner', [(-.30, -1.15), (0, -1.40), (.30, -1.15), (.30, 0), (-.30, 0)], .012, 0); b.matrix_world = Matrix.Translation((W0 - .68 if y < 0 else W0 - .26, y, z0)) @ Matrix.Rotation(math.pi / 2, 4, 'Z'); paint(b, mat('banner', c, .9, color2=tuple(x * .35 for x in c), scale=5, bump=.4)); box(y - .38, y + .38, z0 - .02, z0 + .03, b.location.x - .03, b.location.x + .03, wood); f = paint(plate('flame', [(0, -.22), (.11, -.02), (.05, .10), (0, .26), (-.05, .10), (-.11, -.02)], .010, 0), mat('gild', (.62, .40, .13), .5, .5)); f.matrix_world = Matrix.Translation((b.location.x - .012, y, z0 - .55)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')
    # more graves, a railing, near trees
    for k in range(15):
        y = -6.9 - k * .48 + R.uniform(-.15, .15); x = R.uniform(1.3, 3.6); pts = [(-.27, -.25), (.27, -.25), (.27, .58)] + [(math.cos(a) * .27, .58 + math.sin(a) * .24) for a in [math.pi * q / 10 for q in range(1, 10)]] + [(-.27, .58)] if k % 3 else [(-.07, -.25), (.07, -.25), (.07, .52), (.26, .52), (.26, .66), (.07, .66), (.07, .92), (-.07, .92), (-.07, .66), (-.26, .66), (-.26, .52), (-.07, .52)]; o = paint(plate('stone', pts, .13, .016), grave); o.matrix_world = Matrix.Translation((x, y, .06 + max(0, x - 2.5) * .10)) @ Matrix.Rotation(math.pi / 2 + R.uniform(-.25, .25), 4, 'Z') @ Matrix.Rotation(R.uniform(-.16, .16), 4, 'Y') @ Matrix.Scale(R.uniform(.9, 1.2), 4)
    for k in range(70): y = -2.0 - k * .17; q = paint(lathe('rail', [(0, .013), (.92, .013), (.95, .026), (1.06, .001)], 8, 'Z'), iron); q.location = (4.6, y, .18); q.rotation_euler = (R.gauss(0, .03), R.gauss(0, .03), 0)
    for z in (.45, 1.0): box(-13.9, -2.0, z, z + .035, 4.58, 4.61, iron)
    tree((3.9, -3.9, .1), 2.1, 5); tree((4.2, -10.2, .2), 2.3, 9)
    light('SUN', (8, -7, 9), (.50, .68, 1), 1.9, .02, (0, -1, 1)); light('AREA', (-5, -5.5, 4.2), (.42, .62, .88), 360, 3.2, (0, -3.4, .9)); light('AREA', (-5, -11, 4.2), (.42, .62, .88), 360, 3.2, (0, -9.5, .9)); light('AREA', (-3.6, 2.2, 3.0), (1, .66, .40), 190, 1.6, (.5, 2, 1)); light('AREA', (-3.6, 9.4, 3.0), (1, .66, .40), 200, 1.8, (.5, 9.4, 1)); light('AREA', (-3.4, 5.2, 2.6), (1, .58, .30), 120, 1.4, (.8, 5.2, 1))
    cy_, width = (L_ + R_) / 2, L_ - R_
else:
    cy_, width = 0, 16.5
    for rank, (c, z, h, n, sd) in enumerate((((.055, .088, .104), 1.9, 1.7, 9, 3), ((.026, .046, .058), 1.45, 1.35, 12, 8), ((.011, .021, .028), 1.0, .5, 0, 5))):
        T = random.Random(sd); m = flat('rank', c); ys = [-9 + k * .15 for k in range(121)]; pts = [(-9, -1)] + [(y, z + .16 * noise.noise(V((y * .5, rank * 7, 0))) + .05 * noise.noise(V((y * 2.2, rank, 3)))) for y in ys] + [(9, -1)]; x = 30 - rank * 6
        me = bpy.data.meshes.new('hill'); me.from_pydata([(x, -y, q) for y, q in pts], [], [tuple(range(len(pts)))]); link(bpy.data.objects.new('hill', me)).data.materials.append(m)
        for k in range(n):
            y = -8.5 + 17 * (k + T.uniform(.1, .9)) / n; b = z - .2; w = T.uniform(.13, .26) * h / 1.4; q = T.uniform(.5, 1) * h; s = [(y - w, b), (y - w, b + q), (y - w * 1.25, b + q), (y - w * 1.25, b + q + .06), (y - w * .7, b + q + .06), (y, b + q * 1.75), (y + w * .7, b + q + .06), (y + w * 1.25, b + q + .06), (y + w * 1.25, b + q), (y + w, b + q), (y + w, b)] if T.random() < .6 else [(y - w * 2.4, b), (y - w * 2.4, b + q * .6), (y - w * 1.2, b + q * .72), (y - w * .3, b + q * .48), (y + w * .6, b + q * .78), (y + w * 1.7, b + q * .4), (y + w * 2.2, b)]
            me = bpy.data.meshes.new('ruin'); me.from_pydata([(x - .5, -a, c2) for a, c2 in s], [], [tuple(range(len(s)))]); link(bpy.data.objects.new('ruin', me)).data.materials.append(m)
    tm = flat('tree', (.0075, .013, .018))
    for b, h, sd in (((9, 4.6, .9), 2.0, 5), ((9, -1.2, .8), 2.2, 23), ((9, -5.6, .9), 2.0, 9), ((9, 7.6, .9), 1.7, 14)): n0 = set(bpy.data.objects); tree(b, h, sd); [(o.data.materials.clear(), o.data.materials.append(tm)) for o in set(bpy.data.objects) - n0]
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=.98, fill_type='NGON', location=(40, -2.1, 4.35), rotation=(0, math.pi / 2, 0)); mo = bpy.context.object; mm = flat('moon', (.8, .82, .78), 1.5); nt = mm.node_tree; n1 = nt.nodes.new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = 2.1; n1.inputs['Detail'].default_value = 9; tc = nt.nodes.new('ShaderNodeTexCoord'); cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .40; cr.color_ramp.elements[0].color = (.34, .38, .42, 1); cr.color_ramp.elements[1].position = .60; cr.color_ramp.elements[1].color = (.88, .89, .82, 1); nt.links.new(tc.outputs['Object'], n1.inputs[0]); nt.links.new(n1.outputs[0], cr.inputs[0]); nt.links.new(cr.outputs[0], next(n for n in nt.nodes if n.type == 'EMISSION').inputs[0]); mo.data.materials.append(mm)
    me = bpy.data.meshes.new('sky'); SK = 24; me.from_pydata([(50, s * 12, -1 + 8 * k / SK) for k in range(SK + 1) for s in (-1, 1)], [], [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(SK)]); so = link(bpy.data.objects.new('sky', me)); sm = flat('sky', (0, 0, 0)); nt = sm.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 1; mr.inputs[2].default_value = 6; cr = nt.nodes.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (.080, .120, .132, 1); cr.color_ramp.elements[1].color = (.006, .013, .024, 1); cn = nt.nodes.new('ShaderNodeTexNoise'); cn.inputs['Scale'].default_value = .45; cn.inputs['Detail'].default_value = 8; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, .5, 2.2); ad = nt.nodes.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = .55; ad.inputs[2].default_value = -.27; a2 = nt.nodes.new('ShaderNodeMath'); L = nt.links; L.new(tc.outputs['Object'], sx.inputs[0]); L.new(sx.outputs[2], mr.inputs[0]); L.new(tc.outputs['Object'], mp.inputs[0]); L.new(mp.outputs[0], cn.inputs[0]); L.new(cn.outputs[0], ad.inputs[0]); L.new(mr.outputs[0], a2.inputs[0]); L.new(ad.outputs[0], a2.inputs[1]); L.new(a2.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], next(n for n in nt.nodes if n.type == 'EMISSION').inputs[0]); so.data.materials.append(sm)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.016, .030, .044, 1)
PX, VH = 150, 6.0; cam = bpy.data.cameras.new('c'); co = link(bpy.data.objects.new('c', cam)); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = width; p = math.radians(4 if MODE == 'near' else 0); d = V((-math.cos(p), 0, math.sin(p))); co.location = V((0, cy_, VH / 2 - .78)) + d * 30; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.clip_end = 200
if MODE == 'far': co.location = (-5, 0, 3.0)
r = sc.render; k = .4 if FAST else 1; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = round(width * PX * k), round(VH * PX * k); r.film_transparent = True; c = sc.cycles; c.samples = 40 if FAST else 150; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'CUDA'; pr.get_devices(); [setattr(q, 'use', q.type == 'CUDA') for q in pr.devices]; c.device = 'GPU'
for i, m in enumerate(bpy.data.materials): m.pass_index = i + 1
vl = sc.view_layers[0]; vl.use_pass_diffuse_color = vl.use_pass_glossy_color = vl.use_pass_normal = vl.use_pass_z = vl.use_pass_material_index = True; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; os.makedirs(OUT + '/field', exist_ok=True); r.filepath = f'{OUT}/field/{MODE}.exr'; bpy.ops.render.render(write_still=True); print('FIELD', MODE, flush=True)

"""Character toolkit for Hearthgrave: anatomical body, skeleton, simulated clothes, grown hair, torchlit render.

Characters face -Y. The game camera sits at -X, so they face right on screen.
"""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Quaternion

V = Vector
BONES = {  # head, tail, parent
    'hips': ((0, .02, .90), (0, .02, 1.02), None), 'spine': ((0, .02, 1.02), (0, .03, 1.20), 'hips'), 'chest': ((0, .03, 1.20), (0, .02, 1.39), 'spine'),
    'neck': ((0, .01, 1.39), (0, -.03, 1.49), 'chest'), 'head': ((0, -.03, 1.49), (0, -.04, 1.70), 'neck'),
}
for s, k in (('L', 1), ('R', -1)):
    BONES.update({
        'clav.' + s: ((.03 * k, 0, 1.37), (.18 * k, .015, 1.36), 'chest'), 'uarm.' + s: ((.185 * k, .015, 1.345), (.292 * k, .01, 1.10), 'clav.' + s),
        'farm.' + s: ((.292 * k, .01, 1.10), (.378 * k, -.055, .87), 'uarm.' + s), 'hand.' + s: ((.378 * k, -.055, .87), (.405 * k, -.095, .785), 'farm.' + s),
        'fing.' + s: ((.405 * k, -.095, .785), (.425 * k, -.125, .70), 'hand.' + s),
        'thigh.' + s: ((.095 * k, .0, .90), (.12 * k, .0, .49), 'hips'), 'shin.' + s: ((.12 * k, .0, .49), (.155 * k, .05, .085), 'thigh.' + s),
        'foot.' + s: ((.155 * k, .05, .085), (.195 * k, -.09, .02), 'shin.' + s),
    })


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end = 1, 70
    return sc


def link(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def active(o):
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    return o


def load_body(lib, name='GEO-body_male_realistic'):
    with bpy.data.libraries.load(lib) as (_, dst):
        dst.objects = [name, name + '.eye.L', name + '.eye.R']
    body, *eyes = dst.objects
    for o in (body, *eyes):
        link(o)
    body.location = (0, 0, 0)
    bpy.context.view_layer.update()
    for m in body.modifiers:
        if m.type == 'MULTIRES': m.levels = m.sculpt_levels = 0; m.render_levels = 2
    print('EYES DONE', [tuple(round(x, 3) for x in e.matrix_world.translation) for e in eyes], [tuple(round(x, 3) for x in (sum((v.co for v in e.data.vertices), V()) / len(e.data.vertices))) for e in eyes])
    for e in eyes:
        m = e.matrix_world.copy(); e.parent = None; e.matrix_world = m
    return body, eyes


def rig(body, eyes=(), scale=None):
    """Skeleton with automatic skin weights. `scale` exaggerates parts, e.g. {'head': 1.12}."""
    arm = link(bpy.data.objects.new('rig', bpy.data.armatures.new('rig')))
    active(arm); bpy.ops.object.mode_set(mode='EDIT')
    for n, (h, t, p) in BONES.items():
        b = arm.data.edit_bones.new(n); b.head, b.tail = h, t
        if p: b.parent = arm.data.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    for e in eyes:
        g = e.vertex_groups.new(name='head'); g.add(range(len(e.data.vertices)), 1, 'REPLACE')
        e.modifiers.new('arm', 'ARMATURE').object = arm
    i = body.modifiers.find('Armature') if 'Armature' in body.modifiers else len(body.modifiers) - 1
    body.modifiers.move(i, 0)
    for n, k in (scale or {}).items():
        arm.pose.bones[n].scale = (k, k, k)
    for pb in arm.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    return arm


def weight(body, v, names):
    ids = {body.vertex_groups[n].index for n in names if n in body.vertex_groups}
    return sum(g.weight for g in v.groups if g.group in ids)


class Pose:
    """Pose by pointing bones in world directions and putting wrists on targets."""
    def __init__(self, arm, at=34, key=True):
        self.arm, self.at, self.key = arm, at, key
        if not key: return
        for pb in arm.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=1); pb.keyframe_insert('location', frame=1)
        bpy.context.scene.frame_set(at)

    def set(self, pb, what):
        if self.key: pb.keyframe_insert(what, frame=self.at)

    def up(self):
        bpy.context.view_layer.update()

    def point(self, bone, d, roll=0):
        pb = self.arm.pose.bones[bone]; self.up()
        cur = (pb.tail - pb.head).normalized(); q = cur.rotation_difference(V(d).normalized())
        if roll: q = Quaternion(V(d).normalized(), roll) @ q
        loc, rot, sca = pb.matrix.decompose()
        pb.matrix = Matrix.LocRotScale(pb.head.copy(), q @ rot, sca); self.up()
        self.set(pb, 'rotation_quaternion')

    def move(self, bone, off):
        pb = self.arm.pose.bones[bone]; pb.location = pb.bone.matrix_local.to_3x3().inverted() @ V(off); self.set(pb, 'location'); self.up()

    def reach(self, side, wrist, elbow):
        """Two-bone reach: wrist goes to `wrist`, elbow bends toward `elbow`."""
        a = self.arm.pose.bones['uarm.' + side]; f = self.arm.pose.bones['farm.' + side]; self.up()
        s = a.head.copy(); l1, l2 = a.length, f.length; w = V(wrist); d = w - s; L = min(d.length, (l1 + l2) * .995); n = d.normalized()
        x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x)); pole = V(elbow) - s; pole = (pole - n * pole.dot(n)).normalized()
        e = s + n * x + pole * h
        self.point('uarm.' + side, e - s); self.point('farm.' + side, (s + n * L) - e)

    def hand(self, side, d, palm, curl=1.35):
        """Aim the hand along `d` with the palm facing `palm`, then close the fingers."""
        k = 1 if side == 'L' else -1; pb = self.arm.pose.bones['hand.' + side]; self.up(); rest = pb.bone.matrix_local.to_3x3(); y0 = rest.col[1].normalized(); n0 = V((-k, 0, 0)); n0 = (n0 - y0 * n0.dot(y0)).normalized()
        y = V(d).normalized(); n = V(palm); n = (n - y * n.dot(y)).normalized(); a = Matrix((y0, n0, y0.cross(n0))).transposed(); b = Matrix((y, n, y.cross(n))).transposed()
        loc, _, sca = pb.matrix.decompose(); pb.matrix = Matrix.LocRotScale(pb.head.copy(), ((b @ a.inverted()) @ rest).to_quaternion(), sca); self.up(); self.set(pb, 'rotation_quaternion')
        self.point('fing.' + side, y * math.cos(curl) + n * math.sin(curl))

    def done(self):
        for f in (self.arm.animation_data.action.fcurves if self.arm.animation_data else []):
            for k in f.keyframe_points: k.interpolation = 'BEZIER'


# ---- materials
def mat(name, color, rough=.7, metal=0, color2=None, scale=12, bump=.25, bscale=80, sss=0, wear=None, stretch=(1, 1, 1), spec=.4, emit=0):
    """Layered procedural surface: two tones of broad variation, grime in the hollows, fine grain, worn edges."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N['Principled BSDF']
    new = lambda t, **k: (lambda n: [setattr(n, a, v) for a, v in k.items()] and n or n)(N.new(t))
    tc = new('ShaderNodeTexCoord'); mp = new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(tc.outputs['Object'], mp.inputs['Vector'])
    n1 = new('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value = scale; n1.inputs['Detail'].default_value = 8; n1.inputs['Roughness'].default_value = .62; L.new(mp.outputs[0], n1.inputs['Vector'])
    r = new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .68
    c2 = color2 or [c * .45 for c in color]; r.color_ramp.elements[0].color = (*c2, 1); r.color_ramp.elements[1].color = (*color, 1); L.new(n1.outputs['Fac'], r.inputs['Fac']); out = r.outputs['Color']
    ao = new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .05; mx = new('ShaderNodeMixRGB', blend_type='MULTIPLY'); mx.inputs['Fac'].default_value = .85; L.new(out, mx.inputs['Color1'])
    ar = new('ShaderNodeValToRGB'); ar.color_ramp.elements[0].color = (.12, .09, .07, 1); ar.color_ramp.elements[0].position = .25; ar.color_ramp.elements[1].position = .85; L.new(ao.outputs['AO'], ar.inputs['Fac']); L.new(ar.outputs['Color'], mx.inputs['Color2']); out = mx.outputs['Color']
    if wear:
        ge = new('ShaderNodeNewGeometry'); wr = new('ShaderNodeValToRGB'); wr.color_ramp.elements[0].position = .52; wr.color_ramp.elements[1].position = .60; L.new(ge.outputs['Pointiness'], wr.inputs['Fac'])
        wm = new('ShaderNodeMixRGB'); wm.inputs['Color2'].default_value = (*wear, 1); L.new(wr.outputs['Color'], wm.inputs['Fac']); L.new(out, wm.inputs['Color1']); out = wm.outputs['Color']
    L.new(out, b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    rr = new('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = max(.05, rough - .18); rr.inputs['To Max'].default_value = min(1, rough + .15); L.new(n1.outputs['Fac'], rr.inputs['Value']); L.new(rr.outputs[0], b.inputs['Roughness'])
    n2 = new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = bscale; n2.inputs['Detail'].default_value = 6; L.new(mp.outputs[0], n2.inputs['Vector']); bp = new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .01; L.new(n2.outputs['Fac'], bp.inputs['Height']); L.new(bp.outputs['Normal'], b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.9, .35, .2); b.inputs['Subsurface Scale'].default_value = .02
    if emit: b.inputs['Emission Color'].default_value = (*color, 1); b.inputs['Emission Strength'].default_value = emit
    return m


def hair_mat(color, rough=.5):
    m = bpy.data.materials.new('hair'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Color'].default_value = (*color, 1); h.inputs['Roughness'].default_value = rough; [setattr(h.inputs[k], 'default_value', v) for k, v in (('Random Roughness', .3), ('Random Color', .25)) if k in h.inputs]; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(h.outputs[0], o.inputs[0]); return m


def paint(o, m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    return o


def tint(body, m, fn, color, name='tint'):
    """Stain a material where fn(rest position) is high: sockets, sores, ruddy noses."""
    at = body.data.attributes.get(name) or body.data.attributes.new(name, 'FLOAT', 'POINT'); at.data.foreach_set('value', [max(0, min(1, fn(v.co))) for v in body.data.vertices])
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; src = b.inputs['Base Color'].links[0].from_socket; a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = name; mx = nt.nodes.new('ShaderNodeMixRGB'); mx.inputs['Color2'].default_value = (*color, 1); nt.links.new(a.outputs['Fac'], mx.inputs['Fac']); nt.links.new(src, mx.inputs['Color1']); nt.links.new(mx.outputs[0], b.inputs['Base Color'])


def near(*pts):
    """Soft spots: near((x, y, z, radius), ...) mirrored across X."""
    return lambda c: max(1 - ((abs(c.x) - x) ** 2 + (c.y - y) ** 2 + (c.z - z) ** 2) ** .5 / r for x, y, z, r in pts)


def open_jaw(body, angle):
    """Swing the jaw about the ear. The lips part at z = 1.502."""
    for v in body.data.vertices:
        c = v.co
        if c.y > -.02 or c.z > 1.5022 or c.z < 1.36 or abs(c.x) > .09: continue
        side = min(1, max(0, (.078 - abs(c.x)) / .045)); neck = min(1, max(0, (c.z - 1.36) / .085)); front = min(1, (-.02 - c.y) / .05); a = angle * side * neck * front; y, z = c.y + .02, c.z - 1.53
        c.y, c.z = y * math.cos(a) - z * math.sin(a) - .02, z * math.cos(a) + y * math.sin(a) + 1.53


def eyeball(e, white, iris, pupil, r1=.0056, r2=.0026):
    """Eyes look along -Y: colour the front cap as iris and pupil."""
    paint(e, white); e.data.materials.append(iris); e.data.materials.append(pupil)
    for p in e.data.polygons:
        c = e.matrix_world.to_3x3() @ p.center; r = math.hypot(c.x, c.z); p.material_index = 0 if c.y > 0 or r > r1 else 2 if r < r2 else 1


def tear(o, amount, scale=14, low=None, seed=0):
    """Rot holes and ragged hems into cloth. `low` = (z, height): tears get worse toward that hem."""
    from mathutils import noise
    bm = bmesh.new(); bm.from_mesh(o.data); bad = []
    for f in bm.faces:
        c = f.calc_center_median(); n = noise.fractal(c * scale + V((seed, seed * 2, 0)), 1, 2, 4); lim = amount
        if low: lim += max(0, 1 - (c.z - low[0]) / low[1]) * .75
        if n * .5 + .5 < lim: bad.append(f)
    bmesh.ops.delete(bm, geom=bad, context='FACES'); bm.to_mesh(o.data); bm.free()


# ---- garments
def garment(body, arm, name, keep, offset, smooth=12, remesh=0, detail=0):
    """Peel a layer off the body where keep(v) is true, push it outward and relax the anatomy out of it."""
    me = body.data.copy(); o = link(bpy.data.objects.new(name, me))
    for g in body.vertex_groups: o.vertex_groups.new(name=g.name)
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); ok = [keep(v) for v in body.data.vertices]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not ok[v.index]], context='VERTS'); bm.normal_update()
    for _ in range(smooth): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update(); off = offset if callable(offset) else (lambda co: offset)
    for v in bm.verts: v.co += v.normal * off(v.co)
    if remesh: bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0)
    bm.to_mesh(me); bm.free(); me.materials.clear()
    if remesh:
        r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = remesh; active(o); s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 8; s.factor = .5
        for m in ('r', 's'): bpy.ops.object.modifier_apply(modifier=m)
        transfer(body, o)
    o.modifiers.new('arm', 'ARMATURE').object = arm
    return o


def transfer(src, dst):
    """Copy skin weights from the body to a nearby mesh."""
    for g in src.vertex_groups:
        if g.name not in dst.vertex_groups: dst.vertex_groups.new(name=g.name)
    d = dst.modifiers.new('dt', 'DATA_TRANSFER'); d.object = src; d.use_vert_data = True; d.data_types_verts = {'VGROUP_WEIGHTS'}; d.vert_mapping = 'POLYINTERP_NEAREST'; active(dst); hidden = [m for m in src.modifiers if m.show_viewport]
    for m in hidden: m.show_viewport = False
    bpy.ops.object.modifier_apply(modifier='dt')
    for m in hidden: m.show_viewport = True


def tube(name, rings, seg=64, gap=0, closed=False):
    """Loft rings [(z, rx, ry, cx, cy)] into cloth. gap leaves an opening at the front, in radians."""
    vs, fs = [], []; n = seg if not gap else seg + 1
    for z, rx, ry, cx, cy in rings:
        for i in range(n):
            a = -math.pi / 2 + gap / 2 + (2 * math.pi - gap) * i / seg
            vs.append((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z))
    for r in range(len(rings) - 1):
        for i in range(seg):
            j = (i + 1) % n if not gap else i + 1
            fs.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); return link(bpy.data.objects.new(name, me))


def simulate(o, pin, frames=70, mass=.4, stiff=18, bend=.6, quality=7, self_col=True):
    g = o.vertex_groups.new(name='pin')
    for v in o.data.vertices:
        w = pin(v.co)
        if w > 0: g.add([v.index], min(1, w), 'REPLACE')
    c = o.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.vertex_group_mass = 'pin'; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .4; s.bending_stiffness = bend; s.pin_stiffness = 1; s.air_damping = 2
    k = c.collision_settings; k.distance_min = .006; k.collision_quality = 3; k.use_self_collision = self_col; k.self_distance_min = .005; c.point_cache.frame_start = 1; c.point_cache.frame_end = frames
    return o


def show_only(body, keep):
    """Hide skin that clothes cover, so nothing can ever poke through."""
    g = body.vertex_groups.new(name='show'); g.add([v.index for v in body.data.vertices if keep(v)], 1, 'REPLACE'); m = body.modifiers.new('mask', 'MASK'); m.vertex_group = 'show'


def collider(o, thick=.008):
    o.modifiers.new('col', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.cloth_friction = 12


def run(frames=70):
    sc = bpy.context.scene
    for f in range(1, frames + 1): sc.frame_set(f)


def bake(*objs):
    """Freeze simulated cloth into plain geometry at the current frame."""
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); o.modifiers.clear(); o.data = me


def finish(o, thick=.006, levels=2, wrinkle=0, wscale=.06):
    if thick: s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = thick; s.offset = 1
    s = o.modifiers.new('sub', 'SUBSURF'); s.levels = 1; s.render_levels = levels
    if wrinkle:
        t = bpy.data.textures.new('w', 'CLOUDS'); t.noise_scale = wscale; t.noise_depth = 4; d = o.modifiers.new('disp', 'DISPLACE'); d.texture = t; d.strength = wrinkle; d.mid_level = .5; d.texture_coords = 'LOCAL'
    return o


def posed(body):
    """Vertex positions of the body in its current pose, matching the rest mesh one to one."""
    off = [m for m in body.modifiers if m.type != 'ARMATURE' and m.show_viewport]
    for m in off: m.show_viewport = False
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(body.evaluated_get(dg), depsgraph=dg); mw = body.matrix_world
    co = [mw @ v.co for v in me.vertices]; no = [(mw.to_3x3() @ v.normal).normalized() for v in me.vertices]
    for m in off: m.show_viewport = True
    return co, no


def hair(body, region, count, length, comb, m, root=.0009, steps=7, curl=.15, gravity=.5, clumps=60, clump=.45, seed=1, post=None):
    """Grow strands where region(rest position) > 0. comb(rest position) gives the direction they are brushed in."""
    R = random.Random(seed); co, no = post or posed(body); tris = []
    for p in body.data.polygons:
        c = p.center; w = region(c)
        if w <= 0: continue
        v = p.vertices
        for k in range(1, len(v) - 1): tris.append((w * (co[v[k]] - co[v[0]]).cross(co[v[k + 1]] - co[v[0]]).length, v[0], v[k], v[k + 1], c.copy(), w))
    if not tris: print('NO HAIR ROOTS'); return None
    pick = R.choices(tris, [t[0] for t in tris], k=count); strands = []; tips = []
    for _, a, b, c, rest, w in pick:
        u, v = R.random(), R.random()
        if u + v > 1: u, v = 1 - u, 1 - v
        p = co[a] * (1 - u - v) + co[b] * u + co[c] * v; n = (no[a] * (1 - u - v) + no[b] * u + no[c] * v).normalized(); d = (V(comb(rest)).normalized() + n * .55 + V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))) * .13).normalized(); L = length * (.55 + .45 * w) * R.uniform(.62, 1.08); pts = [p - n * .002]; h = L / steps; wob = R.uniform(0, 6.28)
        for k in range(steps):
            d = (d + V((0, 0, -gravity * .35)) + V((math.sin(wob + k * 1.3), math.cos(wob + k * 1.1), 0)) * curl * .3 - n * .05 * (k < 3)).normalized(); pts.append(pts[-1] + d * h)
        strands.append(pts)
    heads = R.sample(range(count), min(clumps, count))
    for i, st in enumerate(strands):  # strands gather into locks toward the tip
        best = min(heads, key=lambda q: (strands[q][0] - st[0]).length_squared)
        for k in range(1, steps + 1): st[k] = st[k].lerp(strands[best][k], clump * (k / steps) ** 1.3 * R.uniform(.7, 1))
    hc = bpy.data.hair_curves.new('hair'); hc.add_curves([steps + 1] * count); hc.points.foreach_set('position', [x for st in strands for p in st for x in p]); hc.points.foreach_set('radius', [root * (1 - .85 * k / steps) for _ in strands for k in range(steps + 1)]); hc.materials.append(m); hc.update_tag()
    return link(bpy.data.objects.new('hair', hc))


# ---- hard-surface props, built along +X from the grip
def lathe(name, prof, seg=48, axis='X'):
    vs, fs = [], []
    for x, r in prof:
        for i in range(seg):
            a = 2 * math.pi * i / seg; vs.append((x, math.cos(a) * r, math.sin(a) * r) if axis == 'X' else (math.cos(a) * r, math.sin(a) * r, x))
    for k in range(len(prof) - 1):
        for i in range(seg): j = (i + 1) % seg; fs.append((k * seg + i, k * seg + j, (k + 1) * seg + j, (k + 1) * seg + i))
    fs += [tuple(range(seg))[::-1], tuple(range((len(prof) - 1) * seg, len(prof) * seg))]
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.validate(); return link(bpy.data.objects.new(name, me))


def plate(name, pts, thick, bevel=.004, dish=0):
    """Extrude an outline in the XZ plane. `dish` curves it like a shovel blade."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in pts]); bmesh.ops.triangulate(bm, faces=[f]); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    if dish:
        zs = max(abs(v.co.z) for v in bm.verts)
        for v in bm.verts: v.co.y += dish * (v.co.z / zs) ** 2
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = thick; s.offset = 0
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2; b.limit_method = 'ANGLE'
    return o


def place(objs, at, direction, up=(0, 0, 1)):
    """Put props so their +X runs along `direction`."""
    x = V(direction).normalized(); z = (V(up) - x * V(up).dot(x)).normalized(); y = z.cross(x); m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = V(at)
    for o in objs: o.matrix_world = m @ o.matrix_world
    return m


# ---- light and camera
def light(kind, loc, color, power, size=.5, target=(0, 0, 1)):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = color; o = link(bpy.data.objects.new('l', l)); o.location = loc
    if kind == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    o.rotation_euler = (V(target) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); return o


def torchlit(target=(0, 0, 1.0)):
    light('AREA', (-2.6, -2.2, 2.6), (1, .70, .44), 170, .9, target)      # torch, front and above
    light('AREA', (-2.2, 2.4, .9), (1, .42, .16), 60, .8, target)         # second torch behind, low
    light('AREA', (2.2, 1.6, 3.2), (.42, .62, 1), 260, 1.2, target)       # moon rim from the far side
    light('AREA', (1.6, -2.6, 2.4), (.45, .65, 1), 80, 1.4, target)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.035, .05, .075, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1


def render(path, w=900, h=1100, scale=2.2, center=(0, 0, .95), yaw=24, samples=96, transparent=True, pitch=4):
    sc = bpy.context.scene; cam = bpy.data.cameras.new('cam'); co = link(bpy.data.objects.new('cam', cam)); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = scale
    a, p = math.radians(yaw), math.radians(pitch); d = V((-math.cos(a) * math.cos(p), -math.sin(a) * math.cos(p), math.sin(p))); co.location = V(center) + d * 8; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = w, h; r.film_transparent = transparent; r.filepath = path; c = sc.cycles; c.samples = samples; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    pr = bpy.context.preferences.addons['cycles'].preferences
    try:
        pr.compute_device_type = 'CUDA'; pr.get_devices()
        for d2 in pr.devices: d2.use = d2.type == 'CUDA'
        c.device = 'GPU'
    except Exception as e: print('CPU render', e)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True)


# Props put in a hand are remembered, so animation can move them with that hand.
PLACED = []
_place = place


def place(objs, at, direction, up=(0, 0, 1)):
    bpy.context.view_layer.update(); PLACED.append((list(objs), [o.matrix_world.copy() for o in objs]))
    return _place(objs, at, direction, up)

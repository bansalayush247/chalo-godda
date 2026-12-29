"""Shapes, worn materials, light and camera for the pictures of the interface. z is up, and things look to -y."""
import math
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

TEXTURES = Path(__file__).resolve().parent / "textures"
# Models for the game are drawn many times a second and get far fewer faces than those for pictures.
LEAN = False
# The processor is slower but does not run out of memory when other programs draw too.
PROCESSOR = False


def rgb(code, k=1.0):
    parts = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) * k for c in parts), 1)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "METAL"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = d.type == "METAL"
        scene.cycles.device = "CPU" if PROCESSOR else "GPU"
    except TypeError:
        scene.cycles.device = "CPU"
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - High Contrast"
    scene.view_settings.exposure = -0.3


# ---------------------------------------------------------------- materials

class Nodes:
    """A short way to write a material as a chain of nodes."""

    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.tree = self.mat.node_tree
        self.bsdf = self.tree.nodes["Principled BSDF"]
        self.pos = self.add("ShaderNodeTexCoord").outputs["Object"]

    def add(self, kind, inputs=None, **props):
        n = self.tree.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.put(n.inputs[k], v)
        return n

    def put(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.tree.links.new(v, socket)
        else:
            socket.default_value = v

    def noise(self, scale, detail=6, rough=0.6, stretch=None, at=None):
        at = at or self.pos
        if stretch:
            at = self.add("ShaderNodeMapping", {"Vector": at, "Scale": stretch}).outputs["Vector"]
        return self.add("ShaderNodeTexNoise", {"Vector": at, "Scale": scale, "Detail": detail, "Roughness": rough}).outputs["Fac"]

    def ramp(self, v, lo, hi, a=0.0, b=1.0):
        return self.add("ShaderNodeMapRange", {"Value": v, "From Min": lo, "From Max": hi, "To Min": a, "To Max": b}, interpolation_type="SMOOTHSTEP").outputs["Result"]

    def math(self, op, a, b=0.0):
        return self.add("ShaderNodeMath", {0: a, 1: b}, operation=op).outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        n = self.add("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        for socket, v in ((n.inputs[0], fac), (n.inputs[6], a), (n.inputs[7], b)):
            self.put(socket, v)
        return n.outputs[2]

    def edges(self, radius):
        """1 on sharp edges, 0 on flat faces."""
        soft = self.add("ShaderNodeBevel", {"Radius": radius}, samples=8).outputs["Normal"]
        hard = self.add("ShaderNodeNewGeometry").outputs["Normal"]
        dot = self.add("ShaderNodeVectorMath", {0: soft, 1: hard}, operation="DOT_PRODUCT").outputs["Value"]
        return self.ramp(dot, 0.995, 0.86)

    def corners(self, distance):
        """1 deep in corners, 0 in the open."""
        return self.ramp(self.add("ShaderNodeAmbientOcclusion", {"Distance": distance}, samples=8).outputs["AO"], 0.85, 0.25)

    def bump(self, height, strength, distance, under=None):
        n = self.add("ShaderNodeBump", {"Height": height, "Strength": strength, "Distance": distance})
        if under:
            self.put(n.inputs["Normal"], under)
        return n.outputs["Normal"]

    def done(self, **inputs):
        for k, v in inputs.items():
            self.put(self.bsdf.inputs[k.replace("_", " ")], v)
        return self.mat


def worn(name, color, size=1.0, rough=0.45, metal=0.0, chip="#6d6860", chips=0.5, dirt=0.6, dust="#6b5a44", vary=0.25, grain=0.25, chip_metal=1.0, coat=0.0, streaks=0.0):
    """Paint, metal or plaster that has been outdoors: patches, chipped edges, grime in the corners. size is that of the whole object."""
    n = Nodes(name)
    patch, fine = n.noise(3 / size), n.noise(34 / size, 8, 0.7)
    base = rgb(color) if isinstance(color, str) else color(n)
    col = n.mix(n.ramp(patch, 0.3, 0.7, 0, vary), base, n.mix(0.5, base, rgb(dust)))
    if streaks:
        run = n.ramp(n.noise(5 / size, 6, 0.65, (3.2, 3.2, 0.22)), 0.5, 0.74, 0, streaks)
        col = n.mix(run, col, rgb("#2f2a22"))
    grime = n.math("MULTIPLY", n.corners(0.06 * size), n.ramp(fine, 0.2, 0.7, dirt * 0.5, dirt))
    col = n.mix(grime, col, rgb("#231b12"))
    bare = n.math("MULTIPLY", n.edges(0.008 * size), n.ramp(n.noise(15 / size, 8, 0.7), 0.62 - 0.2 * chips, 0.72 - 0.2 * chips))
    spots = n.ramp(n.noise(9 / size, 10, 0.72), 0.76 - 0.08 * chips, 0.78 - 0.08 * chips) if chips else 0.0
    bare = n.math("MAXIMUM", bare, spots) if chips else 0.0
    col = n.mix(bare, col, n.mix(n.ramp(fine, 0.35, 0.65), rgb(chip), rgb("#4a3020")))
    r = n.math("ADD", n.ramp(fine, 0.25, 0.75, rough - 0.1, rough + 0.14), n.math("MULTIPLY", grime, 0.3))
    h = n.math("SUBTRACT", n.math("MULTIPLY", fine, 0.5), n.math("MULTIPLY", bare, 0.7))
    return n.done(Base_Color=col, Roughness=r, Metallic=n.math("MAXIMUM", metal, n.math("MULTIPLY", bare, 0.7 * chip_metal)), Normal=n.bump(h, grain, 0.004 * size), Coat_Weight=coat, Coat_Roughness=0.12)


def brass(name="brass", size=1.0, color="#b98d3f", dark="#4d3516", rough=0.27):
    """Handled brass: bright where hands rub it, brown in the corners, fine scratches."""
    n = Nodes(name)
    patch, fine = n.noise(5 / size, 8, 0.65), n.noise(60 / size, 6, 0.7, (1, 1, 0.12))
    old = n.math("MAXIMUM", n.ramp(patch, 0.45, 0.72, 0, 0.6), n.corners(0.07 * size))
    old = n.math("MULTIPLY", old, n.math("SUBTRACT", 1, n.edges(0.01 * size)))
    return n.done(Base_Color=n.mix(old, rgb(color), rgb(dark)), Metallic=1, Roughness=n.math("ADD", n.ramp(fine, 0.3, 0.7, rough - 0.08, rough + 0.1), n.math("MULTIPLY", old, 0.25)), Normal=n.bump(n.math("ADD", fine, patch), 0.12, 0.003 * size))


def steel(name="steel", size=1.0, color="#b9bcbd", rough=0.24, rust=0.35):
    n = Nodes(name)
    fine, patch = n.noise(70 / size, 6, 0.7), n.noise(8 / size, 10, 0.75)
    red = n.math("MULTIPLY", n.ramp(patch, 0.55, 0.7), rust)
    red = n.math("MAXIMUM", red, n.math("MULTIPLY", n.corners(0.04 * size), rust))
    return n.done(Base_Color=n.mix(red, rgb(color), rgb("#5b3420")), Metallic=n.math("SUBTRACT", 1, n.math("MULTIPLY", red, 0.9)), Roughness=n.math("ADD", n.ramp(fine, 0.3, 0.7, rough - 0.08, rough + 0.1), n.math("MULTIPLY", red, 0.5)), Normal=n.bump(patch, 0.08, 0.004 * size))


def rubber(name="rubber", size=1.0, color="#17171a", dust=0.45):
    n = Nodes(name)
    fine = n.noise(50 / size, 6, 0.7)
    lay = n.math("MULTIPLY", n.ramp(n.noise(7 / size), 0.35, 0.7), dust)
    return n.done(Base_Color=n.mix(lay, rgb(color), rgb("#6f5f4a")), Roughness=n.ramp(fine, 0.2, 0.8, 0.55, 0.85), Normal=n.bump(fine, 0.2, 0.002 * size))


def leather(name, color, size=1.0, rough=0.45, worn_to=None):
    n = Nodes(name)
    cells = n.add("ShaderNodeTexVoronoi", {"Vector": n.pos, "Scale": 85 / size}, feature="DISTANCE_TO_EDGE").outputs["Distance"]
    patch = n.noise(6 / size, 8)
    rub = n.math("MULTIPLY", n.edges(0.02 * size), n.ramp(patch, 0.35, 0.65))
    col = n.mix(n.ramp(patch, 0.3, 0.75, 0, 0.45), rgb(color), rgb(color, 0.45))
    col = n.mix(n.math("MULTIPLY", rub, 0.75), col, rgb(worn_to or "#a47c55"))
    return n.done(Base_Color=col, Roughness=n.ramp(patch, 0.3, 0.7, rough - 0.08, rough + 0.12), Normal=n.bump(n.ramp(cells, 0, 0.22), 0.35, 0.004 * size))


def wood(name, light="#6b3d20", deep="#2a140a", size=1.0, along="x", rough=0.42, gloss=0.25):
    """Oiled wood with long grain, pores and scratches."""
    n = Nodes(name)
    long = {"x": (0.12, 1, 1), "y": (1, 0.12, 1), "z": (1, 1, 0.12)}[along]
    warp = n.noise(5 / size, 4, 0.55, long)
    ring = n.math("FRACT", n.math("MULTIPLY", warp, 7))
    ring = n.math("MULTIPLY", n.ramp(ring, 0, 0.75), n.ramp(ring, 1, 0.8))
    pores = n.noise(75 / size, 8, 0.7, tuple(0.05 if v < 1 else 1 for v in long))
    fac = n.math("ADD", n.math("MULTIPLY", ring, 0.62), n.math("MULTIPLY", pores, 0.45))
    col = n.mix(fac, rgb(deep), rgb(light))
    col = n.mix(n.math("MULTIPLY", n.corners(0.05 * size), 0.8), col, rgb("#120a05"))
    col = n.mix(n.math("MULTIPLY", n.edges(0.012 * size), 0.45), col, rgb(light, 1.7))
    return n.done(Base_Color=col, Roughness=n.ramp(pores, 0.3, 0.7, rough + 0.12, rough - 0.08), Normal=n.bump(pores, 0.3, 0.003 * size), Coat_Weight=gloss, Coat_Roughness=0.25)


def cloth(name, color, size=1.0, threads=110, pattern=None, soil=0.35):
    """Woven cotton. pattern(nodes, uv) may return the colour of the print."""
    n = Nodes(name)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    a = n.add("ShaderNodeTexWave", {"Vector": uv, "Scale": threads / 6.28, "Distortion": 0.4, "Detail Scale": 3}, bands_direction="X").outputs["Fac"]
    b = n.add("ShaderNodeTexWave", {"Vector": uv, "Scale": threads / 6.28, "Distortion": 0.4, "Detail Scale": 3}, bands_direction="Y").outputs["Fac"]
    weave = n.math("MULTIPLY", n.math("ADD", a, b), 0.5)
    col = pattern(n, uv) if pattern else rgb(color)
    col = n.mix(n.ramp(weave, 0.2, 0.8, 0.35, 0), col, n.mix(1.0, col, rgb("#8a7a66"), "MULTIPLY"))
    col = n.mix(n.ramp(n.noise(4 / size, 8, 0.65), 0.45, 0.75, 0, soil), col, rgb("#6d5232"))
    return n.done(Base_Color=col, Roughness=0.9, Sheen_Weight=0.25, Normal=n.bump(weave, 0.35, 0.002 * size))


def glass(name="glass", tint="#dfeeee", rough=0.02):
    n = Nodes(name)
    smear = n.noise(4, 6)
    return n.done(Base_Color=rgb(tint), Transmission_Weight=1, Roughness=n.ramp(smear, 0.4, 0.8, rough, rough + 0.12), IOR=1.45)


def plain(name, color, rough=0.5, metal=0.0, glow=0.0):
    n = Nodes(name)
    return n.done(Base_Color=rgb(color), Roughness=rough, Metallic=metal, Emission_Color=rgb(color), Emission_Strength=glow)


def picture(name, file, rough=0.5, metal=0.0, age=0.3, size=1.0, coat=0.0):
    """A printed or painted picture on the UV square of a surface, with stains and wear."""
    n = Nodes(name)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    tex = n.add("ShaderNodeTexImage", {"Vector": uv})
    tex.image = bpy.data.images.load(str(TEXTURES / file), check_existing=True)
    stain = n.ramp(n.noise(5 / size, 10, 0.7), 0.42, 0.75, 0, age)
    ink = n.add("ShaderNodeGamma", {"Color": tex.outputs["Color"], "Gamma": 1.35}).outputs["Color"]
    col = n.mix(stain, ink, rgb("#5a4022"))
    fine = n.noise(60 / size, 6)
    return n.done(Base_Color=col, Roughness=rough, Metallic=metal, Normal=n.bump(fine, 0.12, 0.002 * size), Coat_Weight=coat)


# ---------------------------------------------------------------- shapes

def own(me, name, mat, bevel=0.0, smooth=True, segments=3):
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    if mat:
        me.materials.append(mat)
    if bevel:
        m = ob.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method, m.angle_limit, m.harden_normals = bevel, 1 if LEAN else segments, "ANGLE", math.radians(35), smooth
    if smooth and isinstance(me, bpy.types.Mesh):
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(40))
    return ob


def place(ob, at=(0, 0, 0), turn=(0, 0, 0)):
    ob.location = at
    ob.rotation_euler = [math.radians(a) for a in turn]
    return ob


def box(size, at, mat, bevel=0.01, turn=(0, 0, 0), cuts=0, name="box"):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1, calc_uvs=True)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if cuts:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    return place(own(me, name, mat, min(bevel, min(size) * 0.49)), at, turn)


def lathe(profile, mat, at=(0, 0, 0), turn=(0, 0, 0), steps=64, bevel=0.0, wobble=None, name="lathe"):
    """Spins [radius, height] points around z."""
    if LEAN:
        steps = max(6, min(26, round(steps * 0.34)))
    verts, faces, uvs = [], [], []
    n = len(profile)
    for i in range(steps):
        a = 2 * math.pi * i / steps
        for r, z in profile:
            k = 1 + (wobble(a, z) if wobble else 0)
            verts.append((r * k * math.cos(a), r * k * math.sin(a), z))
    for i in range(steps):
        for j in range(n - 1):
            p, q = i * n + j, ((i + 1) % steps) * n + j
            faces.append((p, q, q + 1, p + 1))
            uvs += [(i / steps, j / (n - 1)), ((i + 1) / steps, j / (n - 1)), ((i + 1) / steps, (j + 1) / (n - 1)), (i / steps, (j + 1) / (n - 1))]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for i, uv in enumerate(uvs):
        layer.data[i].uv = uv
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return place(own(me, name, mat, bevel), at, turn)


def rod(r, a, b, mat, steps=24, name="rod"):
    a, b = Vector(a), Vector(b)
    ob = lathe([(0, 0), (r, 0), (r, (b - a).length), (0, (b - a).length)], mat, steps=steps, name=name)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    ob.location = a
    return ob


def tube(points, r, mat, closed=False, smooth=True, name="tube", flat=None, tilt=0):
    """A bent pipe, rope or strap. flat=(half width, half thickness) makes a strap."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.resolution_u, cu.use_fill_caps = "3D", 3 if LEAN else 10, True
    if flat:
        section = bpy.data.curves.new(name + " section", "CURVE")
        s = section.splines.new("POLY")
        s.points.add(3)
        for p, (x, y) in zip(s.points, [(-flat[0], -flat[1]), (flat[0], -flat[1]), (flat[0], flat[1]), (-flat[0], flat[1])]):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
        so = bpy.data.objects.new(name + " section", section)
        cu.bevel_mode, cu.bevel_object = "OBJECT", so
    else:
        cu.bevel_depth, cu.bevel_resolution = r, 1 if LEAN else 6
    s = cu.splines.new("BEZIER" if smooth else "POLY")
    pts = s.bezier_points if smooth else s.points
    pts.add(len(points) - 1)
    for p, co in zip(pts, points):
        p.co = co if smooth else (*co, 1)
        p.tilt = math.radians(tilt)
        if smooth:
            p.handle_left_type = p.handle_right_type = "AUTO"
    s.use_cyclic_u = closed
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(mat)
    return ob


def slab(outline, holes, depth, mat, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.0, name="slab"):
    """A flat shape in x and y with holes, extruded along z."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.fill_mode, cu.extrude, cu.bevel_depth, cu.bevel_resolution, cu.offset = "2D", "BOTH", depth / 2 - bevel, bevel, 0 if LEAN else 3, -bevel
    for ring in [outline, *holes]:
        s = cu.splines.new("POLY")
        s.points.add(len(ring) - 1)
        for p, (x, y) in zip(s.points, ring):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    cu.materials.append(mat)
    return place(ob, at, turn)


def card(w, h, at, mat, turn=(0, 0, 0), cuts=1, shape=None, name="card"):
    """A sheet in x and z that faces -y. shape(u, v) gives an offset for every point."""
    if LEAN:
        cuts = min(cuts, 12)
    verts, faces, uvs = [], [], []
    for j in range(cuts + 1):
        for i in range(cuts + 1):
            u, v = i / cuts, j / cuts
            d = shape(u, v) if shape else (0, 0, 0)
            verts.append(((u - 0.5) * w + d[0], d[1], (v - 0.5) * h + d[2]))
    for j in range(cuts):
        for i in range(cuts):
            p = j * (cuts + 1) + i
            faces.append((p, p + 1, p + cuts + 2, p + cuts + 1))
            uvs += [(i / cuts, j / cuts), ((i + 1) / cuts, j / cuts), ((i + 1) / cuts, (j + 1) / cuts), (i / cuts, (j + 1) / cuts)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for i, uv in enumerate(uvs):
        layer.data[i].uv = uv
    return place(own(me, name, mat), at, turn)


def disc(r, at, mat, turn=(90, 0, 0), name="disc", steps=64):
    """A round face with the whole picture on it."""
    ring = [(math.cos(2 * math.pi * i / steps), math.sin(2 * math.pi * i / steps)) for i in range(steps)]
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x * r, y * r, 0) for x, y in ring], [], [tuple(range(steps))])
    layer = me.uv_layers.new(name="UVMap")
    for i, (x, y) in enumerate(ring):
        layer.data[i].uv = (0.5 + x / 2, 0.5 + y / 2)
    return place(own(me, name, mat, smooth=False), at, turn)


def group(turn=(0, 0, 0), at=(0, 0, 0), scale=1.0):
    """Turns everything built so far as one thing."""
    m = Matrix.Translation(at) @ Matrix.Diagonal((scale, scale, scale, 1)) @ Matrix.Rotation(math.radians(turn[2]), 4, "Z") @ Matrix.Rotation(math.radians(turn[1]), 4, "Y") @ Matrix.Rotation(math.radians(turn[0]), 4, "X")
    bpy.context.view_layer.update()
    for ob in bpy.context.scene.objects:
        if not ob.parent:
            ob.matrix_world = m @ ob.matrix_world


# ---------------------------------------------------------------- light and camera

def light(kind, at, target, power, size, color="#ffffff"):
    data = bpy.data.lights.new(kind, kind)
    data.energy, data.color = power, rgb(color)[:3]
    if kind == "AREA":
        data.shape, data.size = "DISK", size
    else:
        data.angle = math.radians(size)
    ob = bpy.data.objects.new(kind, data)
    bpy.context.collection.objects.link(ob)
    ob.location = at
    ob.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()


def daylight(size=1.0, sky="courtyard.exr", sky_power=0.6, sun=3.8, turn=120):
    """Late sun from the upper left and the sky of a real courtyard."""
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    world.use_nodes = True
    t = world.node_tree
    env = t.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(Path(bpy.utils.system_resource("DATAFILES")) / "studiolights" / "world" / sky))
    m, c = t.nodes.new("ShaderNodeMapping"), t.nodes.new("ShaderNodeTexCoord")
    m.inputs["Rotation"].default_value[2] = math.radians(turn)
    t.links.new(c.outputs["Generated"], m.inputs["Vector"])
    t.links.new(m.outputs["Vector"], env.inputs["Vector"])
    t.links.new(env.outputs["Color"], t.nodes["Background"].inputs["Color"])
    t.nodes["Background"].inputs["Strength"].default_value = sky_power
    light("SUN", (-3, -4, 5.5), (0, 0, 0), sun, 4, "#ffe2b8")
    light("AREA", (2.6 * size, 1.8 * size, 2.4 * size), (0, 0, 0.3 * size), 38 * size * size, 1.6 * size, "#cfe0ff")


def ground(z=0.0, size=40):
    """Catches the shadow and shows nothing else."""
    me = bpy.data.meshes.new("ground")
    s = size
    me.from_pydata([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], [], [(0, 1, 2, 3)])
    ob = own(me, "ground", plain("floor", "#8a7f70", 0.9), smooth=False)
    ob.is_shadow_catcher = True
    return ob


def camera(width, height, view=(24, -28), lens=85, margin=1.05, flat=False):
    """Looks at everything from view (degrees above the ground, degrees to the side), just wide enough to hold it."""
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = width, height
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    pts = []
    for ob in scene.objects:
        if ob.type in {"MESH", "CURVE"} and ob.name != "ground" and not ob.hide_render:
            e = ob.evaluated_get(deps)
            me = e.to_mesh()
            step = max(1, len(me.vertices) // 1500)
            pts += [e.matrix_world @ me.vertices[i].co for i in range(0, len(me.vertices), step)]
            e.to_mesh_clear()
    up, side = (math.radians(a) for a in view)
    back = Vector((math.sin(side) * math.cos(up), -math.cos(side) * math.cos(up), math.sin(up)))
    turn = back.to_track_quat("Z", "Y")
    inv = turn.inverted()
    local = [inv @ p for p in pts]
    data = bpy.data.cameras.new("camera")
    cam = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam.rotation_mode, cam.rotation_quaternion = "QUATERNION", turn
    aspect = width / height
    if flat:
        lo, hi = [min(p[i] for p in local) for i in (0, 1)], [max(p[i] for p in local) for i in (0, 1)]
        data.type = "ORTHO"
        data.ortho_scale = max(hi[0] - lo[0], (hi[1] - lo[1]) * aspect) * margin * (1 if aspect >= 1 else 1 / aspect)
        cam.location = turn @ Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 30))
        return
    data.lens = lens
    half = 18 / lens
    tx, ty = (half, half / aspect) if aspect >= 1 else (half * aspect, half)
    tx, ty = tx / margin, ty / margin
    # The four planes of the picture each touch the outermost point.
    r, l = max(p.x + p.z * tx for p in local), max(-p.x + p.z * tx for p in local)
    t, b = max(p.y + p.z * ty for p in local), max(-p.y + p.z * ty for p in local)
    z = max((r + l) / (2 * tx), (t + b) / (2 * ty))
    cam.location = turn @ Vector(((r - l) / 2, (t - b) / 2, z))
    data.clip_end = 500


def render(path, samples):
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = "OPENIMAGEDENOISE"
    scene.cycles.max_bounces = 8
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(path)
    try:
        bpy.ops.render.render(write_still=True)
    except RuntimeError:
        # Graphics memory is full when other programs draw too.
        scene.cycles.device = "CPU"
        bpy.ops.render.render(write_still=True)
    if any(ob.is_shadow_catcher for ob in scene.objects):
        soften(path)


def soften(path):
    """Lets the shadow fade out before the rim of the picture, where it would end in a straight line."""
    image = bpy.data.images.load(str(path))
    w, h = image.size
    px = np.array(image.pixels[:], dtype=np.float32).reshape(h, w, 4)
    y, x = np.mgrid[0:h, 0:w]
    rim = np.minimum(np.minimum(x, w - 1 - x) / w, np.minimum(y, h - 1 - y) / h)
    fade = np.clip(rim / 0.14, 0, 1)
    shadow = (px[..., :3].max(axis=2) < 0.06) & (px[..., 3] < 0.93)
    a = px[..., 3]
    px[..., 3] = np.where(shadow, np.clip((a - 0.16) / 0.84, 0, 1) * fade * fade * (3 - 2 * fade), a)
    image.pixels = px.ravel()
    image.file_format = "PNG"
    image.save()

"""Trees and weeds of the plain around Godda: lean models that carry photographs of real sprigs.

The sprigs are scanned leaves laid out on a twig. Every tree is 1 high, so that the game can give it the height it had
on the satellite picture. Far trees are flat pictures of the near ones.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

import kit
import pack

PHOTOS = kit.TEXTURES.parent / "photos"
CELLS = ["neem", "mango", "gulmohar", "bargad", "palm", "grass", "straw", "weed"]


# ---------------------------------------------------------------- sprigs

def leaves(name, wanted, tint=None):
    """Scanned leaf pieces of one plant, with their materials."""
    with bpy.data.libraries.load(str(PHOTOS / name / f"{name}.blend"), link=False) as (src, dst):
        dst.objects = [o for o in src.objects if o in wanted]
    for m in {m for o in dst.objects for m in o.data.materials}:
        tree = m.node_tree
        for n in list(tree.nodes):
            if n.type != "BSDF_PRINCIPLED":
                continue
            sock = n.inputs["Base Color"]
            mix = tree.nodes.new("ShaderNodeMix")
            mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
            mix.inputs[0].default_value = 1
            if sock.links:
                tree.links.new(sock.links[0].from_socket, mix.inputs[6])
            else:
                mix.inputs[6].default_value = sock.default_value
            mix.inputs[7].default_value = tint or (1, 1, 1, 1)
            tree.links.new(mix.outputs[2], sock)
    return dst.objects


def lay(ob, at, way, size, lean, flip):
    """One copy with its stem at `at`, growing along `way` in the picture plane."""
    pts = np.array([v.co for v in ob.data.vertices])
    mean = pts.mean(0)
    own = math.atan2(mean[1], mean[0])
    c = bpy.data.objects.new("leaf", ob.data)
    bpy.context.collection.objects.link(c)
    c.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(way, 4, "Z") @ Euler(lean).to_matrix().to_4x4() @ Matrix.Diagonal((1, -1 if flip else 1, 1, 1)) @ Matrix.Rotation(-own, 4, "Z") @ Matrix.Scale(size, 4)


def twig(cell, pieces, bark, r, arms, size, spread=1.0):
    """A twig one cell high, its foot in the middle of the lower rim."""
    ox, oy = cell % 4, 1 - cell // 4
    ends = []
    main = [Vector((ox + 0.5 + 0.03 * math.sin(k * 1.7), oy + 0.02 + k * 0.13, 0)) for k in range(6)]
    kit.tube(main, 0.006, bark)
    for i in range(arms):
        k = 0.2 + 0.8 * i / max(1, arms - 1)
        foot = main[0].lerp(main[-1], k)
        side = 1 if i % 2 else -1
        way = math.pi / 2 - side * r.uniform(0.75, 1.2) * (1.15 - 0.75 * k)
        long = (0.34 - 0.2 * abs(k - 0.4)) * spread
        tip = foot + Vector((math.cos(way), math.sin(way), 0)) * long
        kit.rod(0.0032, foot, tip, bark, 6)
        ends += [(foot.lerp(tip, q), way + r.uniform(-0.7, 0.7)) for q in (0.45, 0.75, 1.0)]
    ends += [(main[-1], math.pi / 2 + q) for q in (-0.5, 0, 0.5)]
    for at, way in ends:
        for _ in range(2):
            ob = r.choice(pieces)
            lay(ob, at + Vector((0, 0, r.uniform(-0.05, 0.08))), way + r.uniform(-0.5, 0.5), size * r.uniform(0.75, 1.15), (r.uniform(-0.5, 0.5), r.uniform(-0.5, 0.5), 0), r.random() < 0.5)


def fan(cell, r):
    """One leaf of a toddy palm."""
    ox, oy = cell % 4 + 0.5, 1 - cell // 4 + 0.12
    green, dry = kit.plain("fan", "#5e7431", 0.5), kit.plain("dry", "#94803f", 0.7)
    n = 38
    for i in range(n):
        a = math.radians(-32 + 244 * i / (n - 1))
        long = (0.4 + 0.42 * max(0, math.sin(a)) ** 0.7) * r.uniform(0.9, 1.04)
        w = 0.021
        u, v = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        rows = [(0.02, 0.004), (long * 0.45, w), (long * 0.75, w * 0.7), (long, 0.001)]
        long = min(long, 0.485 / max(1e-3, abs(u[0])))
        verts = []
        for d, half in rows:
            d = min(d, long)
            for s in (-1, 0, 1):
                verts.append((ox + u[0] * d + v[0] * half * s, oy + u[1] * d + v[1] * half * s, 0.012 if s == 0 else 0.001 * i))
        faces = [(k * 3 + s, k * 3 + s + 1, k * 3 + s + 4, k * 3 + s + 3) for k in range(3) for s in (0, 1)]
        me = bpy.data.meshes.new("leaflet")
        me.from_pydata(verts, [], faces)
        kit.own(me, "leaflet", dry if r.random() < 0.12 else green, smooth=False)
    kit.rod(0.012, (ox, oy - 0.12, 0), (ox, oy + 0.02, 0.01), dry, 8)


def tufts(cell, pieces, r, count, size, wide):
    """Grass or weeds seen from the side: the picture looks along -y, so they are laid on their backs."""
    ox, oy = cell % 4 + 0.5, 1 - cell // 4 + 0.01
    for i in range(count):
        ob = r.choice(pieces)
        c = bpy.data.objects.new("tuft", ob.data)
        bpy.context.collection.objects.link(c)
        k = r.uniform(-1, 1)
        c.matrix_world = Matrix.Translation((ox + k * wide, oy, r.uniform(-0.1, 0.1))) @ Matrix.Rotation(math.radians(-82), 4, "X") @ Matrix.Rotation(r.uniform(0, 6.28), 4, "Z") @ Matrix.Scale(size * r.uniform(0.7, 1.1) * (1.1 - 0.5 * abs(k)), 4)


def clear(objects):
    for o in objects:
        if o.name in bpy.context.scene.collection.objects:
            bpy.context.scene.collection.objects.unlink(o)


def white(power=1.0):
    world = bpy.data.worlds.new("white")
    bpy.context.scene.world = world
    world.use_nodes = True
    n = world.node_tree.nodes["Background"].inputs
    n["Color"].default_value, n["Strength"].default_value = (1, 1, 1, 1), power


def flat_view(x, y, w, h, px, aside=False):
    scene = bpy.context.scene
    data = bpy.data.cameras.new("camera")
    data.type, data.ortho_scale, data.clip_end = "ORTHO", max(w, h), 100
    cam = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(cam)
    cam.location = (x, -40, y) if aside else (x, y, 40)
    cam.rotation_euler = (math.radians(90), 0, 0) if aside else (0, 0, 0)
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = round(px * w), round(px * h)


def shoot(path, samples):
    """A cut-out picture. Clear spots take the colour of their neighbours, so that no pale rim shows from afar."""
    scene = bpy.context.scene
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = "Standard", "None", 0
    scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.transparent_max_bounces = samples, False, 24
    scene.render.film_transparent = True
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"
    scene.render.filepath = str(path.with_suffix(".tmp.png"))
    bpy.ops.render.render(write_still=True)
    image = bpy.data.images.load(scene.render.filepath)
    image.colorspace_settings.name = "Non-Color"
    w, h = image.size
    px = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)
    solid = px[..., 3:] > 0.6
    total, weight = np.where(solid, px[..., :3], 0), solid.astype(np.float32)
    for step in (1, 2, 4, 8, 16, 32):
        more, count = total.copy(), weight.copy()
        for dx, dy in ((step, 0), (-step, 0), (0, step), (0, -step)):
            more, count = more + np.roll(total, (dy, dx), (0, 1)), count + np.roll(weight, (dy, dx), (0, 1))
        fresh = (weight == 0) & (count > 0)
        total, weight = np.where(fresh, more / np.maximum(count, 1), total), np.where(fresh, 1.0, weight)
    color = total
    # A thousandth of cover everywhere keeps the colour under clear spots when the file is packed.
    done = np.concatenate([np.where(solid, px[..., :3], color), np.maximum(px[..., 3:], 0.004)], -1)
    image.pixels.foreach_set(done.astype(np.float32).ravel())
    image.filepath_raw, image.file_format = str(path), "WEBP"
    image.save(quality=88)
    path.with_suffix(".tmp.png").unlink()


def sprigs(out, px, samples):
    kit.reset()
    r = random.Random(55)
    bark = kit.plain("bark", "#6a5540", 0.9)
    neem = leaves("tree_small_02", {f"tree_small_02_leaves_{k}_LOD0" for k in "abcd"}, (0.85, 1.0, 0.6, 1))
    twig(0, neem, bark, r, 7, 0.85)
    mango = leaves("pachira_aquatica_01", {f"pachira_aquatica_01_leaves_{k}" for k in "abc"}, (1.05, 1.05, 0.62, 1))
    for at in ((0.5, 0.74), (0.27, 0.52), (0.74, 0.55), (0.5, 0.34), (0.35, 0.8), (0.68, 0.82)):
        ob = r.choice(mango)
        c = bpy.data.objects.new("whorl", ob.data)
        bpy.context.collection.objects.link(c)
        mid = np.array([v.co for v in ob.data.vertices])
        lo, hi = mid.min(0), mid.max(0)
        k = 0.42 / max(hi[0] - lo[0], hi[1] - lo[1])
        c.matrix_world = Matrix.Translation((1 + at[0], 1 + at[1] - 0.03, 0)) @ Matrix.Rotation(r.uniform(0, 6.28), 4, "Z") @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -hi[2]))
    kit.tube([(1.5, 1.0, -0.4), (1.49, 1.3, -0.4), (1.5, 1.7, -0.4)], 0.008, bark)
    feather = leaves("jacaranda_tree", {f"jacaranda_tree_leaves_{k}_LOD0" for k in "cde"}, (0.9, 1.0, 0.55, 1))
    twig(2, feather, bark, r, 6, 0.42, 0.8)
    round_leaf = leaves("island_tree_01", {f"island_tree_01_leaves_{k}_LOD0" for k in "abc"}, (0.72, 1.15, 0.6, 1))
    twig(3, round_leaf, bark, r, 9, 1.05)
    fan(4, r)
    grass = leaves("grass_medium_01", {f"grass_medium_01_{k}_LOD0" for k in ("tall_a", "tall_b", "tall_c", "mid_a", "mid_b")})
    tufts(5, grass, r, 34, 2.1, 0.36)
    dry = leaves("grass_medium_02", {f"grass_medium_02_{k}" for k in "abcde"}, (1.5, 1.25, 0.8, 1))
    tufts(6, dry, r, 16, 1.7, 0.3)
    weed = leaves("weed_plant_02", {f"weed_plant_02_{k}_LOD0" for k in "abcde"})
    for i in range(16):
        ob = r.choice(weed)
        way = math.pi * (0.12 + 0.76 * i / 15)
        lay(ob, Vector((3.5 + r.uniform(-0.03, 0.03), 0.02, r.uniform(-0.1, 0.1))) + Vector((math.cos(way), math.sin(way), 0)) * r.uniform(0.02, 0.5), way, r.uniform(1.0, 1.7), (r.uniform(-0.4, 0.4), r.uniform(-0.4, 0.4), 0), False)
    white()
    flat_view(2, 1, 4, 2, px)
    shoot(out / "leaves.webp", samples)


# ---------------------------------------------------------------- growing

class Grown:
    """Points of one model. Blender's z is up here; the game's axes are put in at the end."""

    def __init__(self):
        self.p, self.n, self.uv, self.c, self.ix = [], [], [], [], []

    def add(self, p, n, uv, c, faces):
        at = len(self.p)
        self.p += p
        self.n += n
        self.uv += uv
        self.c += c
        self.ix += [i + at for f in faces for i in f]

    def pipe(self, pts, radii, seg, tile=0.16):
        """A limb around a line, with bark that runs along it."""
        rings, along = [], 0.0
        for i, p in enumerate(pts):
            way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            side = way.cross(Vector((0.3, 0.9, 0.1))).normalized()
            up = way.cross(side)
            if i:
                along += (p - pts[i - 1]).length
            rings.append([(p + (side * math.cos(a) + up * math.sin(a)) * radii[i], side * math.cos(a) + up * math.sin(a), k, along) for k in range(seg + 1) for a in [k * math.tau / seg]])
        turns = max(1, round(radii[0] * math.tau / tile))
        flat = [q for ring in rings for q in ring]
        dark = [min(1.0, 0.55 + 0.6 * min(1, q[0].z * 7)) for q in flat]
        self.add([tuple(q[0]) for q in flat], [tuple(q[1]) for q in flat], [(q[2] / seg * turns, q[3] / tile) for q in flat], [(d, d, d) for d in dark],
                 [t for i in range(len(pts) - 1) for k in range(seg) for a in [i * (seg + 1) + k] for t in ((a, a + 1, a + seg + 2), (a, a + seg + 2, a + seg + 1))])

    def card(self, foot, way, face, w, h, cell, heart, reach, bend=0.12, shade=1.0, own=False):
        """A sprig: two quads along its length, bent a little. Its light comes from where it sits in the crown."""
        side = way.cross(face).normalized()
        u0, v0 = cell % 4 / 4, 1 - (cell // 4 + 1) / 2
        p, n, uv, c = [], [], [], []
        for j in range(3):
            q = j / 2
            for s in (-0.5, 0.5):
                at = foot + way * (h * q) + side * (w * s) - face * (bend * h * q * q)
                out = face if own else ((at - heart) / reach)
                if not own:
                    out = (out.normalized() * 0.8 + face * 0.2 + Vector((0, 0, 0.18))).normalized()
                deep = 1 if own else min(1, ((at - heart) / reach).length)
                light = shade * (0.38 + 0.62 * deep ** 1.6) * (0.82 + 0.18 * max(-0.6, (at.z - heart.z) / reach + 0.4))
                p.append(tuple(at))
                n.append(tuple(out))
                uv.append((u0 + (0.004 + 0.992 * (s + 0.5)) / 4, v0 + (0.004 + 0.992 * q) / 2))
                c.append((light, light, light))
        self.add(p, n, uv, c, [(0, 1, 3), (0, 3, 2), (2, 3, 5), (2, 5, 4)])

    def fit(self, wide):
        """Keeps a crown within its height and width."""
        high = max(p[2] for p in self.p)
        far = max(math.hypot(p[0], p[1]) for p in self.p)
        return 0.985 / high, min(1.0, wide / far)

    def scale(self, z, flat):
        self.p = [(p[0] * flat, p[1] * flat, p[2] * z) for p in self.p]

    def done(self):
        turn = lambda a: np.array([(x, z, -y) for x, y, z in a], np.float32)
        return {"position": turn(self.p), "normal": turn(self.n), "uv": np.array(self.uv, np.float32), "color": np.array(self.c, np.float32), "index": np.array(self.ix, np.uint32)}


def tree(seed, cell, crown, stem, thick, lobes, cards, size, limbs=6, droop=0.0, lean=0.03):
    """crown: (half width, half height) of the foliage; stem: where the trunk forks. Everything stays inside the half width."""
    r = random.Random(seed)
    wood, green = Grown(), Grown()
    wide, tall = crown
    heart = Vector((0, 0, 1 - tall))
    blobs = []
    for i in range(lobes):
        a = i * 2.4 + r.uniform(-0.3, 0.3)
        k = r.uniform(0.25, 0.62) if i else 0
        size_k = r.uniform(0.44, 0.62)
        z = heart.z + tall * (1 - size_k) * r.uniform(-0.75, 1.0) if i else heart.z + tall * 0.42
        k = min(k, 1 - size_k)
        blobs.append((Vector((math.cos(a) * wide * k, math.sin(a) * wide * k, z)), wide * size_k, tall * size_k * 0.95))
    fork = Vector((r.uniform(-lean, lean), r.uniform(-lean, lean), stem))
    trunk = [Vector((0, 0, -0.03)), Vector((0, 0, 0.02)), Vector((fork.x * 0.3, fork.y * 0.6, stem * 0.45)), fork]
    wood.pipe(trunk, [thick * 1.7, thick * 1.15, thick * 0.92, thick * 0.85], 11)
    for i, (mid, bw, bh) in enumerate(blobs[:limbs]):
        end = fork.lerp(mid, 0.96)
        knee = fork.lerp(end, 0.45) + Vector((r.uniform(-0.03, 0.03), r.uniform(-0.03, 0.03), -0.02))
        wood.pipe([fork - Vector((0, 0, 0.02)), knee, end], [thick * 0.62, thick * 0.4, thick * 0.16], 7)
        for _ in range(3):
            d = Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-0.3, 1))).normalized()
            tip = mid + Vector((d.x * bw, d.y * bw, d.z * bh)) * 0.8
            start = knee.lerp(end, r.uniform(0.2, 1))
            wood.pipe([start, start.lerp(tip, 0.5) + Vector((0, 0, 0.015)), tip], [thick * 0.24, thick * 0.15, thick * 0.05], 5)
    share = [b[1] * b[1] for b in blobs]
    for i in range(cards):
        mid, bw, bh = r.choices(blobs, share)[0]
        z = r.uniform(-0.75, 1)
        a = r.uniform(0, math.tau)
        d = Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z))
        k = r.uniform(0.5, 0.86) if i % 4 else r.uniform(0.15, 0.5)
        h = size * r.uniform(0.8, 1.2)
        foot = mid + Vector((d.x * (bw - h * 0.75) * k, d.y * (bw - h * 0.75) * k, d.z * bh * k))
        way = (d * 0.75 + Vector((r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.6), r.uniform(-0.2, 0.5) - droop))).normalized()
        face = way.cross(Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))).normalized()
        if face.dot(d) < 0:
            face = -face
        green.card(foot, way, face, h, h, cell, heart, max(wide, tall), shade=r.uniform(0.85, 1.08))
    z, flat = green.fit(wide)
    for g in (wood, green):
        g.scale(z, flat)
    return wood, green


def palm(seed):
    r = random.Random(seed)
    wood, green = Grown(), Grown()
    top = Vector((r.uniform(-0.03, 0.03), r.uniform(-0.03, 0.03), 0.86))
    wood.pipe([Vector((0, 0, -0.03)), Vector((0, 0, 0.04)), Vector((top.x * 0.2, top.y * 0.3, 0.45)), top, top + Vector((0, 0, 0.03))], [0.034, 0.025, 0.018, 0.021, 0.008], 10, 0.07)
    for i in range(30):
        up = 1.25 - 2.1 * i / 29
        a = i * 2.4
        way = Vector((math.cos(a) * math.cos(up), math.sin(a) * math.cos(up), math.sin(up)))
        foot = top + way * 0.05
        face = way.cross(Vector((-math.sin(a), math.cos(a), 0)).normalized()).normalized() * -1
        size = r.uniform(0.2, 0.25)
        for tip in (-0.5, 0.5):
            f = (face + way.cross(face) * tip).normalized()
            green.card(foot, way, f, size * 1.05, size, 4, top, 0.27, 0.3, 0.95 if up > -0.5 else 0.7)
    return wood, green


def ground_plants():
    """Three crossed cards each: grass, straw, weed."""
    out = {}
    for name, cell in (("grass", 5), ("straw", 6), ("weed", 7)):
        g = Grown()
        for k in range(3):
            a = k * math.pi / 3
            g.card(Vector((0, 0, -0.01)), Vector((0, 0, 1)), Vector((math.cos(a), math.sin(a), 0)), 1, 1, cell, Vector((0, 0, 0)), 1, 0.05, 1, True)
        g.n = [(0, 0, 1)] * len(g.n)
        g.c = [(0.45 + 0.55 * min(1, p[2] * 2.2),) * 3 for p in g.p]
        out[name] = g.done()
    return out


SORTS = {
    "mango": lambda: tree(3, 1, (0.43, 0.37), 0.27, 0.032, 9, 430, 0.19, droop=0.1),
    "neem": lambda: tree(11, 0, (0.41, 0.34), 0.36, 0.024, 10, 440, 0.19, droop=0.15),
    "gulmohar": lambda: tree(29, 2, (0.44, 0.27), 0.4, 0.023, 10, 360, 0.21, 7, 0.05),
    "bargad": lambda: tree(17, 3, (0.42, 0.39), 0.25, 0.04, 9, 480, 0.18),
    "palm": lambda: palm(7),
    "palm2": lambda: palm(19),
    "sheesham": lambda: tree(41, 3, (0.185, 0.36), 0.32, 0.016, 8, 230, 0.13, 6, 0.1),
    "nilgiri": lambda: tree(53, 0, (0.165, 0.32), 0.45, 0.012, 8, 190, 0.14, 6, 0.55),
}


# How much of its square a far picture fills, so that the one above does not shine in from afar, and how much
# smaller a palm is, whose crown stands above its height. The same numbers are in trees.ts.
FILL, PALM = 0.92, 0.83


def stand(parts, x, leaf, bark, small):
    """Puts a grown tree into the Blender scene, for its far picture."""
    for g, mat in zip(parts, (bark, leaf)):
        me = bpy.data.meshes.new("grown")
        me.from_pydata(g.p, [], [tuple(g.ix[i:i + 3]) for i in range(0, len(g.ix), 3)])
        layer, tone = me.uv_layers.new(name="UVMap"), me.color_attributes.new("light", "FLOAT_COLOR", "POINT")
        for l in me.loops:
            layer.data[l.index].uv = g.uv[l.vertex_index]
        for i, c in enumerate(g.c):
            tone.data[i].color = (*c, 1)
        ob = kit.own(me, "grown", mat)
        ob.location.x = x
        ob.scale = (small, small, small)


def worn_picture(name, image, cut):
    n = kit.Nodes(name)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    tex = n.add("ShaderNodeTexImage", {"Vector": uv})
    tex.image = image
    tone = n.add("ShaderNodeVertexColor", layer_name="light").outputs["Color"]
    n.put(n.tree.nodes["Material Output"].inputs["Surface"], n.add("ShaderNodeEmission", {"Color": n.mix(1.0, tex.outputs["Color"], tone, "MULTIPLY")}).outputs[0])
    if cut:
        clear_node = n.add("ShaderNodeMixShader", {0: n.math("GREATER_THAN", tex.outputs["Alpha"], 0.45)})
        n.put(clear_node.inputs[1], n.add("ShaderNodeBsdfTransparent").outputs[0])
        n.put(clear_node.inputs[2], n.tree.nodes["Emission"].outputs[0])
        n.put(n.tree.nodes["Material Output"].inputs["Surface"], clear_node.outputs[0])
    return n.mat


def make(out, px=512, samples=64):
    sprigs(out, px, samples)
    bark = bpy.data.images.load(str(next((PHOTOS / "chinese_hackberry_bark").glob("Diffuse.*"))))
    kit.reset()
    grown = {name: grow() for name, grow in SORTS.items()}
    models = {}
    for name, (wood, green) in grown.items():
        models[f"{name}-wood"], models[f"{name}-leaf"] = wood.done(), green.done()
    pack.write(out, "plants", {**models, **ground_plants()})
    leaf = worn_picture("leaf", bpy.data.images.load(str(out / "leaves.webp")), True)
    bark = worn_picture("wood", bpy.data.images.load(str(next((PHOTOS / "tree_bark_03").glob("Diffuse.*")))), False)
    for i, (name, parts) in enumerate(grown.items()):
        stand(parts, i % 4 + 0.5, leaf, bark, FILL * (PALM if name.startswith("palm") else 1))
        for ob in bpy.context.scene.objects:
            if ob.name.startswith("grown") and "row" not in ob:
                ob["row"] = 1
                ob.location.z = 1 - i // 4 + (1 - FILL) / 2
    white(0)
    flat_view(2, 1, 4, 2, px // 2, True)
    shoot(out / "far-trees.webp", samples)

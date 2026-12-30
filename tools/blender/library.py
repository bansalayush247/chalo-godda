"""A set of small things that share one picture: each is built once, and piles and bundles repeat it.

Three pictures come out: colours, facts (shade, roughness, metal) and slopes. In the models the first colour channel
tells what takes the paint chosen by the game, and the fourth how much daylight reaches the point inside a pile.
"""
import json
import math
import random
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

import kit
import pack
from kit import rgb
from surfaces import write

PHOTOS = Path(__file__).resolve().parent / "photos"


def photo(name, file, size=1.0, tint=None, coat=False, dirt=0.4, rough=0.8, bump=0.6, light=1.0):
    """A photographed surface from all six sides. With coat it is bleached, so that the game can colour it."""
    n = kit.Nodes(name)
    where = n.add("ShaderNodeMapping", {"Vector": n.add("ShaderNodeNewGeometry").outputs["Position"], "Scale": (1 / size,) * 3}).outputs["Vector"]

    def look(kind):
        t = n.add("ShaderNodeTexImage", {"Vector": where}, projection="BOX", projection_blend=0.15)
        t.image = bpy.data.images.load(str(next((PHOTOS / file).glob(f"{kind}.*"))), check_existing=True)
        if kind != "Diffuse":
            t.image.colorspace_settings.name = "Non-Color"
        return t.outputs["Color"]

    col = look("Diffuse")
    grey = n.add("ShaderNodeRGBToBW", {"Color": col}).outputs["Val"]
    if coat:
        col = n.mix(n.ramp(grey, 0.05, 0.45), rgb("#8d8a84"), rgb("#f4f4f4"))
        n.mat["part"] = "coat"
    elif tint:
        col = n.mix(1.0, col, rgb(tint, light), "MULTIPLY")
    grime = n.math("MULTIPLY", n.ramp(n.noise(5, 8, 0.7), 0.4, 0.75), dirt)
    col = n.mix(grime, col, rgb("#3a2e20"))
    col = n.mix(n.math("MULTIPLY", n.corners(0.05), 0.6), col, rgb("#1c150e"))
    return n.done(Base_Color=col, Roughness=n.ramp(grey, 0.0, 0.6, min(1, rough + 0.12), rough - 0.1), Normal=n.bump(grey, bump, 0.004))


def drop(count, r, wide, seed=1, slope=0.85, flat=1.0, tall=9.0):
    """Lets balls fall one by one onto the lowest free place of a heap."""
    rnd, done = random.Random(seed), []
    for _ in range(count):
        best = None
        for _ in range(36):
            a, d = rnd.random() * math.tau, math.sqrt(rnd.random()) * wide
            x, y, z = math.cos(a) * d, math.sin(a) * d, r * flat
            for p, q, h in done:
                gap = (p - x) ** 2 + (q - y) ** 2
                if gap < (1.86 * r) ** 2:
                    z = max(z, h + math.sqrt((1.86 * r) ** 2 - gap) * flat)
            cost = z + d * slope + (9 if z > tall else 0)
            if best is None or cost < best[0]:
                best = (cost, x, y, z)
        done.append(best[1:])
    return done


def rolled(rnd):
    return Matrix.Rotation(rnd.random() * math.tau, 4, "Z") @ Matrix.Rotation(rnd.random() * math.tau, 4, "X") @ Matrix.Rotation(rnd.random() * math.tau, 4, "Y")


def moved(x=0, y=0, z=0, turn=(0, 0, 0), size=1.0):
    s = size if isinstance(size, tuple) else (size,) * 3
    rx, ry, rz = (math.radians(a) for a in turn)
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Rotation(ry, 4, "Y") @ Matrix.Rotation(rx, 4, "X") @ Matrix.Diagonal((*s, 1))


def fetch(name, high, turn=(0, 0, 0), tint=None, faces=1500, only=None, axis="z"):
    """Brings in a scanned thing, as large as wanted, standing in the middle of the ground."""
    with bpy.data.libraries.load(str(PHOTOS / name / f"{name}.blend"), link=False) as (src, dst):
        dst.objects = list(src.objects)
    obs = [o for o in dst.objects if o and o.type == "MESH" and (only is None or only in o.name)]
    for o in dst.objects:
        if o and o not in obs:
            bpy.data.objects.remove(o)
    for o in obs:
        if o.name not in bpy.context.collection.objects:
            bpy.context.collection.objects.link(o)
    bpy.context.view_layer.update()
    spin = moved(turn=turn)
    pts = [spin @ o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
    lo, hi = (Vector(f(p[i] for p in pts) for i in range(3)) for f in (min, max))
    k = high / (hi["xyz".index(axis)] - lo["xyz".index(axis)])
    m = Matrix.Diagonal((k, k, k, 1)) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)) @ spin
    total = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
    for o in obs:
        o.matrix_world = m @ o.matrix_world
        if total > faces:
            t = o.modifiers.new("thin", "DECIMATE")
            t.ratio = faces / total
        for mat in o.data.materials if tint else ():
            tree, soak = mat.node_tree, next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]
            if soak.links and not mat.get("dyed"):
                mix = tree.nodes.new("ShaderNodeMix")
                mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
                mix.inputs[0].default_value, mix.inputs[7].default_value = 1, tint if isinstance(tint, tuple) else rgb(tint)
                tree.links.new(soak.links[0].from_socket, mix.inputs[6])
                tree.links.new(mix.outputs[2], soak)
                mat["dyed"] = True
    return obs


def coated(obs):
    """Bleaches a scanned thing so that the game can colour it."""
    for mat in {m for o in obs for m in o.data.materials}:
        tree, soak = mat.node_tree, next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Base Color"]
        if not soak.links:
            continue
        grey, lift = tree.nodes.new("ShaderNodeRGBToBW"), tree.nodes.new("ShaderNodeMapRange")
        tree.links.new(soak.links[0].from_socket, grey.inputs[0])
        tree.links.new(grey.outputs[0], lift.inputs["Value"])
        lift.inputs["From Max"].default_value, lift.inputs["To Min"].default_value, lift.inputs["To Max"].default_value = 0.35, 0.25, 0.95
        tree.links.new(lift.outputs[0], soak)
        mat["part"] = "coat"


def hang(w, d, corners, nx=26, ny=20, slack=0.05, frames=42, mat=None, bars=None):
    """A sheet that is tied at some points and falls into folds. corners: ((u, v), (x, y, z)) with u and v from 0 to 1. bars: a second cloth for every other stripe."""
    me = bpy.data.meshes.new("sheet")
    spots = {(round(u * nx), round(v * ny)): Vector(p) for (u, v), p in corners}
    keys = list(spots)

    def start(i, j):
        near = [(1 / ((i - a) ** 2 / nx ** 2 + (j - b) ** 2 / ny ** 2 + 1e-4), spots[a, b].z) for a, b in keys]
        return sum(k * z for k, z in near) / sum(k for k, _ in near)

    verts = [spots.get((i, j), Vector(((i / nx - 0.5) * w, (j / ny - 0.5) * d, start(i, j) + 0.004 * math.sin(i * 1.7 + j * 2.3)))) for j in range(ny + 1) for i in range(nx + 1)]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    me.from_pydata([tuple(v) for v in verts], [], faces)
    layer = me.uv_layers.new(name="UVMap")
    for loop in me.loops:
        v = loop.vertex_index
        layer.data[loop.index].uv = (v % (nx + 1) / nx, v // (nx + 1) / ny)
    ob = kit.own(me, "sheet", mat)
    if bars:
        me.materials.append(bars)
        for p in me.polygons:
            p.material_index = p.index % nx // 2 % 2
    pins = ob.vertex_groups.new(name="pins")
    pins.add([j * (nx + 1) + i for i, j in spots], 1.0, "ADD")
    c = ob.modifiers.new("cloth", "CLOTH")
    s = c.settings
    s.vertex_group_mass, s.shrink_min, s.quality, s.mass = "pins", -slack, 6, 0.25
    s.tension_stiffness, s.compression_stiffness, s.bending_stiffness = 25, 25, 1.2
    s.air_damping = 3
    scene = bpy.context.scene
    c.point_cache.frame_start, c.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    deps = bpy.context.evaluated_depsgraph_get()
    done = bpy.data.meshes.new_from_object(ob.evaluated_get(deps), depsgraph=deps)
    ob.modifiers.clear()
    ob.data = done
    scene.frame_set(1)
    done.polygons.foreach_set("use_smooth", [True] * len(done.polygons))
    return ob


def near_only(near, far, most=0.15):
    """Thinning may join thin cables to a sheet: leaves out the faces whose middle is off the true shape."""
    tree = BVHTree.FromPolygons([Vector(map(float, p)) for p in near["position"]], [tuple(map(int, t)) for t in np.reshape(near["index"], (-1, 3))])
    faces = np.reshape(far["index"], (-1, 3))
    middle = far["position"][faces].mean(1)
    keep = [tree.find_nearest(Vector(map(float, m)))[3] < most for m in middle]
    return faces[keep].ravel()


class Library:
    def __init__(self):
        kit.reset()
        kit.LEAN = True
        self.items, self.piles, self.glass = {}, {}, {}

    def item(self, name, build, detail=1.0, far=0.08, keep=1.0):
        """detail: how much of the picture it gets for its size. far: the share of its faces that is left from afar. keep: the share close by."""
        before = set(bpy.data.objects)
        build()
        obs = [o for o in bpy.context.scene.objects if o not in before]
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        mats, solid, clear = [], bmesh.new(), bmesh.new()
        for ob in obs:
            if ob.type not in {"MESH", "CURVE"} or ob.name.split(".")[0].endswith("section") or ob.get("tool"):
                continue
            e = ob.evaluated_get(deps)
            me = bpy.data.meshes.new_from_object(e, depsgraph=deps)
            if not me.polygons or not any(me.materials):
                continue
            me.transform(ob.matrix_world)
            if ob.matrix_world.determinant() < 0:
                me.flip_normals()
            lookup = []
            for m in filter(None, me.materials):
                m = m.original
                if m not in mats:
                    mats.append(m)
                lookup.append(mats.index(m))
            for p in me.polygons:
                p.material_index = lookup[min(p.material_index, len(lookup) - 1)]
            for layer in list(me.uv_layers)[1:]:
                me.uv_layers.remove(layer)
            if me.uv_layers:
                me.uv_layers[0].name = "UVMap"
            else:
                me.uv_layers.new(name="UVMap")
            for a in list(me.attributes):
                if a.name.startswith("sharp") or a.is_internal or a.is_required or a.name in ("UVMap", "material_index"):
                    continue
                me.attributes.remove(a)
            (clear if mats[me.polygons[0].material_index].get("part") == "glass" else solid).from_mesh(me)
        for ob in obs:
            bpy.data.objects.remove(ob)
        for bm, shelf in ((solid, self.items), (clear, self.glass)):
            if bm.faces:
                me = bpy.data.meshes.new(name)
                bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
                bm.to_mesh(me)
                for m in mats:
                    me.materials.append(m)
                if keep < 1:
                    one = bpy.data.objects.new(name, me)
                    bpy.context.collection.objects.link(one)
                    one.modifiers.new("thin", "DECIMATE").ratio = keep
                    deps = bpy.context.evaluated_depsgraph_get()
                    me = bpy.data.meshes.new_from_object(one.evaluated_get(deps), depsgraph=deps)
                    bpy.data.objects.remove(one)
                shelf[name] = {"mesh": me, "mats": mats, "detail": detail, "far": far}
            bm.free()

    def pile(self, name, parts, far=1.0, far_every=1):
        """parts: (name of the item, matrix). From afar only every n-th part is drawn, a little larger."""
        self.piles[name] = (parts, far, far_every)

    def make(self, out, name, px, samples):
        kit.LEAN = False
        mats, whole = [], bmesh.new()
        layer = whole.faces.layers.int.new("item")
        names = list(self.items)
        shift = {}
        side = math.ceil(math.sqrt(len(names)))
        for i, key in enumerate(names):
            q = self.items[key]
            shift[key] = Vector((i % side * 12.0, i // side * 12.0, 0))
            me = q["mesh"].copy()
            me.transform(Matrix.Translation(shift[key]))
            for m in q["mats"]:
                if m not in mats:
                    mats.append(m)
            for p in me.polygons:
                p.material_index = mats.index(q["mats"][p.material_index])
            old = len(whole.faces)
            whole.from_mesh(me)
            whole.faces.ensure_lookup_table()
            for f in whole.faces[old:]:
                f[layer] = i
        me = bpy.data.meshes.new("whole")
        whole.to_mesh(me)
        whole.free()
        for m in mats:
            me.materials.append(m)
        for ob in list(bpy.context.scene.objects):
            bpy.data.objects.remove(ob)
        ob = bpy.data.objects.new("whole", me)
        bpy.context.collection.objects.link(ob)
        owner = np.empty(len(me.polygons), np.int32)
        me.attributes["item"].data.foreach_get("value", owner)
        print("FACES", len(me.polygons), flush=True)
        self.bake(ob, name, out, px, samples, np.array([self.items[k]["detail"] for k in names])[owner])
        self.models(ob, names, shift).write(out, name)

    def bake(self, ob, name, out, px, samples, detail):
        scene, me = bpy.context.scene, ob.data
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        me.uv_layers.new(name="wrap", do_init=False)
        me.uv_layers.active = me.uv_layers["wrap"]

        def edit(*steps):
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            for step in steps:
                step()
            bpy.ops.object.mode_set(mode="OBJECT")

        edit(lambda: bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0, area_weight=0.2, correct_aspect=True, scale_to_bounds=False))
        uv, count = np.empty(len(me.loops) * 2, np.float32), np.empty(len(me.polygons), np.int32)
        me.uv_layers["wrap"].data.foreach_get("uv", uv)
        me.polygons.foreach_get("loop_total", count)
        me.uv_layers["wrap"].data.foreach_set("uv", (uv.reshape(-1, 2) * np.repeat(detail, count)[:, None]).astype(np.float32).ravel())
        edit(lambda: bpy.ops.uv.select_all(action="SELECT"), lambda: bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method="FRACTION", margin=1.6 / px))
        me.uv_layers["UVMap"].active_render = True
        scene.cycles.use_denoising = False
        mats = [m for m in me.materials if m]
        nodes = {m: m.node_tree.nodes.new("ShaderNodeTexImage") for m in mats}
        ends = {m: (m.node_tree, next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), m.node_tree.nodes.new("ShaderNodeEmission"), next(n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL")) for m in mats}

        def wire(tree, socket, to):
            if socket.links:
                tree.links.new(socket.links[0].from_socket, to)
                return
            v = socket.default_value
            to.default_value = v if not hasattr(v, "__len__") or hasattr(to.default_value, "__len__") else v[0]

        def shot(kind, mode, rays, size):
            image = bpy.data.images.new(kind, size, size, float_buffer=True)
            image.colorspace_settings.name = "Non-Color" if kind != "color" else "Linear Rec.709"
            for m in mats:
                nodes[m].image = image
                m.node_tree.nodes.active = nodes[m]
            scene.cycles.samples = rays
            bpy.ops.object.bake(type=mode, margin=4)
            a = np.empty(size * size * 4, np.float32)
            image.pixels.foreach_get(a)
            print("BAKED", kind, flush=True)
            return a.reshape(size, size, 4)[..., :3]

        shade = shot("shade", "AO", samples * 2, px // 2)
        slopes = shot("slopes", "NORMAL", max(4, samples // 2), px // 2)
        for tree, bsdf, glow, end in ends.values():
            wire(tree, bsdf.inputs["Base Color"], glow.inputs["Color"])
            tree.links.new(glow.outputs[0], end.inputs["Surface"])
        color = np.clip(shot("color", "EMIT", samples, px), 0, 1)
        for tree, bsdf, glow, end in ends.values():
            for l in list(glow.inputs["Color"].links):
                tree.links.remove(l)
            both = tree.nodes.new("ShaderNodeCombineColor")
            wire(tree, bsdf.inputs["Roughness"], both.inputs["Green"])
            wire(tree, bsdf.inputs["Metallic"], both.inputs["Blue"])
            tree.links.new(both.outputs[0], glow.inputs["Color"])
        facts = shot("facts", "EMIT", samples, px // 2)
        color = np.where(color <= 0.0031308, color * 12.92, 1.055 * np.maximum(color, 1e-6) ** (1 / 2.4) - 0.055)
        dark = [(m.name, k) for m in mats for k in [self.seen(me, color, m)] if k is not None and k < 0.12]
        print("DARK", dark)
        write(color, out / f"{name}.jpg", 76)
        write(np.concatenate([shade[..., :1], facts[..., 1:]], -1), out / f"{name}-facts.jpg", 74)
        write(slopes, out / f"{name}-slopes.jpg", 76)

    def seen(self, me, color, mat):
        """The middle brightness of all points that wear a material, to find what the bake missed."""
        px, uv, i = color.shape[0], me.uv_layers["wrap"].data, me.materials.find(mat.name)
        mids = [sum((uv[k].uv for k in p.loop_indices), Vector((0, 0))) / p.loop_total for p in me.polygons if p.material_index == i]
        return float(np.median([color[min(px - 1, int(v.y * px)), min(px - 1, int(v.x * px))].max() for v in mids])) if mids else None

    def models(self, ob, names, shift):
        """Takes the wrapped whole apart again and puts the piles together."""
        found = Models()
        for i, key in enumerate(names):
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            layer = bm.faces.layers.int["item"]
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[layer] != i], context="FACES")
            me = bpy.data.meshes.new(key)
            bm.to_mesh(me)
            bm.free()
            me.transform(Matrix.Translation(-shift[key]))
            for m in ob.data.materials:
                me.materials.append(m)
            near = numbers(me)
            one = bpy.data.objects.new(key, me)
            bpy.context.collection.objects.link(one)
            t = one.modifiers.new("thin", "DECIMATE")
            t.ratio = min(1, max(10, self.items[key]["far"] * len(near["index"]) / 3) / (len(near["index"]) / 3))
            deps = bpy.context.evaluated_depsgraph_get()
            far = numbers(bpy.data.meshes.new_from_object(one.evaluated_get(deps), depsgraph=deps))
            far["index"] = near_only(near, far)
            bpy.data.objects.remove(one)
            found.parts[key] = (near, far)
            found.out[key], found.out[f"{key}-far"] = near, far
        for key, (parts, far, every) in self.piles.items():
            found.pile(key, 0, parts)
            found.pile(f"{key}-far", 1, [(k, m @ Matrix.Scale(far, 4)) for i, (k, m) in enumerate(parts) if i % every == 0])
        for key, q in self.glass.items():
            g = numbers(q["mesh"], None)
            found.out[f"{key}-glass"] = {k: g[k] for k in ("position", "normal", "index")}
        return found


class Models:
    def __init__(self):
        self.parts, self.out, self.piles, self.light = {}, {}, {}, []

    def pile(self, key, far, parts):
        """Only the places of the parts are written, and one byte of light for each of their points."""
        whole = merged([(self.parts[k][far], m) for k, m in parts])
        light = (shaded(whole)["color"][:, 3] * 255).round().astype(np.uint8)
        self.piles[key] = {"at": sum(map(len, self.light)), "parts": [[k, *(round(v, 4) for row in SWAP @ m @ SWAP.inverted() for v in row)][:13] for k, m in parts]}
        self.light.append(light)
        print("PILE", key, len(whole["index"]) // 3, len(light))

    def write(self, out, name):
        if self.piles:
            (out / f"{name}-piles.json").write_text(json.dumps(self.piles, separators=(",", ":")) + "\n")
            (out / f"{name}-piles.bin").write_bytes(b"".join(a.tobytes() for a in self.light))
        for k, m in self.out.items():
            print("MADE", k, len(m["index"]) // 3, len(m["position"]))
        pack.write(out, name, self.out)


COATS = {"coat": 1, "coat2": 0.45, "coat3": 0.25}
LAMPS = {"inside": 1, "pane": 0.75, "head": 0.5, "tail": 0.25}


def numbers(me, wrap="wrap"):
    """Red in the colours tells which of three paints a point takes, green which light it gives."""
    me.calc_loop_triangles()
    n = len(me.loops)
    where, facing, own, uv = np.empty(len(me.vertices) * 3, np.float32), np.empty(n * 3, np.float32), np.empty(n, np.int32), np.zeros(n * 2, np.float32)
    me.vertices.foreach_get("co", where)
    me.corner_normals.foreach_get("vector", facing)
    me.loops.foreach_get("vertex_index", own)
    if wrap:
        me.uv_layers[wrap].data.foreach_get("uv", uv)
    color = np.zeros((n, 4), np.float32)
    color[:, 3] = 1
    for p in me.polygons:
        m = me.materials[p.material_index] if p.material_index < len(me.materials) else None
        part = m.get("part") if m else None
        if part in COATS:
            color[list(p.loop_indices), 0] = COATS[part]
        elif part in LAMPS:
            color[list(p.loop_indices), 1] = LAMPS[part]
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("loops", tri)
    turn = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], -1)
    rows = np.concatenate([turn(where.reshape(-1, 3)[own]).round(4), turn(facing.reshape(-1, 3)).round(2), uv.reshape(-1, 2).round(5), color], 1)
    kept, index = np.unique(rows, axis=0, return_inverse=True)
    return {"position": kept[:, :3], "normal": kept[:, 3:6], "uv": kept[:, 6:8], "color": kept[:, 8:], "index": index.ravel()[tri]}


SWAP = Matrix(((-1, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def merged(parts):
    """Puts copies together. The matrices are Blender's, the numbers already the game's."""
    rows, index, at = {k: [] for k in ("position", "normal", "uv", "color")}, [], 0
    for m, way in parts:
        g = np.array(SWAP @ way @ SWAP.inverted())
        rows["position"].append(m["position"] @ g[:3, :3].T + g[:3, 3])
        facing = m["normal"] @ np.linalg.inv(g[:3, :3])
        rows["normal"].append(facing / np.maximum(1e-6, np.linalg.norm(facing, axis=1))[:, None])
        rows["uv"].append(m["uv"])
        rows["color"].append(m["color"])
        index.append(m["index"] + at)
        at += len(m["position"])
    return {**{k: np.concatenate(v) for k, v in rows.items()}, "index": np.concatenate(index)}


def shaded(m, rays=28, reach=0.35):
    """Darkens what lies deep between other parts, and near the ground."""
    tree = BVHTree.FromPolygons(m["position"].tolist(), m["index"].reshape(-1, 3).tolist())
    rnd = random.Random(5)
    ways = []
    for _ in range(rays):
        z, a = rnd.random() ** 0.5, rnd.random() * math.tau
        ways.append((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z))
    light = np.ones(len(m["position"]), np.float32)
    spots = np.round(np.concatenate([m["position"], m["normal"]], 1), 3)
    kept, back = np.unique(spots, axis=0, return_inverse=True)
    part = np.empty(len(kept), np.float32)
    for i, row in enumerate(kept):
        p, n = Vector(row[:3]), Vector(row[3:]).normalized()
        turn = n.to_track_quat("Z", "Y")
        p = p + n * 0.002
        seen = 0
        for w in ways:
            d = turn @ Vector(w)
            if d.y < 0 and p.y / -d.y < reach:
                seen += 0.35
            elif tree.ray_cast(p, d, reach)[0] is None:
                seen += 1
        part[i] = seen / rays
    light = part[back.ravel()]
    m["color"] = m["color"].copy()
    m["color"][:, 3] = 0.12 + 0.88 * light
    return m

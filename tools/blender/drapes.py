"""Indian clothes that no free collection has: sewn as flat or round cloth and dropped on the body by a cloth simulation.

Every maker returns an object with the points of the fallen cloth. People look to -y, so their left hand is at +x.
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

import bodies

TAU = math.tau


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def thing(name, points, faces, wrap=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, p)) for p in points], [], [tuple(map(int, f)) for f in faces])
    me.update()
    if wrap is not None:
        own = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", own)
        me.uv_layers.new(name="cloth").data.foreach_set("uv", np.asarray(wrap, np.float32)[own].ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    return ob


def skin(body, arms=True, grow=0.004, under=0.0):
    """The body as something solid that cloth cannot pass."""
    _, _, faces, _, groups = bodies.base()
    limb = sum(body.share(body.pull, b) for b in ("armL", "foreL", "armR", "foreR"))
    keep = [f for f, g in zip(faces, groups) if g == "body" and (arms or max(limb[f]) < 0.6)]
    ob = thing("skin", body.points, keep)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * (grow + under * float(smooth(1.03, 0.93, v.co.z)))
    bm.to_mesh(ob.data)
    bm.free()
    ob.modifiers.new("solid", "COLLISION")
    ob.collision.thickness_outer = 0.004
    ob.collision.cloth_friction = 12
    return ob


def ring(body, z, arms=False, count=96):
    """The outline of the body at one height, as far from the middle at every angle as its convex hull."""
    p = body.points[:13380]
    limb = sum(body.share(body.pull[:13380], b) for b in ("armL", "foreL", "armR", "foreR"))
    near = p[(abs(p[:, 2] - z) < 0.03) & (arms | (limb < 0.3))][:, :2]
    a = np.arange(count) / count * TAU
    way = np.stack([np.sin(a), -np.cos(a)], -1)
    mid = np.array([0, near[:, 1].mean()])
    reach = ((near - mid) @ way.T).max(0)
    # The support of the hull, turned into a radius: a point at angle a lies inside every tangent.
    r = np.min([reach[(np.arange(count) + k) % count] / math.cos(k / count * TAU) for k in range(-20, 21)], 0)
    return mid, way, r


def fall(ob, pins, frames=45, mass=0.25, bend=0.4, stretch=12, shrink=0.0, inner=True, gravity=1.0, quality=7, pressure=0.0):
    """Lets the cloth fall. pins: 0 to 1 for every point, 1 stays where it is."""
    g = ob.vertex_groups.new(name="pin")
    for i, w in enumerate(pins):
        if w > 0:
            g.add([i], float(w), "REPLACE")
    m = ob.modifiers.new("cloth", "CLOTH")
    s, c = m.settings, m.collision_settings
    s.quality, s.mass, s.bending_stiffness = quality, mass, bend
    s.tension_stiffness = s.compression_stiffness = s.shear_stiffness = stretch
    s.air_damping = 2
    s.vertex_group_mass, s.pin_stiffness = "pin", 1
    s.shrink_min = shrink
    s.effector_weights.gravity = gravity
    if pressure:
        s.use_pressure, s.uniform_pressure_force = True, pressure
    c.distance_min, c.use_self_collision, c.self_distance_min, c.collision_quality = 0.004, inner, 0.003, 4
    m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    deps = bpy.context.evaluated_depsgraph_get()
    old = ob.data
    ob.data = bpy.data.meshes.new_from_object(ob.evaluated_get(deps), depsgraph=deps)
    ob.modifiers.clear()
    ob.vertex_groups.clear()
    bpy.data.meshes.remove(old)
    ob.data.polygons.foreach_set("use_smooth", [True] * len(ob.data.polygons))
    scene.frame_set(1)
    return ob


def grid(rows, cols, closed):
    """Faces of a sheet of points, row by row; closed joins the last column to the first."""
    out = []
    for i in range(rows - 1):
        for j in range(cols if closed else cols - 1):
            k = (j + 1) % cols
            out.append((i * cols + j, i * cols + k, (i + 1) * cols + k, (i + 1) * cols + j))
    return out


def tube(body, name, top, bottom, flare, fold, rows=70, cols=220, ease=0.012, tight=0.05):
    """Cloth round the hips. flare(t): how much wider it is at t from waist to hem; fold(a, t): how far it stands out at angle a, 0 in front."""
    a = np.arange(cols) / cols * TAU
    points, wrap = [], []
    waist = None
    for i in range(rows):
        t = i / (rows - 1)
        z = top + (bottom - top) * t
        mid, _, r = ring(body, max(z, 0.8))
        r = np.interp(a, np.arange(97) / 96 * TAU, [*r, r[0]])
        waist = r if waist is None else np.maximum(waist * (1 - tight * 0.02), r)
        q = waist * (1 + flare(t)) + ease + fold(a, t)
        points.append(np.stack([np.sin(a) * q, mid[1] * (1 - 0.6 * t) - np.cos(a) * q, np.full(cols, z)], -1))
        wrap.append(np.stack([a / TAU * 1.25, np.full(cols, (top - z))], -1))
    return thing(name, np.concatenate(points), grid(rows, cols, True), np.concatenate(wrap)), rows, cols


def pleats(a, at, wide, count):
    """Folds that lie side by side round the angle at."""
    d = (a - at + math.pi) % TAU - math.pi
    inside = smooth(wide, wide * 0.8, abs(d))
    s = d / wide * count * 0.5
    saw = np.abs(((s + 100) % 1) - 0.5) * 2
    return inside * (0.35 + 0.65 * smooth(0.1, 0.9, saw))


def saree_skirt(body):
    def fold(a, t):
        return (pleats(a, 0.12, 0.62, 7) * (0.012 + 0.05 * t ** 0.8) + 0.004 * np.sin(a * 13 + 1) * t + 0.008 * np.sin(a * 7) * t) * smooth(0, 0.14, t)

    ob, rows, cols = tube(body, "saree_skirt", 0.985, 0.03, lambda t: 0.02 + 0.32 * t ** 1.2, fold, 80, 260)
    pin = np.repeat(np.maximum(smooth(0.05, 0.0, np.arange(rows) / (rows - 1)), 0.25 * smooth(0.2, 0.04, np.arange(rows) / (rows - 1))), cols)
    solid = skin(body, arms=False)
    fall(ob, pin, 40, 0.3, 0.25)
    bpy.data.objects.remove(solid)
    return ob


def lungi(body, bottom=0.12, name="lungi"):
    def fold(a, t):
        d = (a - 0.25 + math.pi) % TAU - math.pi
        over = smooth(0.5, 0.42, abs(d)) * 0.016
        return over + (pleats(a, 0.1, 0.32, 4) * (0.022 + 0.025 * t) + 0.006 * np.sin(a * 9 + 2) * t) * smooth(0, 0.12, t)

    ob, rows, cols = tube(body, name, 0.985, bottom, lambda t: 0.02 + 0.2 * t, fold, 74, 230)
    pin = np.repeat(np.maximum(smooth(0.06, 0.0, np.arange(rows) / (rows - 1)), 0.25 * smooth(0.2, 0.04, np.arange(rows) / (rows - 1))), cols)
    solid = skin(body, arms=False)
    fall(ob, pin, 40, 0.28, 0.2)
    bpy.data.objects.remove(solid)
    return ob


def dhoti(body):
    """Drawn up between the legs: two loose legs with the end hanging in folds in front."""
    def fold(a, t):
        d = (a + math.pi) % TAU - math.pi
        gap = np.exp(-(d / 0.2) ** 2) + np.exp(-((abs(d) - math.pi) / 0.25) ** 2)
        return pleats(a, 0.0, 0.5, 9) * (0.02 + 0.03 * t) * smooth(0, 0.12, t) + 0.012 * np.sin(a * 17) * t - 0.03 * gap * smooth(0.35, 1, t)

    ob, rows, cols = tube(body, "dhoti", 0.985, 0.3, lambda t: 0.03 + 0.16 * t, fold, 64, 230)
    pin = np.repeat(np.maximum(smooth(0.06, 0.0, np.arange(rows) / (rows - 1)), 0.25 * smooth(0.2, 0.04, np.arange(rows) / (rows - 1))), cols)
    solid = skin(body, arms=False)
    fall(ob, pin, 36, 0.24, 0.15)
    bpy.data.objects.remove(solid)
    return ob


def cage(body, keep, grow):
    """The part of the smooth frame round the body that carries tight clothes, blown up a little."""
    _, _, faces, _, groups = bodies.base()
    own = [f for f, g in zip(faces, groups) if g == "helper-tights" and keep(body.points[f].mean(0), body.reduce(body.pull[f]).mean(0))]
    ob = thing("cage", body.points, own)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * grow(v.co)
    return ob, bm


def loops(bm):
    """The open rims of a mesh, each as points in order."""
    left, out = {e for e in bm.edges if e.is_boundary}, []
    while left:
        e = left.pop()
        row = [e.verts[0], e.verts[1]]
        while True:
            more = next((q for q in row[-1].link_edges if q in left), None)
            if not more:
                break
            left.remove(more)
            row.append(more.other_vert(row[-1]))
        out.append(row[:-1] if row[0] is row[-1] else row)
    return out


def finish(ob, bm, cuts=2):
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts - 1, smooth=0.6, use_grid_fill=True)
    bm.to_mesh(ob.data)
    bm.free()
    me = ob.data
    own = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", own)
    at = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", at)
    at = at.reshape(-1, 3)
    a = np.arctan2(at[:, 0], -at[:, 1])
    arm = abs(at[:, 0]) > 0.17
    a = np.where(arm, np.arctan2(abs(at[:, 0]) - bodies.ARM_AT, -at[:, 1]) * 0.35, a)
    flat = np.stack([a / TAU * 1.05, 1.5 - at[:, 2]], -1)[own].astype(np.float32)
    flat = flat.reshape(-1, 2)
    # A face across the back would run through the whole cloth: its corners are brought to one side.
    for p in me.polygons:
        q = flat[p.loop_start:p.loop_start + p.loop_total, 0]
        if q.max() - q.min() > 0.5:
            q[q < 0] += 1.05
    me.uv_layers.new(name="cloth").data.foreach_set("uv", flat.ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return ob


def tunic(body, name="kurta", hem=0.5, slit=0.72, flare=0.2, wrist=0.0, ease=0.004):
    """Kurta or kameez: the cut of a plain jumper, made longer; what is below the waist hangs free and is open at the sides."""
    points, pull, faces, _, _ = body.fit("clothes/toigo_fisherman_sweater")
    arm = pull[:, 3:7].sum(1)
    keep = [f for f in faces if (points[f, 2].min() > 0.925 or arm[f].mean() > 0.5) and points[f, 2].mean() > wrist]
    ob = thing(name, points, keep)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0004)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * ease
    level = lambda r: abs(sum(v.co.z for v in r) / len(r) - 0.93) + abs(sum(v.co.x for v in r) / len(r)) * 9
    low = min((r for r in loops(bm) if len(r) > 20), key=level)
    sides = {max(range(len(low)), key=lambda i: low[i].co.x), min(range(len(low)), key=lambda i: low[i].co.x)}
    mid = sum(v.co.y for v in low) / len(low)
    row, steps = low, 15
    start = {v: v.co.copy() for v in low}
    origin = {v: v for v in low}
    for i in range(1, steps + 1):
        t = i / steps
        new = {}
        for v in row:
            s = start[origin[v]]
            k = 1 + flare * t + 0.06 * float(smooth(0, 0.3, t))
            w = bm.verts.new((s.x * k, mid + (s.y - mid) * k * (1 + 0.12 * t), s.z + (hem - s.z) * t))
            new[v] = w
            origin[w] = origin[v]
        for k, (v, w) in enumerate(zip(row, row[1:] + row[:1])):
            if (new[v].co.z + new[w].co.z) / 2 > slit or k not in sides:
                bm.faces.new((v, w, new[w], new[v]))
        row = [new[v] for v in row]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    finish(ob, bm, 2)
    at = np.array([v.co for v in ob.data.vertices])
    limb = (abs(at[:, 0]) > 0.165) & (at[:, 2] > 0.8) & (abs(at[:, 1]) < 0.09)
    pin = np.where(limb, 1, smooth(0.9, 0.96, at[:, 2]))
    solid = skin(body, arms=False, under=0.02)
    fall(ob, pin, 34, 0.2, 0.15, inner=False)
    bpy.data.objects.remove(solid)
    crease(ob, limb)
    return ob


def crease(ob, limb):
    """Folds that a worn shirt has: slanting on the chest, round the arm at the elbow, and pulled from the armpit."""
    me = ob.data
    for v in me.vertices:
        x, y, z = v.co
        if limb[v.index]:
            bend = math.exp(-((z - bodies.ELBOW) / 0.09) ** 2)
            d = noise.noise(Vector((x * 9, y * 9, z * 38 + y * 14))) * (0.0022 + 0.0045 * bend)
        else:
            pull = math.exp(-((abs(x) - 0.13) ** 2 + (z - 1.27) ** 2) / 0.012)
            d = noise.noise(Vector((x * 7, y * 7 + 3, (z + abs(x) * 0.8) * 17))) * (0.0028 + 0.004 * pull) * float(smooth(0.9, 1.0, z))
        v.co += v.normal * d


def salwar(body, name="salwar", loose=0.028):
    """Wide trousers drawn in at the ankle."""
    ob, bm = cage(body, lambda p, w: p[2] < 1.0 and p[2] > 0.085 and w[3:7].sum() < 0.5, lambda p: 0.008 + loose * float(smooth(0.09, 0.22, p.z)) * (0.55 + 0.45 * float(smooth(0.95, 0.7, p.z))))
    finish(ob, bm, 3)
    at = np.array([v.co for v in ob.data.vertices])
    pin = np.maximum(smooth(0.97, 0.99, at[:, 2]), smooth(0.11, 0.095, at[:, 2]))
    solid = skin(body, arms=False)
    fall(ob, pin, 34, 0.22, 0.12, shrink=-0.05)
    bpy.data.objects.remove(solid)
    return ob


def ribbon(name, body, path, wide, gather, rows=130, cols=34, off=0.03, turned=None):
    """A long cloth laid along a path. wide(t) is its width, gather(t) from 0 flat to 1 pressed into folds."""
    path = np.array(path, float)
    far = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    t = np.linspace(0, 1, rows)
    fine = np.linspace(0, far[-1], 400)
    line = np.stack([np.interp(fine, far, path[:, k]) for k in range(3)], -1)
    for _ in range(40):
        line[1:-1] = (line[:-2] + line[2:] + 2 * line[1:-1]) / 4
    line = np.stack([np.interp(t * far[-1], fine, line[:, k]) for k in range(3)], -1)
    solid = skin(body, grow=0.0)
    tree = BVHTree.FromObject(solid, bpy.context.evaluated_depsgraph_get())
    bpy.data.objects.remove(solid)
    points, wrap = [], []
    ahead = np.gradient(line, axis=0)
    for i in range(rows):
        _, facing, _, _ = tree.find_nearest(Vector(line[i]))
        n = np.array(facing if turned is None else turned(t[i], np.array(facing)))
        side = np.cross(n, ahead[i])
        side /= np.linalg.norm(side) + 1e-9
        n = np.cross(ahead[i], side)
        n /= np.linalg.norm(n) + 1e-9
        w, g = wide(t[i]), gather(t[i])
        for j in range(cols):
            v = j / (cols - 1) - 0.5
            p = line[i] + side * v * w + n * (0.012 * g * math.sin(v * TAU * 4.5) + 0.002)
            near, facing, _, d = tree.find_nearest(Vector(p))
            out = Vector(p) - near
            if out.dot(facing) < off or d > 0.12 and out.dot(facing) < 0:
                p = np.array(near + facing * (off + 0.012 * g * (1 + math.sin(v * TAU * 4.5))))
            points.append(p)
            wrap.append((v * 1.1, t[i] * far[-1]))
    return thing(name, points, grid(rows, cols, False), wrap), t


def pallu(body):
    """The free end of the saree: from the right hip across the chest, over the left shoulder and down the back."""
    path = [(-0.17, 0.03, 0.96), (-0.12, -0.14, 1.0), (-0.02, -0.17, 1.1), (0.055, -0.17, 1.22), (0.105, -0.09, 1.36), (0.125, 0.0, 1.415), (0.12, 0.1, 1.33), (0.09, 0.16, 1.15), (0.07, 0.17, 0.95), (0.06, 0.17, 0.62)]
    ob, t = ribbon("pallu", body, path, lambda t: 0.42 - 0.27 * math.exp(-((t - 0.44) / 0.17) ** 2) + 0.12 * float(smooth(0.55, 1, t)), lambda t: 0.4 + 0.6 * math.exp(-((t - 0.45) / 0.2) ** 2), rows=150, cols=44)
    pin = np.repeat(np.maximum(smooth(0.05, 0, t), 0.9 * np.exp(-((t - 0.45) / 0.05) ** 2)), 44)
    solid = skin(body)
    fall(ob, pin, 40, 0.2, 0.06)
    bpy.data.objects.remove(solid)
    return ob


def dupatta(body):
    """Over both shoulders with the bend low on the chest and the ends down the back."""
    path = [(-0.13, 0.17, 0.72), (-0.13, 0.17, 1.05), (-0.125, 0.09, 1.34), (-0.12, 0.0, 1.41), (-0.1, -0.1, 1.34), (-0.05, -0.17, 1.22), (0, -0.18, 1.18), (0.05, -0.17, 1.22), (0.1, -0.1, 1.34), (0.12, 0.0, 1.41), (0.125, 0.09, 1.34), (0.13, 0.17, 1.05), (0.13, 0.17, 0.68)]
    ob, t = ribbon("dupatta", body, path, lambda t: 0.17 + 0.05 * abs(t - 0.5), lambda t: 0.9, rows=170, cols=34)
    pin = np.repeat(np.maximum(np.exp(-((t - 0.31) / 0.03) ** 2), np.exp(-((t - 0.69) / 0.03) ** 2)) * 0.9, 34)
    solid = skin(body)
    fall(ob, pin, 40, 0.18, 0.05)
    bpy.data.objects.remove(solid)
    return ob


def scarf(body, name, low, wide, thick):
    """Round the neck, both ends hanging in front: a woollen muffler or a cotton gamcha."""
    path = [(-0.075, -0.17, low), (-0.08, -0.17, 1.2), (-0.085, -0.1, 1.36), (-0.09, -0.01, 1.425), (-0.055, 0.075, 1.45), (0, 0.095, 1.455), (0.055, 0.075, 1.45), (0.09, -0.01, 1.425), (0.085, -0.1, 1.36), (0.08, -0.17, 1.2), (0.075, -0.17, low - 0.07)]
    ob, t = ribbon(name, body, path, lambda t: wide * (1 - 0.5 * math.exp(-((t - 0.5) / 0.24) ** 2)), lambda t: 0.3, rows=130, cols=30)
    pin = np.repeat(np.exp(-((t - 0.5) / 0.14) ** 2), 30)
    solid = skin(body)
    fall(ob, pin, 34, 0.25, 0.3 if thick else 0.06)
    bpy.data.objects.remove(solid)
    return ob


def shawl(body):
    """A woollen shawl round the shoulders, one side thrown over the other."""
    rows, cols = 62, 190
    points, wrap = [], []
    for i in range(rows):
        s = i / (rows - 1)
        for j in range(cols):
            u = j / (cols - 1)
            a = 0.35 + (u * 1.13) * TAU
            lap = 0.022 * smooth(0.86, 0.93, u)
            r = 0.085 + 0.27 * math.sin(min(1.0, s * 1.9) * math.pi / 2) + 0.05 * s + lap + s * (0.016 * math.sin(a * 9 + 1) + 0.012 * math.sin(a * 17 + 2 * s) + 0.006 * math.sin(a * 31))
            z = 1.47 - 0.05 * min(1.0, s * 2.2) - 0.62 * max(0.0, s - 0.3)
            points.append((math.sin(a) * r * 0.98, 0.012 - math.cos(a) * r * 0.86, z))
            wrap.append((u * 2.1, s * 0.9))
    ob = thing("shawl", points, grid(rows, cols, False), wrap)
    s = np.repeat(np.arange(rows) / (rows - 1), cols)
    solid = skin(body, grow=0.012)
    fall(ob, smooth(0.045, 0.0, s), 60, 0.3, 0.12)
    bpy.data.objects.remove(solid)
    return ob


def veil(body):
    """The end of the saree drawn over the head, falling on the shoulders and back."""
    rows, cols = 90, 80
    top = body.points[:13380, 2].max()
    points, wrap = [], []
    for i in range(rows):
        s = i / (rows - 1)
        for j in range(cols):
            v = j / (cols - 1) * 2 - 1
            # Round the crown first, then straight down behind.
            a = s * 2.35
            back = min(1.0, a / (math.pi * 0.62))
            ang = back * math.pi * 0.62
            y = -0.085 + 0.225 * (1 - math.cos(ang)) * 0.86
            z = top + 0.03 - 0.02 * math.cos(ang) - 0.17 * (1 - math.cos(max(0, ang - 0.9))) - max(0, a - math.pi * 0.62) * 0.75
            half = v * (0.36 + 0.06 * s)
            bend = abs(half) / 0.115
            x = math.copysign(0.115 * min(1.0, math.sin(min(bend, math.pi / 2))) + max(0, bend - math.pi / 2) * 0.115 * 0.22, half)
            drop = 0.115 * (1 - math.cos(min(bend, math.pi / 2))) + max(0, bend - math.pi / 2) * 0.115 * 0.97
            points.append((x, y + drop * 0.1, z - drop))
            wrap.append((half * 1.4, s * 1.2))
    ob = thing("veil", points, grid(rows, cols, False), wrap)
    s = np.repeat(np.arange(rows) / (rows - 1), cols)
    v = np.tile(np.arange(cols) / (cols - 1) * 2 - 1, rows)
    solid = skin(body, grow=0.014)
    fall(ob, np.maximum(smooth(0.04, 0.0, s) * smooth(0.75, 0.5, abs(v)), 0.9 * smooth(0.34, 0.12, abs(v)) * smooth(1.05, 0.5, s)), 40, 0.2, 0.3, inner=False)
    bpy.data.objects.remove(solid)
    return ob


def apron(body, rows=84, cols=60):
    """A cook's apron: the bib lies on the chest, the skirt is tied at the waist and hangs from there."""
    points, wrap = [], []
    hung = np.zeros(cols)
    for i in range(rows):
        z = 1.3 - 0.78 * i / (rows - 1)
        half = 0.105 + 0.11 * float(smooth(1.1, 1.0, z))
        u = np.linspace(-half, half, cols)
        mid, _, r = ring(body, max(z, 0.9))
        a = u / 0.155
        out = np.interp(a % TAU, np.arange(97) / 96 * TAU, [*r, r[0]]) + 0.03
        hung = np.maximum(hung, out) if z < 1.02 else out
        loose = float(smooth(1.0, 0.6, z))
        q = hung + loose * (0.008 * np.sin(u * 46 + 1) + 0.005 * np.sin(u * 83) + 0.012) + 0.0025 * np.array([noise.noise(Vector((x * 14, z * 22, 5))) for x in u])
        points.append(np.stack([np.sin(a) * q, mid[1] - np.cos(a) * q, np.full(cols, z)], -1))
        wrap.append(np.stack([u, np.full(cols, 1.3 - z)], -1))
    return thing("apron", np.concatenate(points), grid(rows, cols, False), np.concatenate(wrap))


WOMAN = {"saree_skirt": saree_skirt, "pallu": pallu, "kameez": lambda b: tunic(b, "kameez", 0.44, 0.7, 0.22, 0.96), "salwar": salwar, "dupatta": dupatta, "shawl": shawl, "veil": veil}
MAN = {"kurta": tunic, "pyjama": lambda b: salwar(b, "pyjama", 0.02), "lungi": lungi, "dhoti": dhoti, "shawl": shawl, "muffler": lambda b: scarf(b, "muffler", 1.02, 0.12, True), "gamcha": lambda b: scarf(b, "gamcha", 0.95, 0.17, False), "apron": apron}

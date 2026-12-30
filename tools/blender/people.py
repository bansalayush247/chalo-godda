"""People of Godda for the game: skin, faces, hair and clothes as pieces that src/street/people.ts puts together.

Bodies, skins, hair, shirts, trousers and shoes come from the public domain (CC0) MakeHuman collection, Indian clothes from drapes.py.
All pieces of all people share one sheet of pictures: people.webp for colour and people-folds.jpg for folds and shade.
Pictures of things that are dyed in the game are grey. A material is called "slot|kind", for instance "top|cloth".
"""
import heapq
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector, noise

import bodies
import drapes
import kit
import pack
from bodies import BONES, HUMAN
from drapes import smooth, thing

SLOTS = ("own", "skin", "hair", "top", "low", "accent")
KINDS = ("skin", "cloth", "hair", "smooth")
# Pictures that are dyed have this brightness on average, so that light dyes do not run over.
MEAN = 0.55
# Metres over which cloth remembers how far it is from its edge; src/street/people.ts knows it too.
RIM = 0.36
WIDE = 4096
SKINS = {"m1": "young_asian_male", "m2": "middleage_caucasian_male", "m3": "young_caucasian_male", "m4": "middleage_asian_male", "m5": "old_caucasian_male", "m6": "young_caucasian_male2",
         "f1": "young_asian_female", "f2": "middleage_caucasian_female", "f3": "young_caucasian_female", "f4": "middleage_asian_female", "f5": "old_asian_female"}
BASE = {"m": "middleage_asian_male", "f": "middleage_asian_female"}
BROWS = {"m1": "001", "m2": "006", "m3": "009", "m4": "008", "m5": "010", "m6": "001", "f1": "012", "f2": "002", "f3": "003", "f4": "012", "f5": "002"}
FACE = (0.79, 0.29, 1.0, 0.71)
SWATCHES = ["#ffffff", "#d3322c", "#e0a42a", "#f3a51c", "#f5cf3a", "#1a1a1c", "#c9cdd2", "#d8b04a", "#f2eee4", "#3b2a1e", "#6b4630", "#2a241d", "#8a7350", "#b3202a", "#5a4636", "#26282c", "#d9553a", "#e8dcc4", "#8c2f2a"]


def linear(a):
    return np.where(a <= 0.04045, a / 12.92, ((np.maximum(a, 0) + 0.055) / 1.055) ** 2.4)


def shown(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * np.maximum(a, 1e-7) ** (1 / 2.4) - 0.055)


def read(path):
    image = bpy.data.images.load(str(path))
    w, h = image.size
    a = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(a)
    bpy.data.images.remove(image)
    return a.reshape(h, w, 4)


def shrink(a, by):
    h, w = a.shape[0] // by * by, a.shape[1] // by * by
    return a[:h, :w].reshape(h // by, by, w // by, by, -1).mean((1, 3))


def crop(a, box):
    h, w = a.shape[:2]
    x0, y0, x1, y1 = (int(round(v * s)) for v, s in zip(box, (w, h, w, h)))
    return a[y0:y1, x0:x1]


class Sheet:
    """Collects pictures and lays them side by side on one sheet."""

    def __init__(self):
        self.tiles = {}

    def add(self, name, color, folds=None, box=(0, 0, 1, 1)):
        """color is linear with alpha; folds holds the facing in the first two channels and shade in the third."""
        if folds is None:
            folds = np.ones((*color.shape[:2], 3), np.float32) * [0.5, 0.5, 1]
        self.tiles[name] = [color.astype(np.float32), folds.astype(np.float32), box, None]

    def lay(self):
        x = y = tall = 0
        for t in sorted(self.tiles.values(), key=lambda t: -t[0].shape[0]):
            h, w = t[0].shape[:2]
            if x + w + 8 > WIDE:
                x, y, tall = 0, y + tall, 0
            t[3] = (x + 4, y + 4)
            x, tall = x + w + 8, max(tall, h + 8)
        self.high = -(-(y + tall) // 256) * 256
        print("SHEET", WIDE, self.high, round(sum(t[0].shape[0] * t[0].shape[1] for t in self.tiles.values()) / WIDE / self.high, 2))

    def wrap(self, name, uv):
        color, _, box, (x, y) = self.tiles[name]
        h, w = color.shape[:2]
        q = (uv - box[:2]) / [box[2] - box[0], box[3] - box[1]]
        return (np.clip(q, 0, 1) * [w, h] + [x, y]) / [WIDE, self.high]

    def write(self, out):
        color = np.zeros((self.high, WIDE, 4), np.float32)
        folds = np.ones((self.high, WIDE, 3), np.float32) * np.float32([0.5, 0.5, 1])
        for c, f, _, (x, y) in self.tiles.values():
            h, w = c.shape[:2]
            edge = ((4, 4), (4, 4), (0, 0))
            color[y - 4:y + h + 4, x - 4:x + w + 4] = np.pad(c, edge, "edge")
            folds[y - 4:y + h + 4, x - 4:x + w + 4] = np.pad(f, edge, "edge")
        color[..., :3] = shown(color[..., :3])
        image = bpy.data.images.new("people", WIDE, self.high, alpha=True)
        image.colorspace_settings.name = "Non-Color"
        image.alpha_mode = "STRAIGHT"
        image.pixels.foreach_set(color.ravel())
        image.filepath_raw, image.file_format = str(out / "people.webp"), "WEBP"
        image.save(quality=84)
        from surfaces import write
        write(shrink(folds, 2), out / "people-folds.jpg", 86)


SHEET = Sheet()
PIECES = {}


def grey(rgb, mask=None):
    """Takes the colour out of a picture and sets its average, for things that are dyed."""
    light = rgb @ np.float32([0.2126, 0.7152, 0.0722])
    mean = light[mask].mean() if mask is not None and mask.any() else light.mean()
    k = np.clip(light / mean * MEAN, 0, 1)
    return np.repeat(k[..., None], 3, -1)


def even_skin(rgb, mean):
    return np.clip(rgb / mean * MEAN, 0, 1)


def material(slot, kind):
    name = f"{slot}|{kind}"
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    return m


def dress(ob, pull, slot, kind, uv=None):
    """Gives an object its material, bone weights and wrapped corners."""
    ob.data.materials.clear()
    ob.data.materials.append(material(slot, kind))
    for i, b in enumerate(BONES):
        g = ob.vertex_groups.new(name=b)
        for v in np.flatnonzero(pull[:, i] > 0.01):
            g.add([int(v)], float(pull[v, i]), "REPLACE")
    if uv is not None:
        (ob.data.uv_layers.get("wrap") or ob.data.uv_layers.new(name="wrap")).data.foreach_set("uv", np.asarray(uv, np.float32).ravel())
    return ob


def around(points):
    """How cloth lies on the body in metres: round it, and down from the shoulders."""
    x, y, z = points.T
    arm = abs(x) > 0.165
    a = np.where(arm, np.arctan2(abs(x) - bodies.ARM_AT, -y) * 0.06 + np.sign(x) * 0.8, np.arctan2(x, -y) * 0.16)
    return np.stack([a, 1.5 - z], -1)


def cut(points, pull, faces, corners, wrap, keep):
    """The faces that keep(middle, weights) chooses, with their own points."""
    chosen = [i for i, f in enumerate(faces) if keep(points[f].mean(0), pull[f].mean(0))]
    used = sorted({v for i in chosen for v in faces[i]})
    new = {v: k for k, v in enumerate(used)}
    return points[used], pull[used], [[new[v] for v in faces[i]] for i in chosen], np.array([wrap[c] for i in chosen for c in corners[i]]), chosen


def sever(points, pull, faces, corners, wrap, share, most):
    """Cuts a garment along the line where share(weights) passes most, straight through the faces, so that the edge is smooth. Gives the garment and its new edges as closed rows of points."""
    s = np.array([share(w) for w in pull], np.float64)
    near = [set() for _ in points]
    for f in faces:
        for a, b in zip(f, [*f[1:], f[0]]):
            near[a].add(b)
            near[b].add(a)
    for _ in range(10):
        s = np.array([(s[i] + sum(s[j] for j in n) / len(n)) / 2 if n else s[i] for i, n in enumerate(near)])
    p, w, u, made, out, uv, rim = list(points), list(pull), list(wrap), {}, [], [], {}
    for f, c in zip(faces, corners):
        ring, at, fresh = [], [], []
        for k in range(len(f)):
            (a, b), (ca, cb) = (f[k], f[(k + 1) % len(f)]), (c[k], c[(k + 1) % len(f)])
            if s[a] < most:
                ring.append(a)
                at.append(ca)
            if (s[a] < most) != (s[b] < most):
                t = (most - s[a]) / (s[b] - s[a])
                key = (min(a, b), max(a, b))
                if key not in made:
                    made[key] = len(p)
                    p.append(points[a] * (1 - t) + points[b] * t)
                    w.append(pull[a] * (1 - t) + pull[b] * t)
                ring.append(made[key])
                fresh.append(made[key])
                u.append(wrap[ca] * (1 - t) + wrap[cb] * t)
                at.append(len(u) - 1)
        if len(ring) > 2:
            out.append(ring)
            uv.append(at)
        if len(fresh) == 2:
            for a, b in (fresh, fresh[::-1]):
                rim.setdefault(a, []).append(b)
    p, rows, left = np.array(p), [], set(rim)
    while left:
        row = [left.pop()]
        while (step := next((q for q in rim[row[-1]] if q in left), None)) is not None:
            left.discard(step)
            row.append(step)
        for _ in range(12):
            p[row] = (p[np.roll(row, 1)] + 2 * p[row] + p[np.roll(row, -1)]) / 4
        rows.append(row)
    return p, np.array(w), out, uv, np.array(u), rows


def sleeveless(body, folder, tile, slot, share, most):
    """A knitted garment without its sleeves, with a knitted band round each armhole."""
    p, w, faces, wrap, corners = body.fit(folder)
    p, w, faces, corners, wrap, rows = sever(p, w, faces, corners, wrap, share, most)
    q, v, f, uv, _ = cut(p, w, faces, corners, wrap, lambda p, w: True)
    ob = thing(folder.split("/")[-1], q, f, around(q))
    parts = [dress(ob, v, slot, "cloth", SHEET.wrap(tile, uv))]
    for row in rows:
        if len(row) < 12:
            continue
        ring = p[row]
        gaps = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[ring, ring[:1]], axis=0), axis=1))]
        even_ = np.stack([np.interp(np.linspace(0, gaps[-1], 29)[:-1], gaps, np.r_[ring[:, k], ring[:1, k]]) for k in range(3)], -1)
        hold = lambda at, ring=ring, own=w[row]: own[np.linalg.norm(at[:, None] - ring[None], axis=2).argmin(1)]
        parts.append(simple("armhole", kit.tube([tuple(q) for q in even_], 0.0075, kit.plain("any", "#ffffff"), closed=True), hold, slot=slot))
    print("SEVERED", folder, [len(r) for r in rows], flush=True)
    return parts


def piece(name, parts, levels=(2600, 800, 240), edge=None, back=False):
    """Records a piece of one or more dressed objects. edge(cloth, points) is 1 on the edge of the cloth and 0 at RIM metres from it."""
    PIECES[name] = (parts, levels, edge, back)


def flat(ob, code):
    """Every corner looks at one dab of plain colour."""
    return np.tile([(SWATCHES.index(code) + 0.5) / len(SWATCHES), 0.5], (len(ob.data.loops), 1))


# ---------------------------------------------------------------- skin and faces

def skins(who):
    """Pictures of the skin of one sex, evened out so that every face, arm and leg takes the same tone."""
    file = lambda n: next(p for p in (HUMAN / "skins" / n).glob("*.png"))
    body = read(file(BASE[who]))
    rgb = linear(body[..., :3])
    mean = crop(rgb, (0.3, 0.8, 0.45, 0.86)).mean((0, 1))
    rgb = even_skin(rgb, mean)
    full = np.concatenate([rgb, np.ones_like(rgb[..., :1])], -1)
    SHEET.add(f"{who}-body", shrink(crop(full, (0, 0.2, 0.8, 1)), 4), box=(0, 0.2, 0.8, 1))
    SHEET.add(f"{who}-ends", shrink(crop(full, (0, 0, 0.8, 0.2)), 2), box=(0, 0, 0.8, 0.2))
    SHEET.add(f"{who}-skull", shrink(crop(full, (0.62, 0.16, 1, 0.86)), 2), box=(0.62, 0.16, 1, 0.86))
    h, w = rgb.shape[:2]
    x0, y0, x1, y1 = FACE
    gy, gx = np.mgrid[int(round(y0 * h)):int(round(y1 * h)), int(round(x0 * w)):int(round(x1 * w))]
    rim = np.minimum.reduce([gx / w - x0, gy / h - y0, y1 - gy / h]) / 0.035
    share = smooth(0, 1, rim)[..., None]
    for name in [n for n in SKINS if n[0] == who]:
        own = linear(read(file(SKINS[name]))[..., :3])
        own = even_skin(own, crop(own, (0.86, 0.36, 0.9, 0.42)).mean((0, 1)) * 0.5 + crop(own, (0.86, 0.58, 0.9, 0.64)).mean((0, 1)) * 0.5)
        near = crop(rgb, FACE)
        own = own ** 1.12
        mixed = crop(own, FACE) * share + near * (1 - share)
        SHEET.add(name, np.concatenate([mixed, np.ones_like(mixed[..., :1])], -1), box=FACE)


def under(p, who):
    """How deep skin lies below its place where clothes always cover it, so that it never shows through them."""
    x, y, z = p.T
    r = np.hypot(x, y + 0.02)
    front = smooth(0.045, 0.075, abs(x)) + smooth(1.345, 1.32, z) + (y > 0)
    if who == "f":
        return 0.008 * smooth(0.1, 0.125, r) * smooth(1.41, 1.385, z) * np.clip(front, 0, 1)
    return 0.016 * smooth(0.068, 0.095, r) * smooth(1.475, 1.44, z) * np.clip(front, 0, 1)


def skin_piece(name, body, who, keep, levels, face=None):
    _, wrap, faces, corners, groups = bodies.base()
    pull = body.reduce(body.pull)
    own = [i for i, g in enumerate(groups) if g == "body"]
    p, w, f, uv, _ = cut(body.points, pull, [faces[i] for i in own], [corners[i] for i in own], wrap, keep)
    ob = thing(name, p, f)
    if face:
        facing = np.array([v.normal for v in ob.data.vertices])
        ob.data.vertices.foreach_set("co", (p - facing * under(p, who)[:, None]).astype(np.float32).ravel())
        ob.data.update()
    at = 0
    out = np.empty_like(uv)
    for q in f:
        part = uv[at:at + len(q)]
        x0, y0, x1, y1 = FACE
        if face and part[:, 0].min() >= x0 and part[:, 1].min() >= y0 and part[:, 1].max() <= y1:
            tile = face
        elif part[:, 0].min() > 0.63 and part[:, 1].min() > 0.165 and part[:, 1].max() < 0.86:
            tile = f"{who}-skull"
        elif part[:, 1].max() <= 0.2:
            tile = f"{who}-ends"
        else:
            tile = f"{who}-body"
        out[at:at + len(q)] = SHEET.wrap(tile, part)
        at += len(q)
    return dress(ob, w, "skin", "skin", out)


def worn(body, folder, tile, slot, kind, keep=lambda p, w: True, loose=None):
    """A piece of a MakeHuman garment. loose picks from its separate parts by size, largest first."""
    p, w, faces, wrap, corners = body.fit(folder)
    if loose is not None:
        up = list(range(len(p)))

        def top(a):
            while up[a] != a:
                up[a] = up[up[a]]
                a = up[a]
            return a
        for f in faces:
            for v in f[1:]:
                up[top(v)] = top(f[0])
        sets = {}
        for i, f in enumerate(faces):
            sets.setdefault(top(f[0]), []).append(i)
        chosen = sorted(i for k, (_, s) in enumerate(sorted(sets.items(), key=lambda t: -len(t[1]))) if k in loose for i in s)
        faces, corners = [faces[i] for i in chosen], [corners[i] for i in chosen]
    p, w, f, uv, _ = cut(p, w, faces, corners, wrap, keep)
    ob = thing(folder.split("/")[-1], p, f, around(p))
    return dress(ob, w, slot, kind, SHEET.wrap(tile, uv))


def garment(tile, folder, by, dyed=True, box=(0, 0, 1, 1), color="diffuse", normal="normal", shade="_ao", alpha=False, sample=None, plain=1.0):
    """Brings the picture of a MakeHuman garment onto the sheet."""
    files = list((HUMAN / folder).glob("*.png"))
    pick = lambda word: next((f for f in files if word and word in f.name), None)
    c = crop(read(pick(color)), box)
    rgb, a = linear(c[..., :3]), c[..., 3:]
    if alpha:
        rgb = np.where(a > 0.3, rgb, rgb[a[..., 0] > 0.5].mean(0))
    folds = np.ones((*rgb.shape[:2], 3), np.float32) * np.float32([0.5, 0.5, 1])
    size = rgb.shape[0]
    if pick(normal):
        n = crop(read(pick(normal)), box)[..., :3]
        n = shrink(n, n.shape[0] // size) if n.shape[0] > size else n
        folds[..., :2] = n[..., :2]
    if shade and pick(shade):
        folds[..., 2] = crop(read(pick(shade)), box)[..., 0]
    if dyed:
        mask = a[..., 0] > 0.5 if alpha else None
        if sample is not None:
            mask = np.zeros(rgb.shape[:2], bool)
            h, w = mask.shape
            mask[(np.clip(sample[:, 1], 0, 0.999) * h).astype(int), (np.clip(sample[:, 0], 0, 0.999) * w).astype(int)] = True
        # plain below 1 takes out a printed pattern, so that the game can print its own.
        rgb = MEAN + (grey(rgb, mask) - MEAN) * plain
    else:
        rgb = rgb * MEAN
    SHEET.add(tile, shrink(np.concatenate([rgb, a if alpha else np.ones_like(a)], -1), by), shrink(folds, by), box)


def spots(body, folder):
    """Where a garment looks on its picture: used to find the box and the average colour."""
    p, w, faces, wrap, corners = body.fit(folder)
    return wrap[[c for f in corners for c in f]]


# ---------------------------------------------------------------- draped cloth

def fallen(gender, name):
    """Cloth from drapes.py. The fall takes long, so the result is kept."""
    file = HUMAN / "cloth" / f"{gender}-{name}.npz"
    if not file.exists():
        file.parent.mkdir(exist_ok=True)
        kit.reset()
        ob = (drapes.MAN if gender == "m" else drapes.WOMAN)[name](bodies.body("male" if gender == "m" else "female"))
        me = ob.data
        at = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get("co", at)
        uv = np.empty(len(me.loops) * 2, np.float32)
        me.uv_layers["cloth"].data.foreach_get("uv", uv)
        faces = [list(p.vertices) for p in me.polygons]
        np.savez_compressed(file, points=at.reshape(-1, 3), uv=uv.reshape(-1, 2), corners=np.concatenate(faces), sizes=[len(f) for f in faces])
    d = np.load(file)
    ends = np.cumsum(d["sizes"])
    return d["points"], [list(map(int, d["corners"][e - s:e])) for e, s in zip(ends, d["sizes"])], d["uv"]


def near_skin(body, points, limbs=True, least=0.0):
    """The weights of the nearest skin for every point."""
    from mathutils.kdtree import KDTree
    pull = body.reduce(body.pull[:13380])
    arm = pull[:, 3:7].sum(1)
    use = [i for i in range(13380) if (limbs or arm[i] < 0.5) and arm[i] >= least]
    tree = KDTree(len(use))
    for i in use:
        tree.insert(body.points[i], i)
    tree.balance()
    out = np.empty((len(points), 11))
    for k, p in enumerate(points):
        near = tree.find_n(p, 6)
        share = np.array([1 / (d + 0.004) ** 2 for _, _, d in near])
        out[k] = (pull[[i for _, i, _ in near]] * share[:, None]).sum(0) / share.sum()
    return out


def legs(points, pull, top=0.87):
    """Cloth below the hips follows both legs and folds at the knees."""
    x, z = points[:, 0], points[:, 2]
    right, low = np.clip(0.5 - x / 0.15, 0, 1), np.clip((0.5 - z) / 0.12, 0, 1)
    skirt = np.zeros_like(pull)
    skirt[:, 7], skirt[:, 8], skirt[:, 9], skirt[:, 10] = (1 - right) * (1 - low), (1 - right) * low, right * (1 - low), right * low
    hips = np.zeros_like(pull)
    hips[:, 0] = 1
    t = smooth(top, top - 0.12, z)[:, None]
    held = smooth(top + 0.13, top + 0.03, z)[:, None]
    return (pull * (1 - held) + hips * held) * (1 - t) + skirt * t


def sleeved(body, points, me):
    """Weights of a shirt that hangs over the hips: its sleeves, found by walking up from the cuffs, follow the arms alone."""
    near, cuffs = [[] for _ in points], []
    bm = bmesh.new()
    bm.from_mesh(me)
    for e in bm.edges:
        a, b = (v.index for v in e.verts)
        near[a].append((b, e.calc_length()))
        near[b].append((a, e.calc_length()))
    for rim in drapes.loops(bm):
        mid = sum((v.co for v in rim), Vector()) / len(rim)
        if abs(mid.x) > 0.12 and mid.z > 0.8:
            cuffs += [(0.0, v.index) for v in rim]
    bm.free()
    far = np.full(len(points), 9.0)
    heapq.heapify(cuffs)
    while cuffs:
        d, i = heapq.heappop(cuffs)
        if d < far[i]:
            far[i] = d
            for j, long in near[i]:
                if d + long < 0.5 and points[j, 2] < 1.29:
                    heapq.heappush(cuffs, (d + long, j))
    arm = far < 9
    out = legs(points, near_skin(body, points, False))
    high = points[:, 2] > 1.2
    out[high] = near_skin(body, points[high])
    held = near_skin(body, points[arm], True, 0.5)
    out[arm] = held
    return out


def only(points, *bones):
    """Weights between bones by height: pairs of bone and the height from which it holds alone."""
    z = points[:, 2]
    out = np.zeros((len(points), 11))
    heights = [h for _, h in bones]
    for k, (b, h) in enumerate(bones):
        out[:, BONES.index(b)] += np.interp(z, heights[::-1], np.eye(len(bones))[k][::-1])
    return out


def bake(low, high, px, samples=32):
    """Catches the folds of the fine cloth in a picture for the coarse one. Returns facing and shade."""
    scene = bpy.context.scene
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion, scene.render.bake.max_ray_distance = 0.02, 0.05
    scene.render.bake.margin = 8
    m = bpy.data.materials.new("bake")
    m.use_nodes = True
    node = m.node_tree.nodes.new("ShaderNodeTexImage")
    m.node_tree.nodes.active = node
    old = low.data.materials[0]
    low.data.materials[0] = m
    if not high.data.materials:
        high.data.materials.append(bpy.data.materials.new("fine"))
    bpy.ops.object.select_all(action="DESELECT")
    high.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    low.data.uv_layers.active = low.data.uv_layers["wrap"]
    low.data.uv_layers["wrap"].active_render = True
    out = {}
    for kind, count in (("NORMAL", 4), ("AO", samples)):
        image = bpy.data.images.new(kind, px, px, float_buffer=True)
        image.colorspace_settings.name = "Non-Color"
        node.image = image
        scene.cycles.samples = count
        bpy.ops.object.bake(type=kind, margin=8, use_selected_to_active=True, cage_extrusion=0.02, max_ray_distance=0.05)
        a = np.empty(px * px * 4, np.float32)
        image.pixels.foreach_get(a)
        out[kind] = a.reshape(px, px, 4)[..., :3]
    low.data.materials[0] = old
    # Where nothing was hit the picture stays plain.
    lost = out["NORMAL"].sum(-1) < 0.05
    out["NORMAL"][lost] = [0.5, 0.5, 1]
    out["AO"][lost] = 1
    return np.concatenate([out["NORMAL"][..., :2], out["AO"][..., :1]], -1)


def draped(gender, name, slot, weights, near=2200, px=512):
    """Thins the fallen cloth, wraps it and bakes its folds. This is kept as well."""
    body = bodies.body("male" if gender == "m" else "female")
    kept = HUMAN / "cloth" / f"{gender}-{name}-{near}-{px}"
    if kept.with_suffix(".blend").exists():
        with bpy.data.libraries.load(str(kept.with_suffix(".blend"))) as (_, into):
            into.meshes = ["low"]
        low = bpy.data.objects.new(name, into.meshes[0])
        bpy.context.collection.objects.link(low)
        return hung(body, gender, name, low, slot, weights, np.load(kept.with_suffix(".npy")), px)
    p, f, uv = fallen(gender, name)
    high = thing(f"{name}-fine", p, f)
    high.data.uv_layers.new(name="cloth").data.foreach_set("uv", uv.ravel())
    low = high.copy()
    low.data = high.data.copy()
    bpy.context.collection.objects.link(low)
    low.data = thinned(low, near / max(1, sum(len(q) - 2 for q in f)))
    low.data.materials.append(material(slot, "cloth"))
    me = low.data
    me.uv_layers.new(name="wrap", do_init=False)
    me.uv_layers.active = me.uv_layers["wrap"]
    bpy.ops.object.select_all(action="DESELECT")
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.012, area_weight=0.3)
    bpy.ops.object.mode_set(mode="OBJECT")
    folds = bake(low, high, px)
    bpy.data.objects.remove(high)
    me.name = "low"
    np.save(kept.with_suffix(".npy"), folds.astype(np.float16))
    bpy.data.libraries.write(str(kept.with_suffix(".blend")), {me})
    return hung(body, gender, name, low, slot, weights, folds, px)


def hung(body, gender, name, low, slot, weights, folds, px):
    """Puts the picture of draped cloth on the sheet and ties the cloth to the bones."""
    me = low.data
    me.name = name
    grain = np.random.default_rng(len(name)).normal(0, 0.02, (px, px, 1))
    light = MEAN * 1.12 * (0.72 + 0.28 * folds[..., 2:]) * (1 + grain)
    tile = f"{gender}-{name}"
    SHEET.add(tile, np.concatenate([np.repeat(light, 3, -1), np.ones((px, px, 1))], -1), folds)
    at = np.array([v.co for v in me.vertices])
    dress(low, weights(body, at, me), slot, "cloth")
    low["tile"] = tile
    return low


def thinned(ob, share):
    m = ob.modifiers.new("thin", "DECIMATE")
    m.ratio = min(1.0, share)
    deps = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(deps), preserve_all_data_layers=True, depsgraph=deps)
    ob.modifiers.clear()
    return me


# ---------------------------------------------------------------- small things

def simple(name, ob, weights, code="#ffffff", slot="own", kind="cloth", weave=around):
    """A modelled thing in one plain colour, or dyed in the colour of a slot."""
    deps = bpy.context.evaluated_depsgraph_get()
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(deps), depsgraph=deps)
    me.transform(ob.matrix_world)
    new = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(new)
    bpy.data.objects.remove(ob)
    at = np.array([v.co for v in me.vertices])
    for l in list(me.uv_layers):
        me.uv_layers.remove(l)
    own = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", own)
    me.uv_layers.new(name="cloth").data.foreach_set("uv", weave(at).astype(np.float32)[own].ravel())
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    dress(new, weights(at), slot, kind, SHEET.wrap("dabs", flat(new, code)))
    return new


def skull(body, grow, keep, rounds=14):
    """A smooth cover over the head, as knitted caps are: the hull of the skull, drawn close."""
    p = body.points[:13380]
    head = p[body.share(body.pull[:13380], "head") > 0.6]
    head = head[keep(head)]
    bm = bmesh.new()
    for v in head:
        bm.verts.new(v)
    bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    me = bpy.data.meshes.new("hull")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("hull", me)
    bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new("even", "REMESH")
    m.mode, m.voxel_size = "VOXEL", 0.006
    s = ob.modifiers.new("soft", "SMOOTH")
    s.iterations, s.factor = rounds * 3, 0.5
    d = ob.modifiers.new("grow", "DISPLACE")
    d.strength, d.mid_level = grow, 0
    deps = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(deps), depsgraph=deps)
    bpy.data.objects.remove(ob)
    out = bpy.data.objects.new("cap", me)
    bpy.context.collection.objects.link(out)
    return out


def even(bm, rounds=16):
    """Takes the steps out of a cut edge."""
    for rim in drapes.loops(bm):
        for _ in range(rounds):
            at = [v.co.copy() for v in rim]
            for i, v in enumerate(rim):
                v.co = at[i] * 0.4 + (at[i - 1] + at[(i + 1) % len(at)]) * 0.3


def trim(ob, lose, thick=0.0):
    """Cuts away the faces whose middle lose() refuses and gives the rest some thickness."""
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if lose(f.calc_center_median())], context="FACES")
    even(bm)
    bm.to_mesh(ob.data)
    bm.free()
    if thick:
        m = ob.modifiers.new("thick", "SOLIDIFY")
        m.thickness, m.offset = thick, -1
    return ob


def head_only(at):
    return only(at, ("head", 9.0))


def chest_only(at):
    return only(at, ("chest", 9.0))


def join(parts):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    return parts[0]


def headwear(who, body):
    white = kit.plain("any", "#ffffff")
    crown = body.points[:13380, 2].max()
    line = lambda p, front, back: front + (back - front) * float(smooth(-0.12, 0.05, p.y))
    brow = crown - 0.075
    cap = trim(skull(body, 0.013, lambda p: p[:, 2] > crown - 0.16), lambda p: p.z < line(p, brow, crown - 0.13), 0.006)
    piece(f"{who}.cap", [simple("cap", cap, head_only, slot="accent")], (900, 400, 120))
    small = trim(skull(body, 0.008, lambda p: p[:, 2] > crown - 0.12), lambda p: p.z < line(p, crown - 0.045, crown - 0.07), 0.004)
    piece(f"{who}.skullcap", [simple("skullcap", small, head_only, "#f2eee4")], (600, 260, 90))
    if who == "f":
        return
    face = lambda p: p.y < -0.045 and (p.x / 0.056) ** 2 + ((p.z - (crown - 0.122)) / 0.07) ** 2 < 1
    monkey = skull(body, 0.011, lambda p: p[:, 2] > crown - 0.235, 10)
    neck = kit.lathe([(0.066, 1.4), (0.079, 1.43), (0.076, 1.47), (0.07, 1.52), (0.06, 1.55)], white, (0, -0.022, 0), steps=40)
    piece("m.monkey", [simple("monkey", trim(monkey, face, 0.006), head_only, slot="accent"), simple("monkeyneck", neck, lambda at: only(at, ("head", 1.5), ("chest", 1.42)), slot="accent"),
                       simple("bobble", kit.lathe([(0, 0.018), (0.013, 0.013), (0.018, 0), (0.013, -0.013), (0, -0.018)], white, (0, -0.01, crown + 0.026), steps=16), head_only, slot="accent")], (1500, 600, 180))
    mid = float(body.points[:13380][body.points[:13380, 2] > crown - 0.09, 1].mean())
    top = [(0.0, 0.052), (0.07, 0.056), (0.122, 0.05), (0.131, 0.042), (0.118, 0.028), (0.096, 0.004), (0.094, -0.03)]
    hat = kit.lathe(top, white, (0, mid, crown - 0.028), (-7, 0, 0), 48)
    hat.scale = (0.84, 1.02, 1)
    band = kit.lathe([(0.0965, 0.006), (0.0975, -0.008), (0.0975, -0.03), (0.095, -0.032)], white, (0, mid, crown - 0.028), (-7, 0, 0), 48)
    band.scale = (0.84, 1.02, 1)
    peak = kit.slab([(-0.07, 0.0), (-0.062, -0.034), (-0.035, -0.058), (0, -0.066), (0.035, -0.058), (0.062, -0.034), (0.07, 0.0), (0.035, -0.022), (0, -0.028), (-0.035, -0.022)], [], 0.005, white, (0, mid - 0.066, crown - 0.052), (0, 0, 0))
    lie(peak, (0, mid - 0.068, crown - 0.052), 24)
    badge = kit.lathe([(0, 0.006), (0.01, 0.005), (0.014, 0)], white, (0, mid - 0.107, crown + 0.0), (84, 0, 0), 18)
    piece("m.police", [simple("hat", hat, head_only, "#8a7350"), simple("band", band, head_only, "#2a241d"), simple("peak", peak, head_only, "#1a1a1c", kind="smooth"), simple("badge", badge, head_only, "#d8b04a", kind="smooth")], (1100, 420, 120))
    shell = trim(skull(body, 0.036, lambda p: p[:, 2] > crown - 0.2, 24), lambda p: p.z < line(p, crown - 0.075, crown - 0.17) or p.y < -0.06 and p.z < crown - 0.07, 0.012)
    rim = trim(skull(body, 0.041, lambda p: p[:, 2] > crown - 0.2, 24), lambda p: p.y > -0.05 or p.z > crown - 0.058 or p.z < crown - 0.078, 0.006)
    piece("m.helmet", [simple("shell", shell, head_only, slot="accent", kind="smooth"), simple("rim", rim, head_only, "#26282c", kind="smooth")], (1100, 420, 130))
    wound = trim(skull(body, 0.014, lambda p: p[:, 2] > crown - 0.13, 24), lambda p: p.z < line(p, crown - 0.078, crown - 0.1))
    wraps = lambda p: (p[2] - crown + 0.09) / 0.1 * 3.4 + 0.75 * math.sin(math.atan2(p[0], mid - p[1]) + 0.5) + 0.3 * math.sin(2 * math.atan2(p[0], mid - p[1]))
    bm = bmesh.new()
    bm.from_mesh(wound.data)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True)
    bm.normal_update()
    for v, out in [(v, v.normal.copy()) for v in bm.verts]:
        turn, high = wraps(v.co) % 1, (v.co.z - crown + 0.09) / 0.1
        a = math.atan2(v.co.x, mid - v.co.y)
        crease = noise.noise(Vector((a * 1.6, wraps(v.co) * 5, 3))) * 0.003 + noise.noise(Vector((a * 4, wraps(v.co) * 11, 8))) * 0.0012
        v.co += out * (0.004 + 0.016 * math.sin(math.pi * min(1, max(0, high * 0.8 + 0.12))) + 0.0075 * min(1, turn / 0.12) * (1 - turn) ** 0.45 + crease)
    bm.to_mesh(wound.data)
    bm.free()
    woven = lambda at: np.stack([np.arctan2(at[:, 0], mid - at[:, 1]) * 0.1, np.array([wraps(p) for p in at]) * 0.05], -1)
    tail = kit.tube([(0.03, mid + 0.085, crown - 0.06), (0.036, mid + 0.108, crown - 0.1), (0.04, mid + 0.104, crown - 0.17), (0.041, mid + 0.108, crown - 0.22)], 0.02, white, flat=(0.026, 0.003))
    piece("m.turban", [simple("wound", wound, head_only, "#e8dcc4", weave=woven), simple("tail", tail, head_only, "#e8dcc4")], (3000, 900, 200))


def lie(ob, at, tilt):
    ob.location, ob.rotation_euler = at, (math.radians(tilt), 0, 0)


def trinkets(who, body):
    """Glasses, tie, stethoscope, garland, bangles, watch and sandals."""
    white = kit.plain("any", "#ffffff")
    p = body.points
    eyes = body.fit("eyes/low-poly")[0]
    left = eyes[eyes[:, 0] > 0].mean(0)
    front = eyes[:, 1].min() - 0.017
    parts = []
    for s in (-1, 1):
        ring = [(s * left[0] + math.sin(a) * 0.0225, front + abs(math.sin(a)) * 0.002, left[2] - 0.002 + math.cos(a) * 0.0165) for a in np.arange(20) / 20 * math.tau]
        parts.append(kit.tube(ring, 0.0014, white, closed=True))
        parts.append(kit.tube([(s * (left[0] + 0.022), front + 0.002, left[2] + 0.002), (s * 0.0665, front + 0.02, left[2] + 0.003), (s * 0.0705, front + 0.085, left[2])], 0.0013, white))
    parts.append(kit.tube([(-left[0] + 0.0225, front, left[2] + 0.001), (0, front - 0.004, left[2] + 0.004), (left[0] - 0.0225, front, left[2] + 0.001)], 0.0013, white))
    piece(f"{who}.glasses", [simple("rim", q, head_only, "#1a1a1c", kind="smooth") for q in parts], (900, 260, 0))
    chest = lambda x, z: float(p[:13380][(abs(p[:13380, 0] - x) < 0.02) & (abs(p[:13380, 2] - z) < 0.02), 1].min())
    if who == "m":
        path = [(x, chest(x, z) - 0.02, z) for x, z in ((-0.06, 1.4), (-0.075, 1.32), (-0.04, 1.22), (0, 1.19), (0.04, 1.22), (0.075, 1.32), (0.06, 1.4))]
        back = [(-0.06, 0.03, 1.43), (0, 0.06, 1.445), (0.06, 0.03, 1.43)]
        piece("m.stethoscope", [simple("tube", kit.tube([*path, back[2], back[1], back[0]], 0.0045, white, closed=True), chest_only, "#1a1a1c", kind="smooth"),
                                simple("stem", kit.tube([(0.0, chest(0, 1.19) - 0.022, 1.19), (0.02, chest(0, 1.15) - 0.026, 1.14), (0.05, chest(0.05, 1.1) - 0.024, 1.09)], 0.004, white), chest_only, "#1a1a1c", kind="smooth"),
                                simple("disc", kit.lathe([(0, 0.006), (0.018, 0.005), (0.02, -0.003), (0, -0.004)], white, (0.05, chest(0.05, 1.08) - 0.026, 1.075), (90, 0, 0), 24), chest_only, "#c9cdd2", kind="smooth")], (900, 260, 0))
        rows = [(z, np.interp(z, [1.075, 1.12, 1.378, 1.408], [0.001, 0.026, 0.011, 0.017])) for z in np.linspace(1.408, 1.075, 22)]
        tie = thing("tie", [(x * w, chest(0, z) - 0.026 - 0.004 * (1 - abs(x)), z) for z, w in rows for x in (-1, 0, 1)], drapes.grid(22, 3, False))
        piece("m.tie", [simple("tie", tie, chest_only, slot="accent", kind="smooth")], (200, 80, 20), back=True)
    else:
        own = p[:13380]
        ears = own[(own[:, 2] < left[2] - 0.028) & (own[:, 2] > left[2] - 0.05) & (own[:, 1] > front + 0.07) & (own[:, 1] < front + 0.12)]
        lobe = ears[ears[:, 0].argmax()]
        brow = own[(abs(own[:, 0]) < 0.006) & (abs(own[:, 2] - left[2] - 0.027) < 0.008)]
        dot = kit.lathe([(0, 0.0016), (0.004, 0.0012), (0.005, 0)], white, (0, brow[:, 1].min() - 0.0016, left[2] + 0.027), (80, 0, 0), 24)
        drops = [simple("drop", kit.lathe([(0, 0.006), (0.0045, 0.003), (0.003, -0.002), (0.008, -0.011), (0.007, -0.014), (0, -0.014)], white, (s * (lobe[0] + 0.001), lobe[1], lobe[2] - 0.003), steps=24), head_only, "#d8b04a", kind="smooth") for s in (-1, 1)]
        piece("f.jewels", [simple("bindi", dot, head_only, "#b3202a"), *drops], (400, 120, 0))
    beads = []
    count = 46
    petals = [(0, 0.012), (0.007, 0.0115), (0.0095, 0.008), (0.0125, 0.0072), (0.0115, 0.0032), (0.0142, 0), (0.0114, -0.0036), (0.0112, -0.008), (0, -0.011)]
    for i in range(count):
        a = i / count * math.tau
        x, dip = math.sin(a) * 0.085, max(0.0, math.cos(a))
        z = 1.425 - 0.2 * dip ** 0.8
        y = chest(x, max(z, 1.2)) - 0.026 if dip > 0.12 else 0.035 - 0.05 * dip
        beads.append(kit.lathe(petals, white, (x, y, z), (i * 40, i * 70, 0), 11))
    piece(f"{who}.mala", [simple("bead", b, chest_only, "#f3a51c" if i % 3 else "#f5cf3a") for i, b in enumerate(beads)], (6500, 1000, 200))
    pull = body.reduce(body.pull)
    for side, bone in ((1, "foreL"), (-1, "foreR")):
        fore = (pull[:13380, BONES.index(bone)] > 0.6)
        ring = p[:13380][fore & (abs(p[:13380, 2] - 0.872) < 0.012)]
        mid, r = ring.mean(0), np.ptp(ring[:, :2], axis=0).max() / 2 + 0.002
        hold = lambda at, b=bone: only(at, (b, 9.0))
        if who == "f":
            piece(f"f.bangles{'LR'[side < 0]}", [simple("bangle", kit.lathe([(r + 0.001, 0.0025), (r + 0.004, 0), (r + 0.001, -0.0025)], white, (mid[0], mid[1], 0.862 + k * 0.0085), steps=26), hold, ("#d3322c", "#d8b04a", "#b3202a")[k % 3], kind="smooth") for k in range(5)], (700, 200, 0))
        elif side == 1:
            strap = kit.lathe([(r, 0.009), (r + 0.003, 0.008), (r + 0.003, -0.008), (r, -0.009)], white, (mid[0], mid[1], 0.866), steps=26)
            dial = kit.lathe([(0, 0.006), (0.014, 0.005), (0.016, 0)], white, (mid[0] + r + 0.002, mid[1], 0.866), (0, 90, 0), 20)
            piece("m.watch", [simple("strap", strap, hold, "#2a241d", kind="smooth"), simple("dial", dial, hold, "#c9cdd2", kind="smooth")], (300, 120, 0))
    soles = []
    for side, bone in ((1, "shinL"), (-1, "shinR")):
        foot = p[:13380][(pull[:13380, BONES.index(bone)] > 0.5) & (p[:13380, 2] < 0.05)]
        mid = foot.mean(0)
        a = np.arange(28) / 28 * math.tau
        reach = [((foot[:, :2] - mid[:2]) @ [math.sin(t), math.cos(t)]).max() for t in a]
        r = np.min([[reach[(i + k) % 28] / math.cos(k / 28 * math.tau) for i in range(28)] for k in range(-6, 7)], 0) + 0.006
        rim = [(mid[0] + math.sin(t) * q, mid[1] + math.cos(t) * q) for t, q in zip(a, r)]
        sole = thing("sole", [(x, y, 0.0) for x, y in rim] + [(x, y, 0.014) for x, y in rim], [list(range(28))[::1], list(range(28, 56))[::-1], *[(i, i + 28, (i + 1) % 28 + 28, (i + 1) % 28) for i in range(28)]])
        toe = float(foot[:, 1].min())
        over = lambda x, y: float(foot[(abs(foot[:, 0] - x) < 0.02) & (abs(foot[:, 1] - y) < 0.022), 2].max()) if len(foot[(abs(foot[:, 0] - x) < 0.02) & (abs(foot[:, 1] - y) < 0.022)]) else 0.03
        hold = lambda at, b=bone: only(at, (b, 9.0))
        knot = (mid[0] - side * 0.014, toe + 0.05)
        soles.append(simple("sole", sole, hold, "#5a4636", kind="smooth"))
        for s in (-1, 1):
            end = (mid[0] + s * 0.043, toe + 0.125)
            half = ((knot[0] + end[0]) / 2, (knot[1] + end[1]) / 2)
            soles.append(simple("strap", kit.tube([(knot[0], knot[1], 0.014), (knot[0], knot[1] + 0.008, over(*knot) + 0.006), (half[0], half[1], over(*half) + 0.008), (end[0], end[1], 0.012)], 0.0055, white, flat=(0.007, 0.0028)), hold, "#3b2a1e", kind="smooth"))
    piece(f"{who}.sandals", soles, (900, 260, 80))


# ---------------------------------------------------------------- all together

def hair_piece(name, body, folder, tile, levels=(2400, 900, 260), keep=None, low=1.46, move=(0, 0, 0)):
    p, w, faces, wrap, corners = body.fit(folder)
    if keep:
        chosen = [i for i, f in enumerate(faces) if keep(p[f].mean(0))]
        faces, corners = [faces[i] for i in chosen], [corners[i] for i in chosen]
    p = p + move
    # Hair stands on the head; what hangs below the nape lies on the back.
    pull = only(p, ("head", low + 0.04), ("chest", low - 0.05))
    ob = dress(thing(name, p, faces, around(p)), pull, "hair", "hair", SHEET.wrap(tile, wrap[[c for f in corners for c in f]]))
    piece(name, [ob], levels, back=True)


def bun(body):
    """Long hair twisted into a rope and coiled at the back of the head."""
    head = body.points[:13380]
    crown = head[:, 2].max()
    back = head[abs(head[:, 2] - crown + 0.125) < 0.01, 1].max()
    turns, steps, sides = 2.6, 120, 18
    points, weave, faces = [], [], []
    along, before = 0.0, None
    for i in range(steps + 1):
        t = i / steps
        a, wide = t * turns * math.tau - 1.2, 0.034 * (1 - t) ** 0.8 + 0.002
        thick = 0.0135 * float(smooth(0, 0.05, t) * 0.6 + 0.4) * (1 - 0.25 * t)
        out = np.array([math.cos(a) * 1.12, 0, math.sin(a)])
        mid = out * wide + [0, 0.004 + 0.02 * t ** 0.7, 0]
        along += 0 if before is None else float(np.linalg.norm(mid - before))
        before = mid
        for k in range(sides + 1):
            b = k / sides * math.tau
            r = thick * (1 + 0.07 * math.cos(3 * (b - along * 34)) + 0.05 * noise.noise(Vector((b * 2, along * 30, 4))))
            points.append(mid + out / np.linalg.norm(out) * math.cos(b) * r + np.array([0, 1, 0]) * math.sin(b) * r)
            weave.append((b * thick - along * 0.35, along))
        if i:
            low, high = (i - 1) * (sides + 1), i * (sides + 1)
            faces += [[low + k, low + k + 1, high + k + 1, high + k] for k in range(sides)]
    tilt = math.radians(-14)
    spun = np.array(points) @ np.array([[1, 0, 0], [0, math.cos(tilt), math.sin(tilt)], [0, -math.sin(tilt), math.cos(tilt)]])
    coil = thing("coil", spun + [0, back - 0.004, crown - 0.13], faces)
    piece("f.bun", [simple("coil", coil, head_only, slot="hair", kind="hair", weave=lambda at: np.array(weave))], (2000, 700, 200), back=True)


def spread(corners):
    """Points all over a face, not only its corners."""
    a, b, c, d = corners[[0, 1, 2, -1]]
    return [(a * (1 - s) + b * s) * (1 - t) + (d * (1 - s) + c * s) * t for s in (0, 0.33, 0.67, 1) for t in (0, 0.33, 0.67, 1)]


def shell(name, body, share, thick, levels, weave=around, cuts=1):
    """Short hair that grows on the skin. share(point) is 1 in the middle of it and falls to 0 at its edge, where the shader lets skin show between the hairs."""
    _, _, faces, _, groups = bodies.base()
    p, pull = body.points, body.reduce(body.pull)
    keep = [f for f, g in zip(faces, groups) if g == "body" and pull[f, 2].mean() > 0.4 and p[f, 2].min() > 1.4 and max(share(q) for q in spread(p[f])) > 0.02]
    ob = thing(name, p, keep)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=cuts, use_grid_fill=True)
    bm.normal_update()
    at = [share(v.co) for v in bm.verts]
    for v, out, k in [(v, v.normal.copy(), k) for v, k in zip(bm.verts, at)]:
        v.co += out * (0.0005 + thick(v.co) * k ** 0.7)
    bm.to_mesh(ob.data)
    bm.free()
    me = ob.data
    q = np.array([v.co for v in me.vertices])
    loop = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get("vertex_index", loop)
    me.uv_layers.new(name="cloth").data.foreach_set("uv", weave(q).astype(np.float32)[loop].ravel())
    me.uv_layers.new(name="fade").data.foreach_set("uv", np.repeat(np.array(at, np.float32)[loop], 2))
    me.uv_layers.new(name="wrap")
    dress(ob, head_only(q), "hair", "hair", SHEET.wrap("dabs", flat(ob, "#ffffff")))
    piece(name, [ob], levels)


def grown(name, body):
    """Beard, moustache and the hair of the head up to its natural edge."""
    p = body.points
    eyes = body.fit("eyes/low-poly")[0]
    eye, front = eyes[:, 2].mean(), p[:13380][abs(p[:13380, 0]) < 0.01][:, 1].min()
    mouth = eye - 0.067
    lips = lambda q: math.hypot(q[0] / 0.029, (q[2] - mouth) / 0.011)

    def full(q):
        cheek = eye - 0.045 - 0.02 * smooth(0.06, 0.03, abs(q[0])) if abs(q[0]) > 0.028 else eye - 0.053
        up = smooth(cheek + 0.006, cheek - 0.024, q[2])
        side = smooth(front + 0.126, front + 0.104, q[1])
        below = smooth(eye - 0.15, eye - 0.118, q[2])
        return 0.88 * float(min(up, side, below, smooth(1.0, 1.5, lips(q))))

    def upper(q):
        x = abs(q[0])
        middle, half = eye - 0.0545 - 0.2 * x - 2.2 * x * x, 0.0095 * (1 - (x / 0.043) ** 2)
        return 0.86 * float(smooth(1.0, 0.35, abs(q[2] - middle) / max(half, 0.0005)) * smooth(0.041, 0.028, x) * (0.72 + 0.28 * smooth(0.0, 0.004, x)))

    woman = name[0] == "f"
    brow = 0.052 if woman else 0.058
    edge = lambda y: np.interp(y - front - 0.14, [-0.125, -0.1, -0.085, -0.066, -0.056, -0.048, -0.038, -0.033, -0.002, 0.004, 0.014, 0.04, 0.07],
                               [brow, brow - 0.002, brow - 0.012, 0.032, 0.008, -0.012, -0.012, 0.017, 0.017, -0.02, -0.05, -0.074, -0.074])
    scalp = lambda q: float(smooth(0.0, 0.016, q[2] - eye - edge(q[1])))
    if woman:
        apart = lambda q: 0.3 + 0.7 * float(smooth(0.0, 0.016, abs(q[0]))) if q[1] < 0.02 else 1.0
        combed = lambda q: np.stack([q[:, 1] * 0.9 - 0.75 * np.arctan2(abs(q[:, 0]), np.maximum(q[:, 2] - eye, 0.001)) * 0.075, np.where(q[:, 1] < 0.02, abs(q[:, 0]), 1.0)], -1)
        shell(f"{name}.scalp", body, scalp, lambda q: 0.0105 * apart(q), (2600, 700, 160), combed)
    else:
        shell(f"{name}.scalp", body, scalp, lambda q: 0.002, (1400, 420, 110))
        shell(f"{name}.beard", body, lambda q: max(full(q), upper(q)), lambda q: 0.0034, (1700, 460, 90))
        shell(f"{name}.moustache", body, upper, lambda q: 0.0026, (900, 200, 0), cuts=3)


def build(px):
    man, woman = bodies.body("male"), bodies.body("female")
    dabs = np.ones((8, len(SWATCHES) * 8, 4), np.float32)
    for i, c in enumerate(SWATCHES):
        dabs[:, i * 8:i * 8 + 8, :3] = np.array(kit.rgb(c)[:3]) * MEAN
    SHEET.add("dabs", dabs)
    eye = read(HUMAN / "eyes" / "materials" / "brown_eye.png")
    rgb = linear(eye[..., :3])
    SHEET.add("eye", shrink(np.concatenate([(rgb * 0.55 + rgb.mean(-1, keepdims=True) * 0.45) * MEAN * 0.8, np.ones_like(rgb[..., :1])], -1), max(1, eye.shape[0] // 256)))
    for who in "mf":
        skins(who)
    lash = read(next((HUMAN / "eyelashes" / "eyelashes01").glob("*.png")))
    SHEET.add("lash", shrink(np.concatenate([np.zeros_like(lash[..., :3]) + 0.004, lash[..., 3:]], -1), max(1, lash.shape[0] // 256)))
    for n in sorted(set(BROWS.values())):
        b = read(next((HUMAN / "eyebrows" / f"eyebrow{n}").glob("*.png")))
        b = shrink(b, max(1, b.shape[0] // 256))
        SHEET.add(f"brow{n}", np.concatenate([np.full_like(b[..., :3], MEAN * 0.8), b[..., 3:]], -1))
    uv = {k: spots(b, f) for k, b, f in (("shirt3", man, "clothes/male_casualsuit03"), ("shirt1", man, "clothes/male_casualsuit01"), ("jacket", man, "clothes/male_casualsuit05"), ("suit", man, "clothes/male_elegantsuit01"), ("knit", man, "clothes/toigo_fisherman_sweater"))}
    box = lambda q: (max(0, math.floor(q[:, 0].min() * 64) / 64), max(0, math.floor(q[:, 1].min() * 64) / 64), min(1, math.ceil(q[:, 0].max() * 64) / 64), min(1, math.ceil(q[:, 1].max() * 64) / 64))
    parts = lambda folder, i: worn_uv(man, folder, i)
    shirt3, jeans3 = parts("clothes/male_casualsuit03", [0]), parts("clothes/male_casualsuit03", [1])
    coat5 = parts("clothes/male_casualsuit05", [0, 2, 3])
    blazer, slacks = parts("clothes/male_elegantsuit01", [0]), parts("clothes/male_elegantsuit01", [1])
    inside = lambda q, b: (q - b[:2]) / [b[2] - b[0], b[3] - b[1]]
    for tile, folder, by, q in (("shirt3", "clothes/male_casualsuit03", 2, shirt3), ("jeans3", "clothes/male_casualsuit03", 2, jeans3), ("jacket", "clothes/male_casualsuit05", 2, coat5), ("work", "clothes/male_casualsuit01", 2, uv["shirt1"])):
        b = box(q)
        garment(tile, folder, by, box=b, sample=inside(q, b), plain=0.12 if tile == "shirt3" else 1.0)
    garment("blazer", "clothes/male_elegantsuit01", 2, dyed=False, box=box(blazer))
    garment("slacks", "clothes/male_elegantsuit01", 4, box=box(slacks), sample=inside(slacks, box(slacks)))
    garment("knit", "clothes/toigo_fisherman_sweater", 2, box=box(uv["knit"]), color="shirt-knit.", normal="NORM", sample=inside(uv["knit"], box(uv["knit"])))
    for n in ("shoes01", "shoes02", "shoes04"):
        garment(n, f"clothes/{n}", 2, dyed=False)
    for tile, folder, color in (("short01", "hair/short01", "diffuse"), ("short02", "hair/short02", "diffuse"), ("short04", "hair/short04", "diffuse"), ("short03", "hair/short03", "diffuse"), ("braid", "hair/braid01", "diffuse")):
        garment(tile, folder, 4, color=color, normal=None, shade=None, alpha=True)

    cloth = {}
    skirt = lambda b, p, _: legs(p, only(p, ("chest", 1.04), ("hips", 0.94)))
    trouser = lambda b, p, _: near_skin(b, p, False)
    over = lambda b, p, _: legs(p, only(p, ("chest", 1.0), ("hips", 0.86)), 0.8)
    veil = lambda b, p, _: only(p, ("head", 1.5), ("chest", 1.36))
    for key, slot, weights, near, size in (("m-kurta", "top", sleeved, 3000, 1024), ("m-pyjama", "low", trouser, 1500, 512), ("m-lungi", "low", skirt, 2400, 768), ("m-dhoti", "low", skirt, 2400, 768), ("m-shawl", "accent", over, 2600, 768), ("m-muffler", "accent", lambda b, p, _: only(p, ("chest", 9.0)), 1300, 384), ("m-gamcha", "own", lambda b, p, _: only(p, ("chest", 9.0)), 1500, 512), ("m-apron", "own", lambda b, p, _: legs(p, only(p, ("chest", 1.04), ("hips", 0.94))), 900, 384),
                                           ("f-saree_skirt", "low", skirt, 3800, 1024), ("f-pallu", "low", over, 3600, 768), ("f-kameez", "top", sleeved, 3000, 1024), ("f-salwar", "low", trouser, 1700, 512), ("f-dupatta", "accent", over, 3400, 640), ("f-shawl", "accent", over, 2600, 768), ("f-veil", "low", veil, 2200, 640)):
        gender, name = key.split("-")
        cloth[key] = draped(gender, name, slot, weights, near, max(128, int(size * px)))
        print("DRAPED", key, len(cloth[key].data.polygons), flush=True)
    SHEET.lay()
    for o in cloth.values():
        q = np.empty(len(o.data.loops) * 2, np.float32)
        layer = o.data.uv_layers["wrap"].data
        layer.foreach_get("uv", q)
        layer.foreach_set("uv", SHEET.wrap(o["tile"], q.reshape(-1, 2)).astype(np.float32).ravel())

    def drape(key, new, levels, keep=None, edge=None):
        o = cloth[key]
        if keep:
            o = o.copy()
            o.data = o.data.copy()
            bpy.context.collection.objects.link(o)
            trim(o, lambda q: not keep(q))
        piece(new, [o], levels, edge, True)

    for who, body in (("m", man), ("f", woman)):
        arm = lambda w: w[3:7].sum()
        fore = lambda w: w[4] + w[6]
        leg = lambda w: w[7:].sum()
        skin_piece_ = lambda n, keep, levels: piece(f"{who}.{n}", [skin_piece(n, body, who, keep, levels)], levels)
        skin_piece_("hands", lambda p, w: arm(w) > 0.5 and p[2] < 0.9, (1500, 420, 90))
        skin_piece_("fore", lambda p, w: arm(w) > 0.5 and 0.9 <= p[2] < 1.12, (420, 160, 50))
        skin_piece_("arms", lambda p, w: arm(w) > 0.5 and 1.12 <= p[2] < 1.29, (420, 160, 50))
        skin_piece_("belly", lambda p, w: arm(w) <= 0.5 and 0.93 < p[2] <= 1.2, (700, 240, 60))
        skin_piece_("shins", lambda p, w: leg(w) > 0.5 and 0.075 < p[2] < 0.41, (700, 240, 70))
        skin_piece_("feet", lambda p, w: leg(w) > 0.5 and p[2] <= 0.075, (1100, 300, 60))
        for name in [n for n in SKINS if n[0] == who]:
            own = bodies.head(name)
            face = skin_piece(name, own, who, lambda p, w: arm(w) < 0.5 and p[2] > 1.2 and abs(p[0]) < 0.135, None, name)
            parts_ = [face]
            for folder, tile, slot, kind in (("eyes/low-poly", "eye", "own", "smooth"), (f"eyebrows/eyebrow{BROWS[name]}", f"brow{BROWS[name]}", "hair", "hair")):
                p, _, f, wr, c = own.fit(folder)
                parts_.append(dress(thing(tile, p, f, around(p)), head_only(p), slot, kind, SHEET.wrap(tile, wr[[k for q in c for k in q]])))
            piece(name, parts_, (5200, 1500, 420))
            p, _, f, wr, c = own.fit("eyelashes/eyelashes01")
            piece(f"{name}.lashes", [dress(thing("lash", p, f, around(p)), head_only(p), "own", "hair", SHEET.wrap("lash", wr[[k for q in c for k in q]]))], (500, 0, 0), back=True)
            grown(name, own)
        headwear(who, body)
        trinkets(who, body)
        torso = lambda p, w: arm(w) < 0.5
        both = who + "."
        piece(both + "shirt", [worn(body, "clothes/male_casualsuit03", "shirt3", "top", "cloth", torso, [0])], (1300, 420, 120), back=True)
        piece(both + "sleeves", [worn(body, "clothes/male_casualsuit03", "shirt3", "top", "cloth", lambda p, w: arm(w) >= 0.25, [0])], (1100, 320, 90), back=True)
        piece(both + "collar", [worn(body, "clothes/male_casualsuit03", "shirt3", "top", "cloth", lambda p, w: torso(p, w) and p[2] > 1.392 and math.hypot(p[0], p[1] + 0.012) < 0.079, [0])], (420, 160, 40), back=True)
        piece(both + "sweater", [worn(body, "clothes/toigo_fisherman_sweater", "knit", "accent", "cloth")], (2600, 800, 220), back=True)
        piece(both + "vest", sleeveless(body, "clothes/toigo_fisherman_sweater", "knit", "accent", arm, 0.42), (1900, 560, 150), back=True)
        piece(both + "jacket", [worn(body, "clothes/male_casualsuit05", "jacket", "accent", "cloth", loose=[0])], (2600, 820, 220), back=True)
        piece(both + "front", [worn(body, "clothes/male_casualsuit05", "jacket", "top", "cloth", loose=[2, 3])], (700, 240, 60), back=True)
        piece(both + "jeans", [worn(body, "clothes/male_casualsuit03", "jeans3", "low", "cloth", loose=[1])], (1500, 460, 130))
        piece(both + "ends", [worn(body, "clothes/male_casualsuit03", "jeans3", "low", "cloth", lambda p, w: p[2] < 0.66, [1])], (900, 280, 90))
        piece(both + "shoes", [worn(body, "clothes/shoes04", "shoes04", "own", "smooth")], (1500, 360, 80))
        piece(both + "boots", [worn(body, "clothes/shoes01", "shoes01", "own", "smooth")], (1500, 360, 80))
        piece(both + "trainers", [worn(body, "clothes/shoes02", "shoes02", "own", "smooth")], (1500, 360, 80))
    piece("m.work", [worn(man, "clothes/male_casualsuit01", "work", "top", "cloth", lambda p, w: p[2] > 0.985 or w[3:7].sum() > 0.5)], (3000, 900, 240), back=True)
    piece("m.workjeans", [worn(man, "clothes/male_casualsuit01", "work", "low", "cloth", lambda p, w: p[2] <= 0.985 and w[3:7].sum() <= 0.5)], (2600, 700, 170))
    piece("m.blazer", [worn(man, "clothes/male_elegantsuit01", "blazer", "own", "cloth", loose=[0])], (3200, 900, 240), back=True)
    piece("m.slacks", [worn(man, "clothes/male_elegantsuit01", "slacks", "low", "cloth", loose=[1])], (1500, 460, 130))
    blouse, bm = drapes.cage(woman, lambda p, w: 1.09 < p[2] < 1.4 + 0.03 * float(smooth(0.06, 0.1, abs(p[0]))) and w[3:7].sum() < 0.5 and not (p[1] < 0 and abs(p[0]) < 0.055 and p[2] > 1.33) or w[3:7].sum() >= 0.5 and p[2] > 1.2, lambda p: 0.007)
    even(bm)
    drapes.finish(blouse, bm, 2)
    piece("f.blouse", [simple("blouse", blouse, lambda q: near_skin(woman, q), slot="top")], (2200, 600, 140), back=True)
    hem = lambda length: lambda c, p: 1 - (length - c[:, 1]) / RIM
    low = lambda z: lambda c, p: 1 - (p[:, 2] - z) / RIM
    drape("m-kurta", "m.kurta", (3000, 900, 260))
    drape("m-kurta", "m.tails", (1300, 420, 120), lambda q: q.z < 0.97 and abs(q.x) < 0.3)
    drape("m-pyjama", "m.pyjama", (1500, 460, 140))
    drape("m-pyjama", "m.cuffs", (900, 280, 90), lambda q: q.z < 0.62)
    drape("m-lungi", "m.lungi", (2400, 800, 220), edge=hem(0.865))
    drape("m-dhoti", "m.dhoti", (2400, 800, 220), edge=hem(0.685))
    for g in "mf":
        drape(f"{g}-shawl", f"{g}.shawl", (2600, 850, 240), edge=lambda c, p: 1 - np.minimum(0.9 - c[:, 1], np.minimum(c[:, 0], 2.1 - c[:, 0])) / RIM)
    drape("m-muffler", "m.muffler", (1300, 420, 120))
    drape("m-gamcha", "m.gamcha", (1500, 480, 130), edge=lambda c, p: 1 - (0.55 - abs(c[:, 0])) * 0.16 / RIM)
    drape("m-apron", "m.apron", (900, 300, 80))
    strap = [(0.105, -0.165, 1.3), (0.1, -0.13, 1.37), (0.09, -0.04, 1.452), (0.065, 0.05, 1.466), (0, 0.085, 1.47)]
    PIECES["m.apron"][0].append(simple("strap", kit.tube([*strap, *[(-x, y, z) for x, y, z in strap[-2::-1]]], 0.01, kit.plain("any", "#ffffff"), flat=(0.012, 0.0015)), chest_only, "#ffffff"))
    drape("f-saree_skirt", "f.saree", (3800, 1000, 280), edge=hem(0.955))
    drape("f-pallu", "f.pallu", (3600, 1000, 240), edge=lambda c, p: 1 - np.minimum((0.55 - abs(c[:, 0])) * 0.8, c[:, 1].max() - c[:, 1]) / RIM)
    drape("f-kameez", "f.kameez", (3000, 900, 260), edge=low(0.44))
    drape("f-kameez", "f.tails", (1300, 420, 120), lambda q: q.z < 0.97 and abs(q.x) < 0.3, low(0.44))
    drape("f-salwar", "f.salwar", (1700, 520, 150))
    drape("f-salwar", "f.cuffs", (1000, 320, 90), lambda q: q.z < 0.62)
    drape("f-dupatta", "f.dupatta", (3400, 1000, 240), edge=lambda c, p: 1 - np.minimum((0.55 - abs(c[:, 0])) * 0.4, np.minimum(c[:, 1], c[:, 1].max() - c[:, 1])) / RIM)
    drape("f-veil", "f.veil", (2200, 720, 200), edge=lambda c, p: 1 - np.minimum(c[:, 1], 0.55 - abs(c[:, 0])) / RIM)
    for n, folder in (("short01", "short01"), ("short02", "short02"), ("short04", "short04"), ("side", "short03")):
        hair_piece(f"m.{n}", man, f"hair/{folder}", folder)
    crown = {b: b.points[:13380, 2].max() for b in (man, woman)}
    hair_piece("m.fringe", man, "hair/short04", "short04", (900, 300, 90), lambda q: q[2] < crown[man] - 0.078)
    plait = "hair/braid01"
    bun(woman)
    hair_piece("f.plait", woman, plait, "braid", (2400, 900, 240), lambda q: q[1] > 0.05 and q[2] < 1.55)
    hair_piece("f.braid", woman, plait, "braid", (3400, 1200, 300))


def worn_uv(body, folder, loose):
    """The corners on the picture of some of the separate parts of a garment."""
    p, w, faces, wrap, corners = body.fit(folder)
    up = list(range(len(p)))

    def top(a):
        while up[a] != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    for f in faces:
        for v in f[1:]:
            up[top(v)] = top(f[0])
    sets = {}
    for i, f in enumerate(faces):
        sets.setdefault(top(f[0]), []).append(i)
    order = sorted(sets.values(), key=lambda s: -len(s))
    return wrap[[c for k in loose for i in order[k] for c in corners[i]]]


def numbers(parts, share, edge):
    """All corners of a piece as rows of numbers, equal ones once."""
    rows, tris, base = [], [], 0
    for ob in parts:
        me = ob.data
        if share < 1:
            me = thinned(ob, share)
        me.calc_loop_triangles()
        n = len(me.loops)
        if not n:
            continue
        own = np.empty(n, np.int32)
        me.loops.foreach_get("vertex_index", own)
        at, facing = np.empty(len(me.vertices) * 3, np.float32), np.empty(n * 3, np.float32)
        me.vertices.foreach_get("co", at)
        me.corner_normals.foreach_get("vector", facing)
        at = at.reshape(-1, 3)
        two = {}
        for k in ("wrap", "cloth"):
            two[k] = np.zeros(n * 2, np.float32)
            if k in me.uv_layers:
                me.uv_layers[k].data.foreach_get("uv", two[k])
            two[k] = two[k].reshape(-1, 2)
        pull = np.zeros((len(me.vertices), 11), np.float32)
        for v in me.vertices:
            for g in v.groups:
                pull[v.index, BONES.index(ob.vertex_groups[g.group].name)] = g.weight
        best = np.argsort(-pull, 1)[:, :4]
        hold = np.take_along_axis(pull, best, 1)
        hold /= np.maximum(hold.sum(1, keepdims=True), 1e-6)
        best[hold < 0.004] = 0
        slot, kind = ob.data.materials[0].name.split(".")[0].split("|")
        facts = np.zeros((n, 4), np.float32)
        facts[:, 0], facts[:, 1] = SLOTS.index(slot), KINDS.index(kind)
        if edge:
            facts[:, 2] = np.clip(edge(two["cloth"], at[own]), 0, 1) * 255
        if kind == "hair":
            fade = np.ones(n * 2, np.float32)
            if "fade" in me.uv_layers:
                me.uv_layers["fade"].data.foreach_get("uv", fade)
            facts[:, 2] = np.clip(fade[::2], 0, 1) * 255
        turn = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], -1)
        rows.append(np.concatenate([turn(at)[own].round(4), turn(facing.reshape(-1, 3)).round(2), two["wrap"].round(5), two["cloth"].round(3), facts.round(), best[own], hold[own].round(2)], 1))
        tri = np.empty(len(me.loop_triangles) * 3, np.int32)
        me.loop_triangles.foreach_get("loops", tri)
        tris.append(tri + base)
        base += n
    rows, tri = np.concatenate(rows), np.concatenate(tris)
    kept, index = np.unique(rows, axis=0, return_inverse=True)
    return {"position": kept[:, :3], "normal": kept[:, 3:6], "uv": kept[:, 6:8], "cloth": kept[:, 8:10], "facts": kept[:, 10:14], "bone": kept[:, 14:18], "pull": kept[:, 18:22], "index": index.ravel()[tri]}


def make(out, px=1.0):
    kit.LEAN = True
    ready = [(g, n) for g, w in (("m", drapes.MAN), ("f", drapes.WOMAN)) for n in w]
    for g, n in ready:
        fallen(g, n)
    kit.reset()
    bpy.context.scene.cycles.use_denoising = False
    build(px)
    SHEET.write(out)
    models = {}
    for name, (parts, levels, edge, back) in PIECES.items():
        count = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts)
        for k, most in enumerate(levels):
            if most:
                models[f"{name}.{k}"] = numbers(parts, min(1.0, most / max(count, 1)), edge)
        print("PIECE", name, count, [len(models[f"{name}.{k}"]["index"]) // 3 for k, m in enumerate(levels) if m])
    pack.write(out, "people", models)
    kit.LEAN = False

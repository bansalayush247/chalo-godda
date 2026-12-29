"""Human bodies for the game, shaped from the public domain (CC0) MakeHuman base body and posed on the skeleton of src/models.ts.

Points are in metres, z is up and people look to -y, as everywhere in these scripts.
"""
import json
from functools import cache
from pathlib import Path

import numpy as np

HUMAN = Path(__file__).resolve().parent / "photos" / "human"
# The bones of src/models.ts, in its order: hips, chest, head, arms (left upper, left lower, right upper, right lower), legs (the same).
BONES = "hips chest head armL foreL armR foreR legL shinL legR shinR".split()
SHOULDER, ELBOW, HIP, KNEE, NECK, HEIGHT = 1.33, 1.09, 0.86, 0.46, 1.525, 1.67
ARM_AT = 0.175
FACES = {
    "m1": ("male", 0.12, (0.62, 0.16, 0.22), {"nose-hump-incr": 0.3, "nose-scale-vert-incr": 0.2, "head-oval": 0.4}),
    "m2": ("male", 0.42, (0.6, 0.2, 0.2), {"head-round": 0.55, "head-fat-incr": 0.35, "nose-volume-incr": 0.35, "chin-width-incr": 0.2}),
    "m3": ("male", 0.3, (0.45, 0.2, 0.35), {"head-rectangular": 0.5, "nose-width2-incr": 0.35, "mouth-lowerlip-volume-incr": 0.3, "chin-prominent-incr": 0.25, "head-fat-decr": 0.35}),
    "m4": ("male", 0.55, (0.75, 0.05, 0.2), {"head-triangular": 0.3, "nose-hump-incr": 0.55, "nose-scale-depth-incr": 0.3, "chin-cleft-incr": 0.3, "head-fat-decr": 0.25}),
    "m5": ("male", 0.92, (0.62, 0.14, 0.24), {"head-oval": 0.3, "nose-scale-vert-incr": 0.35, "nose-point-down": 0.3, "head-fat-decr": 0.5}),
    "m6": ("male", 0.05, (0.4, 0.35, 0.25), {"head-invertedtriangular": 0.4, "nose-width1-incr": 0.2, "head-fat-decr": 0.1}),
    "f1": ("female", 0.1, (0.62, 0.18, 0.2), {"head-oval": 0.5, "nose-scale-vert-incr": 0.12}),
    "f2": ("female", 0.36, (0.58, 0.2, 0.22), {"head-round": 0.55, "head-fat-incr": 0.4, "nose-volume-incr": 0.2}),
    "f3": ("female", 0.2, (0.42, 0.24, 0.34), {"head-diamond": 0.4, "nose-width2-incr": 0.3, "mouth-lowerlip-volume-incr": 0.3}),
    "f4": ("female", 0.55, (0.68, 0.1, 0.22), {"head-rectangular": 0.3, "nose-hump-incr": 0.3, "chin-prominent-incr": 0.15}),
    "f5": ("female", 0.93, (0.62, 0.16, 0.22), {"head-oval": 0.3, "nose-point-down": 0.25, "head-fat-decr": 0.35}),
}


@cache
def base():
    """The points, faces, groups and wrapped corners of the base body, still in the space of MakeHuman."""
    points, wrap, faces, corners, groups, group = [], [], [], [], [], ""
    for line in (HUMAN / "3dobjs" / "base.obj").read_text().splitlines():
        kind, _, rest = line.partition(" ")
        if kind == "v":
            points.append([float(v) for v in rest.split()])
        elif kind == "vt":
            wrap.append([float(v) for v in rest.split()[:2]])
        elif kind == "g":
            group = rest.strip()
        elif kind == "f":
            pairs = [p.split("/") for p in rest.split()]
            faces.append([int(p[0]) - 1 for p in pairs])
            corners.append([int(p[1]) - 1 for p in pairs])
            groups.append(group)
    return np.array(points), np.array(wrap), faces, corners, np.array(groups)


@cache
def target(name):
    move = np.zeros((len(base()[0]), 3))
    for line in (HUMAN / "targets" / f"{name}.target").read_text().splitlines():
        if line.strip() and not line.startswith("#"):
            i, *d = line.split()
            move[int(i)] += [float(v) for v in d]
    return move


def ages(old):
    return (("young", 1 - old), ("old", old))


def shape(gender, old, races, details=(), muscle=0.0, weight=0.0):
    """A body before posing. races: shares of European, East Asian and African features, as Indian faces lie between them."""
    p = base()[0].copy()
    for age, share in ages(old):
        for race, part in zip(("caucasian", "asian", "african"), races):
            p += target(f"macrodetails/{race}-{gender}-{age}") * share * part
        for m, k in (("averagemuscle", 1 - abs(muscle)), ("maxmuscle" if muscle > 0 else "minmuscle", abs(muscle))):
            for w, q in (("averageweight", 1 - abs(weight)), ("maxweight" if weight > 0 else "minweight", abs(weight))):
                if share * k * q:
                    p += target(f"macrodetails/universal-{gender}-{age}-{m}-{w}") * share * k * q
    for name, k in dict(details).items():
        p += target(f"{name.split('-')[0]}/{name}") * k
    return p


@cache
def rig():
    d = json.loads((HUMAN / "rigs" / "default.mhskel").read_text())
    pull = json.loads((HUMAN / "rigs" / "default_weights.mhw").read_text())["weights"]
    names = list(d["bones"])
    w = np.zeros((len(base()[0]), len(names)))
    for i, n in enumerate(names):
        for v, k in pull.get(n, ()):
            w[v, i] = k
    # Points without a weight, such as the frames that carry clothes, follow the nearest skin.
    lost = np.flatnonzero(w.sum(1) < 1e-6)
    if len(lost):
        held = np.flatnonzero(w.sum(1) >= 1e-6)
        at = base()[0]
        for v in lost:
            w[v] = w[held[np.argmin(((at[held] - at[v]) ** 2).sum(1))]]
    return names, {n: b["parent"] for n, b in d["bones"].items()}, {n: (d["joints"][b["head"]], d["joints"][b["tail"]]) for n, b in d["bones"].items()}, w / w.sum(1, keepdims=True)


def turn(axis, angle):
    x, y, z = axis / np.linalg.norm(axis)
    c, s = np.cos(angle), np.sin(angle)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + s * k + (1 - c) * k @ k


def between(a, b):
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
    axis = np.cross(a, b)
    return turn(axis, np.arctan2(np.linalg.norm(axis), a @ b)) if np.linalg.norm(axis) > 1e-8 else np.eye(3)


class Body:
    """A posed body. fit() dresses it with a MakeHuman garment and hang() poses any points that belong to skin points."""

    def __init__(self, gender, plain):
        self.gender, self.plain = gender, plain
        names, parents, joints, self.pull = rig()
        self.names = names
        at = lambda n, end=0: plain[joints[n][end]].mean(0)
        moves = {}

        def world(n):
            if n is None:
                return np.eye(4)
            if n not in moves:
                up = world(parents[n])
                own = np.eye(4)
                r = self.bend(n, at, up[:3, :3])
                h = at(n)
                own[:3, :3], own[:3, 3] = r, h - r @ h
                moves[n] = up @ own
            return moves[n]

        self.moves = np.array([world(n) for n in names])
        self.joint = lambda n, end=0: (world(n) @ [*at(n, end), 1])[:3]
        low = min(self.hang(plain[:13380], self.pull[:13380])[:, 1])
        top = max(self.hang(plain[:13380], self.pull[:13380])[:, 1])
        self.floor, self.size = low, HEIGHT / (top - low)
        j = {k: self.settle(self.joint(*v)[None])[0] for k, v in {"ankle": ("foot.L",), "knee": ("lowerleg01.L",), "hip": ("upperleg01.L",), "arm": ("upperarm01.L",), "elbow": ("lowerarm01.L",), "neck": ("head",)}.items()}
        self.marks = j
        self.points = self.pose(plain, self.pull)

    @staticmethod
    def bend(n, at, up):
        """Brings the arms down to the sides, straightens them and lets the fingers curl as they do at rest."""
        side = 1 if n.endswith(".L") else -1
        down = up.T @ np.array([side * 0.035, -1, 0.0])
        if n.startswith("shoulder01"):
            now = at(f"upperarm01{n[-2:]}", 1) - at(f"upperarm01{n[-2:]}")
            whole = between(now, down)
            angle = np.arccos(np.clip((np.trace(whole) - 1) / 2, -1, 1))
            axis = np.array([whole[2, 1] - whole[1, 2], whole[0, 2] - whole[2, 0], whole[1, 0] - whole[0, 1]])
            return turn(axis, angle * 0.22)
        if n.startswith("upperarm01"):
            return between(at(f"upperarm02{n[-2:]}", 1) - at(n), down)
        if n.startswith("lowerarm01"):
            return between(at(f"lowerarm02{n[-2:]}", 1) - at(n), up.T @ np.array([side * 0.02, -1, 0.05]))
        if n.startswith("upperleg01"):
            return between(at(f"lowerleg01{n[-2:]}") - at(n), up.T @ np.array([side * 0.01, -1, 0.0]))
        if n.startswith("wrist"):
            return between(at("finger3-1" + n[-2:]) - at(n), up.T @ np.array([side * -0.04, -1, 0.1]))
        if n.startswith("finger") and not n.startswith("finger1"):
            along = at(n, 1) - at(n)
            across = at("finger2-1" + n[-2:]) - at("finger5-1" + n[-2:])
            curl = turn(across, {"1": 0.3, "2": 0.6, "3": 0.42}[n[8]] * side)
            # Hands at rest keep their fingers together.
            straight = at("finger3-1" + n[-2:], 1) - at("finger3-1" + n[-2:])
            return curl @ between(along, along / np.linalg.norm(along) * 0.3 + straight / np.linalg.norm(straight)) if n[8] == "1" else curl
        if n.startswith("finger1-1"):
            along, straight = at(n, 1) - at(n), at("finger3-1" + n[-2:]) - at("wrist" + n[-2:])
            return between(along, along / np.linalg.norm(along) + 0.7 * straight / np.linalg.norm(straight))
        return np.eye(3)

    def hang(self, points, pull):
        m = np.tensordot(pull, self.moves, 1)
        return np.einsum("nij,nj->ni", m[:, :3, :3], points) + m[:, :3, 3]

    def settle(self, p):
        """From the space of MakeHuman to metres, z up, facing -y, feet on the ground."""
        q = (p - [0, self.floor, 0]) * self.size
        return np.stack([q[:, 0], -q[:, 2], q[:, 1]], -1)

    def pose(self, points, pull):
        """Poses points and moves every joint to where the bones of the game are."""
        p, j = self.settle(self.hang(points, pull)), self.marks
        arm = np.clip(self.share(pull, "armL") + self.share(pull, "foreL") + self.share(pull, "armR") + self.share(pull, "foreR"), 0, 1)[:, None]
        trunk = p.copy()
        trunk[:, 2] = np.interp(p[:, 2], [0, j["ankle"][2], j["knee"][2], j["hip"][2], j["arm"][2], j["neck"][2], 2], [0, j["ankle"][2], KNEE, HIP, SHOULDER, NECK, NECK + 2 - j["neck"][2]])
        side = np.sign(p[:, 0])
        limb = p.copy()
        limb[:, 0] += side * (ARM_AT - j["arm"][0])
        limb[:, 1] -= np.interp(p[:, 2], [j["elbow"][2], j["arm"][2]], [j["elbow"][1], j["arm"][1]])
        limb[:, 2] = np.interp(p[:, 2], [0, j["elbow"][2], j["arm"][2], 2], [ELBOW - j["elbow"][2], ELBOW, SHOULDER, SHOULDER + 2 - j["arm"][2]])
        trunk[:, 1] -= np.interp(p[:, 2], [0, j["hip"][2], j["neck"][2]], [j["ankle"][1] * 0.6, j["hip"][1], j["neck"][1] * 0.55 + j["hip"][1] * 0.45])
        return trunk * (1 - arm) + limb * arm

    def share(self, pull, bone):
        return self.reduce(pull)[:, BONES.index(bone)]

    def reduce(self, pull):
        """The weights of the many bones of MakeHuman, gathered on the eleven of the game."""
        return pull @ gather()

    def fit(self, folder):
        """The points and weights of a garment, hair or a pair of shoes on this body, with its faces and wrapped corners."""
        file = next((HUMAN / folder).glob("*.mhclo"))
        rows, scale, reading, obj = [], {}, False, None
        for line in file.read_text(errors="replace").splitlines():
            w = line.split()
            if not w or w[0].startswith("#"):
                continue
            if w[0] in ("x_scale", "y_scale", "z_scale"):
                a, b, far = int(w[1]), int(w[2]), float(w[3])
                axis = "xyz".index(w[0][0])
                scale[axis] = abs(self.plain[a][axis] - self.plain[b][axis]) / far
            elif w[0] == "obj_file":
                obj = w[1]
            elif w[0] == "verts":
                reading = True
            elif w[0] == "delete_verts":
                reading = False
            elif reading:
                if len(w) == 1 and w[0].isdigit():
                    rows.append(([int(w[0])] * 3, [1, 0, 0], [0, 0, 0]))
                elif len(w) >= 9:
                    rows.append(([int(v) for v in w[:3]], [float(v) for v in w[3:6]], [float(v) for v in w[6:9]]))
        on, share, off = (np.array(v) for v in zip(*rows))
        points = (self.plain[on] * share[..., None]).sum(1) + off * [scale.get(i, 1) for i in range(3)]
        pull = (self.pull[on] * np.clip(share, 0, None)[..., None]).sum(1)
        pull /= pull.sum(1, keepdims=True)
        _, wrap, faces, corners, _ = load(HUMAN / folder / obj)
        return self.pose(points, pull), self.reduce(pull), faces, wrap, corners


@cache
def gather():
    """Which of the eleven bones takes over each bone of MakeHuman."""
    names, parents, _, _ = rig()
    starts = {"upperarm01.L": "armL", "lowerarm01.L": "foreL", "upperarm01.R": "armR", "lowerarm01.R": "foreR", "upperleg01.L": "legL", "lowerleg01.L": "shinL", "upperleg01.R": "legR", "lowerleg01.R": "shinR", "head": "head", "spine03": "chest", "root": "hips"}

    def home(n):
        return starts.get(n) or (home(parents[n]) if parents[n] else "hips")

    out = np.zeros((len(names), len(BONES)))
    for i, n in enumerate(names):
        out[i, BONES.index(home(n))] = 1
    for n, k in (("neck01", 0.2), ("neck02", 0.5), ("neck03", 0.8)):
        out[names.index(n)] = 0
        out[names.index(n), BONES.index("head")], out[names.index(n), BONES.index("chest")] = k, 1 - k
    return out


@cache
def load(file):
    points, wrap, faces, corners = [], [], [], []
    for line in Path(file).read_text(errors="replace").splitlines():
        kind, _, rest = line.partition(" ")
        if kind == "v":
            points.append([float(v) for v in rest.split()[:3]])
        elif kind == "vt":
            wrap.append([float(v) for v in rest.split()[:2]])
        elif kind == "f":
            pairs = [p.split("/") for p in rest.split()]
            faces.append([int(p[0]) - 1 for p in pairs])
            corners.append([int(p[1]) - 1 for p in pairs])
    return np.array(points), np.array(wrap), faces, corners, None


@cache
def body(gender):
    return Body(gender, shape(gender, 0.22, (0.58, 0.2, 0.22), muscle=-0.12 if gender == "male" else -0.05, weight=-0.12 if gender == "male" else 0.12))


@cache
def head(name):
    """A body with a face of its own. Skull, neck and trunk stay as they are, so that hair and collars fit every face."""
    gender, old, races, details = FACES[name]
    plain = body(gender)
    own = shape(gender, old, races, details)
    names, _, joints, _ = rig()
    jaw, crown = plain.plain[joints["head"][0]].mean(0), plain.plain[joints["head"][1]].mean(0)
    front = plain.plain[:, 2]
    middle = jaw[2]
    move = own - plain.plain
    skull = np.flatnonzero((plain.plain[:13380, 1] > jaw[1]) & (front[:13380] < middle))
    move = move - move[skull].mean(0)
    share = np.clip((front - middle + 0.1) / 0.55, 0, 1) * np.clip((plain.plain[:, 1] - jaw[1] + 0.75) / 0.5, 0, 1) * np.clip((crown[1] - 0.25 - plain.plain[:, 1]) / 0.5, 0, 1)
    share *= plain.pull[:, [i for i, n in enumerate(names) if gather()[i, 2] > 0.4]].sum(1) > 0.3
    share = share * share * (3 - 2 * share)
    out = Body.__new__(Body)
    out.__dict__.update(plain.__dict__)
    out.plain = plain.plain + move * share[:, None]
    out.points = out.pose(out.plain, out.pull)
    return out

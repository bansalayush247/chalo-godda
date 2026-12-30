"""What stands on and beside the line at a station: sleepers and stones, masts, shelters, seats, footbridge, signals, windows.

Metres. Things look to -y. Track things have z = 0 at the top of the rails, everything else at the ground or platform it stands on.
Long things are one length that the game repeats; they run along y, as the platforms do.
"""
import math
import random

import kit
from kit import box, lathe, picture, plain, rgb, rod, rubber, slab, steel, tube, worn
from library import Library, photo
from trains import oblong, rounded, sheet, sweep
from vehicles import told

TAU = math.tau


class Mats:
    def __init__(self):
        self.paint = told(worn("painted steel", "#f1f1f0", 1.2, 0.42, chips=0.4, dirt=0.6, dust="#7a6a54", vary=0.2, grain=0.1, streaks=0.35, chip="#6d4630", chip_metal=0.1), "coat")
        self.zinc = worn("galvanised", "#a9aeb0", 1.1, 0.5, 0.3, chips=0.15, dirt=0.45, vary=0.35, grain=0.3, streaks=0.2, chip="#7a5a44", chip_metal=0.1)
        self.bright = steel("stainless", 0.5, "#c9cccd", 0.22, 0.06)
        self.rust = worn("rusty iron", "#5a4031", 0.7, 0.8, 0.2, chips=0.3, dirt=0.8, dust="#6d4a30", vary=0.7, grain=0.5, chip="#7a4a2c", chip_metal=0.1)
        self.cement = photo("cement", "brushed_concrete", 0.9, "#d6d1c6", dirt=0.4, rough=0.9, bump=0.5, light=2.1)
        self.stone = photo("ballast", "gravel_stones", 0.5, "#c4b6a6", dirt=0.25, rough=0.9, bump=0.8, light=3.0)
        self.granite = worn("granite", "#6f6a68", 0.5, 0.3, chips=0.1, dirt=0.35, vary=0.35, grain=0.9, chip="#a39c98", chip_metal=0.0)
        self.china = worn("insulator", "#5d2a1a", 0.3, 0.15, chips=0.0, dirt=0.5, vary=0.2, grain=0.05)
        self.rubber, self.dark = rubber("rubber", 0.6, "#161617", 0.5), plain("dark", "#0a0b0c", 0.8)
        self.black = worn("black paint", "#1a1b1c", 0.7, 0.45, chips=0.3, dirt=0.6)
        self.white, self.red, self.yellow = (worn(n, c, 0.8, 0.42, chips=0.35, dirt=0.55, streaks=0.3) for n, c in (("white paint", "#e9e7df"), ("red paint", "#b3221c"), ("yellow paint", "#e0b01c")))
        self.green, self.blue = worn("green plastic", "#1f6b3c", 0.5, 0.5, chips=0.15, dirt=0.6, chip_metal=0.0), worn("blue plastic", "#23589c", 0.5, 0.5, chips=0.15, dirt=0.6, chip_metal=0.0)
        self.brass = kit.brass(size=0.4)
        self.wood = photo("planks", "weathered_planks", 0.9, "#c79a70", dirt=0.5, rough=0.8, light=1.3)
        self.varnish = kit.wood("varnish", "#7a4322", "#3a1c0c", 0.8)
        self.iron_sheet = photo("corrugated underside", "painted_metal_shutter", 1.5, coat=True, dirt=0.4, rough=0.5, bump=0.1)
        self.glass = plain("window glass", "#46565e", 0.06, 0.6)
        self.lens = told(plain("lamp glass", "#f4f4ee", 0.2), "head")
        self.cloth = [kit.cloth(f"bag {i}", c, 0.6, 60, soil=0.6) for i, c in enumerate(("#7a3a2a", "#2f4a6b", "#b89d6c", "#4f5f3a"))]

        def tiles(n):
            p = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs
            gap = None
            for a in "XYZ":
                f = n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", p[a], 6.6)), 0.5))
                line = n.math("GREATER_THAN", f, 0.47)
                gap = line if gap is None else n.math("MAXIMUM", gap, line)
            return n.mix(gap, rgb("#d9e2e2"), rgb("#8d8a80"))
        self.tiles = worn("wall tiles", tiles, 1.2, 0.18, chips=0.0, dirt=0.5, vary=0.15, grain=0.05, streaks=0.35)

        self.washed = worn("whitewashed kerb", "#cfcabb", 0.6, 0.85, chips=0.7, dirt=0.8, vary=0.6, grain=0.6, streaks=0.4, chip="#8d867a", chip_metal=0.0)
        self.slabs = photo("sandstone slabs", "sandstone_blocks_08", 2.4, "#cf9c82", dirt=0.3, rough=0.85, bump=0.35, light=1.5)
        self.tar = worn("dark galvanised", "#5b6062", 1.5, 0.5, 0.35, chips=0.1, dirt=0.6, vary=0.4, grain=0.3, streaks=0.4)
        self.wood_front = kit.wood("laminate", "#9a6a42", "#6b4427", 0.8)
        self.checker = steel("foot plate", 0.4, "#8f9496", 0.4, 0.35)
        self.jute = photo("jute", "hessian_230", 0.35, "#d9b98a", dirt=0.45, rough=0.9, bump=0.5, light=1.5)

        def dial(n):
            """Sectors in red, yellow and white, as on the wheel of a weighing machine."""
            p = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs
            turn = n.math("ARCTAN2", p["X"], n.math("SUBTRACT", p["Z"], 1.78))
            part = n.math("FRACT", n.math("MULTIPLY", turn, 8 / TAU))
            far = n.math("SQRT", n.math("ADD", n.math("POWER", p["X"], 2), n.math("POWER", n.math("SUBTRACT", p["Z"], 1.78), 2)))
            two = n.mix(n.math("GREATER_THAN", part, 0.5), rgb("#f0e6c8"), rgb("#c22a20"))
            return n.mix(n.math("LESS_THAN", far, 0.12), two, rgb("#e8b51e"))
        self.dial = worn("dial", dial, 0.7, 0.35, chips=0.0, dirt=0.3, vary=0.1, grain=0.05)

        def holes(n):
            """Punched sheet: rows of small round holes."""
            p = n.add("ShaderNodeSeparateXYZ", {"Vector": n.pos}).outputs
            cell = lambda v: n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", v, 38)), 0.5)
            up = n.math("ADD", p["Y"], p["Z"])
            d = n.math("SQRT", n.math("ADD", n.math("POWER", cell(p["X"]), 2), n.math("POWER", cell(up), 2)))
            return n.mix(n.math("LESS_THAN", d, 0.29), rgb("#c2c6c8"), rgb("#1b1c1d"))
        self.punched = worn("punched steel", holes, 0.6, 0.3, 0.6, chips=0.0, dirt=0.4, vary=0.1, grain=0.05)


def angle(m, a, b, size=0.06, mat=None):
    """A square iron from a to b."""
    ob = rod(size * 0.7071, a, b, mat or m.paint, 6)
    return ob


# ---------------------------------------------------------------- track

def sleeper(m):
    """Prestressed concrete, thinner in the middle, with rail pads and spring clips."""
    ring = [(-1.375, -0.4), (-1.375, -0.21), (-1.36, -0.19), (-0.55, -0.19), (-0.3, -0.225), (0.3, -0.225), (0.55, -0.19), (1.36, -0.19), (1.375, -0.21), (1.375, -0.4)]
    slab(ring, [], 0.235, m.cement, (0, 0, 0), (90, 0, 0), 0.012)
    for s in (-1, 1):
        box((0.17, 0.16, 0.012), (s * 0.84, 0, -0.183), m.rubber, 0.002)
        for e in (-1, 1):
            x = s * 0.84 + e * 0.115
            box((0.05, 0.1, 0.045), (x + e * 0.035, 0, -0.17), m.rust, 0.006)
            tube([(x + e * 0.03, -0.085, -0.15), (x + e * 0.03, 0.03, -0.142), (x + e * 0.055, 0.075, -0.135), (x + e * 0.02, 0.095, -0.13), (x - e * 0.03, 0.06, -0.142), (x - e * 0.035, -0.02, -0.15)], 0.0095, m.rust)


def stones(m, seed=3, count=74):
    """Broken stone that lies on the bed over the length of one sleeper space."""
    import bmesh
    import bpy
    r = random.Random(seed)
    bm = bmesh.new()
    for i in range(count):
        x = r.uniform(-2.75, 2.75)
        if abs(abs(x) - 0.84) < 0.1 and r.random() < 0.9:
            continue
        y = r.uniform(0.15, 0.5) if abs(x) < 1.4 else r.uniform(0, 0.65)
        z = -0.21 if abs(x) < 1.75 else -0.21 - (abs(x) - 1.75) * 0.48
        made = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)["verts"]
        size = r.uniform(0.022, 0.046)
        for v in made:
            v.co *= r.uniform(0.7, 1.25)
        bmesh.ops.scale(bm, vec=(size * r.uniform(0.8, 1.5), size, size * r.uniform(0.6, 0.95)), verts=made)
        bmesh.ops.rotate(bm, matrix=__import__("mathutils").Euler([r.random() * 6 for _ in range(3)]).to_matrix(), verts=made)
        bmesh.ops.translate(bm, vec=(x, y - 0.325, z), verts=made)
    me = bpy.data.meshes.new("stones")
    bm.to_mesh(me)
    bm.free()
    me.uv_layers.new(name="UVMap")
    kit.own(me, "stones", m.stone, smooth=False)


def insulator(m, a, b, r=0.075):
    """A china insulator between two points."""
    from mathutils import Vector
    a, b = Vector(a), Vector(b)
    long = (b - a).length
    n = max(3, round(long / 0.07))
    prof = [(0, 0), (0.035, 0)]
    for i in range(n):
        q = long * (i + 0.15) / n
        prof += [(0.035, q), (r, q + long * 0.2 / n), (r * 0.97, q + long * 0.36 / n), (0.035, q + long * 0.65 / n)]
    ob = lathe(prof + [(0.03, long), (0, long)], m.china, steps=38)
    ob.rotation_mode = "QUATERNION"
    ob.rotation_quaternion = (b - a).to_track_quat("Z", "Y")
    ob.location = a


def bracket(m, x, zig):
    """The swinging arm that holds the wires over a track. x: where it hangs, the track lies at 0."""
    insulator(m, (x + 0.12, 0, 5.36), (x + 0.5, 0, 5.62))
    insulator(m, (x + 0.12, 0, 6.86), (x + 0.5, 0, 6.85))
    rod(0.028, (x + 0.5, 0, 5.62), (zig, 0, 6.72), m.zinc, 18)
    rod(0.02, (x + 0.5, 0, 6.85), (-0.25, 0, 6.82), m.zinc, 16)
    rod(0.02, (x + 1.05, 0, 5.98), (zig + 0.55, 0, 5.86), m.zinc, 16)
    tube([(zig + 0.5, 0, 5.86), (zig + 0.35, 0, 5.7), (zig, 0, 5.52)], 0.012, m.zinc)
    rod(0.009, (zig + 0.4, 0, 5.87), (-0.25, 0, 6.8), m.zinc, 12)
    lathe([(0, -0.03), (0.035, -0.03), (0.035, 0.03), (0, 0.03)], m.zinc, (zig, 0, 6.74), (90, 0, 0), 20)
    for z in (5.36, 6.86):
        box((0.12, 0.1, 0.12), (x + 0.08, 0, z), m.zinc, 0.01)


def mast(m, zig):
    """A rolled steel mast on its concrete block, with number plate and earth strip."""
    x, w = -2.95, 0.2
    for s in (-1, 1):
        box((0.018, w, 8.4), (x + s * 0.1, 0, 3.35), m.zinc, 0)
    box((0.19, 0.012, 8.4), (x, 0, 3.35), m.zinc, 0)
    box((0.72, 0.72, 0.55), (x, 0, -0.68), m.cement, 0.03)
    slab([(-0.2, -0.2), (0.2, -0.2), (0.06, 0.2), (-0.06, 0.2)], [], 0.3, m.cement, (x, 0, -0.25), (90, 0, 0), 0.02)
    box((0.02, 0.26, 0.4), (x + 0.12, 0, 1.9), m.blue, 0.004)
    box((0.022, 0.18, 0.05), (x + 0.121, 0, 1.98), m.white, 0)
    box((0.022, 0.12, 0.09), (x + 0.121, 0, 1.84), m.white, 0)
    box((0.02, 0.3, 0.22), (x + 0.12, 0, 2.4), m.red, 0.004)
    rod(0.008, (x + 0.12, 0.09, -0.4), (x + 0.12, 0.09, 6.4), m.rust, 10)
    bracket(m, x, zig)


def boom(m):
    """One metre of the lattice beam that spans several tracks, along x."""
    for y in (-0.16, 0.16):
        for z in (0, 0.42):
            box((1, 0.05, 0.05), (0, y, z), m.zinc, 0)
        rod(0.014, (-0.5, y, 0.02), (0, y, 0.4), m.zinc, 10)
        rod(0.014, (0, y, 0.4), (0.5, y, 0.02), m.zinc, 10)
    for x in (-0.5, 0):
        box((0.03, 0.32, 0.03), (x, 0, 0.42), m.zinc, 0)
        box((0.03, 0.32, 0.03), (x, 0, 0), m.zinc, 0)


def hanger(m):
    """What hangs from the beam over the next track: a short post with its arm."""
    x = -2.2
    for s in (-1, 1):
        box((0.014, 0.14, 2.3), (x + s * 0.07, 0, 6.2), m.zinc, 0)
    box((0.14, 0.01, 2.3), (x, 0, 6.2), m.zinc, 0)
    bracket(m, x, 0)


def signal(m):
    """A three-colour light signal with hoods, ladder and telephone."""
    lathe([(0, 0), (0.1, 0), (0.1, 2.6), (0.075, 2.65), (0.075, 5.0), (0, 5.0)], m.zinc, (0, 0, -0.3), steps=54)
    box((0.62, 0.62, 0.55), (0, 0, -0.5), m.cement, 0.03)
    slab(rounded(0.52, 1.5, 0.2, 0, 5.2), [], 0.03, m.black, (0, -0.08, 0), (90, 0, 0), 0.006)
    box((0.32, 0.22, 1.3), (0, 0.04, 5.2), m.black, 0.03)
    for i in range(3):
        z = 5.62 - i * 0.42
        lathe([(0.135, 0), (0.135, 0.05), (0.115, 0.05), (0.11, 0.01), (0, -0.01)], m.black, (0, -0.095, z), (90, 0, 0), 60)
        arc = [(0.135 * math.cos(a), 0.135 * math.sin(a)) for a in (math.radians(d) for d in range(-20, 201, 20))]
        inner = [(0.122 * math.cos(a), 0.122 * math.sin(a)) for a in (math.radians(d) for d in range(200, -21, -20))]
        slab(arc + inner, [], 0.24, m.black, (0, -0.21, z), (90, 0, 0))
    box((0.34, 0.02, 0.3), (0, -0.11, 3.6), m.white, 0.004)
    box((0.22, 0.022, 0.05), (0, -0.112, 3.6), m.black, 0)
    box((0.3, 0.2, 0.42), (0, -0.14, 1.35), m.zinc, 0.02)
    for e in (-0.18, 0.18):
        box((0.035, 0.012, 4.6), (e, 0.3, 2.3), m.zinc, 0)
    for i in range(15):
        rod(0.009, (-0.18, 0.3, 0.3 + i * 0.3), (0.18, 0.3, 0.3 + i * 0.3), m.zinc, 12)
    for z in (1.2, 3.4, 4.5):
        rod(0.012, (0, 0.05, z), (0, 0.3, z), m.zinc, 12)
    slab(oblong(-0.34, 0.1, 0.34, 0.62), [], 0.03, m.zinc, (0, 0, 4.42), (0, 0, 0), 0.004)
    tube([(-0.34, 0.62, 4.42), (-0.34, 0.62, 5.3), (0.34, 0.62, 5.3), (0.34, 0.62, 4.42)], 0.013, m.zinc, smooth=False)


def buffer_stop(m):
    """Bent rails with a striped beam across, and a lamp."""
    for s in (-0.84, 0.84):
        tube([(s, 1.7, -0.1), (s, 0.7, 0.75), (s, 0.05, 1.2)], 0.05, m.rust, smooth=False)
        tube([(s, 0.0, -0.4), (s, 0.0, 1.35)], 0.055, m.rust, smooth=False)
        rod(0.04, (s, 0.02, 0.3), (s, 1.25, -0.05), m.rust, 14)
        lathe([(0, 0), (0.2, 0.01), (0.23, 0.05), (0.09, 0.06), (0.085, 0.3), (0, 0.3)], m.rust, (s, -0.36, 1.08), (-90, 0, 0), 54)
    box((2.86, 0.2, 0.42), (0, 0.0, 1.08), m.wood, 0.015)
    for i in range(6):
        slab([(-0.2, -0.21), (0.02, -0.21), (0.2, 0.21), (-0.02, 0.21)], [], 0.006, m.red if i % 2 else m.white, (-1.16 + i * 0.465, -0.104, 1.08), (90, 0, 0))
    lathe([(0, 0), (0.16, 0), (0.17, 0.02), (0.16, 0.03), (0, 0.03)], m.red, (0, -0.06, 1.56), (90, 0, 0), 50)
    rod(0.02, (0, 0.0, 1.25), (0, 0, 1.5), m.black, 12)


def barrier(m):
    """The machine beside the road that lifts the boom."""
    box((0.6, 0.6, 0.2), (0, 0, 0.05), m.cement, 0.02)
    box((0.44, 0.44, 1.05), (0, 0, 0.66), m.yellow, 0.03)
    box((0.36, 0.02, 0.7), (0, -0.225, 0.62), m.yellow, 0.01)
    box((0.03, 0.03, 0.1), (0.12, -0.245, 0.66), m.bright, 0.006)
    box((0.5, 0.5, 0.05), (0, 0, 1.2), m.black, 0.015)


def arm(m, long=7.0):
    """The boom itself, along +x: striped tube, counterweight, hanging net and disc."""
    n = 14
    for i in range(n):
        rod(0.05 - i * 0.0012, (long * i / n, 0, 0), (long * (i + 1) / n, 0, 0), m.red if i % 2 else m.white, 22)
    box((0.7, 0.3, 0.42), (-0.62, 0, 0), m.black, 0.03)
    for s in (-1, 1):
        box((0.75, 0.02, 0.09), (-0.15, s * 0.1, 0), m.zinc, 0.006)
    lathe([(0, 0), (0.17, 0), (0.17, 0.02), (0, 0.02)], m.red, (long * 0.5, 0.02, 0.16), (90, 0, 0), 50)
    box((0.22, 0.026, 0.06), (long * 0.5, 0.01, 0.16), m.white, 0)
    rod(0.008, (0.4, 0, -0.62), (long - 0.3, 0, -0.62), m.zinc, 10)
    for i in range(25):
        rod(0.005, (0.4 + i * (long - 0.7) / 24, 0, 0), (0.4 + i * (long - 0.7) / 24, 0, -0.62), m.zinc, 8)


def warner(m):
    """Post with two red lamps and a bell beside the crossing."""
    lathe([(0, 0), (0.055, 0), (0.05, 3.3), (0, 3.3)], m.white, steps=36)
    for z in (0.4, 1.2, 2.0):
        lathe([(0.0575, 0), (0.0575, 0.4), (0.0565, 0.4)], m.black, (0, 0, z), steps=36)
    box((0.8, 0.05, 0.32), (0, -0.05, 2.5), m.black, 0.02)
    for x in (-0.2, 0.2):
        lathe([(0.1, 0), (0.1, 0.12), (0.09, 0.12), (0.085, 0.01), (0, 0)], m.black, (x, -0.075, 2.5), (90, 0, 0), 44)
    lathe([(0, 0.12), (0.06, 0.11), (0.1, 0.05), (0.13, 0), (0.115, 0), (0, 0.09)], m.bright, (0, -0.02, 3.3), steps=44)


# ---------------------------------------------------------------- shelters

def wing(m, w=7.4):
    """A post with two rafters that rise to both sides, as on platform 1."""
    lathe([(0, 0), (0.13, 0), (0.13, 0.02), (0.11, 0.04), (0.105, 3.8), (0, 3.8)], m.paint, steps=60)
    box((0.5, 0.5, 0.14), (0, 0, 0.05), m.cement, 0.02)
    box((0.36, 0.36, 0.02), (0, 0, 0.13), m.paint, 0.003)
    for a in range(4):
        x, y = 0.14 * math.cos(math.pi / 4 + a * math.pi / 2), 0.14 * math.sin(math.pi / 4 + a * math.pi / 2)
        lathe([(0, 0), (0.016, 0), (0.016, 0.05), (0, 0.05)], m.zinc, (x, y, 0.14), steps=18)
        slab([(0, 0), (0.13, 0), (0, 0.24)], [], 0.01, m.paint, (0.1 * math.cos(a * math.pi / 2), 0.1 * math.sin(a * math.pi / 2), 0.14), (90, 0, 90 * a))
    slope = math.tan(0.16)
    for s in (-1, 1):
        end = s * w / 2
        zz = lambda x: 3.8 + abs(x) * slope
        slab([(0, zz(0) - 0.12), (end, zz(end) - 0.02), (end, zz(end) + 0.06), (0, zz(0) + 0.06)][:: s], [], 0.012, m.paint, (0, 0, 0), (90, 0, 0))
        for q in (0.055, -0.075):
            z0, z1 = zz(0) + q - (0.045 if q < 0 else 0), zz(end) + q + (0.055 if q < 0 else 0)
            slab([(0, z0 - 0.006), (end, z1 - 0.006), (end, z1 + 0.006), (0, z0 + 0.006)][:: s], [], 0.09, m.paint, (0, 0, 0), (90, 0, 0))
        tube([(s * 0.08, 0, 2.7), (s * 0.7, 0, 3.35), (s * 1.6, 0, zz(1.6) - 0.1)], 0.035, m.paint)
    # A pipe for the rain, clamped to the post.
    tube([(0.0, 0.17, 3.85), (0.0, 0.17, 0.3), (0.0, 0.3, 0.16)], 0.04, m.zinc, smooth=False)
    for z in (0.9, 2.2, 3.3):
        box((0.12, 0.12, 0.03), (0, 0.14, z), m.zinc, 0.004)


def gable(m, w=7.2):
    """Two square posts under a truss with a ridge."""
    for s in (-1, 1):
        x = s * w / 3
        box((0.15, 0.15, 3.6), (x, 0, 1.8), m.paint, 0.01)
        box((0.46, 0.46, 0.4), (x, 0, 0.18), m.cement, 0.03)
        slab([(0, 0), (0.4, 0.4), (0, 0.4)][:: s], [], 0.012, m.paint, (x + s * 0.0, 0, 3.12), (90, 0, 0))
        rise = lambda q: 4.32 - abs(q) * math.tan(0.2)
        end = s * (w / 2 + 0.15)
        angle(m, (0, 0, rise(0) - 0.05), (end, 0, rise(end) - 0.05), 0.08)
        for q in (0.3, 0.62):
            angle(m, (s * w * q * 0.5, 0, 3.6), (s * w * q * 0.5, 0, rise(w * q * 0.5) - 0.05), 0.045)
        angle(m, (s * w * 0.15, 0, 3.6), (0, 0, rise(0) - 0.08), 0.045)
        angle(m, (s * w * 0.31, 0, 3.6), (s * w * 0.15, 0, rise(w * 0.15) - 0.05), 0.045)
    angle(m, (-w / 2, 0, 3.6), (w / 2, 0, 3.6), 0.09)


def tin(m, w, slope, base, down):
    """One metre of trapezoidal roof sheet on both sides, on its purlins."""
    for s in (-1, 1):
        n = 5
        ring = []
        for i in range(n):
            y = -0.5 + i / n
            ring += [(y, 0), (y + 0.1, 0), (y + 0.125, 0.032), (y + 0.175, 0.032)]
        ring.append((0.5, 0))
        verts, faces = [], []
        for x in (0.0, w / 2 + 0.3):
            z = base + (-x if down else x) * math.tan(slope)
            verts += [(s * x, y, z + up) for y, up in ring]
        k = len(ring)
        import bpy
        for i in range(k - 1):
            f = (i, i + 1, k + i + 1, k + i)
            faces.append(f if s < 0 else f[::-1])
        me = bpy.data.meshes.new("tin")
        me.from_pydata(verts, [], faces)
        me.uv_layers.new(name="UVMap")
        kit.own(me, "tin", m.iron_sheet, smooth=False)
        for x in (0.35, w / 4, w / 2 - 0.15):
            z = base + (-x if down else x) * math.tan(slope) - 0.045
            box((0.05, 1, 0.08), (s * x, 0, z), m.zinc, 0)
        x = w / 2 + 0.31
        z = base + (-x if down else x) * math.tan(slope)
        box((0.02, 1, 0.16), (s * x, 0, z), m.paint, 0)
    if not down:
        sweep([(-0.18, base + 0.03), (-0.14, base - 0.07), (0.14, base - 0.07), (0.18, base + 0.03)], -0.5, 0.5, m.zinc)
    else:
        sweep([(0.22, base - 0.01), (0, base + 0.055), (-0.22, base - 0.01)], -0.5, 0.5, m.iron_sheet)


def tubelight(m):
    """A lamp under the roof with its cable pipe, along y. z = 0 is where it hangs from."""
    box((0.09, 1.28, 0.05), (0, 0, -0.42), m.white, 0.01)
    rod(0.018, (0, -0.58, -0.46), (0, 0.58, -0.46), m.lens, 20)
    for y in (-0.45, 0.45):
        rod(0.006, (0, y, 0), (0, y, -0.4), m.zinc, 10)


def fan(m):
    """A big ceiling fan of the platform."""
    rod(0.014, (0, 0, 0), (0, 0, -0.55), m.zinc, 14)
    lathe([(0, 0.07), (0.1, 0.06), (0.14, 0.02), (0.14, -0.03), (0.08, -0.07), (0, -0.075)], m.white, (0, 0, -0.6), steps=48)
    for k in range(3):
        slab([(0.12, -0.03), (0.68, -0.075), (0.7, 0.06), (0.12, 0.035)], [], 0.006, m.white, (0, 0, -0.62), (8, 0, 120 * k + 20))


def lamppost(m):
    """Two flat lamps on a tapered pole."""
    lathe([(0, 0), (0.1, 0), (0.095, 1.1), (0.075, 1.15), (0.055, 5.35), (0, 5.4)], m.paint, steps=48)
    lathe([(0, 0), (0.24, 0), (0.22, 0.28), (0.12, 0.32), (0, 0.32)], m.cement, steps=48)
    box((0.1, 0.02, 0.3), (0, -0.095, 0.75), m.paint, 0.004)
    tube([(-1.2, 0, 5.3), (-0.7, 0, 5.36), (0, 0, 5.2), (0.7, 0, 5.36), (1.2, 0, 5.3)], 0.028, m.paint)
    for s in (-1, 1):
        slab(rounded(0.62, 0.24, 0.05), [], 0.06, m.zinc, (s * 1.35, 0, 5.3), (0, s * -6, 0), 0.012)
        box((0.5, 0.17, 0.012), (s * 1.35, 0, 5.262), m.lens, 0.003, (0, s * -6, 0))
        for i in range(6):
            box((0.012, 0.2, 0.035), (s * 1.35 - 0.2 + i * 0.08, 0, 5.345), m.zinc, 0, (0, s * -6, 0))


# ---------------------------------------------------------------- what stands on the platform

def bench(m):
    """Three seats of punched steel on one beam. The backs are at +y."""
    box((1.8, 0.05, 0.06), (0, 0.03, 0.38), m.black, 0.006)
    for i in range(3):
        x = (i - 1) * 0.59
        sweep([(-0.26, 0.435), (-0.22, 0.465), (0.0, 0.448), (0.17, 0.44), (0.225, 0.47), (0.27, 0.62), (0.32, 0.9), (0.335, 0.925)], x - 0.27, x + 0.27, m.punched, "x")
        for s in (-0.27, 0.27):
            tube([(x + s, -0.27, 0.43), (x + s, 0.0, 0.445), (x + s, 0.2, 0.44), (x + s, 0.33, 0.93)], 0.011, m.bright, smooth=False)
    for x in (-0.885, -0.295, 0.295, 0.885):
        tube([(x, 0.2, 0.44), (x, 0.17, 0.66), (x, -0.2, 0.66), (x, -0.23, 0.45)], 0.014, m.bright)
    for x in (-0.7, 0.7):
        tube([(x, -0.27, 0.02), (x, -0.2, 0.05), (x, 0.0, 0.36), (x, 0.2, 0.05), (x, 0.27, 0.02)], 0.022, m.black)
        for y in (-0.27, 0.27):
            lathe([(0, 0), (0.035, 0), (0.03, 0.02), (0, 0.02)], m.black, (x, y, 0), steps=20)


def bench_slats(m):
    """Varnished slats between two curved concrete sides, as on many Indian platforms."""
    side = [(-0.32, 0), (-0.2, 0), (-0.14, 0.22), (0.08, 0.22), (0.16, 0), (0.34, 0), (0.3, 0.3), (0.36, 0.62), (0.45, 0.94), (0.37, 0.97), (0.26, 0.68), (0.2, 0.5), (-0.02, 0.41), (-0.26, 0.45), (-0.33, 0.42)]
    for x in (-0.82, 0.82):
        slab(side, [], 0.1, m.cement, (x, 0, 0), (90, 0, 90), 0.012)
    for i in range(5):
        box((1.76, 0.085, 0.03), (0, -0.25 + i * 0.1, 0.465 - 0.03 * math.sin(i / 4 * math.pi)), m.varnish, 0.006)
    for i in range(4):
        box((1.76, 0.03, 0.085), (0, 0.21 + i * 0.047, 0.58 + i * 0.105), m.varnish, 0.006, (-14, 0, 0))


def bench_stone(m):
    """A polished granite slab on two brick legs."""
    box((1.9, 0.5, 0.05), (0, 0, 0.45), m.granite, 0.008)
    for x in (-0.65, 0.65):
        box((0.3, 0.4, 0.425), (x, 0, 0.212), m.tiles, 0.006)
    box((1.9, 0.04, 0.42), (0, 0.24, 0.72), m.granite, 0.008, (-6, 0, 0))


def booth(m):
    """Drinking water: tiled block with a trough, six taps, cool water unit and a small roof."""
    box((1.0, 2.5, 1.0), (0, 0, 0.5), m.tiles, 0.008)
    box((1.16, 2.66, 0.06), (0, 0, 1.02), m.granite, 0.008)
    box((0.62, 2.1, 0.85), (0, 0, 1.48), m.bright, 0.02)
    for i in range(9):
        box((0.02, 0.8, 0.02), (0.315, -0.5, 1.2 + i * 0.06), m.dark, 0)
    for s in (-1, 1):
        box((0.42, 2.5, 0.05), (s * 0.7, 0, 0.45), m.granite, 0.006)
        box((0.05, 2.5, 0.16), (s * 0.9, 0, 0.5), m.tiles, 0.006)
        box((0.3, 2.4, 0.01), (s * 0.7, 0, 0.476), m.dark, 0)
        for i in range(3):
            y = -0.8 + i * 0.8
            tube([(s * 0.5, y, 0.86), (s * 0.62, y, 0.86), (s * 0.66, y, 0.84), (s * 0.66, y, 0.78)], 0.015, m.brass)
            rod(0.008, (s * 0.6, y, 0.86), (s * 0.6, y, 0.92), m.brass, 12)
            box((0.012, 0.07, 0.012), (s * 0.6, y, 0.925), m.brass, 0.003)
    for x in (-0.42, 0.42):
        for y in (-1.15, 1.15):
            rod(0.025, (x, y, 1.0), (x, y, 2.35), m.paint, 16)
    slab(rounded(1.7, 3.0, 0.08), [], 0.05, m.paint, (0, 0, 2.38), bevel=0.012)


def bins(m):
    """A green and a blue bin that swing on one frame."""
    for k, mat in ((-0.33, m.green), (0.33, m.blue)):
        lathe([(0, 0.3), (0.17, 0.3), (0.19, 0.33), (0.235, 0.92), (0.25, 0.93), (0.25, 0.96), (0.225, 0.96), (0.18, 0.36), (0, 0.35)], mat, (k, 0, 0), steps=56)
        box((0.16, 0.005, 0.18), (k, -0.222, 0.72), m.white, 0, (-4, 0, 0))
        rod(0.012, (k - 0.28, 0, 0.78), (k - 0.22, 0, 0.78), m.bright, 12)
        rod(0.012, (k + 0.22, 0, 0.78), (k + 0.28, 0, 0.78), m.bright, 12)
    for x in (-0.62, 0, 0.62):
        rod(0.018, (x, 0, 0), (x, 0, 0.98), m.bright, 16)
        lathe([(0, 0), (0.06, 0), (0.05, 0.015), (0, 0.015)], m.bright, (x, 0, 0), steps=24)
    rod(0.014, (-0.62, 0, 0.12), (0.62, 0, 0.12), m.bright, 12)


def barrow(m, load):
    """The long luggage barrow of the porters, along y."""
    for i in range(7):
        box((0.13, 1.95, 0.035), (-0.42 + i * 0.14, 0, 0.46), m.wood, 0.005)
    for x in (-0.44, 0.44):
        box((0.05, 1.95, 0.07), (x, 0, 0.41), m.rust, 0.005)
    for y in (-0.7, 0, 0.7):
        box((0.92, 0.05, 0.05), (0, y, 0.41), m.rust, 0.005)
    for y in (-0.62, 0.62):
        rod(0.018, (-0.5, y, 0.2), (0.5, y, 0.2), m.rust, 14)
        for s in (-1, 1):
            lathe([(0.0, -0.035), (0.04, -0.035), (0.045, -0.015), (0.14, -0.012), (0.15, -0.032), (0.195, -0.03), (0.2, 0), (0.195, 0.03), (0.15, 0.032), (0.14, 0.012), (0.045, 0.015), (0.04, 0.035), (0, 0.035)], m.rubber, (s * 0.46, y, 0.2), (0, 90, 0), 52)
            box((0.03, 0.06, 0.22), (s * 0.4, y, 0.3), m.rust, 0.004)
    tube([(-0.42, 0.95, 0.44), (-0.42, 1.0, 1.24), (-0.36, 1.0, 1.3), (0.36, 1.0, 1.3), (0.42, 1.0, 1.24), (0.42, 0.95, 0.44)], 0.018, m.rust, smooth=False)
    for z in (0.72, 0.98):
        rod(0.012, (-0.42, 0.98, z), (0.42, 0.98, z), m.rust, 12)
    if not load:
        return
    r = random.Random(4)
    for layer in range(2):
        for i in range(6 - layer * 2):
            x, y = (-0.22, 0.22)[i % 2], -0.66 + (i // 2) * 0.62 + layer * 0.25
            z = 0.48 + layer * 0.3
            mat = m.cloth[(i + layer) % 4]
            if (i + layer) % 3 == 0:
                box((0.4, 0.55, 0.28), (x, y, z + 0.15), mat, 0.045, (0, 0, r.uniform(-6, 6)))
                box((0.41, 0.03, 0.285), (x, y - 0.12, z + 0.15), m.dark, 0.045, (0, 0, 0))
                box((0.41, 0.03, 0.285), (x, y + 0.12, z + 0.15), m.dark, 0.045, (0, 0, 0))
            else:
                lathe([(0, -0.3), (0.1, -0.29), (0.17, -0.2), (0.19, 0), (0.17, 0.2), (0.1, 0.29), (0, 0.3)], mat, (x, y, z + 0.17), (90, 0, r.uniform(-8, 8)), 46, wobble=lambda a, h: 0.07 * math.sin(a * 3 + h * 9))
                tube([(x - 0.05, y - 0.13, z + 0.34), (x - 0.03, y - 0.05, z + 0.42), (x - 0.03, y + 0.05, z + 0.42), (x - 0.05, y + 0.13, z + 0.34)], 0.009, m.dark)


def buckets(m):
    """Fire buckets on their red stand, along x."""
    for x in (-0.8, 0.8):
        rod(0.025, (x, 0, 0), (x, 0, 1.5), m.red, 16)
        rod(0.018, (x, -0.25, 0.02), (x, 0.25, 0.02), m.red, 12)
    for z in (1.42, 0.8):
        rod(0.02, (-0.8, 0, z), (0.8, 0, z), m.red, 14)
    slab(oblong(-0.5, 1.5, 0.5, 1.72), [], 0.02, m.red, (0, 0, 0), (90, 0, 0), 0.004)
    for i in range(4):
        x = -0.57 + i * 0.38
        lathe([(0, 0), (0.09, 0), (0.095, 0.01), (0.145, 0.25), (0.155, 0.255), (0.14, 0.26), (0.09, 0.02), (0, 0.015)], m.red, (x, -0.02, 1.0), steps=44)
        tube([(x - 0.145, -0.02, 1.25), (x - 0.09, 0, 1.38), (x, 0, 1.43), (x + 0.09, 0, 1.38), (x + 0.145, -0.02, 1.25)], 0.006, m.zinc)
        lathe([(0, 0.0), (0.125, 0.0)], m.stone, (x, -0.02, 1.2), steps=30)


def nameframe(m, w=3.0):
    """Two concrete posts and the frame of the yellow name board; the game adds the letters."""
    h = w * 0.5625
    z = 1.05 + h / 2
    for s in (-1, 1):
        box((0.17, 0.17, z + h / 2 + 0.14), (s * (w / 2 + 0.03), 0, (z + h / 2 + 0.14) / 2), m.cement, 0.015)
        slab([(-0.12, -0.12), (0.12, -0.12), (0.12, 0.12), (-0.12, 0.12)], [], 0.05, m.cement, (s * (w / 2 + 0.03), 0, z + h / 2 + 0.16), bevel=0.012)
    box((w, 0.1, h), (0, 0, z), m.yellow, 0.008)
    for q in (-1, 1):
        box((w, 0.13, 0.05), (0, 0, z + q * (h / 2 + 0.01)), m.black, 0.005)


def screenbox(m):
    """Housing of a hanging display, 1 m wide and high: two rods, visor, vents. z = 0 is its middle."""
    box((1.05, 0.17, 1.08), (0, 0, 0), m.black, 0.012)
    box((1.05, 0.28, 0.03), (0, 0, 0.55), m.black, 0.004)


def fence(m):
    """Three metres of steel fence along y."""
    for y in (-1.5, 0):
        box((0.07, 0.07, 1.2), (0, y, 0.6), m.paint, 0.006)
        lathe([(0, 0.05), (0.03, 0.04), (0.045, 0.01), (0.045, 0)], m.paint, (0, y, 1.2), steps=20)
    for z in (0.16, 1.02):
        box((0.035, 3, 0.05), (0, 0, z), m.paint, 0)
    for i in range(20):
        y = -1.5 + (i + 0.5) * 0.15
        rod(0.009, (0, y, 0.12), (0, y, 1.1), m.paint, 9)


def handrail(m, long=1.0):
    """One metre of double steel rail along y, with one post."""
    for z, r in ((1.0, 0.026), (0.62, 0.016), (0.3, 0.016)):
        rod(r, (0, -long / 2, z), (0, long / 2, z), m.bright, 18)
    rod(0.022, (0, 0, 0), (0, 0, 1.0), m.bright, 16)
    lathe([(0, 0), (0.05, 0), (0.045, 0.012), (0, 0.012)], m.bright, steps=24)


# ---------------------------------------------------------------- footbridge

def truss(m, w=1.9):
    """One field of the side of the bridge: posts, braces, wire mesh, plate girder below. Along x, the walkway is at +y."""
    box((w, 0.012, 0.42), (0, 0, -0.3), m.paint, 0)
    for z in (-0.1, -0.5):
        box((w, 0.14, 0.014), (0, 0, z), m.paint, 0)
    box((0.012, 0.07, 0.4), (0, 0.035, -0.3), m.paint, 0)
    for x in (-w / 2, 0):
        box((0.075, 0.075, 2.7), (x, 0, 1.25), m.paint, 0.004)
    for z, t in ((1.12, 0.05), (2.55, 0.08), (0.02, 0.05)):
        box((w, t, t), (0, 0, z), m.paint, 0)
    for s in (-1, 1):
        angle(m, (s * w / 2, 0, 1.12), (0, 0, 2.52), 0.04)
    slab([(-0.12, 0), (0.12, 0), (0.05, 0.13), (-0.05, 0.13)], [], 0.01, m.paint, (0, -0.03, 1.12), (90, 0, 0))
    for i in range(12):
        x = -w / 2 + (i + 0.5) * w / 12
        rod(0.006, (x, 0, 0.04), (x, 0, 1.12), m.zinc, 8)
    for i in range(6):
        rod(0.006, (-w / 2, 0, 0.18 + i * 0.16), (w / 2, 0, 0.18 + i * 0.16), m.zinc, 8)
    rod(0.022, (-w / 2, 0.08, 0.95), (w / 2, 0.08, 0.95), m.bright, 14)


def deck(m, half=1.35):
    """One metre of the walkway with its roof, along x."""
    box((1, half * 2, 0.12), (0, 0, -0.06), m.cement, 0)
    for y in (-0.7, 0.7):
        box((1, 0.1, 0.16), (0, y, -0.2), m.paint, 0)
    box((0.08, half * 2, 0.14), (0, 0, -0.2), m.paint, 0)
    n = 9
    import bpy
    ring = [((half + 0.35) * math.cos(math.radians(a)), 2.2 + 0.0 + (math.sin(math.radians(a)) - math.sin(math.radians(25))) * 1.0 + 0.45) for a in [25 + 130 * i / n for i in range(n + 1)]]
    verts, faces = [], []
    waves = 5
    for i in range(waves * 2 + 1):
        x = -0.5 + i / (waves * 2)
        up = 0.02 if i % 2 else 0
        verts += [(x, y, z + up) for y, z in ring]
    k = len(ring)
    for i in range(waves * 2):
        for j in range(k - 1):
            faces.append((i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j))
    me = bpy.data.meshes.new("arch")
    me.from_pydata(verts, [], faces)
    me.uv_layers.new(name="UVMap")
    kit.own(me, "arch", m.iron_sheet, smooth=False)
    tube([(0, y, z - 0.03) for y, z in ring], 0.022, m.paint, smooth=False)


def flight(m, w=2.5, n=18, run=5.4, rise=3.0):
    """A stair of 18 steps that goes down along +y from 0, 0."""
    t, h = run / n, rise / n
    for i in range(n):
        y, z = t * (i + 0.5), -h * (i + 1)
        box((w, t + 0.03, 0.05), (0, y, z - 0.025), m.cement, 0.005)
        box((w, 0.012, h), (0, y - t / 2 + 0.01, z + h / 2 - 0.02), m.cement, 0)
        box((w, 0.045, 0.012), (0, y - t / 2 + 0.03, z + 0.004), m.yellow, 0.002)
    for s in (-1, 1):
        x = s * w / 2
        slab([(0, 0.02), (run, -rise + 0.02), (run, -rise - 0.32), (0, -0.32)], [], 0.014, m.paint, (x, 0, 0), (90, 0, 90))
        for q in (0.02, -0.32):
            tube([(x + s * 0.03, 0, q), (x + s * 0.03, run, -rise + q)], 0.02, m.paint, smooth=False)
        for z, r, mat in ((1.0, 0.026, m.bright), (0.55, 0.014, m.bright)):
            rod(r, (x, 0, z), (x, run, z - rise), mat, 16)
        for i in range(5):
            y = run * i / 4
            rod(0.022, (x, y, -rise * i / 4), (x, y, 1.0 - rise * i / 4), m.bright, 14)


def landing(m, w=2.5, long=1.5):
    box((w, long + 0.04, 0.12), (0, long / 2, -0.06), m.cement, 0.004)
    for s in (-1, 1):
        x = s * w / 2
        box((0.014, long, 0.34), (x, long / 2, -0.15), m.paint, 0)
        for z, r in ((1.0, 0.026), (0.55, 0.014)):
            rod(r, (x, 0, z), (x, long, z), m.bright, 16)
        rod(0.022, (x, long / 2, 0), (x, long / 2, 1.0), m.bright, 14)
    for y in (0.2, long - 0.2):
        box((w, 0.08, 0.14), (0, y, -0.2), m.paint, 0)


def column(m):
    """One metre of a braced steel leg; the game stretches it."""
    for s in (-1, 1):
        box((0.02, 0.22, 1), (s * 0.12, 0, 0.5), m.paint, 0)
    box((0.24, 0.014, 1), (0, 0, 0.5), m.paint, 0)


def footing(m):
    slab([(-0.36, -0.36), (0.36, -0.36), (0.36, 0.36), (-0.36, 0.36)], [], 0.34, m.cement, (0, 0, 0.17), bevel=0.03)
    box((0.42, 0.42, 0.03), (0, 0, 0.35), m.paint, 0.003)
    for x in (-0.16, 0.16):
        for y in (-0.16, 0.16):
            lathe([(0, 0), (0.02, 0), (0.02, 0.06), (0, 0.06)], m.zinc, (x, y, 0.36), steps=18)


# ---------------------------------------------------------------- building

def window(m, w, h, panes, bars):
    """A window that sits in a wall: frame, panes, sill and a grille in front. z = 0 is its lower edge, the wall face at y = 0."""
    sheet(oblong(-w / 2, 0, w / 2, h), [oblong(-w / 2 + 0.06, 0.06, w / 2 - 0.06, h - 0.06)], 0.09, m.paint, 0.03, 0.005)
    box((w - 0.08, 0.008, h - 0.08), (0, 0.1, h / 2), m.glass, 0)
    for i in range(1, panes):
        box((0.05, 0.05, h - 0.08), (-w / 2 + w * i / panes, 0.075, h / 2), m.paint, 0.005)
    box((w - 0.08, 0.05, 0.045), (0, 0.075, h * 0.72), m.paint, 0.005)
    box((w + 0.16, 0.24, 0.06), (0, 0.02, -0.035), m.cement, 0.008)
    if bars:
        for i in range(round(w / 0.12)):
            x = -w / 2 + 0.08 + i * (w - 0.16) / (round(w / 0.12) - 1)
            rod(0.007, (x, 0.0, 0.03), (x, 0.0, h - 0.03), m.black, 9)
        for z in (h * 0.3, h * 0.65):
            box((w - 0.06, 0.008, 0.025), (0, 0.0, z), m.black, 0)
        box((w + 0.2, 0.55, 0.07), (0, -0.2, h + 0.14), m.cement, 0.008)


def airunit(m):
    """The outer half of an air conditioner on its brackets, on a wall at y = 0."""
    box((0.8, 0.28, 0.54), (0, -0.24, 0.3), m.white, 0.02)
    lathe([(0.21, 0), (0.21, 0.01), (0.2, 0.01), (0.19, -0.02), (0, -0.02)], m.dark, (-0.12, -0.385, 0.31), (90, 0, 0), 60)
    for r in (0.05, 0.1, 0.15, 0.2):
        tube([(-0.12 + r * math.cos(TAU * k / 18), -0.392, 0.31 + r * math.sin(TAU * k / 18)) for k in range(18)], 0.004, m.zinc, True, False)
    for x in (-0.3, 0.3):
        box((0.03, 0.4, 0.03), (x, -0.2, 0.01), m.rust, 0)
    tube([(0.4, -0.2, 0.2), (0.47, -0.12, 0.2), (0.47, -0.03, 0.4), (0.47, -0.02, 1.0)], 0.02, m.white)


def pipe(m):
    """Three metres of rain pipe on a wall."""
    rod(0.05, (0, -0.08, 0), (0, -0.08, 3), m.paint, 26)
    for z in (0.3, 1.8):
        lathe([(0.05, 0), (0.062, 0), (0.062, 0.08), (0.05, 0.08)], m.paint, (0, -0.08, z), steps=30)
        box((0.14, 0.06, 0.03), (0, -0.03, z + 0.04), m.zinc, 0)


# ---------------------------------------------------------------- forecourt

def globe(m):
    """A knee-high garden lamp: dark post, milky globe."""
    lathe([(0, 0), (0.09, 0), (0.09, 0.02), (0.05, 0.05), (0.042, 0.62), (0.07, 0.64), (0.075, 0.68), (0, 0.68)], m.black, steps=40)
    lathe([(0, 0.66), (0.06, 0.67), (0.105, 0.72), (0.12, 0.79), (0.105, 0.86), (0.06, 0.905), (0, 0.915)], m.lens, steps=48)
    lathe([(0, 0.9), (0.05, 0.9), (0.03, 0.925), (0, 0.93)], m.black, steps=24)


def flare(m):
    """A garden lamp of a man's height with a glass that widens upwards under a flat lid."""
    lathe([(0, 0), (0.13, 0), (0.13, 0.03), (0.07, 0.07), (0.055, 0.3), (0.075, 0.32), (0.075, 0.36), (0.042, 0.4), (0.036, 1.5), (0.075, 1.53), (0.085, 1.57), (0, 1.57)], m.paint, steps=44)
    ring = lambda r, z: [(r * math.cos(TAU * k / 6), r * math.sin(TAU * k / 6), z) for k in range(6)]
    lathe([(0, 1.56), (0.09, 1.57), (0.215, 1.86), (0, 1.86)], m.lens, steps=6)
    for a, b in zip(ring(0.092, 1.57), ring(0.22, 1.86)):
        rod(0.007, a, b, m.paint, 9)
    lathe([(0, 1.96), (0.03, 1.95), (0.1, 1.9), (0.245, 1.875), (0.245, 1.855), (0, 1.855)], m.paint, steps=6)


def hook_lamp(m):
    """A dark cast post with a curled arm and a hanging lamp, 5 m tall. The arm reaches to +x."""
    lathe([(0, 0), (0.17, 0), (0.17, 0.08), (0.12, 0.12), (0.1, 0.5), (0.115, 0.54), (0.09, 0.6), (0.062, 1.3), (0.08, 1.33), (0.08, 1.38), (0.05, 1.44), (0.042, 4.75), (0.06, 4.78), (0.03, 4.9), (0.035, 4.95), (0, 5.05)], m.black, steps=48)
    tube([(0.03, 0, 4.1), (0.06, 0, 4.5), (0.2, 0, 4.82), (0.42, 0, 4.9), (0.62, 0, 4.78), (0.68, 0, 4.58), (0.6, 0, 4.46), (0.5, 0, 4.52), (0.52, 0, 4.62)], 0.019, m.black)
    tube([(0.04, 0, 4.4), (0.16, 0, 4.44), (0.24, 0, 4.56), (0.18, 0, 4.66), (0.09, 0, 4.6)], 0.012, m.black)
    lathe([(0, 4.56), (0.02, 4.56), (0.05, 4.5), (0.15, 4.42), (0.16, 4.38), (0, 4.38)], m.black, (0.68, 0, 0), steps=40)
    lathe([(0, 4.39), (0.135, 4.38), (0.15, 4.27), (0.11, 4.13), (0.05, 4.06), (0, 4.05)], m.lens, (0.68, 0, 0), steps=44)


def kerbstone(m):
    """One metre of kerb along y, once whitewashed."""
    slab([(-0.07, -0.3), (0.07, -0.3), (0.07, 0.17), (0.045, 0.2), (-0.055, 0.2), (-0.07, 0.185)], [], 0.985, m.washed, (0, 0, 0), (90, 0, 0), 0.008)


def pillar(m):
    """A sandstone pillar of the boundary wall, with its cap."""
    box((0.42, 0.42, 1.62), (0, 0, 0.71), m.slabs, 0.008)
    box((0.52, 0.52, 0.07), (0, 0, 1.55), m.slabs, 0.01)
    box((0.3, 0.3, 0.05), (0, 0, 1.605), m.slabs, 0.02)


def railing(m, long=2.6):
    """Low wall with a sandstone pillar at its left end and an iron panel with rings, along x from the middle of the pillar."""
    pillar(m)
    box((long - 0.42, 0.24, 0.72), (long / 2, 0, 0.26), m.slabs, 0.006)
    box((long - 0.42, 0.32, 0.06), (long / 2, 0, 0.64), m.slabs, 0.008)
    a, b = 0.23, long - 0.23
    for z in (0.76, 1.12, 1.4):
        box((b - a, 0.03, 0.018), ((a + b) / 2, 0, z), m.black, 0)
    n = 6
    step = (b - a) / n
    for i in range(n + 1):
        x = a + i * step
        rod(0.009, (x, 0, 0.67), (x, 0, 1.5), m.black, 9)
        lathe([(0.0, 1.58), (0.016, 1.53), (0.006, 1.49), (0, 1.49)], m.black, (x, 0, 0), steps=12)
        if i < n:
            for r, z in ((0.125, 0.94), (0.1, 1.26)):
                tube([(x + step / 2 + r * math.cos(TAU * k / 16), 0, z + r * math.sin(TAU * k / 16)) for k in range(16)], 0.007, m.black, True, False)


def slotted(m, long=2.4):
    """A low sandstone wall with upright openings, along x."""
    holes = [oblong(-long / 2 + 0.16 + i * 0.4, 0.22, -long / 2 + 0.34 + i * 0.4, 0.92) for i in range(6)]
    slab(oblong(-long / 2, -0.4, long / 2, 1.12), holes, 0.26, m.slabs, (0, 0, 0), (90, 0, 0), 0.006)
    box((long, 0.36, 0.09), (0, 0, 1.16), m.slabs, 0.01)
    box((long, 0.4, 0.5), (0, 0, -0.15), m.slabs, 0.006)


def pedestal(m):
    """The stone-clad foot of a canopy column, 1.7 m square, with the steel shoe on top."""
    box((1.7, 1.7, 1.1), (0, 0, 0.05), m.slabs, 0.01)
    box((1.78, 1.78, 0.05), (0, 0, 0.62), m.slabs, 0.012)
    box((0.62, 0.62, 0.03), (0, 0, 0.66), m.paint, 0.003)
    for a in (0, 90, 180, 270):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        slab([(0.1, 0), (0.29, 0), (0.29, 0.04), (0.15, 0.3), (0.1, 0.3)], [], 0.014, m.paint, (0, 0, 0.675), (90, 0, a), 0.002)
        for q in (-0.2, 0.2):
            lathe([(0, 0), (0.022, 0), (0.022, 0.05), (0, 0.055)], m.zinc, (0.24 * c - q * s, 0.24 * s + q * c, 0.675), steps=14)


def canopy_lamp(m):
    """A round floodlight that hangs under the truss; its glass is at z = 0."""
    lathe([(0, 0.004), (0.15, 0.004), (0.165, 0), (0.17, 0.03), (0.15, 0.12), (0.07, 0.2), (0.06, 0.26), (0, 0.27)], m.zinc, steps=44)
    lathe([(0, -0.001), (0.15, -0.001)], m.lens, steps=36)
    tube([(-0.17, 0, 0.05), (-0.19, 0, 0.2), (0, 0, 0.36), (0.19, 0, 0.2), (0.17, 0, 0.05)], 0.011, m.zinc)


def planter(m):
    """A low stone box with an old points lever on a bed of pebbles."""
    for s in (-1, 1):
        box((2.1, 0.17, 0.5), (0, s * 0.575, 0.15), m.slabs, 0.012)
        box((0.17, 1.0, 0.5), (s * 0.965, 0, 0.15), m.slabs, 0.012)
    box((1.8, 1.0, 0.1), (0, 0, 0.27), m.stone, 0)
    r = random.Random(11)
    for i in range(46):
        s = r.uniform(0.02, 0.05)
        lathe([(0, -s * 0.6), (s, 0), (0, s * 0.6)], m.stone, (r.uniform(-0.84, 0.84), r.uniform(-0.44, 0.44), 0.33), (r.uniform(-30, 30), r.uniform(-30, 30), r.uniform(0, 180)), 7)
    box((0.62, 0.16, 0.07), (0, 0, 0.36), m.black, 0.008)
    for y in (-0.05, 0.05):
        tube([(-0.26, y, 0.38), (-0.2, y, 0.7), (0.0, y, 0.92), (0.24, y, 0.98), (0.3, y, 0.92), (0.05, y, 0.4)], 0.017, m.black)
    rod(0.022, (-0.02, 0, 0.38), (0.42, 0, 1.28), m.black, 20)
    rod(0.028, (0.36, 0, 1.16), (0.46, 0, 1.36), m.bright, 20)
    rod(0.012, (0.1, 0.03, 0.56), (0.4, 0.03, 1.18), m.black, 12)


def cabinet(m):
    """The cream steel cupboard of the street lighting, with two doors and louvres."""
    box((1.05, 0.5, 0.18), (0, 0, 0.03), m.cement, 0.012)
    box((0.95, 0.42, 1.28), (0, 0, 0.76), m.paint, 0.01)
    slab([(-0.27, 0), (0.27, 0), (0.27, 0.03), (0, 0.075), (-0.27, 0.03)], [], 1.05, m.paint, (0, 0, 1.4), (90, 0, 90), 0.004)
    for s in (-1, 1):
        box((0.455, 0.014, 1.2), (s * 0.232, -0.214, 0.76), m.paint, 0.006)
        box((0.025, 0.03, 0.12), (s * 0.05, -0.232, 0.8), m.zinc, 0.005)
        for i in range(7):
            box((0.26, 0.018, 0.006), (s * 0.23, -0.226, 1.12 + i * 0.03), m.paint, 0, (32, 0, 0))
        for z in (0.3, 0.76, 1.22):
            rod(0.011, (s * 0.462, -0.22, z - 0.035), (s * 0.462, -0.22, z + 0.035), m.zinc, 12)
    slab([(-0.09, -0.07), (0.09, -0.07), (0, 0.09)], [], 0.004, m.yellow, (0.23, -0.224, 0.95), (90, 0, 0), 0)


def board_frame(m):
    """Frame of the blue information board, 1.7 by 2.3 m on two legs; the game adds the writing."""
    for s in (-1, 1):
        box((0.07, 0.07, 3.0), (s * 0.88, 0, 1.3), m.zinc, 0.006)
        box((0.26, 0.26, 0.3), (s * 0.88, 0, 0), m.cement, 0.012)
    box((1.72, 0.05, 2.34), (0, 0, 1.6), m.zinc, 0.006)
    for z in (0.41, 2.79):
        box((1.72, 0.09, 0.05), (0, 0, z), m.zinc, 0.006)


def high_mast(m):
    """A tall dark lighting mast on its bolted flange, 17 m, with a ring of floodlights."""
    lathe([(0, 0.32), (0.27, 0.32), (0.262, 1.0), (0.235, 5.7), (0.247, 5.7), (0.21, 11.4), (0.222, 11.4), (0.15, 17.0), (0, 17.02)], m.tar, steps=52)
    box((1.3, 1.3, 0.62), (0, 0, 0), m.cement, 0.03)
    lathe([(0, 0.31), (0.44, 0.31), (0.44, 0.345), (0, 0.345)], m.tar, steps=52)
    box((0.02, 0.2, 0.62), (0.262, 0, 1.1), m.tar, 0.004, (0, -1, 0))
    for k in range(12):
        a = TAU * k / 12
        c, s = math.cos(a), math.sin(a)
        lathe([(0, 0), (0.028, 0), (0.028, 0.05), (0.014, 0.05), (0.014, 0.1), (0, 0.1)], m.zinc, (0.37 * c, 0.37 * s, 0.345), steps=12)
        slab([(0.25, 0), (0.42, 0), (0.262, 0.26)], [], 0.012, m.tar, (0, 0, 0.345), (90, 0, math.degrees(a) + 15), 0)
    tube([(0.75 * math.cos(TAU * k / 24), 0.75 * math.sin(TAU * k / 24), 16.5) for k in range(24)], 0.035, m.zinc, True, False)
    for k in range(6):
        a = TAU * k / 6
        c, s = math.cos(a), math.sin(a)
        rod(0.022, (0.15 * c, 0.15 * s, 16.7), (0.75 * c, 0.75 * s, 16.5), m.zinc, 14)
        box((0.16, 0.42, 0.34), (0.92 * c, 0.92 * s, 16.36), m.black, 0.02, (0, 38, math.degrees(a)))
        box((0.012, 0.36, 0.28), (0.92 * c + 0.066 * c, 0.92 * s + 0.066 * s, 16.36 - 0.052), m.lens, 0.004, (0, 38, math.degrees(a)))


# ---------------------------------------------------------------- booking hall and doors

def counter(m, w=2.2):
    """One ticket window, 2.2 m wide: granite top, laminate front, glass in a steel frame with a hatch. Customers stand at -y, the glass is at y = 0."""
    box((w, 0.1, 0.98), (0, -0.04, 0.55), m.varnish, 0.004)
    for x in (-w / 3, 0, w / 3):
        box((w / 3 - 0.05, 0.02, 0.74), (x, -0.095, 0.58), m.wood_front, 0.006)
    box((w, 0.13, 0.12), (0, -0.05, 0.06), m.granite, 0.004)
    box((w, 0.62, 0.045), (0, -0.02, 1.045), m.granite, 0.008)
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        box((0.06, 0.07, 1.0), (x, 0, 1.56), m.bright, 0.004)
    for z in (1.085, 2.04):
        box((w, 0.07, 0.05), (0, 0, z), m.bright, 0.004)
    box((0.6, 0.05, 0.03), (0, -0.005, 1.33), m.bright, 0.004)
    for x in (-0.3, 0.3):
        box((0.03, 0.05, 0.23), (x, -0.005, 1.22), m.bright, 0.004)
    lathe([(0.07, -0.012), (0.115, -0.012), (0.118, 0), (0.115, 0.012), (0.07, 0.012), (0.07, -0.012)], m.bright, (0, 0, 1.62), (90, 0, 0), 44)
    for i in range(-2, 3):
        h = math.sqrt(max(0, 0.072 ** 2 - (i * 0.026) ** 2))
        rod(0.004, (i * 0.026, 0, 1.62 - h), (i * 0.026, 0, 1.62 + h), m.bright, 8)
    # The tray for the coins.
    lathe([(0, 0.004), (0.15, 0.004), (0.17, 0.02), (0.18, 0.02), (0.16, -0.004), (0, -0.004)], m.bright, (0, -0.06, 1.07), steps=40)


def balance(m):
    """The red weighing machine of the platforms: foot plate, slot, and a wheel behind glass. The front is at -y."""
    box((0.62, 0.52, 0.12), (0, -0.42, 0.06), m.black, 0.015)
    box((0.52, 0.4, 0.02), (0, -0.44, 0.13), m.checker, 0.004)
    box((0.62, 0.34, 1.5), (0, 0, 0.75), m.red, 0.03)
    box((0.44, 0.015, 0.5), (0, -0.172, 0.5), m.white, 0.01)
    lathe([(0, -0.17), (0.4, -0.17), (0.42, -0.14), (0.42, 0.14), (0.4, 0.17), (0, 0.17)], m.red, (0, 0, 1.78), (90, 0, 0), 60)
    lathe([(0.31, 0), (0.34, 0.012), (0.37, 0), (0.37, -0.01), (0.31, -0.01)], m.bright, (0, -0.172, 1.78), (90, 0, 0), 60)
    lathe([(0, 0), (0.31, 0)], m.dial, (0, -0.174, 1.78), (90, 0, 0), 60)
    for k in range(12):
        a = TAU * k / 12
        lathe([(0, 0.012), (0.013, 0.008), (0.018, 0), (0, 0)], m.lens, (0.392 * math.cos(a), -0.171, 1.78 + 0.392 * math.sin(a)), (90, 0, 0), 14)
    box((0.2, 0.03, 0.15), (0, -0.18, 1.18), m.bright, 0.008)
    box((0.006, 0.006, 0.045), (-0.04, -0.197, 1.2), m.dark, 0)
    box((0.16, 0.03, 0.07), (0, -0.18, 0.98), m.dark, 0.006)
    for x in (-0.24, 0.24):
        for y in (-0.1, 0.1):
            lathe([(0, 0), (0.03, 0), (0.03, 0.02), (0, 0.02)], m.rubber, (x, y, -0.005), steps=16)


def glass_leaf(m):
    """One leaf of a glazed door, 1 m wide and 2.2 m tall; hinged at x = 0."""
    slab(oblong(0.01, 0.01, 0.99, 2.19), [oblong(0.09, 0.2, 0.91, 0.98), oblong(0.09, 1.07, 0.91, 2.1)], 0.045, m.bright, (0, 0.022, 0), (90, 0, 0), 0.004)
    for lo, hi in ((0.2, 0.98), (1.07, 2.1)):
        box((0.83, 0.008, hi - lo + 0.01), (0.5, 0, (lo + hi) / 2), m.glass, 0)
    tube([(0.93, -0.02, 0.86), (0.93, -0.07, 0.88), (0.93, -0.07, 1.22), (0.93, -0.02, 1.24)], 0.012, m.bright)


def steel_door(m):
    """A closed steel door in its frame, 1.0 by 2.1 m, on a wall at y = 0."""
    sheet(oblong(-0.56, 0, 0.56, 2.17), [oblong(-0.5, 0.001, 0.5, 2.1)], 0.08, m.paint, 0.03, 0.005)
    box((0.99, 0.04, 2.09), (0, 0.02, 1.05), m.paint, 0.004)
    for z, h in ((0.55, 0.72), (1.5, 0.8)):
        sheet(oblong(-0.38, z - h / 2, 0.38, z + h / 2), [oblong(-0.34, z - h / 2 + 0.04, 0.34, z + h / 2 - 0.04)], 0.012, m.paint, 0.006, 0.003)
    box((0.03, 0.05, 0.18), (0.4, -0.01, 1.05), m.zinc, 0.006)
    rod(0.012, (0.3, -0.02, 1.25), (0.46, -0.02, 1.25), m.zinc, 14)


# ---------------------------------------------------------------- what people carry

def duffel(m):
    """A sports bag, along x."""
    lathe([(0, -0.29), (0.1, -0.288), (0.15, -0.25), (0.165, -0.12), (0.168, 0.12), (0.15, 0.25), (0.1, 0.288), (0, 0.29)], m.cloth[1], (0, 0, 0.16), (0, 90, 0), 44, wobble=lambda a, h: 0.05 * math.sin(a * 4 + h * 14))
    for x in (-0.13, 0.13):
        tube([(x, 0.172 * math.cos(TAU * k / 20), 0.16 + 0.172 * math.sin(TAU * k / 20)) for k in range(20)], 0.012, m.dark, True, False)
    for y in (-0.06, 0.06):
        tube([(-0.13, y, 0.32), (-0.1, y * 0.6, 0.42), (0.1, y * 0.6, 0.42), (0.13, y, 0.32)], 0.01, m.dark)
    box((0.42, 0.012, 0.006), (0, 0, 0.331), m.zinc, 0)


def rucksack(m):
    """A school or travel rucksack that stands; its straps are at +y."""
    slab(rounded(0.33, 0.48, 0.1, 0, 0.24), [], 0.2, m.cloth[0], (0, 0.1, 0), (90, 0, 0), 0.07)
    slab(rounded(0.26, 0.2, 0.05, 0, 0.14), [], 0.06, m.cloth[0], (0, -0.09, 0), (90, 0, 0), 0.025)
    tube([(-0.14, -0.085, 0.3), (-0.12, -0.1, 0.42), (0, -0.09, 0.465), (0.12, -0.1, 0.42), (0.14, -0.085, 0.3)], 0.005, m.dark)
    for x in (-0.09, 0.09):
        tube([(x, 0.1, 0.43), (x * 1.15, 0.17, 0.34), (x * 1.2, 0.17, 0.14), (x * 1.1, 0.1, 0.05)], 0.014, m.dark)
    tube([(-0.04, 0.05, 0.475), (0, 0.05, 0.53), (0.04, 0.05, 0.475)], 0.009, m.dark)


def bedroll(m):
    """A quilt rolled up and tied, along x."""
    spiral = [((0.02 + 0.0165 * k / 8) * math.cos(TAU * k / 16), (0.02 + 0.0165 * k / 8) * math.sin(TAU * k / 16)) for k in range(64)]
    lathe([(0, -0.31), (0.14, -0.315), (0.155, -0.29), (0.15, 0), (0.155, 0.29), (0.14, 0.315), (0, 0.31)], m.cloth[2], (0, 0, 0.155), (0, 90, 0), 40, wobble=lambda a, h: 0.03 * math.sin(a * 3 + h * 10))
    for s in (-1, 1):
        tube([(s * 0.318, x, 0.155 + z) for x, z in spiral], 0.006, m.cloth[3], smooth=False)
        tube([(s * 0.15, 0.158 * math.cos(TAU * k / 18), 0.155 + 0.158 * math.sin(TAU * k / 18)) for k in range(18)], 0.007, m.dark, True, False)


def bundle(m):
    """A full jute sack, tied at its neck, lying along x."""
    lathe([(0, -0.34), (0.1, -0.335), (0.17, -0.26), (0.185, -0.05), (0.17, 0.16), (0.09, 0.27), (0.045, 0.3), (0.075, 0.36), (0.085, 0.38), (0, 0.36)], m.jute, (0, 0, 0.165), (0, 90, 0), 44, wobble=lambda a, h: 0.06 * math.sin(a * 5 + h * 17) + 0.04 * math.sin(a * 2 - h * 9))
    tube([(0.297, 0.05 * math.cos(TAU * k / 14), 0.165 + 0.05 * math.sin(TAU * k / 14)) for k in range(14)], 0.008, m.cloth[2], True, False)


def make(out, px=4096, samples=12):
    lib = Library()
    m = Mats()
    add = lib.item
    add("sleeper", lambda: sleeper(m), 1.0, 0.1)
    add("stones", lambda: stones(m), 1.0, 0.3)
    add("mast-a", lambda: mast(m, 0.2), 0.45, 0.2)
    add("mast-b", lambda: mast(m, -0.2), 0.45, 0.2)
    add("boom", lambda: boom(m), 0.5, 0.35)
    add("hanger", lambda: hanger(m), 0.45, 0.2)
    add("signal", lambda: signal(m), 0.6, 0.15)
    add("buffer-stop", lambda: buffer_stop(m), 0.7, 0.2)
    add("barrier", lambda: barrier(m), 0.8, 0.2)
    add("arm", lambda: arm(m), 0.5, 0.2)
    add("warner", lambda: warner(m), 0.6, 0.15)
    add("wing", lambda: wing(m), 0.6, 0.2)
    add("gable", lambda: gable(m), 0.6, 0.25)
    add("tin-up", lambda: tin(m, 7.4, 0.16, 3.93, False), 0.45, 0.35)
    add("tin-down", lambda: tin(m, 7.2, 0.2, 4.4, True), 0.45, 0.35)
    add("tube-long", lambda: tubelight(m), 0.6, 0.3)
    add("fan", lambda: fan(m), 0.6, 0.25)
    add("lamppost", lambda: lamppost(m), 0.6, 0.2)
    add("bench-steel", lambda: bench(m), 1.0, 0.12)
    add("bench-slats", lambda: bench_slats(m), 1.0, 0.15)
    add("bench-stone", lambda: bench_stone(m), 0.9, 0.3)
    add("taps", lambda: booth(m), 0.8, 0.15)
    add("bins", lambda: bins(m), 0.9, 0.12)
    add("barrow", lambda: barrow(m, False), 0.9, 0.12)
    add("barrow-full", lambda: barrow(m, True), 0.8, 0.12)
    add("buckets", lambda: buckets(m), 0.9, 0.12)
    add("nameframe", lambda: nameframe(m), 0.7, 0.4)
    add("screenbox", lambda: screenbox(m), 0.6, 0.5)
    add("fence", lambda: fence(m), 0.7, 0.2)
    add("handrail", lambda: handrail(m), 0.8, 0.25)
    add("truss", lambda: truss(m), 0.55, 0.2)
    add("deck", lambda: deck(m), 0.5, 0.35)
    add("flight", lambda: flight(m), 0.5, 0.2)
    add("landing", lambda: landing(m), 0.5, 0.3)
    add("column", lambda: column(m), 0.6, 1)
    add("footing", lambda: footing(m), 0.6, 0.2)
    add("window-barred", lambda: window(m, 1.5, 1.4, 2, True), 0.8, 0.2)
    add("window-wide", lambda: window(m, 2.6, 1.3, 3, False), 0.7, 0.4)
    add("window-tall", lambda: window(m, 2.1, 2.25, 2, False), 0.7, 0.4)
    add("airunit", lambda: airunit(m), 0.8, 0.4)
    add("pipe", lambda: pipe(m), 0.6, 0.3)
    add("bollard", lambda: globe(m), 0.9, 0.2)
    add("flare", lambda: flare(m), 0.8, 0.2)
    add("hook-lamp", lambda: hook_lamp(m), 0.7, 0.15)
    add("kerbstone", lambda: kerbstone(m), 0.9, 0.3)
    add("railing", lambda: railing(m), 0.6, 0.15)
    add("pillar", lambda: pillar(m), 0.6, 0.4)
    add("slotted", lambda: slotted(m), 0.6, 0.3)
    add("pedestal", lambda: pedestal(m), 0.7, 0.2)
    add("canopy-lamp", lambda: canopy_lamp(m), 0.6, 0.15)
    add("planter", lambda: planter(m), 0.8, 0.12)
    add("cabinet", lambda: cabinet(m), 0.9, 0.12)
    add("board-frame", lambda: board_frame(m), 0.5, 0.35)
    add("high-mast", lambda: high_mast(m), 0.35, 0.15)
    add("counter", lambda: counter(m), 0.9, 0.2)
    add("weigh-wheel", lambda: balance(m), 0.9, 0.12)
    add("glass-leaf", lambda: glass_leaf(m), 0.7, 0.3)
    add("steel-door", lambda: steel_door(m), 0.7, 0.3)
    add("duffel", lambda: duffel(m), 0.9, 0.12)
    add("rucksack", lambda: rucksack(m), 0.9, 0.12)
    add("bedroll", lambda: bedroll(m), 0.9, 0.12)
    add("bundle", lambda: bundle(m), 0.9, 0.15)
    lib.make(out, "station", px, samples)

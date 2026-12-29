"""The floors and materials inside the houses: one picture for each floor, and a strip of squares for the materials.

A floor has its own colours; stuff.jpg is grey around the middle, as the game paints it. The facts hold two slopes and the roughness.
"""
import numpy as np

from surfaces import blur, clouds, even, grey, read, write

FLOORS = "cement tiles mosaic marble red mud wood carpet plaster".split()
STUFF = "paint wood steel cloth card stone brass".split()


def size(px, n):
    """A picture of any shape as a square of n pixels."""
    h, w = px.shape[:2]
    if h != w or h % n:
        m = n * max(1, min(h, w) // n)
        px = px[(np.arange(m) * h // m)[:, None], np.arange(m) * w // m]
    k = px.shape[0] // n
    return px.reshape(n, k, n, k, -1).mean((1, 3)) if k > 1 else px


def slopes(h, power):
    """Two slopes of a height that repeats without a seam."""
    h = h[..., 0]
    dx, dy = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * power, (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * power
    return np.stack([0.5 + dx, 0.5 + dy], -1)


def photo(name, n):
    """Colour, slopes and roughness of a photographed surface."""
    return size(read(name), n), size(read(name, "nor_gl"), n)[..., :2], size(read(name, "Rough"), n)[..., :1]


def norm(px, spread=1.0):
    return (px - px.mean()) / px.std() * spread


def grid(n, count, gap):
    """Distance to the joints between tiles, 0 in a joint and 1 on a tile, and the number of each tile."""
    x = np.arange(n) / n * count
    d = np.minimum(x % 1, 1 - x % 1)
    line = np.clip(d / (gap * count) - 0.6, 0, 1)
    way = np.minimum(line[None, :], line[:, None])[..., None]
    cell = np.floor(x).astype(int)
    return way, cell[:, None] * count + cell[None, :]


def chips(n, count, seed):
    """Stone chips: the number of the nearest point, and how far the next one is behind it."""
    r = np.random.default_rng(seed)
    at = r.random((count, 2))
    side = int(np.sqrt(count) / 2)
    table = [[[] for _ in range(side)] for _ in range(side)]
    for i, (y, x) in enumerate(at):
        table[int(y * side)][int(x * side)].append(i)
    y, x = np.mgrid[0:n, 0:n] / n
    near, second, who = np.full((n, n), 9.0), np.full((n, n), 9.0), np.zeros((n, n), int)
    k = n // side
    for a in range(side):
        for b in range(side):
            block = np.s_[a * n // side:(a + 1) * n // side, b * n // side:(b + 1) * n // side]
            for da in (-1, 0, 1):
                for db in (-1, 0, 1):
                    for i in table[(a + da) % side][(b + db) % side]:
                        dy, dx = np.abs(y[block] - at[i, 0]), np.abs(x[block] - at[i, 1])
                        d = np.hypot(np.minimum(dy, 1 - dy), np.minimum(dx, 1 - dx))
                        closer = d < near[block]
                        second[block] = np.where(closer, near[block], np.minimum(second[block], d))
                        who[block] = np.where(closer, i, who[block])
                        near[block] = np.where(closer, d, near[block])
    return who, second - near


def scuffs(n, seed, count, long=0.12):
    """Fine scratches of shoes and furniture."""
    r = np.random.default_rng(seed)
    px = np.zeros((n, n))
    for _ in range(count):
        x, y, a, c = *r.random(2) * n, r.random() * np.pi, r.normal() * 0.004
        for _ in range(int(r.random() * long * n * 2)):
            px[int(y) % n, int(x) % n] += 0.5
            x, y, a = x + np.cos(a) * 0.7, y + np.sin(a) * 0.7, a + c
    return np.clip(blur(px[..., None], 0.7), 0, 1)


def floor(kind, n):
    worn = norm(even(grey(size(read("dirty_concrete"), n)), 0.5, 0.15, 90, 0.7))
    cloud = clouds(n, 11, 1.6) - 0.5
    scratch = scuffs(n, 3, 260)
    rgb = lambda *c: np.asarray(c, np.float32)
    if kind == "cement":
        c, s, q = photo("concrete_floor_worn_001", n)
        c = 0.5 + norm(grey(c), 0.036) + worn * 0.022 + cloud * 0.11
        return c * rgb(1.08, 1.03, 0.95), s, 0.62 + worn * 0.05 - cloud * 0.3
    if kind == "tiles":
        way, cell = grid(n, 4, 0.0016)
        r = np.random.default_rng(2)
        vein = norm(blur(clouds(n, 21, 1.2), 1.5))
        c = 0.84 + r.normal(size=16)[cell][..., None] * 0.012 + vein * 0.012 - np.clip(worn, 0, 3) * 0.022 + cloud * 0.05 - scratch * 0.05
        c = c * rgb(1.0, 0.975, 0.925)
        c = np.where(way < 1, c * way + rgb(0.42, 0.385, 0.33) * (1 - way), c)
        return c, slopes(blur(way, 1.2), 0.5) + (r.normal(size=(16, 2)) * 0.008)[cell], 0.16 + (1 - way) * 0.6 + np.clip(worn, 0, 3) * 0.07 + scratch * 0.2
    if kind == "mosaic":
        who, edge = chips(n, 5200, 4)
        r = np.random.default_rng(6)
        stones = np.array([[0.74, 0.7, 0.62], [0.82, 0.79, 0.72], [0.36, 0.19, 0.14], [0.2, 0.2, 0.19], [0.56, 0.42, 0.28], [0.33, 0.37, 0.32], [0.66, 0.6, 0.52]])
        pick = r.choice(7, 5200, p=[0.3, 0.24, 0.12, 0.08, 0.1, 0.06, 0.1])
        big = r.random(5200) < 0.75
        joint = (np.clip(edge / 0.0032, 0, 1) * big[who])[..., None]
        c = stones[pick][who] * (1 + r.normal(size=5200)[who] * 0.07)[..., None] * joint + rgb(0.63, 0.58, 0.49) * (1 - joint)
        way, _ = grid(n, 8, 0.0011)
        c = c * (0.72 + 0.28 * way) * (1 + worn * 0.03 + cloud * 0.2)
        return c, slopes(blur(way, 1.0), 0.35), 0.3 + np.clip(worn, 0, 3) * 0.08 + (1 - way) * 0.3
    if kind == "marble":
        wave = clouds(n, 31, 1.5) - 0.5
        veins = 0
        for seed, much in ((41, 1.0), (42, 0.6), (43, 0.35)):
            v = clouds(n, seed, 1.75) - 0.5
            veins = veins + much * np.exp(-np.abs(v + wave * 0.2) * 46)
        way, cell = grid(n, 2, 0.0009)
        c = 0.86 - veins * 0.2 + cloud * 0.1 - np.clip(worn, 0, 3) * 0.018
        c = c * rgb(1.0, 0.985, 0.955) * (0.6 + 0.4 * way)
        return c, slopes(blur(way, 1.0), 0.3), 0.13 + np.clip(worn, 0, 3) * 0.07 + (1 - way) * 0.4
    if kind == "red":
        c, s, q = photo("concrete_floor_worn_001", n)
        shade = 1 + norm(grey(c), 0.07) + worn * 0.08 + cloud * 0.55
        return np.clip(rgb(0.42, 0.135, 0.095) * shade + scratch * 0.05, 0, 1), s, 0.34 + worn * 0.07 - cloud * 0.3
    if kind == "mud":
        c, s, q = photo("clay_floor_001", n)
        return even(c, (0.52, 0.41, 0.29), 0.05, 60, 0.5) + worn * 0.02, s, np.full((n, n, 1), 0.95)
    if kind == "wood":
        c, s, q = photo("wood_floor_worn", n)
        return np.clip(c * rgb(0.72, 0.75, 0.8) * (1 + worn * 0.07), 0, 1), s, 0.5 + worn * 0.08
    if kind == "carpet":
        y, x = np.mgrid[0:n, 0:n] / n
        knot = (np.sin(x * np.pi * 256) * np.sin(y * np.pi * 256))[..., None]
        fluff = norm(clouds(n, 51, 0.4))
        u, v = np.abs((x * 4) % 1 - 0.5), np.abs((y * 4) % 1 - 0.5)
        star = np.maximum(u, v) + 0.35 * np.minimum(u, v)
        c = np.where((u + v < 0.2)[..., None], rgb(0.62, 0.48, 0.26), rgb(0.4, 0.09, 0.1))
        c = np.where(((star > 0.38) & (star < 0.42))[..., None], rgb(0.62, 0.48, 0.26), c)
        c = np.where((star >= 0.5)[..., None], rgb(0.09, 0.11, 0.2), c)
        return np.clip(c * (0.9 + 0.09 * knot + fluff * 0.09 + worn * 0.05), 0, 1), slopes(blur(knot + fluff, 0.6), 0.08), np.full((n, n, 1), 0.98)
    # Walls and ceilings: distemper on plaster, white, as the game gives the colour.
    c, s, q = photo("painted_plaster_wall", n)
    c = 0.8 + norm(even(grey(c), 0.5, 0.1, 60, 0.3), 0.02) + cloud * 0.045 - np.clip(norm(clouds(n, 61, 1.9)), 0, 3) * 0.02
    return np.clip(c * rgb(1.0, 0.993, 0.975), 0, 1), s, 0.88 + cloud * 0.1


def stuff(kind, n):
    worn = norm(even(grey(size(read("dirty_concrete"), n)), 0.5, 0.15, 60, 0.6))
    one = np.ones((n, n, 1), np.float32)
    if kind == "wood":
        c, s, q = photo("plywood", n)
        fine = norm(grey(c))
        return np.clip(0.5 + fine * np.asarray((0.05, 0.056, 0.062)) + worn * 0.018, 0, 1), s, 0.52 - fine * 0.05
    if kind in ("steel", "brass"):
        r = np.random.default_rng(8)
        lines = norm(blur(np.repeat(r.normal(size=(n, 1, 1)), n, 1) + r.normal(size=(n, n, 1)) * 0.5, 0.6))
        spots = np.clip(worn - 0.6, 0, 3)
        c = 0.5 + lines * 0.018 - spots * (0.07 if kind == "steel" else 0.12)
        return np.repeat(c, 3, 2), slopes(lines, 0.012), 0.3 + spots * 0.18 + lines * 0.03
    if kind == "cloth":
        c, s, q = photo("terry_cloth", n)
        h = norm(grey(c))
        return np.repeat(0.5 + h * 0.06 + worn * 0.012, 3, 2), s, one * 0.96
    if kind == "card":
        fibre = norm(clouds(n, 71, 0.7))
        return np.repeat(0.5 + fibre * 0.018 + worn * 0.02, 3, 2), slopes(fibre, 0.03), one * 0.86
    if kind == "stone":
        c, s, q = photo("concrete_floor_worn_001", n)
        return np.repeat(0.5 + norm(grey(c), 0.05) + worn * 0.03, 3, 2), s, 0.42 + worn * 0.06
    # Enamel paint: brush marks, chips and the grey of many hands.
    r = np.random.default_rng(9)
    brush = norm(blur(np.repeat(r.normal(size=(n, 1, 1)), n, 1) + clouds(n, 81, 1.0) * 3, 1.0))
    return np.repeat(np.clip(0.5 + brush * 0.012 - np.clip(worn, 0, 3) * 0.035, 0, 1), 3, 2), slopes(brush, 0.03), 0.42 + np.clip(worn, 0, 3) * 0.1


def grown(draw, k, n):
    c, s, q = draw(k, n)
    return np.clip(np.broadcast_to(c, (n, n, 3)), 0, 1), np.concatenate([np.clip(s, 0, 1), np.clip(np.broadcast_to(q, (n, n, 1)), 0.05, 1)], -1)


def make(out, px=1024):
    for kind in FLOORS:
        color, facts = grown(floor, kind, px)
        write(color, out / f"floor-{kind}.jpg", 84)
        write(facts, out / f"floor-{kind}-facts.jpg", 82)
        print("ROOMS", kind, flush=True)
    # The first material ends up at the top of the strip.
    parts = [grown(stuff, kind, px // 2) for kind in STUFF[::-1]]
    write(np.concatenate([c for c, _ in parts]), out / "stuff.jpg", 84)
    write(np.concatenate([f for _, f in parts]), out / "stuff-facts.jpg", 82)
    print("ROOMS stuff", flush=True)

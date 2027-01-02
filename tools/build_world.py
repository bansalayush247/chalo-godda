"""Turns open map data for Godda into public/world. Usage: build_world.py <raw_dir> <out_dir>"""
import collections, json, math, os, sys, re
import duckdb, numpy as np, shapely
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage
from scipy.spatial import cKDTree
from shapely import affinity, ops, wkt
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree

RAW, OUT = sys.argv[1:3]
LAT0, LON0, KX, KZ = 24.82938, 87.21476, 101088.9, 110770.7
X0, X1, Z0, Z1, STEP = -5000, 5000, -4480, 5720, 10
NX, NZ = (X1 - X0) // STEP + 1, (Z1 - Z0) // STEP + 1
loc = lambda lon, lat: ((lon - LON0) * KX, -(lat - LAT0) * KZ)
inb = lambda x, z: X0 < x < X1 and Z0 < z < Z1
R = np.random.default_rng(814133)
os.makedirs(OUT, exist_ok=True)
gx, gz = np.meshgrid(np.arange(NX) * STEP + X0, np.arange(NZ) * STEP + Z0)
lon, lat = gx / KX + LON0, -gz / KZ + LAT0
GP = np.c_[gx.ravel(), gz.ravel()]


def sample(path, px, py, order):
    f = np.load(path)
    a, t = f['a'], f['tr']
    c, r = (px - t[2]) / t[0] - 0.5, (py - t[5]) / t[4] - 0.5
    one = lambda b: ndimage.map_coordinates(b.astype('f4'), [r, c], order=order, mode='nearest')
    return np.stack([one(b) for b in a]) if a.ndim == 3 else one(a)


f = np.load(f'{RAW}/dem.npz')
dem = ndimage.gaussian_filter(ndimage.grey_opening(f['a'][0], size=3), 2.2)
t = f['tr']
H = ndimage.map_coordinates(dem, [(lat - t[5]) / t[4] - 0.5, (lon - t[2]) / t[0] - 0.5], order=3, mode='nearest')
cover = np.round(sample(f'{RAW}/wc.npz', lon, lat, 0)).astype('u1')
ux, uy = Transformer.from_crs('EPSG:4326', 'EPSG:32645', always_xy=True).transform(lon, lat)
tci = next(p for p in sorted(os.listdir(RAW)) if p.startswith('tci_'))
rgb = np.clip(sample(f'{RAW}/{tci}', ux, uy, 1), 0, 255).astype('u1').transpose(1, 2, 0)
Image.fromarray(rgb).save(f'{OUT}/ground.png', optimize=True)

d = json.load(open(f'{RAW}/osm.json'))['elements']
N = {e['id']: loc(e['lon'], e['lat']) for e in d if e['type'] == 'node'}
ways = [e for e in d if e['type'] == 'way']
line = lambda e: [N[n] for n in e['nodes'] if n in N]
# What was built after the map was drawn: the bypass and the earthwork for the next railway, traced from satellite pictures of December 2026.
NEW = json.load(open(f'{RAW}/changes.json'))


def bypass():
    """Adds the four-lane bypass to the map, with a junction wherever a mapped road crosses it."""
    old = [e for e in ways if e.get('tags', {}).get('highway')]
    trace = LineString(np.reshape(NEW['bypass'], (-1, 2)))
    nh = [e for e in old if e['tags'].get('ref') == 'NH133']
    south = [(trace.project(q), q) for e in nh for q in shapely.get_parts(trace.intersection(LineString(line(e)))) if q.geom_type == 'Point']
    trace = ops.substring(trace, 0, min(south, key=lambda v: v[0])[0])
    stops, k = [(0, None), (trace.length, None)], 10**12
    for e in old:
        for q in shapely.get_parts(trace.intersection(LineString(line(e)).buffer(0.01) if e in nh else LineString(line(e)))):
            if q.is_empty:
                continue
            c = q.centroid
            k += 1
            N[k] = (c.x, c.y)
            own = [n for n in e['nodes'] if n in N]
            run = LineString(line(e)).project(c)
            at = next((i for i in range(1, len(own)) if LineString([N[n] for n in own[:i + 1]]).length >= run - 1e-6), len(own) - 1)
            e['nodes'] = own[:at] + [k] + own[at:]
            stops.append((trace.project(c), k))
    for q in trace.segmentize(40).coords:
        if all(abs(trace.project(Point(q)) - s) > 12 for s, _ in stops):
            k += 1
            N[k] = q
            stops.append((trace.project(Point(q)), k))
    k += 1
    N[k] = trace.coords[0]
    row = [n or k for s, n in sorted(stops, key=lambda v: v[0]) if n or s == 0]
    ways.append({'type': 'way', 'id': k + 1, 'nodes': row, 'tags': {'highway': 'trunk', 'ref': 'NH133', 'name': 'Godda Bypass'}})
    return trace


BYPASS = bypass()
flat = lambda p, k=1: [round(float(v), k) for q in p for v in q]


def hgt(x, z):
    a, b = min(max((x - X0) / STEP, 0), NX - 1.001), min(max((z - Z0) / STEP, 0), NZ - 1.001)
    i, j = int(a), int(b)
    a, b = a - i, b - j
    return float((H[j, i] * (1 - a) + H[j, i + 1] * a) * (1 - b) + (H[j + 1, i] * (1 - a) + H[j + 1, i + 1] * a) * b)


def runs(p):
    cur = []
    for q in p + [(1e9, 1e9)]:
        if inb(*q):
            cur.append(q)
        else:
            if len(cur) > 1:
                yield cur
            cur = []


rails = [{'bridge': e['tags'].get('bridge') == 'yes', 'p': r} for e in ways if e.get('tags', {}).get('railway') == 'rail' for r in runs(line(e))]
rp = [np.array(LineString(r['p']).segmentize(6).coords) for r in rails]
P = np.vstack(rp)
kt = cKDTree(P)
prof = np.array([hgt(*q) for q in P])
prof = np.array([prof[i].mean() for i in kt.query_ball_point(P, 180)])
dist, i = kt.query(GP, distance_upper_bound=46)
ok = np.isfinite(dist)
w = np.clip((46 - dist[ok]) / 30, 0, 1)
h = H.ravel().copy()
h[ok] = h[ok] * (1 - w) + (prof[i[ok]] + 0.6) * w
H = h.reshape(H.shape)


def bank(way, top, slope, up):
    """Builds an even earth bank under a line: so wide on top, so wide on each side, so high above the fields."""
    global H
    P_ = np.array(way.segmentize(6).coords)
    k_ = cKDTree(P_)
    y = np.array([hgt(*q) for q in P_])
    y = np.array([y[i].mean() for i in k_.query_ball_point(P_, 130)]) + up
    d_, i_ = k_.query(GP, distance_upper_bound=top + slope)
    on = np.isfinite(d_)
    w_ = np.clip((top + slope - d_[on]) / slope, 0, 1)
    h_ = H.ravel().copy()
    h_[on] = h_[on] * (1 - w_) + y[i_[on]] * w_
    H = h_.reshape(H.shape)


bank(BYPASS, 15, 24, 0.9)
MOUND = [LineString(np.reshape(p, (-1, 2))) for p in NEW['embankment']]
# Roads and tracks keep their way through the unfinished railway bank.
gates = unary_union([LineString(line(e)).buffer(22) for e in ways if e.get('tags', {}).get('highway') and len(line(e)) > 1])
for m in MOUND:
    for part in shapely.get_parts(m.difference(gates)):
        if part.length > 40:
            bank(part, 6, 14, 2.6)

water, rings = [], []
for e in ways:
    tg = e.get('tags', {})
    r = line(e)
    if tg.get('natural') == 'water' and len(r) > 3 and all(inb(*q) for q in r):
        r = r[:-1] if r[0] == r[-1] else r
        rings.append(r)
        water.append({'id': len(water), 'name': tg.get('name', ''), 'y': round(min(hgt(*q) for q in r) - 0.5, 2), 'pts': flat(r)})
# The height map is flat across water, so each pond gets a bed. Its drawn sheet runs a little under the bank and leaves no gap at the edge.
GRID = shapely.points(GP)
for q in water:
    ring = Polygon(np.reshape(q['pts'], (-1, 2))).buffer(0)
    at = np.nonzero(shapely.contains(ring, GRID))[0]
    bed = q['y'] - 0.7 - np.minimum(1.3, shapely.distance(ring.boundary, GRID[at]) * 0.06)
    H.ravel()[at] = np.minimum(H.ravel()[at], bed)
    q['sheet'] = flat(list(ring.buffer(6, quad_segs=2).simplify(0.6).exterior.coords)[:-1])
rivers, rd = [], np.full(H.shape, 1e9)
for e in ways:
    ww = e.get('tags', {}).get('waterway')
    if ww in ('river', 'canal', 'stream', 'drain'):
        wd = {'river': 24, 'canal': 6}.get(ww, 4)
        for r in runs(line(e)):
            r = list(LineString(r).segmentize(20).coords)
            q, _ = cKDTree(np.array(LineString(r).segmentize(5).coords)).query(GP, distance_upper_bound=60)
            rd = np.minimum(rd, q.reshape(H.shape) - wd / 2)
            ys = ndimage.gaussian_filter1d(np.array([hgt(*p) for p in r]), 4)
            rivers.append({'id': len(rivers), 'name': e['tags'].get('name', ''), 'w': wd, 'pts': flat(r), 'ys': [round(float(y) - 1.7, 2) for y in ys]})
H = H - 3.0 * np.clip((9 - rd) / 12, 0, 1)

W = dict(trunk=9.5, secondary=8, tertiary=7, unclassified=5.2, residential=4.6, living_street=4.2, service=4, track=3.2, path=1.8, steps=2)
hw = [(e, e['tags']['highway'].replace('_link', '')) for e in ways if e.get('tags', {}).get('highway', '').replace('_link', '') in W]
use = collections.Counter()
for e, c in hw:
    ns = e['nodes']
    use.update(ns[1:-1])
    use.update([ns[0], ns[0], ns[-1], ns[-1]])
roads, nid = [], {}
node = lambda n: nid.setdefault(n, len(nid))
for e, c in hw:
    cur, tg = [], e['tags']
    for n in e['nodes'] + [None]:
        good = n in N and inb(*N[n])
        if good:
            cur.append(n)
        if (not good or use[n] > 1) and len(cur) > 1:
            p = [N[k] for k in cur]
            roads.append({'id': len(roads), 'cls': c, 'w': 21 if tg.get('name') == 'Godda Bypass' else W[c], 'name': tg.get('name', ''), 'ref': tg.get('ref', ''), 'bridge': tg.get('bridge') == 'yes',
                          'a': node(cur[0]), 'b': node(cur[-1]), 'len': round(LineString(p).length, 1), 'p': p})
            cur = [n] if good else []
        elif not good:
            cur = []
adj = collections.defaultdict(list)
for r in roads:
    adj[r['a']].append(r['b'])
    adj[r['b']].append(r['a'])
seen, best = set(), set()
for s in list(adj):
    if s not in seen:
        comp, st = {s}, [s]
        while st:
            for m in adj[st.pop()]:
                if m not in comp:
                    comp.add(m)
                    st.append(m)
        seen |= comp
        best = max(best, comp, key=len)
pos = {v: N[k] for k, v in nid.items()}
nodes = [{'id': i, 'x': round(pos[i][0], 2), 'z': round(pos[i][1], 2), 'roads': []} for i in range(len(nid))]
for r in roads:
    r['main'] = r['a'] in best
    nodes[r['a']]['roads'].append(r['id'])
    if r['b'] != r['a']:
        nodes[r['b']]['roads'].append(r['id'])
RL = [LineString(r['p']) for r in roads]
RT = STRtree(RL)
RB = [l.buffer(r['w'] / 2 + 0.7, cap_style='flat') for l, r in zip(RL, roads)]
BT = STRtree(RB)
# The houses were drawn when the bypass was not there yet: they face and follow the older roads, which all come first.
OLD = next(i for i, r in enumerate(roads) if r['name'] == 'Godda Bypass')
assert all(r['name'] == 'Godda Bypass' for r in roads[OLD:])
RT0, BT0 = STRtree(RL[:OLD]), STRtree(RB[:OLD])
RAILB = unary_union([LineString(p).buffer(7) for p in rp])
WU = unary_union([Polygon(r).buffer(0) for r in rings])
shapely.prepare(RAILB)
shapely.prepare(WU)


def straightest(at, came, node_id, skip):
    """The road that carries on most directly past a junction."""
    best = None
    for k in nodes[node_id]['roads']:
        if k == skip:
            continue
        p = roads[k]['p'] if roads[k]['a'] == node_id else roads[k]['p'][::-1]
        a, b = np.subtract(at, came), np.subtract(p[1], p[0])
        c = float(a @ b / (np.hypot(*a) * np.hypot(*b) + 1e-9))
        if c > 0.5 and (best is None or c > best[0]):
            best = (c, p)
    return best[1] if best else None


cuts, decks, crossings = [], [], []
for r, l in zip(roads, RL):
    for q in rails:
        hit = l.intersection(LineString(q['p']))
        if hit.is_empty:
            continue
        c = hit if hit.geom_type == 'Point' else hit.centroid
        p = list(r['p'])
        if l.project(c) < 130 and (m := straightest(p[0], p[1], r['a'], r['id'])):
            p = m[::-1][:-1] + p
        if l.length - l.project(c) < 130 and (m := straightest(p[-1], p[-2], r['b'], r['id'])):
            p = p + m[1:]
        way = LineString(p)
        yr = float(prof[kt.query((c.x, c.y))[1]]) + 0.6
        kind = 'under' if q['bridge'] else 'over' if r['bridge'] else 'level'
        k = 1 if way.length < 1 else way.project(c)
        a, b = way.interpolate(max(0, k - 2)), way.interpolate(min(way.length, k + 2))
        crossings.append({'kind': kind, 'x': round(c.x, 2), 'z': round(c.y, 2), 'y': round(yr, 2), 'w': r['w'], 'dir': round(math.atan2(b.x - a.x, -(b.y - a.y)), 4), 'road': r['id']})
        if kind == 'level':
            continue
        far = shapely.points(GP[:, 0], GP[:, 1])
        near = np.nonzero(shapely.dwithin(way, far, 26))[0]
        s = np.abs(shapely.line_locate_point(way, far[near]) - k)
        off = shapely.distance(way, far[near])
        h = H.ravel().copy()
        if kind == 'under':
            y = yr - 4.4 + np.maximum(0, s - 10) * 0.085
            h[near] = np.minimum(h[near], y + np.maximum(0, off - 8) * 0.8)
        else:
            y = yr + 6.9 - np.maximum(0, s - 14) * 0.07
            clear = np.abs(cKDTree(np.array(LineString(q['p']).segmentize(3).coords)).query(GP[near])[0]) < 11
            h[near] = np.where(clear, h[near], np.maximum(h[near], y - np.maximum(0, off - 6) * 0.6))
            deck = [way.interpolate(max(0, min(way.length, k + v))) for v in (-24, -12, 0, 12, 24)]
            decks.append({'w': r['w'], 'pts': flat([(v.x, v.y) for v in deck], 2), 'ys': [round(yr + 6.9 - max(0, abs(v) - 14) * 0.07, 2) for v in (-24, -12, 0, 12, 24)]})
        H = h.reshape(H.shape)
        cuts.append(way.intersection(Point(c.x, c.y).buffer(50)).buffer(9) if kind == 'under' else way.intersection(Point(c.x, c.y).buffer(100)).buffer(8))
print('crossings', [(c['kind'], round(c['x']), round(c['z'])) for c in crossings])
CUT = unary_union(cuts)
# A road that meets a stream without a mapped bridge gets a small one, or it would run under water.
for r, way in zip(roads, RL):
    if r['bridge'] or r['cls'] in ('path', 'steps'):
        continue
    for v in rivers:
        for c in shapely.get_parts(way.intersection(LineString(np.reshape(v['pts'], (-1, 2))))):
            if c.geom_type != 'Point':
                continue
            k, half = way.project(c), v['w'] / 2 + 11
            a, b = way.interpolate(max(0, k - half)), way.interpolate(min(way.length, k + half))
            ya, yb = hgt(a.x, a.y), hgt(b.x, b.y)
            deck = [way.interpolate(max(0, min(way.length, k + t * half))) for t in (-1, -0.33, 0.33, 1)]
            decks.append({'w': r['w'], 'pts': flat([(q.x, q.y) for q in deck], 2), 'ys': [round(ya + (yb - ya) * t, 2) for t in (0, 0.33, 0.67, 1)]})
            print('small bridge', r['cls'], r['ref'] or r['name'], round(c.x), round(c.y))

con = duckdb.connect()
polys = []
WINGS = [((-764, 5320), (-711, 5283), 9.5), ((-764, 5320), (-761, 5388), 10.5), ((-764, 5320), (-836, 5298), 10)]
COLLECTORATE = unary_union([LineString(w[:2]).buffer(w[2], cap_style='flat') for w in WINGS] + [Point(-764, 5320).buffer(15, quad_segs=4)])
COLLECTORATE = Polygon(COLLECTORATE.exterior).simplify(0.3)
for (w_,) in con.execute(f"select wkt from '{RAW}/bld.parquet'").fetchall():
    g = wkt.loads(w_)
    for q in getattr(g, 'geoms', [g]):
        p = Polygon([loc(*c[:2]) for c in q.exterior.coords]).simplify(0.35)
        if p.is_valid and p.area >= 7 and inb(p.centroid.x, p.centroid.y):
            hit = BT0.query(p, predicate='intersects')
            if len(hit):
                s = p.difference(unary_union([RB[i] for i in hit]))
                s = max(getattr(s, 'geoms', [s]), key=lambda v: v.area) if not s.is_empty else s
                if s.area < max(7, p.area * 0.35):
                    continue
                p = Polygon(s.exterior).simplify(0.4)
            if p.geom_type == 'Polygon' and p.area >= 7 and not RAILB.intersects(p) and not WU.contains(p.centroid) and not COLLECTORATE.intersects(p):
                polys.append(p)
polys.append(COLLECTORATE)
C = np.array([(p.centroid.x, p.centroid.y) for p in polys])
dens = np.array([len(i) for i in cKDTree(C).query_ball_point(C, 60)])
FIRST = len(polys)

# Heights and newer houses, measured from space in 2022 and 2023: one point for every two metres.
seen = {k: v for k, v in np.load(f'{RAW}/built.npz').items()}
CELL = 2


def inside(p):
    """The points of the measured pictures within an outline, or the one nearest its middle."""
    x0, z0, x1, z1 = p.bounds
    i, j = np.meshgrid(np.arange(int((x0 - X0) // CELL), int((x1 - X0) // CELL) + 1), np.arange(int((z0 - Z0) // CELL), int((z1 - Z0) // CELL) + 1))
    i, j = np.clip(i.ravel(), 0, (X1 - X0) // CELL - 1), np.clip(j.ravel(), 0, (Z1 - Z0) // CELL - 1)
    on = shapely.contains_xy(p, i * CELL + X0 + 1, j * CELL + Z0 + 1)
    if not on.any():
        c = p.centroid
        return np.array([int(c.y - Z0) // CELL]), np.array([int(c.x - X0) // CELL])
    return j[on], i[on]


def floors(p):
    """Storeys of a house, or 0 where no picture shows one."""
    at = inside(p)
    if seen['any'][at].mean() < 15:
        return 0
    n = max(1, round((float(np.percentile(seen['high'][at], 80)) / 4 - 0.6) / 3.1))
    # Taller than anything in Godda, or as tall and thin as a tower: a mast or a tank stands beside the house.
    return 2 if n > 6 else min(n, 3) if p.area < 70 else n


# Open grounds and landmarks with models of their own: nothing is added there.
OPEN = {1266638158, 1266638159, 1266638171, 1054287155, 639059758, 549503264}
KEEP = unary_union([Polygon(line(e)).buffer(4) for e in ways if e['id'] in OPEN] + [COLLECTORATE.buffer(30)])


def newer():
    """Outlines of houses that stand in the pictures of both years but on no map, as rectangles of the right size, place and direction."""
    big = lambda a: ndimage.map_coordinates(a.astype('f4'), np.meshgrid(np.arange(Z1 - Z0) / CELL - 0.25, np.arange(X1 - X0) / CELL - 0.25, indexing='ij'), order=1, mode='nearest')
    known = Image.new('1', (X1 - X0, Z1 - Z0))
    pen = ImageDraw.Draw(known)
    for p in polys:
        pen.polygon([(x - X0, z - Z0) for x, z in p.buffer(1.5, join_style='mitre').exterior.coords], fill=1)
    free = ndimage.binary_opening((big(seen['sure']) > 45) & ~np.array(known), np.ones((4, 4)))
    lab, _ = ndimage.label(free)
    deep = ndimage.distance_transform_edt(free)
    peak = (deep == ndimage.maximum_filter(deep, size=11)) & (deep > 2.6)
    found = []
    for n, box in enumerate(ndimage.find_objects(lab), 1):
        at = np.argwhere(lab[box] == n)
        if len(at) < 24:
            continue
        tops = np.argwhere(peak[box] & (lab[box] == n))
        own = cKDTree(tops).query(at)[1] if len(at) > 230 and len(tops) > 1 else np.zeros(len(at), int)
        for t_ in np.unique(own):
            part = at[own == t_]
            if len(part) < 24:
                continue
            hull = shapely.multipoints(np.c_[part[:, 1] + box[1].start + X0 + 0.5, part[:, 0] + box[0].start + Z0 + 0.5]).minimum_rotated_rectangle.buffer(0.5, join_style='mitre')
            size = min(1, len(part) / hull.area)
            if size > 0.45:
                found.append(affinity.scale(hull, size ** 0.5, size ** 0.5))
    fits, old = [], STRtree(polys)
    around = STRtree(found)
    done = {}
    for i in sorted(range(len(found)), key=lambda i: -found[i].area):
        p = found[i]
        walls = [polys[j].buffer(0.5) for j in old.query(p.buffer(1), predicate='intersects')] + [done[j].buffer(0.5) for j in around.query(p.buffer(1)) if j in done] + [RB[j] for j in BT.query(p, predicate='intersects')]
        if walls:
            p = max(shapely.get_parts(p.difference(unary_union(walls))), key=lambda v: v.area, default=Polygon())
            p = Polygon(p.exterior).simplify(0.5) if p.geom_type == 'Polygon' and not p.is_empty else Polygon()
        if p.area < max(20, found[i].area * 0.5) or not p.is_valid or p.buffer(-1.3).is_empty or len(p.exterior.coords) > 12 or RAILB.intersects(p) or WU.intersects(p) or KEEP.intersects(p) or not inb(p.centroid.x, p.centroid.y):
            continue
        done[i] = p
        fits.append(p)
    return sorted(fits, key=lambda p: math.hypot(p.centroid.x, p.centroid.y))


road_ = unary_union(RB[OLD:]).buffer(1.5)
shapely.prepare(road_)
gone_ = [i for i, p in enumerate(polys) if road_.intersects(p)]
fresh = newer()
print('newer houses', len(fresh), 'gone under the bypass', len(gone_))
# Buildings are known by their number, so a newer house takes the number of one that is gone, and the rest follow at the end.
for i, p in zip(gone_, fresh[-len(gone_):]):
    polys[i] = p
polys += fresh[:-len(gone_)]
C = np.array([(p.centroid.x, p.centroid.y) for p in polys])
dens = np.r_[dens, [len(i) for i in cKDTree(C).query_ball_point(C[FIRST:], 60)]]
PT = STRtree(polys)

HI = {'hotel': 'होटल', 'bank': 'बैंक', 'school': 'स्कूल', 'public': 'पब्लिक', 'hospital': 'अस्पताल', 'mandir': 'मंदिर', 'durga': 'दुर्गा', 'kali': 'काली', 'shiv': 'शिव', 'college': 'कॉलेज', 'godda': 'गोड्डा', 'clinic': 'क्लिनिक', 'medical': 'मेडिकल', 'store': 'स्टोर', 'mobile': 'मोबाइल', 'chowk': 'चौक', 'market': 'मार्केट', 'hanuman': 'हनुमान', 'maa': 'माँ', 'shani': 'शनि', 'general': 'जनरल', 'hardware': 'हार्डवेयर', 'traders': 'ट्रेडर्स', 'state': 'स्टेट', 'india': 'इंडिया', 'of': 'ऑफ', 'high': 'हाई', 'sweets': 'स्वीट्स', 'corner': 'कॉर्नर', 'electronics': 'इलेक्ट्रॉनिक्स', 'police': 'पुलिस', 'station': 'स्टेशन', 'residency': 'रेसिडेंसी', 'centre': 'सेंटर', 'center': 'सेंटर', 'badi': 'बड़ी', 'park': 'पार्क', 'post': 'पोस्ट', 'office': 'ऑफिस', 'town': 'टाउन', 'guest': 'गेस्ट', 'house': 'हाउस', 'sadar': 'सदर', 'masjid': 'मस्जिद', 'nagar': 'नगर', 'thana': 'थाना', 'mahila': 'महिला', 'gandhi': 'गांधी', 'maidan': 'मैदान', 'dental': 'डेंटल', 'nursing': 'नर्सिंग', 'home': 'होम', 'saree': 'साड़ी', 'shop': 'शॉप', 'kitab': 'किताब', 'ghar': 'घर', 'punjab': 'पंजाब', 'national': 'नेशनल', 'central': 'सेंट्रल', 'baroda': 'बड़ौदा', 'enterprises': 'इंटरप्राइजेज'}
FIX = {'Kargil Chowk': 'कारगिल चौक', 'Mela Maidan': 'मेला मैदान', 'Gandhi Maidan': 'गांधी मैदान', 'Nahar Chowk': 'नहर चौक', 'Godda Railway Station': 'गोड्डा रेलवे स्टेशन', 'Sadar Hospital Godda': 'सदर अस्पताल, गोड्डा', 'Godda College': 'गोड्डा कॉलेज', 'Pani Tanki, Godda': 'पानी टंकी', 'Bajrangbali Chowk': 'बजरंगबली चौक', 'Godda Nagar Thana': 'गोड्डा नगर थाना', 'Badi Durga Mandir Godda': 'बड़ी दुर्गा मंदिर', 'Ratneswar Nath Dham Lake': 'रत्नेश्वर नाथ धाम', 'Shivpur Mandir': 'शिवपुर मंदिर', 'Godda Bus Station': 'गोड्डा बस अड्डा', 'Gorhi Pokhar': 'गोढ़ी पोखर', 'Bidyapati Bhawan': 'विद्यापति भवन', 'Sibpur': 'शिवपुर', 'Gāngta': 'गंगटा', 'Rautara': 'रौतारा', 'Garhi': 'गढ़ी', 'Bhatdiha': 'भतडीहा', 'Sarkanda': 'सरकंडा', 'Āsanbāni': 'आसनबनी',
       'New Collectorate, Godda': 'समाहरणालय, गोड्डा', 'Civil Court, Godda': 'व्यवहार न्यायालय, गोड्डा', 'Old Collectorate': 'पुराना समाहरणालय', 'Head Post Office': 'प्रधान डाकघर, गोड्डा', 'Godda Jail': 'मंडल कारा, गोड्डा', 'Maa Vaishnavi Durga Mandir': 'माँ वैष्णवी दुर्गा मंदिर', 'Jama Masjid': 'जामा मस्जिद', 'Eidgah': 'ईदगाह', "Muller's Tank": 'मूलर्स टैंक', 'Ratneshwar Nath Mandir, Shivpur': 'रत्नेश्वर नाथ मंदिर, शिवपुर', 'Sabzi Mandi': 'सब्जी मंडी', 'Godda Hatia': 'गोड्डा हटिया', 'Circuit House': 'परिसदन, गोड्डा', 'BSNL Telephone Exchange': 'बीएसएनएल टेलीफोन एक्सचेंज', 'Indoor Stadium': 'इंडोर स्टेडियम', 'Om Cinema': 'ओम सिनेमा', 'Public Library': 'सार्वजनिक पुस्तकालय', 'Government Bus Stand': 'सरकारी बस अड्डा', 'Private Bus Stand': 'प्राइवेट बस स्टैंड', 'Zila Parishad Bhawan': 'जिला परिषद भवन', 'Nagar Parishad': 'नगर परिषद, गोड्डा', 'Vikas Bhawan': 'विकास भवन', 'Godda High School': 'उच्च विद्यालय, गोड्डा', 'Gayatri Mandir': 'गायत्री मंदिर', 'Asanbani Chowk': 'आसनबनी चौक', 'Rautara Chowk': 'रौतारा चौक', 'Hatiya Chowk': 'हटिया चौक', 'Sarkanda Chowk': 'सरकंडा चौक', 'Ramnagar Chowk': 'रामनगर चौक', 'Kajhiya Bridge': 'कझिया पुल'}
# Public places from Wikimapia, OpenStreetMap, Overture and photo GPS tags; those known only from Wikimapia have no second source.
EXTRA = [('New Collectorate, Godda', 'office', -764, 5320), ('Civil Court, Godda', 'court', -16, 153), ('Old Collectorate', 'office', -268, 469), ('Head Post Office', 'post', 97, 70), ('Godda Jail', 'landmark', -77, 517), ('Maa Vaishnavi Durga Mandir', 'temple', -116, 2916), ('Jama Masjid', 'mosque', -176, 745), ('Eidgah', 'landmark', -361, 809), ("Muller's Tank", 'landmark', 339, 269), ('Ratneshwar Nath Mandir, Shivpur', 'temple', 328, -1001), ('Sabzi Mandi', 'landmark', -84, 376), ('Godda Hatia', 'landmark', 101, -518), ('Circuit House', 'office', -361, 3050), ('BSNL Telephone Exchange', 'office', -231, -54), ('Indoor Stadium', 'other', -194, -40), ('Om Cinema', 'other', -545, -293), ('Public Library', 'library', 60, -605), ('Government Bus Stand', 'landmark', -5, 317), ('Private Bus Stand', 'landmark', -144, 582), ('Zila Parishad Bhawan', 'office', -278, 167), ('Nagar Parishad', 'office', -204, 190), ('Vikas Bhawan', 'office', -235, 301), ('Godda High School', 'school', -279, -205), ('Gayatri Mandir', 'temple', -502, 1551), ('Asanbani Chowk', 'chowk', -211, 729), ('Rautara Chowk', 'chowk', -158, -1298), ('Hatiya Chowk', 'chowk', 89, -562), ('Sarkanda Chowk', 'chowk', -135, 2343), ('Ramnagar Chowk', 'chowk', -1673, -487), ('Kajhiya Bridge', 'landmark', 413, -1674)]


def hindi(n):
    if n in FIX or any('\u0900' <= c <= '\u097f' for c in n):
        return FIX.get(n, n)
    w_ = [HI.get(x.strip('.,()').lower()) for x in n.split() if x.strip('.,()-&')]
    return ' '.join(w_) if w_ and all(w_) else ''


CAT = [('hotel', 'hotel'), ('lodging', 'hotel'), ('resort', 'hotel'), ('bank', 'bank'), ('atm', 'bank'), ('dental', 'clinic'), ('pharmacy', 'clinic'), ('diagnostics', 'clinic'), ('health_care', 'clinic'), ('hospital', 'hospital'), ('restaurant', 'food'), ('eatery', 'food'), ('cafe', 'food'), ('food', 'food'), ('farm', 'food'), ('hindu', 'temple'), ('muslim', 'mosque'), ('christian', 'church'), ('police', 'police'), ('gas_station', 'fuel'), ('fueling', 'fuel'), ('college', 'college'), ('school', 'school'), ('education', 'school'), ('learning', 'school'), ('park', 'park'), ('historic', 'landmark'), ('monument', 'chowk'), ('government', 'office'), ('shipping', 'office'), ('store', 'shop'), ('dealer', 'shop'), ('automotive', 'shop'), ('beauty', 'shop'), ('printing', 'shop'), ('financial', 'office')]
KIND = dict(shop='shop', food='shop', hotel='hotel', bank='bank', school='school', college='school', hospital='hospital', clinic='shop', temple='temple', mosque='mosque', church='church', station='office', office='office', police='police', fuel='fuel', court='office', post='office', library='office')
BAD = ('jharkhandi', 'mahato', 'meri jan', 'यादव', 'दादा', 'मैं हूँ', 'mausam', 'godda city', 'radio', 'vidhan', 'c cid')
cand = [(*e, 0.99, None) for e in EXTRA]
for e in d:
    tg = e.get('tags', {})
    n = tg.get('name', '')
    if not n or ('highway' in tg and 'junction' not in tg) or tg.get('railway') == 'rail' or 'power' in tg or 'waterway' in tg or tg.get('place') == 'town' or tg.get('public_transport') or tg.get('railway') == 'station':
        continue
    x, z = N[e['id']] if e['type'] == 'node' else np.mean(line(e), 0) if e['type'] == 'way' else (1e9, 1e9)
    a = tg.get('amenity', '')
    c = 'chowk' if 'junction' in tg else 'locality' if tg.get('place') else 'park' if tg.get('landuse') else {'hospital': 'hospital', 'clinic': 'clinic', 'doctors': 'clinic', 'dentist': 'clinic', 'place_of_worship': 'temple'}.get(a, 'shop' if 'shop' in tg else 'landmark' if 'man_made' in tg else 'office' if 'office' in tg else 'other')
    if tg.get('building') == 'train_station':
        c, n = 'station', 'Godda Railway Station'
    cand.append((n, c, float(x), float(z), 1.0, None))
rows = con.execute(f"select names.primary, basic_category, confidence, wkt, coalesce(addresses[1].freeform, '') from '{RAW}/places.parquet' where names.primary is not null").fetchall()
xy = lambda g: [float(v) for v in g[g.index('(') + 1:-1].split()]
dup = collections.Counter(tuple(np.round(xy(r[3]), 4)) for r in rows)
for n, b, cf, g, said in rows:
    n = n.split(' Director ')[0]
    if b == 'financial_service':
        n = n.split(' - ')[0].split(' | ')[0]
    if b == 'media_service' or 'railway station' in n.lower():
        continue
    if dup[tuple(np.round(xy(g), 4))] < 4 and cf >= 0.42 and not any(q in n.lower() for q in BAD) and all(ord(c) < 0x2000 for c in n):
        cand.append((n[:44].strip(), next((v for k, v in CAT if k in (b or '')), 'other'), *loc(*xy(g)), cf, said))
TOP = ('New Collectorate, Godda', 'Kargil Chowk', 'Mela Maidan', 'Godda Railway Station', 'Sadar Hospital Godda', 'Godda College', 'Pani Tanki, Godda', 'Gandhi Maidan', 'Nahar Chowk')
places, names, sign, forced = [], [], {}, {}
for n, c, x, z, cf, said in sorted(cand, key=lambda v: (v[0] not in TOP, -v[4])):
    if n.startswith('Dr') or ' Dr' in n:
        n, c = 'Clinic', 'clinic'
    if not inb(x, z) or any(m == n and abs(x - a) + abs(z - b) < (30 if n == 'Clinic' else 260) for m, a, b in names):
        continue
    names.append((n, x, z))
    bi, q = -1, Point(x, z)
    if c not in ('chowk', 'locality', 'park', 'landmark'):
        free = [i for i in PT.query(q.buffer(38)) if i < FIRST and i not in sign and polys[i].area > 18 and polys[i].distance(q) < 38]
        if free:
            bi = int(min(free, key=lambda i: polys[i].distance(q) - min(polys[i].area, 200) / 40))
            sign[bi] = len(places)
            if c in KIND:
                forced[bi] = KIND[c]
    rank = 3 if n in TOP else 2 if n in FIX or cf >= 0.95 and c != 'clinic' else 1 if cf >= 0.7 else 0
    places.append({'id': len(places), 'name': n, 'nameHi': hindi(n), 'cat': c, 'x': round(x, 1), 'z': round(z, 1), 'building': bi, 'rank': rank, 'cf': cf, 'said': None if n in FIX else said})


# Saved games remember found places by id, so places known to the first build keep their number.
first = [tuple(v) for v in json.load(open(f'{RAW}/place_ids.json'))]
was = lambda p: next((i for i, (n, x, z) in enumerate(first) if n == p['name'] and math.hypot(x - p['x'], z - p['z']) < 60), 10**6 + p['id'])
places.sort(key=was)
for i, p in enumerate(places):
    p['id'] = i
is_at = lambda p, n, at: p['name'] == n and (not at or math.hypot(p['x'] - at[0], p['z'] - at[1]) < 5)
# Left out. A town: the record's own address is there, not in Godda. 'copy': a stray second entry of a place on the map. 'unknown': no real place, or nothing says where it is.
AWAY = [('Crescent National Public School Basantrai', 'Basantrai'), ('Shree Ganpati Automobiles Basantry', 'Basantrai'), ('Shree Ganpati Automobiles', 'Basantrai'), ('RRYHS Marpa', 'Meharma'), ('Bajaj Auto Credit | Maa Kiran Automobile Meh', 'Meharma'),
        ('Ashutosh Automobiles', 'Thakur Gangti'), ('Badri Automobiles', 'Hanwara'), ('R.K+2 High School Pakuria,Pakur', 'Pakur'), ('High School Parsa', 'Mahagama'), ('Shree Krishna store', 'Mahagama'), ('Singheswar Nath Mandir Shivnagar Danre', 'Poreyahat'),
        ('Goswami Enterprise', 'Poreyahat'), ('BABA TVS', 'Poreyahat'), ('State Bank of India Paraspani', 'Paraspani'), ('HP Petrol Pump Pathargama', 'Pathargama'), ('बाबा तेजेश्वरनाथ धाम', 'Pathargama'), ('UHS Lougain Pathargama godda', 'Pathargama'),
        ('N.G.High school,Pathergama', 'Pathargama'), ('HDFC Bank', 'Gaya', -66, 30), ('Shriram Finance Limited', 'Jamtara', -114, 2423), ('Axis Bank', 'Pirpainti', -139, -1287),
        ('Axis Bank', 'copy', -1712, -4234), ('Tushtaya Residency', 'copy'), ('Hotel Tushtaya Residency', 'copy', -2585, -2842), ('hotel_rigel_residency', 'copy', -39, -2863), ('hotel_rigel_residency', 'copy', -193, 637), ('वृंदावन होटल गोड्डा', 'copy'), ('Hotel vrindavan', 'copy'),
        ('Shakuntala Manpatrika Seva Sadan Hospital', 'copy', 794, -1994), ('Rainbow Children Nurshing Home', 'copy'), ('SunRise Hospital', 'copy'), ('Sanjeevni Hospital', 'copy'), ('Godda Hair Care and Skin Clinic', 'copy'), ('Ss Dental Care', 'copy'), ('Dosa Plaza', 'copy'),
        ('Siddhi Automobiles & Electronics', 'copy', -228, 2770), ('Kaushalya Motors. Royalenfield', 'copy'), ('Vansh Honda', 'copy', -174, 1908), ('Vansh Honda', 'copy', -115, 2340), ('TVS Showroom Godda', 'copy'), ('Bhagalpur Automobiles (2 wheeler & EV) - God', 'copy'), ('TVS iQube - Bhagalpur Automobiles Pvt Ltd', 'copy'),
        ('Bhagalpur TVS, Godda', 'copy'), ('JK Tyre Xpress Wheels, Navneet Sales Company', 'copy'), ('Mahindra Finance - Godda Branch', 'copy'), ('Reliance Petrol Bunk', 'copy'), ('Kendriya Vidyalaya Godda Jharkhand', 'copy', -503, 1646), ('Godda College Godda', 'copy'),
        ('Shivpur Mandir', 'copy'), ('Shani Mandir', 'copy'), ('Godhi Durga Mandir', 'copy'), ('R.B.Market Complex', 'copy'), ('नगर परिषद्, गोड्डा', 'copy'), ('Godda Police Station', 'copy'), ('Police Station-Godda', 'copy'), ('Godds MDG Post Office', 'copy'),
        ('EPSON AUTHORISED SERVICE CENTRE - Unisysserv', 'unknown'), ('District cm soe Godda', 'unknown'), ('Cm Soe Girls Godda', 'unknown'), ('Bichawan', 'unknown'), ('OLT POINT ( FSA104)', 'unknown'), ('Jharkand dumka', 'unknown'), ('Godda, Bhagalpur', 'unknown'),
        ('JH.  Jharkhand.     17', 'unknown'), ('Godda district', 'unknown')]
gone = [p for p in places if any(is_at(p, n, at) for n, _, *at in AWAY)]
unused = [n for n, _, *at in AWAY if not any(is_at(p, n, at) for p in gone)]
places = [p for p in places if p not in gone]
for p in gone:
    forced.pop(p['building'], None)
used = {p['building'] for p in places}


def settle(p, x, z):
    """Moves a place to another spot and gives it the best free building there."""
    forced.pop(p['building'], None)
    used.discard(p['building'])
    q = Point(x, z)
    near_ = [int(i) for i in PT.query(q.buffer(38)) if i < FIRST and i not in used and polys[i].area > 18 and polys[i].distance(q) < 38]
    p['x'], p['z'], p['building'] = x, z, min(near_, key=lambda i: polys[i].distance(q) - min(polys[i].area, 200) / 40)
    used.add(p['building'])
    forced[p['building']] = KIND.get(p['cat'], forced.get(p['building'], 'house'))


# The address names a spot known from the map (a chowk, a neighbour, a plus code); the recorded point is only the source's default.
MOVED = {'Kendriya Vidyalaya Godda Jharkhand': (-428, 1005), 'Dell Exclusive Store': (-62, -985), 'Institute Of Computer and Finance': (-60, -1040), 'Ideal Dance Academy Godda': (330, -130), 'Jesus & Mary Convent English School': (-200, 2480),
         'JK Tyre Steel Wheels, Navneet Sales Company': (1000, -2310), 'Kishan Dairy Milk Shop  किशन डेयरी मिल्क शॉप': (-385, -2290), 'Hotel Tushtaya Residency': (-226, 2783)}
FIX_STORE_MOVED = {'Axis Bank Branch': (-62, -942), 'D K Store - ACC': (-155, -1290), 'Bajaj Allianz Life Insurance Company': (-150, -1190), 'Basuki Dental Clinic"': (-155, -1250), "Adhishree Flower's And Decoration": (-135, 2340)}
RENAMED = {'Krist Raja High School': ('Krist Raja High School Church', 'क्रिस्त राजा गिरजाघर'), 'Durga Mandir': ('Godhi Durga Mandir', 'गोढ़ी दुर्गा मंदिर'), 'Sani Mandir': ('Shani Mandir', 'शनि मंदिर'), 'hotel_rigel_residency': ('Hotel Rigel Residency', ''), 'Kendriya Vidyalaya Godda Jharkhand': ('Kendriya Vidyalaya Godda', 'केन्द्रीय विद्यालय, गोड्डा'),
           'Kishan Dairy Milk Shop  किशन डेयरी मिल्क शॉप': ('Kishan Dairy Milk Shop', 'किशन डेयरी मिल्क शॉप'), 'Subhash Nagar, Godda': ('Subhash Nagar', 'सुभाष नगर'), 'Guljarbag, Godda': ('Guljarbag', 'गुलज़ारबाग'), 'Rangmatia Chowk Malini Mor Bus Stop': ('Rangmatia Chowk', 'रंगमटिया चौक'),
           'Basuki Dental Clinic"': ('Basuki Dental Clinic', 'बासुकी डेंटल क्लिनिक')}
SORT = {'Subhash Nagar, Godda': 'locality', 'Guljarbag, Godda': 'locality', 'Rangmatia Chowk Malini Mor Bus Stop': 'chowk'}
# Named as a neighbour in the addresses of other listings around the same spot.
CONFIRMED = ('Mahila College Godda', 'Agrasen Bhawan', 'D K Store - ACC', 'Basuki Dental Clinic"', 'Bajaj Allianz Life Insurance Company')
for p in places:
    p['cat'] = SORT.get(p['name'], p['cat'])
    if p['name'] in MOVED:
        settle(p, *MOVED[p['name']])
    if p['name'] in (*MOVED, *FIX_STORE_MOVED, *RENAMED, *SORT, *CONFIRMED):
        p['said'] = None
    if p['cat'] in ('locality', 'chowk') and p['building'] >= 0:
        forced.pop(p['building'], None)
        p['building'] = -1
    p['name'], p['nameHi'] = RENAMED.get(p['name'], (p['name'], p['nameHi']))
unused += [n for n in (*MOVED, *RENAMED, *SORT) if n in {p['name'] for p in places} - {v[0] for v in RENAMED.values()} - {*MOVED, *SORT}]

# Spots that addresses in the listings name, and how far from one a place may lie before its point and its address contradict each other.
SPOTS = [(r'kargil', 0, 0, 600), (r'hat(i|iy)a ch', 89, -562, 600), (r'nahar ch', -174, 1320, 600), (r'mission ch', -746, -279, 600), (r'sarkanda', -135, 2343, 900), (r'r(o|a)utara ch', -158, -1298, 600), (r'asanbani', -211, 729, 900), (r'(shankar|sanker) (talk|cin)|cinema hall ch', -51, -935, 600),
         (r'pani tanki|children park', -75, 0, 600), (r'post office r', 97, 70, 600), (r'gul(j|z)ar', 154, -405, 600), (r'gangta', -835, 434, 1000), (r'shivpur', 15, -849, 900), (r'(e|i)dgah|fasi', -361, 809, 1000), (r'murlidih', -399, 3936, 1000), (r'ramnagar ch', -1673, -487, 600), (r'mela maidan|gandhi maidan', 25, 215, 600),
         (r'bhatdiha', 0, 1500, 900), (r'sadar hosp', -40, 620, 700), (r'patel nagar|mahila col', -170, -60, 700)]


def proof(p):
    """Whether a listing may be shown as real: 'yes', or why not."""
    if p['said'] is None:
        return 'yes'
    gaps = [(math.hypot(p['x'] - x, p['z'] - z), far) for like, x, z, far in SPOTS if re.search(like, p['said'], re.I)]
    if gaps and all(g > far for g, far in gaps):
        return 'its address is elsewhere'
    if any(g < 250 for g, _ in gaps):
        return 'yes'
    return 'yes' if p['cf'] >= 0.7 else 'uncertain'


shown = [(p, proof(p)) for p in places]
for p, why in shown:
    if p['building'] >= 0 and (why != 'yes' or p['said'] is not None and polys[p['building']].distance(Point(p['x'], p['z'])) > 8):
        forced.pop(p['building'], None)
        used.discard(p['building'])
        p['building'] = -1
    if p['name'] == 'SMART Superstore':
        p['cat'] = 'shop'
    elif p['name'] == 'Basuki Dental Clinic':
        p['cat'] = 'clinic'
def outward(p, a, b):
    L = math.hypot(b[0] - a[0], b[1] - a[1]) or 1e-6
    m, nx, nz = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), -(b[1] - a[1]) / L, (b[0] - a[0]) / L
    return (m, L, -nx, -nz) if p.contains(Point(m[0] + nx * 0.2, m[1] + nz * 0.2)) else (m, L, nx, nz)


def clockwise(p):
    ring = list(p.exterior.coords)[:-1]
    return ring[::-1] if p.exterior.is_ccw else ring


# A front that opens straight onto a neighbour's wall is no use as an entrance.
sides = [(i, j, *outward(p, r[j], r[(j + 1) % len(r)])) for i, p in enumerate(polys) for r in [clockwise(p)] for j in range(len(r))]
shut = set()
for reach in (0.9, 1.9):
    q, hit = PT.query(shapely.points([(m[0] + nx * reach, m[1] + nz * reach) for _, _, m, _, nx, nz in sides]), predicate='within')
    shut |= {sides[a][:2] for a, b in zip(q, hit) if sides[a][0] != b}
# Neither is one in a pocket between houses that nobody can walk out of: gaps narrower than a person, no street inside.
body = np.array(polys)
near = PT.query(body, predicate='dwithin', distance=1.2)
tight = shapely.area(body) < shapely.area(shapely.convex_hull(body)) * 0.99
tight[near[0][near[0] != near[1]]] = True
packed = shapely.union_all(shapely.buffer(body[tight], 0.38, quad_segs=2))
pockets = [q for part in shapely.get_parts(packed) for q in map(Polygon, part.interiors) if q.area > 0.05]
pockets = [q for q, street in zip(pockets, shapely.intersects(np.array(pockets), shapely.union_all(np.array(RL)))) if not street]
doors = shapely.points([(m[0] + nx * 0.8, m[1] + nz * 0.8) for _, _, m, _, nx, nz in sides])
sealed = {sides[a][:2] for a in STRtree(pockets).query(doors, predicate='within')[0]} | {sides[a][:2] for a in np.nonzero(shapely.contains(packed, doors))[0]}
PROTECTED_BLDG = {7952, 9478, 10756, 10764, 10776, 11905, 12358, 12575, 12911, 12931, 12963, 13366, 13398, 14167, 14283, 14338, 14663, 25480, 28581, 33858, 33975, FIRST - 1}


def door_road_dist(i):
    ring_i = clockwise(polys[i])
    best = 999.0
    for j in range(len(ring_i)):
        if (i, j) in shut or (i, j) in sealed:
            continue
        m, L, nx, nz = outward(polys[i], ring_i[j], ring_i[(j + 1) % len(ring_i)])
        if L < 2.6:
            continue
        pt = Point(m[0] + nx * 1.6, m[1] + nz * 1.6)
        best = min(best, RL[int(RT0.nearest(pt))].distance(pt))
    return best


def rescue_bldg(p, x, z, radius=58):
    q = Point(x, z)
    cands = [(int(i), door_road_dist(int(i))) for i in PT.query(q.buffer(radius)) if i not in used and i not in PROTECTED_BLDG and polys[i].area > 22 and polys[i].distance(q) < radius and polys[i].centroid.distance(q) < 54]
    cands = [(i, dd) for i, dd in cands if dd <= 25.0]
    if not cands:
        return False
    def score_r(item):
        i, dd = item
        return polys[i].distance(q) + (-10.0 if dd <= 8.4 else 0.0 if dd <= 16.5 else 8.0) + (8.0 if polys[i].area < 35 else 0.0) - min(polys[i].area, 150) / 150
    bi, _ = min(cands, key=score_r)
    if p['building'] >= 0:
        forced.pop(p['building'], None)
        used.discard(p['building'])
    p['x'], p['z'], p['building'] = x, z, bi
    used.add(bi)
    forced[bi] = KIND.get(p['cat'], 'shop' if any(k in p['name'].lower() for k in ('dental', 'clinic', 'superstore', 'mart', 'store', 'traders', 'acc', 'flower', 'jewell')) else 'house')
    return True


for p in [q for q, w_ in shown if w_ == 'yes']:
    if p['name'] in FIX_STORE_MOVED or (p['name'] == 'Basuki Dental Clinic' and p['x'] < -300):
        tx, tz = FIX_STORE_MOVED.get(p['name'], (-155, -1250))
        rescue_bldg(p, tx, tz, 45)
    elif p['name'] == 'Punjab National Bank' and p['x'] < -300:
        rescue_bldg(p, -388, -195, 45)
    elif p['name'] == 'Punjab National Bank - ATM' and p['x'] < -300:
        rescue_bldg(p, -390, -232, 45)
    elif p['building'] < 0 and (p['cat'] in ('shop', 'food', 'bank', 'hotel', 'fuel') or 'superstore' in p['name'].lower()):
        rescue_bldg(p, p['x'], p['z'], 58)
hidden = [(why, p['name'], round(p['cf'], 2)) for p, why in shown if why != 'yes']
places = [p for p, why in shown if why == 'yes']
# Names as a signboard would carry them: listings add slogans, dealers' notes and cut-off ends.
TIDY = {'mela store': 'Mela Store', 'Tata Motors Cars Showroom - Tiwari Automobil': 'Tata Motors Cars Showroom, Tiwari Automobiles', 'Tata Motors Cars Service Centre - Tiwari Aut': 'Tata Motors Cars Service Centre', 'TVS - Bhagalpur Automobiles Private Limited': 'TVS, Bhagalpur Automobiles',
        'Mahindra Tractors - Tekriwal Tractors Privat': 'Mahindra Tractors, Tekriwal Tractors', 'EPSON CERTIFIED CHANNEL PARTNER - Computer S': 'Epson Computer Service', 'Asian Paints Beautiful Homes Painting Servic': 'Asian Paints, Hindustan Paints', 'Castrol Bike Point -Godda Auto Parts': 'Godda Auto Parts, Castrol',
        'Mahindra First Choice Wheels - Saachi Automo': 'Mahindra First Choice Wheels', 'Swaraj Tractors - M/S Pinki Engineering Corp': 'Swaraj Tractors, Pinki Engineering', 'Tata Motors Commercial Vehicle Dealer - Hima': 'Tata Motors Commercial Vehicle Dealer', 'Tata Motors Commercial Vehicle Dealer - Asha': 'Tata Motors Commercial Vehicle Dealer',
        'Apollo Diagnostics Centre for Blood Test & F': 'Apollo Diagnostics Centre', 'Greenply Plywood (Aftab Ply) - Best Plywood': 'Greenply Plywood, Aftab Ply', 'Van Heusen & Tunnu Tekriwal Furniture (SLEEP': 'Van Heusen & Tunnu Tekriwal Furniture', "St. Xavier's Education Center, GoddaJharkhan": "St. Xavier's Education Center",
        'divine happy public school - godda': 'Divine Happy Public School', 'Moti Mahal Delux Tandoori Trail Godda': 'Moti Mahal Delux Tandoori Trail', 'Sakuntala manpatrika swast seva sadan': 'Sakuntala Manpatrika Swast Seva Sadan', 'Primary school kadwa tola': 'Primary School, Kadwa Tola', 'anjanahotel77': 'Hotel Anjana', 'ABJ Bajaj. Hatiya Chowk, Godda.': 'ABJ Bajaj',
        'Aqsa Masjid ( اقصیٰ مسجد ) Godda': 'Aqsa Masjid', 'ST. Teresa public school.': 'St. Teresa Public School', 'Digi Wave GST Consultancy and Digital Servic': 'Digi Wave GST Consultancy', 'Shivaji hotel and fast food': 'Shivaji Hotel and Fast Food', 'श्री श्री १०८ माँ दुर्गा पूजा समिति, गाँधीनग': 'श्री श्री १०८ माँ दुर्गा पूजा समिति, गाँधीनगर',
        'Livguard - Rocky Auto Center': 'Rocky Auto Center, Livguard', 'Eastman Batteries - Master Electronics': 'Master Electronics, Eastman Batteries', 'Godda (community development block)': 'Godda Block Office', 'Balagee entetprises': 'Balagee Enterprises', 'Guriya jewellery': 'Guriya Jewellery'}
for p in places:
    if p['name'] in TIDY:
        p['name'], p['nameHi'] = TIDY[p['name']], TIDY[p['name']] if p['nameHi'] == p['name'] else p['nameHi']
    del p['cf'], p['said']
sign = {p['building']: i for i, p in enumerate(places) if p['building'] >= 0}
rows = []
# Landmarks are built from photographs, floor by floor.
KNOWN = {7952, 9478, 10756, 11905, 12575, 12911, 12931, 13366, 13398, 14167, 14283, 14338, 14663, 25480, 28581, 33858, 33975, FIRST - 1}
more = np.random.default_rng(2023)
heights = collections.Counter()
for i, p in enumerate(polys):
    c, A = p.centroid, p.area
    k = int(RT0.nearest(c))
    dr, r = RL[k].distance(p), roads[k]
    ring = clockwise(p)
    tx = RL[k].interpolate(RL[k].project(c))
    score = []
    for j in range(len(ring)):
        m, L, nx, nz = outward(p, ring[j], ring[(j + 1) % len(ring)])
        q = math.hypot(tx.x - m[0], tx.y - m[1]) or 1e-6
        s_val = ((tx.x - m[0]) / q * nx + (tx.y - m[1]) / q * nz) * min(L, 9) - q * 0.08 - (9 if (i, j) in shut else 0) - (30 if (i, j) in sealed else 0)
        if i in sign and i not in PROTECTED_BLDG and not (i, j) in shut and not (i, j) in sealed:
            pr = places[sign[i]]
            door_pt = Point(m[0] + nx * 1.6, m[1] + nz * 1.6)
            dd = RL[int(RT0.nearest(door_pt))].distance(door_pt)
            dp = math.hypot(pr['x'] - m[0], pr['z'] - m[1]) or 1e-6
            if L < 2.6:
                s_val -= 12.0
            elif dd <= 25.0:
                s_val += (16.0 if dd <= 8.4 else 9.0) + ((pr['x'] - m[0]) / dp * nx + (pr['z'] - m[1]) / dp * nz) * min(L, 9) * 0.65 - min(dp * 0.08, 3.0)
        score.append(s_val)
    town = math.hypot(c.x, c.y) < 2600
    busy = r['cls'] in ('trunk', 'secondary', 'tertiary') or dens[i] > 26
    luck = R if i < FIRST else more
    u = luck.random(4)
    p2 = 0.16 + 0.34 * min(1, dens[i] / 26) + (0.2 if busy and dr < 14 else 0) - (0 if town else 0.14)
    lv = 1 if A < 26 else 1 + int(u[0] < p2) + int(u[0] < p2 * 0.36 and A > 60) + int(u[0] < 0.045 and A > 110 and town)
    if i not in KNOWN:
        lv = 1 if A < 26 else floors(p)
        heights[lv] += 1
        lv = max(1, lv)
    if i in forced:
        kind = forced[i]
        lv = max(lv, {'hotel': 3, 'hospital': 2, 'bank': 2}.get(kind, 1))
    elif A < 13:
        kind = 'shed'
    elif A > 700:
        kind = 'industrial' if u[1] < 0.6 else 'market'
    elif dr < 9 and busy and u[1] < 0.8 or dr < 7 and town and u[1] < 0.2:
        kind = 'shop'
    elif not town and A < 70 and u[1] < 0.5 and lv == 1:
        kind = 'hut'
    else:
        kind = 'apartment' if lv >= 3 and A > 130 else 'house'
    ht = 2.5 if kind == 'shed' else 2.7 + u[2] * 0.5 if kind == 'hut' else lv * 3.1 + 0.55 + u[2] * 0.4
    rows.append([i, kind, round(float(ht), 2), lv, int(np.argmax(score)), round(min(dr, 999), 1), int(luck.integers(1, 2**31)), round(min(hgt(*q) for q in ring), 2), sign.get(i, -1), flat(ring)])
json.dump(rows, open(f'{OUT}/buildings.json', 'w'), separators=(',', ':'))
for p in places:
    if p['building'] >= 0:
        q = rows[p['building']]
        g = list(zip(q[9][::2], q[9][1::2]))
        m, L, nx, nz = outward(polys[p['building']], g[q[4]], g[(q[4] + 1) % len(g)])
        p['dx'], p['dz'], p['face'] = round(m[0] + nx * 1.6, 1), round(m[1] + nz * 1.6, 1), round(math.atan2(nx, -nz), 3)
    else:
        k = int(RT0.nearest(Point(p['x'], p['z'])))
        q = RL[k].interpolate(RL[k].project(Point(p['x'], p['z'])))
        L = math.hypot(p['x'] - q.x, p['z'] - q.y) or 1e-6
        o, a, b = min(L, roads[k]['w'] / 2 + 1.2), (p['x'] - q.x) / L, (p['z'] - q.y) / L
        p['dx'], p['dz'], p['face'] = round(q.x + a * o, 1), round(q.y + b * o, 1), round(math.atan2(-a, b), 3)

up = cover.ravel()
prob = np.select([up == 10, up == 20, up == 30, up == 40, up == 50, up == 90], [0.62, 0.10, 0.03, 0.006, 0.075, 0.03], 0.0)
sel = np.nonzero(R.random(prob.size) < prob)[0]
T = [np.c_[GP[sel] + R.uniform(-5, 5, (sel.size, 2)), up[sel]]]
for r, l in zip(roads, RL):
    if r['cls'] in ('trunk', 'tertiary', 'secondary'):
        for s in np.arange(8, max(8, l.length - 8), 17):
            if R.random() < 0.42:
                a, b = l.interpolate(s), l.interpolate(s + 1)
                k = (r['w'] / 2 + 2.4 + R.random()) * (1 if R.random() < 0.5 else -1)
                T.append(np.array([[a.x - (b.y - a.y) * k, a.y + (b.x - a.x) * k, 10]]))
T = np.vstack(T)
pts = shapely.points(T[:, 0], T[:, 1])
bad = shapely.contains(RAILB, pts) | shapely.contains(WU, pts)
bad[PT.query(pts, predicate='dwithin', distance=1.3)[0]] = True
bad[BT.query(pts, predicate='dwithin', distance=0.9)[0]] = True
T = T[~bad]
u = R.random(len(T))
sp = np.where(T[:, 2] == 40, np.where(u < 0.55, 3, np.where(u < 0.85, 4, 0)), np.select([u < 0.27, u < 0.5, u < 0.57, u < 0.69, u < 0.77, u < 0.85, u < 0.92], [0, 1, 2, 3, 4, 5, 6], 7))
base = np.array([7.5, 8.5, 12, 8, 13, 14, 8, 11])[sp]
tall = base * R.uniform(0.7, 1.25, len(T))
T = T[:, :2].astype('<f4').astype(float)
foot, turn, roof = np.array([hgt(*q) - 0.1 for q in T]), T[:, 0] * 1.7, np.array([r[7] + r[2] for r in rows])
# The same balls that city.ts draws as crowns: middle and radius for a tree one metre tall.
CROWNS = [[(0, 0.68, 0, 0.3), (0.2, 0.55, 0.08, 0.22), (-0.18, 0.58, -0.1, 0.23), (0.02, 0.52, 0.2, 0.2)], [(0, 0.62, 0, 0.17), (0.03, 0.82, 0.02, 0.14), (-0.04, 0.45, 0, 0.13)], [(0, 0.8, 0, 0.3)]]


def grown_in(h):
    deep = np.zeros(len(T))
    for k, balls in enumerate(CROWNS):
        own = np.nonzero(np.array([0, 0, 0, 2, 2, 1, 1, 1])[sp] == k)[0]
        c, s, size = np.cos(turn[own]), np.sin(turn[own]), h[own]
        for bx, by, bz, r in balls:
            at = shapely.points(T[own, 0] + (bx * c + bz * s) * size, T[own, 1] + (bz * c - bx * s) * size)
            i, j = PT.query(at, predicate='dwithin', distance=r * size)
            np.maximum.at(deep, own[i], r * size[i] - np.hypot(shapely.distance(at[i], np.array(polys)[j]), np.maximum(0, foot[own[i]] + by * size[i] - roof[j])))
    return deep > 0.1


# A crown that would grow through a wall below the roof becomes smaller; where even a small tree has no room, none stands.
through, full = grown_in(tall), tall.copy()
print('crowns cut', int(through.sum()), end=' ')
for f in (0.9, 0.8, 0.7, 0.6, 0.5, 0.42):
    tall[through] = full[through] * f
    through &= grown_in(tall)
print('trees left out', int(through.sum()))
np.c_[T, tall, sp][~through].astype('<f4').tofile(f'{OUT}/trees.bin')
np.round((H - 40) * 200).astype('<u2').tofile(f'{OUT}/height.bin')
cover.tofile(f'{OUT}/cover.bin')
areas = [{'kind': tg.get('landuse') or tg.get('leisure') or tg.get('amenity') or tg.get('natural'), 'name': tg.get('name', ''), 'pts': flat(line(e)[:-1])}
         for e in ways for tg in [e.get('tags', {})] if e['nodes'][0] == e['nodes'][-1] and ('landuse' in tg or 'leisure' in tg or 'amenity' in tg or tg.get('natural') == 'wetland')]
for r in roads:
    r['pts'] = flat(r.pop('p'), 2)
MARK = {1266638158: 'platform', 1266638159: 'platform', 1266638171: 'station', 1266644093: 'signalbox', 1054287152: 'watertank', 1054287153: 'watertank', 1054287169: 'watertank', 1054287155: 'jail', 1054287165: 'jailwall', 1054287167: 'jailwall', 1054287168: 'jailwall', 1054287161: 'watchtower', 1054287162: 'watchtower', 1054287163: 'watchtower', 1054287164: 'watchtower', 639059758: 'maidan', 549503264: 'playground', 1054287156: 'fuelroof', 1051990232: 'fuelroof'}
marks = [{'kind': MARK[e['id']], 'pts': flat(line(e))} for e in ways if e['id'] in MARK]
for e in d:
    tg = e.get('tags', {})
    k = tg.get('railway') if tg.get('railway') in ('buffer_stop', 'switch') else tg.get('man_made') if tg.get('man_made') in ('mast', 'tower') else 'stop' if tg.get('public_transport') == 'stop_position' else None
    if e['type'] == 'node' and k and inb(*N[e['id']]):
        marks.append({'kind': k, 'pts': [round(v, 2) for v in N[e['id']]]})
json.dump({'marks': marks, 'bounds': dict(minX=X0, maxX=X1, minZ=Z0, maxZ=Z1), 'grid': dict(x0=X0, z0=Z0, step=STEP, nx=NX, nz=NZ), 'heightBase': 40, 'heightScale': 200, 'roads': roads, 'nodes': nodes, 'places': places,
           'water': water, 'rivers': rivers, 'crossings': crossings, 'decks': decks, 'rails': [{'id': i, 'bridge': r['bridge'], 'pts': flat(r['p'], 2), 'ys': [round(float(prof[kt.query(q)[1]]) + 0.6, 2) for q in r['p']]} for i, r in enumerate(rails)], 'areas': areas}, open(f'{OUT}/world.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print('floors measured', sorted(heights.items()))
print('buildings', len(rows), collections.Counter(r[1] for r in rows).most_common(), 'levels', sorted(collections.Counter(r[3] for r in rows).items()))
print('roads', len(roads), 'nodes', len(nodes), 'main', sum(r['main'] for r in roads), 'marks', collections.Counter(m['kind'] for m in marks).most_common(), 'places', len(places), collections.Counter(p['cat'] for p in places).most_common())
print('hidden', len(hidden), sorted(hidden))
print('pockets', len(pockets), 'sealed fronts', sum((r[0], r[4]) in sealed for r in rows), [places[r[8]]['name'] for r in rows if r[8] >= 0 and (r[0], r[4]) in sealed])
print('buildings in a cutting', sum(CUT.intersects(p) for p in polys), 'ids kept', sum(p['id'] < len(first) for p in places), 'of', len(first), 'left out', len(gone), 'not found', unused, 'moved', [(p['name'], p['x'], p['z'], p['building'], round(polys[p['building']].area)) for p in places if (p['x'], p['z']) in MOVED.values()])
print('water', len(water), 'rivers', len(rivers), 'rails', len(rails), 'trees', len(T), 'height', float(H.min()), float(H.max()))

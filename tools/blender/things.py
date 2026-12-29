"""The small things of the interface. Each is about one unit big."""
import math
import random

import bpy
from mathutils import Vector, noise

import kit
from kit import Nodes, box, brass, card, cloth, disc, lathe, leather, picture, place, plain, rgb, rod, rubber, slab, steel, tube, wood, worn


def _coin_metal(name, color, dark, relief):
    n = Nodes(name)
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    patch, fine = n.noise(4, 9, 0.7), n.noise(45, 6, 0.7)
    h = n.math("MULTIPLY", fine, 0.12)
    stain = n.ramp(patch, 0.42, 0.7, 0.05, 0.75)
    if relief:
        tex = n.add("ShaderNodeTexImage", {"Vector": uv})
        tex.image = bpy.data.images.load(str(kit.TEXTURES / "coin.png"), check_existing=True)
        tex.image.colorspace_settings.name = "Non-Color"
        high = n.math("MULTIPLY", tex.outputs["Color"], 1.0)
        h = n.math("ADD", h, high)
        stain = n.math("MULTIPLY", n.math("ADD", stain, 0.55), n.math("SUBTRACT", 1, n.math("MULTIPLY", high, 0.95)))
    stain = n.math("MAXIMUM", stain, n.corners(0.05))
    return n.done(Base_Color=n.mix(n.math("MINIMUM", stain, 1.0), rgb(color), rgb(dark)), Metallic=1, Roughness=n.ramp(fine, 0.3, 0.7, 0.2, 0.4), Normal=n.bump(h, 1.0, 0.05 if relief else 0.02))


def coins():
    """Ten rupee coins from a shop's till: a brass ring around a white middle."""
    ring = _coin_metal("ring", "#c29a45", "#4a3414", False)
    core, face = _coin_metal("core", "#b9b7ae", "#4a463e", False), _coin_metal("face", "#c6c4bc", "#45423b", True)

    def coin(at, turn):
        r, t = 0.5, 0.035
        parts = [
            lathe([(0.335, -t), (0.44, -t), (0.45, -t - 0.012), (0.49, -t - 0.012), (r, -t), (r, t), (0.49, t + 0.012), (0.45, t + 0.012), (0.44, t), (0.335, t)], ring, steps=128),
            lathe([(0, -t), (0.337, -t), (0.337, t - 0.004), (0, t - 0.004)], core, steps=96), disc(0.336, (0, 0, t - 0.003), face, (0, 0, 0)),
        ]
        for k in range(10):
            a = math.radians(-60 + k * 13.3 + 90)
            parts.append(box((0.055, 0.012, 0.012), (math.cos(a) * 0.392, math.sin(a) * 0.392, t), ring, 0.004, (0, 0, math.degrees(a))))
        holder = bpy.data.objects.new("coin", None)
        bpy.context.collection.objects.link(holder)
        for p in parts:
            p.parent = holder
        place(holder, at, turn)

    rnd = random.Random(4)
    for i in range(5):
        coin((rnd.uniform(-0.03, 0.03) + 0.12, rnd.uniform(-0.03, 0.03) + 0.25, 0.05 + i * 0.096), (0, 0, rnd.uniform(-20, 20)))
    coin((-0.16, -0.42, 0.46), (66, 0, -10))
    coin((0.62, -0.5, 0.05), (0, 0, 24))
    kit.ground()
    kit.daylight(1.0)
    kit.camera(256, 256, (34, -10), margin=1.02)


def chai():
    """Tea in a cup of unglazed clay, turned by hand and blackened by the fire."""
    clay = worn("clay", "#7f4a31", 0.8, 0.9, chips=0, dirt=0.7, dust="#b87a52", vary=0.9, grain=1.0, streaks=0.55)
    n = Nodes("tea")
    foam = n.add("ShaderNodeTexVoronoi", {"Vector": n.pos, "Scale": 34.0}).outputs["Distance"]
    r = n.add("ShaderNodeVectorMath", {0: n.pos}, operation="LENGTH").outputs["Value"]
    edge = n.math("ADD", n.ramp(r, 0.2, 0.315), n.ramp(n.noise(7), 0.52, 0.66, 0, 0.7))
    tea = n.done(Base_Color=n.mix(n.math("MINIMUM", edge, 1.0), rgb("#94582c"), n.mix(n.ramp(foam, 0.1, 0.5), rgb("#d6ab78"), rgb("#a56d3d"))), Roughness=n.ramp(edge, 0, 1, 0.08, 0.4), Coat_Weight=0.6, Normal=n.bump(n.math("MULTIPLY", foam, edge), 0.4, 0.015))

    def hand(a, z):
        return 0.012 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, z * 2.5))) + 0.007 * math.sin(z * 62 + a)

    out = [(0, 0), (0.22, 0), (0.245, 0.02)] + [(0.245 + 0.15 * (i / 24) ** 0.75, 0.02 + 0.68 * i / 24) for i in range(1, 25)]
    out += [(0.415, 0.725), (0.42, 0.755), (0.405, 0.775), (0.375, 0.77), (0.36, 0.74)] + [(0.355 - 0.03 * i, 0.72 - 0.09 * i) for i in range(1, 4)]
    lathe(out, clay, steps=160, wobble=hand)
    lathe([(0.0, 0), (0.12, 0.002), (0.25, 0.001), (0.345, 0.008), (0.37, 0.02)], tea, (0, 0, 0.62), steps=96)
    kit.ground()
    kit.daylight(0.8)
    kit.camera(256, 256, (36, -20))


def horn():
    """The brass bulb horn that trucks, rickshaws and cycles honk with."""
    metal, black = brass("horn", 1.0, "#c39641", rough=0.2), rubber("bulb", 0.7, "#1c1a1a", 0.35)
    bell = [(0.05, 0), (0.052, 0.12), (0.062, 0.24), (0.085, 0.36), (0.125, 0.47), (0.19, 0.56), (0.28, 0.63), (0.345, 0.655), (0.36, 0.665), (0.352, 0.68), (0.33, 0.672), (0.265, 0.645), (0.175, 0.575), (0.11, 0.48), (0.07, 0.36), (0.045, 0.2), (0, 0.18)]
    lathe(bell, metal, (0, -0.42, 0.42), (90, 0, 0), steps=128)
    # One full turn of pipe between the bell and the bulb.
    turn = [(0.0 + 0.0, -0.44, 0.42), (0.02, -0.1, 0.42)] + [(0.05 + i * 0.012, 0.14 + math.sin(a) * 0.21, 0.63 - math.cos(a) * 0.21) for i, a in ((k, k * math.pi / 6) for k in range(13))] + [(0.2, 0.3, 0.42), (0.2, 0.42, 0.42)]
    tube(turn, 0.046, metal)
    for at, r in (((0, -0.44, 0.42), 0.066), ((0.2, 0.4, 0.42), 0.07)):
        lathe([(0.03, -0.03), (r, -0.03), (r + 0.012, -0.012), (r + 0.012, 0.012), (r, 0.03), (0.03, 0.03)], metal, at, (90, 0, 0), steps=48)
    lathe([(0, 0), (0.07, 0), (0.08, 0.05), (0.13, 0.12), (0.19, 0.22), (0.21, 0.33), (0.195, 0.44), (0.14, 0.53), (0.06, 0.57), (0, 0.575)], black, (0.2, 0.4, 0.42), (-90, 0, 0), steps=96)
    for d in (0.32, 0.35):
        lathe([(0.2, -0.008), (0.217, 0), (0.2, 0.008)], black, (0.2, 0.4 + d, 0.42), (-90, 0, 0), steps=96)
    kit.group((-24, 0, 52), (0, 0, 0.32))
    kit.ground(0.06)
    kit.daylight(1.0)
    kit.camera(256, 256, (24, -4))


def clock():
    """A twin bell alarm clock with Hindi numerals and paint that has seen many mornings."""
    paint, chrome = worn("enamel", "#1f6b60", 0.9, 0.3, chips=0.75, coat=0.4), steel("chrome", 0.9, "#c9cac8", 0.16, 0.25)
    gold, dark = brass("feet", 0.8), plain("hands", "#14151a", 0.3, 0.6)
    shell = [(0, 0.17), (0.36, 0.17), (0.42, 0.13), (0.44, 0.07), (0.44, -0.12), (0.425, -0.15)]
    lathe(shell, paint, (0, 0, 0.62), (-90, 0, 0), steps=128)
    lathe([(0.375, -0.125), (0.385, -0.17), (0.42, -0.185), (0.45, -0.165), (0.452, -0.12), (0.43, -0.105)], chrome, (0, 0, 0.62), (-90, 0, 0), steps=128)
    disc(0.4, (0, -0.125, 0.62), picture("dial", "dial.png", 0.6, age=0.4, size=1.0))
    y = -0.135
    for angle, long, w in ((-55, 0.2, 0.03), (60, 0.29, 0.02)):
        a = math.radians(angle)
        slab([(-w, -0.05), (w, -0.05), (w * 0.9, long * 0.75), (0, long), (-w * 0.9, long * 0.75)], [], 0.006, dark, (0, y, 0.62), (90, -math.degrees(a) * -1, 0))
        y -= 0.008
    rod(0.004, (0, y, 0.62), (-0.1, y, 0.44), plain("alarm", "#b0281a", 0.4))
    lathe([(0, -0.012), (0.024, -0.012), (0.024, 0.02), (0, 0.02)], gold, (0, y, 0.62), (-90, 0, 0), steps=32)
    for s in (-1, 1):
        lean = s * 32
        lathe([(0, 0.115), (0.05, 0.112), (0.11, 0.095), (0.16, 0.06), (0.185, 0.015), (0.188, 0), (0.178, 0), (0.15, 0.05), (0, 0.095)], chrome, (s * 0.255, 0, 1.075), (0, lean, 0), steps=96)
        rod(0.016, (s * 0.2, 0, 0.98), (s * 0.31, 0, 1.18), gold)
        lathe([(0, 0.02), (0.025, 0.015), (0.03, 0), (0, -0.01)], gold, (s * 0.316, 0, 1.19), (0, lean, 0), steps=32)
        rod(0.028, (s * 0.24, 0, 0.27), (s * 0.35, -0.01, 0.045), chrome)
        lathe([(0, 0.05), (0.03, 0.045), (0.045, 0.02), (0.045, 0), (0.03, -0.02), (0, -0.025)], gold, (s * 0.357, -0.01, 0.025), (0, -s * 26, 0), steps=48)
    rod(0.012, (0, 0, 1.05), (0, 0, 1.19), chrome)
    box((0.13, 0.05, 0.045), (0.0, 0, 1.2), chrome, 0.015)
    tube([(-0.29, 0, 1.17), (-0.26, 0, 1.31), (-0.13, 0, 1.37), (0.13, 0, 1.37), (0.26, 0, 1.31), (0.29, 0, 1.17)], 0.017, chrome)
    kit.group((0, 0, 0))
    kit.ground()
    kit.daylight(1.0)
    kit.camera(256, 256, (12, -24))


def film_camera():
    """An old 35 mm camera: brass shows where the black paint is gone."""
    hide, top = leather("hide", "#1d1a19", 1.0, 0.5, "#5b4632"), worn("top", "#26262a", 1.0, 0.32, 0.2, chip="#b58a3c", chips=1.0, dirt=0.3, vary=0.08)
    chrome, black = steel("chrome", 1.0, "#c4c4c0", 0.2, 0.15), plain("black", "#0c0c0e", 0.35)
    lens = Nodes("lens").done(Base_Color=rgb("#0b1024"), Roughness=0.03, Coat_Weight=1.0, Coat_Tint=rgb("#8c7bff"), Specular_IOR_Level=1.0)
    box((1.3, 0.36, 0.56), (0, 0, 0.42), hide, 0.09)
    box((1.31, 0.37, 0.1), (0, 0, 0.09), top, 0.04)
    box((1.31, 0.37, 0.15), (0, 0, 0.75), top, 0.045)
    slab([(-0.24, 0), (0.24, 0), (0.24, 0.06), (0.13, 0.21), (-0.13, 0.21), (-0.24, 0.06)], [], 0.4, top, (0, -0.02, 0.81), (90, 0, 0), 0.02)
    box((0.13, 0.03, 0.03), (0, 0.02, 1.03), chrome, 0.008)
    rings = [(0.27, -0.1, chrome), (0.285, -0.17, black), (0.262, -0.24, chrome), (0.27, -0.33, black), (0.245, -0.42, black)]
    for i, (r, d, mat) in enumerate(rings):
        lathe([(0, 0.05), (r - 0.012, 0.05), (r, 0.038), (r, -0.034), (r - 0.012, -0.045), (r - 0.05, -0.045), (0, -0.03)], mat, (0, -0.1 + d, 0.42), (-90, 0, 0), steps=128)
    for k in range(60):
        a = k * math.tau / 60
        box((0.012, 0.055, 0.012), (math.cos(a) * 0.272, -0.43, 0.42 + math.sin(a) * 0.272), black, 0.003, (0, -math.degrees(a), 0))
    lathe([(0.2, -0.02), (0.235, -0.03), (0.24, 0.02)], chrome, (0, -0.565, 0.42), (-90, 0, 0), steps=96)
    lathe([(0, -0.045), (0.07, -0.04), (0.13, -0.025), (0.2, 0.012)], lens, (0, -0.54, 0.42), (-90, 0, 0), steps=96)
    for x, r, h, mat in ((-0.47, 0.105, 0.08, chrome), (0.36, 0.09, 0.06, chrome), (0.53, 0.05, 0.045, chrome)):
        lathe([(0, h), (r - 0.012, h), (r, h - 0.012), (r, 0), (0, 0)], mat, (x, 0, 0.822), steps=64)
        for k in range(28):
            a = k * math.tau / 28
            box((0.007, 0.007, h * 0.7), (x + math.cos(a) * r, math.sin(a) * r, 0.82 + h * 0.45), mat, 0.002, (0, 0, math.degrees(a)))
    strap = leather("strap", "#6a3d1f", 0.8, 0.5)
    for s in (-1, 1):
        lathe([(0.028, -0.008), (0.044, 0), (0.028, 0.008)], chrome, (s * 0.67, -0.02, 0.74), (0, 90, 0), steps=32)
    tube([(-0.68, -0.03, 0.72), (-0.86, -0.16, 0.42), (-0.82, -0.34, 0.06), (-0.5, -0.62, 0.02), (0.02, -0.8, 0.02), (0.55, -0.62, 0.02), (0.86, -0.3, 0.08), (0.84, -0.1, 0.42), (0.68, -0.03, 0.72)], 0, strap, flat=(0.034, 0.008))
    kit.ground()
    kit.daylight(1.0)
    kit.camera(256, 256, (22, -27))


def town_map():
    """The real street map of Godda, folded many times, with a brass compass on it."""
    sheet = picture("sheet", "map.jpg", 0.85, age=0.6, size=1.0)
    rows, cols = 3, 4

    def fold(u, v):
        a, b = u * cols, v * rows
        up = abs((a + 1) % 2 - 1) * 0.11 + abs(b % 2 - 1) * 0.07
        p = Vector((u * 9, v * 7, 0))
        up += noise.noise(p) * 0.012 + noise.noise(p * 3) * 0.004
        curl = max(0, u + v - 1.72) ** 2 * 3.2
        return (-curl * 0.3, -up - curl * 0.7, 0)

    card(1.42, 1.3, (0, 0, 0), sheet, (-90, 0, 0), 96, fold)
    metal = brass("compass", 0.5, rough=0.2)
    white, red, dark = plain("card", "#ece3cb", 0.6), plain("north", "#b3261a", 0.4), plain("south", "#20232a", 0.4)
    parts = [
        lathe([(0, 0), (0.25, 0), (0.27, 0.02), (0.27, 0.075), (0.255, 0.095), (0.235, 0.09), (0.23, 0.05), (0, 0.05)], metal, steps=128),
        lathe([(0, 0.052), (0.228, 0.052)], white, steps=96),
        lathe([(0, 0.075), (0.014, 0.07), (0.016, 0.05)], metal, steps=24),
        lathe([(0.02, -0.012), (0.036, 0), (0.02, 0.012)], metal, (0, 0.31, 0.05), (0, 90, 0), steps=32),
    ]
    for mat, s in ((red, 1), (dark, -1)):
        parts.append(slab([(-0.03, 0), (0.03, 0), (0, 0.185 * s)] if s > 0 else [(0, 0.185 * s), (0.03, 0), (-0.03, 0)], [], 0.006, mat, (0, 0, 0.068)))
    for k in range(24):
        a = k * math.tau / 24
        parts.append(box((0.006, 0.022 if k % 6 else 0.04, 0.002), (math.sin(a) * 0.205, math.cos(a) * 0.205, 0.054), dark, 0, (0, 0, -math.degrees(a))))
    holder = bpy.data.objects.new("compass", None)
    bpy.context.collection.objects.link(holder)
    for p in parts:
        p.parent = holder
    place(holder, (0.3, -0.3, 0.13), (5, -4, -28))
    kit.ground()
    kit.daylight(1.0)
    kit.camera(256, 256, (52, -20), margin=1.02)


def _check(n, uv):
    """The red and white checks of a gamchha."""
    s = n.add("ShaderNodeSeparateXYZ", {0: uv})
    lines = [n.math("GREATER_THAN", n.math("FRACT", n.math("MULTIPLY", s.outputs[k], m)), 0.5) for k, m in ((0, 9), (1, 14))]
    return n.mix(n.math("MULTIPLY", n.math("ADD", *lines), 0.5), rgb("#ece4d2"), rgb("#b3221c"))


def bag():
    """A cotton market bag, sagging under its load, with a gamchha and the morning paper on top."""
    khadi = cloth("khadi", "#cdb88d", 1.0, 260, soil=0.4)
    body = box((0.86, 0.4, 0.9), (0, 0, 0.47), khadi, 0, cuts=34, name="body")
    body.modifiers.clear()
    pins = body.vertex_groups.new(name="pins")
    for v in body.data.vertices:
        v.co.x *= 1 + 0.1 * (0.5 - v.co.z / 0.9)
        top = v.co.z > 0.445
        if top:
            v.co.z -= 0.02 * math.sin(v.co.x * 7) + (0.1 if abs(v.co.y) < 0.17 and abs(v.co.x) < 0.4 else 0)
            pins.add([v.index], 1, "REPLACE")
    floor = kit.ground()
    floor.modifiers.new("hit", "COLLISION")
    sim = body.modifiers.new("cloth", "CLOTH")
    s = sim.settings
    s.quality, s.mass, s.use_pressure, s.uniform_pressure_force = 6, 0.4, True, 3.2
    s.tension_stiffness = s.compression_stiffness = 14
    s.bending_stiffness, s.vertex_group_mass, s.shrink_min = 0.12, "pins", -0.2
    sim.collision_settings.distance_min = 0.004
    scene = bpy.context.scene
    for f in range(1, 31):
        scene.frame_set(f)
    fine = body.modifiers.new("fine", "SUBSURF")
    fine.levels = fine.render_levels = 2
    red = worn("strap", "#8a2318", 0.5, 0.95, chips=0, dirt=0.5, dust="#a8604a", vary=0.6, grain=1.0)
    for s in (-1, 1):
        y = s * 0.205
        tube([(-0.2, y * 1.02, 0.66), (-0.2, y, 0.9), (-0.17, y * 0.95, 1.14), (0, y * 0.7 + 0.02, 1.27), (0.17, y * 0.95, 1.14), (0.2, y, 0.9), (0.2, y * 1.02, 0.66)], 0, red, flat=(0.03, 0.006), tilt=90)

    def drape(u, v):
        # Over the rim at v = 0.45: behind it lies in the bag, in front it hangs down.
        t = v * 0.95
        fall = max(0, 0.42 - t)
        wave = 0.022 * math.sin(u * 21 + v * 2) + 0.012 * math.sin(u * 43 + 1)
        if fall:
            return (wave * 0.4 + (0.5 - u) * fall * 0.12, -0.265 - abs(wave) * 0.9 - 0.05 * math.sin(fall * 6), 0.94 - fall - (v - 0.5) * 0.95)
        k = min(1, (t - 0.42) / 0.45)
        return (wave, -0.245 + k * 0.4 + 0.03 * math.sin(k * 9), 0.94 + 0.05 * math.sin(k * 3.1) + wave * 1.3 - (v - 0.5) * 0.95)

    scarf = card(0.46, 0.95, (-0.13, 0, 0), cloth("gamchha", "#ffffff", 0.6, 160, _check, 0.2), cuts=90, shape=drape)
    m = scarf.modifiers.new("thick", "SOLIDIFY")
    m.thickness = 0.008
    n = Nodes("news")
    uv = n.add("ShaderNodeTexCoord").outputs["UV"]
    line = n.add("ShaderNodeMapping", {"Vector": uv, "Scale": (26, 70, 1)}).outputs["Vector"]
    ink = n.math("MULTIPLY", n.ramp(n.add("ShaderNodeTexNoise", {"Vector": n.add("ShaderNodeMapping", {"Vector": uv, "Scale": (260, 60, 1)}).outputs["Vector"], "Scale": 1.0}).outputs["Fac"], 0.42, 0.5), n.math("GREATER_THAN", n.math("FRACT", n.add("ShaderNodeSeparateXYZ", {0: line}).outputs[1]), 0.45))
    news = n.done(Base_Color=n.mix(n.math("MULTIPLY", ink, 0.7), rgb("#d9d1bd"), rgb("#2b2a2a")), Roughness=0.9)
    spiral = [(0.03 + 0.0055 * a, a) for a in [i * 0.3 for i in range(44)]]
    verts = [(r * math.cos(a), r * math.sin(a), z) for r, a in spiral for z in (0, 0.62)]
    faces = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(spiral) - 1)]
    me = bpy.data.meshes.new("news")
    me.from_pydata(verts, [], faces)
    layer = me.uv_layers.new()
    for f in me.polygons:
        for i, k in zip(f.loop_indices, f.vertices):
            layer.data[i].uv = ((k // 2) / len(spiral), k % 2)
    place(kit.own(me, "news", news), (0.22, 0.06, 0.7), (-8, 14, 0))
    kit.daylight(1.0)
    kit.camera(256, 256, (16, -24))

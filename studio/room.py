"""Rebuild original Cycles room views. Run from aniket-xp/ with bpy 5.1."""

import bpy as b, sys, os, random, json
from pathlib import Path
from math import *
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

b.ops.wm.read_factory_settings(use_empty=True)
S = b.context.scene
random.seed(3)
R = random.uniform
P = Path("public").resolve()
S.render.engine = "CYCLES"
prefs = b.context.preferences.addons["cycles"].preferences
try:
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == "METAL"
    if any(d.use for d in prefs.devices):
        S.cycles.device = "GPU"
except TypeError:
    pass
S.render.use_persistent_data = True
S.cycles.use_adaptive_sampling = True
S.cycles.adaptive_threshold = 0.035
S.cycles.samples = 256
S.cycles.max_bounces = 7
S.cycles.use_denoising = True
S.render.resolution_percentage = 100
S.render.image_settings.file_format = "WEBP"
S.render.image_settings.quality = 93
S.view_settings.view_transform = "AgX"
S.view_settings.look = "AgX - Medium High Contrast"
S.world = b.data.worlds.new("ambient")
S.world.use_nodes = True
ambient = S.world.node_tree.nodes["Background"]
ambient.inputs["Color"].default_value = (0.85, 0.73, 0.65, 1)
ambient.inputs["Strength"].default_value = 0.45


def rgb(c):
    return [pow(int(c[i : i + 2], 16) / 255, 2.2) for i in [0, 2, 4]] + [1.0]


def mat(name, c, rough=0.44, metal=0, e=0, tex=None, grain=0):
    m = b.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    p.inputs["Base Color"].default_value = rgb(c)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Metallic"].default_value = metal
    if e:
        p.inputs["Emission Color"].default_value = rgb(c)
        p.inputs["Emission Strength"].default_value = e
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = b.data.images.load(
            str(
                (
                    (P / (tex + ".webp"))
                    if (P / (tex + ".webp")).exists()
                    else Path("studio/prints", tex + ".webp").resolve()
                )
            ),
            check_existing=True,
        )
        for key in ["Base Color"] + (["Emission Color"] if e else []):
            nt.links.new(t.outputs[0], p.inputs[key])
    if grain:
        t = nt.nodes.new("ShaderNodeTexNoise")
        t.inputs["Scale"].default_value = grain
        t.inputs["Detail"].default_value = 6
        v = nt.nodes.new("ShaderNodeTexCoord")
        mul = nt.nodes.new("ShaderNodeVectorMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = (0.24, 6, 6) if name == "wood" else (1, 1, 1)
        nt.links.new(v.outputs["Object"], mul.inputs[0])
        nt.links.new(mul.outputs[0], t.inputs[0])
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        for q, a, g in zip(ramp.color_ramp.elements, [0.22, 0.78], [0.75, 1.12]):
            q.position = a
            q.color = [x * g for x in rgb(c)[:3]] + [1]
        nt.links.new(t.outputs[0], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], p.inputs["Base Color"])
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = 0.32
        bump.inputs["Distance"].default_value = 0.003
        nt.links.new(t.outputs[0], bump.inputs["Height"])
        nt.links.new(bump.outputs[0], p.inputs["Normal"])
    return m


exec(Path("studio/details.py").read_text())
wood = scanned("wood_table_001", 0.57, (1.22, 1.14, 1.05))
wall = scanned("beige_wall_001", 0.4, (0.58, 0.44, 0.32))
oak = mat("walnut", "754328", grain=12)
green = mat("lamp", "147865", 0.24, 0.39)
brass = mat("brass", "d69241", 0.28, 0.73)
pewter = mat("steel", "8c93a2", 0.3, 0.65)
orange = mat("dot", "ffab38", e=5)
led = mat("led", "82ff47", e=4)
hot = mat("bulb", "ffce76", e=14)
cream, gray, white, black, deep, blue, red, yellow, leaf, sky, plum, mint = [
    mat(c, c)
    for c in "e0d3b3 a69c89 f8eed4 242329 101119 2264bd a42e22 ffae29 44813a 41b9d1 39355c 77bf9a".split()
]


def obj(name, geo, loc, m):
    o = b.data.objects.new(name, geo)
    S.collection.objects.link(o)
    o.location = loc
    if m:
        geo.materials.append(m)
    return o


def mesh(name, verts, faces, loc, m, bevel=0):
    geo = b.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    geo.update()
    o = obj(name, geo, loc, m)
    if bevel:
        mod = o.modifiers.new("Soft edges", "BEVEL")
        mod.width = bevel
        mod.segments = 4
        mod.harden_normals = True
        o.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return o


def box(x, y, z, w, l, h, m, r=0.003):
    return mesh(
        "box",
        [
            (a * w / 2, j * l / 2, k * h / 2)
            for k in (-1, 1)
            for j in (-1, 1)
            for a in (-1, 1)
        ],
        [
            (0, 2, 3, 1),
            (4, 5, 7, 6),
            (0, 1, 5, 4),
            (1, 3, 7, 5),
            (3, 2, 6, 7),
            (2, 0, 4, 6),
        ],
        (x, y, z),
        m,
        r,
    )


def tube(x, y, z, r, h, m, axis="z", t=1):
    n = 12 if "mesh" in sys.argv else 48
    pts = [
        (
            cos(i * tau / n) * r * (t if a == 1 else 1),
            sin(i * tau / n) * r * (t if a == 1 else 1),
            a * h / 2,
        )
        for a in (-1, 1)
        for i in range(n)
    ]
    o = mesh(
        "round",
        pts,
        [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        + [tuple(reversed(range(n))), tuple(range(n, n * 2))],
        (x, y, z),
        m,
        min(0.003, h * 0.2, r * 0.18),
    )
    o.rotation_euler = (pi / 2 if axis == "y" else 0, pi / 2 if axis == "x" else 0, 0)
    return o


def ball(x, y, z, r, m, scale=(1, 1, 1)):
    b.ops.mesh.primitive_uv_sphere_add(
        segments=12 if "mesh" in sys.argv else 28,
        ring_count=8 if "mesh" in sys.argv else 14,
        radius=r,
        location=(x, y, z),
    )
    o = b.context.object
    o.scale = scale
    o.data.materials.append(m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def line(points, r, m, cyclic=False):
    c = b.data.curves.new("cable", "CURVE")
    c.dimensions = "3D"
    c.bevel_depth = r
    c.bevel_resolution = 0 if "mesh" in sys.argv else 3
    a = c.splines.new("BEZIER")
    a.bezier_points.add(len(points) - 1)
    a.use_cyclic_u = cyclic
    for p, co in zip(a.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = "AUTO"
    return obj("wire", c, (0, 0, 0), m)


def tex(name, x, y, z, w, h, ang=0, e=0, flat=False):
    o = mesh(
        name,
        [
            (-w / 2, 0, -h / 2),
            (w / 2, 0, -h / 2),
            (w / 2, 0, h / 2),
            (-w / 2, 0, h / 2),
        ],
        [(0, 1, 2, 3)],
        (x, y, z),
        mat(name, "ffffff", 0.72, e=e, tex=name),
    )
    uv = o.data.uv_layers.new()
    for i, pt in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = pt
    o.rotation_euler = (-pi / 2 if flat else 0, ang, 0)
    return o


def light(pos, color, power, size, target=None):
    typ = "AREA" if target else "POINT"
    a = b.data.lights.new("light", typ)
    o = obj("lum", a, pos, None)
    a.energy = power
    a.color = rgb(color)[:3]
    if target:
        a.size = size
        o.rotation_euler = (
            (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        )
    else:
        a.shadow_soft_size = size
    return a


def write(x, y, z, s, size, m, top=False):
    t = b.data.curves.new("label", "FONT")
    t.body = s
    t.size = size
    t.align_x = "CENTER"
    t.align_y = "CENTER"
    o = obj("label", t, (x, y, z), m)
    o.rotation_euler.x = 0 if top else pi / 2
    return o


cam = obj("seat", b.data.cameras.new("lens"), (0, -3.4, 1.715), None)
S.camera = cam
cam.data.lens = 26.2
cam.rotation_euler = (
    (Vector((0, 0, 1.15)) - cam.location).to_track_quat("-Z", "Y").to_euler()
)
# Window, sash, soft folds
box(-1.04, 0.51, 1.4, 3.8, 0.12, 3.8, wall)
box(2.1, 0.51, 0.51, 2.55, 0.12, 1, wall)
box(0, 0, -0.055, 7, 7, 0.1, oak)
box(1.864, 0.33, 1.04, 2.17, 0.39, 0.066, wood, 0.012)
for x in [0.9, 1.57, 2.24, 2.91]:
    box(x, 0.42, 1.87, 0.059, 0.17, 1.64, oak)
    box(x, 0.32, 1.87, 0.025, 0.05, 1.64, wood)
box(2.02, 0.41, 1.86, 2.28, 0.13, 0.04, oak)
curtain = mat("curtain", "925234", 0.95, grain=43)
for i in range(7):
    ball(
        0.784 + i * 0.027,
        0.225 + cos(i * 2) * 0.034,
        2.315,
        0.06,
        curtain,
        (0.8, 0.9, 21),
    )
view = tex("eire", 2.04, 1.42, 1.63, 4.35, 2.94, e=0.92)
view.visible_shadow = False
# Posters
for i, (f, x, z, w, a) in enumerate(
    [
        ("paper", -1.566, 1.977, 0.534, -0.065),
        ("mumbai", -0.901, 2.02, 0.551, 0.047),
        ("ireland", -0.174, 2.028, 0.472, -0.034),
        ("card0", 0.248, 2.25, 0.236, 0.09),
        ("card1", 0.527, 2.139, 0.231, -0.07),
        ("card2", 0.559, 1.764, 0.209, 0.052),
        ("card3", 0.261, 1.849, 0.213, -0.14),
        ("card4", -1.173, 1.379, 0.188, 0.07),
    ]
):
    h = w * (1.375 if i < 3 else 0.94)
    tex(f, x, 0.437, z, w, h, a, 0.08)
    if i < 3:
        for j in [-1, 1]:
            box(
                x + w * 0.425 * j + a * h * 0.5,
                0.432,
                z + h * 0.47 - j * a * w * 0.4,
                0.116,
                0.001,
                0.031,
                cream,
                0.0003,
            ).rotation_euler.y = j * 0.63
    else:
        ball(x, 0.425, z + h * 0.41, 0.011, red)
# String lights
bulbs = []


def wire(x):
    return 0.31 - 0.014 * cos(x * 9), 1.563 + 0.088 * cos((x + 0.668) * 4.97)


line([(x, *wire(x)) for x in [i * 0.04 for i in range(-71, 20)]], 0.0035, black)
for i in range(29):
    x = -2.56 + i * 0.118
    y, z = wire(x)
    bulbs.append((x, y - 0.012, z - 0.032))
    tube(x, y, z - 0.011, 0.008, 0.024, brass)
    ball(x, y, z - 0.032, 0.011, hot, (1, 1, 1.32))
    light((x, y - 0.004, z - 0.026), "ffd693", 0.17, 0.035)
# Desk
box(0.185, -0.218, 0.714, 2.658, 1.263, 0.088, wood, 0.012)
box(0.185, -0.769, 0.642, 2.6, 0.1, 0.085, wood)
for x in [-1.091, 1.461]:
    for y in [-0.764, 0.305]:
        box(x, y, 0.345, 0.088, 0.083, 0.69, wood)
for x in [-0.465, 0.176, 0.816]:
    box(x, -0.825, 0.638, 0.624, 0.029, 0.094, wood)
    tube(x, -0.851, 0.641, 0.018, 0.019, brass, "y")
# CRT casing
tube(0, -0.004, 0.795, 0.259, 0.074, gray)
box(0, 0.053, 1.15, 0.612, 0.473, 0.487, gray, 0.061)
box(0, -0.179, 1.145, 0.722, 0.246, 0.639, cream, 0.041)
box(0, -0.298, 1.172, 0.633, 0.041, 0.508, gray, 0.031)
box(0, -0.317, 1.172, 0.604, 0.03, 0.478, deep, 0.021)
screen = tex("hill", 0, -0.333, 1.172, 0.576, 0.435, e=1.38)
screen.name = "Screen"
write(-0.201, -0.305, 0.875, "A N I K E T    •    4 7", 0.023, black)
for i in range(5):
    tube(0.032 + i * 0.03, -0.308, 0.877, 0.009, 0.014, gray, "y")
tube(0.26, -0.31, 0.881, 0.024, 0.021, gray, "y")
tube(0.21, -0.31, 0.881, 0.006, 0.02, led, "y")
tex("dns", 0.347, -0.349, 1.24, 0.088, 0.081, -0.09, 0.08)
tex("roll", -0.217, -0.346, 0.892, 0.103, 0.075, 0.105)
# Lanyard outside casing
line(
    [
        (-0.327, -0.237, 1.466),
        (-0.376, -0.255, 1.436),
        (-0.416, -0.323, 1.264),
        (-0.401, -0.332, 1.106),
        (-0.382, -0.311, 1.273),
        (-0.365, -0.26, 1.428),
    ],
    0.004,
    blue,
)
tube(-0.403, -0.337, 1.104, 0.012, 0.006, brass, "y")
box(-0.411, -0.345, 1.047, 0.082, 0.009, 0.099, white).rotation_euler.y = 0.086
tex("nci", -0.408, -0.351, 1.074, 0.08, 0.026, 0.086)
for j in range(2):
    box(
        -0.411, -0.351, 1.034 - 0.011 * j, 0.058, 0.001, 0.004, gray
    ).rotation_euler.y = 0.086
# Tower
box(0.554, 0.006, 1.05, 0.281, 0.593, 0.585, cream, 0.021)
box(0.554, -0.293, 1.05, 0.268, 0.039, 0.57, cream, 0.015)
for j in range(3):
    z = 1.28 - j * 0.057
    box(0.554, -0.318, z, 0.231, 0.018, 0.052, gray)
    box(0.554, -0.327, z, 0.216, 0.009, 0.041, cream)
    if j != 1:
        box(0.545, -0.333, z + 0.006, 0.173, 0.007, 0.006, deep)
        box(0.636, -0.335, z - 0.01, 0.036, 0.006, 0.009, gray)
        box(0.484, -0.335, z - 0.01, 0.012, 0.003, 0.004, led)
for j in range(7):
    box(0.55, -0.315, 0.792 + j * 0.015, 0.173, 0.007, 0.006, black)
tube(0.554, -0.322, 1.028, 0.037, 0.021, gray, "y")
tube(0.554, -0.337, 1.028, 0.03, 0.015, cream, "y")
for j in range(2):
    tube(0.528 + j * 0.044, -0.319, 0.922, 0.006, 0.015, [led, orange][j], "y")
box(0.464, -0.314, 1.086, 0.041, 0.01, 0.044, blue)
write(0.464, -0.32, 1.086, "XP", 0.022, white)
exec(Path("studio/props.py").read_text())
keyboard()
line(
    [(0.32, -0.44, 0.793), (0.354, -0.406, 0.787), (0.408, -0.123, 0.769)], 0.006, black
)
box(0.567, -0.587, 0.763, 0.288, 0.324, 0.01, plum)
ball(0.553, -0.574, 0.785, 0.064, cream, (0.88, 1.54, 0.68))
box(0.553, -0.617, 0.825, 0.007, 0.061, 0.005, gray)
line(
    [
        (0.553, -0.51, 0.789),
        (0.54, -0.415, 0.767),
        (0.674, -0.37, 0.769),
        (0.715, -0.102, 0.77),
    ],
    0.005,
    gray,
)


# Books
def books(x, y, z, n):
    for i in range(n):
        xx = x + R(-0.024, 0.024)
        zz = z + i * 0.056 + 0.028
        box(xx, y, zz, 0.42, 0.242, 0.051, [green, red, plum][i % 3])
        tex(["book", "book2", "book3"][i % 3], xx, y - 0.122, zz, 0.414, 0.051)


offsetStart = len(S.objects)
# Boombox
x = -1.24
z = 1.069
box(x, 0.08, z, 0.546, 0.217, 0.279, black, 0.018)
box(x, -0.032, z, 0.523, 0.022, 0.253, pewter, 0.006)
box(x, -0.048, z, 0.507, 0.015, 0.238, black)
for i in [-1, 1]:
    for k, m in enumerate([gray, deep, black, deep, pewter]):
        tube(
            x + 0.166 * i,
            -0.058 - k * 0.006,
            z - 0.026,
            [0.085, 0.08, 0.064, 0.043, 0.027][k],
            0.012,
            m,
            "y",
        )
    box(x + 0.186 * i, 0.09, z + 0.171, 0.017, 0.032, 0.106, black)
    tube(x + 0.214 * i, -0.067, z + 0.087, 0.021, 0.027, pewter, "y")
box(x, 0.09, z + 0.217, 0.386, 0.034, 0.023, black)
box(x, -0.062, z + 0.077, 0.341, 0.015, 0.033, orange)
for i in range(32):
    box(
        x - 0.156 + i * 0.01,
        -0.072,
        z + 0.075,
        0.002,
        0.003,
        0.012 if i % 4 else 0.024,
        deep,
    )
box(x, -0.064, z - 0.025, 0.149, 0.01, 0.115, gray)
box(x, -0.072, z - 0.026, 0.137, 0.01, 0.098, deep)
for i in [-1, 1]:
    tube(x + 0.037 * i, -0.082, z - 0.02, 0.012, 0.012, cream, "y")
for i in range(7):
    box(
        x - 0.067 + i * 0.022,
        0.006,
        z + 0.145,
        0.019,
        0.06,
        0.019,
        red if i == 0 else gray,
    )
line([(x - 0.154, 0.115, 1.193), (x - 0.296, 0.115, 1.471)], 0.003, pewter)
for ob in list(S.objects)[offsetStart:]:
    ob.location += Vector((-0.675, -0.079, 0.004))
offsetStart = len(S.objects)
# Globe
tube(-0.856, 0, 0.891, 0.097, 0.045, oak)
tube(-0.856, 0, 0.958, 0.012, 0.1, brass)
planet = mat("world", "107288", 0.46)
nt = planet.node_tree
land = nt.nodes.new("ShaderNodeTexNoise")
land.inputs["Scale"].default_value = 3.35
land.inputs["Detail"].default_value = 7
ramp = nt.nodes.new("ShaderNodeValToRGB")
for q, a, g in zip(ramp.color_ramp.elements, [0.50, 0.518], ["124571", "c39253"]):
    q.position = a
    q.color = rgb(g)
nt.links.new(land.outputs[0], ramp.inputs[0])
nt.links.new(ramp.outputs[0], nt.nodes.get("Principled BSDF").inputs["Base Color"])
ball(-0.856, 0, 1.07, 0.139, planet)
for deg in [-60, -30, 0, 30, 60]:
    t = radians(deg)
    line(
        [
            (
                -0.856 + cos(j * tau / 32) * 0.14 * cos(t),
                sin(j * tau / 32) * 0.14 * cos(t),
                1.07 + 0.14 * sin(t),
            )
            for j in range(32)
        ],
        0.00062,
        brass,
        True,
    )
    line(
        [
            (
                -0.856 + cos(j * tau / 32) * 0.14 * cos(t),
                cos(j * tau / 32) * 0.14 * sin(t),
                1.07 + 0.14 * sin(j * tau / 32),
            )
            for j in range(32)
        ],
        0.00062,
        brass,
        True,
    )
line(
    [
        (-0.856 + cos(j * tau / 32) * 0.159, 0, 1.07 + sin(j * tau / 32) * 0.159)
        for j in range(32)
    ],
    0.006,
    brass,
    True,
)
for ob in list(S.objects)[offsetStart:]:
    ob.location += Vector((-0.59, -0.068, 0.068))
# Lamp
tube(-0.584, -0.209, 0.78, 0.115, 0.041, green)
tube(-0.584, -0.209, 0.807, 0.049, 0.024, brass)
line(
    [
        (-0.584, -0.21, 0.81),
        (-0.654, -0.169, 1.278),
        (-0.58, -0.212, 1.42),
        (-0.514, -0.263, 1.364),
    ],
    0.013,
    brass,
)
b.ops.mesh.primitive_cone_add(
    vertices=64,
    radius1=0.151,
    radius2=0.066,
    depth=0.177,
    end_fill_type="NOTHING",
    location=(-0.567, -0.278, 1.267),
)
shade = b.context.object
shade.rotation_euler.x = -0.30
shade.data.materials.append(green)
shade.modifiers.new("Shell", "SOLIDIFY").thickness = 0.004
rim = shade.modifiers.new("Lip", "BEVEL")
rim.width = 0.0015
rim.segments = 3
tube(-0.567, -0.252, 1.353, 0.068, 0.013, brass).rotation_euler.x = -0.30
lampBall = ball(-0.567, -0.29, 1.246, 0.041, hot)
lampBall.visible_shadow = False
bulb = b.data.lights.new("Task beam", "SPOT")
spot = obj("Lamp socket", bulb, (-0.567, -0.281, 1.274), None)
spot.rotation_euler = (
    (Vector((-0.69, -0.566, 0.76)) - spot.location).to_track_quat("-Z", "Y").to_euler()
)
bulb.spot_size = radians(99)
bulb.spot_blend = 0.61
bulb.shadow_soft_size = 0.028
# Switch + colourful patch leads
box(0.942, -0.372, 0.823, 0.377, 0.269, 0.121, black, 0.009)
box(0.942, -0.512, 0.823, 0.365, 0.017, 0.107, pewter)
tex("switch", 0.935, -0.369, 0.885, 0.213, 0.053, flat=True)
for j in range(8):
    x = 0.792 + j * 0.042
    box(x, -0.523, 0.81, 0.032, 0.009, 0.04, deep)
    box(x, -0.523, 0.848, 0.01, 0.005, 0.006, led if j % 2 == 0 else gray)
    if j % 2 == 0:
        m = [sky, yellow, red, mint][j // 2]
        box(x, -0.552, 0.81, 0.029, 0.055, 0.034, m)
        line(
            [
                (x, -0.572, 0.81),
                (x, -0.631 - j * 0.024, 0.793),
                (x + 0.065, -0.698 - j * 0.02, 0.769),
                (1.228, -0.674 - j * 0.018, 0.769),
                (1.407, -0.533, 0.77),
                (1.404, -0.172, 0.768),
                (1.405, 0.206, 0.77),
                (1.416, 0.432, 0.32),
            ],
            0.008,
            m,
        )
# Notebook
box(-0.899, -0.591, 0.779, 0.383, 0.252, 0.04, cream)
box(-0.899, -0.591, 0.802, 0.393, 0.256, 0.011, plum)
tex("journal", -0.902, -0.566, 0.809, 0.35, 0.112, flat=True)
for i in range(13):
    tube(-1.076, -0.7 + i * 0.018, 0.791, 0.021, 0.004, pewter, "y")
tube(-0.879, -0.661, 0.815, 0.007, 0.305, yellow, "x")
# Jelly & stapler
tube(-0.926, -0.273, 0.772, 0.142, 0.024, white)
jelly = mat("jelly", "ffbc3e", 0.054)
gel = jelly.node_tree.nodes["Principled BSDF"]
gel.inputs["Transmission Weight"].default_value = 0.96
gel.inputs["IOR"].default_value = 1.15
lathe(
    -0.926,
    -0.273,
    0.785,
    [
        (0, 0),
        (0.125, 0),
        (0.134, 0.012),
        (0.131, 0.026),
        (0.117, 0.128),
        (0.105, 0.142),
        (0.087, 0.145),
        (0, 0.145),
    ],
    jelly,
    0.017,
)
box(-0.926, -0.273, 0.82, 0.18, 0.046, 0.014, black, 0.006)
box(-0.926, -0.273, 0.83, 0.17, 0.041, 0.007, pewter)
box(-0.997, -0.273, 0.845, 0.035, 0.035, 0.043, black)
tube(-0.999, -0.273, 0.845, 0.008, 0.055, pewter, "y")
box(-0.92, -0.273, 0.854, 0.16, 0.034, 0.013, pewter).rotation_euler.y = -0.16
box(-0.926, -0.273, 0.875, 0.183, 0.049, 0.03, red, 0.012).rotation_euler.y = -0.16
# Mug
offsetStart = len(S.objects)
lathe(
    0.918,
    -0.019,
    0.76,
    [
        (0, 0),
        (0.072, 0),
        (0.084, 0.012),
        (0.085, 0.19),
        (0.084, 0.197),
        (0.079, 0.198),
        (0.077, 0.19),
        (0.076, 0.02),
        (0, 0.02),
    ],
    china,
)
tube(0.918, -0.019, 0.952, 0.078, 0.002, oak)
line(
    [
        (1, -0.027, 0.93),
        (1.067, -0.027, 0.921),
        (1.071, -0.027, 0.832),
        (1, -0.027, 0.798),
    ],
    0.014,
    china,
)
for i, s in enumerate(["WORLD'S", "BEST", "BOSS"]):
    write(0.918, -0.105, 0.897 - i * 0.033, s, 0.026, black)
for ob in list(S.objects)[offsetStart:]:
    ob.location += Vector((0.452, -0.395, 0))
# Plant
# Alarm, pencils and diskettes
for i in range(4):
    xx = -0.539 + i * 0.007
    box(xx, -0.627, 0.765 + i * 0.012, 0.192, 0.172, 0.011, [black, blue, red, plum][i])
    box(xx, -0.649, 0.771 + i * 0.012, 0.146, 0.094, 0.002, cream)
    box(xx, -0.57, 0.771 + i * 0.012, 0.081, 0.042, 0.003, pewter)
    box(xx, -0.651, 0.773 + i * 0.012, 0.122, 0.003, 0.001, red)
tex("route", -0.524, -0.658, 0.809, 0.116, 0.061, flat=True)
for j in [-1, 1]:
    ball(-0.403 + 0.05 * j, -0.369, 0.774, 0.016, brass)
    ball(-0.403 + 0.052 * j, -0.369, 0.949, 0.036, red, (1, 0.85, 0.66))
tube(-0.403, -0.369, 0.865, 0.09, 0.058, red, "y")
tube(-0.403, -0.401, 0.865, 0.082, 0.01, brass, "y")
tube(-0.403, -0.41, 0.865, 0.074, 0.009, white, "y")
for i in range(12):
    a = i * pi / 6
    box(
        -0.403 + sin(a) * 0.064,
        -0.417,
        0.865 + cos(a) * 0.064,
        0.004,
        0.004,
        0.01,
        black,
    ).rotation_euler.y = a
for a in [1.01, -0.87]:
    line(
        [
            (-0.403, -0.421, 0.865),
            (-0.403 + sin(a) * 0.047, -0.421, 0.865 + 0.047 * cos(a)),
        ],
        0.003,
        black,
    )
tube(-0.403, -0.426, 0.865, 0.009, 0.009, red, "y")
offsetStart = len(S.objects)
tube(-1.39, -0.423, 0.848, 0.071, 0.18, plum)
for j in range(9):
    tube(
        -1.39 + R(-0.044, 0.044),
        -0.423 + R(-0.044, 0.044),
        0.93,
        0.009,
        R(0.223, 0.355),
        [yellow, red, mint][j % 3],
    ).rotation_euler.y = R(-0.43, 0.43)
for ob in list(S.objects)[offsetStart:]:
    ob.location += Vector((0.362, 0.561, 0))
offsetStart = len(S.objects)
# Bear beside switch
muzzle = mat("muzzle", "e7c791", 0.9)
fur = mat("fur", "b47543", 0.92, grain=145)
ball(1.368, -0.465, 0.908, 0.123, fur, (1, 1, 1.19))
ball(1.368, -0.46, 1.088, 0.118, fur)
for j in [-1, 1]:
    ball(1.368 + j * 0.092, -0.46, 1.174, 0.047, fur)
    ball(1.368 + j * 0.091, -0.493, 1.175, 0.029, muzzle)
    ball(1.368 + j * 0.049, -0.569, 1.103, 0.012, deep)
    ball(1.368 + j * 0.116, -0.572, 0.819, 0.063, fur)
    ball(1.368 + j * 0.122, -0.497, 0.921, 0.048, fur, (1, 1, 1.44))
ball(1.368, -0.566, 1.05, 0.05, muzzle, (1, 0.6, 0.77))
ball(1.368, -0.599, 1.067, 0.016, deep)
tube(1.368, -0.46, 0.997, 0.098, 0.039, red)
for ob in list(S.objects)[offsetStart:]:
    ob.location += Vector((-0.122, 0.252, 0))
for ob in list(S.objects)[offsetStart:]:
    if ob.data.materials[0] in [fur, muzzle]:
        coat(ob)
# Small toy car
box(0.961, 0.189, 1.108, 0.178, 0.081, 0.049, yellow, 0.012)
box(0.964, 0.189, 1.14, 0.095, 0.073, 0.04, yellow, 0.011)
box(0.964, 0.148, 1.141, 0.078, 0.004, 0.023, black)
for xx in [0.909, 1.013]:
    tube(xx, 0.149, 1.1, 0.025, 0.013, deep, "y")
    tube(xx, 0.14, 1.1, 0.012, 0.014, gray, "y")
# graduation keepsake
tube(1.17, 0.166, 1.093, 0.065, 0.044, black)
tube(1.17, 0.166, 1.183, 0.016, 0.143, brass)
lathe(
    1.17,
    0.166,
    1.211,
    [
        (0, 0),
        (0.028, 0.004),
        (0.048, 0.025),
        (0.061, 0.061),
        (0.067, 0.093),
        (0.073, 0.099),
        (0.072, 0.103),
        (0.064, 0.102),
        (0.057, 0.071),
        (0.035, 0.025),
        (0, 0.01),
    ],
    brass,
    0.045,
)
for i in [-1, 1]:
    line(
        [
            (1.17 + i * 0.071, 0.166, 1.297),
            (1.17 + i * 0.104, 0.166, 1.303),
            (1.17 + i * 0.04, 0.166, 1.221),
        ],
        0.006,
        brass,
    )
detail()
# Toy robot
for i in [-1, 1]:
    box(0.554 + i * 0.032, -0.026, 1.365, 0.04, 0.075, 0.05, black)
    ball(0.554 + i * 0.077, -0.026, 1.425, 0.024, red)
box(0.554, -0.026, 1.419, 0.121, 0.07, 0.092, blue, 0.013)
box(0.554, -0.026, 1.496, 0.136, 0.092, 0.081, cream, 0.014)
box(0.554, -0.075, 1.496, 0.108, 0.009, 0.05, deep)
for j in [-1, 1]:
    tube(0.554 + j * 0.026, -0.081, 1.5, 0.009, 0.006, sky, "y")
tube(0.554, -0.026, 1.556, 0.004, 0.046, black)
ball(0.554, -0.026, 1.578, 0.011, red)
exec(Path("studio/materials.py").read_text())
for material in b.data.materials:
    if material.node_tree:
        pbr(material)
sun = light((2.36, 0.98, 1.836), "ffbe70", 290, 0.31, (-0.222, -0.73, 0.716))


# Export the projected screen corners to drive the runtime transition
def export(width, place, on, samples, name):
    S.render.resolution_x = width
    S.render.resolution_y = width * 5 // 8
    S.cycles.samples = samples
    S.cycles.adaptive_threshold = 0.03 if samples >= 256 else 0.065
    m = view.data.materials[0]
    m.node_tree.nodes.get("Image Texture").image = b.data.images.load(
        str(
            (
                P / "india.webp"
                if place == "india"
                else Path("studio/prints/eire.webp").resolve()
            )
        ),
        check_existing=True,
    )
    sun.color = rgb("ffbe70" if place == "eire" else "879cfc")[:3]
    sun.energy = 445 if place == "eire" else 112
    ambient.inputs["Color"].default_value = (
        (0.85, 0.73, 0.65, 1) if place == "eire" else (0.52, 0.65, 0.95, 1)
    )
    lampBall.data.materials[0] = hot if on else gray
    bulb.energy = 67 if on else 0
    hot.node_tree.nodes.get("Principled BSDF").inputs[
        "Emission Strength"
    ].default_value = 30
    S.render.filepath = str(P / (name + ".webp"))
    b.context.view_layer.update()
    data = []
    for p in [
        (-0.288, -0.333, 1.3895),
        (0.288, -0.333, 1.3895),
        (0.288, -0.333, 0.9545),
        (-0.288, -0.333, 0.9545),
    ]:
        q = world_to_camera_view(S, cam, Vector(p))
        data.append((q.x, 1 - q.y))
    print("screen", data, flush=True)
    b.ops.render.render(write_still=True)
    return data


exec(Path("studio/export.py").read_text())


def pose(k):
    cam.location = Vector((0, -3.4, 1.715)).lerp(Vector((0, -2.36, 1.172)), k)
    cam.data.lens = 26.2 + 18.8 * k
    aim = Vector((0, 0, 1.15)).lerp(Vector((0, -0.333, 1.172)), k)
    cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
    b.context.view_layer.update()


def motion():
    import subprocess

    frames = Path("studio/work/frames").resolve()
    frames.mkdir(exist_ok=True)
    for place in ["eire", "india"]:
        for on in [True, False]:
            name = place + ("On" if on else "Off")
            for i in range(25):
                pose((1 - cos(pi * i / 24)) / 2)
                export(1152, place, on, 32, str(frames / str(i)))
            subprocess.run(
                [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-y",
                    "-framerate",
                    "24",
                    "-i",
                    str(frames / "%d.webp"),
                    "-frames:v",
                    "25",
                    "-c:v",
                    "libx264",
                    "-preset",
                    "fast",
                    "-crf",
                    "16",
                    "-pix_fmt",
                    "yuv420p",
                    "-movflags",
                    "+faststart",
                    str(P / (name + ".mp4")),
                ],
                check=True,
            )


if "motion" in sys.argv:
    motion()
elif "mesh" in sys.argv:
    geometry()
elif "close" in sys.argv or "final" in sys.argv:
    near = "close" in sys.argv
    pose(int(near))
    for place in ["eire", "india"]:
        for on in [True, False]:
            export(
                2560,
                place,
                on,
                256,
                place + ("-projB" if near else "-projA") + ("" if on else "_off"),
            )
else:
    export(1440, "eire", True, 32, str(Path("studio/work/preview").resolve()))

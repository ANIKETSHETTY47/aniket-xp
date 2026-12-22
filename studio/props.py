import bmesh

clay = mat("terracotta", "b35638", 0.8)
china = mat("glaze", "f3ead4", 0.16)


def leafBlade(pts, faces, pos):
    bm = bmesh.new()
    vs = [bm.verts.new(x) for x in pts]
    for f in faces:
        bm.faces.new([vs[i] for i in f]).smooth = True
    g = b.data.meshes.new("Blade")
    bm.to_mesh(g)
    bm.free()
    obj("Blade", g, pos, leaf)


def lathe(x, y, z, profile, m, flute=0):
    pts = []
    faces = []
    n = 96
    for j, (r, h) in enumerate(profile):
        for i in range(n):
            a = i * tau / n
            rad = r * (1 + flute * sin(a * 16))
            pts.append((cos(a) * rad, sin(a) * rad, h))
            if j:
                k = n * (j - 1)
                v = (i + 1) % n
                faces.append((k + i, k + v, k + n + v, k + n + i))
    o = mesh("turned", pts, faces, (x, y, z), m)
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def keyboard():
    tilt = radians(6)

    def part(x, y, z, w, l, h, m, r):
        ob = box(
            x,
            -0.56 + y * cos(tilt) - z * sin(tilt),
            0.788 + z * cos(tilt) + y * sin(tilt),
            w,
            l,
            h,
            m,
            r,
        )
        ob.rotation_euler.x = tilt

    part(0, 0, 0, 0.775, 0.245, 0.031, cream, 0.008)
    box(0, -0.466, 0.771, 0.684, 0.022, 0.026, gray)
    for start, length in [(0, 15), (15.5, 3), (19, 4)]:
        part(
            -0.368 + (start + length / 2) * 0.032,
            -0.02,
            0.016,
            0.032 * length + 0.006,
            0.167,
            0.006,
            deep,
            0.002,
        )

    def row(j, x, widths):
        for a in widths:
            w = abs(a)
            xx = -0.368 + (x + w / 2) * 0.032
            if a:
                y = (2 - j) * 0.033 - 0.019
                m = gray if a < 0 else white
                part(xx, y, 0.032, w * 0.032 - 0.002, 0.031, 0.024, m, 0.004)
                part(xx, y, 0.044, w * 0.032 - 0.006, 0.026, 0.008, m, 0.003)
            x += w

    for j, keys in enumerate(
        [
            [1] * 13 + [-2],
            [-1.5] + [1] * 12 + [-1.5],
            [-1.75] + [1] * 11 + [-2.25],
            [-2.25] + [1] * 10 + [-2.75],
            [-1.5, -1.5, -1.5, 6, -1.5, -1.5, -1.5],
        ]
    ):
        row(j, 0, keys)
        row(j, 19, [-1] * 4 if j == 0 else [2, 1, -1] if j == 4 else [1, 1, 1, -1])
        if j != 2:
            row(j, 16.5 if j == 3 else 15.5, [-1] if j == 3 else [-1] * 3)
    for x in [2, 6.5, 11, 15.5]:
        row(-1.32, x, [1] * 4 if x < 15 else [-1] * 3)
    row(-1.32, 0, [-1])
    for j in range(3):
        part(
            0.26 + 0.031 * j,
            0.091,
            0.019,
            0.016,
            0.006,
            0.007,
            led if not j else gray,
            0.002,
        )


def coat(ob):
    if "mesh" in sys.argv:
        return
    ob.modifiers.new("Plush", "PARTICLE_SYSTEM")
    hair = ob.particle_systems[-1].settings
    hair.type = "HAIR"
    hair.count = 2200
    hair.hair_length = 0.008
    hair.child_type = "INTERPOLATED"
    hair.rendered_child_count = 9
    hair.child_length = 1.0
    hair.root_radius = 0.52
    hair.tip_radius = 0.05
    hair.radius_scale = 0.00075
    hair.roughness_2 = 0.003

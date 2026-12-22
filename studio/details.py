# Lighting and lived-in details for the wider composition.
def scanned(name, scale, amount):
    m = mat(name, "c89b73")
    nt = m.node_tree
    p = nt.nodes.get("Principled BSDF")
    v = nt.nodes.new("ShaderNodeTexCoord")
    mul = nt.nodes.new("ShaderNodeVectorMath")
    mul.operation = "MULTIPLY"
    mul.inputs[1].default_value = (scale, scale, scale)
    nt.links.new(v.outputs["Object"], mul.inputs[0])
    for channel in ["diff", "rough"]:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.projection = "BOX"
        t.projection_blend = 0.12
        t.image = b.data.images.load(
            str(Path("studio/work", name + "_" + channel + ".jpg").resolve())
        )
        nt.links.new(mul.outputs[0], t.inputs[0])
        if channel == "diff":
            mix = nt.nodes.new("ShaderNodeMixRGB")
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1
            mix.inputs[2].default_value = (*amount, 1)
            nt.links.new(t.outputs[0], mix.inputs[1])
            nt.links.new(mix.outputs[0], p.inputs["Base Color"])
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.32
            bump.inputs["Distance"].default_value = 0.004
            nt.links.new(t.outputs[0], bump.inputs["Height"])
            nt.links.new(bump.outputs[0], p.inputs["Normal"])
        else:
            t.image.colorspace_settings.name = "Non-Color"
            nt.links.new(t.outputs[0], p.inputs["Roughness"])
    return m


def detail():
    # Shelf boards, supports, varied bindings
    binds = [
        mat(c, c, 0.7, grain=85)
        for c in [
            "8e3932",
            "5e725b",
            "284452",
            "4c3038",
            "454041",
            "af7846",
            "ad9e7d",
            "252033",
        ]
    ]
    cashmere = mat("knit", "364053", 0.86, grain=264)
    for z in [0.075, 0.486, 0.915]:
        box(-1.854, -0.119, z, 1.26, 0.601, 0.039, wood, 0.008)
    for x in [-2.471, -1.805, -1.247]:
        box(x, -0.11, 0.491, 0.039, 0.592, 0.887, oak)
    for top in [0.096, 0.506]:
        for dx in [-2.451, -1.784]:
            x = dx
            while x < dx + 0.461:
                w = R(0.028, 0.072)
                h = R(0.197, 0.361)
                y = R(-0.26, -0.174)
                box(x + w / 2, y, top + h / 2, w, 0.288, h, random.choice(binds))
                for k in range(random.randint(2, 4)):
                    box(
                        x + w / 2,
                        y - 0.145,
                        top + h * 0.8 - k * 0.013,
                        0.72 * w,
                        0.003,
                        R(0.002, 0.006),
                        brass,
                    )
                box(x + w / 2, y - 0.145, top + 0.033, w * 0.864, 0.003, 0.009, gray)
                x += w + 0.003
    # a few titles standing behind desk
    for i in range(7):
        x = -1.071 + 0.05 * i
        h = R(0.21, 0.41)
        box(x, 0.15, 0.758 + h / 2, 0.046, 0.265, h, binds[i])
        for z in [0.79, 0.795, 0.758 + h - 0.032]:
            box(x, 0.016, z, 0.039, 0.003, 0.004, brass)
        write(
            x,
            0.013,
            0.744 + h * 0.55,
            ["Linux", "Atlas", "TCP / IP", "NCI", "Bash", "Networks", "Dublin"][i],
            0.023,
            cream,
        ).rotation_euler.y = pi / 2
    # backpack with shoulder straps under desk
    box(-0.937, -0.622, 0.29, 0.41, 0.26, 0.57, cashmere, 0.095)
    box(-0.937, -0.752, 0.19, 0.366, 0.13, 0.276, cashmere, 0.051)
    line(
        [
            (-1.098, -0.782, 0.046),
            (-1.092, -0.788, 0.297),
            (-0.936, -0.785, 0.322),
            (-0.79, -0.782, 0.296),
            (-0.782, -0.78, 0.043),
        ],
        0.007,
        gray,
    )
    line(
        [
            (-1.05, -0.62, 0.554),
            (-1, -0.619, 0.625),
            (-0.904, -0.61, 0.621),
            (-0.852, -0.62, 0.554),
        ],
        0.015,
        black,
    )
    box(-0.937, -0.822, 0.234, 0.072, 0.008, 0.055, oak)
    for x in [-1.15, -0.716]:
        line(
            [
                (x, -0.59, 0.48),
                (x + (-0.12 if x < -1 else 0.12), -0.574, 0.28),
                (x, -0.516, 0.085),
            ],
            0.023,
            cashmere,
        )
    # cables, floor and skirting
    for j in range(4):
        x = R(-0.35, 0.49)
        line(
            [
                (x, 0.204, 0.897),
                (x, 0.418, 0.685),
                (0.435 + R(-0.11, 0.14), 0.337, 0.114),
                (0.64, 0.36, 0.066),
                (1.32, 0.37, 0.11),
            ],
            0.008,
            black,
        )
    box(-0.02, 0.413, 0.057, 5, 0.06, 0.114, oak)
    box(1.896, 0.35, 0.475, 0.671, 0.123, 0.707, gray)
    for j in range(15):
        box(1.574 + j * 0.049, 0.293, 0.471, 0.034, 0.071, 0.73, cream, 0.014)
    # A cardboard box of books sitting on the floor
    box(0.587, -0.647, 0.163, 0.508, 0.433, 0.326, oak)
    for i in range(5):
        box(
            0.39 + i * 0.089, -0.679, 0.322, 0.08, 0.28, R(0.092, 0.208), binds[i]
        ).rotation_euler.y = R(-0.18, 0.18)
    box(0.587, -0.931, 0.32, 0.509, 0.175, 0.012, oak).rotation_euler.x = 0.28
    # journal paper edges, a loop of headphones, cassette and a pencil
    for j in range(6):
        box(
            -0.878, -0.56, 0.761 + 0.002 * j, 0.362, 0.28, 0.002, cream, 0.0003
        ).rotation_euler.z = R(-0.26, 0.1)
    for x in [0.68, 0.775]:
        ball(x, -0.72, 0.786, 0.049, black, (1, 1.24, 0.65))
    line(
        [
            (0.648, -0.732, 0.788),
            (0.642, -0.62, 0.791),
            (0.765, -0.611, 0.796),
            (0.805, -0.724, 0.788),
        ],
        0.007,
        black,
    )
    for i in range(2):
        box(
            -0.612, -0.451 + i * 0.01, 0.777 + i * 0.021, 0.149, 0.083, 0.019, black
        ).rotation_euler.z = 0.33
        for x in [-0.577, -0.644]:
            tube(x, -0.448 + i * 0.01, 0.788 + i * 0.021, 0.009, 0.003, gray)
    # mesh of tiny perforations on radio speakers
    for x in [-2.061, -1.729]:
        for i in range(-9, 10):
            l = sqrt(0.078**2 - (i * 0.008) ** 2)
            box(x + i * 0.008, -0.172, 1.05, 0.0013, 0.0013, l * 2, black)
            box(x, -0.173, 1.05 + i * 0.008, l * 2, 0.0013, 0.0013, black)
    # actual plants with arching leaves
    for x, y, z, f in [(1.74, 0.19, 1.075, 1.1), (1.336, -0.01, 0.758, 0.66)]:
        tube(x, y, z + 0.077 * f, 0.08 * f, 0.15 * f, clay, t=1.35)
        tube(x, y, z + 0.144 * f, 0.112 * f, 0.045 * f, clay)
        tube(x, y, z + 0.169 * f, 0.105 * f, 0.004, black)
        for i in range(24):
            a = R(0, tau)
            r = R(0.08, 0.229)
            h = R(0.11, 0.38) - r * 0.48
            pts = []
            faces = []
            for j in range(12):
                k = j / 11
                l = k * r
                for s in [-1, 0, 1]:
                    w = 0.026 * sin(pi * k) ** 0.5 * s
                    pts.append(
                        (
                            (l * cos(a) - w * sin(a)) * f,
                            (l * sin(a) + w * cos(a)) * f,
                            (h * k + 0.053 * sin(pi * k) + abs(w) * 0.4) * f,
                        )
                    )
                if j:
                    for m in [0, 1]:
                        n = j * 3 + m
                        faces.append((n - 3, n - 2, n + 1, n))
            line(
                [
                    (x, y, z + 0.164 * f),
                    (x + 0.018 * f * cos(a), y + 0.018 * f * sin(a), z + 0.21 * f),
                ],
                0.0025 * f,
                leaf,
            )
            leafBlade(
                pts,
                faces,
                (x + 0.018 * f * cos(a), y + 0.018 * f * sin(a), z + 0.21 * f),
            )

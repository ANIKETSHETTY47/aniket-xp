"""Generate one Draco projection hull, separate glass and calibrated pick volumes."""


def geometry():
    def camera(k):
        pose(k)
        return dict(
            pos=list(cam.location),
            quat=list(cam.rotation_euler.to_quaternion()),
            fov=degrees(2 * atan(36 / 1.6 / 2 / cam.data.lens)),
        )

    hotBoxes = []

    def hot(key, label, pos, size):
        hotBoxes.append(dict(key=key, label=label, pos=pos, size=size))

    hot("desk", "Use computer", (0, -0.303, 1.15), (0.72, 0.023, 0.63))
    hot("boot", "Power on", (0.554, -0.288, 1.05), (0.28, 0.11, 0.58))
    hot("view", "Switch view", (1.98, 0.44, 1.93), (2.14, 0.04, 1.73))
    for f in (
        "paper",
        "mumbai",
        "ireland",
        "card0",
        "card1",
        "card2",
        "card3",
        "card4",
    ):
        ob = b.data.objects[f]
        hot(
            f,
            dict(paper="Dunder Mifflin", mumbai="Mumbai", ireland="Ireland").get(
                f, "Postcard"
            ),
            list(ob.location),
            (ob.dimensions.x, 0.012, ob.dimensions.z),
        )
    for x, y, z in bulbs:
        hot("lights", "Fairy lights", (x, y, z), (0.125, 0.05, 0.077))
    for data in [
        ("lamp", "Desk lamp", (-0.57, -0.27, 1.24), (0.305, 0.17, 0.27)),
        ("lamp", "Desk lamp", (-0.604, -0.21, 0.99), (0.129, 0.13, 0.43)),
        ("resume", "My Résumé", (-0.406, -0.35, 1.114), (0.091, 0.027, 0.24)),
        ("azure", "DNS first!", (0.347, -0.36, 1.24), (0.091, 0.022, 0.087)),
        ("kube", "Rollback?", (-0.217, -0.363, 0.892), (0.11, 0.022, 0.08)),
        ("azure", "Azure network lab", (0.942, -0.451, 0.826), (0.38, 0.223, 0.14)),
        ("radio", "Boombox", (-1.895, -0.08, 1.08), (0.552, 0.226, 0.32)),
        ("globe", "My journey", (-1.446, -0.067, 1.13), (0.32, 0.23, 0.37)),
        ("jelly", "Stapler in jelly", (-0.925, -0.28, 0.858), (0.28, 0.24, 0.17)),
        ("terminal", "Command Prompt", (0, -0.56, 0.817), (0.77, 0.24, 0.07)),
        ("files", "Project disks", (-0.522, -0.627, 0.789), (0.20, 0.17, 0.056)),
        ("paint", "Paint", (0.55, -0.58, 0.798), (0.16, 0.18, 0.06)),
        ("gpu", "MSc notebook", (-0.899, -0.591, 0.79), (0.39, 0.25, 0.06)),
        ("clock", "World clock", (-0.403, -0.39, 0.859), (0.18, 0.07, 0.217)),
        ("bot", "Robot", (0.554, -0.04, 1.466), (0.18, 0.108, 0.248)),
        ("bear", "Teddy bear", (1.246, -0.21, 0.99), (0.32, 0.22, 0.46)),
        ("mug", "World’s best boss", (1.37, -0.43, 0.867), (0.24, 0.17, 0.2)),
        ("plant", "Water plant", (1.74, 0.19, 1.365), (0.41, 0.25, 0.58)),
        ("toy", "Toy car", (0.96, 0.18, 1.115), (0.18, 0.09, 0.10)),
        ("certs", "Certifications", (1.17, 0.166, 1.2), (0.20, 0.13, 0.26)),
        ("bag", "Backpack", (-0.94, -0.7, 0.3), (0.45, 0.24, 0.6)),
        ("gateway", "Runbook archive", (0.587, -0.647, 0.21), (0.51, 0.43, 0.42)),
        ("computer", "Reference books", (-0.924, 0.119, 0.958), (0.35, 0.25, 0.39)),
    ]:
        hot(*data)
    meta = dict(
        camA=camera(0),
        camB=camera(1),
        hotBoxes=hotBoxes,
        bulbs=bulbs,
        screen=dict(pos=list(screen.location), w=0.576, h=0.435),
    )
    # Film registration uses the same pose and aperture as motion().
    S.render.resolution_x = 1152
    S.render.resolution_y = 720
    meta["film"] = []
    for i in range(25):
        pose((1 - cos(pi * i / 24)) / 2)
        corners = [
            world_to_camera_view(S, cam, screen.matrix_world @ v.co)
            for v in screen.data.vertices
        ]
        left, right, top = corners[0], corners[1], corners[2]
        meta["film"].append(
            [
                round(x, 7)
                for x in (
                    1 - top.x,
                    1 - top.y,
                    2 * top.x - 1,
                    top.y - left.y,
                    left.x - (1 - top.x),
                )
            ]
        )
    (P / "room.json").write_text(json.dumps(meta, indent=2))
    b.ops.object.select_all(action="DESELECT")
    for o in S.objects:
        for mod in o.modifiers:
            if mod.type == "BEVEL":
                mod.segments = 1
            if mod.type == "WEIGHTED_NORMAL":
                mod.show_viewport = False
    b.context.view_layer.update()
    graph = b.context.evaluated_depsgraph_get()
    vertices = []
    indices = []
    for orig in S.objects:
        if orig == screen or orig.type not in ("MESH", "CURVE"):
            continue
        ob = orig.evaluated_get(graph)
        geo = ob.to_mesh()
        if not geo:
            continue
        geo.calc_loop_triangles()
        offset = len(vertices)
        vertices.extend(tuple(ob.matrix_world @ v.co) for v in geo.vertices)
        indices.extend(
            tuple(i + offset for i in tri.vertices) for tri in geo.loop_triangles
        )
        ob.to_mesh_clear()
    hull = mesh("Room", vertices, indices, (0, 0, 0), None)
    hull.select_set(True)
    screen.select_set(True)
    b.context.view_layer.objects.active = hull
    b.ops.export_scene.gltf(
        filepath=str(P / "room.glb"),
        use_selection=True,
        export_materials="NONE",
        export_normals=False,
        export_draco_mesh_compression_enable=True,
        export_draco_position_quantization=16,
    )
    assert b"KHR_draco_mesh_compression" in (P / "room.glb").read_bytes()

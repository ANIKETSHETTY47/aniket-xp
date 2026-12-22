"""Write quantized scene geometry for the two calibrated room cameras."""
def geometry():
    import array,struct
    for o in S.objects:
        for mod in o.modifiers:mod.show_viewport=False
    b.context.view_layer.update()
    graph=b.context.evaluated_depsgraph_get()
    vertices=array.array('h');indices=array.array('I')
    for orig in S.objects:
        if orig.type not in ('MESH','CURVE'):continue
        ob=orig.evaluated_get(graph)
        geo=ob.to_mesh()
        if not geo:continue
        geo.calc_loop_triangles()
        offset=len(vertices)//3
        for v in geo.vertices:
            vertices.extend(round(k*5000) for k in ob.matrix_world@v.co)
        for tri in geo.loop_triangles:indices.extend(i+offset for i in tri.vertices)
        ob.to_mesh_clear()
    with (P/'room.bin').open('wb') as f:
        f.write(struct.pack('<I',len(vertices)))
        vertices.tofile(f);indices.tofile(f)
    print(len(vertices)//3,'verts',len(indices)//3,'tris')

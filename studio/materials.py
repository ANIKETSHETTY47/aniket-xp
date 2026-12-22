def pbr(m):
    nt = m.node_tree
    add = nt.nodes.new
    link = nt.links.new
    p = nt.nodes.get("Principled BSDF")
    if not p:
        return
    fabric = m.name in ("knit", "curtain", "fur", "muzzle")
    wood = m in (oak, globals()["wood"])

    def tint(pin, source, amount):
        v = add("ShaderNodeMixRGB")
        v.blend_type = "MULTIPLY"
        v.inputs[0].default_value = amount
        if pin.is_linked:
            link(pin.links[0].from_socket, v.inputs[1])
        else:
            v.inputs[1].default_value = pin.default_value
        link(source, v.inputs[2])
        link(v.outputs[0], pin)

    def noise(scale, factor=(1, 1, 1)):
        tex = add("ShaderNodeTexCoord")
        vec = add("ShaderNodeVectorMath")
        vec.operation = "MULTIPLY"
        vec.inputs[1].default_value = factor
        link(tex.outputs["Object"], vec.inputs[0])
        n = add("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value = scale
        n.inputs["Detail"].default_value = 3
        link(vec.outputs[0], n.inputs[0])
        return n.outputs[0]

    def relief(src, d, strength):
        v = add("ShaderNodeBump")
        v.inputs["Strength"].default_value = strength
        v.inputs["Distance"].default_value = d
        pin = p.inputs["Normal"]
        if pin.is_linked:
            link(pin.links[0].from_socket, v.inputs["Normal"])
        link(src, v.inputs["Height"])
        link(v.outputs[0], pin)

    micro = noise(350 if wood else 830, (0.05, 1, 1) if wood else (1, 1, 1))
    relief(
        micro,
        0.0008 if wood or m in (wall, clay) else 0.00017,
        0.36 if m != jelly else 0.03,
    )
    if m == wall:
        relief(noise(48), 0.002, 0.44)
    if m in (gray, cream, white):
        ramp = add("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = rgb("d8bc8a")
        link(noise(9), ramp.inputs[0])
        tint(p.inputs["Base Color"], ramp.outputs[0], 0.46)
    if fabric:
        p.inputs["Sheen Weight"].default_value = 0.38
        for axis in ["X", "Z"]:
            w = add("ShaderNodeTexWave")
            w.bands_direction = axis
            w.inputs["Scale"].default_value = 139
            link(add("ShaderNodeTexCoord").outputs["Object"], w.inputs[0])
            relief(w.outputs[0], 0.0004, 0.25)
    if m == curtain:
        tr = add("ShaderNodeBsdfTranslucent")
        tr.inputs[0].default_value = rgb("ffc488")
        mix = add("ShaderNodeMixShader")
        mix.inputs[0].default_value = 0.35
        link(p.outputs[0], mix.inputs[1])
        link(tr.outputs[0], mix.inputs[2])
        link(mix.outputs[0], nt.nodes["Material Output"].inputs[0])
    if m == china:
        p.inputs["Coat Weight"].default_value = 0.69
    if m == leaf:
        p.inputs["Subsurface Weight"].default_value = 0.17
        p.inputs["Subsurface Scale"].default_value = 0.002
    rough = p.inputs["Roughness"]
    vary = add("ShaderNodeMath")
    vary.operation = "MULTIPLY_ADD"
    link(micro, vary.inputs[0])
    vary.inputs[1].default_value = 0.16 if wood else 0.06
    if rough.is_linked:
        link(rough.links[0].from_socket, vary.inputs[2])
    else:
        vary.inputs[2].default_value = rough.default_value - 0.03
    link(vary.outputs[0], rough)
    ao = add("ShaderNodeAmbientOcclusion")
    ao.samples = 3
    ao.inputs["Distance"].default_value = 0.044
    tint(p.inputs["Base Color"], ao.outputs[0], 0.45)

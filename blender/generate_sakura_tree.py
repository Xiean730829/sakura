"""
Generate an editable procedural sakura tree for Blender 4.2+.
Run from the repository root:
    blender -b --python blender/generate_sakura_tree.py

Outputs:
    blender/exports/sakura-tree.blend
    blender/exports/sakura-tree.glb
"""
import bpy
import math
import os
import random
from mathutils import Vector, Quaternion

SEED = 20261207
random.seed(SEED)
ROOT = os.path.dirname(os.path.abspath(__file__))
EXPORT_DIR = os.path.join(ROOT, "exports")
os.makedirs(EXPORT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def make_material(name, color, roughness=0.8, metallic=0.0):
    material = bpy.data.materials.new(name)
    material.diffuse_color = (*color, 1.0)
    material.use_nodes = True
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1.0)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return material


def make_bark_material():
    material = make_material("Bark | warm aged cedar", (0.19, 0.105, 0.085), 0.94)
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    shader = nodes.get("Principled BSDF")
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5.5
    noise.inputs["Detail"].default_value = 4.0
    noise.inputs["Roughness"].default_value = 0.78
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.22
    ramp.color_ramp.elements[0].color = (0.055, 0.025, 0.022, 1)
    ramp.color_ramp.elements[1].position = 0.78
    ramp.color_ramp.elements[1].color = (0.34, 0.19, 0.14, 1)
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.075
    links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return material


def create_branch_curve(name, branch_paths, material):
    curve_data = bpy.data.curves.new(name, type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 10
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = 4
    for points, radius in branch_paths:
        spline = curve_data.splines.new("BEZIER")
        spline.bezier_points.add(len(points) - 1)
        for index, point in enumerate(points):
            item = spline.bezier_points[index]
            item.co = point
            item.handle_left_type = "AUTO"
            item.handle_right_type = "AUTO"
            item.radius = radius * (1.0 - index / max(1, len(points)) * 0.82)
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def grow_branch(start, direction, length, radius, depth, paths, tips):
    direction = direction.normalized()
    end = start + direction * length
    bend = Vector((-direction.z, 0.0, direction.x)) * length * random.uniform(0.08, 0.18)
    bend.y += length * random.uniform(0.04, 0.1)
    middle = start.lerp(end, 0.52) + bend
    paths.append(([start, middle, end], radius))

    if depth <= 0:
        tips.append(end.copy())
        return

    child_count = 3 if depth == 3 and random.random() > 0.58 else 2
    for child in range(child_count):
        spread = (child - (child_count - 1) / 2) * random.uniform(0.62, 0.92)
        child_direction = direction.copy()
        child_direction.rotate(Quaternion((0, 1, 0), spread))
        child_direction.y += random.uniform(0.15, 0.38)
        child_direction.x += random.uniform(-0.12, 0.12)
        child_direction.z += random.uniform(-0.12, 0.12)
        grow_branch(
            end,
            child_direction,
            length * random.uniform(0.64, 0.77),
            radius * random.uniform(0.61, 0.7),
            depth - 1,
            paths,
            tips,
        )


def make_flower_mesh(material):
    vertices = []
    faces = []
    material_ids = []
    petal_count = 5
    rows = 9
    columns = 6
    for petal in range(petal_count):
        angle = petal * math.tau / petal_count
        start = len(vertices)
        for row in range(rows + 1):
            t = row / rows
            for column in range(columns + 1):
                side = column / columns * 2.0 - 1.0
                width = math.sin(math.pi * t) * 0.145 * (0.35 + 0.65 * t)
                radial = 0.035 + t * 0.42
                local_side = side * width
                x = math.cos(angle) * radial - math.sin(angle) * local_side
                y = math.sin(angle) * radial + math.cos(angle) * local_side
                z = 0.045 * math.sin(math.pi * t) + 0.028 * (1.0 - side * side)
                vertices.append((x, y, z))
        for row in range(rows):
            for column in range(columns):
                a = start + row * (columns + 1) + column
                b = a + columns + 1
                faces.append((a, b, a + 1, b + 1))
                material_ids.append(0)

    center_start = len(vertices)
    rings = 5
    segments = 10
    for ring in range(rings + 1):
        phi = math.pi * ring / rings
        for segment in range(segments):
            theta = math.tau * segment / segments
            vertices.append((
                0.062 * math.sin(phi) * math.cos(theta),
                0.062 * math.sin(phi) * math.sin(theta),
                0.065 + 0.062 * math.cos(phi),
            ))
    for ring in range(rings):
        for segment in range(segments):
            a = center_start + ring * segments + segment
            b = center_start + ring * segments + (segment + 1) % segments
            c = a + segments
            d = center_start + ring * segments + (segment + 1) % segments + segments
            faces.append((a, b, d, c))
            material_ids.append(1)

    mesh = bpy.data.meshes.new("Five petal flower mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    center_material = make_material("Flower center | warm pollen", (0.95, 0.62, 0.28), 0.72)
    mesh.materials.append(center_material)
    for polygon, material_id in zip(mesh.polygons, material_ids):
        polygon.material_index = material_id
        polygon.use_smooth = True
    mesh.update()
    return mesh


def create_blossoms(tips, material):
    flower_mesh = make_flower_mesh(material)
    collection = bpy.data.collections.new("Sakura_Blossoms")
    bpy.context.scene.collection.children.link(collection)
    palette = [
        (1.0, 0.79, 0.87, 1.0),
        (0.96, 0.62, 0.76, 1.0),
        (1.0, 0.88, 0.91, 1.0),
        (0.91, 0.51, 0.68, 1.0),
    ]
    for index in range(2600):
        anchor = random.choice(tips)
        offset = Vector((
            random.uniform(-0.58, 0.58),
            random.uniform(-0.42, 0.42),
            random.uniform(-0.58, 0.58),
        ))
        obj = bpy.data.objects.new("Sakura flower %04d" % index, flower_mesh)
        collection.objects.link(obj)
        obj.location = anchor + offset
        obj.rotation_euler = (
            random.uniform(-0.75, 0.75),
            random.uniform(0.0, math.tau),
            random.uniform(-0.7, 0.7),
        )
        scale = random.uniform(0.62, 1.18)
        obj.scale = (scale, scale, scale)
        obj.color = random.choice(palette)


def create_scene():
    bark = make_bark_material()
    flower = make_material("Sakura petals | porcelain pink", (0.96, 0.68, 0.78), 0.66)
    paths = []
    tips = []

    trunk_points = [
        Vector((0.0, 0.0, 0.0)),
        Vector((0.18, 1.55, -0.05)),
        Vector((-0.12, 3.25, 0.1)),
        Vector((0.22, 4.85, 0.04)),
        Vector((0.08, 6.45, 0.18)),
        Vector((-0.08, 7.8, 0.2)),
    ]
    paths.append((trunk_points, 0.64))

    for index in range(7):
        angle = index / 7.0 * math.tau
        start = Vector((0.0, 0.38, 0.0))
        end = Vector((math.cos(angle) * 1.2, 0.06, math.sin(angle) * 1.2))
        paths.append(([start, start.lerp(end, 0.52) + Vector((0, 0.16, 0)), end], 0.28))

    levels = [2.55, 3.15, 3.8, 4.45, 5.1, 5.72, 6.28, 6.72]
    for index, height in enumerate(levels):
        angle = index / len(levels) * math.tau + random.uniform(-0.18, 0.18)
        direction = Vector((
            math.cos(angle) * random.uniform(0.82, 0.98),
            random.uniform(0.22, 0.47),
            math.sin(angle) * random.uniform(0.82, 0.98),
        ))
        start = Vector((0.08 + (height - 4.0) * 0.035, height, 0.08))
        length = 3.55 - (height - 2.55) * 0.3
        grow_branch(start, direction, length, 0.235 - (height - 2.55) * 0.014, 3, paths, tips)

    create_branch_curve("Sakura_Branches", paths, bark)
    create_blossoms(tips, flower)

    ground_material = make_material("Preview ground", (0.12, 0.15, 0.15), 0.96)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=2.6, depth=0.42, location=(0, 0, 0))
    island = bpy.context.object
    island.name = "Sakura_Island_Preview"
    island.data.materials.append(ground_material)

    bpy.ops.object.camera_add(location=(10.8, 7.4, 18.5))
    camera = bpy.context.object
    camera.name = "Sakura_Camera"
    target = Vector((-1.15, 4.05, 0.0))
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 52
    bpy.context.scene.camera = camera

    bpy.ops.object.light_add(type="AREA", location=(-7, 12, 8))
    key = bpy.context.object
    key.name = "Moonlight_Key"
    key.data.energy = 1800
    key.data.shape = "DISK"
    key.data.size = 8
    key.rotation_euler = (Vector((0, 4, 0)) - key.location).to_track_quat("-Z", "Y").to_euler()

    bpy.ops.object.light_add(type="AREA", location=(6, 5, 3))
    fill = bpy.context.object
    fill.name = "Warm_Fill"
    fill.data.energy = 900
    fill.data.color = (1.0, 0.55, 0.64)
    fill.data.size = 5
    fill.rotation_euler = (Vector((0, 4, 0)) - fill.location).to_track_quat("-Z", "Y").to_euler()

    world = bpy.data.worlds.new("Sakura Twilight") if not bpy.data.worlds else bpy.data.worlds[0]
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.035, 0.045, 0.09, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.render.filepath = os.path.join(EXPORT_DIR, "sakura-preview.png")

    blend_path = os.path.join(EXPORT_DIR, "sakura-tree.blend")
    glb_path = os.path.join(EXPORT_DIR, "sakura-tree.glb")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    # Keep curves editable in the .blend; convert the export copy to mesh for glTF.
    branch_obj = bpy.data.objects.get("Sakura_Branches")
    bpy.ops.object.select_all(action="DESELECT")
    branch_obj.select_set(True)
    bpy.context.view_layer.objects.active = branch_obj
    bpy.ops.object.convert(target="MESH")

    bpy.ops.object.select_all(action="DESELECT")
    export_objects = [bpy.data.objects.get("Sakura_Branches"), island]
    export_objects.extend(list(bpy.data.collections["Sakura_Blossoms"].objects))
    for obj in export_objects:
        if obj:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = bpy.data.objects.get("Sakura_Branches")

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    print("Sakura asset generated:")
    print("  " + blend_path)
    print("  " + glb_path)


if __name__ == "__main__":
    clear_scene()
    create_scene()

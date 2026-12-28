import bpy,mathutils
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=__import__('os').path.abspath('orj.glb'))
ms=[o for o in bpy.data.objects if o.type=='MESH'];drop=('Pedal','Floormat','SteeringHandle','SteeringEmblem','Engine','Axles','InteriorDoor','License','Seatbelt')
def wheel(o):
    while o:
        if o.name.startswith('Wheel'):return True
        o=o.parent
keep=[o for o in ms if not wheel(o) and not any(d in o.name for d in drop)]
mw={o:o.matrix_world.copy() for o in keep}
for o in keep:
    fine=not o.name.startswith('Interior') and any(k in (o.data.materials[0].name if o.data.materials else '') for k in('Paint','Glass','light'))
    o.data=o.data.copy();bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('d','DECIMATE');m.ratio=.5 if fine else .13
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
for o in keep:
    o.parent=None;o.data.transform(mw[o]);o.matrix_world=mathutils.Matrix.Identity(4)
    if mw[o].determinant()<0:o.data.flip_normals()
bpy.ops.object.select_all(action='DESELECT')
for o in keep:o.select_set(True)
bpy.context.view_layer.objects.active=keep[0];bpy.ops.object.join();b=keep[0];b.name='body'
for o in list(bpy.data.objects):
    if o!=b:bpy.data.objects.remove(o)
P1=bpy.data.materials.new('car1p');P2=bpy.data.materials.new('carbon')
for s in b.material_slots:
    n=s.material.name
    if n.startswith('Paint 1'):s.material=P1
    elif n.startswith('Paint 2'):s.material=P2
for m in bpy.data.materials:
    if not m.use_nodes:continue
    for n in[n for n in m.node_tree.nodes if n.type=='TEX_IMAGE']:m.node_tree.nodes.remove(n)
b.data.uv_layers.active and [b.data.uv_layers.remove(u) for u in list(b.data.uv_layers)]
while b.data.color_attributes:b.data.color_attributes.remove(b.data.color_attributes[0])
print('CAR',sum(len(p.vertices)-2 for p in b.data.polygons),[s.material.name for s in b.material_slots])
bpy.ops.export_scene.gltf(filepath=__import__('os').path.abspath('car2.glb'),export_apply=True,export_animations=False,export_texcoords=False)

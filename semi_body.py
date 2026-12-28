import bpy,bmesh,math,sys
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
def mat(n,c,r=.5,m=0,a=1,e=None,es=0):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;b.inputs['Alpha'].default_value=a
    if a<1:x.blend_method='BLEND'
    if e:b.inputs['Emission Color'].default_value=(*e,1);b.inputs['Emission Strength'].default_value=es
    return x
PAINT=mat('sPaint',(.075,.016,.34),.3,.5);GLASS=mat('sGlass',(.01,.014,.02),.03,0,.72);BLACK=mat('sBlack',(.012,.012,.014),.55);TRIM=mat('sTrim',(.03,.03,.034),.35,.2);CHROME=mat('sChrome',(.6,.62,.65),.18,1)
LENS=mat('sLens',(.75,.8,.85),.08,.3);HEAD=mat('sHead',(1,1,1),.1,0,1,(1,.94,.82),1.5);TAIL=mat('sTail',(.45,.005,.005),.12,0,1,(1,.02,.01),.5);AMBER=mat('sAmber',(.8,.25,.01),.15);SEAT=mat('sSeat',(.03,.03,.034),.8);RED=mat('sRed',(.4,.01,.01),.7)
objs=[]
def obj(name,verts,faces,mats,fm=None,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    for m in mats:me.materials.append(m)
    if fm:
        for p,i in zip(me.polygons,fm):p.material_index=i
    for p in me.polygons:p.use_smooth=smooth
    o=bpy.data.objects.new(name,me);sc.collection.objects.link(o);objs.append(o);return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def apply(o):
    active(o)
    for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
# f = forward. station: f | z bottom, half width low | lower side | crease | shoulder | belt | window top | roof edge | centre height
S=[
( 2.255,.235,.62, .34,.70, .47,.735, .625,.735, .665,.68, .678,.61, .685,.52, .693),
( 2.19, .20,.74, .33,.795,.48,.825, .675,.81, .712,.745,.725,.67, .73,.56, .74),
( 1.95, .18,.80, .33,.845,.52,.872, .73,.85,.768,.785,.78,.705,.786,.58, .80),
( 1.40, .17,.82, .33,.862,.56,.895, .80,.868,.835,.80,.846,.725,.852,.60,.866),
( 1.02, .17,.82, .33,.855,.58,.885, .82,.862,.85,.80,.862,.74,.87,.64,.885),
( .80,  .17,.82, .33,.85, .59,.88, .84,.86, .875,.80,.892,.76,.90,.70,.915),
( .16,  .17,.82, .33,.85, .60,.88, .86,.86, .905,.80,1.255,.625,1.295,.565,1.325),
(-.52,  .17,.82, .33,.85, .61,.88, .875,.86,.92,.80,1.285,.62,1.33,.55,1.355),
(-.60,  .17,.82, .33,.85, .61,.88, .877,.86,.922,.80,1.285,.62,1.33,.55,1.355),
(-1.06, .17,.82, .33,.855,.62,.888, .885,.868,.935,.80,1.255,.61,1.305,.54,1.335),
(-1.30, .17,.82, .33,.86,.62,.895, .89,.872,.945,.80,1.12,.655,1.18,.555,1.21),
(-1.74, .18,.82, .33,.86,.63,.89, .89,.865,.94,.80,.962,.72,.972,.60,.98),
(-2.08, .22,.79, .34,.84,.63,.87, .885,.85,.935,.79,.955,.71,.962,.60,.968),
(-2.20, .26,.74, .36,.80,.62,.835,.865,.82,.915,.765,.935,.69,.942,.58,.948),
(-2.235,.30,.70, .38,.76,.61,.795,.82,.785,.87,.735,.885,.66,.89,.56,.895)]
verts=[];cols=[]
def half(s):
    f,zb,wl,z1,w1,z2,w2,z3,w3,z4,w4,z5,w5,z6,w6,zc=s
    return [(0,zb),(wl*.6,zb),(wl,zb+.02),(w1,z1),(w2,z2),(w3,z3),(w4,z4),(w5,z5),(w6,z6),(w6*.5,z6+(zc-z6)*.75),(0,zc)]
for s in S:
    h=half(s);ring=h+[(-x,z) for x,z in h[-2:0:-1]];cols.append(len(ring))
    for x,z in ring:verts.append((x,-s[0],z))
K=cols[0];n=len(S);faces=[];fm=[]
for a in range(n-1):
    for k in range(K):
        q=[a*K+k,a*K+(k+1)%K,(a+1)*K+(k+1)%K,(a+1)*K+k];faces.append(q)
        kk=k if k<10 else K-1-k;m=0                              # kk: which strip, mirrored
        if kk==6 and a in(5,6,8):m=1                              # side glass
        if kk==6 and a==7:m=2                                     # B pillar
        if kk>=8 and a in(5,9,10):m=1                             # windscreen, rear window
        if kk<=1:m=2
        fm.append(m)
faces.append(list(range(K))[::-1]);fm.append(0);faces.append([(n-1)*K+k for k in range(K)]);fm.append(0)
body=obj('body',verts,faces,[PAINT,GLASS,BLACK],fm)
bm=bmesh.new();bm.from_mesh(body.data);cl=bm.edges.layers.float.new('crease_edge');bm.verts.ensure_lookup_table()
def crease(i,j,v):
    e=bm.edges.get((bm.verts[i],bm.verts[j]))
    if e:e[cl]=v
for a in range(n):
    for k in range(K):
        mk=k if k<=10 else K-k
        if a<n-1:
            c={2:.7,4:.55,5:.35,6:.75,7:.6,8:.55}.get(mk,0)
            crease(a*K+k,(a+1)*K+k,c)
        if a in(5,6,9,11):
            if mk>=6 or (K-1-k if k>=10 else k)>=6:crease(a*K+k,a*K+(k+1)%K,.65 if a!=9 else .5)
        if a in(0,n-1):crease(a*K+k,a*K+(k+1)%K,.45)
        if a==13:crease(a*K+k,a*K+(k+1)%K,.3)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(body.data);bm.free()
m=body.modifiers.new('s','SUBSURF');m.levels=m.render_levels=3;apply(body)
# projections onto the clean surface, before the arches are cut
def tree(o):
    b=bmesh.new();b.from_mesh(o.data);t=BVHTree.FromBMesh(b);b.free();return t
TR=tree(body)
def hit(o,d,off):
    r=TR.ray_cast(V(o),V(d));
    if r[0] is None:return None
    nn=r[1] if r[1].dot(V(d))<0 else -r[1];return r[0]+nn*off
def pside(s,off=.004):return lambda f,z:hit((s*2,-f,z),(-s,0,0),off)
def pfront(off=.004):return lambda x,z:hit((x,-4,z),(0,1,0),off)
def pback(off=.004):return lambda x,z:hit((x,4,z),(0,-1,0),off)
def ptop(off=.004):return lambda x,f:hit((x,-f,3),(0,0,-1),off)
def patch(P,quad,m,nu=14,nv=6,name='patch'):
    a,b,c,d=quad;vs=[];ok=True
    for j in range(nv+1):
        for i in range(nu+1):
            u,v=i/nu,j/nv;p=[(a[k]*(1-u)+b[k]*u)*(1-v)+(d[k]*(1-u)+c[k]*u)*v for k in(0,1)];h=P(*p)
            if h is None:ok=False;h=V((0,0,-9))
            vs.append(h)
    if not ok:
        print('MISS',name,quad)
    fs=[(j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i) for j in range(nv) for i in range(nu)]
    fs=[f for f in fs if all(vs[k].z>-5 for k in f)]
    return obj(name,vs,fs,[m])
def line(P,pts,w=.0045,m=BLACK,closed=False,name='gap'):
    pp=[];L=pts+[pts[0]] if closed else pts
    for a,b in zip(L,L[1:]):
        k=max(2,int(math.dist(a,b)/.035))
        for i in range(k):pp.append(P(a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k))
    pp.append(P(*L[-1]));pp=[p for p in pp if p is not None]
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=w;cu.bevel_resolution=0;sp=cu.splines.new('POLY');sp.points.add(len(pp)-1)
    for q,p in zip(sp.points,pp):q.co=(*p,1)
    o=bpy.data.objects.new(name,cu);sc.collection.objects.link(o);cu.materials.append(m);active(o);bpy.ops.object.convert(target='MESH');objs.append(bpy.context.object)
def box(c,s,m,bev=.01,rot=(0,0,0),seg=2,name='box'):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(c[0],-c[1],c[2]),rotation=rot);o=bpy.context.object;o.scale=(s[0],s[1],s[2]);bpy.ops.object.transform_apply(location=False,rotation=False)
    o.data.materials.append(m);b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='NONE';apply(o)
    for p in o.data.polygons:p.use_smooth=True
    o.data.use_auto_smooth=True;o.data.auto_smooth_angle=.7;o.name=name;objs.append(o);return o
def cyl(c,r,d,m,axis='f',seg=20,name='cyl'):
    rot={'f':(math.pi/2,0,0),'x':(0,math.pi/2,0),'z':(0,0,0)}[axis];bpy.ops.mesh.primitive_cylinder_add(vertices=seg,radius=r,depth=d,location=(c[0],-c[1],c[2]),rotation=rot);o=bpy.context.object;o.data.materials.append(m)
    b=o.modifiers.new('b','BEVEL');b.width=min(.006,r*.2);b.segments=2;apply(o)
    for p in o.data.polygons:p.use_smooth=True
    o.data.use_auto_smooth=True;o.data.auto_smooth_angle=.7;objs.append(o);return o
WF,WR,WZ=1.40,-1.36,.335
# front: grille, lamps, bumper openings
F=pfront()
patch(pfront(.003),((-.40,.56),(.40,.56),(.40,.64),(-.40,.64)),BLACK,name='grille')
for z in(.58,.60,.62):line(pfront(.008),[(-.39,z),(.39,z)],.003,TRIM)
patch(pfront(.003),((-.50,.265),(.50,.265),(.46,.43),(-.46,.43)),BLACK,20,8,'intake')
for z in(.30,.335,.37,.405):line(pfront(.01),[(-.47,z),(.47,z)],.0035,TRIM)
for x in(-.24,.24):line(pfront(.012),[(x,.275),(x*.94,.425)],.0045,TRIM)
for s in(-1,1):
    patch(pfront(.003),((s*.425,.552),(s*.71,.558),(s*.705,.638),(s*.425,.644)),BLACK,name='lampbed')
    patch(pfront(.007),((s*.437,.561),(s*.70,.567),(s*.695,.630),(s*.437,.635)),LENS,name='lens')
    for x in(.495,.605):
        p=F(s*x,.599)
        if p:cyl((p.x,-p.y+.002,.599),.024,.014,HEAD)
    patch(pside(s,.004),((2.10,.565),(2.19,.565),(2.17,.62),(2.09,.625)),AMBER,6,4,'marker')
    patch(pfront(.004),((s*.55,.29),(s*.665,.31),(s*.66,.40),(s*.53,.405)),BLACK,8,5,'brakeduct');p=F(s*.60,.352)
    if p:cyl((p.x,-p.y+.004,.352),.03,.016,LENS)
line(pfront(.002),[(-.70,.505),(.70,.505)],.004)
box((0,2.20,.205),(1.36,.22,.022),TRIM,.008,name='splitter')
# hood, roof and boot lines
for s in(-1,1):
    line(ptop(.0015),[(s*.60,2.12),(s*.665,1.6),(s*.70,1.0),(s*.70,.90)])
    line(ptop(.002),[(s*.30,2.0),(s*.36,1.4),(s*.40,1.0)],.007,PAINT)
    patch(ptop(.004),((s*.16,1.12),(s*.36,1.12),(s*.36,1.30),(s*.18,1.32)),BLACK,8,5,'vent')
    for f in(1.15,1.19,1.23,1.27):line(ptop(.01),[(s*.17,f),(s*.355,f)],.005,TRIM)
    line(ptop(.0015),[(s*.62,-1.78),(s*.645,-2.12)])
line(ptop(.0015),[(-.60,2.12),(.60,2.12)]);line(ptop(.0015),[(-.70,.90),(.70,.90)]);line(ptop(.0015),[(-.62,-1.78),(.62,-1.78)])
for s in(-1,1):
    B=pside(s,.0015)
    line(B,[(.72,.86),(.80,.60),(.80,.28),(-.46,.28),(-.60,.42),(-.62,.90)]);line(B,[(1.80,.505),(2.16,.505)]);line(B,[(-1.78,.50),(-2.14,.50)])
    line(pside(s,.004),[(.74,.915),(.10,.935),(-.55,.945),(-1.10,.955)],.007,TRIM)   # belt moulding
    line(pside(s,.004),[(-.62,.945),(-.60,1.25)],.006,TRIM)
    p=B(-.42,.79);box((p.x+s*.008,-.42,.79),(.022,.15,.028),PAINT,.009,name='handle')
    c=B(-1.50,.80)
    if c:line(B,[(-1.44+.07*math.cos(t*.524),.79+.06*math.sin(t*.524)) for t in range(12)],.003,BLACK,True)
    # mirrors
    box((s*.925,.60,.985),(.19,.10,.115),PAINT,.035,seg=4,name='mirror');box((s*.925,.545,.985),(.155,.01,.085),CHROME,.004);box((s*.815,.60,.945),(.10,.05,.03),TRIM,.01)
    # sills
    box((s*.835,.02,.205),(.075,1.92,.085),PAINT,.022,seg=3,name='sill');box((s*.862,.02,.168),(.06,1.90,.014),TRIM,.005)
# tail: full-width lamp, plate, bumper, diffuser, exhausts
Bk=pback(.004);patch(pback(.003),((-.70,.665),(.70,.665),(.69,.785),(-.69,.785)),BLACK,30,5,'tailbed')
for s in(-1,1):
    for i in range(3):a=.31+i*.125;patch(pback(.008),((s*a,.683),(s*(a+.112),.683),(s*(a+.111),.768),(s*a,.768)),TAIL,6,4,'tail')
patch(pback(.008),((-.295,.735),(.295,.735),(.295,.752),(-.295,.752)),TAIL,16,2,'tailbar')
patch(pback(.006),((-.24,.60),(.24,.60),(.24,.70),(-.24,.70)),TRIM,8,3,'plate')
line(pback(.002),[(-.76,.53),(.76,.53)],.004)
patch(pback(.004),((-.52,.315),(.52,.315),(.48,.42),(-.48,.42)),BLACK,20,5,'diff')
for x in(-.36,-.12,.12,.36):box((x,-2.16,.27),(.014,.26,.12),TRIM,.004)
for s in(-1,1):
    x=s*.52;cyl((x,-2.20,.285),.052,.26,CHROME,seg=24);cyl((x,-2.325,.285),.042,.02,BLACK,seg=24)
# rear wing: aerofoil on two stands with end plates
prof=[(.15,0),(.12,.022),(.04,.032),(-.06,.026),(-.15,.006),(-.15,0),(-.04,.004),(.06,-.008)]
vs=[(x,-(-2.02+a),1.245+b-.02*(abs(x)/.8)**2) for x in[i/12*.80 for i in range(-12,13)] for a,b in prof];kp=len(prof)
fs=[(i*kp+k,i*kp+(k+1)%kp,(i+1)*kp+(k+1)%kp,(i+1)*kp+k) for i in range(24) for k in range(kp)]+[tuple(range(kp)),tuple(24*kp+k for k in range(kp))[::-1]]
w=obj('wing',vs,fs,[PAINT]);w.data.use_auto_smooth=True;w.data.auto_smooth_angle=.8
for s in(-1,1):box((s*.80,-2.03,1.225),(.018,.36,.15),PAINT,.007);box((s*.50,-2.0,1.09),(.028,.17,.31),PAINT,.01)
# arches: cut round openings, line them, add a flared lip
for f in(WF,WR):
    for s in(-1,1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=56,radius=.385,depth=.62,location=(s*.90,-f,WZ+.01),rotation=(0,math.pi/2,0));c=bpy.context.object;c.data.materials.append(BLACK)
        b=body.modifiers.new('b','BOOLEAN');b.operation='DIFFERENCE';b.object=c;b.solver='EXACT';b.material_mode='TRANSFER' if hasattr(b,'material_mode') else None;apply(body);bpy.data.objects.remove(c)
        P=pside(s,.0);L=[];rows=[(.384,-.012),(.386,.016),(.402,.020),(.432,.010),(.452,-.001)]
        for t in range(41):
            a=math.radians(-7+194*t/40);
            for r,o in rows:
                q=P(f+math.cos(a)*r,WZ+.01+math.sin(a)*r) or V((s*.86,0,0));e=P(f+math.cos(a)*.455,WZ+.01+math.sin(a)*.455) or q
                L.append((s*(abs(e.x if r<.45 else q.x)+o),-(f+math.cos(a)*r),WZ+.01+math.sin(a)*r))
        nr=len(rows);obj('lip',L,[(t*nr+k,t*nr+k+1,(t+1)*nr+k+1,(t+1)*nr+k) for t in range(40) for k in range(nr-1)],[PAINT])
body.data.use_auto_smooth=True;body.data.auto_smooth_angle=.75
# cabin
box((0,-.55,.50),(1.36,1.9,.06),SEAT);box((0,.62,.80),(1.36,.34,.20),SEAT,.05,seg=3)
for x in(-.36,.36):
    box((x,-.25,.60),(.50,.52,.16),SEAT,.05,seg=3);box((x,-.55,.86),(.48,.15,.62),SEAT,.06,rot=(.22,0,0),seg=3);box((x,-.51,.88),(.24,.13,.48),RED,.05,rot=(.22,0,0),seg=3);box((x,-.64,1.19),(.24,.09,.14),SEAT,.035,seg=3)
bpy.ops.mesh.primitive_torus_add(major_radius=.165,minor_radius=.015,major_segments=24,minor_segments=6,location=(.36,-.32,.93),rotation=(1.2,0,0));o=bpy.context.object;o.data.materials.append(TRIM);objs.append(o)
box((0,-1.30,.78),(1.2,.62,.05),SEAT)
for x in(-.30,.12):line(ptop(.012),[(x,.80),(x+.42,.70)],.006,BLACK)
# decimate the smooth shell a little, join per material on export
for o in objs:
    if o.type=='MESH':
        active(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=body;body.data.use_auto_smooth=True;bpy.ops.object.join();body.name='semi'
print('FACES',len(body.data.polygons),'TRIS',sum(len(p.vertices)-2 for p in body.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=__import__('os').path.abspath('semi.blend'))
bpy.ops.export_scene.gltf(filepath=__import__('os').path.abspath('semi.glb'),export_apply=True,export_texcoords=False,export_animations=False)
# previews
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;nt=wd.node_tree;sk=nt.nodes.new('ShaderNodeTexSky');sk.sky_type='HOSEK_WILKIE';sk.sun_direction=(.4,-.5,.75);nt.links.new(sk.outputs[0],nt.nodes['Background'].inputs[0]);nt.nodes['Background'].inputs[1].default_value=.9
l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.6,.35,.3);sc.collection.objects.link(l)
bpy.ops.mesh.primitive_plane_add(size=60);bpy.context.object.data.materials.append(mat('fl',(.12,.12,.12),.8))
for f in(WF,WR):
    for s in(-1,1):
        cyl((s*.785,f,WZ),.335,.235,BLACK,'x',40);cyl((s*.80,f,WZ),.235,.215,CHROME,'x',40)
sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=False;sc.render.resolution_x,sc.render.resolution_y=760,430;sc.view_settings.view_transform='Filmic'
c=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(c);sc.camera=c;c.data.lens=50
for i,p in enumerate([(4.2,-5.0,1.5),(4.0,5.2,1.7),(6.6,0,1.1),(0,-6.6,1.2)] if '--quick' not in sys.argv else [(4.2,-5.0,1.5)]):
    c.location=p;c.rotation_euler=(V((0,0,.62))-V(p)).to_track_quat('-Z','Y').to_euler();sc.render.filepath=f'/tmp/sb{i}.png';bpy.ops.render.render(write_still=True)

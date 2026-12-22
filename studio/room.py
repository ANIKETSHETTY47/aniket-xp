"""Rebuild original Cycles room views. Run from aniket-xp/ with bpy 5.1."""
import bpy as b, sys, os, random, json
from pathlib import Path
from math import *
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
random.seed(3)
R=random.uniform
P=Path('public').resolve()
S.render.engine='CYCLES'
S.cycles.samples=6
S.cycles.max_bounces=4
S.cycles.use_denoising=True
S.render.resolution_percentage=100
S.render.image_settings.file_format='WEBP'
S.render.image_settings.quality=93
S.view_settings.view_transform='AgX'
S.view_settings.look='AgX - Medium High Contrast'
S.world=b.data.worlds.new('ambient')
S.world.color=(.034,.033,.036)
def rgb(c):
    return [pow(int(c[i:i+2],16)/255,2.2) for i in [0,2,4]]+[1.]
def mat(name,c,rough=.44,metal=0,e=0,tex=None,grain=0):
    m=b.data.materials.new(name);m.use_nodes=True
    nt=m.node_tree;p=nt.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=rgb(c)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if e:
        p.inputs['Emission Color'].default_value=rgb(c)
        p.inputs['Emission Strength'].default_value=e
    if tex:
        t=nt.nodes.new('ShaderNodeTexImage')
        t.image=b.data.images.load(str(((P/(tex+'.webp')) if (P/(tex+'.webp')).exists() else Path('studio/prints',tex+'.webp').resolve())),check_existing=True)
        for key in ['Base Color']+(['Emission Color'] if e else []): nt.links.new(t.outputs[0],p.inputs[key])
    if grain:
        t=nt.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=grain;t.inputs['Detail'].default_value=6
        v=nt.nodes.new('ShaderNodeTexCoord');mul=nt.nodes.new('ShaderNodeVectorMath');mul.operation='MULTIPLY'
        mul.inputs[1].default_value=(.24,6,6) if name=='wood' else (1,1,1)
        nt.links.new(v.outputs['Object'],mul.inputs[0]);nt.links.new(mul.outputs[0],t.inputs[0])
        ramp=nt.nodes.new('ShaderNodeValToRGB')
        for q,a,g in zip(ramp.color_ramp.elements,[.22,.78],[.75,1.12]):
            q.position=a;q.color=[x*g for x in rgb(c)[:3]]+[1]
        nt.links.new(t.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],p.inputs['Base Color'])
        bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.003
        nt.links.new(t.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],p.inputs['Normal'])
    return m
exec(Path('studio/details.py').read_text())
wood=scanned('wood_table_001',.57,(1.22,1.14,1.05))
wall=scanned('beige_wall_001',.4,(.58,.44,.32))
oak=mat('walnut','754328',grain=12);green=mat('lamp','147865',.24,.39)
brass=mat('brass','d69241',.28,.73);pewter=mat('steel','8c93a2',.3,.65)
orange=mat('dot','ffab38',e=5);led=mat('led','82ff47',e=4);hot=mat('bulb','ffce76',e=14)
cream,gray,white,black,deep,blue,red,yellow,leaf,sky,plum,mint=[mat(c,c) for c in 'e0d3b3 a69c89 f8eed4 242329 101119 2264bd a42e22 ffae29 44813a 41b9d1 39355c 77bf9a'.split()]
def obj(name,geo,loc,m):
    o=b.data.objects.new(name,geo);S.collection.objects.link(o);o.location=loc
    if m:geo.materials.append(m)
    return o
def mesh(name,verts,faces,loc,m,bevel=0):
    geo=b.data.meshes.new(name);geo.from_pydata(verts,[],faces);geo.update()
    o=obj(name,geo,loc,m)
    if bevel:
        mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=4
        mod.harden_normals=True
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o
def box(x,y,z,w,l,h,m,r=.003):
    return mesh('box',[(a*w/2,j*l/2,k*h/2) for k in (-1,1) for j in (-1,1) for a in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],(x,y,z),m,r)
def tube(x,y,z,r,h,m,axis='z',t=1):
    n=12 if 'mesh' in sys.argv else 48;pts=[(cos(i*tau/n)*r*(t if a==1 else 1),sin(i*tau/n)*r*(t if a==1 else 1),a*h/2) for a in (-1,1) for i in range(n)]
    o=mesh('round',pts,[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]+[tuple(reversed(range(n))),tuple(range(n,n*2))],(x,y,z),m,min(.003,h*.2,r*.18))
    o.rotation_euler=(pi/2 if axis=='y' else 0,pi/2 if axis=='x' else 0,0)
    return o
def ball(x,y,z,r,m,scale=(1,1,1)):
    b.ops.mesh.primitive_uv_sphere_add(segments=12 if 'mesh' in sys.argv else 28,ring_count=8 if 'mesh' in sys.argv else 14,radius=r,location=(x,y,z))
    o=b.context.object;o.scale=scale;o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def line(points,r,m,cyclic=False):
    c=b.data.curves.new('cable','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=0 if 'mesh' in sys.argv else 3
    a=c.splines.new('BEZIER');a.bezier_points.add(len(points)-1);a.use_cyclic_u=cyclic
    for p,co in zip(a.bezier_points,points):
        p.co=co;p.handle_left_type=p.handle_right_type='AUTO'
    return obj('wire',c,(0,0,0),m)
def tex(name,x,y,z,w,h,ang=0,e=0,flat=False):
    o=mesh(name,[(-w/2,0,-h/2),(w/2,0,-h/2),(w/2,0,h/2),(-w/2,0,h/2)],[(0,1,2,3)],(x,y,z),mat(name,'ffffff',.72,e=e,tex=name))
    uv=o.data.uv_layers.new()
    for i,pt in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=pt
    o.rotation_euler=(-pi/2 if flat else 0,ang,0)
    return o
def light(pos,color,power,size,target=None):
    typ='AREA' if target else 'POINT'
    a=b.data.lights.new('light',typ);o=obj('lum',a,pos,None)
    a.energy=power;a.color=rgb(color)[:3]
    if target:
        a.size=size;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    else:a.shadow_soft_size=size
    return a
def write(x,y,z,s,size,m,top=False):
    t=b.data.curves.new('label','FONT');t.body=s;t.size=size;t.align_x='CENTER';t.align_y='CENTER'
    o=obj('label',t,(x,y,z),m);o.rotation_euler.x=0 if top else pi/2
    return o
cam=obj('seat',b.data.cameras.new('lens'),(0,-3.4,1.715),None)
S.camera=cam;cam.data.lens=26.2
cam.rotation_euler=(Vector((0,0,1.15))-cam.location).to_track_quat('-Z','Y').to_euler()
# Window, sash, soft folds
box(-1.04,.51,1.4,3.8,.12,3.8,wall);box(2.1,.51,.51,2.55,.12,1,wall)
box(0,0,-.055,7,7,.1,oak)
box(1.864,.33,1.04,2.17,.39,.066,wood,.012)
for x in [.9,1.57,2.24,2.91]:
    box(x,.42,1.87,.059,.17,1.64,oak)
    box(x,.32,1.87,.025,.05,1.64,wood)
box(2.02,.41,1.86,2.28,.13,.04,oak)
curtain=mat('curtain','925234',.95,grain=43)
for i in range(7):
    ball(.784+i*.027,.225+cos(i*2)*.034,2.315,.06,curtain,(.8,.9,21))
view=tex('eire',2.04,1.42,1.63,4.35,2.94,e=1.23)
view.visible_shadow=False
# Posters
for i,(f,x,z,w,a) in enumerate([('paper',-1.566,1.977,.534,-.065),('mumbai',-.901,2.02,.551,.047),('ireland',-.174,2.028,.472,-.034),('card0',.248,2.25,.236,.09),('card1',.527,2.139,.231,-.07),('card2',.559,1.764,.209,.052),('card3',.261,1.849,.213,-.14),('card4',-1.173,1.379,.188,.07)]):
    h=w*(1.375 if i<3 else .94)
    tex(f,x,.437,z,w,h,a,.08)
    if i<3:
        for j in [-1,1]:
            box(x+w*.425*j+a*h*.5,.432,z+h*.47-j*a*w*.4,.116,.001,.031,cream,.0003).rotation_euler.y=j*.63
    else:ball(x,.425,z+h*.41,.011,red)
# String lights
def wire(x):return .31-.014*cos(x*9),1.563+.088*cos((x+.668)*4.97)
line([(x,*wire(x)) for x in [i*.04 for i in range(-71,20)]],.0035,black)
for i in range(29):
    x=-2.56+i*.118;y,z=wire(x)
    tube(x,y,z-.011,.008,.024,brass);ball(x,y,z-.032,.011,hot,(1,1,1.32))
    light((x,y-.004,z-.026),'ffd693',.17,.035)
# Desk
box(.185,-.218,.714,2.658,1.263,.088,wood,.012)
box(.185,-.769,.642,2.6,.1,.085,wood)
for x in [-1.091,1.461]:
    for y in [-.764,.305]:box(x,y,.345,.088,.083,.69,wood)
for x in [-.465,.176,.816]:
    box(x,-.825,.638,.624,.029,.094,wood)
    tube(x,-.851,.641,.018,.019,brass,'y')
# CRT casing
tube(0,-.004,.795,.259,.074,gray);box(0,.053,1.15,.612,.473,.487,gray,.061)
box(0,-.179,1.145,.722,.246,.639,cream,.041)
box(0,-.298,1.172,.633,.041,.508,gray,.031)
box(0,-.317,1.172,.604,.03,.478,deep,.021)
tex('hill',0,-.333,1.172,.576,.435,e=1.38)
write(-.201,-.305,.875,'A N I K E T    •    4 7',.023,black)
for i in range(5):tube(.032+i*.03,-.308,.877,.009,.014,gray,'y')
tube(.26,-.31,.881,.024,.021,gray,'y');tube(.21,-.31,.881,.006,.02,led,'y')
tex('dns',.331,-.349,1.24,.088,.081,-.09,.08)
tex('roll',-.217,-.346,.892,.103,.075,.105)
# Lanyard
line([(-.287,-.297,1.433),(-.376,-.3,1.396),(-.389,-.339,1.164),(-.339,-.366,1.026),(-.316,-.355,1.352)],.009,blue)
tube(-.342,-.369,1.021,.015,.006,brass,'y')
box(-.351,-.377,.952,.094,.009,.122,white).rotation_euler.y=.116
tex('nci',-.347,-.383,.988,.088,.029,.116)
for j in range(2):box(-.352,-.384,.932-.011*j,.068,.001,.004,gray).rotation_euler.y=.116
# Tower
box(.554,.006,1.05,.281,.593,.585,cream,.021)
box(.554,-.293,1.05,.268,.039,.57,cream,.015)
for j in range(3):
    z=1.28-j*.057
    box(.554,-.318,z,.231,.018,.052,gray);box(.554,-.327,z,.216,.009,.041,cream)
    if j!=1:
        box(.545,-.333,z+.006,.173,.007,.006,deep)
        box(.636,-.335,z-.01,.036,.006,.009,gray);box(.484,-.335,z-.01,.012,.003,.004,led)
for j in range(7):
    box(.55,-.315,.792+j*.015,.173,.007,.006,black)
tube(.554,-.322,1.028,.037,.021,gray,'y');tube(.554,-.337,1.028,.03,.015,cream,'y')
for j in range(2):tube(.528+j*.044,-.319,.922,.006,.015,[led,orange][j],'y')
box(.464,-.314,1.086,.041,.01,.044,blue);write(.464,-.32,1.086,'XP',.022,white)
# Keyboard, mousepad
box(0,-.565,.782,.785,.252,.045,gray,.016)
box(0,-.565,.799,.785,.25,.03,cream,.013)
for j,s in enumerate(['1234567890-=','QWERTYUIOP[]',"ASDFGHJKL;'","ZXCVBNM,./",'']):
    x=-.367
    for key in ([''] if j==0 else ['Tab' if j==1 else ''])+list(s)+(['Alt','  ','Alt','Ctrl',''] if j==4 else ['']):
        w=.264 if key=='  ' else .034 if key.strip() and key!='Tab' else [.06,.06,.077,.094,.054][j]
        y=-.492-j*.043
        box(x+w/2,y,.83,w-.003,.038,.034,gray if not key or len(key)>2 else white,.005)
        write(x+w/2,y,.848,key,.013,black,True);x+=w
    for k in range(5):box(.202+k*.039,y,.83,.035,.038,.034,cream if k else gray)
line([(.32,-.44,.793),(.354,-.406,.787),(.408,-.123,.769)],.006,black)
box(.567,-.587,.763,.288,.324,.01,plum)
ball(.553,-.574,.785,.064,cream,(.88,1.54,.68));box(.553,-.617,.825,.007,.061,.005,gray)
line([(.553,-.51,.789),(.54,-.415,.767),(.674,-.37,.769),(.715,-.102,.77)],.005,gray)
# Books
def books(x,y,z,n):
    for i in range(n):
        xx=x+R(-.024,.024);zz=z+i*.056+.028
        box(xx,y,zz,.42,.242,.051,[green,red,plum][i%3])
        tex(['book','book2','book3'][i%3],xx,y-.122,zz,.414,.051)


offsetStart=len(S.objects)
# Boombox
x=-1.24;z=1.069
box(x,.08,z,.546,.217,.279,black,.018)
box(x,-.032,z,.523,.022,.253,pewter,.006)
box(x,-.048,z,.507,.015,.238,black)
for i in [-1,1]:
    for k,m in enumerate([gray,deep,black,deep,pewter]):tube(x+.166*i,-.058-k*.006,z-.026,[.085,.08,.064,.043,.027][k],.012,m,'y')
    box(x+.186*i,.09,z+.171,.017,.032,.106,black)
    tube(x+.214*i,-.067,z+.087,.021,.027,pewter,'y')
box(x,.09,z+.217,.386,.034,.023,black)
box(x,-.062,z+.077,.341,.015,.033,orange)
for i in range(32):box(x-.156+i*.01,-.072,z+.075,.002,.003,.012 if i%4 else .024,deep)
box(x,-.064,z-.025,.149,.01,.115,gray)
box(x,-.072,z-.026,.137,.01,.098,deep)
for i in [-1,1]:tube(x+.037*i,-.082,z-.02,.012,.012,cream,'y')
for i in range(7):box(x-.067+i*.022,.006,z+.145,.019,.06,.019,red if i==0 else gray)
line([(x-.154,.115,1.193),(x-.296,.115,1.471)],.003,pewter)
for ob in list(S.objects)[offsetStart:]:ob.location+=Vector((-0.78,-0.079,0.004))
offsetStart=len(S.objects)
# Globe
tube(-.856,0,.891,.097,.045,oak)
tube(-.856,0,.958,.012,.1,brass)
planet=mat('world','107288',.46)
nt=planet.node_tree
land=nt.nodes.new('ShaderNodeTexNoise');land.inputs['Scale'].default_value=3.35;land.inputs['Detail'].default_value=7
ramp=nt.nodes.new('ShaderNodeValToRGB')
for q,a,g in zip(ramp.color_ramp.elements,[.50,.518],['124571','c39253']):
    q.position=a;q.color=rgb(g)
nt.links.new(land.outputs[0],ramp.inputs[0]);nt.links.new(ramp.outputs[0],nt.nodes.get('Principled BSDF').inputs['Base Color'])
ball(-.856,0,1.07,.139,planet)
for deg in [-60,-30,0,30,60]:
    t=radians(deg)
    line([(-.856+cos(j*tau/32)*.14*cos(t),sin(j*tau/32)*.14*cos(t),1.07+.14*sin(t)) for j in range(32)],.00062,brass,True)
    line([(-.856+cos(j*tau/32)*.14*cos(t),cos(j*tau/32)*.14*sin(t),1.07+.14*sin(j*tau/32)) for j in range(32)],.00062,brass,True)
line([(-.856+cos(j*tau/32)*.159,0,1.07+sin(j*tau/32)*.159) for j in range(32)],.006,brass,True)
for ob in list(S.objects)[offsetStart:]:ob.location+=Vector((-0.59,-0.068,0.068))
# Lamp
tube(-.584,-.209,.78,.115,.041,green)
tube(-.584,-.209,.807,.049,.024,brass)
line([(-.584,-.21,.81),(-.654,-.169,1.278),(-.58,-.212,1.42),(-.514,-.263,1.364)],.013,brass)
shade=tube(-.531,-.278,1.267,.154,.172,green,t=.47)
shade.rotation_euler.x=-.28
lampBall=ball(-.531,-.31,1.216,.056,hot)
# Switch + colourful patch leads
box(.942,-.372,.823,.377,.269,.121,black,.009)
box(.942,-.512,.823,.365,.017,.107,pewter)
tex('switch',.935,-.369,.885,.213,.053,flat=True)
for j in range(8):
    x=.792+j*.042
    box(x,-.523,.81,.032,.009,.04,deep)
    box(x,-.523,.848,.01,.005,.006,led if j%2==0 else gray)
    if j%2==0:
        m=[sky,yellow,red,mint][j//2]
        box(x,-.552,.81,.029,.055,.034,m)
        line([(x,-.572,.81),(x,-.631-j*.024,.793),(x+.065,-.698-j*.02,.769),(1.228,-.674-j*.018,.769),(1.407,-.533,.77),(1.404,-.172,.768),(1.405,.206,.77),(1.416,.432,.32)],.008,m)
# Notebook
box(-.899,-.591,.779,.383,.252,.04,cream)
box(-.899,-.591,.802,.393,.256,.011,plum)
tex('journal',-.902,-.566,.809,.35,.112,flat=True)
for i in range(13):tube(-1.076,-.7+i*.018,.791,.021,.004,pewter,'y')
tube(-.879,-.661,.815,.007,.305,yellow,'x')
# Jelly & stapler
tube(-.926,-.273,.772,.142,.024,white)
jelly=mat('jelly','ffcd38',.135)
jelly.node_tree.nodes.get('Principled BSDF').inputs['Transmission Weight'].default_value=.93
tube(-.926,-.273,.842,.128,.126,jelly,t=.87)
box(-.926,-.273,.801,.185,.05,.017,black)
box(-.926,-.273,.849,.182,.047,.031,red,.009).rotation_euler.y=-.23
# Mug
offsetStart=len(S.objects)
tube(.918,-.019,.855,.085,.192,white)
tube(.918,-.019,.952,.078,.002,oak)
line([(1,-.027,.93),(1.067,-.027,.921),(1.071,-.027,.832),(1,-.027,.798)],.014,white)
for i,s in enumerate(["WORLD'S","BEST","BOSS"]):write(.918,-.105,.897-i*.033,s,.026,black)
for ob in list(S.objects)[offsetStart:]:ob.location+=Vector((.452,-.395,0))
# Plant
# Alarm, pencils and diskettes
for i in range(4):
    xx=-.539+i*.007
    box(xx,-.627,.765+i*.012,.192,.172,.011,[black,blue,red,plum][i])
    box(xx,-.649,.771+i*.012,.146,.094,.002,cream)
    box(xx,-.57,.771+i*.012,.081,.042,.003,pewter)
    box(xx,-.651,.773+i*.012,.122,.003,.001,red)
tex('route',-.524,-.658,.809,.116,.061,flat=True)
for j in [-1,1]:
    ball(-.403+.05*j,-.369,.774,.016,brass)
    ball(-.403+.052*j,-.369,.949,.036,red,(1,.85,.66))
tube(-.403,-.369,.865,.09,.058,red,'y')
tube(-.403,-.401,.865,.082,.01,brass,'y')
tube(-.403,-.41,.865,.074,.009,white,'y')
for i in range(12):
    a=i*pi/6
    box(-.403+sin(a)*.064,-.417,.865+cos(a)*.064,.004,.004,.01,black).rotation_euler.y=a
for a in [1.01,-.87]:
    line([(-.403,-.421,.865),(-.403+sin(a)*.047,-.421,.865+.047*cos(a))],.003,black)
tube(-.403,-.426,.865,.009,.009,red,'y')
offsetStart=len(S.objects)
tube(-1.39,-.423,.848,.071,.18,plum)
for j in range(9):
    tube(-1.39+R(-.044,.044),-.423+R(-.044,.044),.93,.009,R(.223,.355),[yellow,red,mint][j%3]).rotation_euler.y=R(-.43,.43)
for ob in list(S.objects)[offsetStart:]:ob.location+=Vector((0.362,0.561,0))
offsetStart=len(S.objects)
# Bear beside switch
fur=mat('fur','b47543',.92,grain=145)
ball(1.368,-.465,.908,.123,fur,(1,1,1.19))
ball(1.368,-.46,1.088,.118,fur)
for j in [-1,1]:
    ball(1.368+j*.092,-.46,1.174,.047,fur)
    ball(1.368+j*.091,-.493,1.175,.029,oak)
    ball(1.368+j*.049,-.569,1.103,.012,deep)
    ball(1.368+j*.116,-.572,.819,.063,fur)
    ball(1.368+j*.122,-.497,.921,.048,fur,(1,1,1.44))
ball(1.368,-.566,1.05,.05,cream,(1,.6,.77))
ball(1.368,-.594,1.067,.016,deep)
tube(1.368,-.46,.997,.098,.039,red)
for ob in list(S.objects)[offsetStart:]:ob.location+=Vector((-0.122,0.252,0))
# Small toy car
box(.961,.189,1.108,.178,.081,.049,yellow,.012)
box(.964,.189,1.14,.095,.073,.04,yellow,.011)
box(.964,.148,1.141,.078,.004,.023,black)
for xx in [.909,1.013]:
    tube(xx,.149,1.1,.025,.013,deep,'y')
    tube(xx,.14,1.1,.012,.014,gray,'y')
# graduation keepsake
tube(1.17,.166,1.093,.065,.044,black)
tube(1.17,.166,1.183,.016,.143,brass)
tube(1.17,.166,1.262,.027,.093,brass,t=2.57)
for i in [-1,1]:
    line([(1.17+i*.071,.166,1.297),(1.17+i*.092,.166,1.294),(1.17+i*.04,.166,1.221)],.006,brass)
detail()
# Toy robot
for i in [-1,1]:
    box(.554+i*.032,-.026,1.365,.04,.075,.05,black)
    ball(.554+i*.077,-.026,1.425,.024,red)
box(.554,-.026,1.419,.121,.07,.092,blue,.013)
box(.554,-.026,1.496,.136,.092,.081,cream,.014)
box(.554,-.075,1.496,.108,.009,.05,deep)
for j in [-1,1]:tube(.554+j*.026,-.081,1.5,.009,.006,sky,'y')
tube(.554,-.026,1.556,.004,.046,black);ball(.554,-.026,1.578,.011,red)
light((-.28,-1.932,.365),'ffcf9b',2.4,1.5,(-.233,0,.359))
sunPatch=light((1.741,-.226,1.551),'ffdf91',30,.274,(-.36,-.77,.777))
sunPatch.spread=.745
bulb=light((-.533,-.375,1.123),'ffdc94',16,.096)
sun=light((2.36,.98,1.836),'ffbe70',290,.21,(-.222,-.73,.716))
fill=light((-.8,-1.69,2.4),'ffddc3',40,2,(0,0,.8))
light((.02,-.422,1.172),'b4d7ff',5,.44,(0,-.7,.823))
light((-1.63,-.18,1.67),'ffad4e',.52,.37)
light((1.44,.15,1.61),'ffd099',22,.94,(.17,-.37,.782))
# Export the projected screen corners to drive the runtime transition
def export(width,place,on,samples,name):
    S.render.resolution_x=width;S.render.resolution_y=width*5//8
    S.cycles.samples=samples
    m=view.data.materials[0]
    m.node_tree.nodes.get('Image Texture').image=b.data.images.load(str((P/'india.webp' if place=='india' else Path('studio/prints/eire.webp').resolve())),check_existing=True)
    sun.color=rgb('ffbe70' if place=='eire' else '879cfc')[:3]
    sunPatch.energy=41 if place=='eire' else 0
    sun.energy=524 if place=='eire' else 115
    fill.color=rgb('ffddc3' if place=='eire' else 'b1bafa')[:3]
    fill.energy=7 if on else 4
    lampBall.data.materials[0]=hot if on else gray
    bulb.energy=12 if on else 0
    hot.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=30
    S.render.filepath=str(P/(name+'.webp'))
    b.context.view_layer.update()
    data=[]
    for p in [(-.288,-.333,1.3895),(.288,-.333,1.3895),(.288,-.333,.9545),(-.288,-.333,.9545)]:
        q=world_to_camera_view(S,cam,Vector(p));data.append((q.x,1-q.y))
    print('screen',data,flush=True)
    b.ops.render.render(write_still=True)
    return data
def motion():
    import subprocess
    frames=Path('studio/work/frames').resolve()
    frames.mkdir(exist_ok=True)
    for place in ['eire','india']:
        for on in [True,False]:
            path=[]
            name=place+('On' if on else 'Off')
            for i in range(37):
                k=(1-cos(pi*i/36))/2
                eye=Vector((0,-3.4,1.715)).lerp(Vector((0,-1.145,1.172)),k)
                cam.data.lens=26.2+5.8*k
                cam.location=eye
                aim=Vector((0,0,1.15)).lerp(Vector((0,-.333,1.172)),k)
                cam.rotation_euler=(aim-eye).to_track_quat('-Z','Y').to_euler()
                path.append(export(1120,place,on,2,str(frames/str(i))))
            if on and place=='eire':Path('src/path.json').write_text(json.dumps(path))
            subprocess.run(['ffmpeg','-loglevel','error','-y','-framerate','24','-i',str(frames/'%d.webp'),'-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',str(P/(name+'.mp4'))],check=True)
exec(Path('studio/export.py').read_text())
if 'motion' in sys.argv: motion()
elif 'mesh' in sys.argv:geometry()
elif 'close' in sys.argv:
    cam.data.lens=32
    cam.location=(0,-1.145,1.172)
    cam.rotation_euler=(pi/2,0,0)
    for place in ['eire','india']:
        for on in [True,False]:export(1920,place,on,10,'crt'+place+('On' if on else 'Off'))
elif len(sys.argv)==1:export(1280,'eire',True,4,str(Path('studio/work/preview').resolve()))
else:
    for place in ['eire','india']:
        for on in [True,False]:export(2560,place,on,12,place+('On' if on else 'Off'))

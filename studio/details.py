# Lighting and lived-in details for the wider composition.
def scanned(name,scale,amount):
    m=mat(name,'c89b73')
    nt=m.node_tree;p=nt.nodes.get('Principled BSDF')
    v=nt.nodes.new('ShaderNodeTexCoord');mul=nt.nodes.new('ShaderNodeVectorMath');mul.operation='MULTIPLY'
    mul.inputs[1].default_value=(scale,scale,scale)
    nt.links.new(v.outputs['Object'],mul.inputs[0])
    for channel in ['diff','rough']:
        t=nt.nodes.new('ShaderNodeTexImage');t.projection='BOX';t.projection_blend=.12
        t.image=b.data.images.load(str(Path('studio/work',name+'_'+channel+'.jpg').resolve()))
        nt.links.new(mul.outputs[0],t.inputs[0])
        if channel=='diff':
            mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[2].default_value=(*amount,1)
            nt.links.new(t.outputs[0],mix.inputs[1]);nt.links.new(mix.outputs[0],p.inputs['Base Color'])
            bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.32;bump.inputs['Distance'].default_value=.004
            nt.links.new(t.outputs[0],bump.inputs['Height']);nt.links.new(bump.outputs[0],p.inputs['Normal'])
        else:
            t.image.colorspace_settings.name='Non-Color';nt.links.new(t.outputs[0],p.inputs['Roughness'])
    return m
def detail():
    # Shelf boards, supports, varied bindings
    binds=[mat(c,c,.7,grain=85) for c in ['8e3932','5e725b','284452','4c3038','454041','af7846','ad9e7d','252033']]
    cashmere=mat('knit','364053',.86,grain=264)
    for z in [.075,.486,.915]:box(-1.854,-.119,z,1.26,.601,.039,wood,.008)
    for x in [-2.471,-1.805,-1.247]:box(x,-.11,.491,.039,.592,.887,oak)
    for top in [.096,.506]:
        for dx in [-2.451,-1.784]:
            x=dx
            while x<dx+.461:
                w=R(.028,.072);h=R(.197,.361);y=R(-.26,-.174)
                box(x+w/2,y,top+h/2,w,.288,h,random.choice(binds))
                for k in range(random.randint(2,4)):
                    box(x+w/2,y-.145,top+h*.8-k*.013,.72*w,.003,R(.002,.006),brass)
                box(x+w/2,y-.145,top+.033,w*.864,.003,.009,gray)
                x+=w+.003
    # a few titles standing behind desk
    for i in range(7):
        x=-1.071+.05*i;h=R(.21,.41)
        box(x,.15,.758+h/2,.046,.265,h,binds[i])
        for z in [.79,.795,.758+h-.032]:box(x,.016,z,.039,.003,.004,brass)
        write(x,.013,.744+h*.55,['Linux','Atlas','TCP / IP','NCI','Bash','Networks','Dublin'][i],.023,cream).rotation_euler.y=pi/2
    # backpack with shoulder straps under desk
    box(-.937,-.622,.29,.41,.26,.57,cashmere,.095)
    box(-.937,-.752,.19,.366,.13,.276,cashmere,.051)
    line([(-1.098,-.782,.046),(-1.092,-.788,.297),(-.936,-.785,.322),(-.79,-.782,.296),(-.782,-.78,.043)],.007,gray)
    line([(-1.05,-.62,.554),(-1,-.619,.625),(-.904,-.61,.621),(-.852,-.62,.554)],.015,black)
    box(-.937,-.822,.234,.072,.008,.055,oak)
    for x in [-1.15,-.716]:line([(x,-.59,.48),(x+(-.12 if x<-1 else .12),-.574,.28),(x,-.516,.085)],.023,cashmere)
    # cables, floor and skirting
    for j in range(4):
        x=R(-.35,.49)
        line([(x,.204,.897),(x,.418,.685),(.435+R(-.11,.14),.337,.114),(.64,.36,.066),(1.32,.37,.11)],.008,black)
    box(-.02,.413,.057,5,.06,.114,oak)
    box(1.896,.35,.475,.671,.123,.707,gray)
    for j in range(15):box(1.574+j*.049,.293,.471,.034,.071,.73,cream,.014)
    # A cardboard box of books sitting on the floor
    box(.587,-.647,.163,.508,.433,.326,oak)
    for i in range(5):box(.39+i*.089,-.679,.322,.08,.28,R(.092,.208),binds[i]).rotation_euler.y=R(-.18,.18)
    box(.587,-.931,.32,.509,.175,.012,oak).rotation_euler.x=.28
    # journal paper edges, a loop of headphones, cassette and a pencil
    for j in range(6):
        box(-.878,-.56,.761+.002*j,.362,.28,.002,cream,.0003).rotation_euler.z=R(-.26,.1)
    for x in [.68,.775]:ball(x,-.72,.786,.049,black,(1,1.24,.65))
    line([(.648,-.732,.788),(.642,-.62,.791),(.765,-.611,.796),(.805,-.724,.788)],.007,black)
    for i in range(2):
        box(-.612,-.451+i*.01,.777+i*.021,.149,.083,.019,black).rotation_euler.z=.33
        for x in [-.577,-.644]:tube(x,-.448+i*.01,.788+i*.021,.009,.003,gray)
    # mesh of tiny perforations on radio speakers
    for x in [-1.985,-1.653]:
        for i in range(-9,10):
            l=sqrt(.078**2-(i*.008)**2)
            box(x+i*.008,-.172,1.05,.0013,.0013,l*2,black)
            box(x,-.173,1.05+i*.008,l*2,.0013,.0013,black)
    # actual plants with arching leaves
    for x,y,z,f in [(1.74,.19,1.075,1.1),(1.336,-.01,.758,.66)]:
        tube(x,y,z+.077*f,.08*f,.15*f,oak,t=1.35);tube(x,y,z+.144*f,.112*f,.045*f,wood)
        tube(x,y,z+.169*f,.105*f,.004,black)
        for i in range(24):
            a=R(0,tau);r=R(.08,.229);h=R(.11,.38)-r*.48
            pts=[];faces=[]
            for j in range(12):
                k=j/11;l=k*r
                for s in [-1,0,1]:
                    w=.026*sin(pi*k)**.5*s
                    pts.append(((l*cos(a)-w*sin(a))*f,(l*sin(a)+w*cos(a))*f,(h*k+.053*sin(pi*k)+abs(w)*.4)*f))
                if j:
                    for m in [0,1]:
                        n=j*3+m;faces.append((n-3,n-2,n+1,n))
            mesh('leaf',pts,faces,(x,y,z+.131*f),random.choice([leaf,leaf,green]))

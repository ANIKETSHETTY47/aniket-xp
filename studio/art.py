"""Generate original procedural print, window and CRT textures for the room."""
from PIL import Image, ImageDraw, ImageFont
from math import *
import numpy as np
import random as R
from pathlib import Path
R.seed(47)
rng = np.random.default_rng(42)
F='/System/Library/Fonts/Supplemental/'
ink='#112845'
cream='#ffefc7'
red='#e74524'
def start(w,h,col):
    global im,d
    im=Image.new('RGB',(w,h),col)
    d=ImageDraw.Draw(im)
def text(x,y,s,size,col=cream,font='Arial Bold',anchor='mm'):
    d.text((x,y),s,col,ImageFont.truetype(F+font+'.ttf',size),anchor=anchor)
def box(a,b,x,y,c,r=0):
    d.rounded_rectangle((a,b,x,y),r,c)
def dot(x,y,r,c):
    d.ellipse((x-r,y-r,x+r,y+r),c)
def poly(c,*xy):
    d.polygon(xy,c)
def save(file,grain=0):
    data=np.asarray(im).astype(float)
    if grain: data+=rng.normal(0,grain,(*data.shape[:2],1))
    folder='public/' if file in ('paper','india','ireland','mumbai') or file.startswith('card') else 'studio/prints/'
    Image.fromarray(data.clip(0,255).astype('uint8')).save(folder+file+'.webp',quality=94)
def gradient(colors,h):
    for y in range(h):
        k=y/h*(len(colors)-1)
        a,b=colors[int(k):int(k)+2]
        color=tuple(round(i+(j-i)*(k%1)) for i,j in zip(a,b))
        d.line((0,y,im.width,y),color)
def palm(x,y,s,col):
    for j in range(70):
        dot(x+s*j*j/270,y+s*j*3,5*s,col)
    for i in range(14):
        a=i*pi/7
        pts=[]
        for j in range(28):
            r=27-abs(j-14)*1.8
            w=(12-abs(j-14)*.79)*(1 if j<14 else -1)
            pts.extend((x+s*(r*cos(a)*4-w*sin(a)),y+s*(r*sin(a)*3+r*r/14+w*cos(a))))
        poly(col,*pts)
def birds(x,y):
    for i in range(6):
        a=x+R.randrange(150);b=y+R.randrange(86)
        d.line((a-14,b-5,a-6,b-4,a,b+2,a+6,b-6,a+16,b-10),ink,3)
def print_border(name):
    for i in (0,1):d.rectangle((i*23,i*23,799-i*23,1099-i*23),outline=cream,width=17 if not i else 3)
    save(name,6)
start(800,1100,cream)
box(32,32,767,1067,ink)
for i in range(4):
    x=284+i*25;y=120-i*13
    poly(cream,x,y,x+153,y+40,x+153,y+65,x,y+25)
    poly(cream,x,y+31,x+153,y+71,x+153,y+81,x,y+41)
text(400,341,'DUNDER',184,'white','Impact')
text(400,534,'MIFFLIN',188,'white','Impact')
box(85,670,715,741,cream)
text(400,704,'P A P E R    C O M P A N Y',44,ink)
text(400,847,'The people person’s',47,cream,'Georgia Italic')
text(400,908,'paper people.',47,cream,'Georgia Italic')
text(400,1005,'S C R A N T O N    •    P A',27)
print_border('paper')
start(800,1100,cream)
gradient([(21,90,132),(248,159,70),(255,194,88),(198,79,44)],1100)
dot(497,451,181,'#ffe19b')
birds(180,240)
for i in range(28):
    x=R.randrange(750);box(x,R.randrange(470,600),x+R.randrange(35,110),700,'#b25436')
box(0,627,800,807,'#ffb25d')
for j in range(70):
    x=R.randrange(690);y=R.randrange(630,791);box(x,y,x+R.randrange(40,150),y+3,cream)
for x in [226,327,512,613]:
    box(x-26,426,x+27,712,ink);dot(x,425,26,ink);box(x-35,451,x+35,465,ink);box(x-2,381,x+2,435,ink)
box(210,487,630,550,ink);box(320,459,525,552,ink)
for x,r in [(274,25),(419,69),(564,25)]:
    for t in range(130):
        y=549+max(0,sqrt(max(0,r*r-(t-r)**2)))
        if t<2*r:d.line((x-r+t,531,x-r+t,y),ink)
    box(x-r-9,540,x-r+1,720,ink);box(x+r-1,540,x+r+9,720,ink)
box(185,702,650,733,ink)
palm(64,342,2.4,ink);palm(731,412,1.8,ink)
poly(ink,0,685,310,795,800,705,800,1100,0,1100)
text(400,130,'MUMBAI',147,cream,'Arial Black')
text(400,966,'G A T E W A Y    O F    I N D I A',33)
print_border('mumbai')
start(800,1100,cream)
gradient([(34,113,144),(238,219,140),(68,149,139)],1100)
dot(270,371,129,'#ffeeaa');birds(403,281)
for j in range(4):
    col=['#648886','#39777a','#24575e','#143747'][j]
    pts=[(x,536+j*60+38*sin(x/94+j)+18*cos(x/38)) for x in range(801)]
    d.polygon(pts+[(800,1100),(0,1100)],col)
box(0,674,800,1100,'#52b3a5')
for j in range(96):
    x=R.randrange(800);y=R.randrange(685,1090);box(x,y,x+R.randrange(20,152),y+3,cream)
poly(ink,0,684,494,629,560,775,405,864,306,875,350,966,0,1081)
poly('#699330',0,573,170,563,390,593,516,667,226,673,0,743)
poly(cream,171,599,197,386,253,386,278,606)
box(182,372,268,400,ink);box(196,324,253,370,cream);poly(red,177,325,225,279,273,325)
for y in range(420,554,60):box(217,y,232,y+30,ink)
box(286,547,371,611,cream);poly(red,263,547,319,506,361,506,384,549)
text(400,140,'IRELAND',139,cream,'Impact')
text(400,997,'W I L D    A T L A N T I C    W A Y',30,cream)
print_border('ireland')
for n,(s,color) in enumerate([('Mumbai local',red),('Ha’penny Bridge','#285566'),('Kubernetes',ink),('Private DNS','#3571a4'),('Evidence A','#ffab26')]):
    start(480,450,'#fff5cd')
    if n==0:
        box(50,137,436,310,'#eca85d',35);box(50,234,436,284,red)
        for x in range(78,400,68):box(x,162,x+50,219,ink,8);dot(x+10,309,14,ink)
        d.line((20,326,460,326),ink,8)
    if n==1:
        for i in range(4):box(54,300+i*12,421,303+i*12,'#489bc3')
        for y in [90,136]:d.arc((19,y,461,520),204,336,color,8)
        for x in range(74,420,21):
            y=300-sqrt(221**2-(x-240)**2);d.line((x,y,x,y+50),color,4)
        for x in [90,240,390]:box(x-3,46,x+3,161,color);dot(x,46,15,color)
    if n in [2,3]:
        for x in [94,240,386]:
            d.line((240,117,240,170,x,170,x,217),ink,5)
            box(x-53,212,x+53,290,color,9);text(x,250,('POD' if n==2 else ['VNet','DNS','Blob'][(x-94)//146]),33)
        box(142,49,338,126,ink,9);text(240,88,'Service' if n==2 else 'Storage',36)
    if n==4:
        box(56,85,424,302,color,72);box(109,230,348,248,ink,10);poly(red,111,225,120,187,344,128,352,177)
    text(240,390,s,45,ink,'Bradley Hand Bold');save('card'+str(n),4)
for key,s,col in [('dns','DNS first!', '#fff381'),('roll','Rollback?', '#ffaf8a'),('route','BOM ↔ DUB','#fff49d')]:
    start(320,240,col);text(160,129,s,56,ink,'Bradley Hand Bold'); save(key)
# Fractal noise for sky and terrain
def noise(w,h):
    ans=np.zeros((h,w))
    for k in range(8):
        scale=2**k
        grid=rng.normal(size=(scale*4+1,scale*5+1))
        x,y=np.meshgrid(np.linspace(0,scale*5-.01,w),np.linspace(0,scale*4-.01,h))
        m=x.astype(int);n=y.astype(int)
        a=x%1;b=y%1
        ans+=(grid[n,m]*(1-a)*(1-b)+grid[n,m+1]*a*(1-b)+grid[n+1,m]*(1-a)*b+grid[n+1,m+1]*a*b)*.65**k
    return ans
for mode in ['hill','india','eire']:
    start(1600,1000,cream)
    day=mode=='hill'; rain=mode=='india'
    colors=[(10,83,194),(79,173,249),(198,234,250)] if day else ([(24,48,89),(106,136,172),(233,193,157)] if rain else [(105,130,195),(255,169,120),(255,223,137)])
    gradient(colors,650)
    clouds=noise(1600,650)
    y,x=np.mgrid[0:650,0:1600]
    c=np.clip((clouds-(.68 if day else .12))*1.6,0,1)[:,:,None]
    sky=np.array(im)[:650]*(1-.85*c)+.85*c*(np.array([255,255,255] if day else ([62,80,119] if rain else [251,170,165]))+np.clip(clouds[:,:,None]*14,-22,30))
    if mode=='eire':
        r=((x-724)**2+(y-515)**2)**.5
        sky+=np.exp(-r[:,:,None]/190)*[112,89,44]+(r<53)[:,:,None]*100
    im.paste(Image.fromarray(sky.clip(0,255).astype('uint8')))
    d=ImageDraw.Draw(im)
    if rain:
        for j in range(4):
            for x0 in range(-22,1600,58+j*25):
                w=R.randint(67,145);h=R.randrange(335,641)+115*j
                col=['#667995','#445a78','#273e5c','#172d46'][j]
                box(x0,h,x0+w,1000,col);box(x0+9,h-19,x0+w-38,h,col)
                for a in range(x0+7,x0+w-7,18):
                    for b in range(h+14,990,30):box(a,b,a+8,b+13,'#ffbd6b' if R.random()<.2 else '#243857')
        palm(211,588,4,ink);palm(1295,537,4.2,ink)
    else:
        for j in range(4):
            heights=595+j*80+66*np.sin(np.arange(1600)/270+2*j)+np.cos(np.arange(1600)/86)*12
            col=(['#357eb0','#5794a2','#98c437','#499014'] if day else ['#978797','#506072','#49604e','#293e30'])[j]
            d.polygon([(x0,heights[x0]) for x0 in range(1600)]+[(1599,1000),(0,1000)],col)
            if j==2 and not day:
                for x0 in [270,760,803,1124,1305]:
                    h=heights[x0];box(x0,h-28,x0+58,h+3,'#ffdda0');poly(ink,x0-6,h-28,x0+12,h-48,x0+43,h-48,x0+63,h-28)
                    box(x0+6,h-18,x0+18,h-4,ink)
            if j==3 and not day:
                for x0 in range(1600):dot(x0,heights[x0]-R.random()*27,15,col)
    save(mode,4)
start(1200,900,ink)
# Rasterize this original sky material at CRT resolution in Blender using a separate plane behind lettering.
for s,col in [('nci','#204890'),('switch',ink),('book','#134439'),('book2','#821d20'),('book3','#d09243'),('journal','#263d50')]:
    start(580,170,col)
    text(290,85,dict(nci='N C I    |    Dublin',switch='NET   •   08     GIGABIT',book='LINUX',book2='NETWORKS',book3='SYSTEMS',journal='GPU scheduling     /     MSc')[s],62 if s!='journal' else 38)
    save(s)

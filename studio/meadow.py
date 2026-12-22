"""Generate the desktop wallpaper with a softly clouded sky and individual blades of grass."""
from PIL import Image,ImageDraw
import numpy as np
from math import *
from random import Random
rng=Random(81)
w,h=1800,1280
a=np.random.default_rng(42)
im=Image.new('RGB',(w,h))
sky=ImageDraw.Draw(im)
for y in range(h):
    t=min(1,y/790)
    sky.line((0,y,w,y),fill=tuple(int(x+(z-x)*t) for x,z in zip([21,72,177],[104,198,251])))
for x,y,s in [(1470,285,1.3),(410,335,1),(688,225,.52),(39,252,.74),(1072,493,.38),(119,610,1.07),(1560,593,1.32),(998,136,.44)]:
    for t in range(260):
        dx=rng.gauss(0,81)
        dy=rng.uniform(-74,8)*exp(-dx*dx/20000)+rng.gauss(0,6)
        k=rng.uniform(12,46)*s*exp(-dx*dx/39000)
        n=max(0,min(1,-dy/50))
        cx=x+dx*s;cy=y+dy*s
        sky.ellipse((cx-k,cy-k*.62,cx+k,cy+k*.62),fill=(int(201+54*n),int(228+27*n),255))
for i in range(w):
    base=int(770+22*sin(i/60)+51*cos(i/127)+5*sin(i/9))
    sky.line((i,base,i,h),fill=(65,133,173))
for i in range(500000):
    x=rng.random()*w
    t=rng.random()
    y=715+63*sin(x/340+.97)+t*655
    l=3+t**1.4*29
    v=1.1-.44*t+.07*sin(x*.016+t*3)+.09*sin(x/136+t*6)+rng.gauss(0,.15)
    c=(int(105*v),int(180*v),int(32*v))
    sky.line((x,y,x+rng.gauss(0,.38)*l,y-l*rng.random()),fill=c,width=max(1,int(t*4)))
im.save('public/meadow.webp',quality=84)

"""Visual relief for a non-navigational landscape. Pillow, NumPy.
Arguments: (1) GSI DEM5A tiles dem5a_png-15-X-Y.png (2) DEM10B
dem_png-14-X-Y.png. See VISUAL-SOURCES.md. Never replace collision rings.
Three quantized bands of visual relief, not the original samples.
"""
import gzip
import math
from pathlib import Path
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
scale = 111320 * math.cos(math.radians(32))
def read(directory,pattern,col,row,count):
    tiles = np.full((1280,1280), np.nan)
    found = 0
    for path in Path(directory).glob(pattern):
        _,_,i,j = path.stem.split("-")
        x,z = (int(i)-col)*256,(int(j)-row)*256
        if not (0 <= x <= 1024 and 0 <= z <= 1024):
            continue
        a = np.asarray(Image.open(path).convert("RGB"),dtype=int)
        code = a[:,:,0]*65536 + a[:,:,1]*256 + a[:,:,2]
        tiles[z:z+256,x:x+256] = np.where(code < 8388608,code/100,np.nan)
        found+=1
    if found<count:
        raise ValueError("Missing tiles: "+pattern)
    return tiles

tiles=read(sys.argv[1],"dem5a_png-15-*.png",28302,13475,18)
regional=read(sys.argv[2],"dem_png-14-*.png",14149,6735,23)

def sample(tile,u,v,pitch):
    samples = []
    for i in (-.41,0,.41):
        for j in (-.41,0,.41):
            a,b = np.rint(u+i*pitch).astype(int),np.rint(v+j*pitch).astype(int)
            # Do not let a negative north row wrap onto the southern coast.
            valid=(a>=0)&(a<1280)&(b>=0)&(b<1280)
            samples.append(np.where(valid,tile[np.clip(b,0,1279),np.clip(a,0,1279)],np.nan))
    n = np.isfinite(samples).sum(axis=0)
    mean = np.nansum(samples,axis=0)/np.maximum(n,1)
    return n,mean,samples[4]

def field(ix,iz,w,h,pitch):
    x,z = np.meshgrid(91.478297 + ix*256 + np.arange(0,w*256+1,pitch),
                      74.370223 + iz*256 + np.arange(0,h*256+1,pitch))
    u = ((x/scale+320)/360*8388608-28302*256)-.5
    v = (1-np.arcsinh(np.tan(np.radians(32-(z-1550000)/110950)))/np.pi)*4194304-13475*256-.5
    # The first two bands use laser relief. The wide view uses the 10m
    # contour DEM and supplies real hillside samples for missing laser tiles.
    na,hi,center = sample(regional,u*.5+512-.25,v*.5+640-.25,pitch/5)
    if pitch==64:
        h = np.where(na>=3,.45*np.nan_to_num(center,nan=0)+.55*hi,1)
        if np.max(h)<130 or np.max(h)>251:raise ValueError("Unexpected ridge")
        print(pitch,h.shape,round(h.max(),1),int((na>=3).sum()),int(na.size))
        return np.rint(h+4).astype("uint8").tobytes()
    n,y,centre=sample(tiles,u,v,pitch/2.5)
    X,Z = x+852002.54443,z-1727520
    shore = (X > -400) & (Z > -1340) & (X > 0.28*Z+130) & (Z < 700)
    beach = (Z > -20) & (Z < 1210) & (X > -1.42*Z-278) & (X < 380)
    # Interpolate the native laser grid at the exact sample centre.
    # At water and nodata boundaries use only the valid weights.
    if pitch==8:
        weight=np.zeros_like(u)
        height=np.zeros_like(u)
        for i in (0,1):
            for j in (0,1):
                a=np.floor(u).astype(int)+i
                b=np.floor(v).astype(int)+j
                valid=(a>=0)&(b>=0)&(a<1280)&(b<1280)
                val=tiles[np.clip(b,0,1279),np.clip(a,0,1279)]
                w=(1-np.abs(a-u))*(1-np.abs(b-v))*valid*np.isfinite(val)
                weight+=w
                height+=np.nan_to_num(val)*w
        y=np.where(weight>=.5,height/np.maximum(weight,.01),y)
    else:
        y=np.where(np.isfinite(centre),.34*y+.66*centre,y)
    fill=np.where(na>=4,hi,1)
    y=np.where(n>=3,y,np.where(shore | (beach & (n==0)),-4,fill))
    # Only grade the masked offshore side of the strand. Do not cut
    # through surveyed sand to meet a shoreline from a different tide.
    y=np.where(beach & ~shore & (n>0) & (n<=2),np.maximum(-1.,n-1.),y)
    # Fill voids on the developed terrace. Preserve the lower foreground slopes.
    apron = ((X+158)**2+(Z+399)**2<49**2)
    for a,b in ((45,-106),(246,-100)):
        apron |= ((X-a)**2+(Z-b)**2<39**2)
    # Keep both access paths continuous between the three raised pads.
    for a,b,c,d,w in ((-154,-400,-5,-294,25),(-5,-294,245,-100,23),
                       (-5,-294,9,-150,17),(9,-150,45,-106,17)):
        dx,dz = c-a,d-b
        t = np.clip(((X-a)*dx+(Z-b)*dz)/(dx*dx+dz*dz),0,1)
        apron |= (X-a-dx*t)**2+(Z-b-dz*t)**2 < (w/2+10)**2
    y = np.where(apron,18.5,y)
    if not 35 < y.max() < 250 or np.count_nonzero(n) < .2*n.size:
        raise ValueError("Incomplete DEM")
    print(pitch,y.shape,round(y.max(),1),int((n>=3).sum()),int(n.size))
    if pitch==8:
        if y.max()>59.75:raise ValueError("Update core quantization")
        return np.clip(np.rint(4*y)+16,0,255).astype("uint8").tobytes()
    return np.clip(np.rint(2*y)+8,0,255).astype("uint8").tobytes()

if __name__ == "__main__":
    # Near and middle bands use quarter and half metres respectively. The outer band uses metres.
    buf = bytearray()
    for spec in ((-3340,6737,16,20,32),(-3332,6744,7,6,8)):
        buf.extend(field(*spec))
    buf.extend(field(-3354,6726,31,32,64))
    (ROOT/"assets/ryukyu/yoshinobu-dem.gz").write_bytes(gzip.compress(buf,mtime=0))

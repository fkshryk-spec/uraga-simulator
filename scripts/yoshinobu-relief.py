"""Visual relief for a non-navigational landscape. Pillow, NumPy.
Input directory: locally cached GSI DEM5A PNG tiles, z15, named
dem5a_png-15-X-Y.png. See VISUAL-SOURCES.md. Never replace the collision rings.
The output is two quantized bands of model heights, not the original samples.
"""
import gzip
import math
from pathlib import Path
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
scale = 111320 * math.cos(math.radians(32))
tiles = np.full((1280,1280), np.nan)
for path in Path(sys.argv[1]).glob("dem5a_png-15-*.png"):
    _,_,i,j = path.stem.split("-")
    x,z = (int(i)-28302)*256,(int(j)-13475)*256
    if not (0 <= x <= 1024 and 0 <= z <= 1024):
        continue
    a = np.asarray(Image.open(path).convert("RGB"),dtype=int)
    code = a[:,:,0]*65536 + a[:,:,1]*256 + a[:,:,2]
    tiles[z:z+256,x:x+256] = np.where(code < 8388608,code/100,np.nan)

def field(ix,iz,w,h,pitch):
    x,z = np.meshgrid(91.478297 + ix*256 + np.arange(0,w*256+1,pitch),
                      74.370223 + iz*256 + np.arange(0,h*256+1,pitch))
    u = ((x/scale+320)/360*8388608-28302*256)-.5
    v = (1-np.arcsinh(np.tan(np.radians(32-(z-1550000)/110950)))/np.pi)*4194304-13475*256-.5
    # Filter into a model footprint. Masked samples only depress the ground
    # near the ocean. Never interpret a gap in an inland tile as a bay.
    samples = []
    for i in (-.65,0,.65):
        for j in (-.65,0,.65):
            samples.append(tiles[np.rint(v+j*pitch/7).astype(int),np.rint(u+i*pitch/7).astype(int)])
    n = np.isfinite(samples).sum(axis=0)
    y = np.nansum(samples,axis=0)/np.maximum(n,1)
    X,Z = x+852002.54443,z-1727520
    shore = (X > -400) & (Z > -1340) & (X > 0.28*Z+130) & (Z < 700)
    # The open beach curves southwest. Inside this strip blank sea samples
    # fall below the rendered water, instead of extending a straight berm.
    beach = (Z > -20) & (Z < 1210) & (X > -1.42*Z-278) & (X < 380)
    y = np.where(n>=3, y, np.where(shore | (beach & (n==0)),-4, np.where(n,y,1.0)))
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
    return np.clip(np.rint(2*y),-8,247).astype("int16").astype("int8").tobytes()

if __name__ == "__main__":
    # Stored bias keeps heights -4 through 123.5 in one unsigned byte.
    buf = bytearray()
    for spec in ((-3340,6737,16,20,32),(-3332,6744,7,6,8)):
        buf.extend((np.frombuffer(field(*spec),dtype="uint8")+8).tobytes())
    (ROOT/"assets/ryukyu/yoshinobu-dem.gz").write_bytes(gzip.compress(buf,mtime=0))

"""Add Copernicus GLO-90 coastal relief to the existing GEBCO/GSHHG packages.
Run after scripts/north-land.py. Python + NumPy + Pillow and Node 24.
python scripts/north-detail.py CACHE --fetch
python scripts/north-detail.py CACHE --write
See NORTH-LAND.md for source credits, licence and conversion limits.
"""
import argparse, gzip, json, math, struct, subprocess, io, time
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
M = 111195
N = 8   # 8 cells per 2 arcminutes, shared border nodes
R = 30 * N
EDGE = 17000
FADE = 2000

def centres():
    js = """import {atlasCatalogue} from './src/atlas-index.js';
    console.log(JSON.stringify(atlasCatalogue().filter(t=>t.route).map(t=>[t.route.region,t.lon,t.lat])))"""
    coords = json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=root))
    regions = defaultdict(set)
    for region,x,y in coords:
        regions[region].add((x,y))
    return regions

def tilename(x,y):
    return f'Copernicus_DSM_COG_30_{"N" if y>=0 else "S"}{abs(y):02}_00_{"E" if x>=0 else "W"}{abs(x):03}_00_DEM'

def needed(areas):
    out=set()
    for ps in areas.values():
        for x,y in ps:
            rx=18000/(M*math.cos(math.radians(y)))
            ry=18000/M
            for i in range(math.floor(x-rx),math.ceil(x+rx)):
                for j in range(math.floor(y-ry),math.ceil(y+ry)):
                    out.add(((i+180)%360-180,j))
    return sorted(out)

def fetch(q):
    name=tilename(*q)
    f=cache/(name+'.tif')
    if f.is_file() or f.with_suffix('.sea').exists():return
    for trial in range(4):
        try:
            with urlopen(f'https://copernicus-dem-90m.s3.amazonaws.com/{name}/{name}.tif',timeout=30) as r:
                data=r.read()
            img=Image.open(io.BytesIO(data))
            assert img.height==1200 and img.mode=='F'
            img.verify()
            f.write_bytes(data)
            return
        except OSError as exc:
            if getattr(exc,'code',0)==404:
                f.with_suffix('.sea').write_text('404',encoding='ascii')
                return
            if trial==3:
                raise
            time.sleep(trial+1)
@lru_cache(maxsize=12)
def surface(x,y):
    path=cache/(tilename(x,y)+'.tif')
    if path.with_suffix('.sea').exists():
        if path.stem in inventory:raise ValueError('Missing land file: '+path.name)
        return None
    with Image.open(path) as im:
        assert im.height==1200 and im.mode=='F'
        assert np.allclose(im.tag_v2[33922][3:5],(x,y+1))
        assert np.allclose(im.tag_v2[33550][:2],(1/im.width,1/1200))
        tab=np.asarray(im,dtype=np.float32)
        assert np.all(np.isfinite(tab)) and tab.max()<=9000 and tab.min()>=-500
        return tab

def sample(x,y):
    # GLO-90 north and west samples are included; south and east belong
    # to the next tile. Evaluate a box filter on a 3" lattice to reduce
    # aliasing, including at degree and width boundaries. No positive
    # elevations are manufactured in sea tiles absent from the inventory.
    u=x*5
    v=y*5
    heights=np.zeros(x.shape,dtype=np.float32)
    for j in range(-2,3):
        yy=v+j
        q=(yy-1)//1200
        for i in range(-2,3):
            xx=(u+i+216000)%432000-216000
            w=xx//1200
            pairs=(q+90)*360+w+180
            for pair in np.unique(pairs):
                X,Y=pair%360-180,pair//360-90
                raster=surface(X,Y)
                if raster is None:continue
                mask=pairs==pair
                width=raster.shape[1]
                lon=np.minimum(width-1,((xx[mask]-X*1200)*width+600)//1200)
                lat=(Y+1)*1200-yy[mask]
                heights[mask]+=raster[lat,lon]
    return heights/25

def mesh(points):
    # Weight belongs to the geographic node, independent of vessel location,
    # LOD or current camera. Shared blocks use identical copies of border nodes.
    cells={}
    for lon,lat in sorted(points):
        dx=M*math.cos(math.radians(lat))
        a0=math.floor((lon-EDGE/dx)*30)
        a1=math.ceil((lon+EDGE/dx)*30)
        b0=math.floor((lat-EDGE/M)*30)
        b1=math.ceil((lat+EDGE/M)*30)
        x=np.arange(a0*N,a1*N+1)/R
        y=np.arange(b0*N,b1*N+1)/R
        dist=np.hypot((x-lon)*dx,(y[:,None]-lat)*M)
        w=np.rint(127*np.clip((EDGE-dist)/FADE,0,1)).astype('uint16')
        for v in range(b0,b1):
            for u in range(a0,a1):
                i,j=(u-a0)*N,(v-b0)*N
                alpha=w[j:j+N+1,i:i+N+1]
                if not alpha.any():continue
                k=((u+5400)%10800-5400,v)
                cells[k]=np.maximum(cells.get(k,0),alpha)
    blocks=sorted(cells)
    out=bytearray()
    for at in range(0,len(blocks),256):
        batch=blocks[at:at+256]
        xy=np.asarray(batch)
        indices=np.arange(N+1)
        x,y=np.broadcast_arrays(xy[:,0,None,None]*N+indices,xy[:,1,None,None]*N+indices[:,None])
        x=(x+180*R)%(360*R)-180*R
        w=np.stack([cells[p] for p in batch])
        data=np.zeros_like(w)
        live=w>0
        h=sample(x[live],y[live])
        assert np.all(np.isfinite(h)) and h.max()<9000
        data[live]=np.rint(4*np.sqrt(h.clip(0))).astype('uint16')*128+w[live]
        for index,p in enumerate(batch):
            out+=struct.pack('<hh',*p)+data[index].astype('<u2').tobytes()
    return struct.pack('<hhHI',32767,1,N,len(blocks))+out

def legacy(data):
    u=lambda i:struct.unpack_from('<H',data,i)[0]
    p=2
    for _ in range(u(0)): p+=2+4*u(p)
    while p<len(data):
        if u(p)==32767:break
        n=u(p+4)
        p+=906
        for _ in range(n):p+=2+4*u(p)
    assert p<=len(data)
    return data[:p]

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('cache',type=Path)
    ap.add_argument('--fetch',action='store_true')
    ap.add_argument('--write',action='store_true')
    args=ap.parse_args()
    cache=args.cache
    areas=centres()
    index=cache/'inventory.txt'
    if args.fetch:
        cache.mkdir(exist_ok=True,parents=True)
        if not index.is_file():
            with urlopen('https://copernicus-dem-90m.s3.amazonaws.com/tileList.txt',timeout=30) as response:
                index.write_bytes(response.read())
        with ThreadPoolExecutor(max_workers=8) as pool:list(pool.map(fetch,needed(areas)))
    inventory=set(index.read_text(encoding='ascii').splitlines())
    for coord in needed(areas):
        name=tilename(*coord)
        if ((cache/(name+'.tif')).is_file()!=(name in inventory) or
            (cache/(name+'.sea')).exists()==(name in inventory)):
            raise ValueError('Tile inventory mismatch: '+name)
    if args.fetch and not args.write:raise SystemExit(0)
    for name,ps in sorted(areas.items()):
        path=root/'assets'/'north'/(name+'.gz')
        original=legacy(gzip.decompress(path.read_bytes()))
        details=mesh(ps)
        result=gzip.compress(original+details,compresslevel=9,mtime=0)
        print(name,len(ps),len(original),len(details),len(result),flush=True)
        if args.write:path.write_bytes(result)

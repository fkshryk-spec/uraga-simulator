"""Make an approach-warning mask from GMT earth_gebco_02m_p, not sailing depths.
Pass the directory containing the JP2 tiles used by scripts/globe.py.
"""
from pathlib import Path
from base64 import b64encode
import sys, json, runpy
import numpy as np
import rasterio

ROOT=Path(__file__).resolve().parents[1]
source=Path(sys.argv[1])
geo=runpy.run_path(str(ROOT/'scripts/north-land.py'))
bounds=[b for region in geo['AREAS'].values() for b in region]
data=np.zeros((180*30,360*30),dtype=np.uint8)
for x in range(-180,180,60):
    for y in range(-90,90,60):
        boxes=[(max(x,w),max(y,s),min(x+60,e),min(y+60,n)) for w,s,e,n in bounds
               if x<e and x+60>w and y<n and y+60>s]
        if not boxes:
            continue
        with rasterio.open(source/geo['tile'](x,y)) as ds:
            z=ds.read(1)
            assert z.shape==(1800,1800)
        shoal=(z<0)&(z>=-20)
        for w,s,e,n in boxes:
            i,j=30*(w+180),30*(90-n)
            u,v=30*(w-x),30*(y+60-n)
            rows,cols=30*(n-s),30*(e-w)
            data[j:j+rows,i:i+cols]=shoal[v:v+rows,u:u+cols]

# Store sorted offsets of transitions between 0 and 1 as unsigned LEB128.
runs=np.flatnonzero(np.diff(data.ravel(),prepend=0,append=0))
packed=bytearray()
for delta in np.diff(runs,prepend=0):
    while delta>=128:
        packed.append((delta&127)+128)
        delta>>=7
    packed.append(delta)
dst=ROOT/'src/north-shoals.json'
dst.write_text(json.dumps({'data':b64encode(packed).decode('ascii')},separators=(',',':'))+'\n',encoding='ascii')
print(int(data.sum()),'estimated shoal cells;',len(runs)//2,'runs;',dst.stat().st_size,'bytes')

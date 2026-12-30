"""Compile Natural Earth 1:10m land into two compact selectable planispheres."""
from pathlib import Path
from struct import unpack_from, iter_unpack
from sys import argv
from zipfile import ZipFile
from json import dumps
from shapely.geometry import Polygon, box

with ZipFile(argv[1]) as f:
    raw=f.read('ne_10m_land.shp')
    print(f.read('ne_10m_land.VERSION.txt').decode())
omit=[box(123.3,25.64,124.7,26.1), box(131.77,37.18,131.98,37.31)]
asia=box(119,19,158,52)
out={'world':[], 'jp':[]}
def encode(part, dest, eps):
    if part.is_empty or part.area<eps**2*.65:return
    if part.geom_type!='Polygon':
        for p in getattr(part,'geoms',()):encode(p,dest,eps)
        return
    coords=part.simplify(eps,preserve_topology=False)
    if coords.geom_type!='Polygon':
        for p in getattr(coords,'geoms',()):encode(p,dest,eps)
        return
    a=b=0
    path=[]
    for x,y in coords.exterior.coords:
        i,j=round(x*1000),round(y*1000)
        if i!=a or j!=b:path.extend((i-a,j-b))
        a,b=i,j
    if len(path)>=8:out[dest].append(path[:-2])
i=100
while i<len(raw):
    end=i+8+2*unpack_from('>i',raw,i+4)[0]
    parts,count=unpack_from('<ii',raw,i+44)
    starts=list(unpack_from('<'+'i'*parts,raw,i+52))+[count]
    base=i+52+4*parts
    for a,b in zip(starts,starts[1:]):
        p=Polygon(list(iter_unpack('<dd',raw[base+16*a:base+16*b])))
        if p.exterior.is_ccw:continue
        if not p.is_valid:p=p.buffer(0)
        if any(p.intersects(m) and p.area<1 for m in omit):continue
        encode(p,'world',.17)
        if p.intersects(asia):encode(p.intersection(asia),'jp',.012)
    i=end
for k,v in out.items():print(k,len(v),len(dumps(v)))
Path('data/atlas-land.json').write_text(dumps(out,separators=(',',':')))

"""Extract coastline scenery from public terrain and transport datasets.
Inputs from PLATEAU VIEW 2020, GSI vector tiles and the game's existing coast.
Python with shapely, numpy and mapbox-vector-tile; use --fetch to populate cache.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import math,sys,json,gzip
root=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1])
cache.mkdir(parents=True,exist_ok=True)
plateau='https://assets.cms.plateau.reearth.io/assets/23/49f8fb-bd89-4524-ae0d-62a33876f506/14201_yokosuka-shi_city_2020_citygml_7_op_tran_mvt_lod1'
gsi='https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1'
def read(job):
    url,z,x,y=job
    suf='mvt' if url==plateau else 'pbf'
    path=cache/f'{z}-{x}-{y}.{suf}'
    if path.exists():return
    try:
        with urlopen(f'{url}/{z}/{x}/{y}.{suf}',timeout=9) as r:d=r.read()
        if d:path.write_bytes(d)
    except OSError:pass
def tile(x,z,level):
    n=2**level
    return int((x/91000+319.75)/360*n),int((1-math.asinh(math.tan(math.radians(35.25-z/111000)))/math.pi)*n/2)
def requests(base,z):
    x0,y0=tile(-12590,-8730,z)
    x1,y1=tile(-8570,-3880,z)
    return [(base,z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
if '--fetch' in sys.argv:
    jobs=requests(plateau,14)+requests(plateau,15)+requests(gsi,15)
    with ThreadPoolExecutor(3) as ex:list(ex.map(read,jobs))
    print(len(jobs),len(list(cache.iterdir())))

if '--compile' not in sys.argv:sys.exit()
import mapbox_vector_tile as mvt
import shapely as g
import numpy as np
tiles={
 'oppama':(-12950,-9170,-8140,-7140),
 'funako':(-12950,-7140,-8350,-5350),
 'yoshikura':(-12950,-5350,-8600,-3770)}
# The terrain triangles are the same ones sampled by src/city.js.
terrain=json.loads((root/'data/terrain.json').read_bytes())
P=np.array(terrain['positions']).reshape((-1,3))
faces=np.array(terrain['indices']).reshape((-1,3))
sub=faces[(P[faces[:,0],0]<-7400)&(P[faces[:,0],0]>-13700)&(P[faces[:,0],2]<-3300)&(P[faces[:,0],2]>-9850)]
tri=P[sub][:,:,[0,2,1]]
tri[:,:,2]=tri[:,:,2]*1.48+2.1
norm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
use=np.abs(norm[:,2])>.1
tri=tri[use]
norm=norm[use]
shapes=g.polygons(tri[:,:,:2])
index=g.STRtree(shapes)
land=g.union_all(shapes)
g.prepare(land)
def at(x,z):
    ids=index.query(g.Point(x,z),predicate='intersects')
    if not len(ids):return -1
    return height(ids[0],x,z)
def height(i,x,z):
    X,Z,H=tri[i,0];a,b,c=norm[i]
    return round(float(H-(a*(x-X)+b*(z-Z))/c),2)
def xy(x,y,z):
    lon=x*360/(2**z)-180
    lat=math.degrees(math.atan(math.sinh(math.pi*(1-y/(2**(z-1))))))
    return (round((lon-139.75)*91000,2),round((35.25-lat)*111000,2))
roads=[]
centres=[]
rails=[]
stations=[]
for path in sorted(cache.glob('15-*')):
    z,x,y=map(int,path.stem.split('-'))
    raw=path.read_bytes()
    if raw[:1]==b'\x1f':raw=gzip.decompress(raw)
    layers=mvt.decode(raw,default_options={'y_coord_down':True})
    for key,layer in layers.items():
        if key not in ('Road','RailCL','RdCL'):continue
        extent=layer['extent']
        def convert(u,v):return xy(x+u/extent,y+v/extent,z)
        tile=g.box(*convert(0,extent),*convert(extent,0))
        for feat in layer['features']:
            geom,props=feat['geometry'],feat['properties']
            if key=='Road' and geom['type']=='Polygon':
                p=g.Polygon([convert(*k) for k in geom['coordinates'][0]])
                if p.area>=38 and p.is_valid and p.length<3500:roads.append(p)
            if geom['type']!='LineString':continue
            l=g.LineString([convert(*k) for k in geom['coordinates']]).intersection(tile)
            if l.length<5 or l.geom_type!='LineString':continue
            if key=='RailCL' and props.get('vt_railstate')!='トンネル':
                if props.get('vt_sngldbl')=='駅部分':stations.append(l)
                else:rails.append(l)
            elif key=='RdCL' and props.get('vt_width',0)>=620 and props.get('vt_lvorder',0)==0:centres.append(l)
footprints=[]
for source in ('coastal-buildings','kanagawa-plateau'):
    for h,x,z,*r in json.loads((root/'data'/(source+'.json')).read_bytes())['roofs']:
        if -13000<x<-7900 and -9300<z<-3500:
            b=g.Polygon(np.reshape(r,(-1,2))*.5+[x,z])
            if b.is_valid:footprints.append(b)
built=g.STRtree(footprints)
coast=json.loads((root/'data'/'coast.json').read_bytes())
shores=[]
for ring in coast['polygons']:
    for a,b in zip(ring,[*ring[1:],ring[0]]):
        x,z=a;X,Z=b
        if -13000<x<-7950 and -9180<z<-3760:
            L=math.hypot(X-x,Z-z)
            if L<8:continue
            nx,nz=(z-Z)/L,(X-x)/L
            mx,mz=(x+X)*.5,(z+Z)*.5
            # Retain the land side without changing the shoreline.
            if at(mx+nx*1.5,mz+nz*1.5)<0:nx,nz=-nx,-nz
            if at(mx+nx*1.5,mz+nz*1.5)<0:continue
            shores.append((x,z,X,Z,round(nx,5),round(nz,5),round(L,2)))
print('base',len(roads),len(rails),len(stations),len(shores),flush=True)
for k in stations:
    p=k.interpolate(.5,normalized=True)
    print('platform:',round(p.x),round(p.y),round(k.length),round(at(p.x,p.y),1))
def pieces(poly):
    # Re-use shared vertices once packed by Blender. Clip to current dry
    # terrain faces to keep both ends of a street on the same hillside.
    v=[]
    for part in g.get_parts(poly):
        if part.area<3:continue
        ids=index.query(part,predicate='intersects')
        for i,p in zip(ids,g.intersection(shapes[ids],part)):
            for q in g.get_parts(p):
                if q.area<.8 or q.geom_type!='Polygon':continue
                if q.interiors:
                    geos=g.get_parts(g.constrained_delaunay_triangles(q))
                else:geos=[q]
                for u in geos:
                    pts=[(round(x,2),height(i,x,z),round(z,2)) for x,z in list(u.exterior.coords)[:-1]]
                    if len(pts)>2:v.append(pts if not u.exterior.is_ccw else pts[::-1])
    return v
def sample_lines(lines,extent):
    out=[]
    for line in lines:
        p=line.intersection(extent)
        if p.is_empty:continue
        for l in g.get_parts(p):
            if l.geom_type!='LineString' or l.length<3:continue
            pts=g.segmentize(l.simplify(.45),12)
            out.append([[x,at(x,z),z] for x,z in pts.coords])
    return out
def shape(polys,extent):
    data=[p for p in polys if p.intersects(extent)]
    return g.unary_union(data,grid_size=.15).intersection(extent).simplify(.74)
for name,bounds in tiles.items():
    extent=g.box(*bounds)
    rd=shape(roads,extent)
    aprons=[]
    coastEdges=[]
    trees=[]
    for x,z,X,Z,nx,nz,L in shores:
        mid=g.Point((x+X)*.5,(z+Z)*.5)
        if not extent.contains(mid):continue
        h=at(mid.x+nx*14,mid.y+nz*14)
        if h<0:continue
        if L>30 and h<4:
            coastEdges.append([x,z,X,Z,nx,nz,L,h])
            width=min(38,L*.26)
            aprons.append(g.Polygon([(x,z),(X,Z),(X+nx*width,Z+nz*width),(x+nx*width,z+nz*width)]))
        elif h>=4:
            for j in range(2,int(L),8):
                d=8+(j*7)%15
                a=x+(X-x)*j/L+nx*d;b=z+(Z-z)*j/L+nz*d
                t=at(a,b)
                if t<2.2 or rd.intersects(g.Point(a,b)):continue
                if not len(built.query(g.Point(a,b),predicate='dwithin',distance=5)):trees.append([round(a,2),t,round(b,2)])
    ap=shape(aprons,extent)
    tr=sample_lines(rails,extent)
    sta=sample_lines(stations,extent)
    ln=sample_lines([l for l in centres if l.length>=36 and rd.contains(l.interpolate(.5,normalized=True))],extent)
    props=[]
    for x,z,X,Z,nx,nz,L,h in coastEdges:
        if L<91 or not name in ('oppama','funako'):continue
        for k in range(31,int(L)-17,47):
            d=18 if k%3 else 22
            a=x+(X-x)*k/L+nx*d;b=z+(Z-z)*k/L+nz*d
            pt=g.Point(a,b)
            if not 2.05<=at(a,b)<=3.05 or not land.contains(pt.buffer(7)) or not ap.contains(pt) or rd.intersects(pt.buffer(4)):continue
            if not len(built.query(pt,predicate='dwithin',distance=9)):props.append([round(a,2),at(a,b),round(b,2),round(math.atan2(Z-z,X-x),5)])
    stage={'Roads':pieces(rd),'Aprons':pieces(ap),'rail':tr,'station':sta,'stripe':ln,'shore':coastEdges,'trees':trees,'yard':props}
    print(name,{k:len(v) for k,v in stage.items()},flush=True)
    (cache/(name+'.json')).write_text(json.dumps(stage,separators=(',',':')))

"""Build a compact, id-matched derivative of the official PLATEAU 3D Tiles.
See PLATEAU-COAST.md. Input folder contains LOD1 b3dm used for the current
kanagawa-plateau rows and a copy of PLATEAU VIEW plateau-datasets catalog.
Python with DracoPy, numpy, shapely. Network access only with --fetch.
"""
import sys,json,struct,re,math
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
R=Path(__file__).resolve().parents[1]
P=Path(sys.argv[1]).resolve()
D=P/'lod2'
D.mkdir(exist_ok=True)
districts=['14101','14102','14103','14104','14107','14108','14201']
def fetch(arg):
    path,url=arg
    if path.exists() or '--fetch' not in sys.argv:return
    if not url.startswith('https://assets.cms.plateau.reearth.io/assets/'):raise ValueError(url)
    try:
        with urlopen(url,timeout=17) as resp:
            data=resp.read()
        path.write_bytes(data)
    except OSError as e:print(path.name,e,flush=True)
catalog=(P/'kanagawa-list.json').read_text(encoding='utf-8')
urls={}
for line in catalog.splitlines():
    if 'bldg_3dtiles' not in line or 'lod2_no_texture/' not in line:continue
    if 'yokohama-shi_city_2024' in line or 'yokosuka-shi_city_2020' in line:
        for code in districts:
            if code in line.split('/')[-2].split('_'):urls[code]=line.split('"')[3]
def acquire(requests):
    with ThreadPoolExecutor(3) as pool:list(pool.map(fetch,requests))
acquire([(D/(code+'.json'),url) for code,url in urls.items()])

sys.path[:0]=[str(P/'deps'),str(P.parent/'geo/lib')]
import numpy as np
data=json.loads((R/'data/kanagawa-plateau.json').read_bytes())
jobs=[]
for code,url in urls.items():
    rows=[r for r,c in zip(data['roofs'],data['wards']) if c==code]
    def scan(node,level=0):
        c=node.get('content')
        if c:
            lon,lat,E,N=c['boundingVolume']['region'][:4]
            pts=[(x,z,h) for h,x,z,*rest in rows if
              math.degrees(lon)*91000-15<=x+139.75*91000<=math.degrees(E)*91000+15 and
              math.degrees(lat)*111000-15<=35.25*111000-z<=math.degrees(N)*111000+15]
            if pts and (level<4 or code=='14201'):
                jobs.append((level,-max(z[2] for z in pts),D/(code+'-'+c['uri'].replace('/','-')),urljoin(url,c['uri'])))
        for ch in node.get('children',[]):scan(ch,level+1)
    scan(json.loads((D/(code+'.json')).read_bytes())['root'])
print('candidate files',len(jobs),flush=True)
selection=sorted(jobs)[:110]+[t for t in jobs if t[2].name.startswith('14201') and t[0]<=4]
selection=list(dict.fromkeys(selection))
acquire([t[2:] for t in selection])

import shapely as sh,DracoPy
def decode(path):
    d=path.read_bytes()
    a,b,c,e=struct.unpack_from('<4I',d,12)
    w=28+a+b
    props=json.loads(d[w:w+c])
    ids=props['gml_id']
    g=w+c+e
    k=g+20+struct.unpack_from('<I',d,g+12)[0]
    doc=json.loads(d[g+20:k])
    center=doc['extensions']['CESIUM_RTC']['center']
    for m in doc['meshes']:
        for prim in m['primitives']:
            ext=prim['extensions']['KHR_draco_mesh_compression']
            view=doc['bufferViews'][ext['bufferView']]
            o=k+8+view.get('byteOffset',0)
            mesh=DracoPy.decode(d[o:o+view['byteLength']])
            batches=mesh.get_attribute_by_unique_id(ext['attributes']['_BATCHID'])['data'].ravel()
            faces=mesh.faces
            X,Y,Z=(mesh.points.astype(float)[:,[0,2,1]]*[1,-1,1]+center).T
            R=np.hypot(X,Y)
            lat=np.arctan2(Z,R*.99330562)
            for _ in range(4):lat=np.arctan2(Z+.00669437999*6378137*np.sin(lat)/np.sqrt(1-.00669437999*np.sin(lat)**2),R)
            H=R/np.cos(lat)-6378137/np.sqrt(1-.00669437999*np.sin(lat)**2)
            xyz=np.column_stack([(np.degrees(np.arctan2(Y,X))-139.75)*91000,H,(35.25-np.degrees(lat))*111000])
            for i in np.unique(batches).astype(int):
                yield ids[i],xyz[faces[batches[faces[:,0]]==i]]
index={tuple(row[1:]):i for i,row in enumerate(data['roofs'])}
matches={}
for f in sorted(P.glob('14*.b3dm')):
    for gid,tri in decode(f):
        polys=sh.polygons(tri[:,:,[0,2]])
        xy=sh.union_all(polys[sh.area(polys)>.1])
        if xy.area<30:continue
        poly=max(sh.get_parts(sh.make_valid(sh.simplify(xy,.8))),key=lambda r:r.area,default=None)
        if poly is None or poly.geom_type!='Polygon':continue
        x,z=map(round,poly.centroid.coords[0])
        k=(x,z,*np.rint((np.array(poly.exterior.coords)[:-1]-[x,z])*2).astype(int).ravel().tolist())
        if k in index:matches[gid]=index[k]
print('LOD1 id recovered',len(matches),flush=True)
geometry={}
for f in sorted(t[2] for t in selection if t[2].exists()):
    for gid,tri in decode(f):
        if gid not in matches or len(tri)>1800:continue
        i=matches[gid]
        h,x,z,*coords=data['roofs'][i]
        lower=tri[:,:,1].min()
        xyz=np.rint((tri-[x,lower,z])*10).astype(int)
        H=xyz[:,:,1].max()
        if H<30 or abs(H*.1-h)>max(6,h*.46):continue
        # Reject mismatched releases, minor ancillary solids and outlying fragments.
        if np.max(abs(xyz[:,:,[0,2]]))>np.max(np.abs(coords))*5+40:continue
        pts,idx=np.unique(xyz.reshape((-1,3)),axis=0,return_inverse=True)
        flat=idx.reshape(-1,3)
        normal=np.cross(xyz[:,1]-xyz[:,0],xyz[:,2]-xyz[:,0])
        good=np.linalg.norm(normal,axis=1)>0
        # Keep genuine non-flat roofs, including stepped roof decks.
        upper=xyz[(normal[:,1]>0)&good,:,1]
        if len(upper)<2 or np.ptp(upper)<5:continue
        geometry[i]=[gid,pts.ravel().tolist(),flat[good].ravel().tolist()]
from collections import Counter
print('LOD2',len(geometry),Counter(data['wards'][i] for i in geometry))
if geometry:
    (R/'data/kanagawa-lod2.json').write_text(json.dumps(geometry,separators=(',',':'))+'\n')

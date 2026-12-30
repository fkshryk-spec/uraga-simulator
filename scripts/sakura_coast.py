"""Extract GSI building and road scenery for the ferry landings.
Run from repo root with Python 3, Shapely 2 and mapbox-vector-tile 2.
python scripts/sakura_coast.py <tile-cache> [--fetch]
Input tiles are cached, never redistributed. See SAKURA-PORTS.md.
"""
import json, math, sys, time
from pathlib import Path
from urllib.request import Request, urlopen
import mapbox_vector_tile as mvt
import shapely as geo

cache = Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
sources = json.loads(Path('data/ryukyu.json').read_bytes())
sites = [(130.56340,31.59696,52,56536), (130.59851,31.59217,318,56542)]
kx,kz = 111320*math.cos(math.radians(32)),110950
roofs,roads,trees = [],[],[]
for lon,lat,angle,tile in sites:
    def loc(x,y): return ((x-lon)*kx,(lat-y)*kz)
    def ll(x,y): return (round(lon+x/kx,7),round(lat-y/kz,7))
    def vec(u,v):
        return loc((x+u/4096)*360/65536-180,math.degrees(math.atan(math.sinh(math.pi*(1-(y+v/4096)/32768)))))
    def local(u,v):
        a=math.radians(angle)
        return (math.cos(a)*u-math.sin(a)*v,math.sin(a)*u+math.cos(a)*v)
    landing=geo.Polygon([local(u,v) for u,v in [(-56,-26),(-56,112),(56,112),(56,-26)]])
    land=geo.union_all([geo.Polygon([loc(*p) for p in ring]) for ring in sources['polygons']
                        if any(math.hypot(*loc(*p))<1150 for p in ring)])
    margin = land.difference(landing)
    geo.prepare(margin)
    raw,streets=[],{}
    for x in range(tile-1,tile+2):
        for y in range(26699,26702):
            f=cache/f'sakura-{x}-{y}.pbf'
            if '--fetch' in sys.argv and not f.exists():
                endpoint=f'https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/16/{x}/{y}.pbf'
                req=Request(endpoint,headers={'User-Agent':'UragaSimulator/0.3 (+https://github.com/uraga-sim-dev/uraga-simulator) scenery'})
                with urlopen(req,timeout=25) as stream:f.write_bytes(stream.read())
                time.sleep(.6)
            layers=mvt.decode(f.read_bytes(),default_options={'y_coord_down':True,'transformer':vec})
            for feature in layers.get('BldA',{}).get('features',[]):
                for part in geo.get_parts(geo.geometry.shape(feature['geometry'])):
                    if part.geom_type=='Polygon' and part.area>12:
                        raw.append(part if part.is_valid else part.buffer(0))
            for feature in layers.get('RdCL',{}).get('features',[]):
                prop=feature['properties']
                if prop.get('vt_code')!=2701 or prop.get('vt_lvorder',0)!=0:continue
                width=round(max(3.2,min(18,(prop.get('vt_width') or 600)*.0082)),1)
                for part in geo.get_parts(geo.geometry.shape(feature['geometry'])):
                    if part.geom_type=='LineString':streets.setdefault(width,[]).append(part)
    count=len(roofs)
    for part in geo.get_parts(geo.union_all(raw)):
        if part.area<41:continue
        rect=part.minimum_rotated_rectangle
        x,z=rect.centroid.coords[0]
        if math.hypot(x,z)>600 or not margin.contains(rect):continue
        corners=list(rect.exterior.coords)
        a,b=max(zip(corners,corners[1:]),key=lambda pair:math.dist(*pair))
        fac=min(.98,max(.6,math.sqrt(part.area/rect.area)))
        w=math.dist(a,b)
        d=rect.area/w
        if d<3:continue
        h=3.2*(1+int(abs(x*7+z*6))%max(1,min(7 if tile==56536 else 3,1+int(part.area/125))))
        if w>40:h=8+min(13,d*.25)
        direction=math.degrees(math.atan2(b[0]-a[0],a[1]-b[1]))%180
        roofs.append([*ll(x,z),round(w*fac,1),round(d*fac,1),round(h,1),round(direction,1)])
    pieces=[]
    roadbed=[]
    for width,parts in streets.items():
        pad=margin.buffer(-width/2).intersection(geo.Point(0,0).buffer(410))
        merged=geo.line_merge(geo.union_all(parts)).intersection(pad)
        for line in geo.get_parts(merged):
            if line.geom_type!='LineString' or line.length<9:continue
            pts=list(line.simplify(1.3).coords)
            roadbed.append(line.buffer(width/2+.8))
            pieces.append([width,*[round(v,1) for pt in pts for v in pt]])
    roads.append(sorted(pieces))
    # Estimated trees on verges only. Keep clear of building envelopes,
    # pavement, water, and the entire Blender terminal precinct.
    occupied=geo.union_all(roadbed+[part.minimum_rotated_rectangle.buffer(2) for part in raw])
    keep=margin.buffer(-4).difference(occupied)
    geo.prepare(keep)
    grove=[]
    for width,*coords in sorted(pieces,reverse=True):
        if width<4:continue
        for j in range(0,len(coords)-3,2):
            u,v,a,b=coords[j:j+4]
            dx,dz=a-u,b-v
            length=math.hypot(dx,dz)
            if length<10:continue
            n=math.ceil(length/24)
            for sign in (-1,1):
                t=sign*(width/2+2.4)/length
                for i in range(n):
                    px=round(u+(i+.5)*dx/n+t*dz,1)
                    pz=round(v+(i+.5)*dz/n-t*dx,1)
                    if math.hypot(px,pz)<165 or not geo.contains_xy(keep,px,pz):continue
                    if not any(math.hypot(px-xx,pz-zz)<11 for xx,zz in grove):grove.append([px,pz])
    trees.append(grove)
    print(tile,len(grove),'estimated roadside trees')
    print(tile,len(roofs)-count,'building footprints,',len(pieces),'roads')
Path('data/sakura-coast.json').write_text(json.dumps({'buildings':sorted(roofs),'roads':roads,'trees':trees},separators=(',',':'))+'\n',encoding='utf-8')

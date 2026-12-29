"""Optional offline survey input for Blender. Public GSI experimental vector tiles."""
from pathlib import Path
import urllib.request as web, time, sys, math, json
from concurrent.futures import ThreadPoolExecutor

tiles={'kagoshima':(56537,26703),'naze':(56341,27374),'kametoku':(56256,27508),
       'wadomari':(56190,27578),'yoron':(56142,27652),'motobu':(56047,27733),'naha':(56009,27820)}
cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
def get(p):
    x,y=p
    tile=cache/f'{x}-{y}.pbf'
    if tile.exists():return
    url=f'https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/16/{x}/{y}.pbf'
    try:
        req=web.Request(url,headers={'User-Agent':'UragaSimulator/0.3 (+https://github.com/uraga-sim-dev/uraga-simulator) scenery'})
        with web.urlopen(req,timeout=12) as stream:
            data=stream.read()
        if data:tile.write_bytes(data)
        time.sleep(.35)
    except Exception as e:print(x,y,e,flush=True)
def points(x,y):
    for r in range(3):
        for i in range(-r,r+1):
            for j in range(-r,r+1):
                if max(abs(i),abs(j))==r:yield x+i,y+j
if '--fetch' in sys.argv:
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs=[list(points(x,y)) for x,y in tiles.values()]
        for chunk in zip(*jobs):
            list(pool.map(get,chunk))
    print('tiles',len(list(cache.glob('*.pbf'))))

if '--extract' not in sys.argv:sys.exit()
# GSI data has a buffer around each tile. Merge clipped duplicate footprints
# before computing the long side and orientation for the renderer.
import mapbox_vector_tile as mvt, shapely as geo
root=Path(__file__).resolve().parents[1]
ports=json.loads(Path(sys.argv[sys.argv.index('--extract')+1]).read_text(encoding='utf-8-sig'))
land=geo.from_wkb(Path(sys.argv[sys.argv.index('--extract')+2]).read_bytes())
geo.prepare(land)
osm=json.loads(Path(sys.argv[sys.argv.index('--extract')+3]).read_bytes())
tanks=[t for t in osm['elements'] if t['tags'].get('man_made')=='storage_tank']
del osm
kx,kz=111320*math.cos(math.radians(32)),110950
roofs=[]
model=[]
for port in ports:
    name=port['key']
    lon,lat=port['terminal']
    def loc(x,y):return ((x-lon)*kx,(y-lat)*kz)
    def ll(x,y):return (round(lon+x/kx,7),round(lat+y/kz,7))
    site={k:port[k] for k in ['key','terminal','a','b','sea']}
    samples={0:[],1:[]}
    for item in tanks:
        pts=[loc(p['lon'],p['lat']) for p in item['geometry']]
        if len(pts)>4 and math.hypot(*pts[0])<1850:
            samples[1].append(geo.Polygon(pts).buffer(0))
    for x,y in points(*tiles[name]):
        f=cache/f'{x}-{y}.pbf'
        if not f.exists():continue
        def coord(u,v):
            return loc((x+u/4096)*360/65536-180,math.degrees(math.atan(math.sinh(math.pi*(1-(y+v/4096)/32768)))))
        layers=mvt.decode(f.read_bytes(),default_options={'y_coord_down':True,'transformer':coord})
        for feat in layers.get('BldA',{}).get('features',[]):
            for g in geo.get_parts(geo.geometry.shape(feat['geometry'])):
                if g.geom_type=='Polygon' and g.area>2:samples[0].append(g if g.is_valid else g.buffer(0))
    items=[]
    for idx,footprints in samples.items():
        for g in geo.get_parts(geo.union_all(footprints)):
            if g.area<40:continue
            r=g.minimum_rotated_rectangle
            x,y=r.centroid.coords[0]
            distance=math.hypot(x,y)
            if distance>(1850 if idx else 1275) or not geo.contains_xy(land,*ll(x,y)):continue
            corners=list(r.exterior.coords)
            u,v=max(zip(corners,corners[1:]),key=lambda e:math.dist(*e))
            w=math.dist(u,v)
            d=r.area/w
            if d<4 or (idx and w/d>1.35):continue
            factor=max(.64,min(.985,math.sqrt(g.area/r.area)))
            if idx:factor=.985
            w*=factor
            d*=factor
            deg=math.degrees(math.atan2(v[1]-u[1],v[0]-u[0]))%180
            # Don't build over the water or across the access lane.
            if not all(geo.contains_xy(land,*ll(x+(px-x)*factor,y+(py-y)*factor)) for px,py in corners):continue
            items.append((round(distance,1),round(x,1),round(y,1),round(w,1),round(d,1),round(deg,1),idx))
    items.sort()
    print(name,len(items),items[:3],sum(t[-1] for t in items),'circular',flush=True)
    site['buildings']=[]
    skyline=[]
    for dist,x,y,w,d,a,tank in items:
        v=(int(x*4.31+y*2.65))%23
        tall=22 if name in ['naha','kagoshima'] else 12 if name=='naze' else 6
        if tank:
            h=round(min(26,8+w*.49),1)
        elif w>37:h=round(6+min(11,d*.205)+v%3,1)
        else:h=3.2*(1+v%max(1,min(1+int(w*d/125),tall//3)))
        if dist<(65 if name=='naze' else 48) and w*d>100 and not tank:
            site['buildings'].append([x,y,w,d,a,round(h,1),'candidate'])
        elif tank or (w*d>520 and dist<510 and len(site['buildings'])<16):
            site['buildings'].append([x,y,w,d,a,round(h,1),'tank' if tank else 'shed'])
        else:skyline.append((dist/(w*d)**.44,[*ll(x,y),w,d,round(h,1),round((90-a)%180,1)]))
    roofs.extend(row[1] for row in sorted(skyline)[:780])
    model.append(site)
(root/'data/ryukyu-roofs.json').write_text(json.dumps(roofs,separators=(',',':'))+'\n')
assets=root/'assets'/'ryukyu'
assets.mkdir(exist_ok=True)
(assets/'ports.json').write_text(json.dumps(model,separators=(',',':'))+'\n')
print(len(roofs),'skyline buildings')

"""Append coastal DEM coverage. Standalone Python 3 + Pillow, run from bridge31.

python scripts/import-coast-relief.py ../reaudit/terrain-cache --fetch
python scripts/import-coast-relief.py ../reaudit/terrain-cache --write

GSI DEM 10B tile format https://maps.gsi.go.jp/development/demtile.html
Mapzen Terrain Tiles https://registry.opendata.aws/terrain-tiles/
Credits https://github.com/tilezen/joerd/blob/master/docs/attribution.md
Global SRTM / GMTED2010 courtesy of the US Geological Survey, ETOPO1 NOAA.
Australia © Commonwealth of Australia (Geoscience Australia) 2017.
Syowa, Mikura and Tokyo Bay DSM https://registry.opendata.aws/copernicus-dem/
Samples use original centres (nearest GLO-90 cell for domestic gap pixels).
"""
from argparse import ArgumentParser
from collections import defaultdict, Counter
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError
import json, math, re, time
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
KEYS = 'ryukyu syowa tsushimaRun ikiTsushima sadoRun izuRun ogasawara iwoto minamitori'.split()
TAG = 'coast-dem-v1'
OKINOSHIMA = 'Copernicus_DSM_COG_10_N34_00_E130_00_DEM'
POLAR = ['Copernicus_DSM_COG_30_S%d_00_E039_00_DEM'%s for s in (69,70)]
JAPAN = {n:'Copernicus_DSM_COG_30_N%d_00_E139_00_DEM'%n for n in (33,35)}


def outside(grids):
    boxes = [(g['lon'][0], g['lon'][-1], g['lat'][-1], g['lat'][0]) for g in grids]
    return lambda pos: not any(a <= pos[0] <= b and c <= pos[1] <= d for a,b,c,d in boxes)


def mercator(lon, lat, z):
    scale = 256 << z
    return (lon + 180) / 360 * scale, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * scale


def windows(chart):
    # Same pixel origin for chart overlaps, sparse shore windows in remote seas.
    missing = outside(chart['elevation']['grids'])
    clusters = defaultdict(list)
    # Prioritize higher-resolution windows by unserved Japanese ports over
    # coarser shoreline patches. Existing grids retain absolute precedence.
    for p in chart.get('ports',[]):
        lon,lat=p['lon'],p['lat']
        if 124 < lon < 146 and 23 < lat < 46 and missing((lon,lat)):
            x,y=map(int,mercator(lon,lat,12))
            yield True,12,range(x-36,x+37),range(y-36,y+37)
    # Mikura: extend the original DEM over the recovered eastern shore.
    # Keep all source rows across this strip at ~8 m intervals.
    mikura = any(g.get('island')=='mikura' for g in chart['elevation']['grids']) and any(
        p[0]==139.627132 and p[1]==33.879965 and missing(p) for poly in chart['polygons'] for p in poly)
    if mikura:
        for a,b,c,d in [(139.627132,33.879965,139.6321,33.860153),
                        (139.600182,33.901054,139.605503,33.901054)]:
            x,y=map(int,mercator(a,b,14))
            u,v=map(int,mercator(c,d,14))
            yield True,14,range(x-5,u+6),range(y-5,v+6)
    for poly in chart['polygons']:
        for p in poly:
            if not missing(p):
                continue
            lon, lat = p
            if lat < -60:
                continue  # Only ETOPO seafloor available here. See syowa_dsm.
            if mikura and 139.575<lon<139.633 and 33.85<lat<33.902:
                continue  # sampled at Z14 above
            jp = 124 < lon < 146 and 23 < lat < 46
            z = 11 if jp and lat < 28 and lon > 139 else 9 if jp else 8
            if 130.04 < lon < 130.134 and 34.214 < lat < 34.267:
                continue  # GLO-30 also covers the small western OSM ring
            x,y = mercator(lon, lat, z)
            clusters[(jp,z,int(x//128),int(y//128))].append((x,y))
    for (jp,z,tx,ty),pts in sorted(clusters.items()):
        xs,ys = zip(*pts)
        a,b = int(min(xs))-6, int(max(xs))+6
        c,d = int(min(ys))-6, int(max(ys))+6
        step = 2 if (b-a)*(d-c)>3000 else 1
        yield jp,z,range(a-a%step,b+1,step),range(c-c%step,d+1,step)


def url(z,x,y,ext):
    origin = ('https://cyberjapandata.gsi.go.jp/xyz/dem' if ext=='txt' else
              'https://s3.amazonaws.com/elevation-tiles-prod/terrarium')
    return f'{origin}/{z}/{x}/{y}.{ext}'


def cachepath(z,x,y,ext):
    return cache / f'{z}-{x}-{y}.{ext}'


def download(key):
    dst = cachepath(*key)
    if dst.exists():
        return 'cached'
    for attempt in range(3):
        try:
            with urlopen(url(*key),timeout=15) as res:
                data=res.read()
            if key[-1]=='png':
                img=Image.open(BytesIO(data))
                assert img.size==(256,256)
                img.verify()
            else:
                assert len(data.splitlines())==256
            dst.write_bytes(data)
            return 'ok'
        except HTTPError as e:
            if e.code==404:
                return '404'
            err=e
        except Exception as e:
            err=e
        time.sleep(.6)
    print('Failed',key,str(err),flush=True)
    return 'failed'


@lru_cache(maxsize=8)
def tile(z,x,y,ext):
    path = cachepath(z,x,y,ext)
    if not path.exists():
        return None
    if ext=='txt':
        rows = [row.split(',') for row in path.read_text().splitlines()]
        assert len(rows)==256 and all(len(row)==256 for row in rows)
        return rows
    img=Image.open(path)
    assert img.size==(256,256) and img.mode in ('RGB','RGBA')
    return img


@lru_cache(maxsize=2)
def copernicus(n):
    img=Image.open(cache/(JAPAN[n]+'.tif'))
    assert img.mode=='F' and img.size==(1200,1200)
    assert img.tag_v2[33922][3:5]==(139.,float(n+1))
    assert img.tag_v2[33550][:2]==(1/1200,1/1200)
    return img


def value(jp,z,x,y):
    if jp:
        dem=tile(z,x//256,y//256,'txt')
        if dem and dem[y%256][x%256]!='e':
            return float(dem[y%256][x%256]), 'gsi'
        # At Takeshiba and Mikura, Mapzen contains spikes over the water.
        # Resample the DSM for GSI voids in these two one-degree tiles.
        lon=(x+.5)/(256<<z)*360-180
        lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+.5)/(256<<z)))))
        n=math.floor(lat)
        u,v=round((lon-139)*1200),round((n+1-lat)*1200)
        if n in JAPAN and 0<=u<1200 and 0<=v<1200:
            h=copernicus(n).getpixel((u,v))
            assert -100<h<4000
            return h,'glo90'
    # Shoreline pixels with no GSI measurement use the same pixel from
    # the global DEM, preserving actual signed values including bathymetry.
    dem=tile(z,x//256,y//256,'png')
    if dem:
        r,g,b,*a=dem.getpixel((x%256,y%256))
        if not a or a[0]==255:
            return r*256 + g + b/256 - 32768, 'mapzen'
    raise ValueError(f'missing source pixel {z} {x} {y}')


def coverage(chart, grids):
    missing=outside(grids)
    return sum(all(map(missing,p)) for p in chart['polygons'])


def syowa_dsm():
    # 3" latitude and 6" longitude near 69 S. Samples N and W edges included.
    # Join S69/S70 at 69 S and sample every second pixel, no nodata conversion.
    sources=[Image.open(cache/(name+'.tif')) for name in POLAR]
    for s,img in zip((69,70),sources):
        assert img.mode=='F' and img.size==(600,1200)
        assert img.tag_v2[33922][3:5]==(39.,1.-s)
        assert img.tag_v2[33550][:2]==(1/600,1/1200)
    xs,ys=range(140,600,2),range(1070,1350,2)
    h=[round(sources[y//1200].getpixel((x,y%1200))) for y in ys for x in xs]
    assert min(h)>-100 and 10<max(h)<2000
    return dict(lon=[round(39+x/600,7) for x in xs],lat=[round(-68-y/1200,7) for y in ys],
                h=h,source=TAG,counts={'glo90':len(h)},pixels=['E039',xs.start,ys.start,xs.step])


def okinoshima_dsm():
    # Preserve true 0 m where an OSM rock is not resolved by the DSM.
    with Image.open(cache/(OKINOSHIMA+'.tif')) as img:
        assert img.mode=='F' and img.size==(3600,3600)
        assert img.tag_v2[33922][3:5]==(130.,35.)
        xs,ys=range(144,483),range(2638,2831)
        h=[round(img.getpixel((i,j))) for j in ys for i in xs]
        assert 210<max(h)<270 and min(h)>-10
    return dict(lon=[round(130+x/3600,7) for x in xs],lat=[round(35-y/3600,7) for y in ys],
                h=h,source=TAG,pixels=['N34E130',xs.start,ys.start,1],counts={'glo30':len(h)})


def add(chart):
    additions=[okinoshima_dsm()] if 'ikiBldg' in chart else []
    rejected=[]
    for jp,z,xs,ys in windows(chart):
        samples=[value(jp,z,x,y) for y in ys for x in xs]
        h=[round(v) for v,_ in samples]
        if max(h)<=0:
            rejected.append([z,xs.start,ys.start,max(h)])
            continue
        scale=256<<z
        additions.append(dict(
            lon=[round((x+.5)/scale*360-180,7) for x in xs],
            lat=[round(math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+.5)/scale)))),7) for y in ys],
            h=h, source=TAG, pixels=[z,xs.start,ys.start,xs.step],
            counts=dict(Counter(s for _,s in samples))))
    if any(p[0][1]<-60 for p in chart['polygons']):
        additions.append(syowa_dsm())
    return additions,rejected


def load(key):
    path=ROOT/'data'/(key+'.json')
    original=path.read_bytes().decode('utf-8')
    start=re.search(r'"elevation"\s*:\s*\{\s*"grids"\s*:\s*\[',original).end()
    grids,end=json.JSONDecoder().raw_decode(original,start-1)
    old=[g for g in grids if g.get('source')!=TAG]
    assert grids[:len(old)]==old and len(old)>0
    cursor=start
    for i in range(len(old)):
        cursor=re.compile(r'[\s,]*').match(original,cursor).end()
        _,cursor=json.JSONDecoder().raw_decode(original,cursor)
    base=original[:cursor]+original[end-1:]
    chart=json.loads(base)
    assert chart['elevation']['grids']==old
    return path,base,chart,cursor


if __name__=='__main__':
    ap=ArgumentParser()
    ap.add_argument('cache',type=Path)
    mode=ap.add_mutually_exclusive_group()
    mode.add_argument('--fetch',action='store_true')
    mode.add_argument('--write',action='store_true')
    args=ap.parse_args()
    cache=args.cache
    requests=set()
    for key in KEYS:
        chart=load(key)[2]
        for jp,z,xs,ys in windows(chart):
            for x in {i//256 for i in xs}:
                for y in {j//256 for j in ys}:
                    requests.add((z,x,y,'png'))
                    if jp:
                        requests.add((z,x,y,'txt'))
    print(len(requests),'source tiles',flush=True)
    if args.fetch:
        cache.mkdir(exist_ok=True,parents=True)
        with ThreadPoolExecutor(max_workers=3) as executor:
            print(Counter(executor.map(download,sorted(requests))))
        name=OKINOSHIMA
        path=cache/(name+'.tif')
        if not path.exists():
            with urlopen('https://copernicus-dem-30m.s3.amazonaws.com/'+name+'/'+name+'.tif',timeout=25) as res:
                path.write_bytes(res.read())
        for name in [*POLAR,*JAPAN.values()]:
            path=cache/(name+'.tif')
            if not path.exists():
                with urlopen('https://copernicus-dem-90m.s3.amazonaws.com/'+name+'/'+name+'.tif',timeout=20) as res:
                    path.write_bytes(res.read())
        raise SystemExit(0)
    print('title, old hash, outside before, outside after, added grids, omitted sea patches, bytes, source samples')
    for key in KEYS:
        path,base,chart,cursor=load(key)
        additions,rejected=add(chart)
        old=chart['elevation']['grids']
        suffix=''.join(','+json.dumps(a,separators=(',',':')) for a in additions)
        print(key,sha256(base.encode()).hexdigest(),coverage(chart,old),coverage(chart,old+additions),
              len(additions),len(rejected),len(suffix),sum((Counter(a['counts']) for a in additions),Counter()),flush=True)
        if args.write:
            result=base[:cursor]+suffix+base[cursor:]
            check=json.loads(result)
            assert check['elevation']['grids'][len(old):]==additions
            check['elevation']['grids']=check['elevation']['grids'][:len(old)]
            assert check==chart
            path.write_bytes(result.encode('utf-8'))

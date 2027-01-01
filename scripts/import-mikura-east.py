"""Repair just the artificial eastern cut of Mikura. Python 3, Shapely 2, mapbox-vector-tile.
Run before import-coast-relief.py. Data: 国土地理院 最適化ベクトルタイルを加工
https://github.com/gsi-cyberjapan/optimal_bvmap (WA / vt_code 5100).
"""
import json, math
from pathlib import Path
from argparse import ArgumentParser
from urllib.request import urlopen
import mapbox_vector_tile as mvt
from shapely import box, Polygon, LineString, union_all, get_parts
from shapely.geometry import shape
from shapely.affinity import scale

ROOT = Path(__file__).resolve().parent.parent
EDGE=139.627132
A,B=[EDGE,33.879965],[EDGE,33.860153]
WATER=box(EDGE,B[1],139.65,A[1])
EXPERIMENT='https://cyberjapandata.gsi.go.jp/xyz/optimal_bvmap-v1/14'


def point(x,y):
    return (x/16384*360-180,math.degrees(math.atan(math.sinh(math.pi*(1-2*y/16384)))))


def cachefiles(cache,fetch):
    for x in (14546,14547):
        for y in (6551,6552):
            path=cache/f'14-{x}-{y}.pbf'
            if fetch and not path.exists():
                with urlopen(f'{EXPERIMENT}/{x}/{y}.pbf',timeout=12) as src:
                    path.write_bytes(src.read())
            yield x,y,path


def corrected_edge(cache,fetch):
    water=[]
    extents=[]
    for x,y,path in cachefiles(cache,fetch):
        layer=mvt.decode(path.read_bytes(),default_options={
            'y_coord_down':True,'transformer':lambda u,v:point(x+u/4096,y+v/4096)})['WA']
        assert layer['extent']==4096
        extents.append(box(*point(x,y+1),*point(x+1,y)))
        water.extend(shape(q['geometry']).buffer(0) for q in layer['features'] if q['properties']['vt_code']==5100)
    assert union_all(extents).covers(WATER)
    # Keep only the shore attached to the island. No disconnected islets
    # or added navigation objects. The remainder of the polygon is untouched.
    candidates=[p for p in get_parts(WATER.difference(union_all(water))) if p.intersection(LineString([A,B])).length>.019]
    assert len(candidates)==1
    target=candidates[0]
    assert 139.631<target.bounds[2]<139.633 and not target.interiors
    ring=list(target.exterior.coords)[:-1]
    cut=[i for i,(x,_) in enumerate(ring) if x==EDGE]
    assert len(cut)==2
    i=max(cut,key=lambda k:ring[k][1])
    step=-1 if ring[(i+1)%len(ring)][0]==EDGE else 1
    extra=[[round(a,7),round(b,7)] for j in range(len(ring)) for a,b in [ring[(i+step*j)%len(ring)]]]
    assert A[1]>extra[0][1]>extra[-1][1]>B[1]
    assert extra[0][0]==extra[-1][0]==EDGE
    return extra


def metres(geom):
    return scale(geom,111320*math.cos(math.radians(33.87)),110950,origin=(EDGE,33.87))


def text(p):
    return json.dumps(p,separators=(',',':'))


def repair(key,extra):
    path=ROOT/'data'/(key+'.json')
    original=path.read_bytes().decode('utf8')
    chart=json.loads(original)
    rings=chart['polygons']
    indices=[k for k,p in enumerate(rings) if A in p and B in p]
    assert len(indices)==1
    k=indices[0]
    r=rings[k]
    i,j=r.index(A),r.index(B)
    assert r[i+1:j] in [[],extra]
    old=Polygon(r[:i+1]+r[j:])
    corrected=r[:i+1]+extra+r[j:]
    new=Polygon(corrected)
    assert old.is_valid and new.is_valid and new.covers(old)
    delta=new.difference(old)
    assert delta.equals(Polygon(extra)) and delta.bounds[0]==EDGE
    assert not any(Polygon(p).intersects(delta) for idx,p in enumerate(rings) if idx!=k)
    gain=metres(delta).area
    clearance=metres(LineString(chart['route'])).distance(metres(delta))
    assert 510000<gain<530000 and clearance>900
    print(key,'polygon',k,'new shoreline vertices',len(extra),'added land m2',round(gain),'standard route distance m',round(clearance))
    old_chunk=text(r[i:j+1])[1:-1]
    new_chunk=text([A,*extra,B])[1:-1]
    assert original.count(old_chunk)==1
    result=original.replace(old_chunk,new_chunk)
    chart['polygons'][k]=corrected
    assert json.loads(result)==chart
    return path,result


if __name__=='__main__':
    parser=ArgumentParser()
    parser.add_argument('cache',type=Path)
    parser.add_argument('--fetch',action='store_true')
    parser.add_argument('--write',action='store_true')
    args=parser.parse_args()
    extra=corrected_edge(args.cache,args.fetch)
    changes=[repair(key,extra) for key in ('izuRun','ogasawara')]
    if args.write:
        for path,result in changes:
            path.write_bytes(result.encode('utf8'))

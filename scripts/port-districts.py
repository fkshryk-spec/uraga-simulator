"""Bake the Aomori, Hakodate and Honiara districts from a fixed OpenFreeMap edition.

Run from the project root with Python 3.11+, numpy, shapely >=2.1,
mapbox_vector_tile >=2.0. Supply z14 tiles named X-Y.pbf in --tiles
(from https://tiles.openfreemap.org/planet/20261227_080001_pt/14/X/Y.pbf).
Input is the unmodified 0912 chart directory, output a separate directory.
Geodata © OpenStreetMap contributors (ODbL 1.0), OpenFreeMap / © OpenMapTiles.
render_height combines level counts and recorded heights. It is not a survey.
"""
from pathlib import Path
import argparse
from collections import Counter
import json
import math
from runpy import run_path

import mapbox_vector_tile as mvt
import numpy as np
import shapely as sh

box = run_path(str(Path(__file__).with_name('pack-waterfront.py')))['box']
TILES = {'aomori': (14593,14600,6150,6154),
         'hakodate': (14592,14597,6091,6096),
         'honiara': (15469,15475,8621,8625)}
EDITION = '20261227_080001_pt'
# Main facade of the triangular ASPAM. Base corners on tile 14597,6153
# (1063,107),(1072,82),(1257,142),(1249,167). MLIT public height, 76m.
ASPAM = [140.741087,40.829932,88,12,76,108]


def features(folder,key):
    left,right,top,bottom=TILES[key]
    for x in range(left,right+1):
        for y in range(top,bottom+1):
            buf=(folder/f'{x}-{y}.pbf').read_bytes()
            if not buf:
                continue
            data=mvt.decode(buf,default_options={'y_coord_down':True})
            for layer in ('building','transportation','landuse','landcover'):
                if layer not in data:
                    continue
                for f in data[layer]['features']:
                    yield x,y,layer,data[layer]['extent'],f


def section(layer,tags):
    kind=tags.get('class')
    if layer=='transportation':
        if tags.get('brunnel')=='tunnel':
            return
        if kind in ('motorway','trunk','primary','secondary','tertiary'):
            return 'main'
        if kind in ('minor','service'):
            return 'street'
    elif layer=='landcover':
        if kind=='wood':
            return 'wood'
        if kind=='farmland':
            return 'field'
    elif layer=='landuse':
        if kind in ('commercial','retail','residential'):
            return 'town'
        if kind=='industrial':
            return 'zone'


def build(chart,key,records):
    west,south,east,north=chart['bounds']
    origin=np.array([(west+east)*.5,(north+south)*.5])
    scale=np.array([round(111320*math.cos(math.radians(origin[1]))),110900])
    port=chart['ports'][0]
    centre=(np.array([port['lon'],port['lat']])-origin)*scale
    bounds=sh.box(*((np.array([west,south])-origin)*scale),
                  *((np.array([east,north])-origin)*scale))
    land=sh.union_all([sh.make_valid(sh.Polygon((np.asarray(ring)-origin)*scale))
                       for ring in chart['polygons']]).intersection(bounds)
    sh.prepare(land)
    base=chart['buildings']
    blocked=[box(row,origin,scale) for row in base]
    for family in ('tanks','silos','cranes'):
        for p in chart.get('equipment',{}).get(family,[]):
            xy=(np.array([p['lon'],p['lat']])-origin)*scale
            blocked.append(sh.Point(xy).buffer(p.get('diameter',16)/2+1))
    if key=='aomori':
        blocked.append(box(ASPAM,origin,scale).buffer(.5))
    prior=sh.STRtree(blocked)
    layers={name:[] for name in ['street','main','town','zone','wood','field']}
    polygons=[]
    heights=[]
    def to_local(x,y,e,coords):
        u,v=np.asarray(coords).T
        lon=(x+u/e)*360/16384-180
        lat=np.degrees(np.arctan(np.sinh(np.pi*(1-2*(y+v/e)/16384))))
        return (np.column_stack((lon,lat))-origin)*scale
    for x,y,layer,e,f in records:
        g,t=f['geometry'],f['properties']
        parts=g['coordinates'] if g['type'].startswith('Multi') else [g['coordinates']]
        if layer=='building':
            h=t.get('render_height',5)
            if t.get('render_min_height',0)>0 or t.get('hide_3d') or not 3<=h<=150:
                continue
            for piece in parts:
                if len(piece)!=1 or len(piece[0])<4:
                    continue
                # Reject clipped features on the outer edge of the tile buffer.
                # The neighbouring tile owns the complete plan when available.
                pts=np.asarray(piece[0])
                if pts.min()<=-64 or pts.max()>=e+64:
                    continue
                polygons.append(sh.Polygon(to_local(x,y,e,pts)))
                heights.append(h)
            continue
        cat=section(layer,t)
        if not cat:
            continue
        tile=sh.box(*to_local(x,y,e,[(0,e),(e,0)]).ravel())
        line=cat in ('main','street')
        for p in parts:
            if not p:
                continue
            if line and g['type'].endswith('LineString') and len(p)>1:
                shape=sh.LineString(to_local(x,y,e,p))
            elif not line and g['type'].endswith('Polygon') and len(p[0])>3:
                shape=sh.make_valid(sh.Polygon(to_local(x,y,e,p[0]),
                    [to_local(x,y,e,hole) for hole in p[1:] if len(hole)>3]))
            else:
                continue
            if cat=='street' and t['class']=='service' and shape.distance(sh.Point(centre))>2350:
                continue
            layers[cat].append(shape.intersection(tile))
    roads={}
    for key2,items in layers.items():
        line=key2 in ('main','street')
        # Join through tile boundaries, clip at the actual simulator coastline.
        shape=sh.union_all(items,grid_size=.1).intersection(land)
        if line:
            shape=sh.line_merge(shape)
        result=[]
        for part in sh.get_parts(shape):
            if line and part.geom_type=='LineString':
                if part.length<(14 if key2=='main' else 35):
                    continue
                parts=[part.simplify(2.6)]
            elif not line and part.geom_type=='Polygon':
                if part.area<1800:
                    continue
                poly=sh.orient_polygons(part.simplify(5.5))
                parts=[poly.exterior,*poly.interiors]
            else:
                continue
            for path in parts:
                result.append(np.round(np.array(path.coords)/scale+origin,5).tolist())
        roads[key2]=result
    if key=='aomori':
        roads['aspam']=ASPAM
    roads['edition']=EDITION
    chart['districts']=roads
    shapes=np.asarray(polygons)
    valid=(sh.area(shapes)>=45)&sh.is_valid(shapes)
    indices=np.flatnonzero(valid)
    shapes=shapes[indices]
    rect=sh.oriented_envelope(shapes)
    fill=sh.area(shapes)/sh.area(rect)
    centres=sh.centroid(rect)
    xy=sh.get_coordinates(centres)
    valid=(fill>=.53)&sh.contains(land,shapes)&sh.contains(shapes,centres)
    # Preserve skyline, coastline and the dense inner district first. Smaller
    # envelopes in the hinterland represent a block at a coarser spacing.
    candidates=[]
    for i in np.flatnonzero(valid):
        h=heights[indices[i]]
        a,b=xy[i]-centre
        d2=math.hypot(a,b)
        area=shapes[i].area
        if d2>6400 and h<15 and area<1200:
            continue
        step={'aomori':(49,90,150),'hakodate':(57,105,175),'honiara':(63,116,193)}[key]
        sample=0 if h!=5 or area>=1400 else step[0 if d2<2350 else 1 if d2<4500 else 2]
        cell=(sample,math.floor(a/sample),math.floor(b/sample))if sample else None
        candidates.append((h==5,-area,i,cell))
    cells=set()
    proposals=[]
    for _,_,i,cell in sorted(candidates):
        if cell and cell in cells:
            continue
        corners=np.asarray(rect[i].exterior.coords)[:4]
        lengths=np.linalg.norm(np.diff(corners,axis=0)[:2],axis=1)
        ax=np.diff(corners,axis=0)[lengths.argmax()]
        bearing=round(math.degrees(math.atan2(*ax))%180,1)%180
        w,d=sorted(np.rint(lengths*.94*math.sqrt(fill[i])).astype(int).tolist(),reverse=True)
        if d<4 or w>450 or w>9*d:
            continue
        lon,lat=np.round(xy[i]/scale+origin,6).tolist()
        h=heights[indices[i]]
        # The default 5m in the tiles does not identify a known height.
        fallback=h==5
        if fallback:
            h=14 if w*d>2500 else 10 if w*d>600 else 7
        row=[lon,lat,w,d,h,bearing]
        frame=box(row,origin,scale)
        if not land.contains(frame) or prior.query(frame,predicate='intersects').size:
            continue
        if cell:
            cells.add(cell)
        proposals.append((row,frame,fallback))
    tree=sh.STRtree([p[1] for p in proposals])
    selected=set()
    added=[]
    fallbacks=0
    for idx,(row,frame,fallback) in enumerate(proposals):
        if any(j in selected for j in tree.query(frame,predicate='intersects')):
            continue
        selected.add(idx)
        added.append(row)
        fallbacks+=fallback
    before=len(base)
    base.extend(added)
    return dict(port=key,before=before,after=len(base),fallback=fallbacks,
                renderHeight=len(added)-fallbacks,high=sum(r[4]>=15 for r in added),
                heights=Counter(r[4] for r in added),
                paths={k:len(roads[k])for k in layers},
                vertices={k:sum(len(r)for r in roads[k]) for k in layers})


def render(key,raw,records):
    chart=json.loads(raw)
    assert 'districts' not in chart
    original=len(chart['buildings'])
    stats=build(chart,key,records)
    text=raw.decode('utf8')
    start=text.index('[',text.index('"buildings":'))
    _,end=json.JSONDecoder().raw_decode(text,start)
    pack=lambda obj:json.dumps(obj,separators=(',',':'),allow_nan=False)
    text=text[:end-1]+','+pack(chart['buildings'][original:])[1:-1]+text[end-1:]
    text=text.rstrip()[:-1]+',"districts":'+pack(chart['districts'])+'}'
    if raw.endswith(b'\n'):
        text+='\n'
    out=text.encode()
    assert json.loads(out)==chart
    stats['bytesAdded']=len(out)-len(raw)
    return out,stats


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for field in ('tiles','original','output'):
        p.add_argument('--'+field,type=Path,required=True)
    args=p.parse_args()
    if args.output.resolve()==args.original.resolve():
        p.error('Keep the 0912 chart directory intact.')
    args.output.mkdir(exist_ok=True,parents=True)
    for key in TILES:
        out,stats=render(key,(args.original/(key+'.json')).read_bytes(),features(args.tiles,key))
        (args.output/(key+'.json')).write_bytes(out)
        print(json.dumps(stats),flush=True)

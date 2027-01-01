"""Append oriented waterfront envelopes from archived OSM Overpass JSON.

Python 3.11+, numpy, shapely 2.1+. Run on an existing chart:
  python scripts/pack-waterfront.py data/<port>.json ways.json [more.json] --write
Use a snapshot from the same map edition. A dry run prints all counts. See
WATERFRONT-SOURCES.md for input scope and the ODbL terms of output data.
"""
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path
import re

import numpy as np
import shapely as sh

EXCLUDE = {'no', 'ruins', 'construction', 'demolished', 'roof', 'proposed',
           'greenhouse', 'shed', 'garage', 'garages', 'carport', 'bridge',
           'storage_tank', 'tank', 'silo', 'gasometer', 'container'}


def measured(tags):
    value = tags.get('height', '').strip().lower()
    parsed = re.fullmatch(r'(\d+(?:\.\d+)?)\s*(m|ft|feet)?', value)
    if parsed:
        return round(float(parsed[1]) * (.3048 if parsed[2] in ('ft','feet') else 1)), 'height'
    levels = tags.get('building:levels', '').strip()
    if re.fullmatch(r'\d+(?:\.\d+)?', levels):
        return round(float(levels)*3.2), 'levels'
    return None, 'estimate'


def box(row, origin, scale):
    lon, lat, w, d, _, bearing = row
    rad = math.radians(bearing)
    s, c = math.sin(rad), math.cos(rad)
    axes = np.array([[s*w, c*w], [c*d, -s*d]])
    offsets = np.array([[1,-1], [1,1], [-1,1], [-1,-1]]) @ axes / 2
    return sh.Polygon((np.array([lon,lat])-origin)*scale + offsets)


def extend(path, files, write=False, trace=None):
    raw = path.read_bytes()
    chart = json.loads(raw)
    if 'openstreetmap.org/copyright' not in chart['credits']['license']:
        raise ValueError(f'{path}: chart attribution required')
    old = chart['buildings']
    west, south, east, north = chart['bounds']
    origin = np.array([(west+east)*.5, (north+south)*.5])
    scale = np.array([round(111320*math.cos(math.radians(origin[1]))),110900])
    land = sh.union_all([sh.make_valid(sh.Polygon((np.asarray(ring)-origin)*scale))
                         for ring in chart['polygons']])
    sh.prepare(land)
    blocked = [box(r,origin,scale) for r in old]
    reserved = set()
    for items in chart.get('equipment', {}).values():
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item,dict):
                continue
            if 'osmWay' in item:
                reserved.add(item['osmWay'])
            if 'lon' in item and 'lat' in item:
                xy = (np.array([item['lon'],item['lat']])-origin)*scale
                blocked.append(sh.Point(xy).buffer(max(4,item.get('diameter',0)/2)))
    ways = {}
    sources = []
    for file in files:
        payload = file.read_bytes()
        response = json.loads(payload)
        timestamp = response['osm3s']['timestamp_osm_base']
        if response.get('remark'):
            raise ValueError(f'{file}: partial Overpass response')
        sources.append([timestamp,hashlib.sha256(payload).hexdigest()])
        for obj in response['elements']:
            if obj['type']!='way' or obj['id'] in reserved:
                continue
            t = obj.get('tags',{})
            if not t.get('building') or t['building'] in EXCLUDE:
                continue
            if t.get('man_made') in EXCLUDE or 'demolished:building' in t or t.get('location')=='underground':
                continue
            geometry = obj.get('geometry',[])
            if len(geometry)<4 or not all(geometry) or geometry[0]!=geometry[-1]:
                continue
            if not (west<geometry[0]['lon']<east and south<geometry[0]['lat']<north):
                continue
            ways[obj['id']] = (geometry,t)
    shapes, identifiers = [], []
    for key, (geom, tags) in ways.items():
        pts = np.array([(p['lon'],p['lat']) for p in geom])
        shape = sh.Polygon((pts-origin)*scale)
        if shape.area>=42 and shape.is_valid:
            shapes.append(shape)
            identifiers.append(key)
    # The frame and the footprint must both fit on the simulator's actual
    # land. Do not use a municipal centre or a nearby road to seed buildings.
    candidates = []
    for key, poly, rect in zip(identifiers,shapes,sh.oriented_envelope(shapes)):
        fill = poly.area/rect.area
        if fill<.50:
            continue
        corners = np.asarray(rect.exterior.coords)[:4]
        axes = np.diff(corners,axis=0)[:2]
        length = np.linalg.norm(axes,axis=1)
        direction = axes[length.argmax()]
        bearing = round(math.degrees(math.atan2(*direction))%180,1)%180
        w,d = sorted(np.rint(length*.94*math.sqrt(fill)).astype(int).tolist(),reverse=True)
        if d<4 or w>600:
            continue
        lon,lat = np.round(corners.mean(axis=0)/scale+origin,6).tolist()
        h,source = measured(ways[key][1])
        if h is None:
            # Preserve the legacy chart's height scale for untagged footprints.
            h = 14 if w*d>2500 else 10 if w*d>600 else 7
        if not 3<=h<=330:
            continue
        row = [lon,lat,w,d,h,bearing]
        frame = box(row,origin,scale)
        if not (land.contains(frame) and land.contains(poly) and poly.contains(frame.centroid)):
            continue
        candidates.append((source=='estimate',-w*d,key,source,row,frame))
    candidates.sort()
    frames = [c[-1] for c in candidates]
    prior, tree = sh.STRtree(blocked), sh.STRtree(frames)
    taken, rows = set(), []
    counts = dict(height=0,levels=0,estimate=0)
    for i,(_,_,key,source,row,frame) in enumerate(candidates):
        if prior.query(frame,predicate='intersects').size:
            continue
        if any(j in taken for j in tree.query(frame,predicate='intersects')):
            continue
        if trace:
            trace.writerow([path.stem,len(old)+len(rows),key,source,*row])
        counts[source]+=1
        taken.add(i)
        rows.append(row)
    # Preserve byte-for-byte order and precision of legacy data, including
    # shoreline, routes, lights, gear, water depths and historical overrides.
    text = raw.decode('utf8')
    begin = text.index('[',text.index('"buildings":'))
    before, end = json.JSONDecoder().raw_decode(text,begin)
    assert before == old
    suffix = json.dumps(rows,separators=(',',':'),allow_nan=False)[1:-1]
    new = (text[:end-1]+(',' if rows and old else '')+suffix+text[end-1:]).encode()
    expected = dict(chart,buildings=old+rows)
    assert json.loads(new)==expected
    if rows and write:
        path.write_bytes(new)
    return dict(port=path.stem,before=len(old),after=len(old)+len(rows),
                ways=len(ways),contained=len(frames),added=len(rows),
                tallBefore=sum(r[4]>=15 for r in old),
                tallAdded=sum(r[4]>=15 for r in rows),**counts,
                bytesAdded=len(new)-len(raw),sources=sources)


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('chart',type=Path)
    p.add_argument('ways',nargs='+',type=Path)
    p.add_argument('--write',action='store_true')
    p.add_argument('--trace',type=Path,help='Optional map from appended rows to OSM ways')
    args=p.parse_args()
    if args.trace:
        with args.trace.open('x',encoding='utf8',newline='') as stream:
            writer=csv.writer(stream)
            writer.writerow(['port','rowIndex','way','source','lon','lat','width','depth','height','bearing'])
            result=extend(args.chart,args.ways,args.write,writer)
    else:
        result=extend(args.chart,args.ways,args.write)
    print(json.dumps(result,indent=2))

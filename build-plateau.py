"""Rebuild the coastal PLATEAU index with pmtiles and Shapely 2.
Reads only byte ranges of the pinned 2023 archive. If the provider changes
the archive, review metadata, attribution and tests before updating it.
"""
from pathlib import Path
import json, math, struct, base64
from urllib.request import Request, urlopen
import shapely as sh
from pmtiles.tile import deserialize_directory,tileid_to_zxy
from pmtiles.reader import Reader,MemorySource
path=Path(__file__).resolve().parent
url='https://shi-works.com/pmtiles/plateau/PLATEAU_2023_LOD0.pmtiles'
def fetch(a,b):
    if not 0<b-a<=320000: raise ValueError('Index span too large')
    with urlopen(Request(url,headers={'Range':f'bytes={a}-{b-1}'}),timeout=20) as r:
        if r.status!=206 or r.headers.get('ETag')!='"61cbecbb64e86630bec37492fcd007aa-47"':
            raise ValueError('Version or range mismatch')
        data=r.read(b-a+1)
        if len(data)!=b-a:raise ValueError('Index length mismatch')
        return data
b=fetch(0,16384)
h=Reader(MemorySource(b)).header()
root=deserialize_directory(b[h['root_offset']:h['root_offset']+h['root_length']])
a=h['leaf_directory_offset']
payload=fetch(a,a+h['leaf_directory_length'])
rows=[]
for e in root:
    for entry in deserialize_directory(payload[e.offset:e.offset+e.length]):
        for i in range(entry.run_length):
            z,x,y=tileid_to_zxy(entry.tile_id+i)
            assert z==16
            n=2**z
            lon=360*(x+.5)/n-180
            lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*(y+.5)/n))))
            rows.append((lon,lat,x,y,h['tile_data_offset']+entry.offset,entry.length))
def load(k):
    return json.loads((path/'data'/(k+'.json')).read_bytes())
def occupied(parts):
    return set((math.floor(r[1]/2600),math.floor(r[2]/2600)) for part in parts for r in load(part)['roofs'])
skip={'west-coast':occupied(['kanmon-city','kure-city','west-buildings','west-plateau','etajima-buildings']),'bay':occupied(['buildings','coastal-buildings','chiba-buildings','uraga-osm'])}
items={}
for key in ['west-coast','bay','tsugaru','irago','miyako']:
    obj=load(key)
    w,s,e,n=obj['bounds']
    # Use land polygon edges only; avoid the export bounding box.
    lines=[]
    for ring in obj['polygons']:
        points=[(lon,lat) for lon,lat in ring if w+.0001<lon<e-.0001 and s+.0001<lat<n-.0001]
        if len(points)>=2:lines.append(sh.LineString(points))
    idx=sh.STRtree(lines)
    possible=0;absent=0;before=len(items)
    for lon,lat,x,y,offset,size in rows:
        if not(w-.003<=lon<=e+.003 and s-.003<=lat<=n+.003):continue
        if size>170000:continue
        if not len(idx.query(sh.Point(lon,lat),predicate='dwithin',distance=.0085)):continue
        possible+=1
        p=(math.floor((lon-139.75)*91000/2600),math.floor((35.25-lat)*111000/2600))
        if p in skip.get(key,set()):continue
        absent+=1
        items[(x,y)]=(offset,size)
    print(key,possible,absent,len(items)-before)
# 2+2+4+3 bytes sorted in z14 tile order, sparse enough to index once.
records=sorted(items.items(),key=lambda t:(t[0][1]//4,t[0][0]//4,t[1][0]))
raw=b''.join(struct.pack('<HHI',x,y,o)+s.to_bytes(3,'little') for (x,y),(o,s) in records)
file=path/'src'/'port-plateau.js'
src=file.read_text(encoding='utf-8')
start,end="export const ranges='","';"
before,sep,tail=src.partition(start)
if not sep or end not in tail:raise ValueError('Index marker missing')
new=before+start+base64.b64encode(raw).decode('ascii')+end+tail.split(end,1)[1]
if src!=new:file.write_text(new,encoding='utf-8')
print('Coastal range cells:',len(records))

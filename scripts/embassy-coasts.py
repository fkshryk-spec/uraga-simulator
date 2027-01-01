"""Create geographic scenery packs. Arguments: CODH coast-polygon.zip, GSHHG 2.3.7 shapefile zip.
Run in the repository root with Python, shapely 2 and pyshp. Output in data/embassy-coasts.
CODH shoreline CC BY 4.0 https://doi.org/10.20676/00000453
GSHHG shoreline LGPL v3 or later https://www.soest.hawaii.edu/pwessel/gshhg/
No soundings. Hand-drawn adjustments are scenario estimates, not survey data.
Pass --overseas after the archives to refresh only the fourteen overseas packs.
"""
import json,sys,math,shapefile,zipfile
import shapely as S
from pathlib import Path

here=Path('data/embassy-coasts')
here.mkdir(exist_ok=True)
ports=json.loads(Path('data/embassy-stops.json').read_text(encoding='utf8'))
# Masks use lon,lat. Preserve separate late Edo and modern comparison shorelines.
bounds={}
for key,(_,lat,lon,*_) in ports.items():
    if lon>138 and lat>35: continue
    r=.145 if key in ['sanfrancisco','mare','hongkong','cape'] else .089
    bounds[key]=(lon-r,lat-r,lon+r,lat+r)
overseas='--overseas' in sys.argv[3:]
if not overseas:bounds['bay']=(139.49,35.05,139.98,35.73)
sources={k:[] for k in bounds}
if not overseas:sources['edo']=[]

# GSHHG level 1 treats some tidal rivers as solid land. These local estimates
# preserve open water to the pack boundary. Coordinates are lon,lat (degrees).
def reach(half_width,*xy):
    return S.LineString(xy).buffer(half_width,quad_segs=5)

def period_water(key,land):
    if key=='mare':
        # Napa River / Mare Island Strait. The northern arm and the western
        # tidal channel loosely represent the wetlands behind the shipyard.
        water=reach(.0021,(-122.278,38.054),(-122.275,38.055),(-122.257,38.066),
                    (-122.263,38.081),(-122.269,38.095),(-122.268,38.107),
                    (-122.27,38.119),(-122.276,38.131),(-122.28,38.143),
                    (-122.288,38.157),(-122.285,38.167),(-122.29,38.185),
                    (-122.276,38.203),(-122.278,38.216),(-122.292,38.25))
        back=reach(.0011,(-122.27,38.119),(-122.279,38.118),(-122.289,38.107),
                   (-122.293,38.105),(-122.302,38.096))
        return land.difference(water.union(back))
    if key=='washington':
        # Potomac, confluence and Anacostia (Eastern Branch) at the Navy Yard.
        main=reach(.0062,(-77.031,38.75),(-77.032,38.797),(-77.03,38.819),
                   (-77.027,38.843),(-77.021,38.858),(-77.032,38.865),
                   (-77.046,38.878),(-77.055,38.896),(-77.084,38.909),(-77.094,38.918))
        branch=reach(.00225,(-77.021,38.858),(-77.014,38.857),(-77.006,38.864),
                     (-77,38.868),(-76.994,38.87),(-76.982,38.875),
                     (-76.971,38.885),(-76.965,38.894),(-76.955,38.916),
                     (-76.943,38.926),(-76.94,38.942),(-76.93,38.968))
        return land.difference(main.union(branch))
    if key=='philadelphia':
        # Delaware waterfront opposite Camden and Schuylkill confluence.
        river=reach(.0052,(-75.25,39.858),(-75.219,39.874),(-75.193,39.878),
                    (-75.166,39.881),(-75.141,39.885),(-75.128,39.896),
                    (-75.13,39.917),(-75.135,39.945),(-75.134,39.958),
                    (-75.127,39.966),(-75.105,39.974),(-75.078,39.98),(-75.036,39.998))
        west=reach(.0018,(-75.193,39.878),(-75.193,39.89),(-75.203,39.906),
                   (-75.204,39.919),(-75.188,39.942),(-75.182,39.959),
                   (-75.19,39.972),(-75.203,39.984),(-75.241,40.019))
        return land.difference(river.union(west))
    if key=='honolulu':
        # Hawaii DOT, History of Harbors. Sand Island began as patches of
        # coral. Remove the large dredge-fill footprint and retain two islets.
        sand=next(g for g in S.get_parts(land) if g.contains(S.Point(-157.88,21.31)))
        patches=S.union_all([reach(.0009,(-157.879,21.307),(-157.876,21.308)),
                             reach(.0007,(-157.884,21.31),(-157.883,21.312))])
        # Keep part of the Esplanade front under water during the 1857–70 fill.
        basin=S.Polygon([(-157.872,21.298),(-157.868,21.298),(-157.863,21.304),
                         (-157.865,21.307),(-157.87,21.311),(-157.873,21.305)])
        return land.difference(sand).difference(basin).union(patches)
    if key=='newyork':
        # Omit 20th-century Battery Park City fill and the south extension of
        # Governors Island. Edges are schematic; no wharf lines were digitised.
        west=S.Polygon([(-74.024,40.704),(-74.017,40.704),(-74.0149,40.711),
                        (-74.0136,40.717),(-74.0149,40.721),(-74.024,40.721)])
        south=S.Polygon([(-74.031,40.679),(-74.009,40.679),(-74.009,40.687),
                         (-74.013,40.688),(-74.02,40.689),(-74.023,40.694),(-74.031,40.695)])
        return land.difference(west).difference(south)
    if key=='hongkong':
        # Retreat the modern Central / Sheung Wan waterfront towards the
        # earlier Praya. Avoid removing the pre-1860 Bonham Strand area.
        old=S.Polygon([(114.134,22.292),(114.135,22.2877),(114.144,22.287),
                       (114.152,22.285),(114.159,22.282),(114.164,22.2815),
                       (114.169,22.285),(114.161,22.291)])
        return land.difference(old)
    if key=='batavia':
        # The old harbour canal visible in the Woodbury & Page photograph.
        return land.difference(reach(.00047,(106.807,-6.111),(106.808,-6.117),
                                     (106.807,-6.121),(106.8082,-6.126)))
    return land
def extract(reader,boxes):
    for part in reader.iterShapes():
        if not hasattr(part,'bbox'):continue
        w,s,e,n=part.bbox
        for k,(x,y,X,Y) in boxes.items():
            if w>X or s>Y or e<x or n<y: continue
            pts=part.points
            if len(pts)<3: continue
            if len(part.parts)>1:
                shape=S.geometry.shape(part.__geo_interface__)
            else: shape=S.Polygon(pts)
            poly=S.clip_by_rect(shape,x,y,X,Y)
            if not poly.is_empty:sources[k].append(poly.buffer(0))
if not overseas:
    with shapefile.Reader(sys.argv[1]) as sf:extract(sf,{'edo':bounds['bay']})
with zipfile.ZipFile(sys.argv[2]) as z:
    from io import BytesIO
    with shapefile.Reader(shp=BytesIO(z.read('GSHHS_shp/f/GSHHS_f_L1.shp'))) as sf:extract(sf,bounds)
for k,pp in sources.items():
    geom=period_water(k,S.union_all(pp))
    geom=geom.simplify(.000070)
    shapes=[list(g.exterior.coords) for g in S.get_parts(geom) if g.geom_type=='Polygon' and g.area>0.00000012]
    shapes=[[[round(a,6),round(b,6)] for a,b in ring] for ring in shapes]
    if k in ports:
        _,lat,lon,*_=ports[k]
        anchor=S.Point(lon,lat)
        if not shapes or any(S.Polygon(ring).covers(anchor) for ring in shapes):
            raise ValueError(f'{k}: no land or ship anchor inside the exported shoreline')
    (here/(k+'.json')).write_text(json.dumps(shapes,separators=(',',':'))+'\n')

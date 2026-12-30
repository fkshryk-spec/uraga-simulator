"""Build regional high-latitude voyage coastlines. See NORTH-LAND.md."""
from pathlib import Path
from struct import unpack_from, pack
from zipfile import ZipFile
import gzip, argparse, json
import numpy as np
import shapely as s
import rasterio

AREAS = {
    'is':[(-27,54,13,68)],
    'fk':[(-73,-58,-50,-32)],
    'cu':[(-99,7,-62,32)],
    'ne':[(22,58,180,83),(-180,58,-158,75)],
    'nw':[(-180,61,-50,82),(-173,51,-154,61)],
    'af':[(-33,-39,57,43),(57,-23,107,11),(-12,43,6,54)],'jp':[(128,30,141,37),(139,41,146,46)],'cn':[(107,19,126,42)],'sa':[(-94,-63,-33,13)],'me':[(31,10,63,32)],'ak':[(-171,48,-121,63)],'uk':[(-13,48,6,62)],'no':[(-17,53,34,73)]}
OUT=Path(__file__).resolve().parents[1]/'assets'/'north'
SCALE=65535
def coastlines(z):
    # ESRI polygons. GSHHS L1 parts have only exterior rings.
    data=z.read('GSHHS_shp/f/GSHHS_f_L1.shp')
    off=100
    areas={k:[] for k in AREAS}
    while off<len(data):
        n=unpack_from('>i',data,off+4)[0]*2
        off+=8
        left,bottom,right,top,npart,npoint=unpack_from('<4d2i',data,off+4)
        poly=None
        for name,bounds in AREAS.items():
            for x,y,X,Y in bounds:
                if right<x or left>X or top<y or bottom>Y: continue
                if poly is None:
                    assert npart==1
                    coords=np.frombuffer(data,dtype='<f8',offset=off+44+4*npart,count=npoint*2).reshape((-1,2))
                    poly=s.Polygon(coords)
                clipped=s.clip_by_rect(poly,x,y,X,Y)
                for p in s.get_parts(clipped):
                    if p.geom_type=='Polygon' and p.area>0.0000004:
                        areas[name].append(p)
        off+=n
    return areas

def tile(lon, lat):
    return f'{"N" if lat>=0 else "S"}{abs(lat):02}{"E" if lon>=0 else "W"}{abs(lon):03}.earth_gebco_02m_p.jp2'

# Avoid discarding small channel and port features. All coordinates retain
# geographic degrees. Simplification tolerances are angular, not metre accuracies.
def precision(region,x,y):
    if region=='af':return .00019 if -15<=x<-4 and -21<y<-4 or 16<x<22 and y<-32 or 28<=x<34 and y>=28 or 40<=x<45 and 10<=y<14 else .00065
    if region=='jp':return .000052
    if region=='cn':return .00027
    if region=='sa':return .00029 if y>=-5 or x>-61 else .00056
    if region=='me':return .00039
    if region=='uk':return .00012
    if region=='no':return .00026 if x<17 and y<65 or 16<=x<=26 and 58<=y<=62 else .00068
    if region=='ak':return .00024 if (x>-142 or y>=57 or y<56) else .00062
    if region=='is':return .00022 if -26<=x<=-12 and 62<=y<=67 or -8<=x<=-6 and 61<=y<=62 or 9<=x<=10 and y==57 else .002
    if region=='fk':return .00014 if -62<=x<=-57 and -53<=y<=-51 or x in (-69,-68) and y==-55 else .0012
    if region=='cu':return .000075 if x in (-91,-90,-83,-81) and y in (22,23,25,26,28,29) else .00039
    windows=[
       (31,68,35,70),(39,64,41,66),(71,71,73,73),(79,67,88,74),(101,71,106,74),(125,70,131,73),
       (168,68,171,70),(-174,64,-172,65),(-180,63,-177,67),(176,62,179,65),
       (-97,67,-88,73),(-108,68,-103,70),(-134,68,-131,70),(-81,71,-77,73)]
    if any(a<=x<=c and b<=y<=d for a,b,c,d in windows):return .00023
    return .0014

# Distinct geographic extracts. Do not snap or merge OSM vertices into
# the lower-resolution LGPL coastline. The original ODbL source is published
# separately in data/cuba.json and can be rebuilt or replaced independently.
def caribbean(areas):
    data=json.loads((OUT.parents[1]/'data'/'cuba.json').read_text(encoding='utf8'))
    osm=[s.Polygon(row).buffer(0) for row in data['polygons'] if len(row)>=3]
    for bounds in [(-82.42,23.02,-82.22,23.20),(-80.215,25.62,-80.01,25.91),
                   (-80.2,26.02,-80.01,26.16),(-82.87,22.93,-82.62,23.17)]:
        box=s.box(*bounds)
        land=[]
        for p in areas['cu']:
            if not box.intersects(p): land.append(p)
            else: land.extend(s.get_parts(p.difference(box)))
        for p in osm:
            if box.intersects(p): land.extend(s.get_parts(s.clip_by_rect(p,*bounds)))
        areas['cu']=land

def mississippi(areas,z):
    # The WDBII river-lake layer does not include this river. L02 supplies
    # the centreline. The width and transitions at either end are inferred.
    from io import BytesIO
    import shapefile
    reader=shapefile.Reader(shp=BytesIO(z.read('WDBII_shp/f/WDBII_river_f_L02.shp')))
    strands=[s.LineString(p.points) for p in reader.iterShapes(bbox=[-90.1,28.8,-89.1,30.1])]
    course=max(s.get_parts(s.line_merge(s.MultiLineString(strands))),key=lambda p:p.length)
    xy=list(course.coords)
    if xy[0][1]>xy[-1][1]:xy.reverse()
    xy=xy[:next(i for i,p in enumerate(xy) if p[1]>29.93)]
    thalweg=s.LineString([(-89.46,28.87),*xy,(-89.962,29.927),(-89.98,29.928),(-89.985,29.929)])
    water=thalweg.buffer(.00355)
    source=json.loads((OUT.parents[1]/'data'/'neworleans.json').read_text(encoding='utf8'))
    bounds=(-90.165,29.918,-89.985,30.02)
    box=s.box(*bounds)
    replacement=box.union(water)
    land=[]
    for p in areas['cu']:
        if not replacement.intersects(p):land.append(p)
        else:land.extend(s.get_parts(p.difference(replacement)))
    for row in source['polygons']:
        p=s.Polygon(row).buffer(0)
        if box.intersects(p):land.extend(s.get_parts(s.clip_by_rect(p,*bounds)))
    areas['cu']=land


# Regional views need adjoining coast beyond the navigable land tiles,
# especially near the date line. A separate overview layer is display only.
EXTENT={'jp':(123,25,147,47),'af':(-50,-62,129,69),'cn':(97,8,139,51),'sa':(-120,-79,-18,31),'me':(18,-4,83,45),'uk':(-31,40,18,70),'no':(-32,43,50,82),'ak':(-180,39,-102,79),'ne':(-180,33,180,90),'nw':(-180,33,180,90),'is':(-65,45,49,80),
        'cu':(-122,-5,-39,53),'fk':(-120,-67,-15,-10)}
def overview(name,coarse):
    mask=s.box(*EXTENT[name])
    for bounds in AREAS[name]:
        mask=mask.difference(s.box(*bounds))
    parts=[]
    for x in range(-180,180,30):
        region=s.clip_by_rect(mask,x,-90,x+30,90)
        if region.is_empty:continue
        for p in coarse.geometries[coarse.query(region)]:
            if not p.intersects(region):continue
            for piece in s.get_parts(p.intersection(region)):
                if piece.is_empty or piece.area<.004 or piece.geom_type!='Polygon':continue
                # Subdivide straight chords for the azimuthal projection.
                ring=piece.exterior.segmentize(2)
                pts=np.rint(s.get_coordinates(ring)[:-1]*100).astype('<i2')
                parts.append(pack('<H',len(pts))+pts.tobytes())
    return pack('<H',len(parts))+b''.join(parts)

def passages(z):
    # Approximate channel infill where GSHHG land closes a river. WDBII
    # river lakes supply the Amazon, widths of manual connectors are illustrative.
    import shapefile
    from io import BytesIO
    data=json.loads(Path(__file__).with_name('coastal-channels.json').read_text())
    channels={reg:[s.LineString(points).buffer(width) for width,points in rows] for reg,rows in data.items()}
    for r in shapefile.Reader(shp=BytesIO(z.read('WDBII_shp/f/WDBII_river_f_L01.shp'))).iterShapes():
        if r.bbox[0]<-70 and -53<r.bbox[2]<-52 and -5<r.bbox[1]<-4:
            channels['sa'].append(s.Polygon(r.points).buffer(.004))
    for r in shapefile.Reader(shp=BytesIO(z.read('GSHHS_shp/f/GSHHS_f_L2.shp'))).iterShapes():
        if 132.8<r.bbox[0]<133.2 and 35.39<r.bbox[1]<35.4:
            channels['jp'].append(s.Polygon(r.points).buffer(0))
    return {k:s.union_all(v) for k,v in channels.items()}

def pack_region(name,polygons,grid,coarse,water=None):
    if name=='jp':
        boxes={'miura':(14,(139.586,35.121,139.701,35.193)),'otaru':('01',(140.894,43.129,141.117,43.272)),'urakawa':('01',(142.65,42.06,142.92,42.23)),'kushiro':('01',(144.20,42.906,144.525,43.125)),'abashiri':('01',(144.2,43.971,144.335,44.086)),'rausu':('01',(145.13,43.945,145.273,44.098)),'sasebo':(42,(129.49,32.90,129.84,33.22)),'shibushi':(46,(130.95,31.34,131.19,31.53)),'oki':(32,(132.89,35.93,133.46,36.42)),'beppu':(44,(131.41,33.18,131.79,33.38)),'osaka':(27,(135.37,34.585,135.452,34.669)),'kobe':(28,(135.15,34.623,135.314,34.724))}
        for key,(_,bounds) in boxes.items():
            mask=s.box(*bounds)
            polygons=[chunk for p in polygons for chunk in s.get_parts(p.buffer(0).difference(mask) if p.intersects(mask) else p)]
            polygons.extend(s.get_parts(s.from_wkb(Path(args.jp_extracts,key+'.wkb').read_bytes())))
    arrays=np.asarray(polygons,dtype=object)
    tree=s.STRtree(arrays)
    stream=bytearray(overview(name,coarse))
    count=0
    for a,b,c,d in AREAS[name]:
        for x in range(a,c):
            for y in range(b,d):
                indices=tree.query(s.box(x,y,x+1,y+1))
                if not len(indices): continue
                clip=s.clip_by_rect(arrays[indices],x,y,x+1,y+1)
                parts=s.get_parts(s.simplify(s.get_parts(clip),precision(name,x,y),preserve_topology=False))
                if water is not None and water.intersects(s.box(x,y,x+1,y+1)):
                    parts=s.get_parts(s.difference(s.buffer(parts,0),water))
                pieces=[]
                for p in parts:
                    if p.is_empty or p.area<0.0000003 or p.geom_type!='Polygon':continue
                    coords=s.get_coordinates(p.exterior)[:-1]
                    points=np.rint((coords-[x,y])*SCALE).astype('<u2')
                    if len(points)<3:continue
                    assert len(points)<65536
                    # Unsigned wrapping first differences, planar x then y.
                    points[1:]=np.diff(points,axis=0)
                    pieces.append(pack('<H',len(points))+points.T.tobytes())
                if pieces:
                    lat=(89-y)*30
                    lon=(180+x)*30
                    # GEBCO altitudes only, sqrt codec with 4 counts over the first metre
                    # near sea level, coarser towards mountaintops.
                    heights=grid[lat:lat+30,lon:lon+30].clip(0,4064)
                    h=np.rint(4*np.sqrt(heights)).astype('u1')
                    stream+=pack('<hhH',x,y,len(pieces))+h.tobytes()+b''.join(pieces)
                    count+=1
    data=gzip.compress(stream,compresslevel=9,mtime=0)
    (OUT/(name+'.gz')).write_bytes(data)
    print(name,count,len(stream),len(data),flush=True)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('archive',type=Path)
    parser.add_argument('grid',type=Path)
    global args
    parser.add_argument('--jp-extracts',required=True)
    args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    with ZipFile(args.archive) as z:
        for name in ('LICENSE.TXT','COPYING.LESSERv3'):
            (OUT/name).write_bytes(z.read(name))
        areas=coastlines(z)
        rivers=passages(z)
        # WDBII river lakes omit a little of each mouth; connect the two ends.
        import shapefile
        from io import BytesIO
        r=shapefile.Reader(shp=BytesIO(z.read("WDBII_shp/f/WDBII_river_f_L01.shp")))
        c=shapefile.Reader(shp=BytesIO(z.read('GSHHS_shp/i/GSHHS_i_L1.shp')))
        coarse=[s.Polygon(p.points).buffer(0).simplify(.035)
                for p in c.iterShapes() if p.bbox[3]>-67 and len(p.points)>3 and (p.bbox[2]-p.bbox[0])*(p.bbox[3]-p.bbox[1])>.01]
        coarse=s.STRtree(coarse)
        n=areas['ne']
        i=max(range(len(n)),key=lambda i:n[i].area)
        mainland=n.pop(i)
        for river in r.iterShapes():
            if river.bbox[0] not in (83.965,99.3975): continue
            link=([(83.92,69.76),(83.975,69.73),(84.07,69.73)] if river.bbox[0]<90 else
                  [(105,72.77),(105.08,72.777),(105.29,72.8)])
            channel=s.Polygon(river.points).buffer(0).union(s.LineString(link).buffer(0.018))
            mainland=mainland.difference(channel)
        n.extend(s.get_parts(mainland))
    caribbean(areas)
    with ZipFile(args.archive) as z:mississippi(areas,z)
    for name,polygons in areas.items():
        print(name,len(polygons),sum(map(s.get_num_coordinates,polygons)),flush=True)
    grid=np.zeros((5400,10800),dtype=np.int16)
    for y in (-90,-30,30):
        for x in range(-180,180,60):
            i,j=(x+180)*30,(30-y)*30
            with rasterio.open(args.grid/tile(x,y)) as src:
                grid[j:j+1800,i:i+1800]=src.read(1)
    for name,polygons in areas.items():
        pack_region(name,polygons,grid,coarse,rivers.get(name))
if __name__=='__main__': main()

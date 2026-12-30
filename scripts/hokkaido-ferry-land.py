"""Append missing northern Honshu land to a JP pack. See HOKKAIDO-FERRIES.md."""
from pathlib import Path
from struct import pack, unpack_from
from zipfile import ZipFile
from argparse import ArgumentParser
import runpy
import gzip
import numpy as np
import shapely as s
import rasterio


# Separate cutouts rather than merging administrative edges into the
# source shoreline. Keep all prior cells outside these eight windows.
windows = [
    ('02',(140.67,40.816,140.81,40.928)), ('02',(141.449,40.508,141.603,40.595)),
    ('04',(140.965,38.212,141.114,38.313)), ('05',(139.98,39.705,140.12,39.845)),
    ('15',(139.028,37.906,139.113,37.993)), ('08',(140.531,36.256,140.635,36.362)),
    ('18',(136.011,35.62,136.104,35.748)), ('23',(136.795,35.002,136.878,35.097))
]


# Administrative boundaries include the lower sections of the Shinano
# and old Omono. Allow the inlet outlines estimated from GSI standard tiles.
harbours = {'05': [[140.040236,39.762136],[140.04487,39.763587],[140.046587,39.763521],[140.046802,39.764742],[140.045257,39.770646],[140.048132,39.771438],[140.049763,39.762862],[140.050836,39.761245],[140.054655,39.759464],[140.058947,39.754251],[140.060749,39.75435],[140.060019,39.752865],[140.062165,39.751149],[140.062509,39.751347],[140.064783,39.748972],[140.067229,39.746167],[140.068259,39.742141],[140.065169,39.741283],[140.063539,39.744484],[140.061908,39.747355],[140.060062,39.749038],[140.0565,39.749203],[140.056672,39.749995],[140.052509,39.754647],[140.049376,39.756857],[140.045857,39.757913],[140.041351,39.759068]],
            '15': [[139.062924,37.947277],[139.06846,37.949037],[139.067903,37.944739],[139.066401,37.940102],[139.068246,37.937598],[139.066701,37.937124],[139.066143,37.937496],[139.065413,37.936142],[139.067731,37.932317],[139.066572,37.930997],[139.064941,37.933299],[139.06404,37.932081],[139.065757,37.92944],[139.063611,37.927003],[139.060736,37.924261],[139.058847,37.922433],[139.055414,37.924329],[139.057002,37.926055],[139.059105,37.929373],[139.060307,37.932724],[139.060693,37.934721],[139.06168,37.937733],[139.062023,37.940745],[139.062796,37.943622]]}


def extract(folder):
    cache = {}
    for cid,bounds in windows:
        if cid not in cache:
            with ZipFile(folder/(cid+'.zip')) as z:
                cache[cid] = s.get_parts(s.from_geojson(z.read('N03-20250101_'+cid+'.geojson')))
        box=s.box(*bounds)
        rows=cache[cid]
        selected=rows[s.intersects(rows,box)]
        coast=s.coverage_union_all(selected)
        if not coast.is_valid:
            coast=s.union_all(s.make_valid(selected))
        coast=coast.intersection(box).simplify(.000035)
        if cid in harbours:
            coast=coast.difference(s.Polygon(harbours[cid]).buffer(0))
        yield box, coast


def cut(areas, replacements):
    for box, coast in replacements:
        areas = [chunk for poly in areas for chunk in s.get_parts(
            poly.buffer(0).difference(box) if poly.intersects(box) else poly)]
        areas.extend(s.get_parts(coast))
    return areas


def region(x, y, areas, tolerance=.000045, min_area=.00000013):
    rings=[]
    for face in areas:
        if face.geom_type!='Polygon' or face.area<min_area:
            continue
        for poly in s.get_parts(face.buffer(0).simplify(tolerance)):
            if poly.geom_type!='Polygon' or poly.is_empty:continue
            xy = np.asarray(poly.exterior.coords)[:-1]
            points = np.rint((xy-[x,y])*65535).astype('<u2')
            if len(points)<3:continue
            points[1:] = np.diff(points,axis=0)
            rings.append(pack('<H',len(points))+points.T.tobytes())
    return rings


def changed(data,replacements):
    pos=0
    def take():
        nonlocal pos
        v=unpack_from('<H',data,pos)[0]
        pos+=2
        return v
    for i in range(take()):
        n=take()
        pos+=4*n
    out=bytearray(data[:pos])
    while pos<len(data):
        start=pos
        x,y,n=unpack_from('<hhH',data,pos)
        if 136<=x<143 and 37<=y<41:
            raise ValueError('These northern Honshu cells are already in the input pack')
        pos+=906
        polys=[]
        tile=s.box(x,y,x+1,y+1)
        patches=[(box,shore) for box,shore in replacements if tile.contains(box)]
        for _ in range(n):
            num=take()
            if patches:
                xy=np.frombuffer(data,dtype='<u2',offset=pos,count=num*2).reshape(2,num)
                points=np.cumsum(xy,axis=1,dtype='<u2').T/65535+[x,y]
                polys.append(s.Polygon(points))
            pos+=num*4
        if patches:
            rings=region(x,y,cut(polys,patches))
            out+=pack('<hhH',x,y,len(rings))+data[start+6:start+906]+b''.join(rings)
        else:
            out+=data[start:pos]
    return out


def tiles(gshhg, dem, script, replacements):
    pipeline = runpy.run_path(str(script))
    bounds = (136, 37, 143, 41)
    pipeline['AREAS'].clear()
    pipeline['AREAS'].update(jp=[bounds])
    with ZipFile(gshhg) as src:
        coast = pipeline['coastlines'](src)['jp']
    with rasterio.open(dem) as src:
        grid = src.read(1)
    areas = s.STRtree(cut(coast,[(a,b) for a,b in replacements if a.bounds[1] >=37]))
    for x in range(bounds[0], bounds[2]):
        for y in range(bounds[1], bounds[3]):
            box = s.box(x,y,x+1,y+1)
            rings = []
            for poly in areas.geometries[areas.query(box)]:
                if not poly.intersects(box):
                    continue
                clipped = s.clip_by_rect(poly, *box.bounds)
                rings.extend(region(x, y, s.get_parts(clipped), .000052, .0000003))
            if not rings:
                continue
            top, left = (89-y)*30,(x-120)*30
            h = np.rint(4*np.sqrt(grid[top:top+30,left:left+30].clip(0,4064))).astype('u1')
            yield pack('<hhH',x,y,len(rings))+h.tobytes()+b''.join(rings)


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('gshhg',type=Path)
    parser.add_argument('dem',type=Path)
    parser.add_argument('source',type=Path)
    parser.add_argument('target',type=Path)
    parser.add_argument('--n03', type=Path, default=Path('.'))
    parser.add_argument('--script',type=Path,default=Path(__file__).with_name('north-land.py'))
    args=parser.parse_args()
    original = gzip.decompress(args.source.read_bytes())
    if args.source.resolve() == args.target.resolve():
        parser.error('Write to a separate output pack')
    replacements = list(extract(args.n03))
    original = changed(original,replacements)
    add = b''.join(tiles(args.gshhg,args.dem,args.script,replacements))
    args.target.write_bytes(gzip.compress(original+add, compresslevel=9, mtime=0))
    print(len(original),len(add),args.source.stat().st_size,args.target.stat().st_size)

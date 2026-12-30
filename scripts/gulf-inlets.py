"""Patch seven model channels and add the existing OSM Cienfuegos Bay extract.

Run with 'python scripts/gulf-inlets.py' from the project root on the original
assets/north/cu.gz (see GULF.md). The buffers are illustrative, not soundings.
Requires Shapely 2 and Node. Unaffected tiles are copied byte-for-byte.
"""
import gzip
import json
from pathlib import Path
import struct
import subprocess

from shapely import LineString, Polygon, box, make_valid, union_all

SOURCE = Path("assets/north/cu.gz")
legs = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", """
import {inlets} from './src/gulf-routes.js';
import {gulfPorts} from './src/gulf-ports.js';
console.log(JSON.stringify(gulfPorts.filter(p => inlets[p.key]).map(p =>
  [[p.lon,p.lat],...inlets[p.key].map(q=>q.slice(0,2))])));
"""]))
channels = union_all([LineString(segment).buffer(.00195, quad_segs=8) for segment in legs])
# Do not merge the two coastline sources. Keep the bay in a separate rectangle.
bay = box(-80.57, 22.034, -80.37, 22.192)
cuba = json.loads(Path("data/cubaLoop.json").read_text(encoding="utf8"))
bay_land = [Polygon(p).buffer(0).intersection(bay) for p in cuba["polygons"]]
raw = gzip.decompress(subprocess.check_output(
    ["git", "cat-file", "blob", "4f3e506f81ac5e6ee86830636bb8d527a753bab7"]))
cursor = 0


def read(fmt):
    global cursor
    out = struct.unpack_from("<" + fmt, raw, cursor)
    cursor += struct.calcsize("<" + fmt)
    return out


def ring_bytes(geom, x, y):
    vertices = list(geom.exterior.coords)[:-1]
    out = bytearray(struct.pack("<H", len(vertices)))
    for axis, base in enumerate((x, y)):
        last = 0
        for vertex in vertices:
            v = round((vertex[axis] - base) * 65535)
            out += struct.pack("<H", (v - last) % 65536)
            last = v
    return out


def pieces(geom):
    if not geom.is_empty and geom.geom_type == "Polygon":
        if geom.interiors:
            raise ValueError("channel does not reach the sea")
        yield geom
    for part in getattr(geom, "geoms", ()):
        yield from pieces(part)


for _ in range(read("H")[0]):
    count, = read("H")
    cursor += count * 4
out = bytearray(raw[:cursor])
while cursor < len(raw):
    start = cursor
    x, y, n = read("hhH")
    heights = raw[cursor:cursor + 900]
    cursor += 900
    in_bay = x == -81 and y == 22
    patch = bay if in_bay else channels
    adjust = patch.intersects(box(x, y, x + 1, y + 1))
    blocks = []
    for _ in range(n):
        idx = cursor
        count, = read("H")
        if not adjust:
            cursor += count * 4
            continue
        axes = []
        for base in (x, y):
            value = 0
            axis = []
            for d in read(f"{count}H"):
                value = (value + d) % 65536
                axis.append(base + value / 65535)
            axes.append(axis)
        poly = Polygon(zip(*axes))
        if not patch.intersects(poly):
            blocks.append(raw[idx:cursor])
        else:
            for piece in pieces(make_valid(poly).difference(patch)):
                blocks.append(ring_bytes(piece, x, y))
    if in_bay:
        for part in bay_land:
            for piece in pieces(part):
                if piece.area > 1e-9:
                    blocks.append(ring_bytes(piece, x, y))
    if adjust:
        out += struct.pack("<hhH", x, y, len(blocks)) + heights + b"".join(blocks)
    else:
        out += raw[start:cursor]
SOURCE.write_bytes(gzip.compress(out, compresslevel=9, mtime=0))

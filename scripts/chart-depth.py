"""Build optional simulation-only depth sheets (Python 3.10+, Pillow, curl).

python scripts/chart-depth.py --cache path/to/cache --fetch
Omit --fetch for entirely offline regeneration. Source extracts and compressed
COG tile cache are external to the release. This never edits the model depth.
"""
import argparse
from functools import lru_cache
from io import BytesIO
import json
from math import ceil, floor, isfinite
from pathlib import Path
import re
import struct
import subprocess
import time
from PIL import Image


DATA = Path(__file__).resolve().parents[1] / "data"
DEST = DATA / "chart-depth"
GRID = 240
GEBCO_URL = "https://data.source.coop/ausantarctic/gebco/GEBCO_2026.tif"
NOAA_URL = ("https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO2022/data/"
            "15s/15s_surface_elev_gtif/ETOPO_2022_v1_15s_N30W090_surface.tif")
GEBCO = dict(
    source="GEBCO_2026",
    citation="GEBCO Bathymetric Compilation Group 2026 (2026). The GEBCO_2026 Grid. NERC EDS British Oceanographic Data Centre NOC.",
    url="https://doi.org/10.5285/4f68d5c7-45eb-f999-e063-7086abc036fa",
    license="Public domain. Credit GEBCO. No endorsement. Not for navigation.",
    terms="https://www.gebco.net/data-products/gridded-bathymetry/terms-of-use",
    datum="Nominal mean sea level. Local vertical datums can differ.",
)
ETOPO = dict(
    source="NOAA ETOPO 2022",
    citation="NOAA National Centers for Environmental Information (2022). ETOPO 2022 15 Arc-Second Global Relief Model. Surface N30W090.",
    url="https://doi.org/10.25921/fd45-gt74",
    license="CC0-1.0",
    terms="https://www.ncei.noaa.gov/metadata/geoportal/rest/metadata/item/gov.noaa.ngdc.mgg.dem%3Aetopo_2022/html",
    datum="EGM2008 height",
)
MASK = ("Excluded interpolation cells indexed by southwest corner. "
        "Coast mask derived from © OpenStreetMap contributors, ODbL 1.0, "
        "https://www.openstreetmap.org/copyright")
ISLANDS = ("tsugaru", "tsushimaRun", "sadoRun", "izuRun", "ogasawara", "iwoto", "minamitori")


def obtain(cache, url, fetch, start=None, size=None):
    if cache.is_file() and (size is None or cache.stat().st_size == size):
        return cache
    if not fetch:
        raise FileNotFoundError(cache)
    cache.parent.mkdir(parents=True, exist_ok=True)
    args = ["curl", "--location", "--silent", "--show-error", "--fail", "--max-time", "90"]
    if start is not None:
        args += ["--range", f"{start}-{start + size - 1}", "--max-filesize", str(size)]
    temp = cache.with_suffix(".partial")
    time.sleep(.35)
    subprocess.run([*args, "--output", str(temp), url], check=True)
    if size and temp.stat().st_size != size:
        raise ValueError(f"Wrong byte range for {cache.name}")
    temp.replace(cache)
    return cache


class GridSource:
    def __init__(self, cache, fetch):
        self.cache = cache
        self.fetch = fetch

    @lru_cache(maxsize=1)
    def etopo(self):
        path = obtain(self.cache / "cuba/reefs/90.tif", NOAA_URL, self.fetch)
        im = Image.open(path)
        if (im.size != (3600, 3600) or im.tag_v2[33922][3:5] != (-90, 30)
                or im.tag_v2[33550][:2] != (1 / GRID, 1 / GRID)):
            raise ValueError("Unexpected NOAA tile or cell alignment")
        return im

    def noaa(self, i, j):
        # Global pixel-centre indices measured east from 180 W, north from 90 S.
        return self.etopo().getpixel((i - 90 * GRID, 120 * GRID - 1 - j))

    @lru_cache(maxsize=1)
    def index(self):
        path = obtain(self.cache / "depth-index.bin", GEBCO_URL, self.fetch, 0, 1048576)
        # Metadata only. Never decode the global raster.
        cap = Image.MAX_IMAGE_PIXELS
        try:
            Image.MAX_IMAGE_PIXELS = 86400 * 43200
            with Image.open(path) as im:
                t = im.tag_v2
                if (im.size != (86400, 43200) or t[322] != 512 or t[323] != 512
                        or t[259] != 8 or t[317] != 2 or t[339] != (2,)
                        or t[33550][0] != 1 / GRID or "GEBCO_2026 Grid" not in t[42112]):
                    raise ValueError("Unexpected GEBCO grid")
                return t[324], t[325]
        finally:
            Image.MAX_IMAGE_PIXELS = cap

    @lru_cache(maxsize=8)
    def tile(self, number):
        offsets, sizes = self.index()
        start, size = offsets[number], sizes[number]
        if not 0 < size < 1_000_000:
            raise ValueError("Unexpected compressed tile size")
        # Reuse earlier downloaded strips covering multiple adjacent tiles.
        for path in self.cache.glob("depth-*.deflate"):
            offset = int(path.stem.split("-")[1])
            if offset <= start and start + size <= offset + path.stat().st_size:
                raw = path.read_bytes()[start-offset:start-offset+size]
                break
        else:
            dest = self.cache / "chart-grids" / f"depth-{start}.deflate"
            raw = obtain(dest, GEBCO_URL, self.fetch, start, size).read_bytes()
        # Place the unmodified compressed tile in a one-strip TIFF so libtiff
        # decodes DEFLATE, signed 16-bit samples and the horizontal predictor.
        fields = [(256,4,512),(257,4,512),(258,3,16),(259,3,8),(262,3,1),
                  (273,4,158),(277,3,1),(278,4,512),(279,4,size),(284,3,1),
                  (317,3,2),(339,3,2)]
        head = (struct.pack("<2sHIH", b"II", 42, 8, len(fields))
                + b"".join(struct.pack("<HHII", tag, typ, 1, val) for tag, typ, val in fields)
                + bytes(4))
        im = Image.open(BytesIO(head + raw))
        im.load()
        return im

    def gebco(self, i, j):
        row = 43200 - 1 - j
        tile = self.tile((row // 512) * 169 + i // 512)
        return tile.getpixel((i % 512, row % 512))


def mixed_cells(grid, polygons):
    """Reject every water interpolation patch crossed by a coastline or on land."""
    w, h = grid["width"], grid["height"]
    excluded = set()
    def point(lon, lat):
        return (lon - grid["lon0"]) * GRID, (lat - grid["lat0"]) * GRID
    for ring in polygons:
        if len(ring) < 3:
            continue
        intersections = {}
        u, v = point(*ring[-1])
        for lon, lat in ring:
            x, y = point(lon, lat)
            for j in range(max(0, floor(min(v, y))), min(h-1, floor(max(v, y))+1)):
                # Cover each cell intersected by this clipped edge, including
                # islands smaller than one grid cell and narrow breakwaters.
                if y == v:
                    a, b = x, u
                else:
                    dx = (x-u) / (y-v)
                    a = u + (max(j, min(v, y)) - v) * dx
                    b = u + (min(j+1, max(v, y)) - v) * dx
                    if min(v, y) <= j + .5 < max(v, y):
                        intersections.setdefault(j, []).append(u + (j + .5 - v) * dx)
                lo, hi = max(0, floor(min(a, b))), min(w-1, floor(max(a, b))+1)
                excluded.update(range(j*w + lo, j*w + hi))
            u, v = x, y
        for j, xs in intersections.items():
            xs.sort()
            for a, b in zip(xs[::2], xs[1::2]):
                lo, hi = max(0, floor(a)), min(w-1, ceil(b))
                excluded.update(range(j*w + lo, j*w + hi))
    values = grid["values"]
    # Null neighbours already prevent interpolation, so no duplicate mask.
    return sorted(k for k in excluded if all(values[k+d] for d in (0, 1, w, w+1)))


def sheet(bounds, sample, coasts):
    west, south, east, north = bounds
    x0, y0 = floor((west+180)*GRID-.5), floor((south+90)*GRID-.5)
    x1, y1 = ceil((east+180)*GRID-.5), ceil((north+90)*GRID-.5)
    def depth(v):
        if not isfinite(v) or not -12000 < v < 0:
            return None
        # Display in whole metres without inventing minima at the shore.
        return round(-v) or None
    grid = dict(lon0=(x0+.5)/GRID-180, lat0=(y0+.5)/GRID-90,
                dlon=1/GRID, dlat=1/GRID, width=x1-x0+1, height=y1-y0+1,
                values=[depth(sample(x, y)) for y in range(y0, y1+1) for x in range(x0, x1+1)])
    grid["mixed"] = mixed_cells(grid, coasts)
    return grid


def area(name):
    return json.loads((DATA / (name + ".json")).read_text(encoding="utf-8"))


def pack(mode, src):
    chart = area(mode)
    coasts = chart["polygons"]
    mask = MASK
    if mode == "cuba":
        # Port approaches only, leaving unmodelled open-water gaps explicit.
        source, sample = ETOPO, src.noaa
        regions = [(-82.93, 22.94, -82.20, 23.32), (-80.24, 25.60, -79.98, 26.20)]
        coasts = coasts + area("miami")["polygons"] + area("cubaLoop")["polygons"]
    elif mode == "syowa":
        # The voyage's bounding box spans two hemispheres. Only extract
        # Lützow-Holm Bay from the surface grid, not under-ice bed elevations.
        source, sample = GEBCO, src.gebco
        regions = [(39.15, -69.105, 39.72, -68.77)]
        mask += "; also based on Natural Earth 1:10m (public domain)"
    elif mode in ISLANDS:
        source, sample = GEBCO, src.gebco
        # Keep the native spacing at named approaches instead of subsampling
        # large ocean rectangles and implying coverage between landing points.
        if mode != "tsugaru":
            mask += "; also based on Natural Earth and 国土地理院 DEM (https://maps.gsi.go.jp/development/demtile.html)"
        points = [(pt["lon"], pt["lat"]) for pt in chart["ports"]]
        if mode == "sadoRun":
            points.append((139.06, 37.98))
        regions = [(lon-.09, lat-.09, lon+.09, lat+.09) for lon,lat in points]
    else:
        source, sample = GEBCO, src.gebco
        regions = [chart["bounds"]]
    grids = [sheet(bounds, sample, coasts) for bounds in regions]
    valid = 0
    for g in grids:
        w, h, z = g["width"], g["height"], g["values"]
        valid += sum(1 for k in range(w*(h-1)) if (k+1)%w
                     and all(z[k+d] for d in (0, 1, w, w+1))) - len(g["mixed"])
    if not valid:
        print(mode, "no complete wet cells, omit")
        return
    result = dict(**source, estimated=True, arcseconds=15,
                  note="Simulation only. Mixed measured and estimated grid, not chart datum. Depth in metres, west to east then south to north. Null on land or unavailable.",
                  mask=mask, grids=grids)
    path = DEST / (mode.lower() + ".json")
    path.write_text(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + chr(10),
                    encoding="utf-8", newline="")
    print(mode, valid, "wet cells", path.stat().st_size, "bytes", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", required=True, type=Path)
    parser.add_argument("--fetch", action="store_true", help="download missing source tiles")
    parser.add_argument("areas", nargs="*")
    args = parser.parse_args()
    src = GridSource(args.cache, args.fetch)
    ports = re.findall(r"^  \['([a-z0-9]+)',", (DATA.parent / "src/ports.js").read_text(encoding="utf-8"), re.M)
    modes = ["cuba", *[k for k in ports if k != "miami"], *ISLANDS, "syowa"]
    DEST.mkdir(exist_ok=True)
    for mode in args.areas or modes:
        if mode not in modes:
            raise ValueError(f"Unknown chart area: {mode}")
        pack(mode, src)

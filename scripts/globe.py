"""Build the equirectangular globe rasters from public geodata.

Run with Python 3.12, numpy, scipy, rasterio (JP2OpenJPEG), pyshp, curl and
ffmpeg with libwebp. Pass --fetch to fill an empty source cache.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import argparse
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'data/globe'
GMT = 'https://oceania.generic-mapping-tools.org/server/earth/'
GRID = 'earth_gebco_02m_p'
NE = 'https://naturalearth.s3.amazonaws.com/10m_physical/'
DAY = 'earth_day_03m_p.tif'
NIGHT = 'BlackMarble_2016_3km_geo.tif'


def tile(lon, lat):
    return f'{"N" if lat >= 0 else "S"}{abs(lat):02}{"E" if lon >= 0 else "W"}{abs(lon):03}.{GRID}.jp2'


def sources():
    for name in ['ne_10m_land.zip', 'ne_10m_lakes.zip']:
        yield NE + name
    yield GMT + 'earth_day/' + DAY
    yield 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/' + NIGHT
    for lat in range(-90, 90, 60):
        for lon in range(-180, 180, 60):
            yield GMT + 'earth_gebco/' + GRID + '/' + tile(lon, lat)


def fetch(url):
    target = CACHE / url.rsplit('/', 1)[1]
    if target.is_file():
        return
    tmp = target.with_suffix(target.suffix+'.part')
    subprocess.run(['curl', '-fsSL', '--retry', '2', '--connect-timeout', '15',
                    '--max-time', '180', url, '-o', tmp], check=True)
    if tmp.stat().st_size < 100_000:
        raise ValueError('Invalid grid from '+url)
    tmp.rename(target)
    print(target.name, target.stat().st_size, flush=True)


W, H = 4096, 2048


def shade(n, a, b):
    x = np.clip((n-a)/(b-a), 0, 1)
    return x*x*(3-2*x)


def blur(x, sigma):
    return gaussian_filter(x, sigma, mode=('nearest', 'wrap'))


def vector_land():
    # Supersample shore coverage, with a separate one-bit mask for picking.
    size = (2*H, 2*W)
    gt = rasterio.transform.from_bounds(-180, -90, 180, 90, 2*W, 2*H)
    coverage = np.zeros(size, np.uint8)
    for kind, value in [('land', 1), ('lakes', 0)]:
        with shapefile.Reader(str(CACHE / ('ne_10m_' + kind + '.zip'))) as src:
            features = (p.__geo_interface__ for p in src.iterShapes())
            rasterize(features, out=coverage, transform=gt, default_value=value)
    # The project's overview omits the specified islets and contains no
    # administrative boundaries, national names, flags or disputed labels.
    for x0, y0, x1, y1 in [(123.35,25.65,124.64,26.06),(131.77,37.18,131.97,37.32)]:
        cut = np.s_[int((90-y1)*2*H/180):int((90-y0)*2*H/180)+1,
                    int((x0+180)*2*W/360):int((x1+180)*2*W/360)+1]
        coverage[cut] = 0
    land = coverage.reshape(H,2,W,2).mean((1,3),dtype=np.float32)
    assert .30 < land.mean() < .38, land.mean()
    with rasterio.open(OUT/'land.png', 'w', driver='PNG', width=W, height=H,
                       dtype='uint8', count=1, nbits=1, zlevel=9) as dst:
        dst.write((land >= .5).astype('uint8'), 1)
    return land


def elevations():
    # Tile locations are the lower left corner. Rows run from north to south.
    h = np.empty((5400,10800), np.int16)
    for j, lat in enumerate((30,-30,-90)):
        for i, lon in enumerate(range(-180,180,60)):
            with rasterio.open(CACHE / tile(lon,lat)) as src:
                assert src.shape == (1800,1800)
                assert np.allclose(src.bounds, (lon,lat,lon+60,lat+60))
                h[j*1800:(j+1)*1800, i*1800:(i+1)*1800] = src.read(1)
    assert -11500 < h.min() < -8000 and 6300 < h.max() < 9000
    # The nominal pixel centres must agree with the vector mask. A low-pass
    # filter before resampling suppresses high-frequency sparkle on rotation.
    filtered = blur(h.astype(np.float32), .86)
    geo = zoom(filtered, W/10800, grid_mode=True, order=1, mode='nearest')
    return geo


def relief(geo, lat):
    # North-west key, softer east-facing fill. Compress steep slopes.
    k = np.maximum(.38, np.cos(np.radians(lat)))
    def component(z):
        e = (np.roll(z,-1,axis=1)-np.roll(z,1,axis=1))*.5/k
        s = np.gradient(z,axis=0)
        return (.80*e+.63*s)/np.sqrt(220**2+e*e+s*s)
    return .34*component(geo)+.21*component(blur(geo,1.8))+.13*component(blur(geo,4.6))


def ecology(geo, lat):
    # Derive continuous cover proxies from solar-reflectance colours, not
    # literal land-cover classes. No pixels of the source are pasted here.
    with rasterio.open(CACHE/DAY) as src:
        assert np.allclose(src.bounds,(-180,-90,180,90))
        r,g,b = src.read(out_shape=(3,H,W),resampling=Resampling.average,out_dtype='float32')
    clear = shade(g, 11, 37)
    snow = shade(b, 127, 237) * shade((b+1)/(r+1),.65,.93)
    snow = np.maximum(snow, shade(geo,5100,6000))
    snow = np.maximum(snow, shade(-lat,61,70))
    snow = np.maximum(snow, shade(lat,66,80)*shade(geo,330,1000))
    trees = shade((g-r)/np.maximum(1, g+r),-.08,.23) * clear
    arid = shade(r-g, 1, 29) * shade(r, 90, 220)
    clearings = shade(g, 50, 155) * (1.-arid)
    return trees, arid, clearings, snow


def encode(name, rgb, quality):
    height,width,_ = rgb.shape
    options = ['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo',
               '-pix_fmt','rgb24','-s',str(width)+'x'+str(height),'-i','pipe:0',
               '-frames:v','1','-c:v','libwebp','-compression_level','6','-q:v',str(quality)]
    subprocess.run(options+[str(OUT/name)],input=rgb.tobytes(),check=True)
    print(name, (OUT/name).stat().st_size,flush=True)


def day_texture(land):
    geo = elevations()
    lat = (90-(np.arange(H,dtype=np.float32)+.5)*(180/H))[:,None]
    hills = relief(geo,lat)
    trees,arid,grass,snow = ecology(geo,lat)
    rock = shade(geo,950,3950)*(1.-.44*trees)
    # Interpolate the ocean in metres below sea level. Separate one-pixel
    # shore scattering from the broader shelf to avoid a hard white rim.
    depth = np.maximum(0,-geo)
    near = blur(land,1.3)
    shallow = blur(land,3.6)
    m = [0,70,250,800,1800,3150,4900,6500,8500]
    pigments = [(58,155,167),(44,136,158),(35,110,144),(29,98,137),
                (26,86,126),(17,70,111),(11,52,89),(9,41,78),(7,32,63)]
    rgb = np.empty((H,W,3),np.uint8)
    for i in range(3):
        def mix(base, pigment, w):
            return base+(pigment[i]-base)*w
        floor = np.interp(depth,m,[rgb[i] for rgb in pigments]).astype(np.float32)
        water = floor*(1.+.69*hills)
        water = mix(water,(45,146,168),.59*shallow)
        water = mix(water,(128,222,213),.89*near)
        earth = mix((146,140,105)[i], (151,157,98), grass)
        earth = mix(earth, (61,108,78), trees)
        earth = mix(earth, (212,173,120), arid)
        earth = mix(earth, (156,138,119), rock)
        earth = mix(earth, (229,241,243), snow)
        earth *= 1.+hills*(.72-.39*snow)
        earth = mix(earth,(211,217,178),.44*(1.-near)*(1.-snow))
        rgb[:,:,i] = np.clip(water+(earth-water)*land+.5,0,255).astype('uint8')
    encode('high.webp',rgb,96)
    low = rgb.reshape(H//4,4,W//4,4,3).mean((1,3),dtype=np.float32)
    encode('low.webp',(low+.5).astype('uint8'),92)


def night_texture(land):
    # Estimate warm emitters from NASA's annual composite. Reject blue land
    # backgrounds and restrict radiance to the land/intertidal pixel mask.
    with rasterio.open(CACHE/NIGHT) as src:
        assert np.allclose(src.bounds,(-180,-90,180,90))
        r,g,b = src.read(out_shape=(3,H,W),resampling=Resampling.average,out_dtype='float32')
    warm = np.maximum(0,r-.56*b-.10*g-4.2)
    warm *= shade(r,13,36)*(land>.0)
    radiance = 1.-np.exp(-warm*.037)
    halo = .32*blur(radiance,.8)+.18*blur(radiance,2.1)
    out = np.empty((H,W,3), np.uint8)
    for i in range(3):
        light = (235,163,83)[i]*radiance+(0,40,87)[i]*radiance**2
        out[:,:,i] = np.clip(light+(180,117,63)[i]*halo+.5,0,255)
    encode('lights.webp',out,91)


if __name__ == '__main__':
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument('cache', type=Path)
    arg.add_argument('--fetch', action='store_true', help='Download public data, then exit')
    options = arg.parse_args()
    CACHE = options.cache.resolve()
    if options.fetch:
        CACHE.mkdir(parents=True, exist_ok=True)
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(fetch, sources()))
    else:
        import numpy as np
        import rasterio
        import shapefile
        from rasterio.enums import Resampling
        from rasterio.features import rasterize
        from scipy.ndimage import gaussian_filter, zoom
        OUT.mkdir(parents=True, exist_ok=True)
        with rasterio.Env(GDAL_NUM_THREADS='2',GDAL_CACHEMAX=128*1024**2):
            mask = vector_land()
            night_texture(mask)
            day_texture(mask)

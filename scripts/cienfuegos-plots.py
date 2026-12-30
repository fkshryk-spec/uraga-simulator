"""Export rounded plot dimensions from the separate ODbL geographic extract."""
import json
from math import cos, sin, radians, degrees, atan2
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
raw = json.loads((ROOT / 'data' / 'cubaLoop.json').read_text(encoding='utf8'))
# OSM way 567054104, southwest and southeast corners.
lon0, lat0 = (-80.457339 - 80.4555842) / 2, (22.1402821 + 22.1401313) / 2
angle = atan2(22.1402821 - 22.1401313, cos(radians(lat0)) * (-80.4555842 + 80.457339))


def project(lon, lat):
    e = (lon - lon0) * cos(radians((lat + lat0) / 2)) * 111195
    n = (lat - lat0) * 111195
    return -e * cos(angle) + n * sin(angle), e * sin(angle) + n * cos(angle) + .5


plots = []
for lon, lat, w, d, h, bearing in raw['buildings']:
    x, z = project(lon, lat)
    if not (-720 < x < 660 and -90 < z < 565):
        continue
    if abs(x) < 91 and z < 165:
        continue
    yaw = round((90 - bearing + degrees(angle)) % 180)
    plots.append([round(x), round(z), round(w), round(d), round(h), yaw])
print('Cienfuegos', round(degrees(angle), 4), len(plots))
print('Muelle Real', project(-80.452602, 22.140839), project(-80.452516, 22.141656))
target = ROOT / 'src' / 'cienfuegos-plots.json'
target.write_text(json.dumps(plots, separators=(',', ':')) + '\n', encoding='utf8')

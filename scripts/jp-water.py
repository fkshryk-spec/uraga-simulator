# N03 2025, Japan MLIT. Extracts for the additional coasts only.
from pathlib import Path
import zipfile,shapely as s,sys
p=Path(sys.argv[1])
boxes={'miura':(14,(139.586,35.121,139.701,35.193)),'otaru':('01',(140.894,43.129,141.117,43.272)),'urakawa':('01',(142.65,42.06,142.92,42.23)),'kushiro':('01',(144.20,42.906,144.525,43.125)),'abashiri':('01',(144.2,43.971,144.335,44.086)),'rausu':('01',(145.13,43.945,145.273,44.098)),'sasebo':(42,(129.49,32.90,129.84,33.22)),'shibushi':(46,(130.95,31.34,131.19,31.53)),'oki':(32,(132.89,35.93,133.46,36.42)),'beppu':(44,(131.41,33.18,131.79,33.38)),'osaka':(27,(135.37,34.585,135.452,34.669)),'kobe':(28,(135.15,34.623,135.314,34.724))}
loaded={}
for name,(id,bb) in boxes.items():
 if len(sys.argv)>2 and name not in sys.argv[2:]: continue
 path=p/(str(id)+'.zip')
 m=s.box(*bb)
 if id not in loaded:
  with zipfile.ZipFile(path) as z: loaded[id]=s.get_parts(s.from_geojson(z.read('N03-20250101_'+str(id)+'.geojson')))
 raw=loaded[id]
 q=raw[s.intersects(raw,m)]
 g=s.coverage_union_all(q)
 if not g.is_valid:g=s.union_all(s.make_valid(q))
 land=g.intersection(m)
 if name=='osaka':land=land.difference(s.Polygon([[135.42801,34.65489]]+[[135.42869,34.655385],[135.42859,34.65547],[135.43252,34.65834],[135.43259,34.65827],[135.43173,34.65758],[135.43254,34.65815],[135.43326,34.65842],[135.43331,34.65836],[135.4344,34.65858],[135.438,34.6588],[135.43922,34.65976],[135.43908,34.66033],[135.44039,34.6607],[135.442,34.6625],[135.442,34.667],[135.44053,34.667],[135.43929,34.66581],[135.43855,34.66616],[135.43761,34.66486],[135.43834,34.66428],[135.43817,34.66395],[135.43568,34.66192],[135.43224,34.66032],[135.43113,34.66013],[135.42982,34.66245],[135.42953,34.66233],[135.43072,34.66015],[135.43065,34.65995],[135.42878,34.65934],[135.42889,34.65908]]+[[135.42354,34.65714],[135.424,34.655]]).buffer(0))
 land=s.simplify(land,.000035)
 (p/(name+'.wkb')).write_bytes(land.wkb)
 print(name,s.get_num_coordinates(land),land.is_valid,flush=True)

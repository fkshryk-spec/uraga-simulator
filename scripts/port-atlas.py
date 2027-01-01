"""python scripts/port-atlas.py <gshhg-shp-2.3.7.zip> [output.json]
See PORT-ATLAS.md for attribution. Requires numpy, scipy, shapely 2.
"""
import sys,zipfile,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
import numpy as np, shapely as S
from shapely.geometry import Polygon,box
z=zipfile.ZipFile(sys.argv[1])
raw=z.read('GSHHS_shp/f/GSHHS_f_L1.shp')
i=100;b=box(122.65,23.45,147.25,46.0)
pp=[]
while i<len(raw):
 end=i+8+2*struct.unpack_from('>i',raw,i+4)[0]
 x,y,X,Y,n,k=struct.unpack_from('<ddddii',raw,i+12)
 if x<=147.25 and y<=46 and X>=122.65 and Y>=23.45:
  p=Polygon(np.frombuffer(raw,'<f8',count=k*2,offset=i+52+n*4).reshape(-1,2))
  if not p.is_valid:p=p.buffer(0)
  p=p.intersection(b)
  if not p.is_empty:pp.append(p)
 i=end
print('pieces',len(pp),flush=True)
land=S.union_all(pp)
print('land',land.geom_type,S.get_num_coordinates(land),flush=True)
coast=[]
for g in land.geoms:
 if g.area < .000024: continue
 a=np.rint(np.array(g.simplify(.0013).exterior.coords)*10000).astype(int)[:-1]
 if len(a)>=3:coast.append([*map(int,a[0]),*map(int,np.diff(a,axis=0).flatten())])
import json

from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components,dijkstra
S.prepare(land)
def ok(a,b):
 out=[]
 for i in range(0,len(a),30000):
  lines=S.linestrings(np.stack((a[i:i+30000],b[i:i+30000]),1))
  out.extend(~S.intersects(land,lines))
 return np.array(out)
if __name__=='__main__':
 X,Y=np.meshgrid(np.arange(122.7,147.2,.035),np.arange(23.5,45.98,.035))
 wat=~S.contains_xy(land,X,Y)
 pos=np.round(np.stack((X,Y),2).reshape(-1,2),5)
 ix=np.arange(X.size).reshape(X.shape)
 A=[];B=[]
 for dx,dy in ((1,0),(1,1),(0,1),(-1,1)):
  sl=(slice(None,-dy or None),slice(max(0,-dx),-max(0,dx) or None))
  sl2=(slice(dy,None),slice(max(0,dx),min(0,dx) or None))
  p=wat[sl]&wat[sl2]
  a=ix[sl][p];b=ix[sl2][p]
  m=ok(pos[a],pos[b])
  print(len(m),sum(m),flush=True)
  A.append(a[m]);B.append(b[m])
 a,b=np.concatenate(A),np.concatenate(B)
 d=np.linalg.norm((pos[a]-pos[b])*[.83,1],axis=1)
 g=coo_matrix((d,(a,b)),shape=(len(pos),len(pos))).tocsr()
 n,labels=connected_components(g,directed=False)
 sel=labels==np.argmax(np.bincount(labels))
 pos,g=pos[sel],g[sel,:][:,sel]

# Add fine coastal lattice to connect straits and offshore waiting areas
rim=S.get_coordinates(S.segmentize(land, .009))
shift=np.round(rim*100).astype(int)
keys=np.unique(shift[:,0]*10000+shift[:,1])
base=np.array([keys//10000,keys%10000]).T/100
x,y=np.meshgrid(np.arange(122.7,147.19,.01),np.arange(23.5,45.98,.01))
cells=np.round(np.stack([x.ravel(),y.ravel()],1),4)
d=cKDTree(base).query(cells,distance_upper_bound=.05)[0]
fine=cells[np.isfinite(d)]
fine=fine[~S.contains_xy(land,*fine.T)]
print('fine',len(fine),flush=True)
ed=cKDTree(fine).query_pairs(.014149,output_type='ndarray')
A,B=ed.T;vv=ok(fine[A],fine[B]);ed=ed[vv]+len(pos)
db,ib=cKDTree(pos).query(fine)
vv=ok(fine,pos[ib])
a,b=g.nonzero()
pairs=np.concatenate((np.stack([a,b],1),ed,np.stack((ib[vv],np.where(vv)[0]+len(pos)),1)))
pts=np.concatenate((pos,fine))
a,b=pairs.T
d=np.linalg.norm((pts[a]-pts[b])*[.83,1],axis=1)
G=coo_matrix((d,(a,b)),shape=(len(pts),len(pts))).tocsr()
n,labels=connected_components(G,directed=False)
sel=labels==np.argmax(np.bincount(labels))
print(len(pts),sum(sel))
pts,G=pts[sel],G[sel,:][:,sel]
p=json.loads((ROOT/'scripts/port-atlas-seeds.json').read_text(encoding='utf8'))
raw=[row[4] for row in p]
q=cKDTree(pts*[.83,1]);dist,ix=q.query(np.array(raw)*[.83,1],k=24)
ports=[];idx=[]
for (c,n,h,e,xy,seed,kind),dd,ii in zip(p,dist,ix):
 j=next(int(j) for j in ii if j not in idx and pts[j,1]<45.95)
 idx.append(j)
 if dd[0]>.055:print(c,n,h,raw[len(idx)-1],np.round(dd[0]*111,1),flush=True)
 ports.append([c,n,h,e,j,seed,kind])
print('ports',len(idx),sum(row[-1]=="est" for row in p),len(pts),flush=True)

edges=set()
def link(a,b,pred):
 while b!=a:
  u=int(pred[b])
  if u<0: raise ValueError(b)
  if not np.array_equal(pts[b],pts[u]):edges.add(tuple(sorted((b,u))))
  b=u
H=[(140.02,34.77),(139.94,41.48),(141.6,36),(134.56,33.61),(133.16,34.08),(130.88,33.94),(130.3,31.1),(129.3,32.49),(127.73,26.09),(138.55,37.6),(136.88,34.41),(132.2,35.7),(142.51,43.35),(135,34.51),(144.69,43.85)]
hub=q.query(np.array(H)*[.83,1])[1]
for i,a in enumerate(hub):
 d,pred=dijkstra(G,directed=False,indices=a,return_predecessors=True)
 for b in idx+list(hub[:i]):link(a,b,pred)
print(len(edges),'hub edges',flush=True)
near=cKDTree(pts[idx]*[.83,1]).query(pts[idx]*[.83,1],k=7)[1]
for i,a in enumerate(idx):
 if i%100==0:print(i,flush=True)
 if all(j<i for j in near[i,1:]):continue
 d,pred=dijkstra(G,directed=False,indices=a,return_predecessors=True,limit=.65)
 for j in near[i,1:]:
  if d[idx[j]]<.65:link(a,idx[j],pred)
# Fold duplicate points at nested grid borders
nodes=[];ids={}
def number(i):
 k=tuple(pts[i])
 if k not in ids:ids[k]=len(nodes);nodes.append(k)
 return ids[k]
for line in ports:line[4]=number(line[4])
E=sorted(set(tuple(sorted((number(a),number(b)))) for a,b in sorted(edges)))
print('size',len(nodes),len(E))
assert all(ok(np.array(nodes)[np.array(E)[:,0]],np.array(nodes)[np.array(E)[:,1]]))
# Compute the minimum distance to the full-resolution shore, not the
# simplified display polygons. Separate rings must never be joined by an
# artificial segment. Store only distances within 200 m, to whole metres.
outline=np.array(S.get_parts(S.boundary(land)))
xy,ring=S.get_coordinates(outline,return_index=True)
shore=np.stack([xy[:-1],xy[1:]],axis=1)[ring[1:]==ring[:-1]]
legs=np.array(nodes)[np.array(E)]
mid=legs[:,:,1].mean(axis=1)
clearance={}
for band in np.unique(np.floor(mid)):
 selected=np.nonzero((mid>=band)&(mid<band+1))[0]
 coastband=shore[(shore[:,:,1].min(axis=1)<band+1.1)&(shore[:,:,1].max(axis=1)>band-.1)]
 if not len(coastband): continue
 scale=np.array([111320*np.cos(np.radians(band+.5)),111110.])
 tree=S.STRtree(S.linestrings(coastband*scale))
 (near,_),metres=tree.query_nearest(S.linestrings(legs[selected]*scale),max_distance=200,return_distance=True,all_matches=False)
 for idx,distance in zip(near,metres):
  if distance<=200:clearance[int(selected[idx])]=int(distance)
print('shore within 200m',len(clearance))
json.dump(dict(ports=ports,nodes=nodes,edges=E,coast=coast,clearance=clearance),open(sys.argv[2] if len(sys.argv)>2 else ROOT/'data/port-atlas.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))

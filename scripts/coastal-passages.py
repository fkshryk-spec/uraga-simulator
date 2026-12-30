"""Generate illustrative route centrelines from hand picked offshore waypoints.
Uses the actual packed GSHHG polygons. No depth inference. See COASTAL-PASSAGES.md.
Run from repository root with Python, NumPy, scipy, shapely>=2 and rasterio.
"""
from pathlib import Path
from struct import unpack_from
from math import cos, radians, hypot

import gzip,json,sys
import shapely as sh
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import distance_transform_edt
import numpy as np

def read_coast(key):
    b=gzip.decompress(Path('assets/north/'+key+'.gz').read_bytes())
    at=0
    def uint():
        nonlocal at
        u=unpack_from('<H',b,at)[0];at+=2
        return u
    for _ in range(uint()):
        n=uint();at+=4*n
    coast=[]
    while at<len(b):
        x,y,n=unpack_from('<hhH',b,at);at+=906
        for j in range(n):
            count=uint()
            pts=np.frombuffer(b,dtype='<u2',count=count*2,offset=at).reshape(2,-1).T
            at+=4*count
            vertices=(np.cumsum(pts,axis=0)%65536)/65535+[x,y]
            if count>2:coast.append(sh.Polygon(vertices))
    return sh.STRtree(coast)

class Track:
    def __init__(self,key):
        self.sea=read_coast(key)
        self.margin=.00032 if key=='jp' else .0011
        self.fixes={}
        self.connections={}
    def wet(self,a,b):
        return len(self.sea.query(sh.LineString([a,b]),predicate='intersects'))==0
    def floating(self,a):
        if a in self.fixes:return self.fixes[a]
        k=cos(radians(a[1]))
        for r in (0,.002,.004,.006,.009,.013,.018,.025,.035,.05,.08,.12,.18,.25):
            options=[]
            for u in np.arange(0,6.283,.174533):
                p=(round(a[0]+r*np.cos(u)/k,6),round(a[1]+r*np.sin(u),6))
                if not self.sea.query(sh.box(p[0]-self.margin/k,p[1]-self.margin,p[0]+self.margin/k,p[1]+self.margin),predicate='intersects').size:
                    options.append(p)
                if r==0:break
            if options:
                b=options[0]
                if r>.018:print('offset',a,b,round(r*111,1),flush=True)
                self.fixes[a]=b
                return b
        raise ValueError(a)
    def search(self,a,b,pad,size):
        k=cos(radians((a[1]+b[1])/2))
        w=abs(a[0]-b[0])*k;h=abs(a[1]-b[1])
        res=max(.00012,max(w,h)/size)
        ext=max(.035,pad*max(w,h))
        l=min(a[0],b[0])-ext/k;top=max(a[1],b[1])+ext
        H=int((h+2*ext)/res)+2;W=int((w+2*ext)/res)+2
        sub=self.sea.query(sh.box(l,top-H*res,l+W*res/k,top))
        if not len(sub):return [a,b]
        grid=rasterize(self.sea.geometries[sub],out_shape=(H,W),transform=from_origin(l,top,res/k,res),all_touched=True)
        def coord(x,y):return (round(l+(x+.5)*res/k,6),round(top-(y+.5)*res,6))
        def near(p):
            X=int((p[0]-l)*k/res);Y=int((top-p[1])/res)
            for n in range(15):
                for dx in range(-n,n+1):
                    for dy in range(-n,n+1):
                        x=X+dx;y=Y+dy
                        if 0<=x<W and 0<=y<H and not grid[y,x] and self.wet(p,coord(x,y)):return x,y
            return None
        start=near(a);end=near(b)
        if not (start and end):return
        dist=distance_transform_edt(1-grid)
        cost=1+6/(.35+dist)**2
        from scipy.sparse import csr_matrix
        from scipy.sparse.csgraph import dijkstra
        def index(pt): return pt[1]*W+pt[0]
        X=np.arange(W*H).reshape(H,W)
        i=[];j=[]
        for dx,dy in [(1,0),(0,1),(1,1),(-1,1)]:
            base=(slice(0,H-dy),slice(max(0,-dx),W-max(0,dx)))
            step=(slice(dy,None),slice(max(0,dx),W-max(0,-dx)))
            ok=(grid[base]==0)&(grid[step]==0)
            if dx and dy:ok&=(grid[step[0],base[1]]==0)&(grid[base[0],step[1]]==0)
            i.append(X[base][ok]);j.append(X[step][ok])
        i=np.concatenate(i);j=np.concatenate(j)
        w=(cost.ravel()[i]+cost.ravel()[j])*np.where(abs(j-i)%W==0,1,np.where(abs(j-i)==1,1,1.414))
        graph=csr_matrix((w,(i,j)),shape=(W*H,W*H))
        _,prev=dijkstra(graph,indices=index(start),directed=False,return_predecessors=True)
        pts=[b];u=index(end)
        while True:
            if u<0:return
            pts.append(coord(u%W,u//W))
            if u==index(start):break
            u=prev[u]
        pts.append(a);pts.reverse()
        result=[a];idx=0
        while idx<len(pts)-1:
            nxt=len(pts)-1
            while nxt>idx and not self.wet(result[-1],pts[nxt]):nxt=idx+int((nxt-idx)*.85)
            if nxt<=idx:return
            result.append(pts[nxt]);idx=nxt
        return result
    def connect(self,a,b):
        if (a,b) in self.connections:return self.connections[a,b]
        if self.wet(a,b):return [a,b]
        for pad,size in ((.29,188),(.8,217),(.22,512),(1.3,204),(.3,730)):
            r=self.search(a,b,pad,size)
            if r:
                self.connections[a,b]=r;self.connections[b,a]=r[::-1]
                return r
        raise ValueError((a,b))
    def route(self,p):
        way=[]
        for row in p:
            pos=self.floating(tuple(row[:2]))
            if way:
                a=tuple(way[-1][:2])
                if a==pos:continue
                way.extend(list(row) for row in self.connect(a,pos)[1:-1])
            way.append([*pos,*row[2:]])
        return way

def generate():
    spec=json.loads(Path('scripts/coastal-waypoints.json').read_text(encoding='utf-8'))
    root=Path('src/coastal-voyages.json')
    out=json.loads(root.read_text(encoding='utf-8')) if root.exists() else {}
    faults=0
    for region,courses in spec.items():
        if len(sys.argv)>1 and region not in sys.argv:continue
        track=Track(region)
        print("begin",region,flush=True)
        for name,stages in courses.items():
            print('start',name,flush=True)
            try:
                out[name]=track.route(stages)
                print(region,name,len(out[name]),flush=True)
            except Exception as e:
                faults+=1;print('FAILED',name,e,flush=True)
        if root.exists():
            current=json.loads(root.read_text(encoding='utf-8'))
            current.update({k:v for k,v in out.items() if k in courses})
            out=current
        spec=json.loads(Path('scripts/coastal-waypoints.json').read_text(encoding='utf-8'))
        ordered={key:out[key] for routes in spec.values() for key in routes if key in out}
        root.write_text('{\n'+',\n'.join('  '+json.dumps(name)+':'+json.dumps(rows,ensure_ascii=False,separators=(',',':')) for name,rows in ordered.items())+'\n}\n',encoding='utf-8')
    if faults:raise SystemExit(1)
if __name__=='__main__':generate()

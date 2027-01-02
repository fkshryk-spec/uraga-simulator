// Offline geometry audit only. No changes to simulation, physics or permissions.
// node scripts/audit-north-sweep.mjs <output directory>
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {routes,notes} from '../src/north-routes.js';
import {chart,fleet,groupFor,initial,limits,m,rad} from '../src/north-voyage.js';
import {loadLand,isLand,shoreCrosses} from '../src/north-land.js';

const wrap=x=>x-360*Math.floor((x+180)/360);
const round=x=>+x.toFixed(3);
const clamp=x=>Math.min(1,Math.max(-1,x));
const seam=(x,y)=>x===y&&Number.isInteger(x);

// Match north-land's tile wrapping and clipping seams. Local coordinates
// are east, north in metres. Retain sub-metre edges for the swept box test.
export function localEdges(pack,p,radius){
  const kx=m*Math.cos(p.lat*rad),dx=radius/kx,dy=radius/m;
  const w=p.lon-dx,e=p.lon+dx,s=p.lat-dy,n=p.lat+dy,edges=[];
  for(let j=Math.floor(s);j<=n;j++)for(let i=Math.floor(w);i<=e;i++){
    const tile=pack.tiles.get(j*360+wrap(i));
    if(!tile)continue;
    const shift=i-tile.x;
    for(const {xy,minX,minY,maxX,maxY} of tile.rings){
      if(maxX+shift<w||minX+shift>e||maxY<s||minY>n)continue;
      for(let a=0,b=xy.length-2;a<xy.length;b=a,a+=2){
        const x=xy[a]+shift,y=xy[a+1],u=xy[b]+shift,v=xy[b+1];
        if(Math.max(x,u)<w||Math.min(x,u)>e||Math.max(y,v)<s||Math.min(y,v)>n)continue;
        if(seam(x,u)||seam(y,v))continue;
        edges.push([(x-p.lon)*kx,(y-p.lat)*m,(u-p.lon)*kx,(v-p.lat)*m]);
      }
    }
  }
  return edges;
}

// Separating axes for one box and a shoreline segment. Heading is clockwise
// from north. The box includes the space fore and aft of a waypoint.
function intersects([x,y,u,v],h,L,B){
  const c=Math.cos(h),s=Math.sin(h);
  const a=x*s+y*c,b=x*c-y*s,d=u*s+v*c,e=u*c-v*s;
  return Math.max(a,d)>=-L&&Math.min(a,d)<=L&&Math.max(b,e)>=-B&&Math.min(b,e)<=B&&
    Math.abs(a*e-b*d)<=L*Math.abs(e-b)+B*Math.abs(d-a);
}

// Continuous pivot, no angle sampling. If the first contact is between
// the two endpoint poses, a shore endpoint meets a side of the rectangle,
// or a corner of the rectangle meets the shore segment (including tangency).
export function sweptBox(edges,incoming,outgoing,length,beam){
  const L=length/2,B=beam/2,R2=L*L+B*B;
  const start=incoming*rad,turn=wrap(outgoing-incoming)*rad;
  const middle=start+turn/2,half=Math.abs(turn)/2+1e-10;
  const inside=h=>Math.abs(Math.atan2(Math.sin(h-middle),Math.cos(h-middle)))<=half;
  const endpoint=(x,y)=>{
    const r=Math.hypot(x,y);
    if(r*r>R2+1e-8)return false;
    if(r<=Math.min(L,B))return true;
    const b=Math.atan2(x,y);
    // Offset from bow modulo 180 degrees. Feasible when
    // acos(min(L/r,1)) <= abs(offset) <= asin(min(B/r,1)).
    const lo=Math.acos(clamp(L/r)),hi=Math.asin(clamp(B/r));
    for(const h of [b,b+Math.PI])
      if(inside(h-lo)||inside(h+lo)||inside(h-hi)||inside(h+hi))return true;
    return false;
  };
  const corner=Math.atan2(B,L);
  const onArc=(x,y)=>{
    const b=Math.atan2(x,y);
    return inside(b-corner)||inside(b+corner)||inside(b+Math.PI-corner)||inside(b+Math.PI+corner);
  };
  let pose=false,swept=false;
  for(const edge of edges){
    if(intersects(edge,start,L,B)||intersects(edge,start+turn,L,B)){pose=true;break;}
    if(!turn||swept)continue;
    const [x,y,u,v]=edge;
    if(endpoint(x,y)||endpoint(u,v)){swept=true;continue;}
    const dx=u-x,dy=v-y,sq=dx*dx+dy*dy;
    if(!sq)continue;
    const t=-(x*dx+y*dy)/sq;
    const d2=R2-(x+t*dx)**2-(y+t*dy)**2;
    if(d2< -1e-8)continue;
    const dt=Math.sqrt(Math.max(0,d2)/sq);
    for(const f of [t-dt,t+dt])
      if(f>=-1e-10&&f<=1+1e-10&&onArc(x+dx*f,y+dy*f))swept=true;
  }
  return {pose,turnOnly:swept&&!pose};
}

export function auditRoute(r,pack){
  const track=chart(r),{points,stages}=track,base=initial(track);
  const ships=fleet(groupFor(r));
  const radius=1+Math.max(...ships.map(s=>Math.hypot(s.length,s.beam)/2));
  const maxBeam=Math.max(...ships.map(s=>s.beam));
  const edges=points.map(p=>localEdges(pack,p,radius));
  const onLand=points.map(p=>isLand(p.lon,p.lat));
  // A negative maximum beam test also rules out contact by every smaller beam.
  const checks=points.map((p,i)=>{
    if(!i)return null;
    const a=points[i-1],center=onLand[i-1]||onLand[i]||shoreCrosses(a,p,0);
    const broad=center||shoreCrosses(a,p,maxBeam/2);
    const hits=new Map([[maxBeam,broad]]);
    return {center,cross(beam){
      if(!broad||center)return center;
      if(!hits.has(beam))hits.set(beam,shoreCrosses(a,p,beam/2));
      return hits.get(beam);
    }};
  });
  const all=[],issues=[];
  for(const ship of ships){
    if(!(ship.length>0&&ship.beam>0&&ship.id))throw Error('Invalid vessel '+JSON.stringify(ship));
    const option={...base,ship},lim=limits(option,track);
    // Check selectable sublegs even when the whole trip is unavailable.
    const legs=new Set();
    for(let j=1;j<stages.length;j++){
      const sub=limits({...option,start:j-1,end:j},track);
      if(sub.error||sub.end!==j)continue;
      for(let i=1;i<points.length;i++)if(points[i-1].at>=stages[j-1].at&&points[i].at<=stages[j].at)legs.add(i);
    }
    const row={region:r.region,id:r.id,name:r.name,ship:ship.id,length:ship.length,beam:ship.beam,
      standard:base.ship.id===ship.id,widest:false,legs:legs.size,total:points.length-1,
      full:!lim.error&&lim.end===base.end,restriction:lim.error||lim.note||'',
      centre:0,width:0,pose:0,turnOnly:0};
    all.push(row);
    const add=(type,i)=>{
      row[type]++;
      const p=points[i],a=points[i-1],straight=type==='centre'||type==='width';
      issues.push({id:r.id,ship:ship.id,type,index:i,fromLon:straight?a.lon:'',fromLat:straight?a.lat:'',
        lon:p.lon,lat:p.lat,stage:p.segment,named:p.name||'',turn:straight||!legs.has(i)||!legs.has(i+1)?'':round(wrap(p.heading-a.heading))});
    };
    for(let i=0;i<points.length;i++){
      const before=legs.has(i),after=legs.has(i+1);
      if(!before&&!after)continue;
      if(before){
        if(checks[i].center)add('centre',i);
        if(checks[i].cross(ship.beam))add('width',i);
      }
      const h=before?points[i-1].heading:points[i].heading;
      const res=sweptBox(edges[i],h,after?points[i].heading:h,ship.length,ship.beam);
      if(res.pose||onLand[i])add('pose',i);
      else if(res.turnOnly)add('turnOnly',i);
    }
  }
  const largest=Math.max(...all.filter(r=>r.legs).map(r=>r.beam));
  for(const row of all)row.widest=row.legs>0&&row.beam===largest;
  return {all,issues};
}

export async function audit(selected=routes){
  const pairs=[],issues=[];
  for(const region of Object.keys(notes)){
    const matches=selected.filter(r=>r.region===region);
    if(!matches.length)continue;
    const pack=await loadLand(region,id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64'),{[region]:region});
    for(const route of matches){
      const run=auditRoute(route,pack);
      pairs.push(...run.all);
      issues.push(...run.issues);
    }
  }
  const active=pairs.filter(r=>r.legs),bad=r=>r.width||r.pose||r.turnOnly;
  const summarize=rows=>({
    routes:new Set(rows.map(r=>r.id)).size,combinations:rows.length,
    affectedRoutes:new Set(rows.filter(bad).map(r=>r.id)).size,affectedPairs:rows.filter(bad).length,
    ...Object.fromEntries(['legs','centre','width','pose','turnOnly'].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]))
  });
  const summary={all:summarize(active),standard:summarize(active.filter(r=>r.standard)),
    widest:summarize(active.filter(r=>r.widest)),excluded:pairs.length-active.length,
    partial:active.filter(r=>!r.full).length};
  if(summary.all.routes!==selected.length)throw Error('Missing routes');
  return {pairs,issues,summary};
}

const quote=s=>'"'+String(s).replaceAll('"','""')+'"';
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const {pairs,issues,summary}=await audit();
  if(process.argv[2]){
    const dir=resolve(process.argv[2]);
    mkdirSync(dir,{recursive:true});
    for(const [file,rows] of Object.entries({pairs,issues})){
      const csv=rows.length?[Object.keys(rows[0]),...rows.map(o=>Object.values(o))].map(a=>a.map(quote).join(',')).join('\r\n'):'';
      writeFileSync(join(dir,file+'.csv'),'\uFEFF'+csv+'\r\n');
    }
    writeFileSync(join(dir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  }
  console.log(JSON.stringify(summary,null,2));
}

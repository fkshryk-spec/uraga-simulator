import {tilesFor} from '#roof-data';
import {readPack} from './area-loader.js';

// Inner tiles contain the local stock. Beyond that keep only major roofs
// and chimneys; the Tokyo skyline is visible farther across the bay.
function layer(kind,row,tank){
  if(kind==='tokyo')return row[0]>=90?2:row[0]>=32?1:0;
  if(tank||row[0]>=11)return 1;
  let area=0;
  for(let i=3,j=row.length-2;i<row.length;j=i,i+=2)area+=row[j]*row[i+1]-row[j+1]*row[i];
  return Number(Math.abs(area)>=8*330);
}
const normal=[3900,7900,13000],reduced=[1100,3300,4250];
const gap=(a,b,side)=>Math.max(0,Math.abs(a-b)-side/2);
const distance=(p,t)=>Math.hypot(gap(p.x,t.x,t.side),gap(p.z,t.z,t.side));

export function roofStream(kind,group,build){
  const entries=tilesFor(kind).map(meta=>({meta,parts:[],range:Infinity}));
  group.userData.roofFootprints=()=>entries.filter(e=>e.data).map(e=>e.meta);
  if(kind==='bay')kind='tokyo';
  let x=Infinity,z=Infinity,prevPlan,prevLow,active=false,dirty=false,requests=0;
  let queue=[],waiting=[],version=0;
  const siteTanks=new Set();
  function clear(part){
    if(!part.mesh)return;
    group.remove(part.mesh);
    part.mesh.geometry.dispose();
    part.mesh=null;
  }
  function release(e){
    e.requestId=null;
    for(const part of e.parts)clear(part);
    if(e.data)for(const i of e.data.tanks)siteTanks.delete(e.data.rows[i]);
    e.data=null;e.parts=[];e.failed=false;
  }
  function receive(e,data){
    e.data=data;
    // Keep the survey attached to the same row through filtering and binning.
    for(const [i,v,f] of data.lod2??[])data.rows[i].lod2=[v,f];
    for(const i of data.tanks)siteTanks.add(data.rows[i]);
    const bins=new Map(),side=950;
    for(const row of data.rows){
      const ix=Math.floor(row[1]/side),iz=Math.floor(row[2]/side);
      const level=layer(kind,row,siteTanks.has(row)),key=(ix*4096+iz)*3+level;
      let part=bins.get(key);
      const corners=(row.length-3)/2;
      if(!part||part.rows.length>=112||part.corners+corners>640){
        part={x:(ix+.5)*side,z:(iz+.5)*side,side,level,rows:[],corners:0};
        e.parts.push(part);bins.set(key,part);
      }
      part.rows.push(row);part.corners+=corners;
    }
    dirty=true;version++;
  }
  function launch(e){
    if(e.meta.rows){receive(e,e.meta);return;}
    const requestId=e.requestId={};
    requests++;
    readPack(e.meta).then(data=>{
      if(e.requestId===requestId)receive(e,data);
    }).catch(()=>{if(e.requestId===requestId)e.failed=true;}).finally(()=>{
      if(e.requestId===requestId)e.requestId=null;
      requests--;dirty=true;
    });
  }
  function rows(){
    return entries.flatMap(e=>e.data?.rows??[]);
  }
  function update(boat,plan,low,on,until){
    if(!on&&!active)return false;
    const starting=on&&!active;
    if(active!==on||low!==prevLow||plan!==prevPlan||Math.hypot(boat.x-x,boat.z-z)>90){
      prevPlan=plan;active=on;({x,z}=boat);
      const reach=low?reduced:normal;
      waiting=[];
      for(const e of entries){
        e.range=distance(boat,e.meta);
        if(low!==prevLow)for(const part of e.parts)clear(part);
        const far=kind==='tokyo'&&e.meta.max>=90?2:1;
        const wanted=on&&e.range<=reach[far];
        if(!wanted){if(e.requestId||e.data||e.failed){release(e);version++;}}
        else if(!e.data&&!e.requestId&&!e.failed)waiting.push(e);
      }
      waiting.sort((a,b)=>b.range-a.range);
      dirty=true;
    }
    prevLow=low;
    for(let i=0;waiting.length&&requests<4&&i<4;i++)launch(waiting.pop());
    if(starting&&(dirty||requests))return true;
    if(dirty){
      dirty=false;queue=[];
      const reach=low?reduced:normal;
      for(const e of entries)for(const part of e.parts){
        part.range=distance(boat,part);
        const detailed=!low&&!plan&&part.range<3400;
        const wanted=part.range<reach[part.level]&&(!plan||part.level>0);
        if(!wanted||part.detailed!==detailed)clear(part);
        if(wanted&&!part.mesh){part.detailed=detailed;queue.push(part);}
      }
      queue.sort((a,b)=>b.range-a.range||a.level-b.level);
      group.userData.roofTiles=entries.filter(e=>e.data).length;
    }
    for(let i=0;queue.length&&i<(low?1:3)&&performance.now()<until;i++){
      const part=queue.pop();
      part.mesh=build(part.rows,part.detailed,siteTanks);
      part.mesh.layers.enable(12);
      group.add(part.mesh);
    }
    return !!(requests||queue.length||waiting.length);
  }
  return {update,rows,get version(){return version;}};
}

import * as T from 'three';
import {project} from './coordinates.js';
import {kurushimaTracks} from './kurushima.js';

// Project the same recommended branch onto all renderers. Never direct a
// boat already in the other passage across Uma-shima or back into traffic.
const branches=Object.fromEntries(Object.entries(kurushimaTracks).map(([k,p])=>
  [k,p.map(q=>project(...q))]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function guideTrack(v,guide){
  if(!v?.inKuru||v.tide.noGuide||v.tide.warning)return null;
  if(v.westPath)return guide?.path??v.path;
  const p=branches[v.tide.required];
  return v.travel==='east'?p:p.slice().reverse();
}
function ahead(b,p){
  let best=Infinity,start=0,f=0;
  for(let i=1;i<p.length;i++){
    const a=p[i-1],dx=p[i].x-a.x,dz=p[i].z-a.z;
    const t=clamp(((b.x-a.x)*dx+(b.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const d=Math.hypot(b.x-a.x-dx*t,b.z-a.z-dz*t);
    if(d<best){best=d;start=i;f=t;}
  }
  let run=0;
  const path=[];
  for(let i=start;i<p.length;i++){
    const a=p[i-1],q=p[i],l=Math.hypot(q.x-a.x,q.z-a.z);
    if(i===start)run=-l*f;
    path.push({a,q,l,run});run+=l;
  }
  return d=>{
    const seg=path.find(s=>s.run+s.l>=d);
    if(!seg)return null;
    const {a,q,l,run}=seg,t=(d-run)/l;
    return {x:a.x+(q.x-a.x)*t,z:a.z+(q.z-a.z)*t};
  };
}

export function makeChannelGuide(){
  let host,tag,arrows;
  function init(){
    host=document.createElement('div');host.className='channelGuide';
    tag=document.createElement('div');tag.className='channelTag';host.append(tag);
    arrows=Array.from({length:10},()=>{
      const arrow=document.createElement('i');host.append(arrow);return arrow;
    });
    document.getElementById('labels').append(host);
  }
  return function guide(sim,camera,canvas,en,clean,plan,course){
    const v=sim.west;
    if(!v?.inKuru||v.tide.handoff||clean||sim.freeSailing||sim.hideRoutes){
      if(host)host.hidden=true;
      return;
    }
    if(!host)init();
    const k=v.tide,track=guideTrack(v,course),pick=track&&ahead(sim.own,track);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const screen=p=>{
      if(!p)return null;
      const q=new T.Vector3(p.x,2,p.z).project(camera);
      if(q.z>1||q.z< -1)return null;
      return {x:(q.x+1)*w/2,y:(1-q.y)*h/2};
    };
    const goal=pick&&pick(plan?3400:1460);
    host.hidden=!k.warning&&!goal&&!pick?.(240);
    if(host.hidden)return;
    const tr=(ja,eng)=>en?eng:ja;
    const water=k.required==='middle'?tr('中水道','Middle'):tr('西水道','West');
    const flow=k.flow==='N'?tr('北流','N current'):tr('南流','S current');
    const way=k.hashihama?tr('波止浜出入','Hashihama'):k.continuing?tr('転流・継続','Stay in channel'):k.against?tr('逆潮','Against'):tr('順潮','With');
    const text=k.warning?tr('水道違い　推奨は','Off route · ')+water+tr('　航行継続可',' · Continue'):
      flow+' · '+way+'　'+water+(k.channel?'':tr('へ',''));
    if(tag.textContent!==text)tag.textContent=text;
    tag.classList.toggle('wrong',k.warning);
    const target=screen(goal||(pick&&pick(240)));
    const x=clamp(target?.x??w/2,w*.31,w*.69);
    tag.style.left=x+'px';tag.style.top=clamp((target?.y??h*.38)-64,h*.17,h*.39)+'px';
    let last=null;
    const distances=plan?[600,1400,2200,3000,3800,4600,5400,6200,7000,7800]:
      [205,295,410,560,760,1040,1450,2010,2750,3690];
    for(const [i,el] of arrows.entries()){
      const d=distances[i],p=pick&&screen(pick(d)),q=pick&&screen(pick(d+50));
      const size=plan?24:clamp(1550/Math.sqrt(d)*.46,14,46);
      el.hidden=!p||!q||p.x<0||p.x>w||p.y<0||p.y>h||
        (last&&Math.hypot(last.x-p.x,last.y-p.y)<size*.72);
      if(el.hidden)continue;
      el.style.transform='translate('+p.x+'px,'+p.y+'px) rotate('+Math.atan2(q.x-p.x,p.y-q.y)+'rad) scale('+size/40+')';
      last=p;
    }
  };
}

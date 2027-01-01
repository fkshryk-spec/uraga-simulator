// Loaded through the simulator's integrity-checked model loader, only on opt-in.
import {names,gear,region,localGrounds,advance,distance,localToWorld,sharedGear,fitTrawl} from './fishery-grounds.js';
import {initStock,updateStock,schoolText} from './fishery-stock.js';
import {fishingMeshes} from './fishery-meshes.js';

function mapGear(ctx,f,p,deep){
  const screen=xy=>{const q=localToWorld(p,xy);return [f.x(q),f.y(q)];};
  const line=(points,fill)=>{
    ctx.beginPath();
    for(let i=0;i<points.length;i++){
      const [x,y]=screen(points[i]);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    }
    if(fill)ctx.fill();
    ctx.stroke();
  };
  const g=p.g;
  ctx.save();
  ctx.lineWidth=1.7;ctx.strokeStyle='#c17a15';ctx.fillStyle='#ffa84936';
  ctx.setLineDash([4,3]);
  if(g.ring.length)line(g.ring,true);
  for(const path of g.paths)line(path,false);
  ctx.setLineDash([]);
  for(const xy of g.buoys){
    const [x,y]=screen(xy);
    ctx.beginPath();ctx.arc(x,y,2.2,0,Math.PI*2);ctx.fillStyle='#ffcd63';ctx.fill();ctx.stroke();
  }
  for(const b of g.boats){
    const [x,y]=screen([b.x,b.z]);ctx.save();ctx.translate(x,y);ctx.rotate(p.h+(b.heading||0));
    ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(3,4);ctx.lineTo(-3,4);ctx.closePath();ctx.fillStyle='#bc5806';ctx.fill();ctx.restore();
  }
  if(deep&&p.school){
    const [x,y]=screen([p.school.x,p.school.z]);
    ctx.fillStyle='#006c8244';ctx.beginPath();ctx.arc(x,y,Math.max(3,f.m*p.school.radius),0,Math.PI*2);ctx.fill();
  }
  if(f.full){
    const [x,y]=screen([0,0]);
    const title=(f.en?(p.mine?'Own · ':'Est · '):(p.mine?'自船・':'推定・'))+names[g.method][+!!f.en];
    ctx.font='600 12px sans-serif';const w=ctx.measureText(title).width+10;
    ctx.fillStyle='#172c3fd9';ctx.fillRect(x-w/2,y-25,w,17);
    ctx.textAlign='center';ctx.fillStyle='#ffe2a5';ctx.fillText(title,x,y-12);
    if(deep&&p.school&&f.m>.33){
      const line=(f.en?'Est. ':'推定 ')+schoolText(p,f.en,true),width=ctx.measureText(line).width+10;
      ctx.fillStyle='#0e4354e0';ctx.fillRect(x-width/2,y-43,width,17);ctx.fillStyle='#c3fffa';ctx.fillText(line,x,y-30);
    }
  }
  ctx.restore();
}
export function fisheryLayer(T,{scene}){
  const root=new T.Group();root.name='Estimated coastal fisheries';
  let around,site,own,method,area,night,mode,built=[],peers=[],snagSince=null,snagUntil=-1;
  const risk=q=>{
    let best=Infinity;
    for(const a of around??[])if(!a.mine)best=Math.min(best,distance(a,q));
    for(const a of peers)best=Math.min(best,distance(a,q));
    return best;
  };
  function clear(){
    built.forEach(v=>v.release());built=[];root.clear();root.removeFromParent();around=null;site=null;own=null;
    peers=[];snagSince=null;snagUntil=-1;
  }
  function draw(s,cfg){
    const b=s.own,r=region(cfg.position),dark=cfg.day<.3;
    const out={time:s.time,notice:'',share:null,risk};
    const sample=cfg.depth?(p,xy)=>cfg.depth(localToWorld(p,xy)):null;
    const refresh=!around||r!==area||night!==dark||Math.hypot(b.x-site.x,b.z-site.z)>1650;
    if(refresh||cfg.mode!==mode||cfg.method!==method){
      if(refresh){
        clear();area=r;night=dark;site={x:b.x,z:b.z};
        around=localGrounds(s,cfg.position,dark,sample);
        scene.add(root);
      }else{
        built.forEach(v=>v.release());
        if(own)around.pop();
      }
      if(refresh||method!==cfg.method){
        method=cfg.method;
        own=method?{g:gear(method),mine:true,start:s.time,x:b.x,z:b.z,h:b.heading}:null;
        if(own){fitTrawl(own,sample);initStock(own,area,s,sample);}
      }
      mode=cfg.mode;
      if(own)around.push(own);
      built=around.map(p=>fishingMeshes(T,root,p,cfg.makeBoat,mode,night));
    }
    let closest=Infinity,nearest=null,gap=Infinity,fouling=false;
    const warningRange=Math.max(90,Math.min(220,b.spec.length*.8)),buffer=Math.max(3,b.spec.beam*.5);
    function warn(d,method,peer){
      if(!(d<closest&&d<warningRange))return;
      closest=d;
      const name=names[method][+!!cfg.en],critical=d<=buffer;
      out.notice=(cfg.en?(peer?'Shared · ':'Estimated · ')+name+' · '+(critical?'Within gear zone':'Gear nearby'):
        (peer?'共有・':'推定・')+name+'　'+(critical?'漁具範囲内':'漁具に注意'))+'　'+Math.round(d)+' m';
    }
    if(own){
      Object.assign(own,{x:b.x,z:b.z,h:b.heading,moving:Math.abs(b.speed)>.1});
      updateStock(own,s,Math.abs(b.speed)>3);
      out.share=sharedGear(own.g,own.h);
    }
    for(let i=0;i<around.length;i++){
      const p=around[i];
      if(!p.mine&&s.time!==p.last){advance(p,s);p.last=s.time;}
      const d=distance(p,b);
      if(!p.mine){
        warn(d,p.g.method,false);
        if(d<gap){nearest=p;gap=d;}
        if(d<=buffer&&['gill','set','drift','longline','pots','purse'].includes(p.g.method)&&Math.abs(b.speed)>.2)fouling=true;
      }
      if(p.g.method==='trawl'&&(!p.bedAt||s.time-p.bedAt>=3)){fitTrawl(p,sample);p.bedAt=s.time;}
      built[i].update(s.time,d);
    }
    if(fouling){
      snagSince??=s.time;
      if(s.time-snagSince>.7)snagUntil=s.time+12;
    }else snagSince=null;
    peers=[];
    for(const peer of s.ghosts??[]){
      const share=peer.fisheryShare;
      if(!share?.deployed||!Object.hasOwn(names,share.method)||!Number.isFinite(peer.heading))continue;
      if(Math.hypot(peer.x-b.x,peer.z-b.z)>share.range+1300)continue;
      const contact={x:peer.x,z:peer.z,h:peer.heading,g:gear(share.method)};
      peers.push(contact);warn(distance(contact,b),share.method,true);
    }
    if(s.time<snagUntil)out.notice=cfg.en?'Simulated entanglement · check propulsion':'模擬絡網・推進器に注意';
    const focus=own||nearest;
    out.stock=focus?(cfg.en?(own?'Own simulation':'Nearby estimate'):(own?'自船の模擬操業・推定':'最寄りの操業・推定'))+' · '+
      names[focus.g.method][+!!cfg.en]+' · '+schoolText(focus,cfg.en):'';
    return out;
  }
  return {
    choices(en){return [['',en?'Not fishing':'操業なし'],...Object.entries(names).filter(([k])=>k!=='raft'&&k!=='set').map(([k,row])=>[k,row[+!!en]])];},
    draw,
    chart(ctx,f){if(mode!=='off')for(const p of around??[])mapGear(ctx,f,p,mode==='depth');},
    stop:clear,dispose:clear
  };
}

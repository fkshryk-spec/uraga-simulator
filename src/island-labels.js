import {unproject,project} from './coordinates.js';
import {foreign} from './passage-rules.js';

// Local indices are display priorities, never assertions of island status.
export function islandRank(p){
  return p.area>=15?4:p.inhabited?3:p.port?2:p.light||p.area>=1?1:0;
}
export function islandNamesAllowed(sim){
  return !!sim?.own&&!sim.cover&&!sim.atPark&&!sim.syowa&&sim.mode!=='syowa'&&
    !foreign(sim.mode)&&!foreign(sim.own.chartKey);
}
// Reuse the current chart's projection, in particular where chart planes
// overlap (Izu, Ryukyu, ...). Empty lazy-load results must not be permanent.
export function islandQuery(nearby){
  let last,rows=[];
  return (sim,centre,km,level,local=sim.west?.route?.chart?.toLocal??project)=>{
    if(!level||!(km>0)||!islandNamesAllowed(sim))return [];
    const margin=Math.min(1500,Math.max(90,km*55)),now=performance.now();
    if(last&&sim===last.sim&&local===last.local&&level===last.level&&
      Math.abs(km-last.km)*1000<margin*.4&&Math.hypot(centre.x-last.x,centre.z-last.z)<margin*.5&&
      (rows.length||now-last.time<300))return rows;
    last={sim,local,level,x:centre.x,z:centre.z,time:now,km};
    const {lon,lat}=unproject(centre);
    rows=[];
    if(!(lon>=120&&lon<=156&&lat>=19&&lat<=47))return rows;
    const bounds=sim.west?.geography?.bounds;
    for(const row of nearby(lon,lat,km+margin/1000)??[]){
      if(!Number.isFinite(row.lon)||!Number.isFinite(row.lat))continue;
      const p=local(row.lon,row.lat);
      if(!Number.isFinite(p?.x)||!Number.isFinite(p.z))continue;
      if(bounds&&(p.x<bounds[0]||p.x>bounds[2]||p.z<bounds[1]||p.z>bounds[3]))continue;
      const dist=Math.hypot(p.x-centre.x,p.z-centre.z)/1000,rank=islandRank(row);
      const scale=[0,.58,1,1.65][level]??1;
      if(dist>km+margin/1000||Math.max(.5*km,dist)>[5,16,31,65,400][rank]*scale)continue;
      rows.push({p,row,rank,dist});
    }
    return rows.sort((a,b)=>b.rank-a.rank||a.dist-b.dist);
  };
}

export function chartIslands(ctx,sim,f,reserve,query,level,title){
  const {w,h,m,cx,cz,local,colors:c,en}=f;
  const hits=[],limit=[0,4,10,20][level];
  if(!limit||!f.layers.names)return hits;
  const km=Math.min(290,Math.hypot(w,h)/m/2000);
  ctx.save();ctx.font='bold 12px "Yu Gothic UI",sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
  for(const {p,row} of query(sim,{x:cx,z:cz},km,level,local)){
    const x=Math.round(f.x(p)),y=Math.round(f.y(p)),name=title(row,en);
    if(!name||x<15||x>w-15||y<16||y>h-16)continue;
    const dx=Math.max(19,ctx.measureText(name).width*.5+6),dy=13;
    if(x-dx<9||x+dx>w-10)continue;
    const cy=[y,y-28,y+28].find(b=>b>32&&b<h-24&&!(x-dx<68&&b<260)&&
      !(x+dx>w-75&&b<87)&&!(x-dx<200&&b>h-69)&&reserve(x,b,dx+4,dy+3));
    if(cy===undefined)continue;
    if(cy!==y){ctx.strokeStyle=c.muted;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,cy);ctx.stroke();}
    ctx.strokeStyle=c.halo;ctx.lineWidth=4;ctx.strokeText(name,x,cy);
    ctx.fillStyle=c.trail;ctx.fillText(name,x,cy);ctx.fillRect(x-dx+4,cy+8,dx*2-8,1);
    hits.push({x,y:cy,dx,dy,row});
    if(hits.length>=limit)break;
  }
  ctx.restore();return hits;
}

export function islandMarkers(layer,{islandLevel,nearbyIslands,islandTitle,openIsland}){
  const query=islandQuery(nearbyIslands),tags=[];
  function button(){
    const el=document.createElement('button');
    el.className='landmark islandLabel';el.type='button';
    el.style.cssText='pointer-events:auto;touch-action:manipulation;color:#d1ffeb;background:#113934df;border:1px solid #b7f4d681;font-size:12px;max-width:150px;min-height:26px;cursor:pointer';
    el.onclick=event=>{event.stopPropagation();if(!el.hidden&&islandLevel())openIsland(el.row,el.en);};
    layer.append(el);tags.push(el);return el;
  }
  function hide(start=0){for(let i=start;i<tags.length;i++)tags[i].hidden=true;}
  function draw(sim,vector,vp,{w,h,drawn,rects,blocked,bottom,en,bow,plan,camera,visibility,candidates,marks}){
    const level=islandLevel();
    if(!level||!islandNamesAllowed(sim)){hide();return;}
    const centre=plan?camera.position:sim.own;
    const km=plan?Math.min(96,Math.max(8,camera.position.y*.0016)):Math.min(22,visibility/1000);
    const nearby=query(sim,centre,km,level);
    if(!nearby.length){hide();return;}
    const compact=w<760||h<530,limit=[0,2,compact?3:6,compact?5:10][level],avoid=[];
    const screen=(p,alt)=>vector.set(p.x,alt,p.z).applyMatrix4(vp);
    function protect(p,alt,pad){
      screen(p,alt);
      if(vector.z<=0||vector.z>1||Math.abs(vector.x)>1.4||Math.abs(vector.y)>1.2)return;
      avoid.push({x:(1+vector.x)*w/2,y:(1-vector.y)*h/2,pad});
    }
    protect(sim.own,0,plan?24:52);
    for(const t of candidates)protect(t,t.spec.length*.06,21);
    for(const p of marks)if(Math.abs(p.x-centre.x)<km*1000&&Math.abs(p.z-centre.z)<km*1000)protect(p,4,14);
    let used=0;
    for(const {p,row} of nearby){
      screen(p,5);
      if(!(vector.z>0&&vector.z<1))continue;
      const x=Math.round((1+vector.x)*w/2),y=Math.round((1-vector.y)*h/2),cy=y-25;
      if(x<80||x>w-80||cy<(compact?80:100)||y>Math.min(h-48,bottom-24)||blocked(x,cy)||
        (!plan&&Math.abs(x-w*.5)<w*(bow?.07:.17)&&cy>h*.38)||
        drawn.some(d=>Math.abs(d.x-x)<155&&Math.abs(d.y-cy)<42)||
        rects.some(d=>Math.abs(d.x-x)<185&&Math.abs(d.y-cy)<d.dh+26)||
        avoid.some(d=>Math.abs(d.x-x)<76+d.pad&&Math.abs(d.y-cy)<14+d.pad))continue;
      const name=islandTitle(row,en);if(!name)continue;
      const el=tags[used++]??button();
      el.row=row;el.en=en;
      const short=name.length>(en?17:9)?name.slice(0,en?16:8)+'…':name;
      if(el.textContent!==short)el.textContent=short;
      if(el.title!==name){el.title=name;el.setAttribute('aria-label',name);}
      el.dataset.island=row.id;
      el.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)';
      el.hidden=false;drawn.push({x,y:cy});
      if(used>=limit)break;
    }
    hide(used);
  }
  return {draw,hide,dispose:()=>tags.splice(0).forEach(t=>t.remove())};
}

import {bisanOverlays} from './bisan-rules.js';
import {inBisanArea} from './bisan-geometry.js';

// Draw the exercise layers separately so the symbols share the regular
// chart's label collision list. The two nearby Mitsugoshima displays use
// one callout on all but very large scales.
export function drawBisan(ctx,sim,en,{x,y,w,h,m,full,line,label,callout}){
  if(m<.004||!full&&!inBisanArea(sim.own))return;
  const {lines,stations,inner,limited,axes}=bisanOverlays(sim,en);
  if(!inner)return;
  const visible=p=>x(p)>0&&x(p)<w&&y(p)>0&&y(p)<h;
  const midpoint=points=>({x:(points[0].x+points.at(-1).x)/2,z:(points[0].z+points.at(-1).z)/2});
  const innerLabel=inner.find((p,i)=>i>0&&i<8&&visible(p));
  ctx.save();
  line(inner,'#ff7364',1.4,[],true);
  if(m>.005)for(const axis of axes)line(axis,'#6de5fcaa',.95,[4,4]);
  for(const ring of limited){
    line(ring,'transparent',1,[],true);
    ctx.fillStyle='#ffc95d31';ctx.fill();
  }
  for(const l of lines){
    if(l.kind==='cross'){
      if(m<.009)continue;
      line(l.points,'#ff91b7',1,[3,3],true);
      ctx.fillStyle='#ff237d54';ctx.fill();
      if(m>.018){
        const p=midpoint([l.points[0],l.points[2]]);
        label(x(p),y(p)+4,'×','#ffbad6',14);
      }
      continue;
    }
    if(l.kind==='report'&&m<.009)continue;
    const p=l.points.length===3?l.points[1]:midpoint(l.points);
    const gate=l.kind==='limit',color=gate?'#ffd46f':'#b3b0ff';
    line(l.points,color,gate?2:1.25,gate?[5,2]:[3,4]);
    if(visible(p)&&(full||m>.018)){
      const text=l.label+(l.estimated?'≈':'');
      for(const dy of [-11,19,-28])if(callout(x(p),y(p),x(p)+8,y(p)+dy,text,color,full?12:10))break;
    }
  }
  if(innerLabel&&(full||m>.025))callout(x(innerLabel),y(innerLabel),x(innerLabel)+35,y(innerLabel)-22,
    en?'Mizushima inner channel':'水島港内航路','#ffbeb0',full?13:10);
  let marked=false;
  for(const [i,p] of stations.entries()){
    if(!visible(p))continue;
    if(i===2&&visible(stations[1])&&m<.22)continue;
    const a=x(p),b=y(p),color='#ffec99',tag=p.code==='Xf'?'X…':p.code;
    ctx.fillStyle='#0e2033';ctx.fillRect(a-6,b-7,12,14);
    ctx.strokeStyle=color;ctx.lineWidth=1.2;ctx.strokeRect(a-6,b-7,12,14);
    label(a,b+4,p.display||'·',color,12);
    marked=true;
    if(full||m>.018)for(const dy of [-18,24,-36,39]){
      if(callout(a,b,a+32,b+dy,p.name+(en?' VTS':'信号所')+(tag?' '+tag:''),color,full?12:10))break;
    }
  }
  if(full&&w>440&&(marked||stations.some(visible)||lines.some(l=>l.points.some(visible)))){
    const text=en?'Gold · 12 kt STW   × No crossing   Violet · Report   ≈ Estimated   VTS exercise':
      '金色 12kt（対水）　× 横断禁止　紫 位置通報線　≈ 推定　管制は演習';
    ctx.font='bold 12px sans-serif';
    const width=Math.min(w-16,ctx.measureText(text).width+26);
    ctx.fillStyle='#081f32eb';ctx.fillRect((w-width)/2,4,width,22);
    label(w/2,19,text,'#fff0ba',w<600?10:12);
  }
  ctx.restore();
}

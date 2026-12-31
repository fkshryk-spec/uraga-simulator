// Local extracts only. Publication never changes traffic, permissions or collision tests.
import {notices} from './notice-data.js';
import {project} from './coordinates.js';
import {sunPosition} from './globe-geo.js';

const kinds={
  fireworks:['花火','Fireworks','#ac387e'],works:['工事・作業','Works','#b55d09'],
  restricted:['航泊禁止','Prohibited area','#b52f26'],unlit:['標識消灯','Aid unlit','#773caf'],
  shoal:['浅所','Shoal','#825405'],obstacle:['水中障害物','Obstruction','#ad362d']
};
const checkedThrough=Date.parse('2027-01-01T00:00:00+09:00');
const warningM=926; // Game preference: half a nautical mile beyond the reported perimeter.
const rad=Math.PI/180;
const clock=t=>new Date(t+32400000).toISOString().slice(0,16).replace('T',' ');
export function prepareNotice(n){
  if(!kinds[n.kind]||!n.points?.length||(n.points.length===2&&!n.openLine)||(n.openLine&&n.points.length<2)||
     n.points.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>180||Math.abs(y)>90)||
     !Number.isFinite(n.radiusM)||n.radiusM<0||n.radiusM&&n.points.length>1)return null;
  const intervals=n.windows.map(([a,b])=>[Date.parse(a),b===null?Infinity:Date.parse(b)])
    .filter(([a,b])=>Number.isFinite(a)&&a<b);
  if(!intervals.length)return null;
  const vertices=n.points.map(p=>project(...p));
  const extent=vertices.reduce((r,p)=>Math.max(r,Math.hypot(p.x-vertices[0].x,p.z-vertices[0].z)),n.radiusM);
  return {...n,vertices,intervals,extent};
}
const catalogue=notices.map(prepareNotice).filter(Boolean);
function lit(n,ms){
  if(!n.daylightOnly)return true;
  const [x,y,z]=sunPosition(ms),[lon,lat]=n.points[0].map(a=>a*rad);
  return Math.cos(lat)*(x*Math.sin(lon)+z*Math.cos(lon))+y*Math.sin(lat)>=Math.sin(-.833*rad);
}
export function noticeGap(n,p){
  const ring=n.vertices;
  if(ring.length===1)return Math.max(0,Math.hypot(p.x-ring[0].x,p.z-ring[0].z)-n.radiusM);
  let inside=false,best=Infinity,a=ring.at(-1);
  if(n.openLine)a=ring[0];
  for(const b of ring){
    const u=b.x-a.x,v=b.z-a.z,dx=p.x-a.x,dz=p.z-a.z;
    const t=Math.max(0,Math.min(1,(dx*u+dz*v)/(u*u+v*v||1)));
    best=Math.min(best,Math.hypot(dx-u*t,dz-v*t));
    if((a.z>p.z)!==(b.z>p.z)&&dx<dz*u/v)inside=!inside;
    a=b;
  }
  return inside&&!n.openLine?0:best;
}
export function activeNotices(ms,own,items=catalogue){
  const rows=[];
  for(const n of items){
    const window=n.intervals.find(([a,b])=>a<=ms&&ms<(Number.isFinite(b)?b:checkedThrough));
    if(!window||!lit(n,ms))continue;
    const gap=noticeGap(n,own);
    rows.push({n,window,gap,near:gap<=warningM});
  }
  return rows.sort((a,b)=>a.gap-b.gap);
}
const current=s=>s.west&&s.west.geography?.mode!=='bay'?[]:activeNotices(s.epoch+s.time*1000,s.own);
function ref(n,en){
  if(n.sourceType==='warning')return (en?'JCG 3 · Warning ':'三管区地域航行警報 ')+n.id;
  const [number,part]=n.id.split('-');
  return (en?'No. ':'第')+number+(en?'':'項')+(part?' / '+part:'');
}
const label=(n,en)=>ref(n,en)+' · '+(en?n.en:n.title);
const proximity=(r,en)=>r.gap<.01&&!r.n.openLine&&(r.n.radiusM||r.n.vertices.length>1)?(en?'In area':'区域内'):(en?'Nearby':'接近');
export function noticeHud(showChart){
  const button=document.createElement('button');
  button.id='marineAlert';button.type='button';button.hidden=true;
  document.body.appendChild(button);
  button.addEventListener('click',()=>showChart());
  return (sim,en,visible)=>{
    const first=visible&&current(sim)[0];
    button.hidden=!first?.near;
    if(button.hidden)return;
    const text=proximity(first,en)+'  ·  '+label(first.n,en)+'  ↗';
    if(text!==button.textContent)button.textContent=text;
  };
}
function showRows(box,rows,en){
  box.hidden=!rows.length;
  if(!rows.length){if(box.dataset.content){box.open=false;box.dataset.content='';box.replaceChildren();}return;}
  const key=JSON.stringify([en,...rows.map(({n,window,gap,near})=>[n.id,window[0],near,gap===0])]);
  if(key===box.dataset.content)return;
  box.dataset.content=key;
  const add=(tag,text)=>{
    const el=document.createElement(tag);
    el.textContent=text;box.appendChild(el);return el;
  };
  box.replaceChildren();
  const count=rows.length;
  add('summary',(rows[0].near?proximity(rows[0],en)+' · ':'')+
    (en?'Notices':'水路通報等')+' '+count+'  /  '+ref(rows[0].n,en));
  add('small',en?'Selected reports · simulation time · not live':'収録分のみ · ゲーム内日時 · 実況ではありません');
  add('small',en?'Adapted from Japan Coast Guard Hydrographic and Oceanographic Department publications':'海上保安庁海洋情報部・第三管区の資料を抜粋・加工');
  for(const r of rows){
    const {n,window:[a,b]}=r;
    const kind=kinds[n.kind][en?1:0];
    add('strong',label(n,en));
    add('small',n.sourceType==='warning'?(en?'JCG 3 · Local warning':'三管区地域航行警報'):(en?'JCG 3 · Notice to Mariners':'三管区水路通報'));
    add('span',kind+'  ·  '+(n.radiusM?(en?'Radius ':'半径 ')+n.radiusM+' m':
      n.openLine?(en?'Published line only':'公表線のみ'):n.vertices.length>1?(en?'Polygon':'多角形'):(en?'Point only':'地点のみ'))+
      (r.near?'  ·  '+proximity(r,en):''));
    add('span',clock(a)+' – '+(isFinite(b)?clock(b):(en?'end unknown':'終了未定'))+' JST');
    if(n.vertices.length===1){
      const [lon,lat]=n.points[0];
      add('small',lat.toFixed(6)+'° N  '+lon.toFixed(6)+'° E');
    }
    if(!isFinite(b))add('small',en?'Status at publication · shown through Dec 31, 2026 only':'発表時点の情報 · 表示は2026年12月31日まで。復旧・解消を示しません。');
    if(n.daylightOnly)add('small',en?'Sunrise to sunset (estimated)':'日出から日没まで（時刻は推算）');
    if(n.note)add('span',en?n.noteEn:n.note);
    const link=add('a',(en?'Issued ':'発表 ')+n.issueDate+(en?' · Source ↗':' · 原文 ↗'));
    link.href=n.source;link.target='_blank';link.rel='noopener noreferrer';
    if(n.warningSource){
      const early=add('a',en?'Earlier local warning ↗':'先行する地域航行警報 ↗');
      early.href=n.warningSource;early.target='_blank';early.rel='noopener noreferrer';
    }
  }
}
export function drawNotices(ctx,s,f,box,en,enabled){
  const list=[];
  if(enabled)for(const r of current(s)){
    const {n}=r,pt=n.vertices[0],u=f.x(pt),v=f.y(pt),radius=n.extent*f.m;
    if(u+radius<0||u-radius>f.w||v+radius<0||v-radius>f.h){
      if(r.near)list.push(r);
      continue;
    }
    list.push(r);
    const color=kinds[n.kind][2];
    ctx.save();ctx.lineJoin='round';ctx.beginPath();
    if(n.vertices.length>1){
      ctx.moveTo(u,v);
      for(const p of n.vertices.slice(1))ctx.lineTo(f.x(p),f.y(p));
      if(!n.openLine)ctx.closePath();
    }else if(n.radiusM)ctx.arc(u,v,radius,0,Math.PI*2);
    else {ctx.moveTo(u-5,v-5);ctx.lineTo(u+5,v+5);ctx.moveTo(u-5,v+5);ctx.lineTo(u+5,v-5);}
    if(!n.openLine){ctx.fillStyle=color+'32';ctx.fill();}
    ctx.strokeStyle='#ffffffe5';ctx.lineWidth=4;ctx.stroke();
    ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash([5,3]);ctx.stroke();
    ctx.font='bold 12px sans-serif';
    const code=(n.sourceType==='warning'?'W':'#')+n.id,w=ctx.measureText(code).width+10;
    ctx.fillStyle=color;ctx.fillRect(u+6,v+7,w,18);
    ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(code,u+11,v+16);
    ctx.restore();
  }
  showRows(box,list,en);
}

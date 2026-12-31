// Notices are display-only. Publication never changes traffic, permissions or collision tests.
import {notices} from './notice-data.js';
import {regionalBulletins} from './regional-bulletins.js';
import {getWarnings,warningStatus} from './notice-refresh.js';
import {project,unproject} from './coordinates.js';
import {sunPosition} from './globe-geo.js';

const kinds={
  aid:['標識異常','Aid change','#773caf'],
  fireworks:['花火','Fireworks','#ac387e'],works:['工事・作業','Works','#b55d09'],
  restricted:['航泊禁止','Prohibited area','#b52f26'],unlit:['標識消灯','Aid unlit','#773caf'],
  shoal:['浅所','Shoal','#825405'],obstacle:['水中障害物','Obstruction','#ad362d']
};
const checkedThrough=Date.parse('2027-01-01T00:00:00+09:00');
const warningM=926; // Game preference: half a nautical mile beyond the reported perimeter.
const rad=Math.PI/180;
const clock=t=>new Date(t+32400000).toISOString().slice(0,16).replace('T',' ');
export function prepareNotice(n,local=project){
  if(!Object.hasOwn(kinds,n.kind)||!n.points?.length||(n.points.length===2&&!n.openLine)||(n.openLine&&n.points.length<2)||
     n.points.some(([x,y])=>!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>180||Math.abs(y)>90)||
     !Number.isFinite(n.radiusM)||n.radiusM<0||n.radiusM&&n.points.length>1)return null;
  const intervals=n.windows.map(([a,b])=>[Date.parse(a),b===null?Infinity:Date.parse(b)])
    .filter(([a,b])=>Number.isFinite(a)&&a<b);
  if(!intervals.length)return null;
  const vertices=n.points.map(p=>local(...p));
  const extent=vertices.reduce((r,p)=>Math.max(r,Math.hypot(p.x-vertices[0].x,p.z-vertices[0].z)),n.radiusM);
  return {...n,vertices,intervals,extent};
}
const builtIn=[...notices,...regionalBulletins];
const catalogue=builtIn.map(n=>prepareNotice(n)).filter(Boolean);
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
    if(n.until&&ms>=n.until)continue;
    const window=n.intervals.find(([a,b])=>a<=ms&&ms<(Number.isFinite(b)?b:n.until??checkedThrough));
    if(!window||!lit(n,ms))continue;
    const gap=noticeGap(n,own);
    rows.push({n,window,gap,near:gap<=warningM});
  }
  return rows.sort((a,b)=>a.gap-b.gap);
}
const regionalCache=new WeakMap();
const rangeM=30*1852;
// Register each feature in the squares touched by its bounding box only once.
// The viewport can pan independently of own ship, so query two rectangles.
const side=60000;
export function indexNotices(items){
  const bins=new Map();
  function cells(l,t,r,b,visit){
    for(let x=Math.floor(l/side);x<=Math.floor(r/side);x++)
      for(let z=Math.floor(t/side);z<=Math.floor(b/side);z++)visit(x+','+z);
  }
  for(const n of items){
    const {x,z}=n.vertices[0],r=n.extent;
    cells(x-r,z-r,x+r,z+r,key=>{
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key).push(n);
    });
  }
  return (own,f)=>{
    const found=new Set(),add=key=>{for(const n of bins.get(key)??[])found.add(n);};
    const d=f?rangeM:warningM;
    cells(own.x-d,own.z-d,own.x+d,own.z+d,add);
    if(f){
      const w=f.w/(2*f.m)+1e-6,h=f.h/(2*f.m)+1e-6; // Include exact grid edges after scale rounding.
      if((2*w/side+1)*(2*h/side+1)>bins.size){
        // At world scale visit occupied cells, never scan vast empty stretches
        // between the separate local coordinate planes.
        for(const key of bins.keys()){
          const [x,z]=key.split(',').map(Number);
          if(x>=Math.floor((f.cx-w)/side)&&x<=Math.floor((f.cx+w)/side)&&
             z>=Math.floor((f.cz-h)/side)&&z<=Math.floor((f.cz+h)/side))add(key);
        }
      }else cells(f.cx-w,f.cz-h,f.cx+w,f.cz+h,add);
    }
    return found;
  };
}
// Search only ended, explicitly dated notices. A gap in a work schedule,
// a stale snapshot or an unknown end must not imply that work has finished.
export function pastNotices(ms,query,items=catalogue){
  const q=query.trim().normalize('NFKC').toLowerCase();
  if(!q)return [];
  const done=items.filter(n=>n.intervals.every(([,b])=>b<=ms)&&
    [n.id,n.title,n.en,n.issueDate,ref(n,false),ref(n,true)].some(v=>v?.normalize('NFKC').toLowerCase().includes(q)));
  const matches=groupRows(done.map(n=>({n}))).map(g=>g[0].n);
  return matches.sort((a,b)=>b.intervals.at(-1)[1]-a.intervals.at(-1)[1]);
}
function domestic(s){
  const {lon,lat}=unproject(s.own);
  return lon>=120&&lon<=154.5&&lat>=20&&lat<=47;
}
// A point in an overlap (island routes vs local port charts) must be projected
// in the voyage's coordinate system, including for the proximity test.
export function regionalRows(s,feed,frame){
  const local=s.west?.route?.chart?.toLocal??project;
  let cache=regionalCache.get(s);
  if(!cache||cache.local!==local||cache.feed!==feed){
    const entries=feed?.entries??[];
    const chosen=new Map();
    const formal=builtIn.filter(n=>{
      const tana=(n.warningSource??(n.sourceType==='warning'?n.source:'')??'').match(/TANA=(\d+)/)?.[1];
      if(!tana||!feed)return true;
      if(!feed.active.has(tana))return false;
      if(n.warningSource)chosen.set(tana,n);
      return !entries.some(d=>d.tana===tana);
    });
    const currentWarnings=entries.map(n=>{
      const item=chosen.get(n.tana);
      return item?{...n,also:item}:n;
    });
    const items=[...formal,...currentWarnings].map(n=>prepareNotice(n,local)).filter(n=>n&&
      n.vertices.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z))&&n.extent<400000);
    cache={feed,local,query:indexNotices(items)};regionalCache.set(s,cache);
  }
  return activeNotices(s.epoch+s.time*1000,s.own,cache.query(s.own,frame));
}
const current=s=>domestic(s)?regionalRows(s,getWarnings()):[];
const district=n=>n.district??3;
function ref(n,en){
  const [number,part]=String(n.id).split('-');
  const code=part?' / '+part:'';
  if(n.sourceType==='warning')return (en?'JCG '+district(n)+' · Warning ':'第'+district(n)+'管区 地域航行警報 ')+number+code;
  return (en?'No. ':'第')+number+(en?'':'項')+code;
}
const label=(n,en)=>ref(n,en)+' · '+(en?n.en||kinds[n.kind][1]:n.title);
const proximity=(r,en)=>r.gap<.01&&!r.n.openLine&&(r.n.radiusM||r.n.vertices.length>1)?(en?'In area':'区域内'):(en?'Nearby':'接近');
export function noticeHud(showChart){
  const button=document.createElement('button');
  button.id='marineAlert';button.type='button';button.hidden=true;
  document.body.appendChild(button);
  button.addEventListener('click',()=>showChart());
  let layoutKey,layoutAt=0;
  return (sim,en,visible)=>{
    const first=visible&&current(sim)[0];
    button.hidden=!first?.near;
    if(button.hidden){layoutKey=null;return;}
    const panel=document.getElementById('quayReadout');
    const key=panel&&!panel.hidden;
    const now=performance.now();
    if(key!==layoutKey||key&&now-layoutAt>250){
      layoutAt=now;layoutKey=key;
      const y=key?Math.ceil(panel.getBoundingClientRect().bottom)+7:0;
      if(button.style.getPropertyValue('--alert-floor')!==y+'px')button.style.setProperty('--alert-floor',y+'px');
    }
    const text=proximity(first,en)+'  ·  '+label(first.n,en)+'  ↗';
    if(text!==button.textContent)button.textContent=text;
  };
}
export function groupRows(rows){
  const map=new Map();
  for(const r of rows){
    const n=r.n;
    const key=[district(n),n.sourceType,n.source,String(n.id).split('-')[0]].join('/');
    if(!map.has(key))map.set(key,[]);
    map.get(key).push(r);
  }
  return [...map.values()];
}
function historyControl(en,ms){
  const wrap=document.createElement('details'),heading=document.createElement('summary');
  heading.textContent=en?'Search past notices':'過去の通報を検索';wrap.className='ncPast';
  const input=document.createElement('input'),result=document.createElement('div');
  input.type='search';input.maxLength=60;
  input.placeholder=en?'Port, number or issue date':'港名・項番号・発表日';
  input.setAttribute('aria-label',input.placeholder);result.setAttribute('aria-live','polite');
  const draw=()=>{
    result.replaceChildren();
    const values=pastNotices(ms,input.value);
    const help=document.createElement('small');
    help.textContent=!input.value.trim()?(en?'Ended notices in the built-in selection only.':'終了日時が過ぎた固定収録分のみ。地図には表示しません。'):
      (en?'Matches: ':'該当 ')+values.length+(en?'':'件');
    result.appendChild(help);
    for(const n of values){
      const a=document.createElement('a');a.href=n.source;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent=label(n,en)+' · '+(en?'Ended ':'終了 ')+clock(n.intervals.at(-1)[1])+' JST ↗';
      result.appendChild(a);
    }
  };
  input.addEventListener('input',draw);
  input.addEventListener('keydown',e=>{if(e.key!=='Escape')e.stopPropagation();});
  wrap.append(heading,input,result);draw();
  return {wrap,setTime(t){ms=t;if(wrap.open)draw();}};
}
const feedLabels={
  loading:['警報を取得中 · 固定収録分を表示','Loading · built-in notices'],
  remote:['警報一覧を取得','Warnings checked'],
  packaged:['更新失敗 · 同梱の警報一覧','Update failed · bundled warnings'],
  cached:['更新失敗 · 前回の警報一覧','Update failed · previous warnings'],
  expired:['警報は期限切れ · 再取得中','Stale warnings hidden · refreshing'],
  unavailable:['有効な警報一覧を取得できません · 固定収録分のみ','No recent list · built-in notices only']
};
function showRows(box,rows,en,feed,enabled,focus,ms){
  box.hidden=!enabled;
  if(!enabled){
    if(box.dataset.content){box.open=false;box.dataset.content='';box.replaceChildren();}
    return;
  }
  const state=warningStatus();
  const key=JSON.stringify([en,state,feed?.stamp,Math.floor(ms/60000),...rows.map(({n,window,gap,near})=>[n.source,n.id,window[0],near,gap===0])]);
  if(key===box.dataset.content)return;
  const scroll=box.scrollTop;
  const archive=box.historyView,editing=archive?.wrap.contains(document.activeElement);
  const reuse=archive&&box.historyLanguage===en;
  if(!reuse){box.historyView=historyControl(en,ms);box.historyLanguage=en;}
  else archive.setTime(ms);
  box.dataset.content=key;
  const add=(tag,text,parent=box)=>{
    const el=document.createElement(tag);
    el.textContent=text;parent.appendChild(el);return el;
  };
  const link=(title,url,parent)=>{
    const a=add('a',title+' ↗',parent);a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  };
  const groups=groupRows(rows);
  box.replaceChildren();
  add('summary',(rows[0]?.near?proximity(rows[0],en)+' · ':'')+
    (en?'Warnings & notices ':'警報・通報 ')+groups.length+(en?'':'件'));
  add('small',clock(ms)+' JST · '+(en?'Game time':'ゲーム内日時'));
  add('small',en?'Within 30 NM of ship or on chart · selected reports':'自船から30海里以内と表示範囲内の収録分');
  add('small',feedLabels[state][en?1:0]+(feed?' · '+clock(feed.stamp)+' JST':'')).className='ncFeedStatus';
  if(!groups.length)add('span',en?'No matching records. Coverage is incomplete.':'該当する収録分なし。未収録の情報があります。');
  for(const g of groups){
    const {n,near}=g[0];
    const row=add('article','');
    add('strong',label(g.length>1?{...n,id:String(n.id).split('-')[0]}:n,en),row);
    if(n.sourceType!=='warning')add('small',en?'JCG '+district(n)+' · Notice to Mariners':'第'+district(n)+'管区水路通報',row);
    const intervals=[...new Set(g.map(({window:[a,b]})=>clock(a)+' – '+(isFinite(b)?clock(b):(en?'end unknown':'終了未定'))))];
    add('span',intervals.join(' / ')+' JST',row);
    if(n.daylightOnly)add('small',en?'Sunrise to sunset (estimated)':'日出から日没まで（時刻は推算）',row);
    const kind=[...new Set(g.map(v=>kinds[v.n.kind][en?1:0]))].join(' / ');
    const shape=g.length>1?(en?g.length+' features':g.length+'地点'):n.radiusM?
      (en?'Radius ':'半径 ')+n.radiusM+' m':n.openLine?(en?'Published line only':'公表線のみ'):
      n.vertices.length>1?(en?'Polygon':'多角形'):(en?'Point only':'地点のみ');
    add('span',kind+' · '+shape+(near?' · '+proximity(g[0],en):''),row);
    if(n.vertices.length===1&&g.length===1){
      const [lon,lat]=n.points[0];
      add('small',lat.toFixed(6)+'° N  '+lon.toFixed(6)+'° E',row);
    }
    if(!n.observed&&!isFinite(g[0].window[1]))add('small',en?'At publication · shown through Dec 31, 2026':'発表時点の情報 · 表示は2026年12月31日まで。復旧・解消を示しません。',row);
    const note=en?n.noteEn||n.also?.noteEn:n.note||n.also?.note;
    if(note)add('small',note,row);
    const controls=add('div','',row);
    const button=add('button',en?'Locate':'区域を表示',controls);
    button.type='button';
    button.onclick=()=>{focus(g.map(r=>r.n));box.open=false;};
    link((en?'Issued ':'発表 ')+n.issueDate+(en?' · Source':' · 原文'),n.source,controls);
    if(n.warningSource)link(en?'Related warning':'関連する地域航行警報',n.warningSource,row);
    if(n.also)link(ref(n.also,en)+(en?' · Related notice':' · 関連する水路通報'),n.also.source,row);
  }
  box.appendChild(box.historyView.wrap);
  if(reuse&&editing)box.historyView.wrap.querySelector('input').focus({preventScroll:true});
  add('small',en?'Adapted from Japan Coast Guard data · not for navigation':'海上保安庁の資料を抜粋・加工。実航海不可');
  link(en?'JCG · local warnings':'海保の地域航行警報','https://www1.kaiho.mlit.go.jp/TUHO/keiho/local_nw.html');
  link(en?'JCG · notices':'海保の水路通報','https://www1.kaiho.mlit.go.jp/TUHO/tuho/nm.html');
  box.scrollTop=scroll;
}
export function drawNotices(ctx,s,f,box,en,enabled,focus){
  const visible=enabled&&domestic(s), feed=visible?getWarnings():null;
  const list=[],labels=[];
  if(visible)for(const r of regionalRows(s,feed,f)){
    const {n}=r,pt=n.vertices[0],u=f.x(pt),v=f.y(pt),radius=n.extent*f.m;
    if(u+radius<0||u-radius>f.w||v+radius<0||v-radius>f.h){
      if(r.gap<=rangeM)list.push(r);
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
    const x=u+6+w<f.w?u+6:u-w-6;
    for(const dy of [7,-25,29,-47,51,-69]){
      const y=v+dy;
      if(y<0||y+18>f.h||x<0||x+w>f.w||labels.some(p=>Math.abs(y-p.y)<20&&x<p.end+2&&x+w+2>p.x))continue;
      labels.push({x,y,end:x+w});
      ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x>u?x:x+w,y+9);
      ctx.setLineDash([]);ctx.lineWidth=1;ctx.stroke();
      ctx.fillStyle=color;ctx.fillRect(x,y,w,18);
      ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText(code,x+5,y+9);break;
    }
    ctx.restore();
  }
  showRows(box,list,en,feed,visible,focus,s.epoch+s.time*1000);
}

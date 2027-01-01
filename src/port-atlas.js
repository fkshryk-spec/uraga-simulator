import {mountPortMap} from './trial-port-map.js';
import {appendTrialTides} from './trial-tides.js';
import {appendPublications} from './route-publications.js';
import {openPassageReview} from './passage-review.js';
import {legReview,drawReview,routeAdvisories} from './port-atlas-review.js';
import {teachingArea} from './route-signal-plan.js';
import {signalAreas,routeSignalTable} from './route-signal-table.js';
import {jpRouteAudit} from './jp-route-audit.js';
import shipRegister from '../data/ships.json' with {type:'json'};
import {newVoyage} from './world-voyage.js';
import {mercator, latitude, longitude, rad} from './watch-geo.js';

// Japan only. Bearings and lengths are for simulated passages.
const bearing=([x,y],[u,v])=>(360+Math.atan2((u-x)*Math.cos((y+v)*rad/2),v-y)/rad)%360;
export function nauticalMiles([x,y],[u,v]){
  const a=Math.sin((v-y)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((u-x)*rad/2)**2;
  return 6880.13*Math.asin(Math.sqrt(a));
}

export function makePortNetwork(data){
  const {nodes,ports,edges}=data;
  const graph=nodes.map(()=>[]), lookup=new Map(ports.map(p=>[p[0],p[4]]));
  for(const [key,[i,j]] of edges.entries()){
    const d=nauticalMiles(nodes[i],nodes[j]);
    graph[i].push([j,d,key,1]); graph[j].push([i,d,key,-1]);
  }
  // A* with a great-circle lower bound. The coast test was done at generation time.
  return function plan(from,to,settings=null){
    const ship=settings?.ship, kt=ship?Math.min(ship.maxKnots??Infinity,settings.kt):0;
    if(ship&&(!(kt>0)||!Number.isFinite(settings.epoch)))return null;
    const start=lookup.get(from), goal=lookup.get(to);
    if(start==null||goal==null||start===goal)return null;
    const distance=new Float64Array(nodes.length).fill(Infinity);
    const elapsed=new Float64Array(nodes.length),miles=new Float64Array(nodes.length);
    const via=new Int32Array(nodes.length), reverse=new Int8Array(nodes.length);
    const back=new Int32Array(nodes.length).fill(-1), heap=[];
    function insert(i,d){
      const priority=d+nauticalMiles(nodes[i],nodes[goal]);
      let k=heap.length;
      while(k&&heap[(k-1)>>1][0]>priority){
        heap[k]=heap[(k-1)>>1]; k=(k-1)>>1;
      }
      heap[k]=[priority,i,d];
    }
    distance[start]=0; insert(start,0);
    while(heap.length){
      const [,i,d]=heap[0], last=heap.pop();
      if(i===goal){
        const path=[];
        for(let p=i;p>=0;p=back[p]){
          const row={xy:nodes[p],nm:miles[p]};
          if(ship){
            row.hours=elapsed[p];
            if(back[p]!==-1){
              row.dir=reverse[p];
              row.leg=legReview(data,via[p],row.dir,ship,row.nm-miles[back[p]],kt,settings.epoch+elapsed[back[p]]*3600000);
            }
          }
          path.push(row);
        }
        return {nm:miles[i],path:path.reverse(),...(ship?{hours:elapsed[i],kt}:{})};
      }
      if(heap.length){
        let k=0;
        while(2*k+1<heap.length){
          let j=2*k+1;
          if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;
          if(last[0]<=heap[j][0])break;
          heap[k]=heap[j]; k=j;
        }
        heap[k]=last;
      }
      if(d!==distance[i])continue;
      for(const [j,w,key,dir] of graph[i]){
        if(distance[j]<=d+w)continue;
        const checked=ship&&(data.clearance?.[key]!=null||data.audit?.controls[key]||data.audit?.nearby[key]);
        const leg=checked?legReview(data,key,dir,ship,w,kt,settings.epoch+elapsed[i]*3600000):null;
        const cost=d+w+(leg?.penalty??0);
        if(distance[j]<=cost)continue;
        distance[j]=cost;miles[j]=miles[i]+w;back[j]=i;via[j]=key;reverse[j]=dir;
        if(ship)elapsed[j]=elapsed[i]+(leg?.hours??w/kt);
        insert(j,cost);
      }
    }
    return null;
  };
}

function coastPath(coast){
  const path=new Path2D();
  for(const [x,y,...delta] of coast){
    let u=x,v=y; path.moveTo(x/10000,y/10000);
    for(let i=0;i<delta.length;i+=2)path.lineTo((u+=delta[i])/10000,(v+=delta[i+1])/10000);
    path.closePath();
  }
  return path;
}

function renderMap(canvas,coast,path,position,heading,zoom){
  const ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  const xs=path.map(p=>p.xy[0]), ys=path.map(p=>p.xy[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const [cx,cy]=zoom&&position?position:[(x0+x1)/2,(y0+y1)/2];
  const cos=Math.cos(cy*rad), s=zoom&&position?h/.065:Math.min((w-116)/(cos*Math.max(.005,x1-x0)),(h-120)/Math.max(.005,y1-y0));
  ctx.fillStyle='#072a3e'; ctx.fillRect(0,0,w,h);
  ctx.save(); ctx.translate(w/2,h/2); ctx.scale(s*cos,-s); ctx.translate(-cx,-cy);
  ctx.fillStyle='#41665d'; ctx.fill(coast);
  ctx.lineWidth=1.2/s; ctx.strokeStyle='#83ac98'; ctx.stroke(coast);
  ctx.lineWidth=3.4/s; ctx.strokeStyle='#66edec'; ctx.beginPath();
  for(const p of path)ctx.lineTo(...p.xy);
  ctx.stroke(); ctx.restore();
  const point=([x,y])=>[w/2+(x-cx)*s*cos,h/2-(y-cy)*s];
  for(const [p,fill,c] of [[path[0],'#86f4e1','A'],[path.at(-1),'#ffce80','B']]){
    const [x,y]=point(p.xy);
    ctx.fillStyle=fill; ctx.beginPath(); ctx.arc(x,y,9,0,2*Math.PI);ctx.fill();
    ctx.font='bold 24px sans-serif';ctx.fillText(c,x+11,y-10);
  }
  if(position){
    ctx.save();ctx.translate(...point(position));ctx.rotate(heading*rad);
    ctx.fillStyle='#fff';ctx.strokeStyle='#0e2030';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(12,14);ctx.lineTo(0,8);ctx.lineTo(-12,14);
    ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
}

// These coarse windows identify nearby reference tables only, not entrance lines.
export function routeReferences(path){
  const seen=new Set(),refs=[];
  for(const {xy:[lon,lat],nm} of path){
    const key=teachingArea({lon,lat});
    if(!key||seen.has(key)||!signalAreas[key])continue;
    seen.add(key);
    const ids=key==='tokyo'?['uraga','nakanose']:key==='bisan'
      ?['bisanEast','ukoEast','ukoWest','bisanNorth','bisanSouth','mizushima']:[key];
    refs.push({nm,area:signalAreas[key],signals:routeSignalTable.filter(s=>s.area===key),
      routes:ids.map(id=>jpRouteAudit[id]).filter(Boolean)});
  }
  return refs;
}

export function estimatedArrival(route,kt,epoch){
  const [lon,lat]=route.path.at(-1).xy;
  return {lon,lat,ms:Math.round(epoch+(route.hours??route.nm/kt)*3600000)};
}

export function mountPortAtlas(el,{sim,en=false,endpoints={},planning=false}={}){
  const tr=(ja,eng)=>en?eng:ja;
  let dead=false,timer,picker;
  const abort=new AbortController();
  el.textContent=tr('港別データを読込中…','Loading port data…');
  async function load(){
    for(const path of ['./port-atlas.json','./data/port-atlas.json']){
      if(dead)return;
      const res=await fetch(new URL(path,document.baseURI),{signal:abort.signal});
      if(!res.ok)continue;
      const data=await res.json();
      if(!dead)show(data);
      return;
    }
    throw new Error('atlas unavailable');
  }
  load().catch(()=>{if(!dead)el.textContent=tr('港別データを取得できませんでした。','Port data unavailable.');});
  function show(data){
    const {ports}=data, plan=makePortNetwork(data), coast=coastPath(data.coast);
    el.innerHTML=`
    <style>
      .portAtlas{display:grid;gap:9px;color:inherit;line-height:1.5;min-width:0;font-size:13px}
      .portAtlas .paRow{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
      .portAtlas .paPick{display:grid;grid-template-columns:max-content minmax(62px,1fr) minmax(106px,2fr);gap:6px;align-items:center}
      .portAtlas input,.portAtlas select,.portAtlas button{font:inherit;color:#ecfafa;background:#17394b;border:1px solid #457182;border-radius:7px;padding:6px;min-width:0;min-height:35px}
      .portAtlas input::placeholder{color:#b0c5cf}
      .portAtlas button{cursor:pointer}
      .portAtlas input[type=number]{width:60px}
      .portAtlas canvas{position:static;display:block;width:100%;height:auto;border-radius:9px}
      .portAtlas a,.portAtlas strong{color:#65e8d9}
      .portAtlas small{font-size:12px;opacity:.88}
      .portAtlas details{font-size:12px}
      .portAtlas summary{cursor:pointer}
      .portAtlas [hidden]{display:none}
    </style>
    <div class="portAtlas">
      <b>${tr('日本沿岸 · AIS 509件の港・港区','Japan · 509 AIS port & district records')}</b>
      <small>${tr('港外候補点を結ぶ試算です。実航海には使えません。','Estimated offshore routes. Never use for navigation.')}</small>
      ${[0,1].map(i=>`<div class="paPick"><b>${i?tr('B 着','B To'):tr('A 発','A From')}</b>
        <input type="search" aria-label="${i?'B':'A'} ${tr('検索','search')}" placeholder="${tr('港名・符号','Search')}">
        <select aria-label="${i?tr('到着港','To'):tr('出発港','From')}"></select></div>`).join('')}
      <div class="paRow"><button data-swap>⇄ ${tr('入替','Swap')}</button>
        <label>${tr('計画速力','Plan')} <input type="number" min="1" max="60" step="any" value="12"> kt</label>
      </div>
      <strong data-stats aria-live="polite"></strong>
      <details class="pmPicker"></details>
      <button type="button" data-arrival>${tr('到着時の潮を調べる','Tides at arrival')}</button>
      <canvas width="760" height="375" role="img" aria-label="${tr('推定航路・北が上','Estimated track, north up')}"></canvas>
      <div data-summary></div>
      <div data-action class="paRow">
        <button type="button" data-sheet>${tr('航程・根拠資料','Legs & sources')}</button>
        <button data-start>${tr('別枠で試走','Trial run')}</button>
        <button data-zoom hidden>${tr('全体 / 追尾','Fit / Follow')}</button>
        <button data-reset hidden>${tr('終了','Stop')}</button>
      </div>
      <div data-helm class="paRow" hidden>
        <button data-angle="-15">PORT 15°</button><button data-angle="0">0°</button><button data-angle="15">STBD 15°</button>
        <select aria-label="${tr('試走倍率','Rate')}" data-rate><option>1</option><option>10</option><option selected>60</option><option>240</option></select> ×
      </div>
      <small data-read></small>
      <details><summary>${tr('通過時刻の目安・港別の確認状況','Passage times & coverage')}</summary>
        <div data-way></div><div data-ref></div>
      </details>
      <div data-info></div>
      <small>${tr('試走は独立した平面図。経路の水深未確認。速力・通航方向・通報は一部照合、潮流・漁具は未反映。各施設の水深はその施設だけの値です。入港・係留・座礁判定はありません。','Independent 2D trial. Route depth unverified. Partial speed, traffic and notice checks. No current, gear, entry, mooring or grounding checks. Depths apply only to named facilities.')}</small>
      <small><a href="https://www6.kaiho.mlit.go.jp/bisan/info/tab/tebik_pdf/tebiki_j202202_2_AIS.pdf" rel="noopener" target="_blank">${tr('海上保安庁 AIS 表','JCG AIS table')}</a> · <a href="https://www.geonames.org/" rel="noopener" target="_blank">GeoNames</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>) · <a href="https://www.soest.hawaii.edu/pwessel/gshhg/" rel="noopener" target="_blank">GSHHG</a> · ${tr('加工・推定','adapted, estimated')} · <a href="https://www.mlit.go.jp/kowan/kowan_tk3_000002.html" rel="noopener" target="_blank">${tr('国交省 みなと一覧','MLIT ports')}</a></small>
    </div>`;
    const find=s=>el.querySelector(s);
    const [from,to,rate]=el.querySelectorAll('.portAtlas select');
    const [source,dest,power]=el.querySelectorAll('.portAtlas input');
    const canvas=find('canvas'), info=find('[data-info]'), stats=find('[data-stats]'), way=find('[data-way]');
    const start=find('[data-start]'),zoom=find('[data-zoom]'),reset=find('[data-reset]'),helm=find('[data-helm]'),read=find('[data-read]');
    const fmt=new Intl.DateTimeFormat(en?'en-GB':'ja-JP',{timeZone:'Asia/Tokyo',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
    const caption=p=>(en?p[3]:p[1])+' · JP '+p[0]+(en?'':' · '+p[2]);
    const sorted=[...ports].sort((a,b)=>caption(a).localeCompare(caption(b),en?'en':'ja'));
    let trial=null,route=null,follow=false,prevTime=0;
    const spec=sim?.own?.spec??shipRegister.container;
    let ship=spec;
    try{newVoyage(spec,mercator(139,35),0);}catch{ship=shipRegister.container;}
    const summary=find('[data-summary]');
    function draw(){
      if(!route){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);return;}
      const own=trial?.own, pos=own&&[longitude(own.x),latitude(own.y)];
      renderMap(canvas,coast,route.path,pos,own?.heading,follow);
      if(own){
        read.textContent='HDG '+own.heading.toFixed(1)+'°  ·  '+own.sog.toFixed(1)+' kt  ·  '
          +tr('残直距離 ','Direct ')+nauticalMiles(pos,route.path.at(-1).xy).toFixed(2)+' NM'
          +'  ·  '+tr('実舵 ','Rudder ')+Math.round(trial.b.actualRudder)+'°';
      }
    }
    function stop(){
      clearInterval(timer);timer=null;trial=null;follow=false;
      zoom.hidden=reset.hidden=helm.hidden=true;
      start.textContent=tr('別枠で試走','Trial run');
      read.textContent=tr('現航海を変更せず、商船で手動操船。','Manual run with a civil ship, independent of your voyage.');
    }
    function update(){
      stop();
      const kt=Math.min(+power.value,ship.maxKnots);
      const epoch=Number.isFinite(sim?.epoch)?sim.epoch+(sim.time||0)*1000:Date.now();
      route=from.value&&to.value&&power.checkValidity()&&kt>0?plan(from.value,to.value,{ship,kt,epoch}):null;
      picker.update([from.value,to.value],route);
      if(route)Object.assign(endpoints,{from:from.value,to:to.value,kt:power.value});
      summary.replaceChildren();
      start.disabled=find('[data-arrival]').disabled=find('[data-sheet]').disabled=!route;
      find('[data-sheet]').onclick=()=>route&&openPassageReview({
        name:from.selectedOptions[0].text+' → '+to.selectedOptions[0].text,kt,epoch,en,
        points:route.path.map(p=>p.xy),timing:route.path.map(p=>p.hours)
      });
      draw();
      way.replaceChildren(); info.replaceChildren();
      const refs=find('[data-ref]');refs.replaceChildren();
      if(!route){stats.textContent=tr('異なる2港と速力 1〜60 kt を選択','Choose different ports and 1–60 kt');return;}
      const arrival=estimatedArrival(route,kt,epoch);
      find('[data-arrival]').onclick=()=>el.dispatchEvent(new CustomEvent('arrival-tides',{bubbles:true,detail:arrival}));
      const time=hours=>fmt.format(epoch+hours*3600000);
      const eta=nm=>time(route.path.find(p=>p.nm===nm)?.hours??nm/kt);
      const mins=Math.round(route.hours*60);
      summary.textContent=(spec===ship?'':tr('代替船型 ','Fallback '))+tr('全長 ','LOA ')+ship.length+' m · '+tr('船幅 ','Beam ')+ship.beam+' m · '+tr('喫水 ','Draft ')+(ship.draft??'?')+' m';
      routeAdvisories(summary,route,ship,time,en);
      stats.textContent=route.nm.toFixed(1)+' NM · '+Math.floor(mins/60)+'h '+(mins%60)+'m · ETA '+eta(route.nm)+' JST'+(planning?' · '+route.kt+' kt':'');
      const steps=Math.min(5,route.path.length-1);
      for(let i=0;i<=steps;i++){
        const pt=route.path[Math.round(i/steps*(route.path.length-1))];
        const div=document.createElement('div');
        div.textContent=eta(pt.nm)+' · '+pt.nm.toFixed(1)+' NM · '+pt.xy[1].toFixed(3)+'°N '+pt.xy[0].toFixed(3)+'°E';
        way.append(div);
      }
      appendTrialTides(info,route,epoch,en);
      appendPublications(info,from.value,to.value,route.nm,en);
      const areas=routeReferences(route.path);
      if(areas.length)refs.textContent=tr('付近を通る海域の資料 · 初回接近の目安。航路進入・通報時刻や掲揚義務の判定はありません。','Nearby references · Approximate first encounter. No entry, reporting or signal determination.');
      for(const {nm,area,signals,routes} of areas){
        const panel=document.createElement('details'),title=document.createElement('summary');
        title.textContent=eta(nm)+' · '+area[en?1:0]+' · '+tr('信号例 ','Signals ')+signals.length;
        panel.append(title);
        for(const row of routes){
          const a=document.createElement('a');
          a.href=row.vts.url;a.target='_blank';a.rel='noopener';
          a.textContent=row.name+' · '+row.vts.note;
          panel.append(a,document.createElement('br'));
        }
        for(const row of signals){
          const line=document.createElement('div');line.textContent=row.flags+' · '+(en?row.en:row.ja);
          panel.append(line);
        }
        refs.append(panel);
      }
      for(const id of [from.value,to.value]){
        const p=ports.find(v=>v[0]===id);
        const label=caption(p)+' · '+(p[5]?'GeoNames '+p[5]:tr('地域推定','Area estimate'));
        if(data.audit?.index[id])drawReview(info,data.audit.index[id],ship,label,en);
        else info.append(document.createTextNode(label));
      }
    }
    function filter(input,select,desired=select.value){
      const norm=s=>s.normalize('NFKC').toUpperCase().replace(/\s/g,'');
      const q=norm(input.value), matches=sorted.filter(p=>!q||[p[1],p[2],p[3],'JP'+p[0]].some(s=>norm(s).includes(q)));
      select.replaceChildren(...matches.map(p=>new Option(caption(p),p[0])));
      if(matches.some(p=>p[0]===desired))select.value=desired;
    }
    picker=mountPortMap(find('.pmPicker'),{data,coast,en,caption,expanded:planning,setPort(k,code){
      const input=k?dest:source;
      input.value='';filter(input,k?to:from,code);update();
    }});
    if(planning){
      const map=find('.pmPicker');
      find('.portAtlas').insertBefore(stats,find('.paPick'));
      stats.after(map);
    }
    power.value=endpoints.kt||'12';
    for(const [input,select,id] of [[source,from,endpoints.from||'YOK'],[dest,to,endpoints.to||'TYO']]){
      filter(input,select,id);
      input.oninput=()=>{filter(input,select);update();};
      select.onchange=update;
    }
    find('[data-swap]').onclick=()=>{
      const a=from.value,b=to.value;
      source.value=dest.value='';
      filter(source,from,b);filter(dest,to,a);update();
    };
    power.oninput=update;
    start.onclick=()=>{
      if(timer){clearInterval(timer);timer=null;start.textContent=tr('再開','Resume');return;}
      if(!route)return;
      if(!trial){
        const [a,b]=route.path.map(v=>v.xy),hdg=bearing(a,b);
        trial=newVoyage(ship,mercator(...a),hdg);
        trial.speed(route.kt);
        zoom.hidden=reset.hidden=helm.hidden=false;follow=true;
      }
      start.textContent=tr('一時停止','Pause');
      prevTime=performance.now();
      timer=setInterval(()=>{
        if(dead)return;
        const now=performance.now(),dt=Math.min(.4,(now-prevTime)/1000);
        prevTime=now;trial.update(dt*Number(rate.value));draw();
      },150);
      draw();
    };
    helm.onclick=e=>{if(trial&&e.target.dataset.angle!=null)trial.helm(+e.target.dataset.angle);};
    zoom.onclick=()=>{follow=!follow;draw();};
    reset.onclick=()=>{stop();draw();};
    update();
  }
  return ()=>{dead=true;picker?.dispose();abort.abort();clearInterval(timer);el.replaceChildren();};
}

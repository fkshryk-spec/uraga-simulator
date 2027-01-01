import {portGroup} from './trial-port-groups.js';

const sizes=['major','regional','local','unknown'];
const fold=s=>s.normalize('NFKC').toUpperCase().replace(/\s/g,'');
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function atlasSites(data){
  return data.ports.map(row=>{
    const xy=data.nodes[row[4]],code=row[0],parts=row[2].split('・').map(p=>p==='東京'?'東京都':p);
    return {code,row,xy,parts,key:[row[1],row[3],'JP'+code].map(fold),...portGroup(row,xy)};
  }).sort((a,b)=>sizes.indexOf(a.size)-sizes.indexOf(b.size));
}
export function filterSites(sites,{query='',pref='',sea='',size=''}){
  const q=fold(query);
  return sites.filter(p=>(!pref||p.parts.includes(pref))&&(!sea||p.sea[0]===sea)&&(!size||p.size===size)&&
    (!q||p.key.some(v=>v.includes(q))));
}
export function mapGroups(sites,{cx,cy,s,w,h,zoom,filtered=false,chosen=[]}){
  const groups=[];
  for(const p of sites){
    if(!filtered&&!chosen.includes(p.code)&&p.size!=='major'&&zoom<(p.size==='regional'?2.5:6))continue;
    const x=w/2+(p.xy[0]-cx)*s*.82,y=h/2-(p.xy[1]-cy)*s;
    if(x<0||x>w||y<0||y>h)continue;
    const g=groups.find(v=>Math.hypot(x-v.x,y-v.y)<30);
    if(g)g.items.push(p);else groups.push({x,y,items:[p]});
  }
  return groups;
}
export function mountPortMap(root,{data,coast,en,caption,setPort,expanded}){
  const tr=(ja,eng)=>en?eng:ja;
  const sites=atlasSites(data),idx=new Map(sites.map(p=>[p.code,p]));
  root.innerHTML='<summary>'+tr('地図と条件で選ぶ','Pick on map')+'</summary>'+
    '<div class="pmPanel"><div class="pmSide"><button type="button"></button><button type="button"></button></div>'+
    '<div class="pmFilters"><input type="search" placeholder="'+tr('港名・符号','Name / code')+'" aria-label="'+tr('地図で港を検索','Find port on map')+'">'+
    ['都道府県','海域','規模'].map((v,i)=>'<select aria-label="'+tr(v,['Prefecture','Area','Size'][i])+'"></select>').join('')+'</div>'+
    '<div class="pmView"><canvas role="img" aria-label="'+tr('港外の推定点。数字を押して拡大。下の一覧でも選択可能','Offshore estimates. Tap groups to zoom, or select below.')+'"></canvas>'+
    '<div class="pmTools"><button type="button" aria-label="'+tr('拡大','Zoom in')+'">＋</button><button type="button" aria-label="'+tr('縮小','Zoom out')+'">−</button><button type="button">'+tr('全域','Fit')+'</button></div></div>'+
    '<div class="pmList"><select aria-label="'+tr('候補から港を指定','Select a matching port')+'"></select><button type="button">'+tr('条件解除','Clear')+'</button></div>'+
    '<small aria-live="polite"></small></div>';
  root.open=expanded;
  const [a,b,plus,minus,fit,reset]=root.querySelectorAll('button');
  const [pref,sea,size,list]=root.querySelectorAll('select');
  const input=root.querySelector('input'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
  const label=p=>p?p.row[en?3:1]:'—',note=root.querySelector('small');
  const options=(sel,title,entries)=>sel.replaceChildren(new Option(title,''),...entries.map(([v,t])=>new Option(t,v)));
  options(pref,tr('都道府県','Prefecture'),[...new Set(sites.flatMap(p=>p.parts))].sort((a,b)=>a.localeCompare(b,'ja')).map(t=>[t,t]));
  options(sea,tr('海域','Area'),[...new Map(sites.map(p=>[p.sea[0],p.sea[+en]]))]);
  options(size,tr('規模','Size'),sizes.map((v,i)=>[v,tr(['主要港','地域主要港','その他','規模未確認'][i],['Major','Regional','Other','Unknown'][i])]));
  let target=0,chosen=[],path=[],matches=[],groups=[],filtered=false,frame=0,drag=null;
  let cx=135,cy=35,zoom=1,w=0,h=0,s=1;
  const limit=256;
  const base=()=>Math.min((w-48)/(.82*22),(h-44)/21.5);
  function resize(){
    const r=canvas.getBoundingClientRect();
    if(r.width<1||r.height<1)return;
    w=r.width; h=r.height;
    const d=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(d,0,0,d,0,0);draw();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
  function draw(){
    if(!root.open||!w)return;
    cx=clamp(cx,123,147);cy=clamp(cy,23,47);s=base()*zoom;
    const water=ctx.createLinearGradient(0,0,0,h);
    water.addColorStop(0,'#0b3249');water.addColorStop(1,'#061f33');
    ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(w/2,h/2);ctx.scale(.82*s,-s);ctx.translate(-cx,-cy);
    ctx.fillStyle='#345955';ctx.fill(coast);ctx.strokeStyle='#76a497';ctx.lineWidth=1/s;ctx.stroke(coast);
    ctx.beginPath(); for(const p of path)ctx.lineTo(...p.xy);
    ctx.strokeStyle='#55e7d5';ctx.lineWidth=2.5/s;ctx.stroke();ctx.restore();
    const selected=chosen.map(id=>idx.get(id)).filter(p=>p&&!matches.includes(p));
    groups=mapGroups(selected.length?[...matches,...selected]:matches,{cx,cy,s,w,h,zoom,filtered,chosen});
    const occupied=groups.map(g=>[g.x-13,g.y-13,g.x+13,g.y+13]);
    occupied.push([w-57,0,w,137],[0,h-24,116,h]);
    ctx.textBaseline='middle';
    const active=g=>chosen.findIndex(code=>g.items.some(p=>p.code===code));
    groups.sort((a,b)=>(active(a)<0)-(active(b)<0));
    for(const g of groups){
      const {x,y,items}=g,k=active(g),n=items.length;
      const mark=n>1?String(n):k<0?'':'AB'[k];
      ctx.beginPath();ctx.arc(x,y,mark?12:5,0,2*Math.PI);
      ctx.fillStyle=k===0?'#63ead3':k===1?'#ffd284':n>1?'#1e5870':'#e3f2ff';ctx.fill();
      ctx.lineWidth=1.6;ctx.strokeStyle=n>1&&k<0?'#99deed':'#082435';ctx.stroke();
      ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillStyle=k<0?'#fff':'#052539';ctx.fillText(mark,x,y);
      const representative=items.find(p=>p.code===chosen[k])||items[0];
      const name=label(representative)+(n>1?tr('ほか',' +'):''),width=ctx.measureText(name).width;
      for(const left of [x+15,x-15-width]){
        if(left<2||left+width>w-2||y<10||y>h-10||occupied.some(([l,t,r,b])=>left+width>=l&&left<=r&&y+9>=t&&y-9<=b))continue;
        ctx.textAlign='left';ctx.strokeStyle='#082435';ctx.lineWidth=3;ctx.strokeText(name,left,y);ctx.fillStyle='#fff';ctx.fillText(name,left,y);
        occupied.push([left-3,y-9,left+width+3,y+9]);break;
      }
    }
    ctx.fillStyle='#072030e0';ctx.fillRect(0,h-24,116,24);
    ctx.fillStyle='#cdf6f3';ctx.textAlign='left';ctx.font='12px system-ui';
    ctx.fillText('×'+Number(zoom.toFixed(1))+'  ·  '+groups.reduce((r,g)=>r+g.items.length,0)+tr(' 地点',' in view'),9,h-12);
    note.textContent=(filtered?tr('絞り込み中','Filtered'):zoom<2.5?tr('主要港と選択中の港','Major & selected'):zoom<6?tr('地域主要港まで','Major & regional'):tr('全規模','All sizes'))+
      tr('　数字を押して拡大。規模は表示優先度、海域と位置は推定。',' · Tap numbers to zoom. Size is a display tier. Areas and positions estimated.');
    plus.disabled=zoom>=limit;minus.disabled=zoom<=1;
  }
  let listItems;
  function fillList(ports=matches){
    if(ports===listItems){
      list.value='';list.options[0].textContent='AB'[target]+' · '+ports.length+tr('件から選択',' ports');
      return;
    }
    listItems=ports;
    options(list,'AB'[target]+' · '+ports.length+tr('件から選択',' ports'),[...ports].sort((a,b)=>caption(a.row).localeCompare(caption(b.row),en?'en':'ja')).map(p=>[p.code,caption(p.row)]));
    list.disabled=!ports.length;
  }
  function side(k){
    target=k;
    [a,b].forEach((btn,i)=>{
      btn.textContent=(i?tr('B 着　','B To  '):tr('A 発　','A From  '))+label(idx.get(chosen[i]));
      btn.setAttribute('aria-pressed',String(i===k));
    });
    fillList();
  }
  function select(code){
    if(!code)return;
    const k=target;target=1-target;setPort(k,code);
  }
  function resetView(){
    cx=135;cy=35;zoom=1;
    if(filtered&&matches.length&&w){
      const xs=matches.map(p=>p.xy[0]),ys=matches.map(p=>p.xy[1]);
      const dx=Math.max(...xs)-Math.min(...xs),dy=Math.max(...ys)-Math.min(...ys);
      cx=Math.min(...xs)+dx/2;cy=Math.min(...ys)+dy/2;
      zoom=clamp(Math.min((w-120)/(.82*dx),(h-70)/dy)/base(),1,40);
    }
    fillList();draw();
  }
  function filter(){
    const params={pref:pref.value,sea:sea.value,size:size.value,query:input.value.trim()};
    matches=filterSites(sites,params);filtered=Object.values(params).some(Boolean);resetView();
  }
  a.onclick=()=>side(0);b.onclick=()=>side(1);list.onchange=()=>select(list.value);
  pref.onchange=sea.onchange=size.onchange=input.oninput=filter;
  reset.onclick=()=>{pref.value=sea.value=size.value=input.value='';filter();};
  fit.onclick=resetView;
  function magnify(f,x=w/2,y=h/2,center=false){
    const next=clamp(zoom*f,1,limit),delta=(1-(center?0:zoom/next))/s;
    cx+=(x-w/2)*delta/.82;cy-=(y-h/2)*delta;zoom=next;
    if(zoom===1&&!filtered){cx=135;cy=35;}
    draw();
  }
  plus.onclick=()=>magnify(2);minus.onclick=()=>magnify(.5);
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();magnify(e.deltaY<0?1.5:1/1.5,e.offsetX,e.offsetY);
  },{passive:false});
  canvas.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx,cy};
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&Math.hypot(dx,dy)<5)return;
    drag.moved=true;cx=drag.cx-dx/s/.82;cy=drag.cy+dy/s;schedule();
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null;};
  canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const {moved}=drag;drag=null;if(moved)return;
    const dist=g=>Math.hypot(g.x-e.offsetX,g.y-e.offsetY);
    const g=groups.filter(g=>dist(g)<19).sort((a,b)=>dist(a)-dist(b))[0];
    if(!g)return;
    if(g.items.length===1)select(g.items[0].code);
    else if(zoom<limit){
      const v=g.items.map(p=>p.xy);
      cx=v.reduce((a,p)=>a+p[0],0)/v.length;
      cy=v.reduce((a,p)=>a+p[1],0)/v.length;
      magnify(3);
    }
    else {fillList(g.items);list.focus();note.textContent=tr('重なる港は候補一覧から選択','Select overlapping ports from the list');}
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  root.ontoggle=resize;filter();
  return {
    update(ids,route){chosen=ids;path=route?.path??[];side(target);draw();},
    dispose(){observer.disconnect();cancelAnimationFrame(frame);}
  };
}

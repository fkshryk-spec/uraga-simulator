import {needsLatin} from './watch-language.js';
import {restricted,omittedRects} from './globe-geo.js';
import {tilesFor,mercator,longitude,latitude,wrap} from './watch-geo.js';
import {vectorTile,ocean} from './watch-vector.js';
import {cubaCoast,cubaTerrainOnly,nearCuba} from './watch-cuba.js';
import {regionalCoast,shoreStroke} from './watch-regional.js';

// Tokyo Bay's existing game shoreline doubles as the network-free local chart.
function localCoast(coast){
  const path=new Path2D();
  for(const ring of coast.polygons){
    ring.forEach(([x,z],i)=>{
      const p=mercator(139.75+x/91000,35.25-z/111000);
      if(i)path.lineTo(p.x*1e6,p.y*1e6);
      else path.moveTo(p.x*1e6,p.y*1e6);
    });
    path.closePath();
  }
  return path;
}
const source='https://tiles.openfreemap.org';
export function watchMap(signal,coast,dirty,loadCuba,atlas){
  const tiles=new Map();
  let local,wanted=[],active=0,url,failed=false,cam;
  const picker=document.createElement('canvas').getContext('2d');
  const onBay=(lon,lat,pad=0)=>lon>=139.6-pad&&lon<=140.17+pad&&lat>=35-pad&&lat<=35.7+pad;
  let cuba,cubaReady,chart,chartId='';
  let alternative;
  const backup=regionalCoast(atlas,signal,data=>{
    if(!signal.aborted&&data){alternative=data;dirty();}
  });
  function localBackup(view){
    if(!view||view.zoom<10.25||!atlas||chartId||signal.aborted)return;
    const lon=longitude(view.x),lat=latitude(view.y);
    if(onBay(lon,lat)||nearCuba(view.bounds))return;
    backup(lon,lat);
  }
  const inside=(lon,lat,b)=>b&&lon>=b.w&&lon<=b.e&&lat>=b.s&&lat<=b.n;
  function localPath(lon,lat,pad=0){
    if(onBay(lon,lat,pad))return local??=localCoast(coast);
    if(chart&&lon>=chart.w-pad&&lon<=chart.e+pad&&lat>=chart.s-pad&&lat<=chart.n+pad)return chart.path();
    if(cuba&&nearCuba([lon,lat,lon,lat]))return cuba.path();
    if(alternative&&lon>=alternative.w-pad&&lon<=alternative.e+pad&&
       lat>=alternative.s-pad&&lat<=alternative.n+pad&&!restricted(lon,lat))return alternative.path();
  }
  function loadChart(view){
    const lon=longitude(view.x),lat=latitude(view.y);
    const next=view.zoom>=8.1&&!onBay(lon,lat)&&atlas?.charts.find(a=>inside(lon,lat,a)&&(a.size<400||
      a.key==='syowa'&&lat< -60&&lon<46||a.key==='redSea'&&lat<30&&lon>32));
    if((next?.key||'')===chartId)return;
    chartId=next?.key||'';chart=null;
    if(!next)return;
    atlas.portChart(next.key).then(data=>{
      if(signal.aborted||chartId!==next.key||!data?.polygons?.length)return;
      chart={...next,...cubaCoast(data.polygons),marks:data.marks||[],buildings:data.buildings,elevation:data.elevation};dirty();
    }).catch(()=>{if(chartId===next.key)chartId='';});
  }
  function water(lon,lat){
    const localWet=cuba?.water(lon,lat);
    if(localWet===false)return false;
    const p=mercator(lon,lat);
    const n=wanted[0]?.n;
    if(n){
      const a=wrap(p.x)*n,b=p.y*n;
      const d=tiles.get(wanted[0].z+'/'+Math.floor(a)+'/'+Math.floor(b))?.data;
      if(d&&(localWet==null||wanted[0].z>=10))return d.wet(a%1,b%1);
    }
    if(localWet!=null)return localWet;
    const path=localPath(lon,lat);
    if(path)return !picker.isPointInPath(path,p.x*1e6,p.y*1e6);
  }
  async function get(path,ctrl){
    const timer=setTimeout(()=>ctrl.abort(),8500);
    try{
      const r=await fetch(path,{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
      if(!r.ok)throw Error('Tile HTTP '+r.status);
      return path===source+'/planet'?await r.json():await r.arrayBuffer();
    }finally{clearTimeout(timer);}
  }
  const init=new AbortController();
  async function start(){
    try{
      const meta=await get(source+'/planet',init);
      url=meta.tiles?.find(t=>t.startsWith(source+'/planet/')&&t.includes('{x}')&&t.includes('{y}')&&t.includes('{z}'));
      if(!url)throw Error('No map layer');
      pump();
    }catch{failed=true;localBackup(cam);dirty();}
  }
  async function load(entry){
    active++;
    try{
      const [z,x,y]=entry.key.split('/');
      const buf=await get(url.replace('{z}',z).replace('{x}',x).replace('{y}',y),entry.ctrl);
      const n=2**z;
      if(!entry.ctrl.signal.aborted)entry.data=vectorTile(buf,+z,+z>=10&&cubaTerrainOnly(longitude((+x+.5)/n),latitude((+y+.5)/n)));
    }catch{entry.error=true;if(!entry.ctrl.signal.aborted)localBackup(cam);}
    finally{active--;if(!signal.aborted){dirty();pump();}}
  }
  function pump(){
    if(!url||signal.aborted)return;
    for(const {key} of wanted){
      if(active>=5)return;
      if(tiles.has(key))continue;
      const e={ctrl:new AbortController(),key};
      tiles.set(key,e);load(e);
    }
  }
  function sync(view){
    cam=view;loadChart(cam);wanted=atlas&&view.zoom<6?[]:tilesFor(cam);
    if(failed)localBackup(cam);
    if(loadCuba&&nearCuba(view.bounds)){
      cubaReady??=loadCuba().then(polygons=>{
        if(!signal.aborted){cuba=cubaCoast(polygons);dirty();}
      }).catch(()=>{});
    }
    const keep=new Set(wanted.map(t=>t.key));
    for(const [k,e] of tiles)if(!keep.has(k)){tiles.delete(k);e.ctrl.abort();}
    pump();
  }
  function draw(ctx,view,en){
    const {width:w,height:h,x,y,co,si,pitch,scale}=view;
    ctx.fillStyle=ocean;ctx.fillRect(0,0,w,h);
    ctx.save();
    ctx.translate(w/2,h/2);ctx.transform(co,-si*pitch,si,co*pitch,0,0);
    // Use a local origin for sub-pixel stability when magnified.
    const labels=[];let missing=0,errors=0;
    // Reproject the destination overview during the flight. Do not leave a
    // hard rectangle where a local harbour extract ends in the open sea.
    const overview=atlas&&cam&&cam!==view&&cam.zoom>=7&&cam.zoom<=9.1;
    const list=view===cam||overview?wanted:tilesFor(view);
    const localView=atlas&&localPath(longitude(x),latitude(y));
    if(localView&&view.zoom>=10.25){
      ctx.save();ctx.translate(-x*scale,-y*scale);ctx.scale(scale/1e6,scale/1e6);
      ctx.fillStyle='#4f756a';ctx.fill(localView);
      ctx.strokeStyle='#b0ddd3';ctx.lineWidth=1.25e6/scale;ctx.stroke(shoreStroke(localView));ctx.restore();
    }
    for(const t of list){
      const size=scale/t.n,left=(t.i/t.n-x)*scale,top=(t.j/t.n-y)*scale;
      const e=tiles.get(t.key);
      if(!e?.data){
        missing++;
        if(e?.error)errors++;
        const bay=view.bounds[0]<140&&view.bounds[2]>139.6&&view.bounds[1]<35.7&&view.bounds[3]>35;
        const path=localPath(longitude(view.x),latitude(view.y))||(bay?(local??=localCoast(coast)):cuba&&nearCuba(view.bounds)?cuba.path():null);
        if(path&&!localView){
          ctx.save();
          ctx.beginPath();ctx.rect(left,top,size,size);ctx.clip();
          ctx.translate(-x*scale,-y*scale);ctx.scale(scale/1e6,scale/1e6);
          ctx.fillStyle='#536f71';ctx.fill(path);
          ctx.strokeStyle='#9bc6bd';ctx.lineWidth=1e6/scale;ctx.stroke(shoreStroke(path));ctx.restore();
        }
        continue;
      }
      if(left> w||top>h||left+size< -w||top+size< -h)continue;
      ctx.drawImage(e.data.tile,left-.45,top-.45,size+.9,size+.9);
      for(const p of e.data.places){
        if(restricted(longitude(wrap((t.i+p.point[0]/512)/t.n)),latitude((t.j+p.point[1]/512)/t.n)))continue;
        const [i,j]=view.project((t.i+p.point[0]/512)/t.n,(t.j+p.point[1]/512)/t.n);
        if(i>15&&j>24&&i<w-15&&j<h-22)labels.push({...p,i,j});
      }
    }
    // A regional vector tile can also include islands outside coverage.
    // Mask only the excluded extent, retaining adjacent mainland and ports.
    ctx.fillStyle=ocean;
    for(const [l,t,r,b] of omittedRects){
      if(view.extent[0]>r||view.extent[2]<l||view.extent[1]>b||view.extent[3]<t)continue;
      ctx.fillRect((l-x)*scale-1,(t-y)*scale-1,(r-l)*scale+2,(b-t)*scale+2);
    }
    ctx.restore();
    if(missing&&!atlas){
      ctx.strokeStyle='#8bcbd81a';ctx.lineWidth=1;ctx.beginPath();
      const step=10**Math.floor(Math.log10(360*180/scale));
      for(let lon=Math.ceil(view.bounds[0]/step)*step;lon<=view.bounds[2];lon+=step){
        const u=lon/360+.5;ctx.moveTo(...view.project(u,view.extent[1]));ctx.lineTo(...view.project(u,view.extent[3]));
      }
      for(let lat=Math.ceil(view.bounds[1]/step)*step;lat<=view.bounds[3];lat+=step){
        const v=mercator(0,lat).y;ctx.moveTo(...view.project(view.extent[0],v));ctx.lineTo(...view.project(view.extent[2],v));
      }
      ctx.stroke();
    }
    ctx.save();ctx.textAlign='center';ctx.lineJoin='round';
    const used=[];
    for(const p of (atlas?[]:labels).sort((a,b)=>a.rank-b.rank)){
      const text=(en?p.en:p.ja)||p.name;
      if(!text||text.length>28||en&&needsLatin(text))continue;
      ctx.font=(p.rank<=4?'bold 14':'600 12')+'px system-ui';
      const d=ctx.measureText(text).width/2+13;
      if(used.some(q=>Math.abs(q.j-p.j)<32&&Math.abs(q.i-p.i)<q.d+d))continue;
      used.push({i:p.i,j:p.j,d});
      ctx.strokeStyle='#193648c7';ctx.lineWidth=3;ctx.strokeText(text,p.i,p.j);
      ctx.fillStyle='#f1f4e7';ctx.fillText(text,p.i,p.j);
    }
    ctx.restore();
    const bay=onBay(longitude(x),latitude(y));
    // Keep the globe behind an incomplete regional map. A failed source
    // must end the loading indicator even when there are no local tiles.
    if(atlas&&(failed||missing)&&view.zoom<10.25)return failed||errors?'offline':'loading';
    return errors||failed?(bay||chart||localView||cuba&&nearCuba(view.bounds)?'bay':'offline'):missing?'loading':'';
  }
  signal.addEventListener('abort',()=>{init.abort();for(const e of tiles.values())e.ctrl.abort();tiles.clear();},{once:true});
  start();
  return {sync,draw,water,localPath,localBackup,onBay,chart:()=>chart||alternative,marks:()=>chart?.marks||[],cubaReady:()=>cubaReady,cuba:()=>cuba,source:()=>url,failure:()=>failed,retry(){
    backup.reset();alternative=null;
    if(!cuba)cubaReady=null;
    for(const [key,e] of tiles)if(e.error)tiles.delete(key);
    if(failed){failed=false;start();}else pump();
  }};
}

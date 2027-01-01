import {islandMap,islandHit,openIsland} from './island-panel.js';
import coast from '../data/atlas-land.json' with {type:'json'};
import {atlasText,atlasEnglish} from './atlas-en.js';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),wrap=v=>v-360*Math.floor((v+180)/360);
function outlines(data){
  return data.map(row=>{
    const path=new Path2D();
    let x=0,y=0;
    for(let i=0;i<row.length;i+=2){
      x+=row[i];y-=row[i+1];
      if(!i)path.moveTo(x/1000,y/1000);else path.lineTo(x/1000,y/1000);
    }
    path.closePath();return path;
  });
}
const jpNames=[['日本海',134,39],['太平洋',145,30],['東シナ海',124,29],['オホーツク海',148,46]];
const globalNames=[['太平洋',-154,6],['大西洋',-34,24],['インド洋',74,-19],['北極海',4,83],['南極海',-50,-66]];
export function createChart(canvas,tip,choose,describe){
  const c=canvas.getContext('2d'),land=outlines(coast.world),jp=outlines(coast.jp);
  let w=0,h=0,scale=1,basis=1,lon,lat,scope='jp',items=[],selection,selectedLine,marks=[],tracks=[],hover;
  let islands=[],focusId;
  window.addEventListener('uraga-islands',()=>schedule());
  let pointers=new Map(),span=0,drag=false,frame=null;
  const sy=()=>scope==='jp'?1.18:1;
  const xy=(x,y)=>[w/2+scale*wrap(x-lon),h/2+(lat-y)*scale*sy()];
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(draw);};
  function zoom(factor,x=w/2,y=h/2){
    const next=clamp(scale*factor,basis*.82,basis*(scope==='jp'?260:2600));
    lon=wrap(lon+(x-w/2)*(1/scale-1/next));lat=clamp(lat-(y-h/2)*(1/scale-1/next)/sy(),-89,89);
    scale=next;hover=null;tip.hidden=true;schedule();
  }
  function measure(){
    w=canvas.clientWidth;h=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
    basis=scope==='jp'?Math.min(w/33,h/29):Math.min(w/365,h/177);
  }
  function home(next=scope){
    focusId=null;
    scope=next;lon=next==='jp'?137.7:13;lat=next==='jp'?34.7:6;
    measure();scale=basis;tip.hidden=true;hover=null;schedule();
  }
  const anchor=p=>scope==='jp'&&p.both&&p.line.length?p.line[0]:[p.lon,p.lat];
  function bay(){
    focusId=null;
    lon=139.76;lat=35.395;scale=Math.min(w/1.08,h/1.32);hover=null;tip.hidden=true;schedule();
  }
  function focus(p,reset=false){
    if(p.main&&scope==='jp')return bay();
    focusId=/^jp-\d+$/.test(p.id)?p.id:null;
    [lon,lat]=anchor(p);scale=Math.max(reset?basis:scale,Math.min(w,h)/(p.port?1.25:8));schedule();
  }
  new ResizeObserver(()=>{
    if(!canvas.clientWidth)return;
    const ratio=w&&basis?scale/basis:1;
    measure();scale=ratio*basis;schedule();
  }).observe(canvas);
  function draw(){
    frame=null;
    if(!w||!h)return;
    const yscale=sy()*scale;
    const sea=c.createRadialGradient(w*.5,h*.38,0,w*.5,h*.48,Math.max(w,h)*.72);
    sea.addColorStop(0,'#174d62');sea.addColorStop(1,'#081f32');c.fillStyle=sea;c.fillRect(0,0,w,h);
    for(let i=-1;i<=1;i++){
      const left=w/2-(lon+180-360*i)*scale;
      if(left>w||left+360*scale<0)continue;
      c.save();c.translate(left+180*scale,h/2+lat*yscale);c.scale(scale,yscale);
      function paint(lines){
        c.fillStyle='#325862';c.strokeStyle='#78a499';c.lineWidth=.85/scale;
        for(const path of lines){c.fill(path);c.stroke(path);}
      }
      if(scale>7&&left+(180+119)*scale<w&&left+(180+158)*scale>0){
        c.save();c.beginPath();c.rect(-180,-90,360,180);c.rect(119,-52,39,33);c.clip('evenodd');paint(land);c.restore();
        c.beginPath();c.rect(119.001,-51.99,38.99,32.98);c.clip();paint(jp);
      }else paint(land);
      c.restore();
    }
    c.lineWidth=1;c.strokeStyle='#bdeaff19';c.fillStyle='#badfe680';c.font='10px system-ui';
    const step=[.005,.01,.02,.05,.1,.2,.5,1,2,5,10,20,30,60,90].find(n=>n*scale>65)??90;
    c.beginPath();
    for(let x=-180;x<180;x+=step){
      const [u]=xy(x,lat);if(u<0||u>w)continue;
      c.moveTo(u,0);c.lineTo(u,h);c.fillText(Math.abs(+x.toFixed(3))+'°'+(x<0?'W':'E'),u+4,h-9);
    }
    for(let y=-90;y<90;y+=step){
      const [,v]=xy(lon,y);if(v<0||v>h)continue;
      c.moveTo(0,v);c.lineTo(w,v);c.fillText(Math.abs(+y.toFixed(3))+'°'+(y<0?'S':'N'),8,v-4);
    }
    c.stroke();c.font='600 13px system-ui';c.fillStyle='#bbe6ec77';
    for(const [txt,x,y] of scale>7?jpNames:globalNames){const [a,b]=xy(x,y);c.fillText(atlasText(txt),a,b);}
    tracks=[];marks=[];
    function course(p,hot=false){
      if(p.line.length<2||!p.hasStandard&&!hot)return;
      const path=new Path2D();let prev=null,visible=false;
      for(const [a,b] of p.line){
        const [x,y]=xy(a,b);
        if(!prev||Math.abs(x-prev[0])>180*scale)path.moveTo(x,y);
        else path.lineTo(x,y);
        if(x>-20&&x<w+20&&y>-20&&y<h+20)visible=true;
        prev=[x,y];
      }
      if(!visible)return;
      c.strokeStyle=hot?'#ffdb61':p.why?'#8e9da04d':'#b1c4ccad';c.lineWidth=hot?3:1.4;if(!p.hasStandard)c.setLineDash([4,4]);c.stroke(path);c.setLineDash([]);
      if(!hot)tracks.push({path,p});
    }
    for(const p of items)course(p);
    if(selection)course(selectedLine?{...selection,line:selectedLine}:selection,true);
    if(hover&&hover!==selection)course(hover,true);
    const bins=new Map(),pitch=w<550?30:32;
    for(const p of items){
      const [x,y]=xy(...anchor(p));
      if(x<-5||y<-5||x>w+5||y>h+5)continue;
      let k=Math.round(x/pitch)+','+Math.round(y/pitch);
      if(!bins.has(k))for(const [key,b] of bins){if(Math.hypot(b.x-x,b.y-y)<21){k=key;break;}}
      if(!bins.has(k))bins.set(k,{x,y,list:[]});
      const group=bins.get(k);
      if(p===selection||p.main||!p.why&&group.list[0]?.why){group.x=x;group.y=y;group.list.unshift(p);}
      else group.list.push(p);
    }
    marks=[...bins.values()].sort((a,b)=>Number(a.list.includes(selection))-Number(b.list.includes(selection)));
    const taken=marks.map(({x,y,list})=>{
      const d=list.length>1?12:8;
      return [x-d,y-d,x+d,y+d];
    });
    for(const layer of canvas.parentElement.querySelectorAll('.atlasZoom,#atlasLegend,small')){
      const {offsetLeft:x,offsetTop:y,offsetWidth:a,offsetHeight:b}=layer;
      taken.push([x-3,y-3,x+a+3,y+b+3]);
    }
    islands=scope==='foreign'?[]:islandMap(c,{lon,lat,w,h,scale,xy,en:atlasEnglish(),avoid:taken,outlines:true,focusId});
    for(const {x,y,list} of marks){
      const active=list.includes(selection)||list.includes(hover),size=list.length>1?11:active?7:5;
      const tint=list.every(p=>p.why)?'#75949c':active?'#ffe179':list[0].port?'#9cf7db':'#93d9ff';
      if(active){c.fillStyle='#ffdf7138';c.beginPath();c.arc(x,y,size+7,0,Math.PI*2);c.fill();}
      c.fillStyle=tint;c.lineWidth=2;c.strokeStyle='#092533';c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();c.stroke();
      if(list.length>1){c.fillStyle='#0b2833';c.font='bold 11px system-ui';c.textAlign='center';c.fillText(list.length,x,y+4);c.textAlign='left';}
    }
    c.font='600 12px system-ui';c.lineJoin='round';
    for(const {x,y,list} of [...marks].reverse()){
      const p=list.includes(selection)?selection:list.includes(hover)?hover:list[0];
      const active=p===selection||p===hover;
      const label=atlasEnglish()?p.en.split(/[→·]/)[0].trim():p.name.split(/[→・· ]/)[0];
      // An overseas passage uses its Japanese departure point in the domestic view.
      const name=scope==='jp'&&p.both&&p.line.length?(atlasEnglish()?'To '+label:label+'行'):label;
      const width=c.measureText(name).width;
      if(!active&&marks.length>30&&!p.port&&!p.main)continue;
      for(const [u,v] of [[x+15,y],[x-width-15,y],[x-width/2,y-22],[x-width/2,y+22]]){
        if(u<4||u+width>w-8||v<10||v>h-18)continue;
        if(taken.some(([l,t,r,b])=>u<r+2&&u+width>l-2&&v-9<b&&v+9>t))continue;
        taken.push([u,v-9,u+width,v+9]);c.lineWidth=3;c.strokeStyle='#082335';c.strokeText(name,u,v+4);
        c.fillStyle=active?'#ffe179':'#e6f3f3';c.fillText(name,u,v+4);break;
      }
    }
    canvas.dataset.records=items.length;canvas.dataset.pins=marks.length;
    canvas.dataset.visible=marks.reduce((n,m)=>n+m.list.length,0);
  }
  function hit(x,y){
    const nearest=marks.map(p=>({p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];
    if(nearest?.d<15)return nearest.p.list;
    const ratio=canvas.width/w;c.lineWidth=11;
    const track=tracks.find(a=>c.isPointInStroke(a.path,x*ratio,y*ratio));
    return track?[track.p]:[];
  }
  const sep=()=>{const [a,b]=[...pointers.values()];return b?Math.hypot(a[0]-b[0],a[1]-b[1]):0;};
  // A tap opens a list under the contact. Do not activate a newly inserted
  // row with the compatibility click that follows the same touch.
  canvas.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.offsetX,e.offsetY]);
    span=sep();drag=pointers.size>1;
  };
  canvas.onpointermove=e=>{
    const x=e.offsetX,y=e.offsetY,old=pointers.get(e.pointerId);
    if(old){
      const dx=x-old[0],dy=y-old[1];if(!drag&&Math.hypot(dx,dy)<4)return;
      drag=true;pointers.set(e.pointerId,[x,y]);tip.hidden=true;hover=null;
      if(pointers.size>1){const d=sep();if(d&&span)zoom(d/span);span=d;}
      else{lon=wrap(lon-dx/scale);lat=clamp(lat+dy/(scale*sy()),-89,89);schedule();}
      return;
    }
    if(e.pointerType!=='mouse')return;
    const matches=hit(x,y);hover=matches[0];tip.hidden=!hover;
    canvas.style.cursor=hover?'pointer':'grab';
    if(hover){
      tip.textContent=describe(hover)+(matches.length>1?atlasEnglish()?'\n'+matches.length+' nearby locations · Click for list':'\n周辺の地点数 '+matches.length+'　押すと内訳を表示':'');
      tip.style.left=Math.max(5,Math.min(w-tip.offsetWidth-5,x+13))+'px';
      tip.style.top=Math.max(4,Math.min(h-tip.offsetHeight-5,y+15))+'px';
    }
    schedule();
  };
  canvas.onpointerleave=()=>{tip.hidden=true;hover=null;schedule();};
  canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true;};
  canvas.onpointerup=e=>{
    pointers.delete(e.pointerId);if(drag)return;
    const matches=hit(e.offsetX,e.offsetY);
    if(!matches.length){
      const entry=islandHit(islands,e.offsetX,e.offsetY);
      if(entry)openIsland(entry,atlasEnglish(),r=>focus({...r,port:true}));
      return;
    }
    tip.hidden=true;hover=null;
    if(matches.length>1){
      choose(matches[0],matches);
    }else choose(matches[0]);
  };
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0035),e.offsetX,e.offsetY);};
  return {home,bay,focus,zoom,update(list,p,line){items=list;selection=p;selectedLine=line;tip.hidden=true;hover=null;schedule();}};
}

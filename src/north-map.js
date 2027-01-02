import {northText} from './north-en.js';
import {rad,m,clamp,offset,move,polar} from './north-voyage.js';
import {wrap} from './north-weather.js';
import {ports,marks,routes} from './north-routes.js';
import {drawLand,isLand} from './north-land.js';
import {laneChart} from './hormuz-watch.js';
import {laneOverlay} from './coastal-water.js';
import {gulfTarget} from './gulf-targets.js';
import {gulfAids} from './gulf-marks.js';
import {gulfTraffic,gulfTrip} from './gulf-traffic.js';

function routesForBuoy(t){
  if(t.route.id==='me'||t.route.id==='me-japan'||t.route.id==='me-yanbu')return t.points[0];
  const point=routes.find(s=>s.id==='me')?.points[0];
  return point&&{lon:point[0],lat:point[1]};
}

// Stereographic projection centred on the pole keeps local angles and has
// no cut at the date line. The mini chart is true north up at own ship.
function projection(track,centre,w,h,scope){
  const {points,route}=track,big=!scope,high=polar(route.region);
  const lats=points.map(p=>p.lat),lons=points.map(p=>wrap(p.lon-points[0].lon));
  const lat0=big?(Math.min(...lats)+Math.max(...lats))/2:centre.lat;
  const span=Math.max(...lons)-Math.min(...lons);
  const lon0=!big?centre.lon:high&&span>100?(route.region==='ne'?109:-120):
    wrap(points[0].lon+(Math.min(...lons)+Math.max(...lons))/2);
  const cos=Math.cos(lat0*rad),radius=lat=>m/rad*(1+Math.sin(lat0*rad))*Math.tan((90-lat)*rad/2);
  const origin=high?radius(lat0):0;
  const xy=(lon,lat)=>{
    if(!high)return [wrap(lon-lon0)*m*cos,(lat0-lat)*m];
    const a=(lon-lon0)*rad,r=radius(lat);
    return [r*Math.sin(a),r*Math.cos(a)-origin];
  };
  const dots=points.map(p=>xy(p.lon,p.lat)),x=dots.map(p=>p[0]),y=dots.map(p=>p[1]);
  const mx=big?(Math.min(...x)+Math.max(...x))/2:0,my=big?(Math.min(...y)+Math.max(...y))/2:0;
  const scale=big?Math.min(w*.78/Math.max(500,Math.max(...x)-Math.min(...x)),h*.69/Math.max(500,Math.max(...y)-Math.min(...y))):w/(scope*1852);
  const proj=(lon,lat)=>{const [u,v]=xy(lon,lat);return [w*.5+(u-mx)*scale,h*.5+(v-my)*scale];};
  function angle(p,heading){
    const a=heading*rad;
    return high?a+(lon0-p.lon)*rad:Math.atan2(Math.sin(a)*cos/Math.cos(p.lat*rad),Math.cos(a));
  }
  return {lon0,lat0,scale,proj,angle,high};
}

function grid(g,w,h,{high,scale,proj,lat0,lon0}){
  const step=min=>{
    const unit=10**Math.floor(Math.log10(min));
    return unit*([1,2,5,10].find(v=>unit*v>=min)??10);
  };
  const dy=step(33/(scale*m)),dx=step(37/(scale*m*Math.cos(lat0*rad)));
  const span=Math.hypot(w,h)/scale/m;
  g.beginPath();g.strokeStyle='#9fe5ea1a';g.lineWidth=1;
  if(high){
    const [x,y]=proj(lon0,90),r=Math.hypot(w,h)+Math.hypot(x,y),gap=dx>=10?15:dx;
    const half=Math.min(180,span*2/Math.cos(lat0*rad));
    for(let lon=Math.ceil((lon0-half)/gap)*gap;lon<lon0+half;lon+=gap){
      const a=(lon-lon0)*rad;
      g.moveTo(x,y);g.lineTo(x+r*Math.sin(a),y+r*Math.cos(a));
    }
    for(let lat=Math.ceil((lat0-span*2)/dy)*dy;lat<Math.min(90,lat0+span*2);lat+=dy){
      const r=proj(lon0,lat)[1]-y;
      g.moveTo(x+r,y);g.arc(x,y,r,0,2*Math.PI);
    }
  }else{
    const [x,y]=proj(Math.floor(lon0/dx)*dx,Math.floor(lat0/dy)*dy);
    const gap=dx*m*scale*Math.cos(lat0*rad);
    for(let u=x%gap;u<w;u+=gap){g.moveTo(u,0);g.lineTo(u,h);}
    for(let v=y%(dy*m*scale);v<h;v+=dy*m*scale){g.moveTo(0,v);g.lineTo(w,v);}
  }
  g.stroke();
}

// Keep the same curved-track, lateral rescue and manual steering offsets as
// the 3D fleet. Project each geographic position even on the full chart.
function escort(track,s,v){
  const h=s.heading*rad,side=v.side||0,onTrack=s.pilot&&!s.rejoining;
  const pos=track.position(s.at+v.offset),d=offset(s,pos);
  const x=(onTrack?d.x:v.offset*Math.sin(h))+Math.cos(h)*side;
  const z=(onTrack?d.z:-v.offset*Math.cos(h))+Math.sin(h)*side;
  const p=move(s,x,z);
  if(isLand(p.lon,p.lat)||Math.hypot(x,z)<Math.min(s.ship.beam+v.beam,60))return;
  return {...p,heading:onTrack?pos.heading:s.heading};
}

export function chartView(canvas,track,centre,scope,ready,active,ice){
  const dpr=Math.min(2,devicePixelRatio),w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return [];
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  }
  const g=canvas.getContext('2d'),big=scope===0,small=h<145||w<240;
  g.setTransform(dpr,0,0,dpr,0,0);
  const {points,stages}=track,map=projection(track,centre,w,h,scope);
  const {high,lon0,lat0,scale,proj,angle}=map,draw=p=>proj(p.lon,p.lat);
  const water=g.createLinearGradient(0,0,w,h);
  water.addColorStop(0,'#133e54');water.addColorStop(1,'#071f34');g.fillStyle=water;g.fillRect(0,0,w,h);
  grid(g,w,h,map);
  if(ready){
    g.save();drawLand(g,proj,lon0,lat0,big?12000000:Math.hypot(w,h)/scale);g.restore();
  }
  laneChart(g,proj,track);
  laneOverlay(g,proj,track,northText);
  // Flight along each leg is linear in wrapped longitude and latitude.
  g.beginPath();g.moveTo(...draw(points[0]));
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dl=wrap(b.lon-a.lon);
    const n=high?Math.max(1,Math.ceil(Math.abs(dl))):1;
    for(let j=1;j<n;j++)g.lineTo(...proj(a.lon+dl*j/n,a.lat+(b.lat-a.lat)*j/n));
    g.lineTo(...draw(b));
  }
  g.lineJoin='round';g.strokeStyle='#072438';g.lineWidth=4.5;g.stroke();
  g.strokeStyle='#73ffdc';g.lineWidth=1.7;g.stroke();
  if(!active&&track.zones){
    for(const {start,end,color} of track.zones){
      g.beginPath();g.moveTo(...draw(start));
      for(const p of points)if(p.at>start.at&&p.at<=end.at)g.lineTo(...draw(p));
      g.strokeStyle=color;g.lineWidth=2.4;g.stroke();
    }
  }

  const boxes=[],labels=[],hits=[],seen=new Set();
  const busy=(x,y,r,b)=>boxes.some(([l,t,u,v])=>x<u&&r>l&&y<v&&b>t);
  const visible=(x,y)=>x>=0&&x<=w&&y>=0&&y<=h;
  const text=(str,x,y,color)=>{
    g.strokeStyle='#062233';g.lineWidth=3.5;g.strokeText(str,x,y);
    g.fillStyle=color;g.fillText(str,x,y);
  };
  const compassAngle=angle(centre,0),polarFull=big&&high;
  g.font='bold 11px system-ui';
  const cx=w-14,cy=15;
  g.save();g.translate(cx,cy);g.rotate(compassAngle);
  g.beginPath();g.moveTo(0,-9);g.lineTo(5,6);g.lineTo(0,3);g.lineTo(-5,6);g.closePath();
  g.fillStyle='#d9fbff';g.strokeStyle='#092539';g.lineWidth=2;g.stroke();g.fill();g.restore();
  const legend=polarFull?northText(active?'自船の北':'起点の北'):'N';
  const left=cx-11-g.measureText(legend).width;
  text(legend,left,cy+4,'#ddf6fb');boxes.push([left-4,0,w,28]);
  const nm=w/scale/1852*.24,base=10**Math.floor(Math.log10(nm));
  const unit=base*(nm>=base*5?5:nm>=base*2?2:1),len=unit*1852*scale;
  const caption=Number(unit.toPrecision(2))+' NM';
  g.fillStyle='#ddf6fb';g.fillRect(9,h-9,len,2);text(caption,9,h-14,'#ddf6fb');
  boxes.push([0,h-28,14+Math.max(len,g.measureText(caption).width),h]);

  const ships=[];
  function vessel(p,own){
    const [x,y]=draw(p);
    if(!visible(x,y))return;
    const r=own?(small?8:big||scope<5?11:7):Math.min(5,...ships.map(([u,v,size])=>Math.hypot(x-u,y-v)-size-.5));
    if(r<3||(!own&&busy(x-r,y-r,x+r,y+r)))return;
    ships.push([x,y,r]);
    g.save();g.translate(x,y);g.rotate(angle(p,p.heading));
    g.fillStyle=own?'#ffbb63':'#a5d5ff';g.strokeStyle='#08253c';g.lineWidth=1.3;
    g.beginPath();g.moveTo(0,-r);g.lineTo(.6*r,.78*r);g.lineTo(0,.48*r);g.lineTo(-.6*r,.78*r);
    g.closePath();g.fill();g.stroke();g.restore();
  }
  if(active){
    vessel(centre,true);
    if(gulfTrip(centre))gulfTraffic(centre,(_key,spec,p)=>vessel(p,false),Math.hypot(w,h)/scale);
    for(const v of ice?.ships??[]){
      if(v.own)continue;
      const p=escort(track,centre,v);
      if(p)vessel(p,false);
    }
    if(gulfTrip(centre)&&scope>0&&scope<=20){
      const departure=routesForBuoy(track);
      if(departure)for(const v of gulfAids(departure,track.route.id)){
        const [x,y]=draw(v);
        if(!visible(x,y)||ships.some(([u,v,r])=>Math.hypot(x-u,y-v)<r+3))continue;
        g.fillStyle=v.chart;g.strokeStyle='#172e40';g.lineWidth=1;
        g.beginPath();g.arc(x,y,3.2,0,2*Math.PI);g.fill();g.stroke();
        if(scope<=5)text(v.code,x+5,y-2,v.chart);
      }
    }
    for(const [x,y,r] of ships)boxes.push([x-r-1,y-r-1,x+r+1,y+r+1]);
  }

  // Resolve symbol and label collisions separately. A stage coincident with
  // own ship can still be named; an identically named port is not repeated.
  function tag(p,accent=false){
    const [x,y]=draw(p);
    if(!visible(x,y)||seen.has(p.name))return;
    seen.add(p.name);
    const r=accent?4:2.5,color=accent?'#ffd587':'#e3fbff';
    if(!busy(x-r,y-r,x+r,y+r)){
      g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
      boxes.push([x-r-1,y-r-1,x+r+1,y+r+1]);
    }
    labels.push({x,y,name:p.name,accent,color});
  }
  if(active&&centre.dock?.phase==='transit'){
    g.save();g.beginPath();g.moveTo(...draw(centre));g.setLineDash([5,3]);
    if(centre.dock.brake)g.lineTo(...draw(centre.dock.brake.end));
    for(const p of centre.dock.path)g.lineTo(...draw(p));
    g.strokeStyle='#ffca74';g.lineWidth=2;g.stroke();g.restore();
  }
  const gulfPort=active&&centre.dock?ports.find(p=>p.key===centre.dock.key):
    ready&&track.route.gulf&&!big&&scope<=1.5&&ports.find(p=>p.gulf&&p.key===track.route.key);
  if(gulfPort&&offset(gulfPort,centre).d<scope*1852){
    const target=centre.dock?.t||gulfTarget(gulfPort);
    if(target){
      const [x,y]=draw(target.point),start=draw(gulfPort),color='#ffa98d';
      if(target.edge){
        g.beginPath();g.moveTo(...draw(target.edge[0]));g.lineTo(...draw(target.edge[1]));
        g.strokeStyle='#042331';g.lineWidth=5;g.stroke();
        g.strokeStyle=color;g.lineWidth=2.6;g.stroke();
      }
      if(visible(x,y)){
        g.beginPath();g.moveTo(x,y-6);g.lineTo(x+6,y);g.lineTo(x,y+6);g.lineTo(x-6,y);g.closePath();
        g.fillStyle=color;g.fill();g.strokeStyle='#341e23';g.lineWidth=1.5;g.stroke();
        boxes.push([x-7,y-7,x+7,y+7]);
        labels.push({x,y,name:target.buoy?'沖合ブイ':'接岸目標',accent:true,color});
      }
      if(!centre.dock&&visible(...start)){
        seen.add(gulfPort.name);
        tag({...gulfPort,name:'出航点'},true);
      }
    }
  }
  for(const i of [0,stages.length-1,...stages.map((_,i)=>i).slice(1,-1)]){
    const p=stages[i];
    tag(p,i===0||i===stages.length-1);
    hits.push({i,xy:draw(p)});
  }
  if(!big){
    for(const p of ports)if(p.region===track.route.region&&offset(centre,p).d<scope*1852)tag(p);
    if(scope<30)for(const p of marks)tag(p);
  }
  for(const {x,y,name:label,accent,color} of labels){
    const name=northText(label);
    const size=(small?11:12)+(accent?1:0);
    g.font=(accent?'bold ':'')+size+'px system-ui';
    const tw=g.measureText(name).width;
    if(tw>w-12)continue;
    const mid=clamp(x-tw/2,6,w-tw-6);
    for(const d of [9,17,28]){
      const tries=[[mid,y-d],[mid,y+d+size],[x+d,y+size*.4],[x-tw-d,y+size*.4]];
      let placed=false;
      for(const [u,v] of tries){
        const box=[u-4,v-size-3,u+tw+4,v+5];
        if(box[0]<1||box[1]<1||box[2]>w-1||box[3]>h-1||busy(...box))continue;
        boxes.push(box);text(name,u,v,color);placed=true;break;
      }
      if(placed)break;
    }
  }
  return hits;
}

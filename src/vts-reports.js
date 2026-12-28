import {project,unproject} from './coordinates.js';
import {internationalVTS} from './vts-registry.js';

// Quoted dimensions describe reporting systems. Small event tolerances for
// point symbols are graphical only, never vessel restrictions or clearances.
const dm=(d,m)=>d+m/60;
const gate=(name,a,b,event=false)=>({name,points:[a,b],event});
const point=(name,lon,lat,event=false)=>({name,points:[[lon,lat]],event});
const parallel=(name,lon,s,n,event=false)=>gate(name,[lon,s],[lon,n],event);
function circle(name,lon,lat,nm,event=false){
  const points=[];
  for(let i=0;i<=96;i++){
    const a=Math.PI*i/48;
    points.push([lon+nm*Math.sin(a)/(60*Math.cos(lat*Math.PI/180)),lat+nm*Math.cos(a)/60]);
  }
  return {name,points,event};
}
// Meridians are clipped to the local chart. The visible section is not an
// invented statutory endpoint. Sector boundaries are not automatic reports.
const strait=[
  gate('STRAITREP · Tg Piai',[dm(103,30.75),dm(1,15.50)],[dm(103,24.35),dm(1,9.20)],true),
  parallel('VTIS 7 / 8',dm(103,44.6),1.12,1.235),
  parallel('VTIS 8 / 9',dm(104,2.1),1.15,1.32),
  parallel('STRAITREP E',dm(104,23),1.14,1.455),
  point('Karang Galang',dm(104,11.37),dm(1,9.58)),
  point('Pulau Jangkat',dm(103,42.62),dm(0,57.89))
];
const sanPedro=circle('VMRS 25 NM',-dm(118,17.6),dm(33,42.3),25);
const bcr=circle('Constanța 12 NM',dm(28,39.6),dm(44,10.2),12,true);
const features={
  gibraltar:[parallel('GIBREP · Tarifa',-5.25,35.7,36.18,'west'),
    parallel('GIBREP · Tangier',-dm(5,58),35.64,36.16,'east')],
  dover:[gate('CALDOVREP · Dover',[dm(1,27),dm(51,23)],[dm(2,33),dm(51,5)],'west'),
    point('Bassurelle',dm(0,57.8),dm(50,32.8))],
  // KM 130/2020 p.22 §12(f). Clip the two latitudes to the strait
  // in this chart. They apply to entry from the south / north only.
  sunda:[gate('SUNDAREP · 06°00′ S',[105.72,-6],[105.92,-6],'north'),
    gate('SUNDAREP · 05°45′ S',[105.8,-5.75],[105.99,-5.75],'south')],
  malacca:strait,singapore:strait,singaporeStrait:strait,
  blacksea:[bcr],blackFree:[bcr],
  losangeles:[sanPedro],longbeach:[sanPedro],
  kaohsiung:[circle('VIS · 20 NM',dm(120,17+29/60),dm(22,34+54.8/60),20)],
  qingdao:[{name:'Qingdao VTS',event:true,points:[
    [dm(120,35+4.5/60),dm(36,5.5)],[dm(120,35+4.5/60),dm(35,59+47.2/60)],
    [dm(120,29+34.2/60),dm(35,57+38.7/60)],[dm(120,26+38.8/60),dm(35,56+31/60)],
    [dm(120,13.6),dm(35,56+31/60)]
  ]}],
  darwin:[point('Darwin A',dm(130,41.14),-dm(12,18.27),true),point('Darwin B',dm(130,46.64),-dm(12,25.28),true)]
};
const useRoute=(mode,ll)=>{
  if(mode==='blackFree')return ll.lat>43.9&&ll.lon<29.1?'blacksea':null;
  if(mode==='redSea'){
    if(ll.lat<13.2)return 'aden';
    if(ll.lat>=29.75&&ll.lat<=31.5&&ll.lon>32&&ll.lon<32.9)return 'suez';
    if(ll.lat>=39.8&&ll.lat<40.6&&ll.lon>25.9&&ll.lon<27)return 'dardanelles';
    if(ll.lat>=40.8&&ll.lat<41.4&&ll.lon>28.8&&ll.lon<29.3)return 'bosporus';
    return null;
  }
  return mode;
};
export function vtsFeatures(mode){return features[mode]??[];}
export function routeStation(mode,ll){
  const key=useRoute(mode,ll),entry=internationalVTS[key];
  if(!entry)return null;
  let station=entry.station;
  if(features[mode]===strait){
    if(ll.lon>=dm(104,2.1)&&ll.lon<dm(104,23))station='STRAITREP · VTIS E 10';
    if(ll.lon>=dm(103,44.6)&&ll.lon<dm(104,2.1))station='STRAITREP · VTIS C 14';
    if(ll.lon>=dm(103,30.75)&&ll.lon<dm(103,44.6))station='STRAITREP · VTIS W 73';
  }
  return {...entry,station};
}

function crossed(a,b,c,d){
  const side=(p,q,r)=>(r.lon-p.lon)*(q.lat-p.lat)-(r.lat-p.lat)*(q.lon-p.lon);
  const x={lon:c[0],lat:c[1]},y={lon:d[0],lat:d[1]};
  return side(x,y,a)!==0&&side(x,y,a)*side(x,y,b)<=0&&side(a,b,x)*side(a,b,y)<=0;
}
export function passageEvent(mode,old,ll){
  for(const f of vtsFeatures(mode)){
    if(f.event==='north'&&ll.lat<=old.lat||f.event==='south'&&ll.lat>=old.lat)continue;
    if(!f.event||f.event==='east'&&ll.lon<=old.lon||f.event==='west'&&ll.lon>=old.lon)continue;
    if(f.points.length===1){
      const [[x,y]]=f.points;
      const range=p=>111000*Math.hypot((p.lon-x)*Math.cos(y*Math.PI/180),p.lat-y);
      if(range(ll)<350&&range(old)>=350)return f.name;
    }
    for(let i=1;i<f.points.length;i++)if(crossed(old,ll,f.points[i-1],f.points[i]))return f.name;
  }
  return '';
}

// Plot reporting lines underneath land, then place captions on top so
// coastline clipping cannot hide a report name at the end of a line.
export function drawReports(ctx,sim,x,y,w,h,line,full,en){
  const chart=sim.west?.route?.chart,convert=chart?.toLocal??project;
  const entry=routeStation(sim.mode,unproject(sim.own));
  if(!entry&&!features[sim.mode])return;
  const color='#f2acf4',labels=[];
  ctx.save();
  for(const f of vtsFeatures(sim.mode)){
    const points=f.points.map(p=>convert(...p));
    if(chart?.bounds){
      const [lon1,lat1,lon2,lat2]=chart.bounds;
      if(f.points.every(p=>p[0]<lon1)||f.points.every(p=>p[0]>lon2)||f.points.every(p=>p[1]<lat1)||f.points.every(p=>p[1]>lat2))continue;
    }
    let pos=points[0];
    if(points.length===1){
      ctx.beginPath();ctx.arc(x(pos),y(pos),4,0,Math.PI*2);
      ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.stroke();
    }else{
      line(points,color,1.6,[8,4,1,4]);
      pos=points.find(p=>x(p)>38&&x(p)<w-38&&y(p)>32&&y(p)<h-32)??pos;
    }
    if(full)labels.push([x(pos),y(pos)-7,f.name,color,11]);
  }
  ctx.restore();
  if(full&&entry?.sources.length){
    const [,north,,south]=sim.west.geography.bounds;
    const top=y({z:north}),bottom=y({z:south});
    if(bottom-top>72)labels.push([w/2,top+16,(en?'Traffic service · ':'船舶交通情報 · ')+entry.station,color,12]);
  }
  if(labels.length)return label=>{for(const args of labels)label(...args);};
}

export function reportPanel(horn,tr){
  const panel=document.createElement('div');
  panel.id='vtsReport';panel.hidden=true;
  panel.style.cssText='padding:4px 9px;border-top:1px solid #93f6ff33;font-size:11px;line-height:1.35;overflow-wrap:anywhere';
  const header=document.createElement('strong'),caption=document.createElement('div');
  header.style.color='#f1b5fc';
  panel.append(header,caption);horn.before(panel);
  let previous,old,stamp,event='',until=0;
  return sim=>{
    if(!sim.west?.route?.chart||sim.cover||sim.ended){
      panel.hidden=true;previous=old=stamp=null;return;
    }
    const now=sim.time,loc=unproject(sim.own),entry=routeStation(sim.mode,loc);
    if(!entry){panel.hidden=true;previous=old=stamp=null;return;}
    if(previous!==sim||!old||old.time>now){event='';until=0;}
    else if(now>old.time&&now-old.time<120){
      const signal=passageEvent(sim.mode,old,loc);
      if(signal){event=signal;until=now+40;}
    }
    old={...loc,time:now};previous=sim;
    if(now>=until)event='';
    const key=[entry.station,event,tr(0,1)].join('|');
    if(stamp===key&&!panel.hidden)return;
    stamp=key;panel.hidden=false;
    header.textContent=event?tr('模擬位置通報 · ','Sim. report · ')+event:
      tr('交通情報 · ','Traffic · ')+entry.station;
    caption.textContent=tr(entry.ja,entry.en);
    for(const [i,url] of entry.sources.entries()){
      const link=document.createElement('a');link.href=url;link.rel='noopener noreferrer';link.target='_blank';
      link.textContent=' '+tr('出典','Source')+(i?i+1:'');
      link.style.cssText='color:#a5e8fd;text-decoration:underline';
      caption.append(link);
    }
    panel.title=tr('字幕演習のみ。送信なし。通報対象・海域は一部再現','Practice captions only. Nothing transmitted. Partial coverage.');
  };
}


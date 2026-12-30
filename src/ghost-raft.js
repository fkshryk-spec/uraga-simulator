// Estimates for the simulator. All vectors are metres east/south.
// A neighbour can publish a pose, never an instruction to move or end a voyage.
import {gl} from './ghost-language.js';

const rad=Math.PI/180,kt=1852/3600;
const clip=(v,n)=>Math.max(-n,Math.min(n,v));
const phases=['','approach','lines','tied','release','clear'];
const key=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v);
export function velocity(s,heading,play,north){
  if(!play||s.mooring||s.moored||s.dock?.phase==='connected')return {vx:0,vz:0};
  if(north&&s.ghostSelf?.overGround)return s.ghostSelf.overGround;
  const v=north?s.speed*kt:s.own.speed;
  return {vx:north?Math.sin(heading)*v:s.groundVx??Math.sin(heading)*v,
    vz:north?-Math.cos(heading)*v:s.groundVz??-Math.cos(heading)*v};
}
// Optional extension to the 9/10-field packet. Centimetre-scale residuals
// prevent metre-wide rounding steps as a fender comes into view.
export function addDetail(msg,pos,v,raft){
  if(msg.length===9)msg.push('');
  msg.push([Math.round(pos.lon*1e7)-msg[5]*100,Math.round(pos.lat*1e7)-msg[6]*100,
    Math.round(clip(v.vx,60)*100),Math.round(clip(v.vz,60)*100),raft?.id??'',
    raft?phases.indexOf(raft.phase):0,Math.round((raft?.progress??0)*100)]);
  return msg;
}
export function detail(d,id){
  if(!Array.isArray(d)||d.length!==7)return;
  const [dx,dy,x,z,target,i,n]=d;
  if(![dx,dy,x,z,i,n].every(Number.isSafeInteger)||Math.max(Math.abs(dx),Math.abs(dy))>50||
    Math.max(Math.abs(x),Math.abs(z))>6000||i<0||i>=phases.length||n<0||n>100||
    (i?(!key(target)||id===target):target!==''||n!==0))return;
  return {dx,dy,vx:x/100,vz:z/100,raft:i?{id:target,phase:phases[i],progress:n/100}:null};
}
export function alignment(ship,h,v,g,rate){
  const sin=Math.sin(g.heading),cos=Math.cos(g.heading),across=-g.x*cos-g.z*sin;
  const side=across<0?-1:1,along=-g.x*sin+g.z*cos;
  const angle=Math.atan2(Math.sin(h-g.heading),Math.cos(h-g.heading));
  const gap=Math.abs(across)-(ship.beam+g.beam)/2;
  const speed=Math.hypot(v.vx-g.vx,v.vz-g.vz);
  const parallel=Math.abs(angle)<=6*rad&&Math.abs(along)<=Math.min(ship.length,g.length)*.30;
  const slow=rate===1&&g.rate===1&&speed<=.35;
  const reach=gap-Math.abs(Math.sin(angle))*Math.min(ship.length,g.length)*.45;
  return {side,along,gap,speed,parallel,slow,angle,canTie:parallel&&slow&&gap>=-.6&&gap<=1.2&&reach>=-1.2,sin,cos};
}
function shift(s,north,dx,dz,dh){
  if(north){
    s.lon=((s.lon+dx/(111195*Math.cos(s.lat*rad))+540)%360)-180;
    s.lat-=dz/111195;s.heading=(s.heading+dh/rad+360)%360;
  }else{
    s.own.x+=dx;s.own.z+=dz;s.own.heading+=dh;
  }
}
// The host is never pulled by a message. The guest follows the host's
// interpolated side. Local wind/current still displace it against the lines.
export function constrain(s,north,r,m,g,dt,pos,tideAt){
  if(!m.slow)return r.phase==='approach'?undefined:'fast';
  if(r.phase==='approach'){
    if(!m.canTie)return;
    Object.assign(r,{phase:'lines',progress:0,along:m.along,side:m.side,tide:null});
  }
  if(m.side!==r.side||Math.abs(m.gap)>5||Math.abs(m.along-r.along)>5||
    Math.abs(m.angle)>12*rad||g.rate!==1)return 'lost';
  if(r.phase==='lines'){
    r.progress=Math.min(1,r.progress+dt/8);
    if(r.progress>=1)r.phase='tied';
  }else if(r.phase==='release')r.progress=Math.max(0,r.progress-dt/4);
  if(north){
    r.tide=s.ghostSelf?.level??null;
    if(r.base==null)r.base=r.tide;
  }else if(Number.isFinite(s.epoch)&&(r.checked==null||s.time-r.checked>=5)){
    r.tide=tideAt?.(s.epoch+s.time*1000,pos)?.offset??null;r.checked=s.time;
    if(r.base==null)r.base=r.tide;
  }
  const level=r.tide!=null&&r.base!=null?r.tide-r.base:0;
  const wind=north?(s.ghostSelf?.crossWind||0):s.own.windSway||0;
  const want=1+clip(wind*r.side*.25+level*.03,.16);
  const spring=1-Math.exp(-dt*3);
  const side=(want-m.gap)*r.side*spring,fore=(r.along-m.along)*spring;
  const dx=side*m.cos+fore*m.sin,dz=side*m.sin-fore*m.cos;
  shift(s,north,dx,dz,-m.angle*spring);
  if(r.phase==='release'&&r.progress<=0){
    r.phase='depart';r.depart=0;
  }
  return {dx,dz};
}
export function pushOff(s,north,r,m,dt){
  const d=.26*r.side*dt,dx=d*m.cos,dz=d*m.sin;
  shift(s,north,dx,dz,0);r.depart+=dt;
  return {dx,dz};
}
export function raftPanel(){
  const bar=document.createElement('div'),readout=document.createElement('span'),button=document.createElement('button');
  bar.className='ghostRaftHUD';bar.hidden=true;
  bar.style.cssText='position:fixed;top:clamp(106px,16%,162px);left:50%;transform:translateX(-50%);z-index:11030;max-width:90vw;width:max-content;padding:7px 12px;background:#042232f2;color:#e5fffa;border:1px solid #7ce4cf80;border-radius:12px;font:600 13px/1.55 system-ui;text-align:center';
  button.className='ghostRaftAction';button.type='button';
  button.style.cssText='border-radius:7px;border:0;background:#94ecde;color:#052c38;padding:7px 12px;font:700 13px/1.3 system-ui;cursor:pointer;margin-left:8px';
  bar.append(readout,button);document.body.append(bar);
  return {bar,button,show(r,g,m,guest=false){
    if(!r){bar.hidden=true;return;}
    bar.hidden=false;
    const steps=gl({approach:'目差し接近',lines:'係留索',tied:'係留中 · 舷梯',release:'解らん',depart:'離隔中'},
      {approach:'Approach',lines:'Lines',tied:'Moored · Gangway',release:'Casting off',depart:'Moving clear'});
    let title=(g.alias||gl(g.label,g.enLabel))+' · '+steps[r.phase];
    if(r.phase==='lines'||r.phase==='release')title+=' '+Math.floor(r.progress*6)+'/6';
    title+=gl(' · 推定水空き ',' · Est. gap ')+Math.max(0,m.gap).toFixed(1)+' m · '+gl('相対 ','Rel ')+(m.speed/kt).toFixed(2)+' kt';
    if(r.phase==='approach')title+=' · '+(!m.parallel?gl('平行に並べる','Align side by side'):!m.slow?gl('等倍・相対0.68 kt以下','1× · Relative ≤0.68 kt'):gl('1.2 mまで寄せる','Close to 1.2 m'));
    if(title!==readout.textContent)readout.textContent=title;
    button.hidden=guest||['depart','release'].includes(r.phase);
    const txt=r.phase==='approach'?gl('中止','Cancel'):gl('解らんする','Cast off');
    if(button.textContent!==txt)button.textContent=txt;
  }};
}

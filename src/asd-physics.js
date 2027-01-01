// Separate harbour exercise. SI coordinates: x east, z south, heading clockwise
// from north. Forces in kN, masses in tonnes. Angles on the controls are degrees.
// The level fractions, static push/pull and assisted speed ceiling follow tug.js.
// All masses, centres of effort, response times, drag, fender compression and
// line limits are estimates for play, not certified operating characteristics.
import {KNOT} from './units.js';

export const asdLevels=Object.freeze([0,13,27,50,79,100]);
const rad=Math.PI/180,tau=2*Math.PI,gravity=9.80665;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const signed=deg=>deg-360*Math.floor((deg+180)/360);
const course=(x,z)=>(Math.atan2(x,-z)/rad+360)%360;
const approach=(x,y,d)=>x+clamp(y-x,-d,d);
const transverse=b=>b.beam*.29, aft=b=>b.length*.31;
const stationArm=(t,end)=>end==='bow'?t.length*.30:end==='stern'?-t.length*.30:0;
const drive=()=>({angle:0,power:0,actualAngle:0,actualPower:0});
function point(b,f,r=0){
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  return {x:b.x+s*f+c*r,z:b.z-c*f+s*r};
}
function local(b,p){
  const c=Math.cos(b.heading),s=Math.sin(b.heading),x=p.x-b.x,z=p.z-b.z;
  return {f:x*s-z*c,r:x*c+z*s};
}
function body(input,tug){
  const {x=0,z=0,heading=0,length=tug?36:200,beam=tug?10:32,
    speed=0,harbourSway=0,yawRate=0,mass=tug?575:32000}=input;
  const c=Math.cos(heading),s=Math.sin(heading);
  const vx=input.vx??s*speed+c*harbourSway,vz=input.vz??-c*speed+s*harbourSway;
  return {x,z,heading,length,beam,mass,inertia:mass*(length*.275)**2,
    speed,harbourSway,yawRate,vx,vz,kt:Math.hypot(vx,vz)/KNOT,fx:0,fz:0,moment:0};
}
export function createAsd({tug={},target={},station='bow',side=1}={}){
  const t=body(target,false);
  const centre=point(t,stationArm(t,station),side*(t.beam/2+(tug.length??36)/2+8));
  const own=body({...centre,heading:(t.heading-side*Math.PI/2+tau)%tau,...tug},true);
  const s={tug:own,target:t,port:drive(),starboard:drive(),station,side,
    connected:false,line:{length:0,tension:0},contact:{force:0},time:0,gap:0,
    warning:'',stopped:false,noticeUntil:0};
  geometry(s);
  return s;
}
// For a pure sidestep, oppose the two axial components to cancel the
// moment of the lateral thrust applied behind the centre of mass.
export function asdOrder(s,mode,power=50){
  const p=clamp(Math.abs(power),0,100),a=Math.atan2(transverse(s.tug),aft(s.tug))/rad;
  const orders={stop:[0,0,0,0],ahead:[p,0,p,0],astern:[-p,0,-p,0],
    port:[-p,a,p,-a],starboard:[p,a,-p,-a],cw:[p,0,-p,0],ccw:[-p,0,p,0]};
  const order=orders[mode]??orders.stop;
  [s.port.power,s.port.angle,s.starboard.power,s.starboard.angle]=order;
  return s;
}
// Approximate both hulls by swept circles. The closest pair of points
// controls the normal and moment arm even on a quarter or at the stern.
function geometry(s){
  const a=s.tug,b=s.target,L=s.line,C=s.contact;
  const ra=a.beam/2,rb=b.beam/2,ha=a.length/2-ra,hb=b.length/2-rb;
  let nearest=Infinity,pa,pb;
  for(const k of [-1,1]){
    const q=point(a,k*ha),r=point(b,k*hb);
    const p=point(b,clamp(local(b,q).f,-hb,hb)),u=point(a,clamp(local(a,r).f,-ha,ha));
    const d=Math.hypot(q.x-p.x,q.z-p.z),e=Math.hypot(u.x-r.x,u.z-r.z);
    if(d<nearest){nearest=d;pa=q;pb=p;}
    if(e<nearest){nearest=e;pa=u;pb=r;}
  }
  const nx=(pb.x-pa.x)/(nearest||1),nz=(pb.z-pa.z)/(nearest||1);
  const gap=nearest-ra-rb;
  C.x=pa.x+(ra+gap*.5)*nx;C.z=pa.z+(ra+gap*.5)*nz;
  C.nx=nx;C.nz=nz;
  C.bearing=C.normal>0?course(nx*C.normal-nz*C.shear,nz*C.normal+nx*C.shear):course(nx,nz);
  const own=local(a,C),at=local(b,C);
  C.station=at.f>b.length*.15?'bow':at.f< -b.length*.15?'stern':'mid';
  C.side=at.r>=0?1:-1;
  C.end=own.f>a.length*.32?'bow':own.f< -a.length*.32?'stern':'side';
  C.gap=s.gap=Math.max(0,gap);
  C.compression=Math.max(0,-gap);
  if(!s.connected){L.station=s.station;L.side=s.side;}
  L.a=point(a,a.length*.46);
  L.b=point(b,stationArm(b,L.station),L.side*b.beam/2);
  const dx=L.b.x-L.a.x,dz=L.b.z-L.a.z;
  L.distance=Math.hypot(dx,dz);
  L.nx=dx/(L.distance||1);L.nz=dz/(L.distance||1);
  L.bearing=course(-dx,-dz);
  L.crossing=local(a,L.b).f<a.length*.46-.01||L.side*local(b,L.a).r<b.beam*.5-.01;
}
export function asdLine(s,connect){
  if(!connect){
    s.connected=false;
    s.line.length=s.line.tension=0;
    if(!s.stopped){s.warning='';s.noticeUntil=0;}
    geometry(s);
    return true;
  }
  if(s.stopped)return false;
  if(s.connected)return true;
  geometry(s);
  const reason=s.line.distance>24?'range':Math.max(s.tug.kt,s.target.kt)>6?'speed':s.line.crossing?'angle':'';
  s.warning=reason;s.noticeUntil=reason?s.time+3:0;
  if(reason)return false;
  s.line.length=s.line.distance+.4;
  s.connected=true;
  return true;
}
function friction(b,tug){
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  const f=b.vx*s-b.vz*c,r=b.vx*c+b.vz*s;
  const surge=-f*(tug?17+7.9*Math.abs(f):64+32*Math.abs(f));
  const sway=-r*(tug?38+36*Math.abs(r):210+420*Math.abs(r));
  b.fx=surge*s+sway*c;b.fz=-surge*c+sway*s;
  b.moment=-b.inertia*b.yawRate*(tug ? .2+3.25*Math.abs(b.yawRate):.04+7*Math.abs(b.yawRate));
}
function propulsion(s,dt){
  const b=s.tug;
  for(const u of [s.port,s.starboard]){
    const delta=signed(u.angle-u.actualAngle);
    u.actualAngle=signed(u.actualAngle+clamp(delta,-45*dt,45*dt));
    // Unload the turning unit, then progressively pick up the new order.
    u.actualPower=approach(u.actualPower,Math.abs(delta)>45*dt?0:clamp(u.power,-100,100),42*dt);
  }
  const ax=u=>u.actualPower*Math.cos(rad*u.actualAngle);
  const rated=(ax(s.port)+ax(s.starboard)<0?53:57)*gravity*.005;
  for(const u of [s.port,s.starboard]){
    const force=u.actualPower*rated,d=u.actualAngle*rad,arm=u===s.port?-transverse(b):transverse(b);
    b.fx+=force*Math.sin(b.heading+d);b.fz-=force*Math.cos(b.heading+d);
    b.moment-=force*(aft(b)*Math.sin(d)+arm*Math.cos(d));
  }
}
// Velocity along a unit normal at a hull point, including rotation.
function projected(b,p,n){
  return (b.vx-b.yawRate*(p.z-b.z))*n.nx+(b.vz+b.yawRate*(p.x-b.x))*n.nz;
}
function apply(b,p,n,v){
  const x=n.nx*v,z=n.nz*v;
  b.fx+=x;b.fz+=z;b.moment+=(p.x-b.x)*z-(p.z-b.z)*x;
}
function advance(b,dt,limited){
  b.vx+=dt*b.fx/b.mass;b.vz+=dt*b.fz/b.mass;
  b.yawRate+=dt*b.moment/b.inertia;
  const v=Math.hypot(b.vx,b.vz),atLimit=limited&&v>6*KNOT;
  if(atLimit){b.vx*=6*KNOT/v;b.vz*=6*KNOT/v;}
  b.kt=atLimit?6:v/KNOT;
  b.heading=(b.heading+b.yawRate*dt+tau)%tau;
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  b.speed=b.vx*s-b.vz*c;b.harbourSway=b.vx*c+b.vz*s;
  b.x+=dt*b.vx;b.z+=dt*b.vz;
  return atLimit;
}
function halt(s,reason){
  s.stopped=true;s.warning=reason;asdOrder(s,'stop');
  for(const u of [s.port,s.starboard])u.actualPower=0;
  for(const b of [s.tug,s.target])b.vx=b.vz=b.speed=b.harbourSway=b.yawRate=b.kt=0;
}
function tick(s,dt){
  const a=s.tug,b=s.target,L=s.line,C=s.contact;
  if(s.time>=s.noticeUntil)s.warning='';
  friction(a,true);friction(b,false);propulsion(s,dt);
  const closing=projected(a,C,C)-projected(b,C,C);
  C.normal=C.shear=C.force=0;L.tension=0;
  if(C.gap<6&&closing>1.1)s.warning='approach';
  if(C.gap<.4&&closing>1.55)return halt(s,'impact');
  if(C.compression>0||C.gap<=1e-5&&closing>0){
    C.normal=Math.max(0,C.compression*2550+closing*1420);
    apply(a,C,C,-C.normal);apply(b,C,C,C.normal);
    // Rubber fenders resist slipping along the side, but cannot glue the
    // boats together. Friction vanishes when contact pressure drops.
    const tangent={nx:-C.nz,nz:C.nx};
    const slip=projected(a,C,tangent)-projected(b,C,tangent);
    C.shear=clamp(slip*1300,-.42*C.normal,.42*C.normal);
    apply(a,C,tangent,-C.shear);apply(b,C,tangent,C.shear);
    C.force=Math.hypot(C.normal,C.shear);
  }
  if(s.connected){
    if(L.crossing)return halt(s,'angle');
    if(L.distance>L.length){
      const separating=projected(b,L.b,L)-projected(a,L.a,L);
      L.tension=Math.max(0,(L.distance-L.length)*260+separating*480);
      if(L.tension>695)return halt(s,'overload');
      apply(a,L.a,L,L.tension);apply(b,L.b,L,-L.tension);
    }
  }
  const limited=advance(a,dt,s.connected);
  if(advance(b,dt,s.connected)||limited)s.warning='limit';
  s.time+=dt;geometry(s);
}
export function stepAsd(s,dt){
  if(s.stopped||!Number.isFinite(dt)||dt<=0)return s;
  geometry(s);
  const steps=Math.ceil(dt*40);
  for(let i=0;i<steps&&!s.stopped;i++)tick(s,dt/steps);
  return s;
}

// Separate harbour exercise. SI coordinates: x east, z south, heading clockwise
// from north. Forces in kN, masses in tonnes. Angles on the controls are degrees.
// The level fractions, static push/pull and assisted speed ceiling follow tug.js.
// All masses, centres of effort, response times, drag, fender compression and
// line limits are estimates for play, not certified operating characteristics.
import {KNOT} from './units.js';

// Estimated deck lead height, including small craft.
export const towHeight=(length,beam)=>Math.max(1.05,Math.min(8.7,.05*length,.39*beam));
export const asdLevels=Object.freeze([0,13,27,50,79,100]);
const rad=Math.PI/180,tau=2*Math.PI,gravity=9.80665,assistSpeed=6*KNOT;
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
function motion(b){
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  b.speed=b.vx*s-b.vz*c;b.harbourSway=b.vx*c+b.vz*s;
  b.kt=Math.hypot(b.vx,b.vz)/KNOT;
  if(Math.abs(b.kt-6)<1e-12)b.kt=6;
}
const positive=(value,otherwise)=>Number.isFinite(value)&&value>0?value:otherwise;
const nonnegative=(value,otherwise)=>Number.isFinite(value)&&value>=0?value:otherwise;
// Geometric hull centre x,z, velocity of the mass centre vx,vz. The latter
// lies cgForward metres ahead and cgStarboard metres right of midships.
// Prefer displacement over dimensions. Neither GT nor DWT is a mass at sea.
export function asdBody(input={},tug=false){
  const spec=input.spec??{},get=k=>input[k]??spec[k];
  const length=positive(get('length'),tug?36:200),beam=Math.min(length,positive(get('beam'),tug?10:32));
  const model=get('model')??(tug?'tug':'container');
  const draft=positive(get('draft'),beam*(tug ? .32 : .225));
  const block=({tanker:.8,passenger:.55,escort:.52,jetfoil30:.41,pleasure:.45})[model]??.68;
  const volumeMass=length*beam*draft*block*1.025;
  const nominal=!get('draft')&&length===200&&beam===32&&model==='container'?32000:volumeMass;
  const displacementTons=positive(get('displacementTons'),positive(get('mass'),tug?575:nominal));
  const mass=positive(get('mass'),displacementTons),inertia=positive(get('inertia'),mass*(length*.275)**2);
  const cgForward=clamp(get('cgForward')||0,-length*.25,length*.25);
  const cgStarboard=clamp(get('cgStarboard')||0,-beam*.25,beam*.25);
  // F = -v (linear + quadratic |v|), yaw coefficients act on angular rate.
  const pair=(key,coeff)=>coeff.map((v,i)=>nonnegative(get('drag')?.[key]?.[i],v));
  const lateral=length*draft/(200*7.2),frontal=beam*draft/(32*7.2);
  const drag={surge:pair('surge',tug?[17,7.9]:[64*frontal,32*frontal]),
    sway:pair('sway',tug?[38,36]:[210*lateral,420*lateral]),yaw:pair('yaw',tug?[.2,3.25]:[.04,7])};
  const {x=0,z=0,heading=0,speed=0,harbourSway=0,yawRate=0}=input;
  const c=Math.cos(heading),s=Math.sin(heading);
  const vx=input.vx??s*speed+c*harbourSway,vz=input.vz??-c*speed+s*harbourSway;
  const b={x,z,heading,length,beam,draft,model,displacementTons,mass,inertia,cgForward,cgStarboard,
    drag,yawRate,vx,vz,fx:0,fz:0,moment:0};
  if(tug){
    b.thrustKN=nonnegative(get('thrustKN'),57*gravity);
    b.reverseThrustKN=nonnegative(get('reverseThrustKN'),53*gravity);
  }
  motion(b);
  return b;
}
const centreOfMass=b=>point(b,b.cgForward,b.cgStarboard);
export function createAsd({tug={},target={},station='bow',side=1,autoLead=false}={}){
  const t=asdBody(target),own=asdBody({heading:(t.heading-side*Math.PI/2+tau)%tau,...tug},true);
  const centre=point(t,stationArm(t,station),side*(t.beam/2+own.length/2+8));
  own.x=tug.x??centre.x;own.z=tug.z??centre.z;
  const s={tug:own,target:t,port:drive(),starboard:drive(),station,side,autoLead,
    load:{fx:0,fz:0,moment:0},
    connected:false,line:{length:0,tension:0},contact:{force:0},time:0,gap:0,
    warning:'',stopped:false,noticeUntil:0};
  return syncAsdGeometry(s);
}
// For a pure sidestep, oppose the two axial components to cancel the
// moment of the lateral thrust applied behind the centre of mass.
export function asdOrder(s,mode,power=50){
  const p=clamp(Math.abs(power),0,100),a=Math.atan2(transverse(s.tug),aft(s.tug)+s.tug.cgForward)/rad;
  const orders={stop:[0,0,0,0],ahead:[p,0,p,0],astern:[-p,0,-p,0],
    port:[-p,a,p,-a],starboard:[p,a,-p,-a],cw:[p,0,-p,0],ccw:[-p,0,p,0]};
  const order=orders[mode]??orders.stop;
  [s.port.power,s.port.angle,s.starboard.power,s.starboard.angle]=order;
  return s;
}
const paired=new WeakMap();
function clearLoad(s){
  s.load.fx=s.load.fz=s.load.moment=0;
  s.contact.fx=s.contact.fz=s.contact.moment=0;
}
export function syncAsdGeometry(s){
  // A new participant cannot inherit a line or an impulse from the last one.
  if(paired.get(s)!==s.target){
    paired.set(s,s.target);s.connected=false;
    s.contact.force=s.contact.normal=s.contact.shear=s.line.tension=s.line.length=0;
    clearLoad(s);
  }
  motion(s.tug);motion(s.target);
  geometry(s);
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
  // A replaced target can already straddle the tug. Endpoints alone would
  // miss this if the two centre segments cross far inside their spans.
  const left=local(b,point(a,-ha)),right=local(b,point(a,ha));
  if(left.r*right.r<=0&&left.r!==right.r){
    const f=left.f+(right.f-left.f)*left.r/(left.r-right.r);
    if(Math.abs(f)<hb){nearest=0;pa=pb=point(b,f);}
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
  L.a=point(a,a.length*.46);
  if(!s.connected){
    if(s.autoLead){
      // Per-side axial stations are symmetric. Two independent nearest
      // projections give the same choice as comparing all six distances.
      const lead=local(b,L.a);
      s.station=lead.f>b.length*.15?'bow':lead.f< -b.length*.15?'stern':'mid';
      s.side=lead.r>=0?1:-1;
    }
    L.station=s.station;L.side=s.side;
  }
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
    syncAsdGeometry(s);
    if(!s.contact.force)clearLoad(s);
    else {
      s.load.fx=s.contact.fx;s.load.fz=s.contact.fz;s.load.moment=s.contact.moment;
    }
    return true;
  }
  if(s.stopped)return false;
  syncAsdGeometry(s);
  if(s.connected)return true;
  const reason=s.line.distance>24?'range':Math.max(s.tug.kt,s.target.kt)>6?'speed':s.line.crossing?'angle':'';
  s.warning=reason;s.noticeUntil=reason?s.time+3:0;
  if(reason)return false;
  s.line.length=s.line.distance+.4;
  s.connected=true;
  return true;
}
function friction(b){
  const c=Math.cos(b.heading),s=Math.sin(b.heading);
  const f=b.vx*s-b.vz*c,r=b.vx*c+b.vz*s;
  const resistance=(v,k)=>-v*(k[0]+k[1]*Math.abs(v));
  const surge=resistance(f,b.drag.surge),sway=resistance(r,b.drag.sway);
  b.fx=surge*s+sway*c;b.fz=-surge*c+sway*s;
  b.moment=b.inertia*resistance(b.yawRate,b.drag.yaw);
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
  const rated=(ax(s.port)+ax(s.starboard)<0?b.reverseThrustKN:b.thrustKN)*.005;
  for(const u of [s.port,s.starboard]){
    const force=u.actualPower*rated,d=u.actualAngle*rad,arm=u===s.port?-transverse(b):transverse(b);
    b.fx+=force*Math.sin(b.heading+d);b.fz-=force*Math.cos(b.heading+d);
    b.moment-=force*((aft(b)+b.cgForward)*Math.sin(d)+(arm-b.cgStarboard)*Math.cos(d));
  }
}
// Positive moment is clockwise in the east/south plane.
function lever(b,p,n){
  const cg=centreOfMass(b);
  return (p.x-cg.x)*n.nz-(p.z-cg.z)*n.nx;
}
function projected(b,p,n){
  return b.vx*n.nx+b.vz*n.nz+b.yawRate*lever(b,p,n);
}
// Bound stiff spring/damper impulses for small vessels. Each inverse effective
// mass includes the rotational acceleration at that particular point.
function compliant(s,pa,pb,n,force,damping,dt){
  const inv=(b,p)=>1/b.mass+lever(b,p,n)**2/b.inertia;
  return force/(1+dt*damping*(inv(s.tug,pa)+inv(s.target,pb)));
}
function transfer(s,pa,pb,n,force){
  const x=n.nx*force,z=n.nz*force,moment=lever(s.target,pb,n)*force;
  s.tug.fx-=x;s.tug.fz-=z;s.tug.moment-=lever(s.tug,pa,n)*force;
  s.target.fx+=x;s.target.fz+=z;s.target.moment+=moment;
  s.load.fx+=x;s.load.fz+=z;s.load.moment+=moment;
}
function advance(b,dt,limited){
  const cg=centreOfMass(b);
  b.vx+=dt*b.fx/b.mass;b.vz+=dt*b.fz/b.mass;
  b.yawRate+=dt*b.moment/b.inertia;
  const v=Math.hypot(b.vx,b.vz),atLimit=limited&&v>assistSpeed;
  if(atLimit){b.vx*=assistSpeed/v;b.vz*=assistSpeed/v;}
  b.heading=(b.heading+b.yawRate*dt+tau)%tau;
  const rotated=centreOfMass(b);
  b.x+=dt*b.vx+(cg.x-rotated.x);b.z+=dt*b.vz+(cg.z-rotated.z);
  motion(b);
  return atLimit;
}
function halt(s,reason){
  s.stopped=true;s.warning=reason;asdOrder(s,'stop');
  clearLoad(s);
  s.contact.normal=s.contact.shear=s.contact.force=s.line.tension=0;
  for(const u of [s.port,s.starboard])u.actualPower=0;
  for(const b of [s.tug,s.target])b.vx=b.vz=b.speed=b.harbourSway=b.yawRate=b.kt=b.fx=b.fz=b.moment=0;
}
function tick(s,dt){
  const a=s.tug,b=s.target,L=s.line,C=s.contact;
  if(s.time>=s.noticeUntil)s.warning='';
  clearLoad(s);
  friction(a);friction(b);propulsion(s,dt);
  // An unassisted CPU ship maintains its existing way under engine power.
  // Selecting a target cannot make a fast ship coast down into towing range.
  if(s.carryWay)b.fx=b.fz=b.moment=0;
  const closing=projected(a,C,C)-projected(b,C,C);
  const tangent={nx:-C.nz,nz:C.nx};
  const slip=projected(a,C,tangent)-projected(b,C,tangent);
  C.normal=C.shear=C.force=0;L.tension=0;
  if(C.gap<6&&closing>1.1)s.warning='approach';
  const unsafe=closing>1.55||Math.abs(slip)>2||Math.max(a.kt,b.kt)>6||C.end==='side';
  if(C.compression>.55||C.gap<.4&&unsafe&&(closing>0||C.compression>0))return halt(s,'impact');
  if(C.compression>0||C.gap<=1e-5&&closing>0){
    C.normal=compliant(s,C,C,C,Math.max(0,C.compression*2550+closing*1420),1420,dt);
    transfer(s,C,C,C,C.normal);
    // Rubber fenders resist slipping along the side, but cannot glue the
    // boats together. Friction vanishes when contact pressure drops.
    C.shear=clamp(compliant(s,C,C,tangent,slip*1300,1300,dt),-.42*C.normal,.42*C.normal);
    transfer(s,C,C,tangent,C.shear);
    C.force=Math.hypot(C.normal,C.shear);
  }
  // If the line is let go while pressing against a fender, only the
  // contact component remains until the next integration step.
  C.fx=s.load.fx;C.fz=s.load.fz;C.moment=s.load.moment;
  if(s.connected){
    if(L.crossing)return halt(s,'angle');
    if(L.distance>L.length){
      const separating=projected(b,L.b,L)-projected(a,L.a,L);
      L.tension=compliant(s,L.a,L.b,L,Math.max(0,(L.distance-L.length)*260+separating*480),480,dt);
      if(L.tension>695)return halt(s,'overload');
      transfer(s,L.a,L.b,L,-L.tension);
    }
  }
  if(C.force||L.tension)s.carryWay=false;
  const limited=advance(a,dt,s.connected);
  if(advance(b,dt,s.connected)||limited)s.warning='limit';
  s.time+=dt;geometry(s);
}
export function stepAsd(s,dt){
  if(s.stopped){clearLoad(s);return s;}
  if(!Number.isFinite(dt)||dt<=0)return s;
  syncAsdGeometry(s);
  const steps=Math.ceil(dt*40);
  for(let i=0;i<steps&&!s.stopped;i++)tick(s,dt/steps);
  return s;
}

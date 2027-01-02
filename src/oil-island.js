// Original sea-island scenery for the civil tanker. All dimensions except
// those of the existing vessel are pictorial. Local +X is starboard, +Z aft.
import {pierLights} from './crude-light.js';
import {offset,move,rad} from './north-voyage.js';
import {secured,oilStatus,alongsideSeconds} from './crude-transfer.js';

const amber=0xdf9f32,bright=0xffcb55,navy=0x213949,teal=0x27626c,
  cream=0xe9e4d3,gray=0x9badae,pipe=0xb1b5ae,paint=0xc8502d,red=0xbd3625,
  tyre=0x222326,salt=0xcecebe,iron=0x58686a,seal=0x495353,sea=0x3b4541;
const pitch=1.86,deck=7.8,dia=.74,length=12;
const manifold=13+1.8*.702+.64;
const clamp=v=>Math.max(0,Math.min(1,v));
const ease=v=>{const a=clamp(v);return a*a*(3-2*a);};
function parts(T,mat){
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12),
    slim=new T.CylinderGeometry(.5,.5,1,6);
  const positions=[],normal=[],colors=[],indices=[],c=new T.Color(),
    m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),p=new T.Vector3(),
    axis=new T.Vector3(0,1,0),n=new T.Matrix3();
  function add(type,col,x,y,z,w,h,d,dx=0,dy=1,dz=0){
    const i=positions.length/3;
    q.setFromUnitVectors(axis,v.set(dx,dy,dz).normalize());
    m.compose(p.set(x,y,z),q,v.set(w,h,d));n.getNormalMatrix(m);
    c.setHex(col);
    for(let k=0;k<type.attributes.position.count;k++){
      v.fromBufferAttribute(type.attributes.position,k).applyMatrix4(m);
      positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(type.attributes.normal,k).applyMatrix3(n).normalize();
      normal.push(v.x,v.y,v.z);
      const ao=.90+.10*v.y;
      colors.push(c.r*ao,c.g*ao,c.b*ao);
    }
    for(const j of type.index.array)indices.push(i+j);
  }
  function rod(c,a,b,d,square=false){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=Math.hypot(x,y,z);
    if(h<.001)return;
    add(square?box:d<.24?slim:round,c,a[0]+x*.5,a[1]+y*.5,a[2]+z*.5,d,h,d,x,y,z);
  }
  return {
    rod,block:(...a)=>add(box,...a),
    upright:(c,x,y,z,d,h)=>add(d<.24?slim:round,c,x,y+.5*h,z,d,h,d),
    finish(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geo.setIndex(indices);
      box.dispose();round.dispose();slim.dispose();
      const mesh=new T.Mesh(geo,mat);mesh.receiveShadow=mesh.castShadow=true;
      return mesh;
    }
  };
}
function wharf(T,mat){
  const {block,rod,upright,finish}=parts(T,mat);
  function post(x,z,size=1.35){
    upright(sea,x,-3,z,size,4.3);upright(amber,x,1.3,z,size,4.7);
    upright(iron,x,5.8,z,size*1.18,1.18);
    upright(tyre,x,1.05,z,size*1.02,.39);
  }
  function rail(x,z,a,b,y=deck,col=bright){
    const n=Math.ceil(Math.hypot(a-x,b-z)/3.8);
    for(let i=0;i<=n;i++)upright(col,x+(a-x)*i/n,y,z+(b-z)*i/n,.095,1.12);
    for(const h of [.56,1.08])rod(col,[x,y+h,z],[a,y+h,b],.093);
  }
  function bollard(x,z){
    block(iron,x,deck+.085,z,2.4,.18,1.25);
    for(const u of [-.63,.63]){
      upright(navy,x+u,deck+.1,z,.63,.74);
      upright(amber,x+u,deck+.82,z,.83,.17);
    }
  }
  block(iron,-51,6.66,0,28,1.55,75);
  block(amber,-51,7.56,0,28,.48,75);
  block(gray,-51,7.82,0,27,.06,74);
  for(let j=-3;j<=3;j++)for(const x of [-62,-50,-40]){
    post(x,j*11,1.61);
    if(j<3)rod(iron,[x,1,j*11],[x,6,(j+1)*11],.41);
  }
  for(const a of [-1,1]){
    // Open lattice gangways and independent breasting/mooring dolphins.
    for(const i of [1,2,3]){
      const z=a*(33+i*48),x=i===3?-46:-39;
      const px=i===1?-45:i===2?-39:-39,pz=z-48*a;
      for(const u of [-1,1]){
        rod(amber,[px+u*1.34,7.4,pz],[x+u*1.34,7.4,z],.65,true);
        rod(amber,[px+u*1.34,6.2,pz],[x+u*1.34,6.2,z],.29,true);
        rail(px+u*1.34,pz,x+u*1.34,z);
        for(let j=0;j<12;j++){
          rod(amber,[px+(x-px)*j/12+u*1.34,j%2?6.2:7.44,pz+j*a*4],
            [px+(x-px)*(j+1)/12+u*1.34,j%2?7.44:6.2,pz+(j+1)*a*4],.18);
        }
      }
      for(let j=0;j<12;j++)block(salt,px+(x-px)*(j+.5)/12,7.66,pz+(j+.5)*a*4,2.52,.24,4.1);
      for(const u of [-4,4])for(const t of [-4,4])post(x+u,z+t,1.59);
      block(iron,x,6.7,z,12,1.7,13);block(bright,x,7.6,z,12.2,.4,13.2);
      block(salt,x,7.8,z,11.6,.13,12.6);bollard(x+2,z);
      rail(x-5.8,z-6,x-5.8,z+6);
      if(i<3){
        block(tyre,-32.65,4.52,z,2.7,5.4,7);
        block(seal,-31.17,4.53,z,.33,5.6,7.45);
        for(const n of [-2.6,0,2.6])block(tyre,-31,4.53,z+n,.14,5.4,1.12);
      }
    }
    rail(-64.7,a*7,-64.7,a*37);rail(-64.7,a*37,-47,a*37);
    rail(-43,a*37,-37.1,a*37);rail(-37.1,a*37,-37.1,a*7);
    bollard(-39.2,a*29.5);
    for(const dx of [-56,-41]){
      const z=a*31;
      upright(red,dx,deck,z,.88,11.2);
      upright(cream,dx,18.8,z,1.1,.34);
      rod(red,[dx,19.1,z],[dx+2,19.7,z],.52);
      block(amber,dx,15.9,z,2.6,.23,2.6);
    }
  }
  for(let j=0;j<4;j++){
    const z=(j-1.5)*2,zz=(j-1.5)*pitch;
    rod(pipe,[-65,9,z],[-46,9,zz],1.1);
    for(const x of [-61,-56,-48])rod(iron,[x-.09,9,z],[x+.09,9,z],1.37);
    const x=-52;
    upright(paint,x,9.48,z,.41,1.12);
    upright(red,x,10.48,z,1.05,.15);
    rod(iron,[-46,9,zz],[-41.6,9,zz],1.06);
    upright(amber,-41.6,deck,zz,.98,4.8);
    upright(iron,-41.6,11.5,zz,1.38,.42);
  }
  for(const z of [-18,-11,12,18,26]){
    block(teal,-51.6,8.4,z,11.3,1.08,3.5);
    for(let j=0;j<4;j++){
      const x=-55+j*2.4;
      upright(cream,x,8.9,z,1.4,1.91);upright(iron,x,10.44,z,1.5,.2);
      rod(salt,[x,10.7,z],[x,10.7,z+2.35],.52);
      upright(salt,x,8.1,z+2.35,.52,2.61);
    }
  }
  // Sunshades, switchgear house, viewing windows and a slender lattice crane.
  block(cream,-58,11.55,-26,10,7.5,13.8);
  block(teal,-58,13.67,-26,10.15,1.6,13.92);
  for(const a of [-1,1])for(let j=-3;j<=3;j++)
    block(salt,-58+a*5.09,13.67,-26+j*1.99,.15,1.7,.125);
  block(salt,-58,15.47,-26,11.5,.5,15.1);
  block(navy,-58,15.9,-26,3.5,.54,4);
  upright(cream,-58,15.8,-24,.17,7);
  for(const z of [-34,34]){
    const x=-61;
    for(const u of [-1,1])for(const v of [-1,1]){
      rod(amber,[x+u*1.72,deck,z+v*1.72],[x+u*.63,36,z+v*.63],.32);
      for(let j=0;j<8;j++){
        const a=1.72-.135*j,b=a-.135;
        rod(amber,[x+u*a,deck+j*3.5,z+v*a],[x-u*b,deck+(j+1)*3.5,z+v*b],.16);
      }
    }
    block(iron,x,36.4,z,3.7,.76,3.7);
    for(const dx of [-1,1])block(cream,x+dx,37.3,z,1.6,1.36,.5);
  }
  upright(amber,-47,deck,25,2.27,12);
  block(amber,-47,20,25,4.4,2.2,3.4);
  block(teal,-45.77,20.3,25,2,1,3.54);
  for(let side of [-1,1]){
    const z=25+side*.92;
    for(const h of [0,1.36])rod(bright,[-47,21+h,z],[-56,29+h,z+16],.28);
    for(let i=0;i<12;i++)rod(amber,[-47-9*i/12,21+8*i/12+i%2*1.36,z+16*i/12],
      [-47-9*(i+1)/12,21+8*(i+1)/12+(1-i%2)*1.36,z+16*(i+1)/12],.14);
  }
  rod(tyre,[-56,29,41],[-56,16,41],.08);
  return finish();
}
function boom(T,mat,base){
  const {rod,block,finish}=parts(T,mat);
  rod(amber,[0,0,0],[length,0,0],dia);
  rod(cream,[0,.61,0],[length,.61,0],.15);
  for(let i=0;i<6;i++)rod(iron,[2*i,0,0],[2*i+1,.61,0],.095);
  for(const x of [0,1.1,length*.67,length])rod(iron,[x-.1,0,0],[x+.1,0,0],1);
  rod(paint,[0,0,-.5],[0,0,.5],1.13);
  if(base){
    rod(iron,[-3.4,0,0],[0,0,0],.56);
    block(amber,-2.77,.05,0,1.9,1.43,1.41);
  }else{
    rod(iron,[length,0,-.44],[length,0,.44],.91);
    rod(cream,[0,-.51,0],[length*.68,-.51,0],.26);
  }
  return finish();
}
function connector(T,mat){
  const {rod,finish}=parts(T,mat);
  rod(cream,[0,0,0],[3.16,0,0],.66);
  for(const x of [0,1.85,2.95])rod(iron,[x-.088,0,0],[x+.088,0,0],.98);
  return finish();
}
const tug={id:'tug',model:'tug',length:30,beam:11,speed:0};
export function oilIsland(T,scene,start,track,curtains){
  const origin=track.position(0),h=origin.heading*rad;
  const c=Math.cos(h),a=Math.sin(h);
  function world(x,z){
    const p=move(origin,x*c-z*a,x*a+z*c);
    return [p.lon,p.lat];
  }
  // The caution edge follows the back of the pier, never crosses the ship.
  curtains.edge([world(-80,-257),world(-69,-188),world(-69,188),world(-80,257)]);
  const model=new T.Group();model.name='Sea island · cargo transfer';model.rotation.y=-h;
  scene.add(model);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.08});
  const tower=wharf(T,mat);
  model.add(tower);
  const upper=boom(T,mat,true),lower=boom(T,mat,false),nozzle=connector(T,mat);
  const arms=[-2,-1,1,2].map((i,j)=>{
    const p=upper.clone(),q=lower.clone(),tip=nozzle.clone();
    const z=i*pitch;
    // The two inner branches run over short headers on the jetty.
    const header=parts(T,mat);
    header.rod(amber,[-41.6,12.55,(j-1.5)*pitch],[-41.6,12.55,z],.98);
    const inlet=header.finish();
    model.add(p,q,tip,inlet);p.position.set(-41.6,12.55,z);
    return {p,q,tip,z};
  });
  const lines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffe3b1}));
  const count=12,coords=new T.Float32BufferAttribute(new Float32Array(10*count*2*3),3);
  lines.geometry.setAttribute('position',coords);lines.frustumCulled=false;model.add(lines);
  const lamps=pierLights(T,model,mat);
  let n=0;
  function cable(x,y,z,u,v,w,sag){
    function point(i){const t=i/count;
      coords.setXYZ(n++,x+(u-x)*t,y+(v-y)*t-sag*4*t*(1-t),z+(w-z)*t);}
    for(let i=0;i<count;i++){point(i);point(i+1);}
  }
  function draw(s,day,time,show){
    const d=offset(s,origin);model.visible=d.d<14700;
    if(!model.visible)return;
    model.position.set(d.x,0,d.z);
    lamps.set(1-day);
    const transfer=oilStatus(s),live=secured(s);
    const lift=live?transfer.lift:0,linesOn=live?transfer.lines:0;
    for(const {p,q,tip,z} of arms){
      const activation=live?transfer.arm:0;
      const f=ease((activation-(z/pitch+2)*.033)/.85);
      const vx=3.06+(41.6-27.2-3.16-3.06)*f;
      const vy=.16+(manifold+lift-12.55-.16)*f;
      const len=Math.hypot(vx,vy),b=Math.sqrt(Math.max(0,length*length-len*len/4))/len;
      const ex=vx/2-vy*b,ey=vy/2+vx*b;
      p.rotation.z=Math.atan2(ey,ex);q.position.set(p.position.x+ex,p.position.y+ey,z);
      q.rotation.z=Math.atan2(vy-ey,vx-ex);
      tip.position.set(p.position.x+vx,p.position.y+vy,z);tip.rotation.z=-1.3*(1-f);
    }
    n=0;
    if(linesOn>0){
      for(const sign of [1,-1])for(const [x,z,u,w] of [[-44,177,-21.66,141],[-44,178,-22.52,134],[-37,81,-21.66,117],[-37,129,-23,113]]){
        const t=linesOn,y=(sign>0?13.75:16.08)+lift;
        cable(x,8.62,z*sign,x+(u-x)*t,8.62+(y-8.62)*t,(z+(w-z)*t)*sign,2.25*t);
      }
    }
    if(transfer){
      const t=s.transfer.seconds-alongsideSeconds;
      const pull=transfer.offset;
      const arriving=ease((t+1080)/1070),released=ease((t-505)/94);
      for(const sign of [-1,1]){
        const x=112+pull+150*(1-arriving)+96*released,z=sign*(77+111*(1-arriving)+34*released);
        const tx=d.x+x*c-z*a,tz=d.z+x*a+z*c;
        if(Math.hypot(tx,tz)<7300)show('cargo-assist-'+sign,tug,tx,tz,origin.heading-90,time);
        const f=ease((t+240)/240)*(1-released);
        if(f>0)cable(x-13,3.65,z,x-13+(28+pull-(x-13))*f,3.65+10.1*f,z,3*f);
      }
    }
    lines.geometry.setDrawRange(0,n);lines.visible=n>0;coords.needsUpdate=true;
  }
  return {draw,dispose(){
    model.removeFromParent();const used=new Set();
    model.traverse(m=>{if(m.geometry)used.add(m.geometry);});
    used.forEach(g=>g.dispose());mat.dispose();lamps.dispose();lines.material.dispose();
  }};
}

// Port side or starboard viewing must not change the symbol. Model space
// is +Y up, -Z forward. These points follow the loaded and fallback meshes,
// not real-world dimensions. [staff Z, base height, peak, cloth height, add staff]
const fittings=new Map([
  ['escort',[-74.7,9.15,12.37,1.22]],
  ['escort133',[-66.21,9.22,11.25,.98]],
  ['escort150',[-74.25,8.12,12.04,1.2,true]],
  ['escort161',[-79.34,10.38,13.51,1.22]],
  ['escort197',[-97.97,14.43,18.95,1.48,true]],
  ['escort248',[-123.32,14.43,18.95,1.48,true]],
  ['ase',[-74.7,6.18,9.84,1.18,true]],
  ['msc',[-29.51,2.85,5.79,.79,true]],
  ['mst',[-69.6,10.17,14.04,1.18,true]]
]);
const rigs=new WeakMap();
const horizon=Math.sin(-.833*Math.PI/180);

// The shared solar direction is geometric (unclamped). Unlike sky light
// it includes the last part of the day below zero degrees.
export function coloursTime(epoch,sunY){
  return (epoch+9*3600000)%86400000>=8*3600000&&sunY>horizon;
}

export function bowColoursAtRest(sim,v){
  if(v.reference||v.spec.model!=='escort'||v.spec.supportKey==='unknown'||
      !fittings.has(v.spec.appearance??v.spec.model))return false;
  if(v===sim.own){
    const w=sim.mooring?.work;
    if(sim.mooring)return !w||w.release==null&&(w.brake||sim.time-w.start>=32);
    return v.navStatus===1||v.navStatus===5;
  }
  // A Japanese harbour, speed zero or AIS type 35 is not a nationality.
  if(!v.exercise&&!/^(?:JP|JPN|JAPAN|日本|日本国|🇯🇵)$/i.test(String(v.flag??'').trim()))return false;
  return !!v.moored||v.navStatus===5||v.navStatus===1;
}

// The red disc and the surrounding white cloth share their edge. No
// transparent decals, z fighting or one-sided mirrors in compatibility mode.
let textile,paint,pole,metal;
function panel(T){
  const pts=[],rgb=[],red=new T.Color(0xbc002d),white=new T.Color(0xfffefa);
  function face(col,...vertices){
    for(const [u,v] of vertices){
      pts.push(u,-v-.095*u,.10*u*Math.sin(u*5+v));
      rgb.push(col.r,col.g,col.b);
    }
  }
  for(let side=0;side<4;side++){
    const point=i=>{
      const t=i/12;
      const [u,v]=[[1.5*t,0],[1.5,t],[1.5*(1-t),1],[0,1-t]][side];
      const x=u-.75,y=v-.5,r=.3/Math.hypot(x,y);
      return [[u,v],[.75+r*x,.5+r*y]];
    };
    for(let i=0;i<12;i++){
      const [a,b]=point(i),[c,d]=point(i+1);
      face(red,[.75,.5],b,d);
      face(white,b,a,c,d,b,c);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  return geo;
}
function make(T,body,[z,y,h,size,newStaff]){
  const rig=new T.Group();
  rig.name='bowColours';
  rig.scale.copy(body.children[0].scale);
  textile??=panel(T);
  paint??=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  const cloth=new T.Mesh(textile,paint);
  cloth.position.set(0,h-.1,z);
  cloth.scale.setScalar(size);
  rig.add(cloth);
  if(newStaff){
    pole??=new T.CylinderGeometry(.04,.063,1,8);
    metal??=new T.MeshStandardMaterial({color:0xb5bec7});
    const staff=new T.Mesh(pole,metal);
    staff.scale.y=h-y;
    staff.position.set(0,(y+h)*.5,z);
    rig.add(staff);
  }
  body.add(rig);
  rigs.set(body,rig);
  return rig;
}

function update(T,sim,body,v,display,from){
  if(!body?.visible)return;
  let rig=rigs.get(body);
  if(!display||!bowColoursAtRest(sim,v)){
    if(rig)rig.visible=false;
    return;
  }
  rig??=make(T,body,fittings.get(v.spec.appearance??v.spec.model));
  rig.visible=true;
  const cloth=rig.children[0];
  cloth.rotation.y=Math.PI*(.5-(from??322)/180)+(v.heading||0)-Math.PI+.086*Math.sin(sim.time*3);
}
export function drawBowColours(T,sim,groups,near,domestic,sunY,from){
  const display=domestic&&!sim.cover&&coloursTime(sim.epoch+sim.time*1000,sunY);
  update(T,sim,groups.get('own-'+sim.own.spec.model),sim.own,display,from);
  for(const t of near)update(T,sim,groups.get(t.id),t,display,from);
  if(display&&paint)paint.color.setScalar(.48+.5*Math.min(1,Math.max(0,sunY*6)));
}

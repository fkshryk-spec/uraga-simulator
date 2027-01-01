import * as T from 'three';
import {tugPoint,tugForce,tugMethod} from './tug.js';
import {hullEnamel,finishHull} from './paint.js';

// Fictional 36 m harbour tug. One shared indexed geometry for all stations.
// Local -Z is the bow, +X starboard. No vessel names or company marks.
export function harbourTug(){
  const pos=[],norm=[],rgb=[],idx=[];
  const add=(shape,color,x,y,z,rx=0,ry=0,rz=0)=>{
    const base=pos.length/3,c=new T.Color(color);
    shape.rotateX(rx);shape.rotateY(ry);shape.rotateZ(rz);shape.translate(x,y,z);
    const p=shape.attributes.position,n=shape.attributes.normal;
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i),p.getY(i),p.getZ(i));
      norm.push(n.getX(i),n.getY(i),n.getZ(i));rgb.push(c.r,c.g,c.b);
    }
    if(shape.index)for(const k of shape.index.array)idx.push(base+k);
    else for(let i=0;i<p.count;i++)idx.push(base+i);
    shape.dispose();
  };
  const box=(x,y,z,w,h,d,col)=>add(new T.BoxGeometry(w,h,d),col,x,y,z);
  const navy=0x183249,rubber=0x161e27,ochre=0xe78b2f,white=0xe2e5de,glass=0x2a5061;
  const outline=[[0,-17],[-3.3,-16.6],[-4.6,-14.3],[-5,-9],[-5,12],[-4.25,16],[0,17],[4.25,16],[5,12],[5,-9],[4.6,-14.3],[3.3,-16.6]];
  const strip=(base,height,w,c)=>{
    const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x*w,-z*w)));
    add(new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}),c,0,base,0,-Math.PI/2);
  };
  strip(-1.5,3.9,.965,navy);strip(2.4,.4,1,rubber);strip(2.8,.21,.97,0x647674);
  strip(2.05,.19,.975,ochre);
  for(const y of [1.6,2.6])add(new T.CylinderGeometry(.65,.65,6.7,12),rubber,0,y,-17.35,0,0,Math.PI/2);
  for(const side of [-1,1]){
    for(let i=-12;i<=12;i+=4)
      add(new T.TorusGeometry(.92,.26,6,14),rubber,4.92*side,1.7,i,0,Math.PI/2);
    box(3.85*side,3.55,1,.11,.11,21,white);
    for(let z=-9;z<=11;z+=4)box(3.85*side,3.25,z,.11,.68,.11,white);
    box(2.38*side,6.1,3.3,1.28,5.9,2.24,ochre);
    box(2.38*side,9,3.3,1.32,1.25,2.26,navy);
    box(3.15*side,4.66,-1,.2,.85,5.8,glass);
    for(let i=-6;i<=0;i+=2)box(3.45*side,7.91,i,.11,2,.17,white);
  }
  box(0,4.75,-1,6.3,3.55,10,white);
  box(0,6.55,-3,7.6,.34,7.2,ochre);
  box(0,7.92,-3,6.86,2.35,6.52,glass);
  for(let i=-3;i<=3;i+=1.5)box(i,7.9,-6.31,.14,2.16,.18,white);
  box(0,9.19,-3,7.52,.42,7.22,white);
  box(0,11.92,-2,.26,5.68,.3,navy);box(0,13.4,-2,3.2,.2,.25,white);
  box(0,12,-3,2.4,.39,.55,white);box(0,14.86,-2,.36,.31,.39,ochre);
  for(const z of [-10,9]){
    box(0,3.5,z,3.5,1.06,2,ochre);
    add(new T.CylinderGeometry(.81,.81,2.9,12),0x747d83,0,4.25,z,0,0,Math.PI/2);
  }
  const g=new T.BufferGeometry();
  for(const [attr,data] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
  g.setIndex(idx);g.computeBoundingSphere();
  return g;
}
export function tugView(scene){
  const group=new T.Group();group.name='Harbour assistance';scene.add(group);
  const parts=[];
  let shared,paint;
  const add=()=>{
    shared??=finishHull(harbourTug());
    paint??=hullEnamel(new T.MeshPhongMaterial({vertexColors:true}));
    const body=new T.Mesh(shared,paint);
    const vertices=new T.BufferAttribute(new Float32Array(17*3),3);
    vertices.setUsage(T.DynamicDrawUsage);
    const line=new T.Line(new T.BufferGeometry().setAttribute('position',vertices),new T.LineBasicMaterial({color:0xd8d3be}));
    line.frustumCulled=false;
    const aftLine=new T.Line(line.geometry.clone(),line.material);
    aftLine.frustumCulled=false;
    const arrow=new T.ArrowHelper(new T.Vector3(1,0,0),new T.Vector3(),20,0x61ffe3,5,3);
    // A crossed ring marks the single reinforced station in use on the
    // assisted ship. It belongs to the force overlay, not the vessel livery.
    const cross=[];
    for(let i=0;i<24;i++){
      for(const j of [i,i+1])cross.push(0,Math.sin(j*Math.PI/12),Math.cos(j*Math.PI/12));
    }
    cross.push(0,-.8,-.8,0,.8,.8,0,-.8,.8,0,.8,-.8);
    const marker=new T.LineSegments(new T.BufferGeometry().setAttribute('position',
      new T.Float32BufferAttribute(cross,3)),new T.LineBasicMaterial({color:0xffe9a9}));
    const foam=new T.BufferAttribute(new Float32Array(2*16*2*3),3);
    foam.setUsage(T.DynamicDrawUsage);
    const wash=new T.LineSegments(new T.BufferGeometry().setAttribute('position',foam),
      new T.LineBasicMaterial({color:0xe8fff5,transparent:true,depthWrite:false}));
    wash.frustumCulled=false;
    group.add(body,line,aftLine,arrow,marker,wash);
    parts.push({body,line,aftLine,arrow,marker,wash});
  };
  const arrowDirection=new T.Vector3();
  return (sim,fleet)=>{
    const boats=sim.tugs?.leaving?.length?[...sim.tugs.boats,...sim.tugs.leaving]:sim.tugs?.boats;
    group.visible=!!boats?.length;
    if(!group.visible)return;
    const b=sim.own;
    // One cached, vertex-painted 36 m assist tug for the whole formation.
    // Winches on the Blender hull coincide with the in-game line leads.
    const detail=fleet?.geometryFor?.('harborTug36');
    group.position.set(b.x,0,b.z);group.rotation.y=-b.heading;
    while(parts.length<boats.length)add();
    for(let i=0;i<parts.length;i++){
      const t=boats[i],{body,line,aftLine,arrow,marker,wash}=parts[i];
      body.visible=!!t;line.visible=aftLine.visible=false;arrow.visible=marker.visible=wash.visible=false;
      if(!t)continue;
      body.geometry=detail??shared;
      const station=tugPoint(b.spec,t),{sx,sz}=station,kind=tugMethod(t);
      let {x,z,yaw}=station;
      if(t.pose){
        const dx=t.pose.x-b.x,dz=t.pose.z-b.z,c=Math.cos(b.heading),s=Math.sin(b.heading);
        x=c*dx+s*dz;z=-s*dx+c*dz;yaw=b.heading-t.pose.heading;
      }
      const bob=.17*Math.sin(sim.time*1.6+i*2);
      body.position.set(x,bob,z);body.rotation.set(.009*Math.sin(sim.time+i),yaw,.024*Math.sin(sim.time*1.22+i),'YXZ');
      line.visible=t.phase==='rig'||t.phase==='ready';
      const rise=Math.max(4,Math.min(b.spec.length*.057,b.spec.beam*.31));
      marker.visible=kind==='head'&&t.phase!=='leaving'&&!!sim.tugs.vectors;
      if(marker.visible){
        marker.position.set(sx+t.side*.23,rise*.69,sz);
        marker.scale.setScalar(Math.min(1.8,rise*.24));
      }
      const thrust=Math.min(1,Math.abs(t.force)/57),way=Math.min(1,(t.speed||0)/3.0867);
      wash.visible=thrust+way>.14;
      if(wash.visible){
        wash.position.set(x,.23,z);wash.rotation.y=yaw;
        wash.material.opacity=Math.min(.75,.45*way+.6*thrust);
        const v=wash.geometry.attributes.position;
        const speed=t.phase==='leaving'||t.force<0?-1:1;
        let at=0;
        for(const sign of [-1,1])for(let j=0;j<16;j++)for(const k of [j,j+1]){
          const d=k/16,ripple=Math.sin(sim.time*5-k*2+i)*.4;
          v.setXYZ(at++,sign*(3.7+d*(3+4*way)+ripple),.12*Math.sin(k*3+sim.time),
            speed*(12+d*(9+11*way+8*thrust)));
        }
        v.needsUpdate=true;
      }
      const tint=sim.tugs.level===2?0xff5f50:sim.tugs.level===1?0xffc454:0xdad9cb;
      if(line.visible){
        line.material.color.setHex(tint);
        const leads=kind==='along'?[-10,10]:[kind==='hook'?9:-10];
        for(const [index,lead] of leads.entries()){
          const strand=index?aftLine:line;
          strand.visible=true;
          const vertices=strand.geometry.attributes.position;
          const endX=x+Math.sin(yaw)*lead,endZ=z+Math.cos(yaw)*lead;
          const startZ=sz+(kind==='along'?lead*1.42:0);
          const sag=Math.min(2.4,.13*Math.hypot(endX-sx,endZ-startZ))*
            (1-Math.min(.97,t.tension/54));
          for(let k=0;k<=16;k++){
            const a=(k/16)*(t.phase==='rig'?Math.max(0,1-t.rig/2):1);
            vertices.setXYZ(k,sx+(endX-sx)*a,rise+(4.2+bob-rise)*a-4*a*(1-a)*sag,startZ+(endZ-startZ)*a);
          }
          vertices.needsUpdate=true;
        }
      }
      arrow.visible=sim.tugs.vectors&&Math.abs(t.force)>.1;
      if(arrow.visible){
        arrow.position.set(sx,Math.max(12,b.spec.beam*.55),sz);
        const {lateral,axial}=tugForce(t);
        arrowDirection.set(lateral,0,-axial).normalize();
        arrow.setDirection(arrowDirection);
        arrow.setLength(10+Math.abs(t.force)*.54,5,3.4);
        arrow.setColor(sim.tugs.level?tint:0x71ffdc);
      }
    }
  };
}

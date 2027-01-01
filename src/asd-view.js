import * as T from 'three';
import {towHeight} from './asd-physics.js';
import {harbourTug} from './tug-view.js';
import {hullEnamel,finishHull} from './paint.js';

// Separate the tug exercise from the normal harbour-assist AI and its lines.
export function asdScene(scene){
  let group,boat,rope,marker,drives,wash;
  function prepare(){
    group=new T.Group();
    boat=new T.Mesh(finishHull(harbourTug()),hullEnamel(new T.MeshPhongMaterial({vertexColors:true})));
    group.add(boat);
    const segments=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(2*3*18),3));
    rope=new T.InstancedMesh(new T.CylinderGeometry(.15,.15,1,6),new T.MeshBasicMaterial({color:0xffdd87}),12);
    rope.frustumCulled=false;
    marker=new T.Mesh(new T.TorusGeometry(1.55,.24,6,30),new T.MeshBasicMaterial({color:0xffdb78}));
    marker.rotation.x=-Math.PI/2;
    wash=new T.LineSegments(segments,new T.LineBasicMaterial({transparent:true,color:0xe0f6ff,opacity:.67,depthWrite:false}));
    wash.frustumCulled=false;
    drives=[-1,1].map(side=>{
      const arrow=new T.ArrowHelper(new T.Vector3(0,0,-1),new T.Vector3(5.9*side,5,11.16),9,side<0?0xff9978:0x89fee7);
      boat.add(arrow);
      return arrow;
    });
    boat.add(wash);group.add(rope,marker);scene.add(group);
  }
  const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),up=new T.Vector3(0,1,0),link=new T.Object3D();
  return (s,camera,fleet)=>{
    if(!s){if(group)group.visible=false;return;}
    if(!group)prepare();
    const {tug:t,target,line:l,contact:c,mode}=s,side=s.cameraSide??s.side;
    group.visible=true;
    const detail=fleet?.geometryFor?.('harborTug36');
    if(detail)boat.geometry=detail;
    s.modelReady=!!detail;
    boat.position.set(t.x,.084*Math.sin(1.6*s.time),t.z);
    boat.rotation.y=-t.heading;
    const leadHeight=towHeight(target.length,target.beam);
    marker.visible=c.force>0||!s.connected;
    marker.position.set(c.force>0?c.x:l.b.x,c.force>0?Math.min(4.1,leadHeight):leadHeight,c.force>0?c.z:l.b.z);
    rope.visible=s.connected;
    if(rope.visible){
      a.set(l.a.x,3.3,l.a.z);
      for(let i=1;i<=12;i++){
        const f=i/12;
        b.set(l.a.x+f*(l.b.x-l.a.x),3.3+(leadHeight-3.3)*f-4*f*(1-f)*Math.max(0,1-l.tension/90)*Math.min(leadHeight,1.9),l.a.z+f*(l.b.z-l.a.z));
        axis.subVectors(b,a);link.scale.y=axis.length()+.035;link.position.lerpVectors(a,b,.5);
        link.quaternion.setFromUnitVectors(up,axis.normalize());link.updateMatrix();rope.setMatrixAt(i-1,link.matrix);a.copy(b);
      }
      rope.instanceMatrix.needsUpdate=true;
    }
    const buf=wash.geometry.attributes.position;
    for(let i=0;i<2;i++){
      const d=i?s.starboard:s.port,sign=Math.sign(d.actualPower),power=Math.abs(d.actualPower)/100;
      const angle=d.actualAngle*Math.PI/180,x=sign*Math.sin(angle),z=-sign*Math.cos(angle);
      drives[i].visible=power>.008;
      if(drives[i].visible){
        drives[i].setDirection(axis.set(x,0,z));drives[i].setLength(6+11*power,2.8,2.3);
      }
      for(let k=0;k<9;k++){
        const f=(s.time*1.25+k*.371)%1,r=1+f*(6+power*17),w=(k-4)*(.23+f*.45);
        const cx=(i?2.9:-2.9)-z*w,cz=11.16+x*w,j=i*18+2*k;
        buf.setXYZ(j,cx-x*r,.23,cz-z*r);
        buf.setXYZ(j+1,cx-x*(r+5*power),.23,cz-z*(r+5*power));
      }
    }
    buf.needsUpdate=true;
    const wide=mode===2,plan=mode===1;
    const px=wide?(target.x+t.x)*.5:t.x+.34*(l.b.x-t.x),pz=wide?(target.z+t.z)*.5:t.z+.34*(l.b.z-t.z);
    const distance=wide?(155+Math.hypot(t.x-target.x,t.z-target.z)) / Math.min(camera.aspect,1):Math.max(94*s.frameScale,55/camera.aspect);
    const yaw=target.heading-Math.PI/2+(wide?-.14:plan?0:-.58);
    camera.position.set(px+distance*-Math.sin(yaw)*side*(plan?.0001:.55),distance*(plan?1:wide?.76:.74),pz+side*distance*(plan?.0001:.63)*Math.cos(yaw));
    camera.lookAt(px,2,pz);camera.fov=51;
  };
}

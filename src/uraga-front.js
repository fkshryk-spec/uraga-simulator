import {pierMask} from './visit-pier.js';
import {portForm} from './pier-parts.js';
// Coping, steel edges, fenders and ladders are estimates along selected
// straight OSM edges. No changes to the land mesh or collision polygons.
import * as T from 'three';
import chart from '../data/uraga-front.json' with {type:'json'};
import {visitorEdge} from './visitor-edge.js';

function batch(group,material,cast){
  const parts=[],pose=new T.Object3D(),tint=new T.Color();
  function box(x,y,z,w,h,d,yaw,color,angle=0){
    pose.position.set(x,y,z);
    pose.rotation.set(0,yaw,angle,'YXZ');
    pose.scale.set(w,h,d);pose.updateMatrix();
    parts.push(pose.matrix.clone(),color);
  }
  function finish(){
    if(!parts.length)return;
    // Bake contact darkening into the shared unit box. Upright faces
    // receive less sky at the base, and soffits stay in ambient shade.
    const geometry=portForm(T,'PierCap'),{position,normal}=geometry.attributes;
    const light=[];
    for(let i=0;i<position.count;i++){
      const ny=normal.getY(i);
      const a=ny>0?1:ny<0?.58:.86+.26*position.getY(i);
      light.push(a,a,a);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(light,3));
    const mesh=new T.InstancedMesh(geometry,material,parts.length/2);
    for(let i=0;i<parts.length;i+=2){
      mesh.setMatrixAt(i/2,parts[i]);
      mesh.setColorAt(i/2,tint.setHex(parts[i+1]));
    }
    if(cast)mesh.layers.enable(12);
    mesh.name='Uraga · waterfront';
    group.add(mesh);
  }
  return {box,finish};
}

function coping(group,mat,edges,detail){
  const {box,finish}=batch(group,mat,false);
  for(const [x,z,u,v] of edges){
    if(visitorEdge(x,z,u,v))continue;
    const width=Math.hypot(u-x,v-z),tx=(u-x)/width,tz=(v-z)/width;
    const yaw=-Math.atan2(tz,tx);
    const part=(s,inset,y,w,h,d,col)=>box(x+tx*s-tz*inset,y,z+tz*s+tx*inset,w,h,d,yaw,col);
    part(width/2,.102,.05,width,4.12,.29,0x8e8c84);
    part(width/2,.57,2.11,width,.28,1.32,0xb5b2a9);
    part(width/2,-.05,.14,width,1.18,.08,0x434946);
    const n=Math.max(2,Math.floor(width/15)),step=width/n;
    for(let k=0;k<n;k++){
      const s=(k+.5)*step;
      part(s,-.31,1.17,1.38,1.94,.56,0x252a30);
      if(!detail)continue;
      part(s,-.619,1.17,.86,1.73,.075,0x33383c);
      part(s+step*.46,-.061,1.1,.06,2.03,.062,0x565653);
      for(let i=0;i<6;i++)part(s+(i-2.5)*step/6,.13,2.28,step/6-.035,.17,.35,i%2?0xd1a64d:0x43474a);
      if(k%2===0){
        part(s,.79,2.32,1.13,.14,.82,0x474950);
        part(s,.79,2.66,.5,.55,.52,0xaa7722);
        part(s,.79,2.96,.88,.21,.67,0xe2aa3f);
      }
      if(k%4===1){
        for(const q of [-.34,.34])part(s+4+q,-.23,.54,.073,3.63,.074,0xd6ad5a);
        for(let j=0;j<11;j++)part(s+4,-.23,2.13-j*.30,.68,.067,.07,0x9f8859);
      }
    }
  }
  finish();
}

// Non-operational scenery. The map supplies the centre only. Type,
// height, jib angle, detail and colour are generic port-crane estimates.
function cranes(group,mat,xy,ground){
  const {box,finish}=batch(group,mat,true);
  xy.forEach(([x,z],i)=>{
    const yaw=.65+i*.22,c=Math.cos(yaw),s=Math.sin(yaw);
    const pad=[[-6,-5],[6,-5],[6,5],[-6,5]].map(([a,b])=>new T.Vector2(x+c*a+s*b,z-s*a+c*b));
    const levels=pad.map(v=>ground(v.x,v.y));
    const [lo,hi]=ground.bounds(pad,Math.min(...levels),Math.max(...levels));
    const offset=hi+.04-1.29;
    const part=(along,y,side,w,h,d,color,angle)=>box(x+c*along+s*side,y+offset,z-s*along+c*side,w,h,d,yaw,color,angle);
    const line=(a,b,h,col,r=.0)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1];
      part((a[0]+b[0])/2,(a[1]+b[1])/2,r,Math.hypot(dx,dy),h,h,col,Math.atan2(dy,dx));
    };
    const metal=0x46667a,highlight=0xc9cbbe,accent=0xa85141,rig=0x444d53;
    for(const r of [-4,4]){
      for(const d of [-1,1]){
        const rise=hi-lo+.36;
        part(d*4.1,1.29-rise*.5,r,3.65,rise,1.77,0x888780);
        part(d*4.1,2.19,r,3.5,1.8,1.64,rig);
        line([d*4.1,2.8],[d*2.3,12],1.03,metal,r);
      }
      part(0,11.3,r,8.9,1.22,1.25,metal);
    }
    part(0,12.3,0,8.5,1.1,10.5,rig);
    part(-1.4,14.7,0,8.2,4.2,6.8,metal);
    part(3.9,15.7,1.7,3.1,3.15,2.48,highlight);
    part(4,16.03,1.7,3.15,1.35,2.52,0x263644);
    for(const r of [-1.22,1.22]){
      line([-5,15],[-1,26],.58,metal,r);
      line([3,15],[-1,26],.53,metal,r);
      line([-1,26],[23,37],.109,rig,r);
      line([2,15],[25,36],.57,highlight,r);
      line([2,17.5],[25,38.5],.51,accent,r);
      for(let k=0;k<10;k++){
        const px=2+k*2.3,py=15+k*2.1;
        line([px,py+2.5*(k%2)],[px+2.3,py+2.1+2.5*(1-k%2)],.22,highlight,r);
      }
    }
    part(25,37,0,2.35,2,3.2,accent);
    line([25,36],[25,22],.12,rig);
    part(25,21.95,0,1,1.28,1.17,0xd3a33b);
  });
  finish();
}

export function portFront(scene,ground,uniforms,shader){
  const root=new T.Group(),mat=new T.MeshLambertMaterial({vertexColors:true});
  root.name='浦賀・岸壁設備';
  scene.add(root);
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.uniforms.showVisitPier=scene.userData.visitFinger??={value:false};
    s.vertexShader='varying vec3 quayPt;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nquayPt=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=pierMask+shader+'varying vec3 quayPt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 q=quayPt;
      if(showVisitPier&&coveredByFinger(q.xz))discard;
      float mottling=fract(sin(dot(floor(q*6.),vec3(1.5,3.7,4.2)))*358.3);
      float grain=1.-smoothstep(.18,.75,length(fwidth(q)));
      float wet=1.-smoothstep(-.08,.68,q.y+.12*mottling);
      outgoingLight*=1.+grain*(mottling-.5)*.24-wet*.43;
      // Keep the narrow shadow under the cap fixed to the pier as the
      // water rises. Only the wet band follows the waterline.
      float lip=abs(q.y+uLevel-1.89);
      outgoingLight*=1.-.31*grain*(1.-smoothstep(.06,.29,lip));
      outgoingLight*=1.-litAt(q,vec3(0.,1.,0.))*vec3(.47,.405,.35);
      #include <opaque_fragment>
    `);
  };
  const tiles=new Map();
  let epoch=0,lastX=Infinity,lastZ=Infinity,lastLow=false,pending=false;
  function release(tile){
    if(!tile.node)return;
    for(const obj of tile.node.children){obj.dispose();obj.geometry.dispose();}
    root.remove(tile.node);tile.node=null;epoch++;
  }
  function update(eye,offset,on,low){
    root.position.y=-offset;root.visible=on;
    if(!on){
      if(Number.isFinite(lastX)){for(const tile of tiles.values())release(tile);lastX=Infinity;}
      return false;
    }
    if(!ground())return false;
    if(!tiles.size){
      for(const row of chart.segments){
        const [x,z,u,v]=row;
        const tx=Math.floor((x+u)/1800),tz=Math.floor((z+v)/1800);
        const k=tx+tz*256;
        if(!tiles.has(k))tiles.set(k,{x:(tx+.5)*900,z:(tz+.5)*900,edges:[]});
        tiles.get(k).edges.push(row);
      }
      tiles.set('cranes',{x:-7650,z:-5050,machinery:true});
    }
    if(!pending&&lastLow===low&&Math.hypot(lastX-eye.x,lastZ-eye.z)<64)return false;
    pending=false;lastX=eye.x;lastZ=eye.z;lastLow=low;
    const queue=[];
    for(const tile of tiles.values()){
      const d=tile.d=Math.hypot(eye.x-tile.x,eye.z-tile.z);
      const reach=tile.machinery?(low?2700:6100):(low?1350:2500);
      const detail=!low&&d<1320;
      if(d>reach||tile.detail!==detail)release(tile);
      if(d<=reach&&!tile.node){tile.detail=detail;queue.push(tile);}
    }
    if(queue.length){
      const tile=queue.sort((a,b)=>a.d-b.d)[0],node=tile.node=new T.Group();
      if(tile.machinery)cranes(node,mat,chart.cranes,ground());
      else{
        // Exclude exposed sloping rocks. A straight segment alone does
        // not establish that this piece of coast is an industrial quay.
        tile.edges=tile.edges.filter(([x,z,u,v])=>{
          const L=Math.hypot(u-x,v-z);
          return [.2,.5,.8].every(t=>ground()(x+(u-x)*t-5*(v-z)/L,z+(v-z)*t+5*(u-x)/L)<3.85);
        });
        coping(node,mat,tile.edges,tile.detail);
      }
      root.add(node);epoch++;pending=queue.length>1;
    }
    return pending;
  }
  return {update,get version(){return epoch;},dispose(){for(const tile of tiles.values())release(tile);mat.dispose();root.removeFromParent();}};
}

// Visual profiles for the offshore terrain renderer. Heights above the
// terrain are estimates where a source reports only focal elevation.
// Never register these visual meshes as lights, obstacles or depth samples.
import {landMeshHeight} from './north-land.js';

export const harbourSites=[
  {id:'kobe-port',region:'jp',lon:135.186694,lat:34.682639,height:108},
  {id:'punta-maya',region:'cu',lon:-81.47452,lat:23.09446,height:32,radius:2.2,top:2.1},
  {id:'cape-florida',region:'cu',lon:-80.155964,lat:25.666589,height:28.96,radius:3.6,top:1.8},
  {id:'key-west',region:'cu',lon:-81.800885,lat:24.55066,height:26.21,radius:3.4,top:1.95}
];

function makeTower(T,p){
  const vertices=[],colors=[];
  const point=(r,y,theta)=>[r*Math.cos(theta),y,r*Math.sin(theta)];
  function piece(a,b,r,s,color,n=12){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),axis=end.clone().sub(start);
    const g=new T.CylinderGeometry(s,r,axis.length(),n);
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
    const mid=start.add(end).multiplyScalar(.5),tint=new T.Color(color),v=new T.Vector3();
    for(const i of g.index.array){
      v.fromBufferAttribute(g.attributes.position,i).applyQuaternion(q).add(mid);
      vertices.push(v.x,v.y,v.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    g.dispose();
  }
  const level=(y,z,r,s,color,n)=>piece([0,y,0],[0,z,0],r,s,color,n);
  const ivory=0xeeeadd,iron=0x33393c,glass=0x405963,red=0xd93422,H=p.height;
  if(p.id==='kobe-port'){
    level(-1,1,12,12,ivory,16);
    for(let i=0;i<3;i++){
      const y=1+i*4,r=12-i*.5;
      level(y,y+2.8,r,r-.35,glass,16);
      level(y+2.8,y+4,r,r-.18,ivory,16);
    }
    level(9,82,3.35,3.35,0xb7bdc0);
    // Crossed straight pipes, with ring radii sampled along a chord.
    const twist=Math.PI*.75;
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8;
      for(const a of [-twist,twist])piece(point(12,1,t),point(7.5,82,t+a),.31,.31,red,5);
    }
    for(let j=1;j<=9;j++){
      const t=j/10,y=1+81*t,r=Math.hypot(12*(1-t)+7.5*t*Math.cos(twist),7.5*t*Math.sin(twist));
      level(y,y+.4,r,r,red,16);
    }
    level(80,81,7.6,8.2,red,16);
    for(let i=0;i<5;i++){
      const y=81+4*i,r=8+i*.25;
      level(y,y+2.7,r,r+.25,glass,16);
      level(y+2.7,y+4,r+.32,r+.32,ivory,16);
    }
    level(101,104,9.3,9.3,iron,16);
    level(104,107,6.9,6.9,ivory,16);
    level(107,H,7,7,red,16);
  }else{
    const R=p.radius,S=p.top;
    level(-.65,1,R+.3,R+.3,ivory);
    level(1,H-5,R,S,ivory);
    level(H-5,H-4.45,S,S+.8,iron);
    level(H-4.45,H-4.2,S+.8,S+.8,iron);
    level(H-4.2,H-3.5,1.42,1.42,iron);
    level(H-3.5,H-1.35,1.36,1.36,glass);
    level(H-1.35,H,1.7,.14,iron);
    for(let i=0;i<5;i++){
      const y=(H-6)*(i+1)/6,r=R+(S-R)*(y-1)/(H-6);
      const angle=i*Math.PI*.52;
      piece(point(r-.45,y,angle),point(r-.45,y+1.2,angle),.55,.55,iron,6);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
  mesh.name=p.id;return mesh;
}

export function harbourProfiles(T,scene,region){
  const sites=harbourSites.filter(p=>p.region===region).map(p=>({p,mesh:null}));
  function remove(o){
    if(!o.mesh)return;
    scene.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.dispose();o.mesh=null;
  }
  function draw(s){
    if(!sites.length)return;
    const k=111195*Math.cos(s.lat*Math.PI/180);
    for(const o of sites){
      const {p}=o,x=(p.lon-s.lon)*k,z=(s.lat-p.lat)*111195;
      if(x*x+z*z>22000**2){remove(o);continue;}
      const y=landMeshHeight(p.lon,p.lat);
      if(y===null){remove(o);continue;}
      if(!o.mesh){o.mesh=makeTower(T,p);scene.add(o.mesh);}
      o.mesh.position.set(x,y,z);
    }
  }
  return {draw,dispose(){sites.forEach(remove);}};
}

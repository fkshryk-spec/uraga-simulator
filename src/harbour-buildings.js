import {portForm} from './pier-parts.js';
import * as T from 'three';
import {facade} from './city.js';

// The offline charts store oriented envelopes, so the dimensions and the
// centre come from the instance rather than a new procedural street grid.
// Midpoints on both axes let either long side support a pitched roof.
export function harbourGeometry(){
  return portForm(T,'Masonry');
}
export function harbourMaterial(daylight,profile=false){
  const material=facade(daylight);
  material.name=profile?'Harbour rooflines':'Coastal envelopes · near detail';
  material.vertexShader=`
    varying vec2 st,meta;
    varying vec3 N,wp;
    void main(){
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      mat3 basis=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
      vec2 code=mod(floor(instanceMatrix[3].xz),251.);
      float seed=fract(dot(code,vec2(.18237,.39171))+instanceColor.r*.191);
      bool wide=size.x>=size.z;
      vec3 q=position,n=normal;
      ${profile?'if(!wide){q=vec3(-q.z,q.y,q.x);n=vec3(-n.z,n.y,n.x);}':''}
      vec3 v=q*size;
      float h=size.y;
      bool shed=size.x*size.z>1050.&&h<21.;
      float depth=min(size.x,size.z);
      vec3 mid=instanceMatrix[3].xyz;
      float rise=min(depth*(shed?.086:.182),h*.22);
      if(h>20.||seed>(shed?.81:.46)||depth<5.)rise=0.;
      float axis=wide?q.z:q.x;
      if(position.y>.0)v.y-=rise*abs(axis)*2.;
      if(n.y>.5){
        float slope=sign(axis)*rise*2./depth;
        n=normalize(vec3(wide?0.:slope,1.,wide?slope:0.));
        st=wide?v.xz:v.zx;
        st.y=abs(st.y);
        if(axis==0.)st.y=.0001;
      }else{
        st=vec2(abs(n.z)>.5?v.x+size.x*.5:v.z+size.z*.5,v.y+h*.5);
        if((wide&&abs(n.z)>.5)||(!wide&&abs(n.x)>.5))h-=rise;
      }
      N=mat3(modelMatrix)*basis*n;
      meta=vec2((shed?3.:0.)+seed,h);
      vec4 p=modelMatrix*vec4(mid+basis*v,1.);
      wp=p.xyz;
      // Transform to eye space first to avoid cancellation in distant chart origins.
      gl_Position=projectionMatrix*(viewMatrix*p);
    }`;
  return material;
}

// One shared profile per port. A district is a single instanced draw, not
// a filled hull around several lots: preserve even narrow gaps between rows.
// Long axis X. The vertex shader lowers the eaves but keeps the ridge level.
export function rooflineGeometry(){
  const xyz=[],normals=[],indices=[];
  const a=[-.5,-.5,-.5],b=[.5,-.5,-.5],c=[.5,-.5,.5],d=[-.5,-.5,.5];
  const top=([x,,z])=>[x,.5,z];
  const [A,B,C,D]=[a,b,c,d].map(top),L=[-.5,.5,0],R=[.5,.5,0];
  function face(n,...v){
    // Share vertices within a face only. A wall and its roof must keep
    // separate normals and facade coordinates at the same eave.
    const start=xyz.length/3;
    for(const p of v){xyz.push(...p);normals.push(...n)}
    for(let i=2;i<v.length;i++)indices.push(start,start+i-1,start+i);
  }
  face([0,0,-1],a,A,B,b);
  face([0,0,1],d,c,C,D);
  face([-1,0,0],a,d,D,L,A);
  face([1,0,0],b,B,R,C,c);
  face([0,1,0],A,L,R,B);
  face([0,1,0],D,C,R,L);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  return g;
}

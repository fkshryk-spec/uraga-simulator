import {portForm} from './pier-parts.js';
import * as T from 'three';
import {facade} from './city.js';

// The offline charts store oriented envelopes, so the dimensions and the
// centre come from the instance rather than a new procedural street grid.
// Midpoints on both axes let either long side support a pitched roof.
export function harbourGeometry(){
  return portForm(T,'Masonry');
}
export function harbourMaterial(daylight){
  const material=facade(daylight);
  material.name='Coastal envelopes · near detail';
  material.vertexShader=`
    varying vec2 st,meta;
    varying vec3 N,wp;
    void main(){
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      mat3 basis=mat3(instanceMatrix[0].xyz/size.x,instanceMatrix[1].xyz/size.y,instanceMatrix[2].xyz/size.z);
      vec2 code=mod(floor(instanceMatrix[3].xz),251.);
      float seed=fract(dot(code,vec2(.18237,.39171))+instanceColor.r*.191);
      bool wide=size.x>=size.z;
      vec3 v=position*size;
      vec3 n=normal;
      float h=size.y;
      bool shed=size.x*size.z>1050.&&h<21.;
      float depth=min(size.x,size.z);
      vec3 mid=instanceMatrix[3].xyz;
      float proximity=1.-smoothstep(1900.,3600.,distance(mid,cameraPosition));
      float rise=proximity*min(depth*(shed?.086:.182),h*.22);
      if(h>20.||seed>(shed?.81:.46)||depth<5.)rise=0.;
      float axis=wide?position.z:position.x;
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
      gl_Position=projectionMatrix*viewMatrix*p;
    }`;
  return material;
}

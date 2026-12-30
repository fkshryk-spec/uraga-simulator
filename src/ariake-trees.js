import {portForm} from './pier-parts.js';
import * as T from '../vendor/three.module.min.js';
import {Float32BufferAttribute} from '../vendor/three.module.min.js';

// Shape and colour the foliage in local space. No screen-space stippling or
// cutout textures that would shimmer as the camera passes the park.
export function canopyShape(){
  const geo=portForm(T,'Canopy',.5,.5,.5),p=geo.attributes.position,c=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const lobe=Math.sin(x*12+y*7+z*16)*Math.cos(z*11-x*15-y*13);
    const r=1+.31*lobe-.21*y;
    p.setXYZ(i,x*r+.072*y,y*(1+.21*lobe),z*r);
    const v=.77+.55*y+.17*lobe;
    c.push(v,v*.99,v*.92);
  }
  geo.computeVertexNormals();
  geo.setAttribute('color',new Float32BufferAttribute(c,3));
  return geo;
}

import {hullGap} from './hull-gap.js';

// A conservative physical hull is independent of the camera, LOD and GLB
// arrival time. Use the same finite pads during manoeuvring and line take-up.
export function fenderLift(b,face){
  const e=face.edge;
  const gap=hullGap(b,face.side,[e],true).fender;
  // The reading is abeam, but the correction follows the quay normal.
  return gap<0?-gap/Math.abs(e.nx*Math.cos(b.heading)+e.nz*Math.sin(b.heading)):0;
}

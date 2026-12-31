import {hullGap} from './hull-gap.js';
import {lineGaps} from './line-contact.js';

// Clearance is independent of the camera, LOD and GLB arrival time.
// Use the same finite pads during manoeuvring and line take-up.
export function fenderLift(b,face){
  const e=face.edge;
  let gap;
  if(face.work){
    // A spring or an ordinary take-up has a prescribed angle. Apply only
    // the unilateral normal constraint. Rafting keeps the host envelope
    // and cannot deploy a second set of portable dock fenders.
    const contact=lineGaps(b,face).limit;
    const box=face.work.finished?null:hullGap(b,face.side,[e],true).fender;
    gap=contact==null?box:box==null?contact:Math.min(contact,box);
  }else gap=hullGap(b,face.side,[e],true).fender;
  // The reading is abeam, but the correction follows the quay normal.
  return gap<0?-gap/Math.abs(e.nx*Math.cos(b.heading)+e.nz*Math.sin(b.heading)):0;
}

// Tow length is measured from the lead vessel's stern to the back of the tow.
// Project each hull in its actual heading, including bends in the passage.
export function setTowSignals(lead,tail){
  function stern(v){
    const d=v.spec.length*.5;
    return [v.x-d*Math.sin(v.heading),v.z+d*Math.cos(v.heading)];
  }
  const [x,z]=stern(lead),[tx,tz]=stern(tail);
  lead.navStatus=11;tail.towed=true;
  lead.towLengthM=tail.towLengthM=Math.hypot(tx-x,tz-z);
}

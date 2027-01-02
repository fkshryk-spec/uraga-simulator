// A small ferry berth can leave a long guest vessel across a pier.
// Choose a nearby starting point on the same water side at launch only.
// No changes to the berth, route, heading, saved pose or contact checks.
export function berthStart(coast,origin,heading,ship,knots,fixtures){
  const {length,beam}=ship;
  const blocked=p=>coast.ground(p)||fixtures?.ground(p);
  // A small berth offset compensates for the difference between the
  // chart outlines and the visible floating pier, only at initialisation.
  const allowance=fixtures?10:knots>0?6:1.5;
  if(!blocked({...origin,heading,spec:{length:length+allowance,beam:beam+allowance}}))return origin;
  const u=Math.sin(heading),v=-Math.cos(heading);
  // These are simulated clearances, not surveyed depths.
  // Ferry routes are already moving. At a cold start, leave a longer
  // clear reach astern for reversing. Limit the search to the harbour.
  // A shorter patrol hull can reverse from the initial forward speed
  // within one minute. Reserve the estimated astern reach only for it.
  const underway=Math.max(10,Math.min(68,(75-length)*3));
  const aft=knots>0?underway:Math.max(50,Math.min(76,126-length/2));
  const ahead=knots>0?32:28;
  const spec={length:length+aft+ahead,beam:beam+(fixtures?10:knots>0?8:6)};
  const bow=(ahead-aft)/2;
  let best=origin,limit=(fixtures?168:Math.min(length+beam,128))**2;
  for(let r=2;r*r<=limit;r+=2){
    for(let d=-r;d<=r;d+=2){
      for(let i=0;i<4;i++){
        const along=i<2?d:i===2?r:-r,across=i>=2?d:i===0?r:-r;
        const cost=along*along+across*across;
        if(cost>limit)continue;
        const x=origin.x+u*along-v*across,z=origin.z+v*along+u*across;
        if(blocked({x:x+u*bow,z:z+v*bow,heading,spec}))continue;
        // A finite step can miss the tip of a pier. Test the complete
        // segment in the same shoreline index, including both ends.
        if(coast.ground({x:(origin.x+x)/2,z:(origin.z+z)/2,
          heading:Math.atan2(x-origin.x,origin.z-z),spec:{length:Math.sqrt(cost),beam:.5}}))continue;
        best={x,z};limit=cost;
      }
    }
  }
  return best;
}

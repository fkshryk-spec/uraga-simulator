// AIS navigational status, not the vessel's hull type, drives the display.
// B = ball, D = diamond, C = cylinder, H = two cones apex-to-apex,
// V = cone apex down (propulsion by both sail and machinery).
// See SHIP-SIGNALS.md for sources, visual assumptions and omitted cases.
export function vesselLighting(b,secured=false){
  const l=b.spec.length,status=b.navStatus??b.spec.navStatus;
  const moored=secured||b.moored||status===5||b.wait>0;
  const anchor=status===1,grounded=status===6;
  const moving=(b.routeHeld||b.reference)&&Number.isFinite(b.reportedSog)?b.reportedSog>.1:
    Math.abs(b.speed??0)*(b.giveWayFactor??1)>.05;
  const trawl=status===7&&b.spec.fishingMethod==='trawl';
  const special=status===2||grounded&&l>=12?'RR':status===3?'RWR':
    status===4?'RRR':trawl?'GW':status===7?'RW':'';
  const underway=!moored&&!anchor&&!grounded&&status!==14;
  const running=underway&&(![2,3,7].includes(status)||moving);
  // A yacht hull alone does not say how the boat is being propelled.
  // The two explicit flags describe simulated craft with known propulsion.
  // The status from a traffic feed takes precedence. For a local bark the
  // assisted tack engages the engine; canvas can remain up while furling.
  const rig=status==null&&b.spec.squareRig?b.rig:null;
  const sailDrive=rig?.mode==='sail'&&!rig.assist;
  const motorSailing=rig?!sailDrive&&rig.canvas>0:b.motorSailing;
  const sailing=status===8||(rig?sailDrive:b.underSail&&!motorSailing);
  const power=running&&status!==2&&status!==7&&!sailing&&!b.towed;
  const tow=power&&(status===11||status===12);
  // Length from the towing vessel's stern to the far end of the tow.
  const longTow=(tow&&status===11||underway&&b.towed)&&(b.towLengthM??b.spec.towLengthM)>200;
  const shapes=anchor?'B':grounded&&l>=12?'BBB':status===2?'BB':
    status===3?'BDB':status===4?'C':status===7?'H':longTow?'D':power&&motorSailing?'V':'';
  return {
    visible:!moored&&status!==14,shapes:moored?'':shapes,
    anchor:anchor||grounded,
    deck:!moored&&anchor&&l>=100,
    special:moored?'':special,running,
    foreCount:!power?0:!tow?1:longTow?3:2,
    aftMast:l>=50&&(power||underway&&trawl),
    towingLight:power&&status===11,
    mastRange:l>=50?6:l>=20?5:l>=12?3:2,
    allRange:l>=50?3:2,
    sideRange:l>=50?3:l>=12?2:1
  };
}

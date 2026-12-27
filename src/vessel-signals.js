// AIS navigational status, not the vessel's hull type, drives the display.
// B = ball, D = diamond, C = cylinder, H = two cones apex-to-apex.
// See SHIP-SIGNALS.md for sources, visual assumptions and omitted cases.
export function vesselLighting(b){
  const l=b.spec.length,status=b.navStatus??b.spec.navStatus;
  const moored=status===5||b.wait>0;
  const anchor=status===1,grounded=status===6;
  const moving=(b.routeHeld||b.reference)&&Number.isFinite(b.reportedSog)?b.reportedSog>.1:
    Math.abs(b.speed??0)*(b.giveWayFactor??1)>.05;
  const trawl=status===7&&b.spec.fishingMethod==='trawl';
  const special=status===2||grounded&&l>=12?'RR':status===3?'RWR':
    status===4?'RRR':trawl?'GW':status===7?'RW':'';
  const underway=!moored&&!anchor&&!grounded&&status!==14;
  const running=underway&&(![2,3,7].includes(status)||moving);
  const power=running&&status!==2&&status!==7&&status!==8;
  const tow=power&&(status===11||status===12);
  const longTow=tow&&status===11&&b.spec.towLengthM>200;
  const shapes=anchor?'B':grounded&&l>=12?'BBB':status===2?'BB':
    status===3?'BDB':status===4?'C':status===7?'H':longTow?'D':'';
  return {
    visible:!moored&&status!==14,shapes,
    anchor:anchor||grounded,
    deck:!moored&&anchor&&l>=100,
    special,running,
    foreCount:!power?0:!tow?1:longTow?3:2,
    aftMast:l>=50&&(power||trawl),
    towingLight:power&&status===11,
    mastRange:l>=50?6:l>=20?5:l>=12?3:2,
    allRange:l>=50?3:2,
    sideRange:l>=50?3:l>=12?2:1
  };
}

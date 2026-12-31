// Listed sectors run clockwise from true north, looking from sea to light.
function inArc(deg,[from,to]){
  return from<to ? deg>=from&&deg<to : deg>=from||deg<to;
}

// Periods, flash groups and sectors come from the light lists. The graphical
// pulse widths and spacing inside a group are approximations (MARKS.md).
// JCG emergency notice on the temporary light issued 2026-12-18 at 17:45 JST.
// The cut-off is the local data check, not a confirmed restoration.
const notice=Date.parse('2026-12-18T17:45:00+09:00'),through=Date.parse('2026-12-27T00:00:00+09:00');
export function signalAt(light,seconds,bearing,epoch,distanceNm=0){
  if(!light||!(light.period>0))return null;
  if(light.unlitSince!=null&&epoch>=light.unlitSince)return null;
  if(light.arc&&!inArc(bearing,light.arc))return null;
  if(light.sectors){
    const sector=light.sectors.find(([a,b])=>inArc(bearing,[a,b]));
    return sector&&distanceNm<=sector[3]?sector[2]:null;
  }
  if(light.intervals){
    const t=seconds%light.period,hit=light.intervals.find(([a,b])=>t>=a&&t<b);
    if(!hit)return light.fixedRangeNm&&distanceNm<=light.fixedRangeNm?light.tint:null;
    if(hit[2]==='green'&&light.greenRangeNm&&distanceNm>light.greenRangeNm)return null;
    return light.sectorRed&&inArc(bearing,light.sectorRed)?'red':hit[2]??light.tint;
  }
  const phase=seconds%light.period;
  const i=phase<.5 ? 0 : phase>=1.5&&phase<2 ? 1 :
    phase>=light.period/2&&phase<light.period/2+.5 ? 2 : -1;
  if(!light.flashes?.[i])return null;
  if(light.redSector && epoch>=notice && epoch<through)return 'white';
  return light.redSector&&inArc(bearing,light.redSector)?'red':light.flashes[i];
}

export function topmark(color){
  return ({striped:'sphere',red:'cone',green:'cylinder'})[color];
}

import periodFrames from '../data/period-extra.json' with {type:'json'};

const rad=Math.PI/180;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
function blend(angle,from,to){
  const u=clamp((angle-from)/(to-from),0,1);
  return u*u*(3-2*u);
}

// A selected wing is a fixed lookout point over the rail. Only the viewing
// direction changes when panning. Initially look down the side towards the quay.
export function bridgeLook(wing=0){
  const side=Math.sign(wing);
  return {wing:side,yaw:side*166*rad,rise:0};
}

// View angles are relative to the deck. Keep them independent of heading,
// helm orders and the aerial camera. One long swipe can look straight aft.
export function panBridge(look,dx,dy,width,height){
  const yaw=look.yaw+dx*Math.PI/clamp(width*.68,180,540);
  look.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  look.rise=clamp(look.rise+dy*(80*rad)/clamp(height*.46,115,300),look.wing?-70*rad:-58*rad,look.wing?102*rad:90*rad);
}

export function bridgePose(spec,look,foilLift=0){
  const {yaw,rise}=look;
  const angle=Math.abs(yaw)/rad;
  const [forward,eye,tilt]=spec.bridgeView??(
    spec.model==='container'?[-54.5,29.8,6.8]:
    spec.model==='jetfoil'?[8.9,5.65,8.5]:[1.48,2.58,8.5]);
  // Some starboard islands extend beyond the flight deck. Keep the lookout
  // clear of that overhang without changing the ship's beam or port position.
  const outer=spec.bridgeWingStarboardM??0;
  if(look.wing){
    const offset=Math.max(look.wing>0?outer:0,spec.beam/2+Math.min(.45,spec.beam*.04));
    return {x:look.wing*offset,y:eye+foilLift,z:-forward,yaw,
      pitch:clamp(rise-18*rad,-88*rad,84*rad)};
  }
  // Move out to the wing before tracking aft. Only return to the centreline
  // once the camera is beyond the transom, even on long, multi-masted ships.
  const wing=blend(angle,12,66);
  const aft=blend(angle,90,148);
  const z=-forward*(1-aft)+(spec.length*.52+1)*aft;
  // Pass outside the port recovery crane while sweeping aft. The hook is
  // 8.8 m beyond the rail, at the aircraft station, on these hulls only.
  const station=yaw<0&&periodFrames[spec.appearance]?.[11];
  const crane=station?9.3*(1-blend(Math.abs(z-station[2]),9,30)):0;
  const side=Math.sign(yaw)*Math.max(yaw>0?outer:0,spec.beam*.55+.4,spec.beam/2+crane);
  const x=(spec.bridgeStarboardM??0)*(1-wing)+side*wing*(1-blend(angle,148,180));
  const y=eye+foilLift;
  return {x,y,z,yaw,pitch:clamp(rise-tilt*rad,-65*rad,84*rad)};
}

export function sightLabel(look,en){
  if(look.wing)return en?(look.wing>0?'Starboard wing':'Port wing'):(look.wing>0?'右舷ウイング':'左舷ウイング');
  const angle=Math.abs(look.yaw)/rad,right=look.yaw>0;
  if(angle<12)return look.rise>40*rad?(en?'Looking up':'上方'):'';
  if(angle>=165)return en?'Astern':'後方';
  if(en)return (right?'Starboard':'Port')+(angle>110?' aft':angle<70?' bow':'');
  return (right?'右舷':'左舷')+(angle>110?'後方':angle<70?'前方':'');
}

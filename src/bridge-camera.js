const rad=Math.PI/180;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
function blend(angle,from,to){
  const u=clamp((angle-from)/(to-from),0,1);
  return u*u*(3-2*u);
}

// View angles are relative to the deck. Keep them independent of heading,
// helm orders and the aerial camera. One long swipe can look straight aft.
export function panBridge(look,dx,dy,width,height){
  const yaw=look.yaw+dx*Math.PI/clamp(width*.68,180,540);
  look.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  look.rise=clamp(look.rise+dy*(80*rad)/clamp(height*.46,115,300),-58*rad,90*rad);
}

export function bridgePose(spec,look,foilLift=0){
  const {yaw,rise}=look;
  const angle=Math.abs(yaw)/rad;
  const [forward,eye,tilt]=spec.bridgeView??(
    spec.model==='container'?[-54.5,29.8,6.8]:
    spec.model==='jetfoil'?[8.9,5.65,8.5]:[1.48,2.58,8.5]);
  // Move out to the wing before tracking aft. Only return to the centreline
  // once the camera is beyond the transom, even on long, multi-masted ships.
  const wing=blend(angle,12,66);
  const aft=blend(angle,90,148);
  const side=Math.sign(yaw)*(spec.beam*.55+.4);
  const x=(spec.bridgeStarboardM??0)*(1-wing)+side*wing*(1-blend(angle,148,180));
  const z=-forward*(1-aft)+(spec.length*.52+1)*aft;
  const y=eye+foilLift;
  return {x,y,z,yaw,pitch:clamp(rise-tilt*rad,-65*rad,84*rad)};
}

export function sightLabel(look,en){
  const angle=Math.abs(look.yaw)/rad,right=look.yaw>0;
  if(angle<12)return look.rise>40*rad?(en?'Looking up':'上方'):'';
  if(angle>=165)return en?'Astern':'後方';
  if(en)return (right?'Starboard':'Port')+(angle>110?' aft':angle<70?' bow':'');
  return (right?'右舷':'左舷')+(angle>110?'後方':angle<70?'前方':'');
}

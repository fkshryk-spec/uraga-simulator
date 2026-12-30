import {callSites} from './amami-calls.js';

// Static site envelopes accompany the Blender scenery independently of which
// ferry is scheduled. u runs along the existing coast segment and v inland.
export function inletFrames(chart){
  return callSites.map(({key,berth})=>{
    const a=chart.toLocal(...berth[0]),b=chart.toLocal(...berth[1]);
    const angle=Math.atan2(b.z-a.z,b.x-a.x),dx=Math.cos(angle),dz=Math.sin(angle);
    const inobe=key==='inobe',direction=inobe?-1:1;
    function inside(x,z){
      x-=a.x;z-=a.z;
      if(Math.abs(x)>580||Math.abs(z)>580)return false;
      const u=x*dx+z*dz,v=(z*dx-x*dz)*direction;
      if(inobe)return (u>=-90&&u<380&&v>-16&&v<224)||(u>=380&&u<504&&v>-126&&v<145);
      return u>=-124&&u<350&&v>-28&&v<130||u>89&&u<303&&v>=130&&v<260;
    }
    return {key,...a,inside};
  });
}

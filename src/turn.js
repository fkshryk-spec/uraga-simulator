// Simulated new-course distance through water. Use the extension of
// the settled longitudinal axis and the original track. No target heading.
export function intersectionDistance(x,z,heading,change){
  if(Math.abs(change)>=Math.PI || Math.abs(Math.sin(change))<1e-5)return null;
  const forward=x*Math.sin(heading)-z*Math.cos(heading);
  const right=x*Math.cos(heading)+z*Math.sin(heading);
  return forward-right/Math.tan(change);
}
export function beginTurn(b){
  if(!b.trial&&b.helm&&b.actualRudder===0&&Math.abs(b.yawRate)<1e-5&&b.speed>.05){
    b.trial={heading:b.heading,x:0,z:0,angle:b.helm};
    b.result=null;
  }
}
export function recordTurn(b,x,z){
  if(!b.trial)return;
  if(b.speed<=0){b.trial=null;return;}
  const t=b.trial;
  t.x+=x;t.z+=z;
  if(!b.helm&&!b.counter&&!b.actualRudder&&Math.abs(b.yawRate)<1e-5){
    const change=b.heading-t.heading;
    const distance=intersectionDistance(t.x,t.z,t.heading,change);
    b.result=distance>0?{change,distance}:null;
    b.trial=null;
  }
}

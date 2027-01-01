// Simulated three-part draw. Integrate three equal, smooth impulses per
// cycle so a rate change cannot skip an oar pull or alter the mean thrust.
export const pullCenters=[.16,.36,.56];
const width=.09;
function delivered(phase){
  const lap=Math.floor(phase),p=phase-lap;
  let sum=lap;
  for(const center of pullCenters){
    const t=Math.min(1,Math.max(0,(p-center+width)/(2*width)));
    sum+=t*t*(3-2*t)/3;
  }
  return sum;
}
export function strokeDrive(b,dt,drive){
  const power=b.rig?.mode==='sail'&&!b.rig.assist?0:Math.min(1,Math.abs(b.throttle||0));
  if(power<.01||!drive||dt<=0){
    b.rowPower=0;b.rowPhase=0;b.rowDirection=1;return 0;
  }
  b.rowPower=power;b.rowDirection=Math.sign(drive);
  const start=b.rowPhase||0,advance=dt*(16+17*power)/60;
  b.rowPhase=(start+advance)%1;
  return drive*(delivered(start+advance)-delivered(start))/advance;
}

export function oarSplash(b){
  if(!b?.rowPower)return 0;
  const p=b.rowPhase;
  return b.rowPower*(Math.exp(-((p-.065)**2)/.0015)+.55*Math.exp(-((p-.65)**2)/.002)+
    pullCenters.reduce((n,t)=>n+.45*Math.exp(-((p-t)**2)/.002),0));
}

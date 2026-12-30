// Alternatives on a common hull. Treat all configurations as simulated.
export const driveChoices199={
  twin:['2軸2舵・可変ピッチ','Twin CPP / twin rudders'],
  pod:['CRPポッド','CRP pod'],
  electric:['電気推進・双ポッド','Twin electric pods'],
  single:['1軸1舵・固定ピッチ','Single FPP / single rudder']
};
export function configure199(spec,mode){
  if(spec?.appearance!=='ferry199')return spec;
  const choice=Object.hasOwn(driveChoices199,mode)?mode:'twin';
  if(spec.propulsion199===choice)return spec;
  const [propulsion,thrustLag,shiftDelay]={
    twin:['diesel-cpp',8,3.2],pod:['crp-pod',6,2.5],electric:['electric-pods',4.5,1.6],single:['direct-diesel',10,4.8]
  }[choice];
  const p={...spec,propulsion199:choice,propulsion,thrustLag,shiftDelay};
  if(choice==='twin'||choice==='electric'){
    p.twinShaft??={maxEntryKt:3,spacingM:12,yawRadiusRatio:.25,pivotAheadThrust:.30};
  }else delete p.twinShaft;
  return p;
}

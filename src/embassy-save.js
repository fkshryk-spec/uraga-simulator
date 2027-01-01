// Pre-rename browser saves carry a ship key, a route and completed leg keys.
// Translate only known old forms. The caller still validates the whole save.
const previous=new Map([
  [860842160,'paddle7732'],[3156290623,'corvette4880'],[101811241,'frigate7280'],
  [1367008927,'frigate8040'],[1939964815,'frigate10023'],
  [3706291768,'paddle783336'],[1503011053,'paddle697992']
]);
function formerKey(value){
  if(typeof value!=='string'||!/^[a-z]{5,11}$/.test(value))return;
  let n=0;
  for(let i=0;i<value.length;i++)n=(Math.imul(31,n)+value.charCodeAt(i))>>>0;
  return previous.get(n);
}
export function readVoyageSave(text){
  const saved=JSON.parse(text);
  const rig=saved?.a?.rig;
  const hull=formerKey(rig?.id);
  if(hull)rig.id=hull;
  if(formerKey(saved?.route)==='corvette4880')saved.route='crossing';
  if(Array.isArray(saved?.completed))saved.completed=saved.completed.map(item=>{
    const leg=typeof item==='string'&&/^([a-z]+)-([0-3])$/.exec(item);
    return leg&&formerKey(leg[1])==='corvette4880'?'crossing-'+leg[2]:item;
  });
  return saved;
}

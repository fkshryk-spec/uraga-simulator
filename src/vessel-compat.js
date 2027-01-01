// v1 checkpoints used earlier model keys. Read them without keeping trade or
// vessel names in the current registry. This lookup is for compatibility only.
const legacyFleet=new Map([
  [381235658,'escort190'],
  [3307626237,'historic263'],
  [3198576859,'historic132'],
  [2231759050,'destroyer129'],
  [1123052178,'destroyer118a'],
  [2860053651,'destroyer118b'],
  [124949721,'battleship223'],
  [1354469096,'carrier261'],
  [515731801,'carrier248'],
  [1148398811,'cruiser204a'],
  [3761790001,'cruiser204b'],
  [3379142309,'cruiser204c'],
  [1351980822,'cruiser201'],
  [2234856480,'cruiser162a'],
  [1364902875,'cruiser162b'],
  [2991370159,'cruiser175'],
  [2662473169,'destroyer134'],
  [1731716761,'destroyer118c'],
  [28338430,'carrier337'],
  [3173445391,'carrier257a'],
  [4166513375,'carrier257b'],
  [1453144578,'carrier219a'],
  [387697802,'carrier219b'],
  [63838272,'carrier260'],
  [1929278559,'carrier266'],
  [2636845290,'light205a'],
  [3474162266,'light205b'],
  [408188698,'light216'],
  [4226455120,'light193a'],
  [2916548442,'light193b'],
]);
export function currentVesselKey(key){
  if(typeof key!=='string'||!/^[a-zA-Z0-9]{4,16}$/.test(key))return key;
  let id=2166136261;
  for(let i=0;i<key.length;i++)id=Math.imul(id^key.charCodeAt(i),16777619);
  return legacyFleet.get(id>>>0)??key;
}

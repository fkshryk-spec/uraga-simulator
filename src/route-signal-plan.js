import {inBayLane,kawasakiBlast} from './bay-rules.js';
import {unproject} from './coordinates.js';
import {signalById} from './route-signal-table.js';
import {noPass} from './kurushima.js';

// Only the on-screen teaching areas use coarse windows. These are neither
// reporting lines nor assertions that the vessel meets a signalling duty.
// A programmed intent is never used to steer a vessel or alter an AIS fix.
export function teachingArea({lon,lat}){
  if(lon>=139.90&&lon<=140.15&&lat>=35.54&&lat<=35.70)return 'chibaPort';
  if(lon>=139.73&&lon<139.90&&lat>=35.54&&lat<=35.68)return 'tokyoPort';
  if(lon>=139.735&&lon<139.84&&lat>=35.47&&lat<35.54)return 'kawasakiPort';
  if(lon>=139.60&&lon<139.735&&lat>=35.426&&lat<=35.50)return 'yokohamaPort';
  if(lon>=139.63&&lon<=139.89&&lat>=35.08&&lat<=35.44)return 'tokyo';
  if(lon>=136.78&&lon<=137.08&&lat>=34.39&&lat<=34.75)return 'irago';
  if(lon>=134.86&&lon<=135.17&&lat>=34.49&&lat<=34.72)return 'akashi';
  if(lon>=133.52&&lon<=134.29&&lat>=34.23&&lat<=34.65)return 'bisan';
  if(lon>=132.89&&lon<=133.18&&lat>=33.99&&lat<=34.25)return 'kurushima';
  if(lon>=130.69&&lon<=131.22&&lat>=33.79&&lat<=34.08)return 'kanmon';
  return null;
}
export function signalEligible(boat,area){
  if(!boat||boat.reference||boat.routeHeld||boat.active===false||boat.navStatus===1||boat.navStatus===5||
      boat.voyage?.arrived||boat.whistle===false)return false;
  if(area==='kanmon'||area==='mizushima')return true; // Port rules, not the 100 GT threshold
  if(area?.endsWith('Port'))return true;
  const gt=boat.spec?.gt??boat.gt;
  return gt>0?gt>=100:boat.spec?.model!=='pleasure';
}
function plannedSignal(sim,area,p){
  const mode=sim.mode;
  if(area==='tokyoPort'&&sim.west?.route?.exercise?.tatsumi)return 'TYO-2M';
  if(area==='tokyoPort'&&['harumi','harumiRun'].includes(mode))return 'TYO-2H';
  if(area==='tokyo'){
    if(mode==='yokosuka'||sim.trip?.yokoLeaving||sim.trip?.yokoExit)return '5';
    // The training continuation for standard northbound starts is Nakanose.
    // No generic signal is assigned to a southbound or free passage.
    if(['north','inbound','harumiRun','cargo','container364','container400','encounter','escort190'].includes(mode))return '4';
  }
  if(area==='kanmon'){
    if(mode==='kanmonEast')return 'K-1E';
    if(mode==='kanmon'||mode==='kureKanmon')return 'K-1WM';
  }
  if(area==='bisan'&&(mode==='mizushima'||mode==='tamashima')){
    if(p.lon>=133.813||p.lat<34.385)return '31';
    // No berth code for a destination specified only as Mizushima harbour.
    if(mode==='tamashima'&&p.lat>=34.44)return 'M-2TS';
  }
  return null;
}
export function inTeachingArea(row,area){
  return !!row&&(row.area===area||area==='bisan'&&row.area==='mizushima');
}
export function selfIntent(sim){
  const p=unproject(sim.own),area=teachingArea(p);
  if(sim.west?.route?.nahaEntry&&sim.routeSignalSelection?.area!=='nahaPort'){
    const yamato=sim.west.route.yamato;
    return {area:'nahaPort',eligible:true,port:true,row:signalById.get(yamato?'NAH-2S':'NAH-2N')};
  }
  if(sim.west?.route?.nahaEntry&&sim.routeSignalSelection?.area==='nahaPort'){
    return {area:'nahaPort',eligible:true,port:true,choice:sim.routeSignalSelection.id,row:signalById.get(sim.routeSignalSelection.id)};
  }
  if(!area)return {area:null};
  const selected=sim.routeSignalSelection;
  const choice=selected?.area===area?selected.id:'';
  const row=signalById.get(choice||plannedSignal(sim,area,p));
  const eligible=signalEligible(sim.own,row?.area??area);
  const bayPort=area.endsWith('Port');
  const port=bayPort||area==='kanmon'||row?.area==='mizushima'||area==='bisan'&&p.lon<133.81&&p.lat>=34.44;
  const tokyoWest=area==='tokyoPort'&&inBayLane(sim.own)?.id==='tokyoPort';
  const canOvertake=(tokyoWest||!port&&(area!=='kurushima'||!noPass(p.lon,p.lat)))&&sim.own?.whistle!==false;
  const twoLong=area==='kawasakiPort'&&eligible&&kawasakiBlast(sim.own.spec)!==false;
  return {area,choice,row:eligible&&inTeachingArea(row,area)?row:null,eligible,port,canOvertake,twoLong};
}

// AIS ship destinations are often blank or a free text name without a berth.
// The assigned simulated route must support the interpretation. A course alone
// never implies a destination. A code from one harbour cannot select another.
function portCode(raw,area){
  const text=String(raw??'').normalize('NFKC').toUpperCase().trim();
  if(area.endsWith('Port')){
    // A berth code carries meaning only with its matching JP destination.
    const match=text.match(/^JP\s*(TYO|YOK|KWS|CHB|FNB)\s*\/\s*([A-Z]{1,2})$/);
    if(!match)return null;
    const code=(match[1]==='FNB'?'CHB':match[1])+'-2'+match[2];
    return signalById.get(code)?.area===area?code:null;
  }
  if(area==='kanmon'){
    const end=text.match(/\/(WM|WA|WS|E)$/);
    if(end)return 'K-1'+end[1];
  }
  return null;
}
export function contactIntent(ship){
  if(!ship?.voyage||ship.voyage.arrived||ship.routeHeld||ship.reference)return null;
  const p=unproject(ship),area=teachingArea(p);
  if(!area||!signalEligible(ship,area))return null;
  const v=ship.voyage,id=v.id;
  const legs=v.edges??[], has=key=>legs.some(e=>e.id===key);
  const here=v.path?.[v.i]?.edge?.id;
  let code=area.endsWith('Port')?portCode(ship.destinationRaw,area):null;
  if(area==='tokyo'&&p.lat<35.42){
    if(has('yos')||id==='yokosuka'&&has('uragaN'))code='5';
    else if(has('westN'))code='10';
    else if(has('nakanose')){
      // The model's Kisarazu path exits through the NORTH gate, not the
      // shortcut through Nakanose's eastern side (which would be '1NS').
      code=has('kz')?'2':'4';
    }
  }else if(area==='kanmon'){
    if(id==='moji')code='K-2M';
    else if(id==='shimonoseki')code='K-2S';
    else if(id==='kanmon')code=portCode(ship.destinationRaw,area)??'K-1WM';
    else if(has('mojie-sekia')||legs.some(e=>e.route==='kanmon'&&e.to==='sekia'))code='K-1E';
  }else if(area==='bisan'){
    const inPort=p.lon<133.81&&p.lat>=34.44;
    if(inPort){
      if(id==='tamashima')code='M-2TS';
      else if(has('tamashima-mizuout'))code='M-1T';
      else if(has('mizushima-mizuout'))code='M-1M';
    }else if(id==='takamatsu'&&has('ogiw-takamatsu'))code='18';
    else if(has('takamatsu-ogiw'))code='19';
    else if(has('mizuout-mizuw')&&p.lat>34.365)code='32';
    else if(has('mizuout-mizue')&&p.lat>34.35)code='35';
    else if((id==='mizushima'||id==='tamashima')&&(p.lon>=133.813||p.lat<34.385)){
      if(has('mizuw-mizuin')||has('mizuw-mizushima'))code='31';
      else if(has('mizue-mizuin')||has('mizue-mizushima'))code='34';
    }
  }else if(area==='kurushima'){
    if(id==='imabari'&&legs.some(e=>e.route==='kurushima'&&e.name?.includes('中水道')))code='40';
    else if(legs.some(e=>e.from==='imabari')&&legs.some(e=>e.route==='kurushima'&&e.name?.includes('中水道')))code='41';
  }
  // Do not retain the prior leg's hoist on departure from a port.
  if(here&&(here==='westS'||here==='uragaS'))return null;
  return signalById.get(code)??null;
}


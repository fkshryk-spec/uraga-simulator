import {currentVesselKey} from './vessel-compat.js';
import {supportClass} from './ais-mooring.js';
import {isPeriodVessel} from './carrier-register.js';

// These are illustration frames, not an operator registry or a list of ships.
// A MID identifies a radio administration only. No named-vessel lookup.
export const coastFrames={coast30:[30,5.5],coast46:[46,7.5],coast105:[105,14],coast145:[145,17]};
export const aisCodes=p=>[p.type,p.ship_type,p.shipType,p.aisType,p.ais_type,p.vessel_type];
const clean=v=>String(v??'').normalize('NFKC').replace(/[@\x00 ]+$/,'').trim().toUpperCase();
const militaryModel=/^(?:historic263|historic132|kurofune|opv90|transport80|transport120|lha257|carrier337|escort\d*|patrol(?:Small)?|coast(?:30|46|105|145)(?:Far)?|carrier|usCarrier|usCruiser|ase|msc|mst|destroyer129|destroyer118a|destroyer118b)$/i;
const historicalName=/^(?:黒船(?:\s|・|$).*|外輪船 78\.3m級|78(?:\.3)? m paddle steamer|大型歴史船 263m級|263 m large historic ship|kurofune|historic132)(?:$|\s*\()/i;
const militaryText=/\b(?:military|naval|navy|warship|frigate|destroyer|(?:heavy|light) cruiser|battleship|submarine|aircraft carrier|U\.?S\.?S\.?|USNS|USAV|USN|HMS|INS|FS|JS|PLAN|HMAS|RFA|HNLMS|army|armada|militar|fragata|guerra)\b|海軍|軍艦|哨戒艦|護衛艦|駆逐艦|巡洋艦|航空母艦|戦艦|潜水艦/i;
const guardText=/\b(?:coast[ -]?guard|law[ -]?enforcement|USCGC|USCGS?|JCGS?|guardacostas?)\b|海上保安庁|沿岸警備|海上警察|巡視船|巡視艇/i;
const japanText=/^(?:JAPAN[ -]?COAST[ -]?GUARD|JCGS?)(?:[\s./-]|$)|^(?:海上保安庁|海保[ 　])/;
const num=v=>/^\d{1,2}$/.test(clean(v))?Number(clean(v)):null;
// Preserve exact historic AIS exclusions while allowing similarly named merchant ships.
function excludedReport(name){
  const base=name.split(/\s*\(/,1)[0];
  let id=2166136261;
  for(let i=0;i<base.length;i++)id=Math.imul(id^base.charCodeAt(i),16777619);
  return [2160970060,1672184004,697565723].includes(id>>>0);
}
function evidence(p){
  if(!p||supportClass(p)||p.isMilitary||p.naval||p.military||p.is_military||p.warship||p.isWarship)return;
  const codes=aisCodes(p);
  if([p.model,p.appearance,p.shipId,p.id,...codes].some(v=>typeof v==='string'&&(militaryModel.test(clean(v))||militaryModel.test(currentVesselKey(v))||militaryModel.test(currentVesselKey(clean(v).toLowerCase()))||isPeriodVessel(currentVesselKey(clean(v).toLowerCase())))))return;
  const name=clean(p.name),description=clean([...codes,p.type_name,p.subtype,p.ship_type_name,p.vessel_type_name,p.operator].join(' '));
  const text=name+' '+description;
  if(historicalName.test(name)||excludedReport(name)||militaryText.test(text)||/軽空母/.test(text)||/\bcruiser\b/i.test(description))return;
  const numbers=codes.map(num).filter(n=>n!==null&&n!==0);
  if(numbers.includes(35))return;
  return {name,description,text,numbers};
}
// Existing civil-only views (including the world map and history) must not
// turn a service contact into an ordinary vessel that can be followed.
export function civilianReport(p){
  if(!p||p.jcg||p.coastKey)return false;
  const e=evidence(p);
  return !!e&&!e.numbers.some(n=>n===55||n===39)&&!guardText.test(e.text)&&!/\b(?:patrol|patrullera)\b/i.test(e.text);
}
const dimension=(n,max)=>Number.isFinite(n)&&n>0&&n<=max?n:null;
export function coastSpec(p,id,overseas=false){
  const e=evidence(p);
  if(!e||e.numbers.some(n=>![39,51,55,90].includes(n)))return;
  const {numbers,name,text,description}=e;
  // A conflicting merchant description wins over an apparent acronym.
  if(/\b(?:cargo|container|tanker|tug|ferry|passenger|fishing|pleasure|yacht|pilot)\b|貨物船|タンカー|旅客船|漁船|水先船|曳船/i.test(description))return;
  const mmsi=String(p.mmsi??id??'');
  const hasMid=/^[2-7]\d{8}$/.test(mmsi),jp=hasMid&&/^43[12]/.test(mmsi);
  const identified=japanText.test(name)||japanText.test(clean(p.operator));
  const guard=identified||guardText.test(description)||/^(?:USCG[CS]?|COAST[ -]?GUARD|GUARDACOSTAS?|LAW[ -]?ENFORCEMENT)\b|^(?:巡視船|巡視艇|沿岸警備|海上警察)/i.test(name);
  // 39 (patrol) has a broader meaning than 55. A foreign display requires
  // explicit guard/law-enforcement evidence. Dimensions never qualify alone.
  if(!numbers.includes(55)&&!guard&&!(numbers.includes(39)&&jp&&!overseas))return;
  const jcg=!overseas&&identified&&(!hasMid||jp);
  const l=dimension(p.length,1022),b=dimension(p.beam,126);
  const size=l??(b?b<6.5?30:b<10.75?46:b<15.5?105:145:
    /\bPLH\s*\d*|\bPLH\b/.test(text)?145:/\bPL(?:\d|\b)/.test(text)?105:
    /\bPC(?:\d|\b)|巡視艇/.test(text)?30:46);
  const coastKey=size<38?'coast30':size<75.5?'coast46':size<125?'coast105':'coast145';
  const [length,beam]=coastFrames[coastKey];
  return {model:length<=46?'patrolSmall':'patrol',coastKey,jcg,length:l??length,beam:b??beam,
    lengthEstimated:!l,beamEstimated:!b,coastOverseas:overseas};
}
export function coastLabel(spec,tr){
  if(spec.coastOverseas||!spec.jcg)return tr('沿岸警備船（汎用）','Coastal patrol · generic');
  return ({coast30:tr('巡視艇','Patrol craft'),coast46:tr('小型巡視船','Small patrol vessel'),
    coast105:tr('中型巡視船','Medium patrol vessel'),coast145:tr('大型巡視船','Large patrol vessel')})[spec.coastKey];
}

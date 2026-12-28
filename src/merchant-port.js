import {regions} from './world.js';

// Positive class allowlist. Djibouti retains cargo and tankers only.
// Neither AIS class 35 nor unclassified or official vessels qualify.
export const cubaChart=key=>key==='cuba'||key==='cubaLoop';
function civilianReport(p){
  if(!p||p.isMilitary||p.naval||p.jcg||p.military||p.is_military)return false;
  if([p.type,p.ship_type,p.aisType].some(v=>Number(v)===35))return false;
  const text=[p.name,p.type_name,p.subtype,p.ship_type_name,p.operator].join(' ').normalize('NFKC');
  return !/\b(?:military|naval|navy|warship|coast[ -]?guard|patrol|frigate|destroyer|aircraft carrier|U\.?S\.?S\.?|USNS|USCGC|USCGS?|USAV|USN|HMS|INS|FS|JS|JCGS?|PLAN|HMAS|RFA|HNLMS|army|armada|militar|guardacostas?|patrullera|fragata|guerra)\b|海軍|軍艦|護衛艦|巡視船|駆逐艦|巡洋艦|航空母艦|戦艦/i.test(text);
}
// All named overseas charts screen military reports, including replays.
// Only Cuba and Djibouti additionally require an allowlisted AIS type.
export function trafficFilter(key){
  if(cubaChart(key))return p=>merchantReport(p,true);
  if(key==='djibouti')return p=>merchantReport(p);
  return regions[key]&&!regions[key].domestic?civilianReport:null;
}
export function civilianContact(t){
  const s=t.spec;
  return s&&!['escort','patrol','patrolSmall','carrier'].includes(s.model)&&
    !['mikasa','kurofune'].includes(s.appearance)&&civilianReport(t)&&civilianReport(s);
}
export function merchantReport(p,florida=false){
  const code=Number(p?.type??p?.ship_type);
  // The Florida crossing also admits identifiable civilian passengers,
  // fishing boats, tugs and pleasure craft. Reject ambiguous service codes.
  // https://navcen.uscg.gov/sites/default/files/pdf/AIS/USCG_Encoding_Guide_7_1_26.pdf#page=2
  const civilian=florida&&([30,31,32,36,37,52].includes(code)||code>=60&&code<=69);
  if(!Number.isInteger(code)||!civilian&&(code<70||code>89))return false;
  if([p.type,p.ship_type,p.aisType].some(v=>v!=null&&Number(v)!==code))return false;
  return civilianReport(p);
}

export function merchantAppearance(p,spec){
  if(spec.model!=='cargo')return;
  const subtype=[p.type_name,p.subtype,p.ship_type_name].join(' ');
  if(/vehicle|car carrier|PCTC|PCC\b|自動車/i.test(subtype))spec.appearance='vehicleCarrier';
  else if(/bulk|ばら積|バラ積/i.test(subtype))spec.appearance='bulk190';
}

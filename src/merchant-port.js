import {supportClass} from './ais-mooring.js';
import {regions} from './world.js';
import {domesticHull} from './coastal-fleet.js';

// Positive class allowlist. Djibouti retains cargo and tankers only.
// Neither AIS class 35 nor unclassified or official vessels qualify.
export const cubaChart=key=>key==='cuba'||key==='cubaLoop'||regions[key]?.pack==='cuba';
// The two historical warships use passenger dynamics. Check the actual
// appearance and identity before normalising an AIS or exercise contact.
const militaryModel=/^(?:mikasa|kurofune|escort\d*|patrol(?:Small)?|carrier|usCarrier|usCruiser|asev|ase|msc|mst|shimakaze|yukikaze|hibiki)$/i;
const historicalName=/^(?:黒船(?:\s*サスケハナ号|・外輪船78m級)?|78 m paddle steamer|三笠|サスケハナ号|kurofune|mikasa)(?:$|\s*\()/i;
const aisCodes=p=>[p.type,p.ship_type,p.shipType,p.aisType,p.ais_type,p.vessel_type];
export const reportType=p=>aisCodes(p).find(v=>v!=null);
export function civilianReport(p){
  if(!p||supportClass(p)||p.isMilitary||p.naval||p.jcg||p.military||p.is_military||p.warship||p.isWarship)return false;
  const codes=aisCodes(p);
  if([p.model,p.appearance,p.shipId,p.id,...codes].some(v=>typeof v==='string'&&militaryModel.test(v)))return false;
  if(codes.some(v=>Number(v)===35))return false;
  const name=String(p.name??'').normalize('NFKC').trim().replace(/[@ ]+$/,'');
  if(historicalName.test(name))return false;
  const description=[...codes,p.type_name,p.subtype,p.ship_type_name,p.vessel_type_name,p.operator].join(' ').normalize('NFKC');
  if(/\bcruiser\b/i.test(description))return false;
  return !/\b(?:military|naval|navy|warship|coast[ -]?guard|patrol|frigate|destroyer|battleship|submarine|aircraft carrier|U\.?S\.?S\.?|USNS|USCGC|USCGS?|USAV|USN|HMS|INS|FS|JS|JCGS?|PLAN|HMAS|RFA|HNLMS|army|armada|militar|guardacostas?|patrullera|fragata|guerra)\b|海軍|軍艦|護衛艦|巡視船|巡視艇|駆逐艦|巡洋艦|航空母艦|戦艦|潜水艦/i.test(name+' '+description);
}
// All named overseas charts screen military reports, including replays.
// Only Cuba and Djibouti additionally require an allowlisted AIS type.
export function trafficFilter(key){
  if(cubaChart(key))return p=>merchantReport(p,true);
  if(key==='djibouti')return p=>merchantReport(p);
  return regions[key]&&!regions[key].domestic?civilianReport:null;
}
export function civilianContact(t){
  return !!t?.spec&&!domesticHull(t.spec)&&civilianReport(t)&&civilianReport(t.spec);
}

// A stale chart key in an older checkpoint cannot downgrade an overseas
// passage to the domestic exercise rules. Keep the original projection.
export function trafficOrigin(sim){
  const key=[sim.mode,sim.west?.route?.chart?.key,sim.own?.chartKey].find(k=>trafficFilter(k));
  return !key||key===sim.own.chartKey?sim.own:{...sim.own,chartKey:key};
}

// A checkpoint shares its feed with the active run. Never mutate a saved
// snapshot. Screen the whole identity if either its report or model fails.
export function screenRestoredTraffic(sim){
  const allow=trafficFilter(trafficOrigin(sim)?.chartKey);
  if(!allow)return;
  const feed=sim.feed,omitted=new Set();
  for(const f of feed?.snapshot?.features??[]){
    if(f.properties?.kind==='vessel'&&!allow(f.properties))omitted.add(String(f.id));
  }
  for(const t of [...sim.traffic,...(feed?.references??[])]){
    if(!civilianContact(t)||t.observed&&!allow(t))omitted.add(String(t.id));
  }
  if(!omitted.size)return;
  const keep=t=>!omitted.has(String(t.id));
  sim.traffic=sim.traffic.filter(keep);
  if(sim.contactAlert&&!keep(sim.contactAlert))sim.contactAlert=null;
  if(!feed)return;
  const clean=sim.feed={...feed};
  if(feed.references)clean.references=feed.references.filter(keep);
  if(feed.requestedIds){
    clean.requestedIds=feed.requestedIds.filter(id=>!omitted.has(String(id)));
    clean.requestCount=clean.requestedIds.length;
  }
  if(feed.snapshot?.features){
    const features=feed.snapshot.features.filter(keep);
    clean.snapshot={...feed.snapshot,features};
    clean.placed=sim.traffic.length;
    if(feed.received!=null)clean.received=Math.max(0,feed.received-(feed.snapshot.features.length-features.length));
    const times=features.map(f=>Date.parse(f.properties?.seen)).filter(Number.isFinite);
    clean.first=times.length?Math.min(...times):0;
    clean.latest=times.length?Math.max(...times):0;
  }
}
export function merchantReport(p,florida=false){
  if(!p)return false;
  const code=Number(reportType(p));
  // The Florida crossing also admits identifiable civilian passengers,
  // fishing boats, tugs and pleasure craft. Reject ambiguous service codes.
  // https://navcen.uscg.gov/sites/default/files/pdf/AIS/USCG_Encoding_Guide_7_1_26.pdf#page=2
  const civilian=florida&&([30,31,32,36,37,52].includes(code)||code>=60&&code<=69);
  if(!Number.isInteger(code)||!civilian&&(code<70||code>89))return false;
  if(aisCodes(p).some(v=>v!=null&&Number(v)!==code))return false;
  return civilianReport(p);
}

export function merchantAppearance(p,spec){
  if(spec.model!=='cargo')return;
  const subtype=[p.type_name,p.subtype,p.ship_type_name].join(' ');
  if(/vehicle|car carrier|PCTC|PCC\b|自動車/i.test(subtype))spec.appearance='vehicleCarrier';
  else if(/bulk|ばら積|バラ積/i.test(subtype))spec.appearance='bulk190';
}

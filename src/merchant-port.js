import {aisCodes,civilianReport,coastSpec} from './ais-coast.js';
export {civilianReport};
import {regions} from './world.js';
import {domesticHull} from './coastal-fleet.js';

// Merchant filters are separate from the display-only AIS patrol exception.
export const cubaChart=key=>key==='cuba'||key==='cubaLoop'||regions[key]?.pack==='cuba';
export const reportType=p=>aisCodes(p).find(v=>v!=null);
const guardFix=p=>p?.kind==='vessel'&&!!coastSpec(p,p.mmsi,true);
const floridaFix=p=>merchantReport(p,true)||guardFix(p);
const djiboutiFix=p=>merchantReport(p)||guardFix(p);
const foreignFix=p=>civilianReport(p)||guardFix(p);
// All named overseas charts screen military reports, including replays.
// Only Cuba and Djibouti additionally require an allowlisted AIS type.
export function trafficFilter(key){
  if(cubaChart(key))return floridaFix;
  if(key==='djibouti')return djiboutiFix;
  return regions[key]&&!regions[key].domestic?foreignFix:null;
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
  const feed=sim.feed,omitted=new Set(),guards=new Map();
  for(const f of feed?.snapshot?.features??[]){
    if(f.properties?.kind!=='vessel')continue;
    if(!allow(f.properties))omitted.add(String(f.id));
    else if(guardFix(f.properties))guards.set(String(f.id),coastSpec(f.properties,f.id,true));
  }
  for(const t of [...sim.traffic,...(feed?.references??[])]){
    const guard=guards.get(String(t.id));
    if(guard){
      // Revalidate the fix and the saved hull. Never import a prototype or
      // a naval contact by giving it the ID of a valid civilian patrol.
      if(!t.observed||t.exercise||t.spec?.coastKey!==guard.coastKey||t.spec.model!==guard.model||
         t.spec.appearance||t.spec.naval||t.spec.jcg||!coastSpec({...t,type:55},t.id,true))
        omitted.add(String(t.id));
      else t.spec={...guard,...(t.spec.draft?{draft:t.spec.draft}:{})};
    }else if(!civilianContact(t)||t.observed&&!allow(t))omitted.add(String(t.id));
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

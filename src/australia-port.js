// Geographical approximations of the published operating areas. The limits
// themselves come from the notices in AUSTRALIA.md. No default speed limit
// is inferred for an uncovered vessel or a channel without a verified rule.
import {australiaTideAt} from './australia-tides.js';

const talc=[130.7777548,-12.4756363],emery=[130.8136636,-12.4530568];
const wickham=[130.8607002,-12.5077338],stokes=[130.8505155,-12.4699802];
const reichardt=[130.8846816,-12.4640825],shell=[130.88586,-12.49595];
const left=([x,y],[u,v],p)=>(u-x)*(p.lat-y)-(v-y)*(p.lon-x)>0;

// NT Government Pilotage zones, Talc Head to East Arm. Zone G is the
// separate MSB branch, outside the modelled fairway.
export function darwinZone(p){
  if(left(talc,emery,p))return 'A';
  if(p.lon<wickham[0]&&!left(talc,wickham,p))return 'D';
  if(left(wickham,stokes,p))return 'B';
  if(left(stokes,reichardt,p))return 'E';
  if(p.lat-shell[1]<(p.lon-shell[0])*Math.cos(shell[1]*Math.PI/180))return 'F';
  return 'C';
}

// Cairns Port Procedures §7.2. Project perpendicular to the approach
// through C15 (read from the MSQ pilotage plan), not along a parallel.
const c15=[145.79724,-16.88919];
const shores=new WeakMap();
function closeWharf(p,edges){
  if(!edges)return false;
  let boxes=shores.get(edges);
  if(!boxes){
    boxes=edges.filter(e=>e.length>1).map(line=>{
      const x=line.map(v=>v[0]),y=line.map(v=>v[1]);
      return {line,w:Math.min(...x),e:Math.max(...x),n:Math.max(...y),s:Math.min(...y)};
    });
    shores.set(edges,boxes);
  }
  const k=111320*Math.cos(p.lat*Math.PI/180);
  for(const {line,w,e,n,s} of boxes){
    if((p.lon-e)*k>30||(w-p.lon)*k>30||(p.lat-n)*110900>30||(s-p.lat)*110900>30)continue;
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1],dx=(line[i][0]-x)*k,dy=(line[i][1]-y)*110900;
      const px=(p.lon-x)*k,py=(p.lat-y)*110900;
      const f=Math.min(1,Math.max(0,(px*dx+py*dy)/(dx*dx+dy*dy||1)));
      if(Math.hypot(px-f*dx,py-f*dy)<=30)return true;
    }
  }
  return false;
}

export function portRule(id,p,ship,draft,chart){
  if(id==='darwin'){
    const zone=darwinZone(p);
    // Darwin PN013 §Direction. Recreational boats are outside its scope.
    const speed=ship.length>35?({A:16,B:12,C:12,D:10,E:8,F:8})[zone]:null;
    // Darwin Port Handbook 2026 p.14. Do not extrapolate UKC from named
    // secondary fairways to all waters of Frances Bay or Hudson Creek.
    const ukc=ship.length>25?({A:2,B:1.5,C:1.5,D:1.5})[zone]:null;
    return {zone,speed,ukc};
  }
  if(id!=='cairns')return null;
  if(closeWharf(p,chart?.wharfEdges))return {zone:'wharf',speed:6};
  const start=chart.route[0],k=Math.cos(c15[1]*Math.PI/180);
  const outer=(p.lon-c15[0])*(start[0]-c15[0])*k*k+(p.lat-c15[1])*(start[1]-c15[1])>0;
  if(outer){
    // S20c-1-16, p.1, channel diagram: 90 m channel, 180 m beacon pair.
    // Do not apply the channel limit across the whole of Trinity Bay.
    const [x,y]=chart.route[1];
    const dx=(x-start[0])*k,dy=y-start[1];
    const across=111320*Math.abs(dx*(p.lat-start[1])-dy*(p.lon-start[0])*k)/Math.hypot(dx,dy);
    if(across>90/2)return {zone:'bay',speed:null};
  }
  return {zone:outer?'approach':'inlet',speed:draft>3?(outer?12:8):null};
}
export function approachNote(rule,tr){
  if(rule.zone==='inlet')return tr('トリニティ入江 · 引き波注意','Trinity Inlet · no wash');
  if(rule.zone==='wharf')return tr('岸壁付近 · 引き波注意','Near wharf · no wash');
  if(rule.zone==='bay')return tr('トリニティ湾 · 進入水路外','Trinity Bay · outside channel');
  if(rule.zone==='approach')return tr('進入水路 · 第15標識の沖側','Entrance Channel · seaward of C15');
  const label=tr('水先区 ','Pilotage zone ')+rule.zone;
  return rule.ukc?label+tr(' · 航行時の最小UKC ',' · Min. underway UKC ')+rule.ukc.toFixed(1)+' m':label;
}

export function australiaCheck(id,ship,epoch,en){
  const tr=(ja,english)=>en?english:ja;
  if(id==='darwin'){
    const tide=australiaTideAt(epoch,{lon:emery[0],lat:emery[1]});
    const level=tide?tr('推算潮位 ','Est. tide ')+tide.level.toFixed(2)+' m LAT '+(tide.trend>0?'↑':tide.trend<0?'↓':''):
      tr('潮位表の期間外','Tide unavailable');
    const area=ship.length>35?tr('外港16 kt、市街地・イーストアーム12 kt。区域境界は概略。','Outer harbour 16 kt, City and East Arm 12 kt. Approximate boundaries.'):'';
    return {blocked:false,message:[level,area].filter(Boolean).join('　')};
  }
  const tide=australiaTideAt(epoch,{lon:c15[0],lat:c15[1]});
  const note=tr('水路の設計水深9 m。','Channel design depth 9 m. ');
  if(!tide)return {blocked:false,message:note+tr('潮位表の期間外。通航可否は未判定。','No tide prediction. Clearance unknown.')};
  // MSQ §§7.1, 7.3.2. Only reject clear non-fit at departure. No GT
  // classes are invented when the ship model has no gross tonnage.
  const available=9+tide.level;
  const blocked=ship.draft>=available;
  return {blocked,message:note+tr('潮位込み約','With tide ~')+available.toFixed(2)+' m'+
    tr('・喫水',' · draft ')+ship.draft+' m'+(blocked?tr('。水深不足',' · insufficient depth'):
      tr('。必要UKC・浚渫状況は未判定。',' · UKC and dredging not assessed.'))};
}

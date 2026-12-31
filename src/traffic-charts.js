import {project,unproject} from './coordinates.js';
import {regions} from './world.js';
import {crossings} from './overseas.js';
import {network,projection} from './traffic-graph.js';

// Match port names in the loaded pack, never an unrelated city in another
// chart. Common AIS aliases use UNECE location codes as hints only.
// https://service.unece.org/trade/locode/kr.htm
// https://unece.org/trade/cefact/unlocode-code-list-country-and-territory
const aliases={
  kaohsiung:'TWKHH',keelung:'TWKEL',taichung:'TWTXG',busan:'KRPUS PUSAN',incheon:'KRINC',ulsan:'KRUSN',
  shanghai:'CNSHA YANGSHAN',ningbo:'CNNGB BEILUN',shenzhen:'CNSZX CNYTN YANTIAN',guangzhou:'CNCAN NANSHA',
  qingdao:'CNTAO',tianjin:'CNTSN',manila:'PHMNL',cebu:'PHCEB',haiphong:'VNHPH',hcmc:'VNSGN SAIGON',
  klang:'MYPKG',singapore:'SGSIN',jakarta:'IDJKT',surabaya:'IDSUB',makassar:'IDMAK',
  mumbai:'INBOM',chennai:'INMAA',kolkata:'INCCU',mundra:'INMUN',sydney:'AUSYD',melbourne:'AUMEL',
  portmoresby:'PGPOM MOTUKEA',honiara:'SBHIR',suva:'FJSUV',
  auckland:'NZAKL FERGUSSON',wellington:'NZWLG THORNDON',lyttelton:'NZLYT CASHIN',tauranga:'NZTRG SULPHURPOINT',
  darwin:'AUDRW',cairns:'AUCNS',
  brisbane:'AUBNE',fremantle:'AUFRE',porthedland:'AUPHE',miyako:'HIRARA',
  newyork:'USNYC',losangeles:'USLAX',longbeach:'USLGB',houston:'USHOU',djibouti:'DJJIB SGTD DCT DORALEH',
  neworleans:'USMSY',seattle:'USSEA',sanfrancisco:'USSFO',miami:'USMIA',
  havana:'CUHAV LAHABANA HABANA',mariel:'CUMAR',everglades:'USPEF',
  rotterdam:'NLRTM',hamburg:'DEHAM',antwerp:'BEANR ANTWERPEN',lehavre:'FRLEH',
  felixstowe:'GBFXT',genoa:'ITGOA GENOVA',barcelona:'ESBCN',piraeus:'GRPIR PIRAEUS',
  chiba:'JPCHB',yokohama:'JPYOK',kawasaki:'JPKWS',constanta:'ROCND',suez:'EGSUZ',portsaid:'EGPSD',
  bangkok:'THBKK',dover:'GBDVR',calais:'FRCQF',hakodate:'JPHKD',aomori:'JPAOJ',algeciras:'ESALG'
};
const norm=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\u3040-\u9fff]/g,'');
function hints(p,key){
  const labels=[p.name,p.en].flatMap(n=>String(n||'').split(/・|·|／/)).map(norm).filter(Boolean);
  for(const name of labels.slice())labels.push(name.replace(/^portof|^port|港$/g,''));
  for(const id of [key,...labels])if(Object.hasOwn(aliases,id))labels.push(...aliases[id].split(' ').map(norm));
  return [...new Set(labels.filter(Boolean))];
}
export function chartGoal(lanes,value){
  const key=norm(String(value??'').split(/>|→|\bTO\s+/i).at(-1));
  if(!key)return null;
  const matches=l=>l.aliases?.some(a=>key===a||a.length>=4&&key.startsWith(a));
  // Keep the default entrance first in the graph, but prefer a named
  // terminal over the shorter port-wide prefixes "Doraleh" and "Djibouti".
  const branch=lanes[0]?.route==='djibouti'&&lanes.find(l=>l.to!=='djibouti'&&matches(l));
  return (branch||lanes.find(matches))?.to??null;
}

const packed=new WeakMap();
function starboard(points,coast){
  // A shared free-sailing reference is only a centreline. Try opposing
  // offsets in metres and shrink locally when the port mouth is narrow.
  const path=points.map(p=>project(...p));
  return path.map((p,i)=>{
    const a=path[i-1]??p,b=path[i+1]??p;
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)||1;
    for(const r of [46,27,14]){
      const q={x:p.x-dz*r/d,z:p.z+dx*r/d,heading:Math.atan2(dx,-dz),spec:{length:78,beam:16}};
      if(coast.outside(q)||coast.ground(q)||coast.inland(q.x,q.z))continue;
      const {lon,lat}=unproject(q);
      return [lon,lat];
    }
    return points[i];
  });
}
import {iseTrack} from './ise-ferry.js';
import {ferryLane} from './ise-traffic.js';
export function chartLanes(sim){
  const {route}=sim.west,data=route.chart,id=sim.mode;
  if(packed.has(data.route))return packed.get(data.route);
  const area=regions[id],isPort=area.port||area.pack==='bay';
  const entrance={ja:'海域出口',en:'Chart exit'};
  const lanes=[];
  if(data.key==='cuba'){
    // Both ends are terminals, not an open-ocean exit. Never link two
    // different crossings merely because they use the same coastal map.
    const terminals=id==='havana'?
      [['havana','ハバナ港','Havana'],['miami','マイアミ港','Miami']]:
      [['mariel','マリエル港','Mariel'],['everglades','ポート・エバーグレーズ','Port Everglades']];
    for(const [i,base] of crossings(route).entries()){
      const [to,ja,en]=terminals[i];
      lanes.push({...base,route:id,to,terminal:{ja,en},name:terminals[1-i][1]+' → '+ja,
        aliases:hints({name:ja,en},to)});
    }
    packed.set(data.route,lanes);
    return lanes;
  }
  if(data.toLocal){
    const tracks=[data.route, id==='aden'?(sim.ocean.part===1?data.original:data.alternate):data.route.toReversed()];
    return tracks.map((points,i)=>({points,id:id+' '+(i+1),name:area.label[0]+(i?'・復路':'・往路'),from:id+'-'+i,to:'ocean',route:id,toLocal:data.toLocal,terminal:entrance,aliases:[]}));
  }
  // Dedicated in/out tracks are already offset or separated in the data.
  // Keep branches independent: a destination can never create a shortcut.
  if(data.fairways){
    const passages=[data,...(data.extraRoutes??[])];
    for(const passage of passages){
      const key=passage.id??id;
      const [ja,en]=passage===data?area.label:[passage.name,passage.en];
      for(const out of [false,true]){
        const transit=passage.exits?.[out?1:0];
        if(transit){
          lanes.push({id:key+(out?' west':' east'),route:id,from:key+(out?'-east':'-west'),
            to:key+(out?'-west-exit':'-east-exit'),terminal:{ja:transit.name,en:transit.en},
            name:ja+(out?'・西航':'・東航'),points:out?passage.opposite:passage.route,
            aliases:transit.aliases.map(norm)});
          continue;
        }
        const terminal=out?entrance:{ja,en};
        lanes.push({id:key+(out?' out':' in'),route:id,from:key+(out?'-port':'-sea'),
          to:out?key+'-exit':key,terminal,name:ja+(out?'・出港':'・入港'),
          points:out?passage.opposite:passage.route,
          aliases:out?[]:[...hints({name:ja,en},key),...(passage.aliases??[]).map(norm)]});
      }
    }
    for(const e of data.crossings??[])lanes.push({...e,route:id,from:e.id+'-start',to:e.id+'-end',
      terminal:{ja:e.name,en:e.en},aliases:(e.aliases??[]).map(norm)});
    packed.set(data.route,lanes);
    return lanes;
  }
  for(const [i,base] of crossings(route).entries()){
    const points=area.port?starboard(base.points,sim.coast):base.points;
    const port=isPort&&i===0;
    const [ja,en]=area.port?area.label:area.route;
    const name=isPort?ja+(i?'・出港':'・入港'):base.name;
    const label=port?{ja:ja.endsWith('沖')?ja:ja+'沖',en:en+' approach'}:entrance;
    const terminal=port?id:id+'-exit-'+i;
    lanes.push({...base,points,name,route:id,to:terminal,terminal:label,
      aliases:port?hints({name:ja,en},id):[]});
  }
  if(!isPort){
    // Destination branches stop at the nearest *on-lane* point, never
    // draw a shortcut across a headland or invent a surveyed berth line.
    const guides=network(lanes.slice()).edges;
    for(const [i,guide] of guides.entries())for(const [j,port] of (data.ports??[]).entries()){
      if(port.elevation!=null)continue;
      const pos=project(port.lon,port.lat);
      let best;
      for(const [k,l] of guide.legs.entries()){
        const q=projection(pos,l);
        if(!best||q.d<best.d)best={...q,k};
      }
      if(!best||best.d>30000||best.k===0&&best.s<200)continue;
      const {lon,lat}=unproject(best.pt);
      const points=guide.points.slice(0,best.k+1);
      points.push([lon,lat]);
      const name=port.name+'方面・航路上',en=port.en+' approach';
      lanes.push({from:guide.from,to:id+'-port-'+j,id:guide.id+' → '+port.en,
        name:guide.name+'・'+name,points,route:id,terminal:{ja:name,en},
        aliases:hints(port),branch:true,main:guide.id});
    }
    for(const e of data.crossings??[])lanes.push({...e,route:id,from:e.id+'-start',to:e.id+'-end',
      terminal:{ja:e.name,en:e.en??e.name},aliases:(e.aliases??[]).map(norm)});
  }
  if(id==='irago')lanes.push({id:ferryLane,branch:true,name:'鳥羽 → 伊良湖',route:id,from:'toba',to:ferryLane,
    terminal:{ja:'伊良湖港沖',en:'Off Irago'},aliases:[],points:iseTrack(183)});
  packed.set(data.route,lanes);
  return lanes;
}

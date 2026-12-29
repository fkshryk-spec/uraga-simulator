import points from '../data/harbour-index.json' with {type:'json'};
import {auditRegistry} from './regulatory-audit.js';
import {WEST_HARBOURS} from './harbour-west.js';
import {EAST_HARBOURS} from './harbour-east.js';
import {JAPAN_HARBOURS} from './harbour-japan.js';
import {OVERSEAS_HARBOURS} from './harbour-overseas.js';

export const harbourKeys={
  berth:'対象岸壁',length:'岸壁長',depth:'岸壁水深',loa:'最大船長',draft:'最大喫水',size:'対象船型',
  cargo:'主な貨物',passenger:'客船・フェリー',pilot:'水先',boarding:'乗船位置',vts:'VTS・通報',speed:'速力制限'
};
const sourceUrl='https://msi.nga.mil/Publications/WPI';
const english={tokyo:'Tokyo',yokohama:'Yokohama',kawasaki:'Kawasaki',chiba:'Chiba',kisarazu:'Kisarazu',yokosuka:'Yokosuka',havana:'Havana'};
const basic=points.map(([id,name,lon,lat,source,en,wpi])=>({id,name,lon,lat,source,en,wpi,
  point:source==='WPI'?'世界港湾索引の港代表点':'収録地図の代表点（概略）'}));
const entries=new Map(basic.map(v=>[v.id,v]));
for(const [doc,items] of Object.entries({west:WEST_HARBOURS,east:EAST_HARBOURS,japan:JAPAN_HARBOURS,overseas:OVERSEAS_HARBOURS})){
  for(const p of items)entries.set(p.id,{...entries.get(p.id),en:english[p.id]??entries.get(p.id)?.en,...p,doc});
}
export const harbours=[...entries.values()];
export const coordinates=p=>Math.abs(p.lat).toFixed(4)+'°'+(p.lat<0?'S':'N')+'  '+Math.abs(p.lon).toFixed(4)+'°'+(p.lon<0?'W':'E');
// Do not copy a transit rule onto every port on a passage. Keep declared
// conditions on the named terminal, with WPI regional facts shown separately.
const waterway={moji:'kanmon',shimonoseki:'kanmon',kokura:'kanmon',tobata:'kanmon',wakamatsu:'kanmon',kurihama:'bayKurihama'};
export function harbourFacts(p){
  const fields={...p.fields},sources=[...(p.sources??[])];
  const review=auditRegistry[waterway[p.id]??p.id];
  if(review&&!['mizushima','tamashima','uno','takamatsu','okayama','havana'].includes(p.id)){
    for(const k of ['boarding','pilot','vts','speed','size']){
      const r=review.fields[k];
      if(fields[k]||!r?.verified||!r.url||r.url.includes('eltoque.com'))continue;
      const num=sources.findIndex(([,href])=>r.url===href)+1||sources.push([review.name+'｜'+harbourKeys[k],r.url]);
      const pos=k==='boarding'&&Number.isFinite(r.lat+r.lon)?' '+coordinates(r):'';
      fields[k]=[(waterway[p.id]?review.name+'　':'')+r.note+pos,'一部確認',[num]];
    }
  }
  if(p.wpi){
    const [ref,port,water,loa,beam,draft,compulsory,vts,goods]=p.wpi;
    const item=(key,value)=>{
      if(!value||key in fields)return;
      const n=sources.findIndex(s=>s[1]===sourceUrl)+1||sources.push(['NGA｜World Port Index '+ref+' · '+port,sourceUrl]);
      fields[key]=[value,'一部確認',[n]];
    };
    // Local dimensions with their berth identifier must not be completed by
    // the deepest cargo pier at another dock. Keep blank fields explicit.
    if(!fields.berth&&!p.doc){
      item('depth',water&&'貨物岸壁の最深値 '+water+' m（港別資料）');
      item('loa',loa&&loa+' m（港別資料）');
      item('draft',draft&&draft+' m（港別資料）');
      item('size',beam&&beam<=85&&'船幅上限の記載 '+beam+' m（港別資料）');
    }
    item('pilot',compulsory&&'強制水先の記載あり。対象条件は未確認');
    item('vts',vts&&'VTSあり。管制・通報の対象条件は未確認');
    if(goods.length)item('cargo','取扱設備あり　'+goods.map(i=>['Ro-Ro','ばら貨物','液体ばら','コンテナ','一般貨物','石油','LNG'][i]).join('・')+'（主貨物は未確認）');
  }
  const states=Object.keys(harbourKeys).map(k=>fields[k]?.[1]);
  const status=states.every(s=>s==='確認済み')?'確認済み':states.some(Boolean)?'一部確認':'未確認';
  return {fields,sources,status};
}
// The in-helm view is a short reading list. Leave the full record available
// to the source index, and never turn a missing value into a dash or a zero.
export function harbourSummary(fields){
  const keys=['length','depth','speed','pilot','draft','loa','vts','size','cargo','passenger','boarding'];
  const shown=keys.filter(k=>fields[k]).slice(0,4);
  if(fields.reef)shown.push('reef');
  if(fields.berth)shown.unshift('berth');
  return shown;
}

export function nearbyPorts(origin,km=30,extra=[]){
  const rad=Math.PI/180,cosLat=Math.cos(origin.lat*rad);
  const ports=[];
  for(const p of extra?.length?harbours.concat(extra):harbours){
    if(Math.abs(p.lat-origin.lat)*110900>km*1000)continue;
    // The directory spans the date line. Rank by the shorter great-circle arc.
    const a=Math.sin((p.lat-origin.lat)*rad/2)**2+
      cosLat*Math.cos(p.lat*rad)*Math.sin((p.lon-origin.lon)*rad/2)**2;
    const metres=12742000*Math.asin(Math.sqrt(Math.min(1,a)));
    if(metres<=km*1000)ports.push({p,metres});
  }
  return ports.sort((a,b)=>a.metres-b.metres);
}

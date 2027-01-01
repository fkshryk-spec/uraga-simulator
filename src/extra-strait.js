import tables from '../data/extra-strait.json' with {type:'json'};

// Japan Coast Guard, 6th Regional HQ, Dec 2026 and 2027. For simulation only.
// Only the three downloaded stations return numerical estimates. The other
// links are regional references, NOT year-long curves for those locations.
// Link to the index, which offers both years, for date-independent source buttons.
const index='https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/tidalc_forecast.html';
export const straitSources=Object.freeze({
  '備讃瀬戸':index,
  '速吸瀬戸':index,
  '来島海峡':index, // Naka Suido. South is positive.
  '早崎瀬戸':'https://www1.kaiho.mlit.go.jp/kenkyu/report/rhr39/rhr39-03.pdf',
  '釣島水道':'https://www.kaiho.mlit.go.jp/seisaku/10hsetonaka.pdf',
  '伊良湖水道':'https://www6.kaiho.mlit.go.jp/isewan/currenttide.html',
  '浦賀水道':'https://www6.kaiho.mlit.go.jp/tokyowan/currenttide.html'
});
const start=Date.UTC(2026,10,30,15),epoch=Date.UTC(2026,11,31,15);
export function extraStrait(name,ms){
  if(!Object.hasOwn(tables,name)||!Number.isFinite(ms)||ms<start)return null;
  const a=tables[name],t=(ms-epoch)/60000;
  if(t>a[a.length-2])return null;
  // [minute from 2027-01-01 JST, signed tenths of a knot]. The first
  // pair is Nov 30's last event, used only for the Dec 1 interpolation.
  let left=1,right=a.length/2-1;
  while(left<right){
    const m=(left+right)>>1;
    if(a[2*m]<t)left=m+1;else right=m;
  }
  const i=2*left,x0=a[i-2],v0=a[i-1],x1=a[i],v1=a[i+1];
  // The JCG publishes extrema and slacks. A quarter-sine interpolation
  // between them is an estimate, not a measured value or an official graph.
  const theta=(t-x0)/(x1-x0)*Math.PI/2;
  const v=t===x1?v1:v0*Math.cos(theta)+v1*Math.sin(theta);
  const positive=(v||a[i+3]||-v0)>=0;
  const flow=name==='備讃瀬戸'?(positive?'W':'E'):positive===(name==='速吸瀬戸')?'N':'S';
  return {flow,stationKnots:Math.abs(v)/10,bearing:{N:0,E:90,S:180,W:270}[flow],forecast:true};
}

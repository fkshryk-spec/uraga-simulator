import {extraStrait,straitSources} from './extra-strait.js';
import {straitFlow} from './strait-flow.js';
import {kurushima} from './kurushima.js';
import {nearbyStream} from './nearby-streams.js';

const sites={'関門海峡':[130.9593,33.9614],'鳴門海峡':[134.651,34.239],
  '友ヶ島水道':[134.99089,34.275],'明石海峡':[135.01,34+37.4/60]};
export const straits=['速吸瀬戸','備讃瀬戸','来島海峡',...Object.keys(sites),'早崎瀬戸','釣島水道','伊良湖水道','浦賀水道'];
export function sourceFor(name){
  return straitSources[name]??(name==='関門海峡'?'https://www1.kaiho.mlit.go.jp/KAN7/kaisyo/stream_hayatomo1.html':
    name==='来島海峡'?'https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/tidalc_forecast.html':
    'https://www1.kaiho.mlit.go.jp/KAN5/tyouryuu/tyouryuu.html');
}
export function streamAt(name,ms){
  let r=extraStrait(name,ms);
  if(!r&&name==='来島海峡'){
    const f=kurushima({lon:132.99,lat:34.12,heading:0,flow:'archive',epoch:ms});
    r={...f,bearing:f.flow==='N'?0:180,stationKnots:f.signalKnots};
  }else if(!r&&sites[name]){
    const [lon,lat]=sites[name];r=straitFlow({lon,lat,epoch:ms});
  }
  if(!r)return nearbyStream(name,ms);
  const v=r.stationKnots*('NW'.includes(r.flow)?1:-1);
  return {v,bearing:r.bearing,forecast:r.forecast,flow:r.flow};
}
export function relativeFlow(point,course){
  const v=Math.abs(point.v)*Math.cos((course-point.bearing)*Math.PI/180);
  return Math.abs(point.v)<.05?'slack':Math.abs(v)<.05?'cross':v>0?'fair':'foul';
}
// One-minute samples, JST. Resolve a plateau only once at its centre.
// Omit endpoints whose neighbours have no source data.
export function progressions(at,from){
  const events=[],points=[];
  let prev,slope=0,flat=0;
  for(let i=-1;i<=1441;i++){
    const v=at(from+i*60000);
    if(i>=0&&i<=1440)points.push(v);
    if(prev==null||v==null){slope=0;flat=0;}
    else{
      if(i>=0&&i<1440&&prev!==0&&(v===0||prev*v<0)){
        const minute=Math.abs(prev)<Math.abs(v)?i-1:i;
        if(minute>=0)events.push({minute,v:0});
      }
      const next=Math.sign(v-prev);
      if(!next)flat++;
      else{
        if(slope&&next!==slope&&slope*prev>0&&i-1<1440)events.push({minute:i-1-Math.floor(flat/2),v:prev});
        slope=next;flat=0;
      }
    }
    prev=v;
  }
  return {events,points};
}

import {ulcvStarts,ulcvRoute} from './ulcv.js';
import {project,unproject} from './coordinates.js';
import {quayExercise,tatsumiStarts} from './tatsumi.js';
import {inletPath,uragaStarts} from './uraga-inlet.js';

// Short, local exercises parallel to the chart's shoreline. These are
// simulation start points, not berth allocations or operating limits.
export const dockingStarts=[
  {mode:'bayTokyo',part:130,ja:'芝浦ふ頭・左舷横付け',en:'Shibaura · port side alongside',
    a:[139.760439560,35.636771171],b:[139.760368132,35.644983784],side:-1},
  {mode:'sendai',part:131,ja:'仙台港・フェリーふ頭右舷横付け',en:'Sendai · starboard side alongside',
    a:[141.008076,38.273141],b:[141.005806,38.273638],side:1}
];
export const allDockingStarts=[...dockingStarts,...tatsumiStarts,...ulcvStarts,...uragaStarts,
  {...dockingStarts[0],part:132,approach:true,ja:'芝浦ふ頭・斜め進入から左舷接岸',en:'Shibaura · angled port approach'}];
export function alongsideRoute(route,exercise,spec){
  if(exercise.uraga)return {...route,points:inletPath(exercise,spec),exercise,name:exercise.ja,en:exercise.en};
  if(exercise.ulcv)return ulcvRoute(route,exercise,spec);
  if(exercise.tatsumi){
    const points=quayExercise(exercise,spec).map(p=>{const {lon,lat}=unproject(p);return [lon,lat];});
    if(exercise.fromShibaura){
      const [a,b]=alongsideRoute(route,dockingStarts[0],spec).points;
      const p=project(...a),q=project(...b);
      points.unshift(a);
      return {...route,name:exercise.ja,en:exercise.en,points,exercise,initialHeading:Math.atan2(q.x-p.x,p.z-q.z)};
    }
    return {...route,name:exercise.ja,en:exercise.en,points,exercise};
  }
  const a=project(...exercise.a),b=project(...exercise.b);
  const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),u=dx/L,v=dz/L;
  const large=(spec.gt??0)>=50000||!spec.gt&&spec.length>=250;
  const angle=(large?12.5:17.5)*Math.PI/180;
  const offset=exercise.side*(spec.beam/2+(exercise.approach?(large?2:1.25)*spec.beam+18:exercise.side===1?15:18));
  // Keep the forward corner of the hull clear of the return at Sendai.
  const start=exercise.side===1?Math.min(L/2,L-spec.length/2-2):L*.34;
  const points=[start,start+85].map(t=>{
    const gap=exercise.approach?offset+(t-start)*Math.tan(angle):offset;
    const p=unproject({x:a.x+u*t+v*gap,z:a.z+v*t-u*gap});
    return [p.lon,p.lat];
  });
  return {...route,points,exercise};
}

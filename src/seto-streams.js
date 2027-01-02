// Simulation only. Historical JCG tidal differences applied to two finite
// series. The broader model grid cannot resolve jets in the island channels.
// Bearings are current directions, never courses to steer. See STRAIT-ESTIMATES.md.
import {nearbyStream} from './nearby-streams.js';
import {extraStrait} from './extra-strait.js';

const rad=Math.PI/180;
function field(label,en,lon,lat,n,s,lag,up,down,length,width,axis=n){
  const a=axis*rad;
  return {label,en,lon,lat,n,s,lag,up,down,length,width,sin:Math.sin(a),cos:Math.cos(a)};
}
// Elliptical support radii (km) and axes are estimates. The narrow cross
// sections keep opposite sides of the same island from sharing one vector.
const islands=[
  field('クダコ島西','West of Kudako',132.555,33.97167,49,219,-55,1.5,1.6,3.9,1.05,35),
  field('部屋ノ瀬戸','Heya-no-Seto',132.56667,33.96667,35,210,-90,1.1,1,3.7,1.02,31),
  field('クダコ水道北口','Northern Kudako',132.59667,34.00333,75,240,-55,.5,.5,5.8,2.3,48),
  field('二神島東','East of Futagami',132.575,33.93833,351,176,-70,.5,.6,3.1,1.5),
  field('怒和島水道','Nuwa Strait',132.53167,33.99333,13,196,-80,.8,1.1,3.5,1.35),
  field('根ナシ礁東','East of Nenashi',132.51667,33.95167,52,217,-50,.6,.6,3.5,1.75),
  field('片山瀬戸','Katayama Seto',132.46167,33.93333,77,243,-105,.2,.4,2.8,1.1),
  field('片島南','South of Katashima',132.47167,33.895,54,220,-100,.5,.7,3.5,1.9),
  field('平郡水道','Heigun Strait',132.52167,33.87167,55,235,-35,.5,.4,5.2,2.6),
  field('小市島沖','Off Koichi',132.59667,33.90833,46,224,-65,.5,.6,2.1,1.4),
  field('由利島東','East of Yuri',132.56,33.84833,42,212,-45,.5,.5,4,2.5),
  field('釣島水道','Tsurushima Strait',132.635,33.915,54,234,-15,.9,.8,4,1.65),
  field('安芸灘南部','Southern Aki Nada',132.71833,33.96167,42,229,0,1,1,6.3,3)
];
const iyo=[
  field('伊予灘','Iyo Nada',132.29833,33.73833,55,239,10,.2,.3,7,4),
  field('姫島南東','Southeast of Hime',131.79333,33.63,343,136,-50,.2,.5,8,5),
  field('佐田岬北東','Northeast of Sada',132.105,33.48333,39,229,-45,.6,.7,7,4),
  field('佐田岬北東','Northeast of Sada',132.05333,33.42167,51,231,-15,.4,.5,6,3),
  field('佐田岬北西','Northwest of Sada',131.91667,33.49,8,176,-40,.4,.4,6,4),
  field('佐田岬北西','Northwest of Sada',131.98167,33.41667,25,205,-55,.4,.6,6,3.5)
];

function reference(hayasui,ms){
  if(!hayasui)return nearbyStream('釣島水道',ms)?.v;
  const tide=extraStrait('速吸瀬戸',ms);
  return tide&&tide.stationKnots*(tide.flow==='N'?1:-1);
}

export function islandStream(lon,lat,ms){
  if(lon<131.68||lon>132.8||lat<33.35||lat>34.07||!Number.isFinite(ms))return null;
  const south=lat<33.8;
  let east=0,north=0,sum=0,best=0,center;
  for(const c of south?iyo:islands){
    const x=(lon-c.lon)*92.4,y=(lat-c.lat)*110.92;
    const r2=((x*c.sin+y*c.cos)/c.length)**2+((x*c.cos-y*c.sin)/c.width)**2;
    if(!(r2<1))continue;
    const v=reference(south,ms-c.lag*60000);
    if(!Number.isFinite(v))continue;
    // Smooth edge taper, bounded overlap. Keep the unscaled peak at the centre.
    const fade=(1-r2)**2*(1+2*r2),w=fade/Math.max(1e-10,r2),a=(v<0?c.s:c.n)*rad;
    const speed=w*Math.abs(v)*(v<0?c.down:c.up);
    east+=speed*Math.sin(a);north+=speed*Math.cos(a);sum+=w;
    if(fade>best){center=c;best=fade;}
  }
  if(!center)return null;
  return {name:center.label+'（模擬）',en:center.en+' (est.)',knots:best*Math.hypot(east,north)/sum,
    bearing:(Math.atan2(east,north)/rad+360)%360,flow:north<0?'S':'N',
    forecast:false,turnForecast:false,turnIn:null,model:south?'Hayasui proxy':'SMOC proxy'};
}
